const express = require('express');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { createAuthStudyModule } = require('./auth-study');
let activeAuthStudy = null;

let isfPgPool = null;
async function initVisitorTable(pool) {
  isfPgPool = pool;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_visitors (
      id SERIAL PRIMARY KEY,
      visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      signature TEXT NOT NULL,
      method TEXT,
      path TEXT,
      location TEXT,
      os TEXT,
      browser TEXT,
      device_type TEXT,
      student TEXT
    );
  `);
}


const app = express();
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  if (!activeAuthStudy) return next();
  return activeAuthStudy.attachSessionUser(req, res, next);
});

// --- Admin-only Visitor Logger & Endpoint ---
const fsSync = require("fs");
const pathMod = require("path");

const isfLogDir = pathMod.join(__dirname, "data");
const isfLogFile = pathMod.join(isfLogDir, "visitors-log.json");

function loadSavedVisitors() {
  try {
    if (!fsSync.existsSync(isfLogFile)) return { unique: [], visits: [] };
    const raw = JSON.parse(fsSync.readFileSync(isfLogFile, "utf8"));
    return {
      unique: Array.isArray(raw.unique) ? raw.unique : [],
      visits: Array.isArray(raw.visits) ? raw.visits : []
    };
  } catch {
    return { unique: [], visits: [] };
  }
}

function saveVisitorsToDisk(uniqueSet, visitsList) {
  try {
    fsSync.mkdirSync(isfLogDir, { recursive: true });
    fsSync.writeFileSync(
      isfLogFile,
      JSON.stringify({ unique: Array.from(uniqueSet).slice(-1000), visits: visitsList.slice(0, 500) }, null, 2),
      "utf8"
    );
  } catch (err) {
    console.error("Visitor log write error:", err.message);
  }
}

const initialVisitorState = loadSavedVisitors();
const isfRecentVisits = initialVisitorState.visits;
const isfUniqueSignatures = new Set(initialVisitorState.unique);

function classifyClient(ua = "") {
  const s = ua.toLowerCase();
  let os = "Unknown OS";
  if (/iphone|ipad|ipod/.test(s)) os = "iOS (iPhone/iPad)";
  else if (/android/.test(s)) os = "Android";
  else if (/linux/.test(s)) os = "Linux";
  else if (/mac os x|macintosh/.test(s)) os = "macOS";
  else if (/windows/.test(s)) os = "Windows";

  let browser = "Browser";
  if (/telegram/.test(s)) browser = "Telegram WebView";
  else if (/edg\//.test(s)) browser = "Edge";
  else if (/chrome|crios/.test(s) && !/edg\//.test(s)) browser = "Chrome";
  else if (/firefox|fxios/.test(s)) browser = "Firefox";
  else if (/safari/.test(s) && !/chrome|crios/.test(s)) browser = "Safari";

  const type = /mobile|iphone|android/.test(s) ? "Mobile" : (/ipad|tablet/.test(s) ? "Tablet" : "Desktop");
  return { os, browser, type };
}

app.use((req, res, next) => {
  const skip =
    req.path.startsWith("/api/admin") ||
    req.path.startsWith("/_vercel") ||
    /\.(js|css|jpg|jpeg|png|webp|svg|ico|woff2?|map)$/i.test(req.path);

  const ua = req.headers["user-agent"] || "unknown";
  const isHealthCheck = /render\/1\.0|go-http-client|uptimerobot/i.test(ua);

  if (!skip && !isHealthCheck) {
    const ip = (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
    const country = req.headers["cf-ipcountry"] || req.headers["x-vercel-ip-country"] || "unknown";
    const city = decodeURIComponent(req.headers["x-vercel-ip-city"] || "");
    const client = classifyClient(ua);
    const sig = `${ip}|${client.os}|${client.browser}`;
    isfUniqueSignatures.add(sig);

    isfRecentVisits.unshift({
      time: new Date().toISOString(),
      method: req.method,
      path: req.path,
      location: city ? `${city}, ${country}` : country,
      os: client.os,
      browser: client.browser,
      deviceType: client.type,
      student: req.headers["x-student-name"] || null
    });
    if (isfRecentVisits.length > 500) isfRecentVisits.pop();
    saveVisitorsToDisk(isfUniqueSignatures, isfRecentVisits);
    if (isfPgPool) {
      isfPgPool.query(
        "INSERT INTO site_visitors (visited_at, signature, method, path, location, os, browser, device_type, student) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [new Date().toISOString(), sig, req.method, req.path, city ? `${city}, ${country}` : country, client.os, client.browser, client.type, req.headers["x-student-name"] || null]
      ).catch((e) => console.error("PG visitor insert error:", e.message));
    }
  }
  next();
});

app.get("/api/admin/visitors", async (req, res) => {
  const expected = process.env.ADMIN_TOKEN;
  const provided = req.query.token || req.headers["x-admin-token"];
  if (!expected || provided !== expected) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (isfPgPool) {
    try {
      const [rowsRes, uniqRes, osRes] = await Promise.all([
        isfPgPool.query("SELECT visited_at AS time, method, path, location, os, browser, device_type AS \"deviceType\", student FROM site_visitors ORDER BY visited_at DESC LIMIT 500"),
        isfPgPool.query("SELECT COUNT(DISTINCT signature)::int AS count FROM site_visitors"),
        isfPgPool.query("SELECT os, COUNT(*)::int AS count FROM site_visitors GROUP BY os")
      ]);
      const byOS = {};
      for (const r of osRes.rows) byOS[r.os || "Unknown OS"] = r.count;
      return res.json({
        storage: "postgres",
        uniqueVisitors: uniqRes.rows[0]?.count || 0,
        recentRequests: rowsRes.rows.length,
        byOS,
        visits: rowsRes.rows
      });
    } catch (err) {
      console.error("PG visitor query error:", err.message);
    }
  }

  const byOS = {};
  for (const v of isfRecentVisits) {
    byOS[v.os] = (byOS[v.os] || 0) + 1;
  }

  res.json({
    storage: "file/memory",
    uniqueVisitors: isfUniqueSignatures.size,
    recentRequests: isfRecentVisits.length,
    byOS,
    visits: isfRecentVisits
  });
});
// --- End Admin-only Visitor Logger ---

const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const getDatabaseUrl = () => (process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DB_URL || '').trim();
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

  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    activeStorageMode = 'json';
    return;
  }

  try {
    const pool = getPgPool();
    if (!pool) {
      activeStorageMode = 'json';
      return;
    }
    const pgArticles = createPostgresArticleStore(pool);
    const pgStudy = createPostgresStudyStore(pool);
    await pgArticles.init();
    await initVisitorTable(pool);
    activeAuthStudy = createAuthStudyModule({
      pool,
      googleClientId: process.env.GOOGLE_CLIENT_ID,
      sessionSecret: process.env.SESSION_SECRET,
      adminToken: process.env.ADMIN_TOKEN,
    });
    await activeAuthStudy.initTables();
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


// Top-level fallback store helpers for route handlers outside createJsonStudyStore
const TOP_LEVEL_STORE_FILE = path.join(
  typeof DATA_DIR !== 'undefined' ? DATA_DIR : path.join(__dirname, 'data'),
  'platform-store.json'
);

function readStore() {
  try {
    if (!fs.existsSync(TOP_LEVEL_STORE_FILE)) {
      return { publishedPosts: [], feedback: [], posts: [] };
    }
    const raw = JSON.parse(fs.readFileSync(TOP_LEVEL_STORE_FILE, 'utf8'));
    return {
      publishedPosts: Array.isArray(raw?.publishedPosts) ? raw.publishedPosts : [],
      feedback: Array.isArray(raw?.feedback) ? raw.feedback : [],
      posts: Array.isArray(raw?.posts) ? raw.posts : [],
    };
  } catch {
    return { publishedPosts: [], feedback: [], posts: [] };
  }
}

function writeStore(nextData) {
  fs.mkdirSync(path.dirname(TOP_LEVEL_STORE_FILE), { recursive: true });
  fs.writeFileSync(TOP_LEVEL_STORE_FILE, JSON.stringify(nextData, null, 2), 'utf8');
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
    .then(async () => {
      
// ---------------------------------------------------------------------------
// /-lessons Category Page Routes (Ismatullayev Firdavs)
// ---------------------------------------------------------------------------
const LESSON_PAGE_ROUTES = [
  ['/article-lessons', 'article-lessons.html'],
  ['/reading-lessons', 'reading-lessons.html'],
  ['/writing-lessons', 'writing-lessons.html'],
  ['/speaking-lessons', 'speaking-lessons.html'],
  ['/mentor-lessons', 'mentor-lessons.html'],
];

for (const [routePath, fileName] of LESSON_PAGE_ROUTES) {
  app.get(routePath, (_req, res) => {
    res.sendFile(path.join(__dirname, 'public', fileName));
  });
}

// Keep legacy paths working cleanly
app.get('/articles', (_req, res) => res.redirect(302, '/article-lessons'));
app.get('/reading-writing', (_req, res) => res.redirect(302, '/reading-lessons'));
app.get('/speaking-guide', (_req, res) => res.redirect(302, '/speaking-lessons'));
app.get('/mentor', (_req, res) => res.redirect(302, '/mentor-lessons'));
app.get('/words', (_req, res) => res.redirect(302, '/writing-lessons'));

// ---------------------------------------------------------------------------
// Auto-Published Lessons, Vocab PDFs & Moderated Feedback API
// ---------------------------------------------------------------------------
const LESSONS_FILE = path.join(DATA_DIR, 'lessons-platform.json');
const PDF_UPLOAD_DIR = path.join(DATA_DIR, 'vocab-pdfs');

function readLessonsStore() {
  try {
    if (!fs.existsSync(LESSONS_FILE)) {
      return { lessons: [], feedback: [] };
    }
    const raw = JSON.parse(fs.readFileSync(LESSONS_FILE, 'utf8'));
    return {
      lessons: Array.isArray(raw?.lessons) ? raw.lessons : [],
      feedback: Array.isArray(raw?.feedback) ? raw.feedback : [],
    };
  } catch {
    return { lessons: [], feedback: [] };
  }
}

function writeLessonsStore(data) {
  fs.mkdirSync(path.dirname(LESSONS_FILE), { recursive: true });
  fs.writeFileSync(LESSONS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function isAuthorizedEditor(req) {
  if (!ADMIN_TOKEN) return false;
  const supplied =
    (typeof extractToken === 'function' ? extractToken(req) : '') ||
    req.headers['x-admin-token'] ||
    (req.body && req.body.token) ||
    '';
  return Boolean(supplied) && supplied === ADMIN_TOKEN;
}

app.post('/api/auth/verify', (req, res) => {
  return res.json({ isAdmin: isAuthorizedEditor(req) });
});

app.get('/api/lessons', (req, res) => {
  const category = String(req.query.category || '').trim().toLowerCase();
  const store = readLessonsStore();
  let lessons = store.lessons.filter((l) => l.published !== false);
  if (category && category !== 'all') {
    lessons = lessons.filter((l) => String(l.category || '').toLowerCase() === category);
  }
  return res.json({ lessons });
});

app.post('/api/lessons', (req, res) => {
  if (!isAuthorizedEditor(req)) {
    return res.status(403).json({ error: 'Exclusive editor access required.' });
  }
  const allowedCats = new Set(['articles', 'reading', 'writing', 'speaking', 'mentor']);
  const category = String(req.body?.category || 'articles').trim().toLowerCase();
  const title = String(req.body?.title || '').trim();
  const level = String(req.body?.level || 'All Levels').trim();
  const body = String(req.body?.body || '').trim();
  const instructions = String(req.body?.instructions || '').trim();
  const explanations = String(req.body?.explanations || '').trim();
  const pdfUrl = String(req.body?.pdfUrl || '').trim();
  const vocab = Array.isArray(req.body?.vocab) ? req.body.vocab : [];

  if (!allowedCats.has(category)) {
    return res.status(400).json({ error: 'Invalid category.' });
  }
  if (!title || !body) {
    return res.status(400).json({ error: 'Title and lesson body are required.' });
  }

  const lesson = {
    id: `les-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    title,
    level,
    body,
    instructions: instructions || 'Read carefully, click underlined vocabulary for context, then test yourself in the tabs above.',
    explanations: explanations || 'Focus on key collocations, clause transitions, and tone before moving to the next exercise.',
    pdfUrl,
    vocab,
    published: true,
    author: 'ismatullayevfirdavs',
    createdAt: new Date().toISOString(),
  };

  const store = readLessonsStore();
  store.lessons.unshift(lesson);
  writeLessonsStore(store);
  return res.status(201).json({ lesson });
});

app.post('/api/lesson-pdfs', (req, res) => {
  if (!isAuthorizedEditor(req)) {
    return res.status(403).json({ error: 'Exclusive editor access required.' });
  }
  const fileNameRaw = String(req.body?.fileName || 'lesson_with_vocabulary.pdf');
  const safeName = fileNameRaw.replace(/[^a-zA-Z0-9._-]/g, '_') || 'lesson_with_vocabulary.pdf';
  const base64Data = String(req.body?.base64 || '').replace(/^data:application\/pdf;base64,/, '');
  if (!base64Data) {
    return res.status(400).json({ error: 'Missing PDF payload.' });
  }
  fs.mkdirSync(PDF_UPLOAD_DIR, { recursive: true });
  const storedName = `${Date.now()}-${safeName.endsWith('.pdf') ? safeName : safeName + '.pdf'}`;
  const fullPath = path.join(PDF_UPLOAD_DIR, storedName);
  fs.writeFileSync(fullPath, Buffer.from(base64Data, 'base64'));
  return res.status(201).json({ pdfUrl: `/api/lesson-pdfs/${encodeURIComponent(storedName)}`, fileName: storedName });
});

app.get('/api/lesson-pdfs/:name', (req, res) => {
  const safe = path.basename(String(req.params.name || ''));
  const fullPath = path.join(PDF_UPLOAD_DIR, safe);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'PDF not found.' });
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safe}"`);
  return res.sendFile(fullPath);
});

app.get('/api/feedback', (req, res) => {
  const scope = String(req.query.scope || '').trim();
  const store = readLessonsStore();
  const comments = scope && scope !== 'all'
    ? store.feedback.filter((c) => c.scope === scope)
    : store.feedback;
  comments.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  return res.json({ comments });
});

app.post('/api/feedback', (req, res) => {
  const scope = String(req.body?.scope || 'general').trim().slice(0, 80) || 'general';
  const author = String(req.body?.author || 'Student').trim().slice(0, 60) || 'Student';
  const kind = ['Question', 'Vocab', 'Feedback'].includes(req.body?.kind) ? req.body.kind : 'Feedback';
  const message = String(req.body?.message || '').trim().slice(0, 1500);
  if (!message) {
    return res.status(400).json({ error: 'Comment message is required.' });
  }
  const comment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    scope,
    author,
    kind,
    message,
    pinned: false,
    reply: '',
    createdAt: new Date().toISOString(),
  };
  const store = readLessonsStore();
  store.feedback.unshift(comment);
  writeLessonsStore(store);
  return res.status(201).json({ comment });
});

app.patch('/api/feedback/:id', (req, res) => {
  if (!isAuthorizedEditor(req)) {
    return res.status(403).json({ error: 'Exclusive editor access required.' });
  }
  const store = readLessonsStore();
  const item = store.feedback.find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Comment not found.' });
  if (typeof req.body?.pinned === 'boolean') item.pinned = req.body.pinned;
  if (typeof req.body?.reply === 'string') item.reply = req.body.reply.trim();
  writeLessonsStore(store);
  return res.json({ comment: item });
});

app.delete('/api/feedback/:id', (req, res) => {
  if (!isAuthorizedEditor(req)) {
    return res.status(403).json({ error: 'Exclusive editor access required.' });
  }
  const store = readLessonsStore();
  const next = store.feedback.filter((c) => c.id !== req.params.id);
  if (next.length === store.feedback.length) return res.status(404).json({ error: 'Comment not found.' });
  store.feedback = next;
  writeLessonsStore(store);
  return res.json({ deleted: req.params.id });
});

function getPgPool() {
  const connStr = getDatabaseUrl();
  if (!connStr) return null;
  if (!isfPgPool) {
    isfPgPool = new Pool({
      connectionString: connStr,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 6000,
    });
  }
  return isfPgPool;
}

async function ensureAuthStudyReady() {
  const hadPool = Boolean(isfPgPool);
  const pool = getPgPool();
  const createdNewPool = !hadPool && Boolean(pool);

  if (!activeAuthStudy || createdNewPool) {
    activeAuthStudy = createAuthStudyModule({
      pool: pool || null,
      getPool: getPgPool,
      googleClientId: process.env.GOOGLE_CLIENT_ID,
      sessionSecret: process.env.SESSION_SECRET,
      adminToken: process.env.ADMIN_TOKEN,
    });
  }

  if (pool && typeof activeAuthStudy.initTables === "function") {
    await activeAuthStudy.initTables().catch((err) => {
      console.warn("Auth table init warning:", err.message);
    });
  }

  return activeAuthStudy;
}

const authMod = await ensureAuthStudyReady();
      if (authMod) authMod.registerRoutes(app);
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
// Add to server.js (uses existing `pool` if DATABASE_URL is configured, or falls back to local JSON store)
function verifyAdminRequest(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  const supplied =
  req.headers['x-admin-token'] ||
  (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, '')) ||
  (req.body && req.body.token) ||
  '';
  return Boolean(supplied) && supplied === expected;
}

app.post('/api/auth/verify', (req, res) => {
  return res.json({ isAdmin: verifyAdminRequest(req) });
});

app.get('/api/posts', async (req, res) => {
  try {
    const category = String(req.query.category || '').trim().toLowerCase();
    const store = readStore();
    let posts = Array.isArray(store.publishedPosts) ? store.publishedPosts : [];
    if (category && category !== 'all') {
      posts = posts.filter((p) => String(p.category || '').toLowerCase() === category);
    }
    return res.json({ posts });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not load posts.' });
  }
});

app.post('/api/posts', async (req, res) => {
  if (!verifyAdminRequest(req)) {
    return res.status(403).json({ error: 'Exclusive editor access required.' });
  }
  try {
    const allowed = new Set(['articles', 'reading', 'writing', 'speaking', 'mentor']);
    const category = String(req.body?.category || 'articles').toLowerCase();
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    if (!allowed.has(category)) {
      return res.status(400).json({ error: 'Invalid category.' });
    }
    if (!title || !body) {
      return res.status(400).json({ error: 'Title and body are required.' });
    }
    const store = readStore();
    if (!Array.isArray(store.publishedPosts)) store.publishedPosts = [];
    const post = {
      id: `post_${Date.now()}`,
         category,
         title,
         body,
         published: true,
         author: 'ismatullayevfirdavs',
         created_at: new Date().toISOString()
    };
    store.publishedPosts.unshift(post);
    writeStore(store);
    return res.status(201).json({ post });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not publish post.' });
  }
});

app.get('/api/feedback', async (req, res) => {
  try {
    const scope = String(req.query.scope || 'general').trim();
    const store = readStore();
    const all = Array.isArray(store.feedback) ? store.feedback : [];
    const comments = scope && scope !== 'all'
    ? all.filter((c) => c.scope === scope)
    : all;
    return res.json({ comments });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not load feedback.' });
  }
});

app.post('/api/feedback', async (req, res) => {
  try {
    const scope = String(req.body?.scope || 'general').trim() || 'general';
    const author = String(req.body?.author || 'Learner').trim().slice(0, 60) || 'Learner';
    const kind = ['Question', 'Review', 'Feedback'].includes(req.body?.kind)
    ? req.body.kind
    : 'Feedback';
    const message = String(req.body?.message || '').trim().slice(0, 1500);
    if (!message) {
      return res.status(400).json({ error: 'Comment message is required.' });
    }
    const store = readStore();
    if (!Array.isArray(store.feedback)) store.feedback = [];
    const item = {
      id: `fb_${Date.now()}`,
         scope,
         author,
         kind,
         message,
         created_at: new Date().toISOString()
    };
    store.feedback.unshift(item);
    writeStore(store);
    return res.status(201).json({ comment: item });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not post comment.' });
  }
});
