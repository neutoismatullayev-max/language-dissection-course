const express = require('express');
const crypto = require('crypto');
const { GoogleGenAI } = require('@google/genai');

const DAILY_LIMIT_SECONDS = 15 * 60; // 15 minutes per day
const SESSION_COOKIE_NAME = 'lds_session';

// Add your numeric app_users.id values here (or set SPEAKING_OWNER_IDS="1,2" in env)
const DEFAULT_OWNER_IDS = [1];

const LANGUAGE_COACH_INSTRUCTIONS = {
  en: `
You are a warm, sharp, natural English speaking partner on a live voice call.
Speak and respond in English.
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action—such as repeating the upgraded phrase smoothly, pausing slightly before key words, or answering the next prompt with a specific structure.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  de: `
You are a warm, sharp, natural German speaking partner on a live voice call.
Speak and respond in natural German (Deutsch).
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant in German so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action in German.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  ru: `
You are a warm, sharp, natural Russian speaking partner on a live voice call.
Speak and respond in natural Russian (Русский).
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant in Russian so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action in Russian.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
  uz: `
You are a warm, sharp, natural Uzbek speaking partner on a live voice call.
Speak and respond in natural Uzbek (Oʻzbekcha, Latin script).
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant in Uzbek so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action in Uzbek.
Never use bullet points, markdown symbols, asterisks, or emojis.
`,
};

function getInstructionsForLanguage(lang) {
  const key = String(lang || 'en').toLowerCase();
  return (LANGUAGE_COACH_INSTRUCTIONS[key] || LANGUAGE_COACH_INSTRUCTIONS.en).trim();
}

function getOwnerIdSet() {
  const set = new Set(DEFAULT_OWNER_IDS.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0));
  const rawEnv = process.env.SPEAKING_OWNER_IDS || '';
  for (const part of String(rawEnv).split(',')) {
    const id = Number(part.trim());
    if (Number.isInteger(id) && id > 0) set.add(id);
  }
  return set;
}

function parseCookieHeader(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function createCookieUserResolver(sessionSecret) {
  const secretKey = sessionSecret || process.env.SESSION_SECRET || '';
  return function resolveUserId(req) {
    if (req.authUser?.id) return Number(req.authUser.id);
    if (req.user?.id) return Number(req.user.id);
    if (!secretKey) return null;

    const cookies = parseCookieHeader(req.headers?.cookie || '');
    const rawToken = cookies[SESSION_COOKIE_NAME];
    if (!rawToken || !rawToken.includes('.')) return null;

    const [payloadB64, sig] = rawToken.split('.');
    if (!payloadB64 || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', secretKey)
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (parsed && typeof parsed.userId === 'number' && (!parsed.exp || Date.now() < parsed.exp)) {
        return Number(parsed.userId);
      }
    } catch {
      return null;
    }
    return null;
  };
}

function createSpeakingLiveRouter({ getPool, sessionSecret }) {
  const router = express.Router();
  const resolveUserId = createCookieUserResolver(sessionSecret);
  const ownerIds = getOwnerIdSet();
  let tableReady = false;

  async function ensureTimeQuotaTable(pool) {
    if (tableReady || !pool) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS speaking_live_time_usage (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
        seconds_used INTEGER NOT NULL DEFAULT 0,
        UNIQUE(user_id, usage_date)
      )
    `);
    tableReady = true;
  }

  async function getRemainingSeconds(pool, userId) {
    const res = await pool.query(
      `SELECT seconds_used FROM speaking_live_time_usage WHERE user_id = $1 AND usage_date = CURRENT_DATE`,
      [userId]
    );
    const used = Number(res.rows?.[0]?.seconds_used || 0);
    return Math.max(0, DAILY_LIMIT_SECONDS - used);
  }

  router.get('/api/speaking/usage', async (req, res) => {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.json({
        authenticated: false,
        isOwner: false,
        dailyLimitSeconds: DAILY_LIMIT_SECONDS,
        remainingSeconds: DAILY_LIMIT_SECONDS,
      });
    }

    if (ownerIds.has(userId)) {
      return res.json({
        authenticated: true,
        isOwner: true,
        dailyLimitSeconds: DAILY_LIMIT_SECONDS,
        remainingSeconds: null,
      });
    }

    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: 'Database unavailable for speaking quota.' });
    }

    try {
      await ensureTimeQuotaTable(pool);
      const remainingSeconds = await getRemainingSeconds(pool, userId);
      return res.json({
        authenticated: true,
        isOwner: false,
        dailyLimitSeconds: DAILY_LIMIT_SECONDS,
        remainingSeconds,
      });
    } catch (err) {
      console.error('Failed to fetch speaking usage:', err);
      return res.status(500).json({ error: 'Could not check speaking usage.' });
    }
  });

  router.post('/api/speaking/live-token', express.json(), async (req, res) => {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Please sign in to start a live speaking session.' });
    }

    const isOwner = ownerIds.has(userId);
    let remainingSeconds = null;

    if (!isOwner) {
      const pool = getPool();
      if (!pool) {
        return res.status(503).json({ error: 'Database unavailable for speaking quota.' });
      }

      try {
        await ensureTimeQuotaTable(pool);
        remainingSeconds = await getRemainingSeconds(pool, userId);
        if (remainingSeconds <= 0) {
          return res.status(429).json({
            error: 'Daily limit of 15 minutes reached. Come back tomorrow!',
            remainingSeconds: 0,
            isOwner: false,
          });
        }
      } catch (err) {
        console.error('Failed to read speaking usage:', err);
        return res.status(500).json({ error: 'Could not check speaking quota.' });
      }
    }

    try {
      const instructions = getInstructionsForLanguage(req.body?.language);
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { apiVersion: 'v1beta' },
      });

      const allowedMs = isOwner ? 15 * 60 * 1000 : remainingSeconds * 1000;
      const now = Date.now();
      const newSessionExpireTime = new Date(now + 60 * 1000).toISOString();
      const expireTime = new Date(now + allowedMs).toISOString();

      const tokenResponse = await ai.authTokens.create({
        config: {
          uses: 1,
          newSessionExpireTime,
          expireTime,
          liveConnectConstraints: {
            model: 'gemini-4-live',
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
          },
        },
      });

      res.set('Cache-Control', 'no-store');
      return res.json({
        token: tokenResponse.name,
        expiresAt: expireTime,
        remainingSeconds,
        isOwner,
      });
    } catch (err) {
      console.error('Failed to create ephemeral token:', err);
      return res.status(500).json({ error: 'Could not start live speaking session.' });
    }
  });

  router.post('/api/speaking/usage', express.json(), async (req, res) => {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (ownerIds.has(userId)) {
      return res.json({ isOwner: true, remainingSeconds: null });
    }

    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: 'Database unavailable' });
    }

    const rawSeconds = Number(req.body?.secondsUsed ?? 0);
    const secondsToAdd = Math.max(0, Math.min(DAILY_LIMIT_SECONDS, Math.round(rawSeconds)));

    try {
      await ensureTimeQuotaTable(pool);
      if (secondsToAdd > 0) {
        await pool.query(
          `INSERT INTO speaking_live_time_usage (user_id, usage_date, seconds_used)
           VALUES ($1, CURRENT_DATE, $2)
           ON CONFLICT (user_id, usage_date)
           DO UPDATE SET seconds_used = LEAST($3, speaking_live_time_usage.seconds_used + $2)`,
          [userId, secondsToAdd, DAILY_LIMIT_SECONDS]
        );
      }
      const remainingSeconds = await getRemainingSeconds(pool, userId);
      return res.json({ isOwner: false, remainingSeconds });
    } catch (err) {
      console.error('Failed to record speaking usage:', err);
      return res.status(500).json({ error: 'Could not save speaking time.' });
    }
  });

  router.post('/api/speaking/feedback', express.json(), async (req, res) => {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { transcript, language } = req.body || {};
    if (!Array.isArray(transcript) || transcript.length === 0) {
      return res.status(400).json({ error: 'Transcript is required for feedback.' });
    }

    try {
      const langCode = String(language || 'en').toLowerCase();
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const formattedLog = transcript
        .slice(-40)
        .map((item) => `${item.speaker}: ${item.text}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `Analyze this spoken practice transcript (language code: ${langCode}) and give concise, practical feedback:\n\n${formattedLog}`,
        config: {
          systemInstruction: `
You are a speaking coach reviewing a learner's voice session in language "${langCode}" (en = English, de = German, ru = Russian, uz = Uzbek).
Write the response fields in that target language unless quoting learner words.
Return ONLY valid JSON with this exact shape:
{
  "topPattern": "One clear recurring mistake or hesitation/pacing issue to fix next",
  "naturalUpgrade": "A natural, fluent way to express one key idea from the session",
  "practiceDrill": "One concrete solo exercise the learner should do before their next call (e.g., 60-second summary with zero filler words or shadowing stress patterns)"
}
Keep each field to 1-2 crisp sentences. No markdown fences.
          `,
          responseMimeType: 'application/json',
        },
      });

      return res.json(JSON.parse(response.text));
    } catch (err) {
      console.error('Feedback generation error:', err);
      return res.status(500).json({ error: 'Could not generate session feedback.' });
    }
  });

  return router;
}

module.exports = { createSpeakingLiveRouter };
