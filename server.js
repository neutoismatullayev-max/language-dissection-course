const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const DATA_DIR = path.join(__dirname, 'data');
const ARTICLES_FILE = path.join(DATA_DIR, 'articles.json');

app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function createJsonArticleStore(filePath) {
  function ensureFile() {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf8');
    }
  }

  function readAllRaw() {
    ensureFile();
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeAllRaw(items) {
    ensureFile();
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf8');
  }

  return {
    async list() {
      return readAllRaw();
    },
    async create({ title, tag, body }) {
      const items = readAllRaw();
      const article = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: String(title).trim(),
        tag: String(tag || 'Editorial').trim() || 'Editorial',
        body: String(body).trim(),
        createdAt: new Date().toISOString(),
      };
      items.unshift(article);
      writeAllRaw(items);
      return article;
    },
    async remove(id) {
      const items = readAllRaw();
      const next = items.filter((item) => item.id !== id);
      if (next.length === items.length) return false;
      writeAllRaw(next);
      return true;
    },
  };
}

const articleStore = createJsonArticleStore(ARTICLES_FILE);

function extractToken(req) {
  const headerToken = req.get('x-admin-token') || '';
  if (headerToken) return headerToken.trim();
  const auth = req.get('authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function requireAuthor(req, res, next) {
  if (!ADMIN_TOKEN) {
    return res.status(403).json({
      error: 'Author access is not configured on the server.',
    });
  }
  const token = extractToken(req);
  if (!token || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  return next();
}

async function generateStructuredJson(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Language analysis service is not configured (missing API key).');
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

    lastError = new Error(data?.error?.message || `Upstream HTTP ${response.status}`);
  }

  throw lastError;
}

async function generateFreeformReply(contents, systemInstruction) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Mentor service is not configured (missing API key).');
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

    lastError = new Error(data?.error?.message || `Upstream HTTP ${response.status}`);
  }

  throw lastError;
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'language-dissection-studio', version: '3.1.0' });
});

app.get('/api/articles', requireAuthor, async (_req, res) => {
  try {
    const articles = await articleStore.list();
    return res.json({ articles });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not load articles.' });
  }
});

app.post('/api/articles', requireAuthor, async (req, res) => {
  try {
    const { title = '', tag = 'Editorial', body = '' } = req.body || {};
    if (!String(title).trim() || !String(body).trim()) {
      return res.status(400).json({ error: 'Title and body are required.' });
    }
    const article = await articleStore.create({ title, tag, body });
    return res.status(201).json({ article });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not save article.' });
  }
});

app.delete('/api/articles/:id', requireAuthor, async (req, res) => {
  try {
    const deleted = await articleStore.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Article not found.' });
    }
    return res.json({ deleted: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not delete article.' });
  }
});

app.post('/api/transcribe', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Transcription service is not configured.' });
    }

    const { audioBase64 = '', mimeType = 'audio/webm', language = 'auto' } = req.body || {};
    if (!audioBase64) {
      return res.status(400).json({ error: 'No audio recording received.' });
    }

    const cleanMime = String(mimeType || 'audio/webm').split(';')[0].trim();
    const langHint =
      language && language !== 'auto'
        ? `Primary expected language: "${language}", but switch automatically if another language is spoken.`
        : 'Detect the spoken language automatically across all languages.';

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
                  text: `${langHint} Transcribe this audio faithfully in its original spoken language into plain text without translating or adding labels. Return only the transcript.`,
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

      lastError = new Error(data?.error?.message || `Transcription HTTP ${response.status}`);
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
      return res.status(400).json({ error: 'Provide text or speech to dissect.' });
    }

    const normalizedMode = ['Speaking', 'Reading', 'Writing'].includes(mode) ? mode : 'Speaking';

    const languageDirective =
      language && language !== 'auto'
        ? `Language preference "${language}" is set, but adapt automatically if the sample is written in another language. Report detectedLanguage and detectedCode (BCP-47) accurately, and write all fields in the sample's language.`
        : 'Detect the language of the input automatically across any language. Set detectedLanguage and detectedCode (BCP-47), and write all fields in that same language.';

    let modeSchemaAndPrompt = '';

    if (normalizedMode === 'Speaking') {
      modeSchemaAndPrompt = `
You are a dedicated SPOKEN LANGUAGE & CONVERSATION coach. Do NOT treat this as a formal essay.
Focus strictly on how a real person speaks aloud: real-speech naturalness, contractions, rhythm, fillers/false starts, everyday phrasing, and whether this actually works in real conversation.

Return strictly valid JSON:
{
  "detectedLanguage": "Detected language name",
  "detectedCode": "BCP-47 code",
  "headlineVerdict": "Sharp spoken verdict (6-12 words)",
  "primaryBreakdown": "Direct REAL SPEECH verdict: tell clearly if you can use this in real speech, if it sounds stiff/bookish/unnatural aloud, and why.",
  "secondaryBreakdown": "Spoken cadence, contractions, fillers, and conversational flow.",
  "notes": ["3-4 spoken phrasing & pronunciation/delivery notes"],
  "examples": [
    "Everyday real-speech version #1",
    "Casual spoken variation #2",
    "Natural direct way to say it aloud #3",
    "Confident conversational alternative #4"
  ],
  "refinedVersion": "Most natural way to say this aloud in real speech",
  "takeaway": "2-3 sentence speaking practice tip for real-world conversation"
}`;
    } else if (normalizedMode === 'Reading') {
      modeSchemaAndPrompt = `
You are a dedicated READING COMPREHENSION & TEXT ANATOMY specialist. Do NOT judge it as casual spoken dialogue.
Focus strictly on what the passage means beneath the surface: core argument/meaning, implied assumptions or stance, complex clauses/idioms, and key terms in context.

Return strictly valid JSON:
{
  "detectedLanguage": "Detected language name",
  "detectedCode": "BCP-47 code",
  "headlineVerdict": "Sharp reading takeaway verdict (6-12 words)",
  "primaryBreakdown": "Core meaning & author/speaker stance: what the passage is actually saying and implying.",
  "secondaryBreakdown": "Clause structure, logical transitions, and potential reading traps.",
  "notes": ["3-4 key vocabulary items, idioms, or nuances in context"],
  "examples": [
    "Plain-language paraphrase #1",
    "Concise summary sentence #2",
    "Example sentence using a key term/phrase in context #3",
    "Second example sentence showing another nuance #4"
  ],
  "refinedVersion": "Crystal-clear plain-English/target-language restatement of the passage's core point",
  "takeaway": "2-3 sentence reading strategy note on how to read or unpack similar passages faster"
}`;
    } else {
      modeSchemaAndPrompt = `
You are a dedicated WRITING & PROSE CRAFT editor. Do NOT focus on spoken fillers or voice delivery.
Focus strictly on written clarity, sentence rhythm, syntactic variety, word precision, and clean structure.

Return strictly valid JSON:
{
  "detectedLanguage": "Detected language name",
  "detectedCode": "BCP-47 code",
  "headlineVerdict": "Sharp writing craft verdict (6-12 words)",
  "primaryBreakdown": "Tone, register, and clarity of the written draft.",
  "secondaryBreakdown": "Sentence variety, transitions, and structural polish.",
  "notes": ["3-4 specific word-choice, grammar, or style improvements"],
  "examples": [
    "Crisp & direct written version #1",
    "Polished editorial version #2",
    "Concise streamlined version #3",
    "Expressive alternative phrasing #4"
  ],
  "refinedVersion": "Strong, publication-ready written revision keeping the author's intent",
  "takeaway": "2-3 sentence writing craft tip for strengthening future drafts"
}`;
    }

    const prompt = `${modeSchemaAndPrompt}\n${languageDirective}\n\nInput sample:\n"""\n${cleaned}\n"""`;
    const analysis = await generateStructuredJson(prompt);
    return res.json({ analysis });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Dissection failed.' });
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
      return res.status(400).json({ error: 'Enter a message or command.' });
    }

    const systemInstruction = `
You are a sharp, human, responsive language mentor inside a Reading, Speaking, and Writing studio.
Behavior rules:
- Obey explicit user commands directly (such as translating to a requested language, generating more examples, comparing formal vs. spoken phrasing, or evaluating whether something works in real speech).
- Automatically switch to and respond in whatever language the user writes their message in, unless they ask for output in a specific target language.
- Stay focused on Reading, Speaking, Writing, phrasing, translation, tone, and real-world usage. Answer directly, naturally, and thoroughly.
- Current active tab/mode: ${mode}. Language preference: ${language}.
${sampleText ? `Text currently in the ${mode} tab:\n"""\n${String(sampleText).slice(0, 3500)}\n"""` : ''}
`;

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-12)
          .filter((item) => item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string')
          .map((item) => ({
            role: item.role,
            parts: [{ text: item.text.slice(0, 3500) }],
          }))
      : [];

    const contents = [
      ...safeHistory,
      { role: 'user', parts: [{ text: userMsg }] },
    ];

    const reply = await generateFreeformReply(contents, systemInstruction);
    return res.json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Mentor chat failed.' });
  }
});

app.post('/api/speak', async (req, res) => {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Voice synthesis is not configured.' });
    }

    const { text = '', voiceId } = req.body || {};
    const narration = String(text).trim().slice(0, 1500);
    if (!narration) {
      return res.status(400).json({ error: 'No text provided for synthesis.' });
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
        error: `Speech synthesis error (${response.status}): ${errText || 'Failed'}`,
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
  console.log(`Language Dissection Studio running on port ${PORT}`);
});
