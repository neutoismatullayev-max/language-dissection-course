const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const DATA_DIR = path.join(__dirname, 'data');
const ARTICLES_FILE = path.join(DATA_DIR, 'articles.json');

app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function ensureArticlesFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ARTICLES_FILE)) {
    fs.writeFileSync(ARTICLES_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function readArticles() {
  ensureArticlesFile();
  try {
    const raw = fs.readFileSync(ARTICLES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeArticles(articles) {
  ensureArticlesFile();
  fs.writeFileSync(ARTICLES_FILE, JSON.stringify(articles, null, 2), 'utf8');
}

function isAuthorized(req) {
  if (!ADMIN_TOKEN) return false;
  const headerToken = req.get('x-admin-token') || '';
  const authHeader = req.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  return headerToken === ADMIN_TOKEN || bearerToken === ADMIN_TOKEN;
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'language-dissection-course' });
});

app.get('/api/articles', (_req, res) => {
  const articles = readArticles();
  res.json({ articles });
});

app.post('/api/articles', (req, res) => {
  if (!ADMIN_TOKEN) {
    return res.status(403).json({
      error: 'ADMIN_TOKEN is not configured on the server. Set ADMIN_TOKEN in Render environment variables.',
    });
  }
  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid author token.' });
  }

  const { title = '', tag = 'Editorial', body = '' } = req.body || {};
  const cleanTitle = String(title).trim();
  const cleanBody = String(body).trim();
  if (!cleanTitle || !cleanBody) {
    return res.status(400).json({ error: 'Both article title and body are required.' });
  }

  const articles = readArticles();
  const article = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: cleanTitle,
    tag: String(tag).trim() || 'Editorial',
    body: cleanBody,
    createdAt: new Date().toISOString(),
  };
  articles.unshift(article);
  writeArticles(articles);
  return res.status(201).json({ article });
});

app.delete('/api/articles/:id', (req, res) => {
  if (!ADMIN_TOKEN) {
    return res.status(403).json({ error: 'ADMIN_TOKEN is not configured on the server.' });
  }
  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid author token.' });
  }

  const articles = readArticles();
  const filtered = articles.filter((item) => item.id !== req.params.id);
  if (filtered.length === articles.length) {
    return res.status(404).json({ error: 'Article not found.' });
  }
  writeArticles(filtered);
  return res.json({ deleted: req.params.id });
});

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY in environment variables.');
  }

  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  let lastError = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: 'application/json',
        },
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return JSON.parse(rawText);
    }

    lastError = new Error(
      data?.error?.message || `Gemini HTTP ${response.status} on ${model}`
    );
  }

  throw lastError;
}

app.post('/api/transcribe', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Missing GEMINI_API_KEY in environment variables.' });
    }

    const { audioBase64 = '', mimeType = 'audio/webm', language = 'auto' } = req.body || {};
    if (!audioBase64) {
      return res.status(400).json({ error: 'No audio recording received.' });
    }

    const cleanMime = String(mimeType || 'audio/webm').split(';')[0].trim();
    const langHint =
      language && language !== 'auto'
        ? `The speaker is likely speaking in language code/label "${language}".`
        : 'Detect the spoken language automatically.';

    const models = ['gemini-2.5-flash', 'gemini-3.5-flash-lite'];
    let lastError = null;

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: cleanMime,
                    data: audioBase64,
                  },
                },
                {
                  text: `${langHint} Transcribe this audio recording accurately in its original spoken language into plain text. Keep natural phrasing and light speech markers without translating or adding commentary. Return only the transcript.`,
                },
              ],
            },
          ],
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        const transcript = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        return res.json({ transcript });
      }

      lastError = new Error(
        data?.error?.message || `Gemini HTTP ${response.status} on ${model}`
      );
    }

    throw lastError;
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Audio transcription failed.' });
  }
});

app.post('/api/dissect', async (req, res) => {
  try {
    const { text = '', mode = 'Writing', language = 'auto' } = req.body || {};
    const cleaned = String(text).trim();
    if (!cleaned) {
      return res.status(400).json({ error: 'Please provide text or a transcript to dissect.' });
    }

    const speakingGuidance =
      String(mode).toLowerCase() === 'speaking'
        ? 'Pay special attention to spoken delivery: filler words, false starts, sentence run-ons, conversational rhythm, and natural spoken phrasing.'
        : 'Focus on prose precision, rhetorical force, syntax variety, and lexical elevation.';

    const languageRule =
      language && language !== 'auto'
        ? `Target language context: "${language}". Write your analysis, lexical/delivery notes, elevated rewrite, and spoken critique in that language (matching the sample's language).`
        : 'Detect the language of the sample automatically and write your analysis, lexical/delivery notes, elevated rewrite, and spoken critique in that same language.';

    const prompt = `
You are a sharp, dramatic senior editor and linguistic anatomist in the style of an authoritative encyclopedia & rhetoric studio.
Analyze the learner's ${mode} sample below. ${speakingGuidance} ${languageRule}

Return strictly valid JSON matching this schema:
{
  "headlineVerdict": "A punchy 6-10 word dramatic editorial verdict",
  "registerAndTone": "Assessment of formality, cadence, and rhetorical force",
  "syntaxAndStructure": "Analysis of clause variety, sentence rhythm, and cohesion",
  "lexicalNotes": ["2 to 4 concise notes on word choice, collocations, or phrasing to sharpen"],
  "elevatedRewrite": "A polished, vivid, natural rewrite preserving the learner's exact meaning in the same language",
  "spokenCritique": "A dramatic 2-3 sentence spoken coaching takeaway suitable for voice narration in the same language"
}

Learner (${mode}) sample:
"""
${cleaned}
"""
`;

    const analysis = await callGemini(prompt);
    return res.json({ analysis });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to dissect text.' });
  }
});

app.post('/api/speak', async (req, res) => {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Missing ELEVENLABS_API_KEY in environment variables.' });
    }

    const { text = '', voiceId } = req.body || {};
    const narration = String(text).trim().slice(0, 1200);
    if (!narration) {
      return res.status(400).json({ error: 'No text provided for voice synthesis.' });
    }

    const selectedVoice = voiceId || process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(selectedVoice)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: narration,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.8,
            style: 0.35,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        error: `ElevenLabs error (${response.status}): ${errText || 'Synthesis failed'}`,
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', audioBuffer.length);
    return res.send(audioBuffer);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Voice synthesis failed.' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Language Dissection Course running on port ${PORT}`);
});
