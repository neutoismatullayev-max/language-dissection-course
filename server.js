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

async function callGeminiJson(prompt) {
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
          temperature: 0.55,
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

async function callGeminiText(contents, systemInstruction) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY in environment variables.');
  }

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
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.65,
        },
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      return (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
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
        ? `The speaker is likely speaking in "${language}", though switch automatically if another language is spoken.`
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
                  text: `${langHint} Transcribe this audio recording accurately in its original spoken language into plain text without translating or adding commentary. Return only the transcript.`,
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
    const { text = '', mode = 'Speaking', language = 'auto' } = req.body || {};
    const cleaned = String(text).trim();
    if (!cleaned) {
      return res.status(400).json({ error: 'Please provide text or a transcript to dissect.' });
    }

    const modeFocus =
      String(mode).toLowerCase() === 'speaking'
        ? 'Focus heavily on real spoken English/language habits: natural rhythm, contractions, stress/cadence, filler words, run-on phrasing, and whether someone would actually say this aloud in real conversation.'
        : String(mode).toLowerCase() === 'reading'
          ? 'Focus on comprehension nuances, implicit meaning, dense phrasing, idiomatic/collocational traps, and how ideas connect across clauses.'
          : 'Focus on prose precision, sentence rhythm, register control, lexical elevation, and natural phrasing without sounding stiff or unnatural.';

    const languageRule =
      language && language !== 'auto'
        ? `User selected language hint: "${language}". If the sample is in a different language, follow the sample's actual language (and report detectedLanguage accurately). Write explanations, examples, rewrite, and critique in the sample's language unless helpful to clarify.`
        : 'Detect the language of the sample automatically (e.g., English, Uzbek, Russian, Spanish, etc.). Set detectedLanguage and detectedCode (BCP-47 like en-US, uz-UZ, ru-RU, es-ES, fr-FR, de-DE, ar-SA, ja-JP, zh-CN), and write the analysis, examples, rewrite, and spoken critique in that same language.';

    const prompt = `
You are an insightful, practical language mentor and editor focused specifically on Reading, Speaking, and Writing.
Analyze the learner's ${mode} sample below. ${modeFocus} ${languageRule}

Return strictly valid JSON matching this schema:
{
  "detectedLanguage": "Name of the detected language",
  "detectedCode": "BCP-47 code such as en-US, uz-UZ, ru-RU, es-ES",
  "realSpeechVerdict": "Direct answer on whether this works in REAL SPEECH (e.g. 'Yes — natural in everyday speech', 'Borderline — sounds a bit stiff/bookish aloud', or 'No — reads like written text rather than real speech') plus why.",
  "headlineVerdict": "A crisp, punchy editorial verdict",
  "registerAndTone": "Assessment of tone, naturalness, and social/situational fit",
  "syntaxAndStructure": "Breakdown of phrasing, structure, and flow for ${mode}",
  "lexicalNotes": ["3 to 4 practical notes on word choice, collocations, or phrasing"],
  "moreExamples": [
    "Natural everyday spoken version #1",
    "Relaxed/conversational variation #2",
    "Clear/confident alternative #3",
    "Polished/elevated version #4"
  ],
  "elevatedRewrite": "A strong, natural rewrite preserving the core meaning",
  "spokenCritique": "A clear, practical 2-3 sentence coaching note on real-world usage and delivery"
}

Learner (${mode}) sample:
"""
${cleaned}
"""
`;

    const analysis = await callGeminiJson(prompt);
    return res.json({ analysis });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to dissect text.' });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const {
      message = '',
      history = [],
      sampleText = '',
      mode = 'Speaking',
      language = 'auto',
    } = req.body || {};

    const userMsg = String(message).trim();
    if (!userMsg) {
      return res.status(400).json({ error: 'Please type a message or command.' });
    }

    const systemInstruction = `
You are a sharp, human-like language & communication mentor inside a Reading, Speaking, and Writing studio.
Rules:
1. Follow the user's explicit commands directly (for example: if they say "translate to ...", translate accurately; if they say "give more examples", give multiple realistic examples; if they ask about real speech, tell them clearly whether it works in real spoken conversation and why).
2. Automatically match whatever language the user writes their message in unless they command you to reply or translate in another language.
3. Keep your scope focused on Reading, Speaking, Writing, phrasing, translation, tone, and real-world usage. Be clear, direct, and helpful—never robotic or evasive.
4. Current studio mode: ${mode}. Language setting: ${language}.
${sampleText ? `Current sample text in the desk:\n"""\n${String(sampleText).slice(0, 3000)}\n"""` : ''}
`;

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter((m) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string')
          .map((m) => ({
            role: m.role,
            parts: [{ text: m.text.slice(0, 3000) }],
          }))
      : [];

    const contents = [
      ...safeHistory,
      { role: 'user', parts: [{ text: userMsg }] },
    ];

    const reply = await callGeminiText(contents, systemInstruction);
    return res.json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Chat request failed.' });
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
