import { GoogleGenAI } from 'https://esm.sh/@google/genai';

const host =
  document.getElementById('speaking-live-coach-root') ||
  (() => {
    const el = document.createElement('section');
    el.id = 'speaking-live-coach-root';
    el.style.margin = '24px auto';
    el.style.maxWidth = '960px';
    el.style.padding = '16px';
    el.style.borderRadius = '12px';
    el.style.background = '#ffffff';
    el.style.border = '1px solid #e2e8f0';
    const anchor = document.getElementById('app-root') || document.body;
    anchor.insertAdjacentElement('afterend', el);
    return el;
  })();

host.innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
    <h3 style="margin:0;">Live Speaking Partner (Gemini Live)</h3>
    <span id="live-quota-badge" style="font-size:0.9rem;color:#475569;">3 sessions/day (3 min max)</span>
  </div>
  <div style="display:flex;align-items:center;gap:12px;margin-top:12px;">
    <button id="live-call-btn" type="button" style="padding:10px 16px;border-radius:8px;border:none;background:#0f172a;color:#fff;cursor:pointer;">Start Speaking Session</button>
    <span id="live-timer" style="font-variant-numeric:tabular-nums;font-weight:600;">03:00</span>
  </div>
  <div id="live-transcript-box" style="margin-top:14px;max-height:240px;overflow-y:auto;padding:10px;background:#f8fafc;border-radius:8px;"></div>
  <div id="live-feedback-box" style="margin-top:14px;padding:12px;background:#f1f5f9;border-radius:8px;" hidden>
    <h4 style="margin:0 0 8px 0;">Post-Session Coaching Summary</h4>
    <p style="margin:4px 0;"><strong>Main Pattern to Fix:</strong> <span id="fb-pattern"></span></p>
    <p style="margin:4px 0;"><strong>Natural Upgrade:</strong> <span id="fb-upgrade"></span></p>
    <p style="margin:4px 0;"><strong>Next Practice Drill:</strong> <span id="fb-drill"></span></p>
  </div>
`;

const callBtn = host.querySelector('#live-call-btn');
const quotaBadge = host.querySelector('#live-quota-badge');
const timerEl = host.querySelector('#live-timer');
const logBox = host.querySelector('#live-transcript-box');
const feedbackBox = host.querySelector('#live-feedback-box');

let session = null;
let audioCtx = null;
let micStream = null;
let processor = null;
let nextPlayTime = 0;
let timerId = null;
let transcript = [];

function getAuthHeaders() {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    localStorage.getItem('isf_token') ||
    '';
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function addLine(speaker, text) {
  if (!text?.trim()) return;
  transcript.push({ speaker, text: text.trim() });
  const p = document.createElement('p');
  p.style.margin = '4px 0';
  p.innerHTML = `<strong>${speaker}:</strong> ${text.trim()}`;
  logBox.appendChild(p);
  logBox.scrollTop = logBox.scrollHeight;
}

function playPcm24k(base64Data) {
  if (!audioCtx) return;
  const raw = atob(base64Data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;

  const audioBuffer = audioCtx.createBuffer(1, float32.length, 24000);
  audioBuffer.copyToChannel(float32, 0);

  const src = audioCtx.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(audioCtx.destination);

  const startAt = Math.max(audioCtx.currentTime, nextPlayTime);
  src.start(startAt);
  nextPlayTime = startAt + audioBuffer.duration;
}

async function fetchPostCallFeedback() {
  if (transcript.length < 2) return;
  try {
    const res = await fetch('/api/speaking/feedback', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ transcript }),
    });
    if (!res.ok) return;
    const data = await res.json();
    host.querySelector('#fb-pattern').textContent = data.topPattern || '';
    host.querySelector('#fb-upgrade').textContent = data.naturalUpgrade || '';
    host.querySelector('#fb-drill').textContent = data.practiceDrill || '';
    feedbackBox.hidden = false;
  } catch (err) {
    console.error('Feedback error:', err);
  }
}

function startTimer(expiresAtIso) {
  const endTime = new Date(expiresAtIso).getTime();
  clearInterval(timerId);
  timerId = setInterval(() => {
    const remaining = Math.max(0, endTime - Date.now());
    const mins = String(Math.floor(remaining / 60000)).padStart(2, '0');
    const secs = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0');
    timerEl.textContent = `${mins}:${secs}`;
    if (remaining === 0) endSession();
  }, 500);
}

async function startSession() {
  callBtn.disabled = true;
  callBtn.textContent = 'Connecting...';
  feedbackBox.hidden = true;
  transcript = [];
  logBox.innerHTML = '';
  nextPlayTime = 0;

  const tokenRes = await fetch('/api/speaking/live-token', {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders(),
  });
  const tokenData = await tokenRes.json();

  if (!tokenRes.ok) {
    alert(tokenData.error || 'Could not start session.');
    callBtn.disabled = false;
    callBtn.textContent = 'Start Speaking Session';
    return;
  }

  quotaBadge.textContent = `${tokenData.remainingSessions} sessions left today`;
  audioCtx = new AudioContext({ sampleRate: 16000 });
  micStream = await navigator.mediaDevices.getUserMedia({ audio: true });

  const ai = new GoogleGenAI({
    apiKey: tokenData.token,
    httpOptions: { apiVersion: 'v1beta' },
  });

  session = await ai.live.connect({
    model: 'gemini-4-live',
    callbacks: {
      onopen: () => {
        callBtn.disabled = false;
        callBtn.textContent = 'End Session';
        startTimer(tokenData.expiresAt);
      },
      onmessage: (msg) => {
        if (msg.serverContent?.interrupted && audioCtx) {
          nextPlayTime = audioCtx.currentTime;
        }
        const parts = msg.serverContent?.modelTurn?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            playPcm24k(part.inlineData.data);
          }
        }
        if (msg.serverContent?.inputTranscription?.text) {
          addLine('You', msg.serverContent.inputTranscription.text);
        }
        if (msg.serverContent?.outputTranscription?.text) {
          addLine('Coach', msg.serverContent.outputTranscription.text);
        }
      },
      onclose: () => endSession(),
      onerror: (err) => {
        console.error('Live session error:', err);
        endSession();
      },
    },
  });

  const micSource = audioCtx.createMediaStreamSource(micStream);
  processor = audioCtx.createScriptProcessor(2048, 1, 1);
  processor.onaudioprocess = (event) => {
    if (!session) return;
    const samples = event.inputBuffer.getChannelData(0);
    const pcm16 = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    const bytes = new Uint8Array(pcm16.buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    session.sendRealtimeInput({
      media: { data: btoa(binary), mimeType: 'audio/pcm;rate=16000' },
    });
  };

  micSource.connect(processor);
  processor.connect(audioCtx.destination);
}

async function endSession() {
  if (!session && !micStream && !audioCtx) return;
  clearInterval(timerId);
  timerId = null;

  if (processor) { processor.disconnect(); processor = null; }
  if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
  if (session) { const s = session; session = null; try { s.close(); } catch {} }
  if (audioCtx) { const ctx = audioCtx; audioCtx = null; try { await ctx.close(); } catch {} }

  callBtn.disabled = false;
  callBtn.textContent = 'Start Speaking Session';
  timerEl.textContent = '03:00';

  await fetchPostCallFeedback();
}

callBtn.addEventListener('click', () => (session ? endSession() : startSession()));
