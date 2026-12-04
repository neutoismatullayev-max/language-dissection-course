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

  <div id="live-auth-bar" style="margin-top:12px;padding:12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-direction:column;gap:8px;">
    <div id="live-auth-signed-out" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <span style="font-size:0.875rem;font-weight:600;color:#0f172a;">Create an account or log in to start speaking</span>
      <input id="auth-name-input" type="text" placeholder="Name (for sign up)" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:0.875rem;min-width:140px;" />
      <input id="auth-email-input" type="email" placeholder="Email" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:0.875rem;min-width:180px;" />
      <input id="auth-password-input" type="password" placeholder="Password (min 6 chars)" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:0.875rem;min-width:160px;" />
      <button id="auth-signup-btn" type="button" style="padding:7px 12px;border-radius:8px;border:none;background:#2563eb;color:#fff;font-size:0.875rem;cursor:pointer;">Sign Up</button>
      <button id="auth-login-btn" type="button" style="padding:7px 12px;border-radius:8px;border:1px solid #0f172a;background:#fff;color:#0f172a;font-size:0.875rem;cursor:pointer;">Log In</button>
    </div>
    <div id="live-auth-signed-in" style="display:none;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <span id="auth-user-label" style="font-size:0.875rem;color:#0f172a;font-weight:500;"></span>
      <button id="auth-logout-btn" type="button" style="padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:0.875rem;cursor:pointer;">Log Out</button>
    </div>
    <div id="auth-message" style="font-size:0.82rem;color:#475569;min-height:16px;"></div>
  </div>

  <div style="display:flex;align-items:center;gap:12px;margin-top:12px;flex-wrap:wrap;">
    <button id="live-call-btn" type="button" style="padding:10px 16px;border-radius:8px;border:none;background:#0f172a;color:#fff;cursor:pointer;">Start Speaking Session</button>
    <span id="live-timer" style="font-variant-numeric:tabular-nums;font-weight:600;">15:00</span>
    <span id="live-mic-meter" style="font-size:0.8rem;padding:3px 8px;border-radius:999px;background:#f1f5f9;color:#475569;">Mic: idle</span>
    <span id="live-status" style="font-size:0.875rem;color:#475569;"></span>
  </div>
  <div id="voice-recorder-panel" style="margin-top:12px;padding:12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;flex-direction:column;gap:10px;">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
      <button id="voice-rec-btn" type="button" style="padding:9px 14px;border-radius:8px;border:none;background:#0284c7;color:#fff;font-weight:600;cursor:pointer;">Start</button>
      <span id="voice-rec-timer" style="font-variant-numeric:tabular-nums;font-size:0.875rem;color:#334155;">00:00</span>
      <span id="voice-rec-status" style="font-size:0.85rem;color:#475569;">Standalone voice take &amp; filler check</span>
    </div>
    <div id="voice-recording-clip" style="display:none;flex-direction:column;gap:8px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <audio id="voice-rec-audio" controls style="height:34px;max-width:100%;"></audio>
        <a id="voice-rec-download" download="speaking-take.webm" style="font-size:0.85rem;font-weight:600;color:#0284c7;text-decoration:none;">Save</a>
      </div>
      <div id="voice-rec-transcript" style="font-size:0.875rem;line-height:1.5;color:#0f172a;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:10px;"></div>
    </div>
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

const signedOutBox = host.querySelector('#live-auth-signed-out');
const signedInBox = host.querySelector('#live-auth-signed-in');
const authUserLabel = host.querySelector('#auth-user-label');
const authMsgEl = host.querySelector('#auth-message');
const nameInput = host.querySelector('#auth-name-input');
const emailInput = host.querySelector('#auth-email-input');
const passwordInput = host.querySelector('#auth-password-input');
const signupBtn = host.querySelector('#auth-signup-btn');
const loginBtn = host.querySelector('#auth-login-btn');
const logoutBtn = host.querySelector('#auth-logout-btn');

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
let isAuthenticated = false;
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

function setAuthMessage(msg, isError = false) {
  if (!authMsgEl) return;
  authMsgEl.textContent = msg || '';
  authMsgEl.style.color = isError ? '#b91c1c' : '#15803d';
}

function renderAuthState(user) {
  isAuthenticated = Boolean(user);
  if (isAuthenticated) {
    signedOutBox.style.display = 'none';
    signedInBox.style.display = 'flex';
    const labelName = user.name ? `${user.name} (${user.email})` : user.email;
    authUserLabel.textContent = `Signed in as ${labelName}`;
  } else {
    signedOutBox.style.display = 'flex';
    signedInBox.style.display = 'none';
    authUserLabel.textContent = '';
  }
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

async function syncCurrentUserAndUsage() {
  try {
    const meRes = await fetch('/api/me', {
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (meRes.ok) {
      const meData = await meRes.json();
      renderAuthState(meData.authenticated ? meData.user : null);
    }
  } catch {}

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

async function handleAuthSubmit(mode) {
  const name = nameInput?.value?.trim() || '';
  const email = emailInput?.value?.trim() || '';
  const password = passwordInput?.value || '';

  if (!email || !password) {
    setAuthMessage('Please enter your email and password.', true);
    return;
  }

  const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
  try {
    setAuthMessage(mode === 'signup' ? 'Creating account...' : 'Logging in...', false);
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthMessage(data.error || 'Authentication failed.', true);
      return;
    }
    passwordInput.value = '';
    setAuthMessage(mode === 'signup' ? 'Account created! You can start speaking now.' : 'Logged in!', false);
    renderAuthState(data.user);
    await syncCurrentUserAndUsage();
    applySiteLanguage(getSelectedLanguage());
  } catch (err) {
    setAuthMessage(err?.message || 'Could not reach authentication server.', true);
  }
}

async function handleLogout() {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {}
  renderAuthState(null);
  isOwnerUser = false;
  dailyRemainingSeconds = DEFAULT_DAILY_SECONDS;
  quotaBadge.textContent = formatRemainingBadge(dailyRemainingSeconds, false);
  timerEl.textContent = formatClock(dailyRemainingSeconds);
  setAuthMessage('Logged out.', false);
  applySiteLanguage(getSelectedLanguage());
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

function clearScheduledAudio() {
  pcmQueue = [];
  for (const src of activeSources) {
    try { src.stop(); } catch {}
    try { src.disconnect(); } catch {}
  }
  activeSources.clear();
  nextPlayTime = audioCtx ? audioCtx.currentTime : 0;
}

function scheduleFloatSamples(float32) {
  if (!audioCtx || !outputGain || float32.length === 0) return;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  const audioBuffer = audioCtx.createBuffer(1, float32.length, 24000);
  audioBuffer.copyToChannel(float32, 0);

  const src = audioCtx.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(outputGain);
  activeSources.add(src);
  src.onended = () => activeSources.delete(src);

  const now = audioCtx.currentTime;
  if (nextPlayTime < now + 0.03) {
    nextPlayTime = now + 0.08;
  }
  src.start(nextPlayTime);
  nextPlayTime += audioBuffer.duration;
}

function pumpAudioQueue() {
  if (!audioCtx || !outputGain || pcmQueue.length === 0) return;
  const now = audioCtx.currentTime;
  while (pcmQueue.length > 0 && nextPlayTime - now < 0.35) {
    const chunk = pcmQueue.shift();
    scheduleFloatSamples(chunk);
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
  if (!isAuthenticated) {
    setAuthMessage('Please sign up or log in above before starting a live session.', true);
    emailInput?.focus();
    return;
  }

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

signupBtn?.addEventListener('click', () => handleAuthSubmit('signup'));
loginBtn?.addEventListener('click', () => handleAuthSubmit('login'));
logoutBtn?.addEventListener('click', handleLogout);

langSelect?.addEventListener('change', () => {
  applySiteLanguage(getSelectedLanguage());
});

callBtn.addEventListener('click', () => (session ? endSession() : startSession()));
applySiteLanguage(initialLang);
syncCurrentUserAndUsage();

const recBtn = host.querySelector("#voice-rec-btn");
const recTimerEl = host.querySelector("#voice-rec-timer");
const recStatusEl = host.querySelector("#voice-rec-status");
const recClipBox = host.querySelector("#voice-recording-clip");
const recAudioEl = host.querySelector("#voice-rec-audio");
const recDownloadEl = host.querySelector("#voice-rec-download");
const recTranscriptEl = host.querySelector("#voice-rec-transcript");

let mediaRecorder = null;
let recChunks = [];
let recStream = null;
let recInterval = null;
let recSeconds = 0;
let lastBlobUrl = null;

const FILLER_REGEX = /\b(um+|uh+|er+|ah+|hmm+|mm+|like|you know|sort of|kind of|i mean)\b/gi;

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll(""", "&quot;");
}

function highlightFillers(text) {
  const safe = escapeHtml(text);
  return safe.replace(FILLER_REGEX, (m) => `<mark style="background:#fef08a;color:#854d0e;padding:1px 4px;border-radius:4px;font-weight:600;">${m}</mark>`);
}

function formatRecClock(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

async function transcribeRecording(blob) {
  recStatusEl.textContent = "Transcribing & checking fillers...";
  recTranscriptEl.innerHTML = "<em style=\"color:#64748b;\">Processing audio...</em>";
  try {
    const fd = new FormData();
    fd.append("audio", blob, "speaking-take.webm");
    fd.append("language", getSelectedLanguage());

    const res = await fetch("/api/speaking/transcribe", {
      method: "POST",
      credentials: "include",
      body: fd
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Transcription failed");
    }

    const verbatim = data.verbatimTranscript || data.transcript || "";
    const clean = data.cleanTranscript || verbatim;
    const fillerCount = typeof data.fillerCount === "number"
      ? data.fillerCount
      : (verbatim.match(FILLER_REGEX) || []).length;

    recStatusEl.textContent = `Done — ${fillerCount} filler${fillerCount === 1 ? "" : "s"} detected`;
    recTranscriptEl.innerHTML = `
      <div><strong>Verbatim (fillers highlighted):</strong> ${highlightFillers(verbatim) || "<em>No speech detected</em>"}</div>
      <div style="margin-top:6px;color:#334155;"><strong>Clean:</strong> ${escapeHtml(clean) || "<em>—</em>"}</div>
    `;
  } catch (err) {
    recStatusEl.textContent = err.message || "Transcription failed";
    recTranscriptEl.innerHTML = `<span style="color:#dc2626;">${escapeHtml(err.message || "Could not transcribe take")}</span>`;
  }
}

async function startVoiceTake() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    recStatusEl.textContent = "Audio recording is not supported in this browser.";
    return;
  }
  try {
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = [];
    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : (MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "");
    mediaRecorder = mimeType ? new MediaRecorder(recStream, { mimeType }) : new MediaRecorder(recStream);

    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recChunks.push(ev.data);
    };

    mediaRecorder.onstop = async () => {
      clearInterval(recInterval);
      recInterval = null;
      if (recStream) {
        recStream.getTracks().forEach((t) => t.stop());
        recStream = null;
      }
      const blob = new Blob(recChunks, { type: mediaRecorder?.mimeType || "audio/webm" });
      if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
      lastBlobUrl = URL.createObjectURL(blob);

      recAudioEl.src = lastBlobUrl;
      recDownloadEl.href = lastBlobUrl;
      recClipBox.style.display = "flex";
      recBtn.textContent = "Start";
      recBtn.style.background = "#0284c7";
      await transcribeRecording(blob);
    };

    recSeconds = 0;
    recTimerEl.textContent = "00:00";
    recStatusEl.textContent = "Recording... click Stop when finished";
    recBtn.textContent = "Stop";
    recBtn.style.background = "#dc2626";
    mediaRecorder.start(250);

    recInterval = setInterval(() => {
      recSeconds += 1;
      recTimerEl.textContent = formatRecClock(recSeconds);
    }, 1000);
  } catch (err) {
    recStatusEl.textContent = err.message || "Microphone permission denied";
  }
}

function stopVoiceTake() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
}

recBtn?.addEventListener("click", () => {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    stopVoiceTake();
  } else {
    startVoiceTake();
  }
});
