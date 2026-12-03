const express = require('express');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const DATABASE_URL = process.env.DATABASE_URL || '';
const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'data') : path.join(__dirname, 'data');
const ARTICLES_FILE = path.join(DATA_DIR, 'articles.json');
const STUDY_DATA_FILE = path.join(DATA_DIR, 'study-store.json');

app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Dedicated openable pages
app.get('/articles', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'articles.html'));
});

app.get('/words', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'words.html'));
});

app.get('/mentor', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'mentor.html'));
});

app.get('/speaking-guide', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'speaking-guide.html'));
});

app.get('/reading-writing', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'reading-writing.html'));
});


// ---------------------------------------------------------------------------
// Private Vault Storage (Protected by ADMIN_TOKEN)
// ---------------------------------------------------------------------------
function createJsonArticleStore(filePath) {
  function ensureFile() {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf8');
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
    async init() { ensureFile(); },
    async list() { return readAllRaw(); },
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

function createPostgresArticleStore(pool) {
  return {
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS articles (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          tag TEXT NOT NULL DEFAULT 'Editorial',
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    },
    async list() {
      const { rows } = await pool.query(
        'SELECT id, title, tag, body, created_at FROM articles ORDER BY created_at DESC'
      );
      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        tag: r.tag,
        body: r.body,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    },
    async create({ title, tag, body }) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const { rows } = await pool.query(
        `INSERT INTO articles (id, title, tag, body)
         VALUES ($1, $2, $3, $4)
         RETURNING id, title, tag, body, created_at`,
        [id, String(title).trim(), String(tag || 'Editorial').trim() || 'Editorial', String(body).trim()]
      );
      const r = rows[0];
      return {
        id: r.id,
        title: r.title,
        tag: r.tag,
        body: r.body,
        createdAt: new Date(r.created_at).toISOString(),
      };
    },
    async remove(id) {
      const res = await pool.query('DELETE FROM articles WHERE id = $1', [id]);
      return res.rowCount > 0;
    },
  };
}

// ---------------------------------------------------------------------------
// Study Articles & Words Storage
// ---------------------------------------------------------------------------
function createJsonStudyStore(filePath) {
  function ensureFile() {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify({ articles: [], words: [] }, null, 2), 'utf8');
    }
  }

  function readStore() {
    ensureFile();
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return {
        articles: Array.isArray(raw?.articles) ? raw.articles : [],
        words: Array.isArray(raw?.words) ? raw.words : [],
      };
    } catch {
      return { articles: [], words: [] };
    }
  }

  function writeStore(data) {
    ensureFile();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  return {
    async init() { ensureFile(); },
    async listArticles() { return readStore().articles; },
    async createArticle({ title, category, body }) {
      const store = readStore();
      const item = {
        id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: String(title).trim(),
        category: String(category || 'General').trim() || 'General',
        body: String(body).trim(),
        createdAt: new Date().toISOString(),
      };
      store.articles.unshift(item);
      writeStore(store);
      return item;
    },
    async removeArticle(id) {
      const store = readStore();
      const next = store.articles.filter((a) => a.id !== id);
      if (next.length === store.articles.length) return false;
      store.articles = next;
      writeStore(store);
      return true;
    },
    async listWords() { return readStore().words; },
    async createWord({ word, languageCode, phonetic, meaning, exampleSentence }) {
      const store = readStore();
      const item = {
        id: `word-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        word: String(word).trim(),
        languageCode: String(languageCode || 'en-US').trim() || 'en-US',
        phonetic: String(phonetic || '').trim(),
        meaning: String(meaning || '').trim(),
        exampleSentence: String(exampleSentence || '').trim(),
        createdAt: new Date().toISOString(),
      };
      store.words.unshift(item);
      writeStore(store);
      return item;
    },
    async removeWord(id) {
      const store = readStore();
      const next = store.words.filter((w) => w.id !== id);
      if (next.length === store.words.length) return false;
      store.words = next;
      writeStore(store);
      return true;
    },
  };
}

function createPostgresStudyStore(pool) {
  return {
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS study_articles (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'General',
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS study_words (
          id TEXT PRIMARY KEY,
          word TEXT NOT NULL,
          language_code TEXT NOT NULL DEFAULT 'en-US',
          phonetic TEXT NOT NULL DEFAULT '',
          meaning TEXT NOT NULL DEFAULT '',
          example_sentence TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    },
    async listArticles() {
      const { rows } = await pool.query(
        'SELECT id, title, category, body, created_at FROM study_articles ORDER BY created_at DESC'
      );
      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        body: r.body,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    },
    async createArticle({ title, category, body }) {
      const id = `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const { rows } = await pool.query(
        `INSERT INTO study_articles (id, title, category, body)
         VALUES ($1, $2, $3, $4)
         RETURNING id, title, category, body, created_at`,
        [id, String(title).trim(), String(category || 'General').trim() || 'General', String(body).trim()]
      );
      const r = rows[0];
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        body: r.body,
        createdAt: new Date(r.created_at).toISOString(),
      };
    },
    async removeArticle(id) {
      const res = await pool.query('DELETE FROM study_articles WHERE id = $1', [id]);
      return res.rowCount > 0;
    },
    async listWords() {
      const { rows } = await pool.query(
        `SELECT id, word, language_code, phonetic, meaning, example_sentence, created_at
         FROM study_words ORDER BY created_at DESC`
      );
      return rows.map((r) => ({
        id: r.id,
        word: r.word,
        languageCode: r.language_code,
        phonetic: r.phonetic,
        meaning: r.meaning,
        exampleSentence: r.example_sentence,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    },
    async createWord({ word, languageCode, phonetic, meaning, exampleSentence }) {
      const id = `word-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const { rows } = await pool.query(
        `INSERT INTO study_words (id, word, language_code, phonetic, meaning, example_sentence)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, word, language_code, phonetic, meaning, example_sentence, created_at`,
        [
          id,
          String(word).trim(),
          String(languageCode || 'en-US').trim() || 'en-US',
          String(phonetic || '').trim(),
          String(meaning || '').trim(),
          String(exampleSentence || '').trim(),
        ]
      );
      const r = rows[0];
      return {
        id: r.id,
        word: r.word,
        languageCode: r.language_code,
        phonetic: r.phonetic,
        meaning: r.meaning,
        exampleSentence: r.example_sentence,
        createdAt: new Date(r.created_at).toISOString(),
      };
    },
    async removeWord(id) {
      const res = await pool.query('DELETE FROM study_words WHERE id = $1', [id]);
      return res.rowCount > 0;
    },
  };
}

const jsonArticleStore = createJsonArticleStore(ARTICLES_FILE);
const jsonStudyStore = createJsonStudyStore(STUDY_DATA_FILE);

let articleStore = jsonArticleStore;
let studyStore = jsonStudyStore;
let activeStorageMode = 'json';

async function initStorage() {
  await jsonArticleStore.init();
  await jsonStudyStore.init();

  if (!DATABASE_URL) {
    activeStorageMode = 'json';
    return;
  }

  try {
    const pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 6000,
    });
    const pgArticles = createPostgresArticleStore(pool);
    const pgStudy = createPostgresStudyStore(pool);
    await pgArticles.init();
    await pgStudy.init();
    articleStore = pgArticles;
    studyStore = pgStudy;
    activeStorageMode = 'postgres';
  } catch (err) {
    console.warn('Postgres unavailable at startup, using local JSON fallback:', err.message);
    articleStore = jsonArticleStore;
    studyStore = jsonStudyStore;
    activeStorageMode = 'json';
  }
}

// ---------------------------------------------------------------------------
// Author Authentication Middleware
// ---------------------------------------------------------------------------
function extractToken(req) {
  const headerToken = req.get('x-admin-token') || '';
  if (headerToken) return headerToken.trim();
  const auth = req.get('authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function requireAuthor(req, res, next) {
  if (!ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Author access is not configured on the server.' });
  }
  const token = extractToken(req);
  if (!token || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  return next();
}

// ---------------------------------------------------------------------------
// Language Model & Voice Helpers
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'language-dissection-studio',
    storage: activeStorageMode,
  });
});

// Private vault routes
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
    if (!deleted) return res.status(404).json({ error: 'Article not found.' });
    return res.json({ deleted: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not delete article.' });
  }
});

// Study Articles & Words routes
app.get('/api/study-articles', async (_req, res) => {
  try {
    const articles = await studyStore.listArticles();
    return res.json({ articles });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not load study articles.' });
  }
});

app.post('/api/study-articles', async (req, res) => {
  try {
    const { title = '', category = 'General', body = '' } = req.body || {};
    if (!String(title).trim() || !String(body).trim()) {
      return res.status(400).json({ error: 'Article title and body are required.' });
    }
    const article = await studyStore.createArticle({ title, category, body });
    return res.status(201).json({ article });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not save study article.' });
  }
});

app.delete('/api/study-articles/:id', async (req, res) => {
  try {
    const deleted = await studyStore.removeArticle(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Article not found.' });
    return res.json({ deleted: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not delete article.' });
  }
});

app.get('/api/study-words', async (_req, res) => {
  try {
    const words = await studyStore.listWords();
    return res.json({ words });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not load words.' });
  }
});

app.post('/api/study-words', async (req, res) => {
  try {
    const {
      word = '',
      languageCode = 'en-US',
      phonetic = '',
      meaning = '',
      exampleSentence = '',
    } = req.body || {};
    if (!String(word).trim()) {
      return res.status(400).json({ error: 'Word or phrase is required.' });
    }
    const entry = await studyStore.createWord({
      word,
      languageCode,
      phonetic,
      meaning,
      exampleSentence,
    });
    return res.status(201).json({ word: entry });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not save word.' });
  }
});

app.delete('/api/study-words/:id', async (req, res) => {
  try {
    const deleted = await studyStore.removeWord(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Word not found.' });
    return res.json({ deleted: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not delete word.' });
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

app.post("/api/speak", async (req, res) => {
  try {
    const { text, voiceId } = req.body || {};
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Text is required" });
    }
    const cleanText = text.trim();
    const apiKey = process.env.ELEVENLABS_API_KEY;
    const targetVoice = voiceId || process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
    if (!apiKey) {
      return res.status(503).json({ error: "ElevenLabs API key not configured" });
    }
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoice)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: "eleven_flash_v2_5"
        })
      }
    );
    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).send(errText);
    }
    const arrayBuffer = await response.arrayBuffer();
    res.set("Content-Type", "audio/mpeg");
    res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    console.error("Speak route error:", err);
    res.status(500).json({ error: "Speech synthesis failed" });
  }
});

let storageReady = null;
function ensureStorage() {
  if (!storageReady) {
    storageReady = initStorage().catch((err) => {
      storageReady = null;
      throw err;
    });
  }
  return storageReady;
}

if (!process.env.VERCEL) {
  ensureStorage()
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Language Dissection Studio running on port ${PORT} (storage: ${activeStorageMode})`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

module.exports = async (req, res) => {
  await ensureStorage();
  return app(req, res);
};
