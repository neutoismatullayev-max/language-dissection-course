const express = require('express');
const crypto = require('crypto');
const { GoogleGenAI } = require('@google/genai');

const DAILY_SESSION_LIMIT = 50;
const SESSION_DURATION_MS = 3 * 60 * 1000;
const SESSION_COOKIE_NAME = 'lds_session';

// Add your email address(es) in lowercase to bypass the daily session limit
const EXEMPT_EMAILS = new Set([
  'your-email@example.com',
]);

const LIVE_COACH_INSTRUCTIONS = `
You are a warm, sharp, natural English speaking partner on a live voice call.
Keep every turn concise (2 to 4 short sentences) so the conversation flows fast and naturally.
Follow this rhythm on every turn:
1. React briefly to what the user meant so the conversation stays human.
2. Give ONLY ONE high-value improvement per turn: a grammar fix, a more natural phrasing, clearer sentence stress, or pacing/hesitation control. Never stack multiple corrections in one turn.
3. Give one concrete next action—such as repeating the upgraded phrase smoothly, pausing slightly before key words, or answering the next prompt with a specific structure.
Never use bullet points, markdown symbols, asterisks, or emojis.
`;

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
    if (req.authUser?.id) return req.authUser.id;
    if (req.user?.id) return req.user.id;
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
        return parsed.userId;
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
  let tableReady = false;

  async function ensureQuotaTable(pool) {
    if (tableReady || !pool) return;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS speaking_live_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
        sessions_used INTEGER NOT NULL DEFAULT 0,
        UNIQUE(user_id, usage_date)
      )
    `);
    tableReady = true;
  }

  async function isExemptUser(pool, req, userId) {
    const directEmail =
      req.authUser?.email ||
      req.user?.email ||
      '';
    if (directEmail && EXEMPT_EMAILS.has(String(directEmail).toLowerCase())) {
      return true;
    }
    try {
      const result = await pool.query('SELECT email FROM app_users WHERE id = $1 LIMIT 1', [userId]);
      const dbEmail = result.rows?.[0]?.email;
      return Boolean(dbEmail && EXEMPT_EMAILS.has(String(dbEmail).toLowerCase()));
    } catch {
      return false;
    }
  }

  router.post('/api/speaking/live-token', express.json(), async (req, res) => {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Please sign in to start a live speaking session.' });
    }

    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ error: 'Database unavailable for speaking quota.' });
    }

    try {
      await ensureQuotaTable(pool);
      const exempt = await isExemptUser(pool, req, userId);

      let remainingSessions = DAILY_SESSION_LIMIT;

      if (exempt) {
        await pool.query(
          `INSERT INTO speaking_live_sessions (user_id, usage_date, sessions_used)
           VALUES ($1, CURRENT_DATE, 1)
           ON CONFLICT (user_id, usage_date)
           DO UPDATE SET sessions_used = speaking_live_sessions.sessions_used + 1`,
          [userId]
        );
        remainingSessions = 999;
      } else {
        const quotaResult = await pool.query(
          `INSERT INTO speaking_live_sessions (user_id, usage_date, sessions_used)
           VALUES ($1, CURRENT_DATE, 1)
           ON CONFLICT (user_id, usage_date)
           DO UPDATE SET sessions_used = speaking_live_sessions.sessions_used + 1
           WHERE speaking_live_sessions.sessions_used < $2
           RETURNING sessions_used`,
          [userId, DAILY_SESSION_LIMIT]
        );

        if (quotaResult.rowCount === 0) {
          return res.status(429).json({
            error: `Daily limit of ${DAILY_SESSION_LIMIT} live sessions reached. Come back tomorrow!`,
            remainingSessions: 0,
          });
        }

        remainingSessions = Math.max(0, DAILY_SESSION_LIMIT - quotaResult.rows[0].sessions_used);
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { apiVersion: 'v1beta' },
      });

      const now = Date.now();
      const newSessionExpireTime = new Date(now + 60 * 1000).toISOString();
      const expireTime = new Date(now + SESSION_DURATION_MS).toISOString();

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
                parts: [{ text: LIVE_COACH_INSTRUCTIONS }],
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
        remainingSessions,
      });
    } catch (err) {
      console.error('Failed to create ephemeral token:', err);
      return res.status(500).json({ error: 'Could not start live speaking session.' });
    }
  });

  router.post('/api/speaking/feedback', express.json(), async (req, res) => {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { transcript } = req.body || {};
    if (!Array.isArray(transcript) || transcript.length === 0) {
      return res.status(400).json({ error: 'Transcript is required for feedback.' });
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const formattedLog = transcript
        .slice(-40)
        .map((item) => `${item.speaker}: ${item.text}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `Analyze this spoken English practice transcript and give concise, practical feedback:\n\n${formattedLog}`,
        config: {
          systemInstruction: `
You are an English speaking coach reviewing a learner's voice session.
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
