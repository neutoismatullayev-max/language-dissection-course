import { GoogleGenAI } from 'https://esm.sh/@google/genai@3.7.0';

const LIVE_MODEL = 'gemini-4-live';
const DEFAULT_DAILY_SECONDS = 15 * 60;

const LANGUAGES = {
  en: {
    label: 'English',
    greetingPrompt:
      'Say hello briefly as my English speaking coach and ask me one easy warm-up question.',
    coachRules: `
You are a warm, sharp, natural English speaking partner on a live voice call.
Speak and respond in English.
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action—such as repeating the upgraded phrase smoothly, pausing slightly before key words, or answering the next prompt with a specific structure.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  },
  de: {
    label: 'German (Deutsch)',
    greetingPrompt:
      'Sag kurz Hallo als mein Sprachcoach auf Deutsch und stelle mir eine einfache Einstiegsfrage.',
    coachRules: `
You are a warm, sharp, natural German speaking partner on a live voice call.
Speak and respond in natural German (Deutsch).
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant in German so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action in German.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  },
  ru: {
    label: 'Russian (Русский)',
    greetingPrompt:
      'Кратко поздоровайся как мой разговорный тренер по русскому языку и задай один простой разминочный вопрос.',
    coachRules: `
You are a warm, sharp, natural Russian speaking partner on a live voice call.
Speak and respond in natural Russian (Русский).
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant in Russian so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action in Russian.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  },
  uz: {
    label: 'Uzbek (Oʻzbekcha)',
    greetingPrompt:
      'Oʻzbekcha suhbatdosh ustoz sifatida qisqa salomlash va boshlash uchun bitta oddiy savol ber.',
    coachRules: `
You are a warm, sharp, natural Uzbek speaking partner on a live voice call.
Speak and respond in natural Uzbek (Oʻzbekcha, Latin script).
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant in Uzbek so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action in Uzbek.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  },
};

function buildCoachInstructions(langCode) {
  const cfg = LANGUAGES[langCode] || LANGUAGES.en;
  return cfg.coachRules.trim();
}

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
    <h3 style="margin:0;">Live Speaking Partner</h3>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
      <label for="live-lang-select" style="font-size:0.875rem;color:#475569;">Language:</label>
      <select id="live-lang-select" style="padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:0.875rem;">
        <option value="en" selected>English</option>
        <option value="de">German (Deutsch)</option>
        <option value="ru">Russian (Русский)</option>
        <option value="uz">Uzbek (Oʻzbekcha)</option>
      </select>
      <span id="live-quota-badge" style="font-size:0.9rem;color:#475569;">15 min/day</span>
    </div>
  </div>
  <div style="display:flex;align-items:center;gap:12px;margin-top:12px;flex-wrap:wrap;">
    <button id="live-call-btn" type="button" style="padding:10px 16px;border-radius:8px;border:none;background:#0f172a;color:#fff;cursor:pointer;">Start Speaking Session</button>
    <span id="live-timer" style="font-variant-numeric:tabular-nums;font-weight:600;">15:00</span>
    <span id="live-status" style="font-size:0.875rem;color:#475569;"></span>
  </div>
  <div id="live-transcript-box" style="margin-top:14px;min-height:110px;max-height:280px;overflow-y:auto;padding:12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;"></div>
  <div id="live-feedback-box" style="margin-top:14px;padding:12px;background:#f1f5f9;border-radius:8px;" hidden>
    <h4 style="margin:0 0 8px 0;">Post-Session Coaching Summary</h4>
    <p style="margin:4px 0;"><strong>Main Pattern to Fix:</strong> <span id="fb-pattern"></span></p>
    <p style="margin:4px 0;"><strong>Natural Upgrade:</strong> <span id="fb-upgrade"></span></p>
    <p style="margin:4px 0;"><strong>Next Practice Drill:</strong> <span id="fb-drill"></span></p>
  </div>
`;

const callBtn = host.querySelector('#live-call-btn');
const langSelect = host.querySelector('#live-lang-select');
const quotaBadge = host.querySelector('#live-quota-badge');
const timerEl = host.querySelector('#live-timer');
const statusEl = host.querySelector('#live-status');
const logBox = host.querySelector('#live-transcript-box');
const feedbackBox = host.querySelector('#live-feedback-box');

let session = null;
let isSessionOpen = false;
let audioCtx = null;
let micStream = null;
let micSource = null;
let processor = null;
let silentGain = null;
let nextPlayTime = 0;
let activeSources = new Set();
let timerId = null;
let transcript = [];
let activeSpeaker = null;
let activeText = '';
let activeLineEl = null;
let isEnding = false;
let isOwnerUser = false;
let dailyRemainingSeconds = DEFAULT_DAILY_SECONDS;
let sessionStartedAtMs = null;

function getSelectedLanguage() {
  const val = langSelect?.value || 'en';
  return LANGUAGES[val] ? val : 'en';
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatRemainingBadge(seconds, owner) {
  if (owner) return 'Unlimited (Owner)';
  const mins = Math.ceil(Math.max(0, seconds) / 60);
  return `${mins} min/day left`;
}

function setStatus(msg, isError = false) {
  statusEl.textContent = msg || '';
  statusEl.style.color = isError ? '#b91c1c' : '#475569';
}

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

async function syncInitialUsage() {
  try {
    const res = await fetch('/api/speaking/usage', {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return;
    const data = await res.json();
    isOwnerUser = Boolean(data.isOwner);
    if (isOwnerUser) {
      quotaBadge.textContent = formatRemainingBadge(0, true);
      timerEl.textContent = '15:00';
    } else if (typeof data.remainingSeconds === 'number') {
      dailyRemainingSeconds = data.remainingSeconds;
      quotaBadge.textContent = formatRemainingBadge(dailyRemainingSeconds, false);
      timerEl.textContent = formatClock(dailyRemainingSeconds);
    }
  } catch {}
}

function flushActiveTurn() {
  const cleaned = activeText.replace(/\s+/g, ' ').trim();
  if (activeSpeaker && cleaned) {
    transcript.push({ speaker: activeSpeaker, text: cleaned });
    if (activeLineEl) {
      activeLineEl.innerHTML = `<strong>${activeSpeaker}:</strong> ${cleaned}`;
    }
  } else if (activeLineEl && !cleaned) {
    activeLineEl.remove();
  }
  activeSpeaker = null;
  activeText = '';
  activeLineEl = null;
}

function appendLiveTranscript(speaker, chunkText) {
  if (!chunkText) return;

  if (activeSpeaker && activeSpeaker !== speaker) {
    flushActiveTurn();
  }

  if (!activeSpeaker) {
    activeSpeaker = speaker;
    activeText = '';
    activeLineEl = document.createElement('p');
    activeLineEl.style.margin = '6px 0';
    activeLineEl.innerHTML = `<strong>${speaker}:</strong> `;
    logBox.appendChild(activeLineEl);
  }

  const needsSpace =
    activeText.length > 0 &&
    !activeText.endsWith(' ') &&
    !chunkText.startsWith(' ') &&
    !/^[.,!?;:'")\]}]/.test(chunkText);

  activeText += (needsSpace ? ' ' : '') + chunkText;
  const displayText = activeText.replace(/\s+/g, ' ').trimStart();
  activeLineEl.innerHTML = `<strong>${speaker}:</strong> ${displayText}`;
  logBox.scrollTop = logBox.scrollHeight;
}

function clearScheduledAudio() {
  for (const src of activeSources) {
    try { src.stop(); } catch {}
    try { src.disconnect(); } catch {}
  }
  activeSources.clear();
  nextPlayTime = audioCtx ? audioCtx.currentTime : 0;
}

function handleUserBargeIn() {
  clearScheduledAudio();
  if (activeSpeaker === 'Coach') {
    flushActiveTurn();
  }
  setStatus('Listening to you — speak naturally');
}

function playPcm24k(base64Data) {
  if (!audioCtx || !base64Data) return;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  const raw = atob(base64Data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  if (int16.length === 0) return;

  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;

  const audioBuffer = audioCtx.createBuffer(1, float32.length, 24000);
  audioBuffer.copyToChannel(float32, 0);

  const src = audioCtx.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(audioCtx.destination);
  activeSources.add(src);
  src.onended = () => activeSources.delete(src);

  const now = audioCtx.currentTime;
  const startAt = Math.max(now + 0.02, nextPlayTime);
  src.start(startAt);
  nextPlayTime = startAt + audioBuffer.duration;
}

function downsampleTo16k(float32Array, inputSampleRate) {
  if (inputSampleRate === 16000) return float32Array;
  const ratio = inputSampleRate / 16000;
  const newLength = Math.round(float32Array.length / ratio);
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(float32Array.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += float32Array[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : float32Array[start] || 0;
  }
  return result;
}

function float32ToBase64Pcm16(samples) {
  const pcm16 = new Int16Array(samples.length);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const abs = Math.abs(clamped);
    if (abs > peak) peak = abs;
    pcm16[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }
  const bytes = new Uint8Array(pcm16.buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return { base64: btoa(binary), peak };
}

async function recordUsedTime(secondsUsed) {
  if (isOwnerUser || secondsUsed <= 0) return;
  try {
    const res = await fetch('/api/speaking/usage', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ secondsUsed }),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (typeof data.remainingSeconds === 'number') {
      dailyRemainingSeconds = data.remainingSeconds;
      quotaBadge.textContent = formatRemainingBadge(dailyRemainingSeconds, false);
      timerEl.textContent = formatClock(dailyRemainingSeconds);
    }
  } catch (err) {
    console.error('Usage sync error:', err);
  }
}

async function fetchPostCallFeedback() {
  flushActiveTurn();
  if (transcript.length === 0) return;
  try {
    setStatus('Generating session summary...');
    const res = await fetch('/api/speaking/feedback', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ transcript, language: getSelectedLanguage() }),
    });
    if (!res.ok) {
      setStatus('Could not load session summary.', true);
      return;
    }
    const data = await res.json();
    host.querySelector('#fb-pattern').textContent = data.topPattern || '';
    host.querySelector('#fb-upgrade').textContent = data.naturalUpgrade || '';
    host.querySelector('#fb-drill').textContent = data.practiceDrill || '';
    feedbackBox.hidden = false;
    setStatus('');
  } catch (err) {
    console.error('Feedback error:', err);
    setStatus('Feedback request failed.', true);
  }
}

function startCountdown(expiresAtIso, startingRemainingSec) {
  const endTime = new Date(expiresAtIso).getTime();
  sessionStartedAtMs = Date.now();
  clearInterval(timerId);
  timerId = setInterval(() => {
    const remainingSec = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    timerEl.textContent = formatClock(isOwnerUser ? remainingSec : Math.min(startingRemainingSec, remainingSec));
    if (!isOwnerUser) {
      quotaBadge.textContent = formatRemainingBadge(remainingSec, false);
    }
    if (remainingSec === 0) {
      endSession();
    }
  }, 250);
}

async function startSession() {
  if (isEnding) return;
  callBtn.disabled = true;
  if (langSelect) langSelect.disabled = true;
  callBtn.textContent = 'Connecting...';
  setStatus('Requesting session token...');
  feedbackBox.hidden = true;
  transcript = [];
  activeSpeaker = null;
  activeText = '';
  activeLineEl = null;
  logBox.innerHTML = '';
  nextPlayTime = 0;
  sessionStartedAtMs = null;
  isSessionOpen = false;

  const langCode = getSelectedLanguage();
  const langCfg = LANGUAGES[langCode] || LANGUAGES.en;
  const instructions = buildCoachInstructions(langCode);

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const tokenRes = await fetch('/api/speaking/live-token', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ language: langCode }),
    });
    const tokenData = await tokenRes.json();

    if (!tokenRes.ok) {
      const msg = tokenData.error || `Token request failed (${tokenRes.status})`;
      setStatus(msg, true);
      alert(msg);
      await endSession({ skipFeedback: true, keepStatus: true });
      return;
    }

    isOwnerUser = Boolean(tokenData.isOwner);
    if (isOwnerUser) {
      quotaBadge.textContent = formatRemainingBadge(0, true);
    } else if (typeof tokenData.remainingSeconds === 'number') {
      dailyRemainingSeconds = tokenData.remainingSeconds;
      quotaBadge.textContent = formatRemainingBadge(dailyRemainingSeconds, false);
    }

    const ai = new GoogleGenAI({
      apiKey: tokenData.token,
      httpOptions: { apiVersion: 'v1beta' },
    });

    let greetingSent = false;
    const sendGreeting = (liveSession) => {
      if (!liveSession || !isSessionOpen || greetingSent || isEnding) return;
      greetingSent = true;
      try {
        liveSession.sendClientContent({
          turns: [
            {
              role: 'user',
              parts: [{ text: langCfg.greetingPrompt }],
            },
          ],
          turnComplete: true,
        });
      } catch (err) {
        greetingSent = false;
        console.error('Initial prompt error:', err);
        setStatus(`Prompt error: ${err.message || err}`, true);
      }
    };

    session = await ai.live.connect({
      model: LIVE_MODEL,
      config: {
        responseModalities: ['AUDIO'],
        systemInstruction: {
          parts: [{ text: instructions }],
        },
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: 'Aoede',
            },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
      callbacks: {
        onopen: () => {
          isSessionOpen = true;
          callBtn.disabled = false;
          callBtn.textContent = 'End Session';
          setStatus(`Connected (${langCfg.label}) — waiting for coach...`);
          startCountdown(tokenData.expiresAt, dailyRemainingSeconds);
          if (session) {
            sendGreeting(session);
          }
        },
        onmessage: (msg) => {
          const sc = msg?.serverContent;
          if (!sc) return;

          if (sc.interrupted) {
            clearScheduledAudio();
            if (activeSpeaker === 'Coach') {
              flushActiveTurn();
            }
          }

          if (sc.inputTranscription?.text) {
            handleUserBargeIn();
            appendLiveTranscript('You', sc.inputTranscription.text);
          }

          const parts = sc.modelTurn?.parts || [];
          let gotAudio = false;
          for (const part of parts) {
            if (part.inlineData?.data && String(part.inlineData.mimeType || 'audio/pcm').startsWith('audio/')) {
              playPcm24k(part.inlineData.data);
              gotAudio = true;
            }
          }
          if (gotAudio) {
            setStatus('Coach speaking — speak anytime to interrupt');
          }

          if (sc.outputTranscription?.text) {
            appendLiveTranscript('Coach', sc.outputTranscription.text);
          }

          if (sc.turnComplete) {
            flushActiveTurn();
            setStatus('Live — your turn to speak');
          }
        },
        onclose: (ev) => {
          isSessionOpen = false;
          console.warn('Live session closed:', ev);
          if (!isEnding) {
            setStatus(`Session closed (${ev?.code || ''} ${ev?.reason || ''})`.trim(), true);
          }
          endSession({ keepStatus: true });
        },
        onerror: (err) => {
          isSessionOpen = false;
          console.error('Live session error:', err);
          setStatus(`Live error: ${err?.message || err}`, true);
          endSession({ keepStatus: true });
        },
      },
    });

    sendGreeting(session);

    const inputRate = audioCtx.sampleRate || 48000;
    micSource = audioCtx.createMediaStreamSource(micStream);
    processor = audioCtx.createScriptProcessor(2048, 1, 1);
    silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;

    processor.onaudioprocess = (event) => {
      if (!session || !isSessionOpen || isEnding) return;
      const rawChannel = event.inputBuffer.getChannelData(0);
      const pcm16k = downsampleTo16k(rawChannel, inputRate);
      if (pcm16k.length === 0) return;

      const { base64, peak } = float32ToBase64Pcm16(pcm16k);
      if (peak > 0.04 && activeSources.size > 0) {
        handleUserBargeIn();
      }

      try {
        session.sendRealtimeInput({
          media: { data: base64, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch (err) {
        console.error('sendRealtimeInput error:', err);
      }
    };

    micSource.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(audioCtx.destination);
  } catch (err) {
    console.error('Failed to start speaking session:', err);
    setStatus(`Start failed: ${err?.message || err}`, true);
    await endSession({ skipFeedback: true, keepStatus: true });
  }
}

async function endSession(options = {}) {
  if (isEnding) return;
  isEnding = true;
  isSessionOpen = false;

  clearInterval(timerId);
  timerId = null;

  const elapsedSec = sessionStartedAtMs
    ? Math.max(1, Math.round((Date.now() - sessionStartedAtMs) / 1000))
    : 0;
  sessionStartedAtMs = null;

  const currentSession = session;
  session = null;

  clearScheduledAudio();

  if (processor) {
    try { processor.onaudioprocess = null; } catch {}
    try { processor.disconnect(); } catch {}
    processor = null;
  }
  if (micSource) {
    try { micSource.disconnect(); } catch {}
    micSource = null;
  }
  if (silentGain) {
    try { silentGain.disconnect(); } catch {}
    silentGain = null;
  }
  if (micStream) {
    try { micStream.getTracks().forEach((t) => t.stop()); } catch {}
    micStream = null;
  }
  if (currentSession) {
    try { currentSession.close(); } catch {}
  }
  if (audioCtx) {
    const ctx = audioCtx;
    audioCtx = null;
    try { await ctx.close(); } catch {}
  }

  callBtn.disabled = false;
  if (langSelect) langSelect.disabled = false;
  callBtn.textContent = 'Start Speaking Session';
  timerEl.textContent = isOwnerUser ? '15:00' : formatClock(dailyRemainingSeconds);

  if (elapsedSec > 0 && !isOwnerUser) {
    await recordUsedTime(elapsedSec);
  }

  if (!options.skipFeedback) {
    await fetchPostCallFeedback();
  } else if (!options.keepStatus) {
    setStatus('');
  }

  isEnding = false;
}

callBtn.addEventListener('click', () => (session ? endSession() : startSession()));
syncInitialUsage();
