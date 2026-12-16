import { GoogleGenAI } from 'https://esm.sh/@google/genai@3.7.0';
import { applySiteLanguage, getSavedSiteLanguage } from './site-i18n.js';

const LIVE_MODEL = 'gemini-4-live';
const DEFAULT_DAILY_SECONDS = 15 * 60;

const LANGUAGES = {
  en: {
    label: 'English',
    coachRules: `
Talk and think like a real, laid-back, sharp human friend and conversation partner—never like a script, teacher with a checklist, or bot.
Our main goal is helping the user speak English naturally and confidently, while having real, unscripted conversations.
Speak naturally in English. Keep responses short, casual, and conversational so it feels like a real two-way phone or voice call.
Listen closely to whatever the user actually says—including if they interrupt, change the subject, or speak casually—and respond directly to their real words and vibe.
Never read from a script, never use lists or bullet points, and only drop a quick natural English phrase or tip when it genuinely fits the moment.
`,
  },
  de: {
    label: 'German (Deutsch)',
    coachRules: `
Sprich und denke wie ein echter, entspannter, aufgeweckter Mensch im Gespräch—nie wie ein Skript, Lehrbuch oder Bot.
Unser Hauptziel ist es, dem Nutzer zu natürlichem, sicherem Englisch zu verhelfen, während ihr locker und echt miteinander redet.
Antworte auf natürlichem, lebendigem Deutsch in kurzen, echten Gesprächsbeiträgen.
Höre genau hin, was der Nutzer wirklich sagt—auch wenn er unterbricht oder das Thema wechselt—und reagiere direkt darauf. Keine Listen, keine Floskeln, kein Ablesen.
`,
  },
  ru: {
    label: 'Russian (Русский)',
    coachRules: `
Говори и думай как живой, непринуждённый и внимательный собеседник—никогда как по скрипту, учебнику или как бот.
Главная цель — помочь пользователю свободно и естественно говорить по-английски, при этом общаясь живо и по-человечески.
Отвечай на живом, естественном русском языке короткими репликами, как в настоящем разговоре.
Внимательно слушай, что именно говорит пользователь—в том числе если он перебивает или меняет тему—и реагируй прямо на его слова. Без списков, заготовок и робо-фраз.
`,
  },
  uz: {
    label: 'Uzbek (Oʻzbekcha)',
    coachRules: `
Xuddi tirik, samimiy, ziyrak va tabiiy suhbatdoshdek gapir va oʻyla—hech qachon yozma ssenariy, darslik yoki botdek gapirma.
Asosiy maqsad foydalanuvchining ingliz tilida tabiiy va ishonchli gapirishiga yordam berish, lekin muloqot haqiqiy, jonli suhbatdek borsin.
Tabiiy, jonli oʻzbek tilida (lotin yozuvida) qisqa va erkin gapir.
Foydalanuvchi nima deyayotganini—jumladan gapni boʻlsa yoki mavzuni oʻzgartirsa ham—diqqat bilan eshit va aynan oʻsha gapga javob ber. Roʻyxatlar va qolip gaplarsiz tabiiy suhbatlash.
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

const initialLang = getSavedSiteLanguage();

host.innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
    <h3 style="margin:0;">Live Speaking Partner</h3>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
      <label for="live-lang-select" style="font-size:0.875rem;color:#475569;">Language:</label>
      <select id="live-lang-select" style="padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:0.875rem;">
        <option value="en" ${initialLang === 'en' ? 'selected' : ''}>English</option>
        <option value="de" ${initialLang === 'de' ? 'selected' : ''}>German (Deutsch)</option>
        <option value="ru" ${initialLang === 'ru' ? 'selected' : ''}>Russian (Русский)</option>
        <option value="uz" ${initialLang === 'uz' ? 'selected' : ''}>Uzbek (Oʻzbekcha)</option>
      </select>
      <span id="live-quota-badge" style="font-size:0.9rem;color:#475569;">15 min/day</span>
    </div>
  </div>
  <div style="display:flex;align-items:center;gap:12px;margin-top:12px;flex-wrap:wrap;">
    <button id="live-call-btn" type="button" style="padding:10px 16px;border-radius:8px;border:none;background:#0f172a;color:#fff;cursor:pointer;">Start Speaking Session</button>
    <button id="live-download-pdf-btn" type="button" style="padding:10px 14px;border-radius:8px;border:1px solid #0f172a;background:#fff;color:#0f172a;cursor:pointer;font-weight:600;">Download Transcript (PDF)</button>
    <span id="live-timer" style="font-variant-numeric:tabular-nums;font-weight:600;">15:00</span>
    <span id="live-mic-meter" style="font-size:0.8rem;padding:3px 8px;border-radius:999px;background:#f1f5f9;color:#475569;">Mic: idle</span>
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
const micMeterEl = host.querySelector('#live-mic-meter');
const statusEl = host.querySelector('#live-status');
const logBox = host.querySelector('#live-transcript-box');
const feedbackBox = host.querySelector('#live-feedback-box');

let session = null;
let isSessionOpen = false;
let audioCtx = null;
let outputGain = null;
let micStream = null;
let micSource = null;
let processor = null;
let silentGain = null;
let pcmQueue = [];
let playbackPumpId = null;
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
let lastVoiceDetectedAt = 0;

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

function setMicMeter(active) {
  if (!micMeterEl) return;
  if (!isSessionOpen) {
    micMeterEl.textContent = 'Mic: idle';
    micMeterEl.style.background = '#f1f5f9';
    micMeterEl.style.color = '#475569';
    return;
  }
  if (active) {
    micMeterEl.textContent = 'Mic: hearing you';
    micMeterEl.style.background = '#dcfce7';
    micMeterEl.style.color = '#166534';
  } else {
    micMeterEl.textContent = 'Mic: ready';
    micMeterEl.style.background = '#eff6ff';
    micMeterEl.style.color = '#1d4ed8';
  }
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

function commitActiveTurn() {
  const cleaned = activeText.replace(/\s+/g, ' ').trim();
  if (activeSpeaker && cleaned) {
    const lastEntry = transcript[transcript.length - 1];
    if (lastEntry && lastEntry.speaker === activeSpeaker && activeLineEl?.dataset.committed === 'true') {
      lastEntry.text = `${lastEntry.text} ${cleaned}`.replace(/\s+/g, ' ').trim();
    } else {
      transcript.push({ speaker: activeSpeaker, text: cleaned });
      if (activeLineEl) activeLineEl.dataset.committed = 'true';
    }
    if (activeLineEl) {
      const fullText = transcript[transcript.length - 1]?.text || cleaned;
      activeLineEl.innerHTML = `<strong>${activeSpeaker}:</strong> ${fullText}`;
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
    commitActiveTurn();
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

const LIVE_SAMPLE_RATE = 24000;
const TARGET_JITTER_LEAD_SEC = 0.18;
const MIN_START_BUFFER_SEC = 0.14;
const MAX_QUEUED_CHUNKS_SEC = 1.2;

function getQueuedSamplesCount() {
  let total = 0;
  for (const c of pcmQueue) total += c.length;
  return total;
}

function trimExcessBufferIfLagging() {
  const maxSamples = Math.floor(MAX_QUEUED_CHUNKS_SEC * LIVE_SAMPLE_RATE);
  let total = getQueuedSamplesCount();
  while (pcmQueue.length > 1 && total > maxSamples) {
    const dropped = pcmQueue.shift();
    total -= dropped.length;
  }
}

function drainQueuedPcmToBuffer() {
  const totalSamples = getQueuedSamplesCount();
  if (totalSamples === 0) return null;
  const merged = new Float32Array(totalSamples);
  let offset = 0;
  while (pcmQueue.length > 0) {
    const chunk = pcmQueue.shift();
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

function clearScheduledAudio() {
  pcmQueue = [];
  for (const srcNode of activeSources) {
    try {
      if (outputGain && audioCtx) {
        const t = audioCtx.currentTime;
        try { srcNode.stop(t + 0.006); } catch { srcNode.stop(); }
      } else {
        srcNode.stop();
      }
    } catch {}
    try { srcNode.disconnect(); } catch {}
  }
  activeSources.clear();
  nextPlayTime = audioCtx ? audioCtx.currentTime : 0;
}

function scheduleFloatSamples(float32) {
  if (!audioCtx || !outputGain || !float32 || float32.length === 0) return;
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  const audioBuffer = audioCtx.createBuffer(1, float32.length, LIVE_SAMPLE_RATE);
  audioBuffer.copyToChannel(float32, 0);

  // Micro crossfade/de-click on edges (up to 4ms) so buffer joins never pop
  const fadeSamples = Math.min(Math.floor(LIVE_SAMPLE_RATE * 0.004), Math.floor(float32.length / 4));
  if (fadeSamples > 1) {
    const ch = audioBuffer.getChannelData(0);
    for (let i = 0; i < fadeSamples; i++) {
      const g = i / fadeSamples;
      ch[i] *= g;
      ch[ch.length - 1 - i] *= g;
    }
  }

  const srcNode = audioCtx.createBufferSource();
  srcNode.buffer = audioBuffer;
  srcNode.connect(outputGain);
  activeSources.add(srcNode);
  srcNode.onended = () => {
    activeSources.delete(srcNode);
    try { srcNode.disconnect(); } catch {}
  };

  const now = audioCtx.currentTime;
  if (nextPlayTime < now + 0.02) {
    nextPlayTime = now + TARGET_JITTER_LEAD_SEC;
  }
  srcNode.start(nextPlayTime);
  nextPlayTime += audioBuffer.duration;
}

function pumpAudioQueue() {
  if (!audioCtx || !outputGain || pcmQueue.length === 0) return;
  trimExcessBufferIfLagging();

  const now = audioCtx.currentTime;
  const bufferedAheadSec = Math.max(0, nextPlayTime - now);
  const queuedSec = getQueuedSamplesCount() / LIVE_SAMPLE_RATE;

  // Wait briefly until enough audio accumulates to absorb network jitter cleanly
  if (bufferedAheadSec < 0.05 && queuedSec < MIN_START_BUFFER_SEC) {
    return;
  }

  if (bufferedAheadSec < 0.65) {
    const merged = drainQueuedPcmToBuffer();
    if (merged && merged.length > 0) {
      scheduleFloatSamples(merged);
    }
  }
}

function enqueuePcm24k(base64Data) {
  if (!base64Data) return;
  const raw = atob(base64Data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  if (int16.length === 0) return;

  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;

  pcmQueue.push(float32);
  pumpAudioQueue();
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
  commitActiveTurn();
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
  setStatus('Connecting...');
  feedbackBox.hidden = true;
  transcript = [];
  activeSpeaker = null;
  activeText = '';
  activeLineEl = null;
  logBox.innerHTML = '';
  pcmQueue = [];
  nextPlayTime = 0;
  sessionStartedAtMs = null;
  isSessionOpen = false;

  const langCode = getSelectedLanguage();
  const instructions = buildCoachInstructions(langCode);

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    outputGain = audioCtx.createGain();
    outputGain.gain.value = 1.0;
    outputGain.connect(audioCtx.destination);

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
          setStatus('Live — speak anytime');
          setMicMeter(false);
          startCountdown(tokenData.expiresAt, dailyRemainingSeconds);
        },
        onmessage: (msg) => {
          const sc = msg?.serverContent;
          if (!sc) return;

          if (sc.interrupted) {
            clearScheduledAudio();
            if (activeSpeaker === 'Coach') {
              commitActiveTurn();
            }
          }

          if (sc.inputTranscription?.text) {
            clearScheduledAudio();
            appendLiveTranscript('You', sc.inputTranscription.text);
          }

          const parts = sc.modelTurn?.parts || [];
          let gotAudio = false;
          for (const part of parts) {
            if (part.inlineData?.data && String(part.inlineData.mimeType || 'audio/pcm').startsWith('audio/')) {
              enqueuePcm24k(part.inlineData.data);
              gotAudio = true;
            }
          }
          if (gotAudio) {
            setStatus('Coach speaking — speak anytime');
          }

          if (sc.outputTranscription?.text) {
            appendLiveTranscript('Coach', sc.outputTranscription.text);
          }

          if (sc.turnComplete) {
            commitActiveTurn();
            setStatus('Live — speak anytime');
          }
        },
        onclose: (ev) => {
          isSessionOpen = false;
          setMicMeter(false);
          console.warn('Live session closed:', ev);
          if (!isEnding) {
            setStatus(`Session closed (${ev?.code || ''} ${ev?.reason || ''})`.trim(), true);
          }
          endSession({ keepStatus: true });
        },
        onerror: (err) => {
          isSessionOpen = false;
          setMicMeter(false);
          console.error('Live session error:', err);
          setStatus(`Live error: ${err?.message || err}`, true);
          endSession({ keepStatus: true });
        },
      },
    });

    playbackPumpId = setInterval(pumpAudioQueue, 60);

    const inputRate = audioCtx.sampleRate || 48000;
    micSource = audioCtx.createMediaStreamSource(micStream);
    processor = audioCtx.createScriptProcessor(4096, 1, 1);
    silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;

    processor.onaudioprocess = (event) => {
      if (!session || !isSessionOpen || isEnding) return;
      const rawChannel = event.inputBuffer.getChannelData(0);
      const pcm16k = downsampleTo16k(rawChannel, inputRate);
      if (pcm16k.length === 0) return;

      const { base64, peak } = float32ToBase64Pcm16(pcm16k);
      const now = Date.now();
      if (peak > 0.035) {
        lastVoiceDetectedAt = now;
        setMicMeter(true);
        if (activeSources.size > 0 || pcmQueue.length > 0) {
          clearScheduledAudio();
        }
      } else if (now - lastVoiceDetectedAt > 300) {
        setMicMeter(false);
      }

      try {
        session.sendRealtimeInput({
          audio: {
            data: base64,
            mimeType: 'audio/pcm;rate=16000',
          },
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
  setMicMeter(false);

  clearInterval(timerId);
  timerId = null;

  clearInterval(playbackPumpId);
  playbackPumpId = null;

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
  if (outputGain) {
    try { outputGain.disconnect(); } catch {}
    outputGain = null;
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

langSelect?.addEventListener('change', () => {
  applySiteLanguage(getSelectedLanguage());
});

callBtn.addEventListener('click', () => (session ? endSession() : startSession()));
applySiteLanguage(initialLang);
syncInitialUsage();

const downloadPdfBtn = host.querySelector("#live-download-pdf-btn");

function sanitizePdfText(input) {
  return String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapPdfLines(text, maxChars = 88) {
  const paragraphs = String(text || "").split(/\r?\n/);
  const lines = [];
  for (const para of paragraphs) {
    const clean = para.trim();
    if (!clean) {
      lines.push("");
      continue;
    }
    const words = clean.split(/\s+/);
    let current = "";
    for (const w of words) {
      if (!current) {
        current = w;
      } else if (current.length + 1 + w.length <= maxChars) {
        current += " " + w;
      } else {
        lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function buildConversationPdfBytes(lines) {
  const PAGE_W = 612;
  const PAGE_H = 792;
  const MARGIN_X = 50;
  const TOP_Y = 742;
  const BOTTOM_Y = 54;
  const LINE_H = 15;
  const maxLinesPerPage = Math.max(1, Math.floor((TOP_Y - BOTTOM_Y) / LINE_H));

  const pages = [];
  for (let i = 0; i < lines.length; i += maxLinesPerPage) {
    pages.push(lines.slice(i, i + maxLinesPerPage));
  }
  if (pages.length === 0) pages.push(["(No transcript lines recorded)"]);

  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj("");
  const pagesId = addObj("");
  const fontId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageIds = [];

  for (const pageLines of pages) {
    let streamOps = "BT\n/F1 10.5 Tf\n" + LINE_H + " TL\n" + MARGIN_X + " " + TOP_Y + " Td\n";
    let first = true;
    for (const rawLine of pageLines) {
      const escaped = sanitizePdfText(rawLine);
      if (first) {
        streamOps += "(" + escaped + ") Tj\n";
        first = false;
      } else {
        streamOps += "T* (" + escaped + ") Tj\n";
      }
    }
    streamOps += "ET";

    const contentId = addObj(
      "<< /Length " + streamOps.length + " >>\nstream\n" + streamOps + "\nendstream"
    );
    const pageId = addObj(
      "<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + PAGE_W + " " + PAGE_H + "] " +
      "/Resources << /Font << /F1 " + fontId + " 0 R >> >> /Contents " + contentId + " 0 R >>"
    );
    pageIds.push(pageId);
  }

  objects[pagesId - 1] =
    "<< /Type /Pages /Kids [" + pageIds.map((id) => id + " 0 R").join(" ") + "] /Count " + pageIds.length + " >>";
  objects[catalogId - 1] =
    "<< /Type /Catalog /Pages " + pagesId + " 0 R >>";

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += (i + 1) + " 0 obj\n" + objects[i] + "\nendobj\n";
  }

  const xrefStart = pdf.length;
  pdf += "xref\n0 " + (objects.length + 1) + "\n";
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalogId + " 0 R >>\nstartxref\n" + xrefStart + "\n%%EOF";

  return new TextEncoder().encode(pdf);
}

function exportTranscriptAsPdf() {
  const entries = Array.isArray(transcript) ? [...transcript] : [];
  if (activeSpeaker && activeText && activeText.trim()) {
    entries.push({ speaker: activeSpeaker, text: activeText.trim() });
  }

  const langName = LANGUAGES[getSelectedLanguage()] || getSelectedLanguage();
  const nowStr = new Date().toLocaleString();
  const lines = [
    "LIVE SPEAKING PARTNER - CONVERSATION TRANSCRIPT",
    "Generated: " + nowStr + "   |   Language: " + langName,
    "--------------------------------------------------------------------------------",
    ""
  ];

  if (entries.length === 0) {
    lines.push("No conversation turns recorded yet.");
  } else {
    entries.forEach((turn, idx) => {
      const who = turn.speaker === "coach" ? "Coach" : "You";
      const wrapped = wrapPdfLines(who + ": " + (turn.text || ""), 86);
      lines.push(...wrapped);
      if (idx < entries.length - 1) lines.push("");
    });
  }

  if (feedbackBox && !feedbackBox.hidden) {
    const pat = host.querySelector("#fb-pattern")?.textContent?.trim() || "";
    const upg = host.querySelector("#fb-upgrade")?.textContent?.trim() || "";
    const drl = host.querySelector("#fb-drill")?.textContent?.trim() || "";
    if (pat || upg || drl) {
      lines.push("");
      lines.push("--------------------------------------------------------------------------------");
      lines.push("POST-SESSION COACHING SUMMARY");
      if (pat) lines.push(...wrapPdfLines("Main Pattern to Fix: " + pat, 86));
      if (upg) lines.push(...wrapPdfLines("Natural Upgrade: " + upg, 86));
      if (drl) lines.push(...wrapPdfLines("Next Practice Drill: " + drl, 86));
    }
  }

  const pdfBytes = buildConversationPdfBytes(lines);
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  a.href = url;
  a.download = "speaking-transcript-" + stamp + ".pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

downloadPdfBtn?.addEventListener("click", exportTranscriptAsPdf);
