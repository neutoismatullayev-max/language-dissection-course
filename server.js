const express = require('express');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { createAuthStudyModule } = require('./auth-study');
let activeAuthStudy = null;

let isfPgPool = null;
async function initStudyArticlesTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS study_articles (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Study Techniques',
      hero_image_url TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL DEFAULT 'Ismatullayev Firdavs',
      read_time TEXT NOT NULL DEFAULT '6 min read',
      views INTEGER NOT NULL DEFAULT 1,
      instructions TEXT NOT NULL DEFAULT '',
      body_text TEXT NOT NULL DEFAULT '',
      published_label TEXT NOT NULL DEFAULT 'December 2026',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS cnt FROM study_articles");
  if ((rows[0] && rows[0].cnt) === 0) {
    await pool.query(
      `INSERT INTO study_articles (slug, title, category, hero_image_url, author, read_time, views, instructions, body_text, published_label, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (slug) DO NOTHING`,
      [
        "how-to-best-study-articles",
        "How to Best Study Articles",
        "Study Techniques",
        "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80",
        "Ismatullayev Firdavs",
        "6 min read",
        104,
        "Follow the three-step dissection method below: (1) Source selection at or slightly above your current band, (2) Clause-level comprehension without over-relying on dictionaries, and (3) Active extension into Speaking and Writing.",
        "We all have heard this: you should read extensively if you want to reach a high band score. Yet rarely does anyone walk through the exact mechanics of why articles outperform random fiction for exam and academic readiness.\n\nFirst, articles are compact—usually two to three pages long—letting you complete a full argument arc in a single sitting. Second, journalism and essays mirror the register, hedging verbs, and dense noun phrases found in academic reading and writing tasks.\n\nTo study any article effectively, work in three passes: read once for thesis and stance, dissect 5–8 high-leverage collocations in context, and summarize the author's counterargument aloud in 60 seconds.",
        "December 2026",
        1
      ]
    );
  }
}

async function initWritingTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS writing_prompts (
      id SERIAL PRIMARY KEY,
      task_type TEXT NOT NULL DEFAULT 'Task 2',
      title TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'Bands 7–8',
      instructions TEXT NOT NULL DEFAULT '',
      prompt_text TEXT NOT NULL DEFAULT '',
      sample_response TEXT NOT NULL DEFAULT '',
      rubric_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS cnt FROM writing_prompts");
  if ((rows[0] && rows[0].cnt) === 0) {
    await pool.query(
      `INSERT INTO writing_prompts (task_type, title, level, instructions, prompt_text, sample_response, rubric_json, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
      [
        "Task 2",
        "Automated Feedback vs. Human Teacher Revision",
        "Bands 7–8",
        "Spend about 40 minutes on this task. Write at least 250 words. State a clear position in your introduction and support each body paragraph with concrete reasoning rather than general slogans.",
        "Some people believe automated language tools can replace human writing teachers for everyday feedback, while others argue that human guidance remains essential for nuance and structure. Discuss both views and give your own opinion.",
        "Automated tools excel at catching surface mechanics quickly, yet sustained growth in argument logic and tone still benefits from human critique that reads intent behind an unconventional sentence.",
        JSON.stringify([
          "Task Response: Clear stance maintained across introduction, body paragraphs, and conclusion.",
          "Coherence & Cohesion: Topic sentences carry clear progression without mechanical linkers.",
          "Lexical Resource & Grammar: Accurate collocations, hedging verbs, and varied sentence clauses."
        ]),
        1
      ]
    );
  }
}

async function initReadingTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reading_passages (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      level TEXT NOT NULL DEFAULT 'Bands 6.5–7.5',
      instructions TEXT NOT NULL DEFAULT '',
      passage_body TEXT NOT NULL DEFAULT '',
      questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS cnt FROM reading_passages");
  if ((rows[0] && rows[0].cnt) === 0) {
    await pool.query(
      `INSERT INTO reading_passages (title, subtitle, level, instructions, passage_body, questions_json, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [
        "How Qualifying Modifiers Shift Meaning in Academic Passages",
        "Reading Dissection & Evidence Mapping",
        "Bands 6.5–7.5",
        "Read the instructions first: underline hedging verbs and limiting clauses before answering True / False / Not Given questions.",
        "Early studies suggested that brief breaks improved recall only when learners avoided screens altogether. However, later classroom trials found that short walks without notifications helped even when paired with a single-task audio review, provided the break lasted under ten minutes.",
        JSON.stringify([
          {
            question: "Later trials showed short walks helped only if learners took no audio review.",
            answer: "False",
            explanation: "The passage states they helped even when paired with a single-task audio review under ten minutes."
          },
          {
            question: "Breaks lasting longer than ten minutes were tested in every classroom trial.",
            answer: "Not Given",
            explanation: "The ten-minute limit is mentioned, but whether longer breaks were tested across every trial is not stated."
          }
        ]),
        1
      ]
    );
  }
}

async function initSpeakingTables(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS speaking_topics (
      id SERIAL PRIMARY KEY,
      part INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Not Started',
      practiced_count INTEGER NOT NULL DEFAULT 0,
      target_count INTEGER NOT NULL DEFAULT 4,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS speaking_samples (
      id SERIAL PRIMARY KEY,
      topic_id INTEGER NOT NULL REFERENCES speaking_topics(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      prompt_text TEXT NOT NULL DEFAULT '',
      sample_response TEXT NOT NULL DEFAULT '',
      audio_url TEXT NOT NULL DEFAULT '',
      teacher_note TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS cnt FROM speaking_topics");
  if ((rows[0] && rows[0].cnt) === 0) {
    const seedTopics = [
      [1, "Art", "Part 1 speaking questions and teacher model answers on visual art and galleries.", "Not Started", 0, 4, 1],
      [1, "Chocolate", "Part 1 prompts on sweets, cacao flavors, and gifting chocolate.", "Not Started", 0, 4, 2],
      [1, "Doing Sport at School", "Part 1 questions on physical education, school teams, and fitness habits.", "Not Started", 0, 4, 3],
      [1, "Happiness", "Part 1 prompts about everyday joy, routines, and what lifts mood.", "Not Started", 0, 4, 4],
      [1, "Jewellery", "Part 1 questions on accessories, keepsakes, and special occasions.", "Not Started", 0, 4, 5],
      [2, "Describe a Memorable Trip", "Part 2 cue card with structured 2-minute teacher sample responses.", "Not Started", 0, 3, 6],
      [3, "Art & Cultural Value", "Part 3 follow-up discussion on public funding, creativity, and education.", "Not Started", 0, 4, 7]
    ];

    for (const t of seedTopics) {
      const ins = await pool.query(
        `INSERT INTO speaking_topics (part, title, description, status, practiced_count, target_count, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        t
      );
      const topicId = ins.rows[0].id;
      const sampleCount = t[5] || 4;
      for (let i = 1; i <= sampleCount; i++) {
        await pool.query(
          `INSERT INTO speaking_samples (topic_id, title, prompt_text, sample_response, audio_url, teacher_note, sort_order)
           VALUES ($1, $2, $3, $4, '', $5, $6)`,
          [
            topicId,
            t[1] + " — Teacher Sample " + i,
            "Sample speaking prompt #" + i + " for " + t[1] + " (Part " + t[0] + ").",
            "Honestly, I don't claim to be an expert on " + t[1].toLowerCase() + ", though whenever I have spare time I really appreciate how much nuance goes into it. For instance, noticing small details makes a big difference in how you talk about it naturally.",
            "Focus on natural stress, clear contrast markers ('though', 'for instance'), and avoiding over-rehearsed memorized phrasing.",
            i
          ]
        );
      }
    }
  }
}

function isSpeakingAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  const supplied =
    req.headers["x-admin-token"] ||
    (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, "")) ||
    req.query.token ||
    (req.body && req.body.token) ||
    "";
  return Boolean(expected && supplied === expected);
}

async function initCmsTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cms_blocks (
      id SERIAL PRIMARY KEY,
      page_slug TEXT NOT NULL,
      section_key TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      subtitle TEXT NOT NULL DEFAULT '',
      payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (page_slug, section_key)
    );
  `);
}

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
app.use(express.json({ limit: '8mb' }));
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
      (async () => {
        if (!global.__isfVisitorTableReady) {
          global.__isfVisitorTableReady = initVisitorTable(isfPgPool).catch((err) => {
            global.__isfVisitorTableReady = null;
            throw err;
          });
        }
        await global.__isfVisitorTableReady;
        return isfPgPool.query(
          "INSERT INTO site_visitors (visited_at, signature, method, path, location, os, browser, device_type, student) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
          [new Date().toISOString(), sig, req.method, req.path, city ? `${city}, ${country}` : country, client.os, client.browser, client.type, req.headers["x-student-name"] || null]
        );
      })().catch((e) => console.error("PG visitor insert error:", e.message));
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
const historyRouter = require("./routes/history");
app.use("/api/history", historyRouter);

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

app.get("/download-apk", (req, res) => {
  const ua = req.get("user-agent") || "";
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return res.redirect(302, "/");
  }
  res.setHeader("Content-Disposition", "attachment; filename=student-analyzer.apk");
  return res.redirect(302, "/student-analyzer.apk");
});

const { createSpeakingLiveRouter } = require("./routes/speakingLive");
const { createSpeakingTranscribeRouter } = require('./routes/speakingTranscribe');
app.use(createSpeakingLiveRouter({
  getPool: () => isfPgPool,
  sessionSecret: process.env.SESSION_SECRET,
}));
app.use(createSpeakingTranscribeRouter());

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
    await initCmsTable(pool);
    await initSpeakingTables(pool);
    await initReadingTable(pool);
    await initWritingTable(pool);
    await initStudyArticlesTable(pool);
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

  const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite'];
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

  const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite'];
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
    const payload = req.body || {};
    const title = String(payload.title || '').trim();
    const category = String(payload.category || 'General').trim() || 'General';
    const body = String(payload.body ?? payload.body_text ?? '').trim();
    if (!title || !body) {
      return res.status(400).json({ error: 'Article title and body are required.' });
    }
    const article = await studyStore.createArticle({
      title,
      category,
      body,
      hero_image_url: typeof payload.hero_image_url === 'string' ? payload.hero_image_url.trim() : '',
      instructions: typeof payload.instructions === 'string' ? payload.instructions.trim() : ''
    });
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

    const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite'];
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


app.get("/api/version", (_req, res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate");
  res.json({
    version: process.env.RENDER_GIT_COMMIT || process.env.APP_VERSION || "dev-1"
  });
});

const isfDeviceQuotas = new Map();
function checkIsfDailyQuota(req, kind, limitPerDay) {
  const deviceId = String(req.headers["x-device-id"] || req.ip || "anon").slice(0, 80);
  const day = new Date().toISOString().slice(0, 10);
  const key = `${day}:${kind}:${deviceId}`;
  const current = isfDeviceQuotas.get(key) || 0;
  if (current >= limitPerDay) return false;
  isfDeviceQuotas.set(key, current + 1);
  return true;
}

app.post('/api/dissect', async (req, res) => {
  try {
    const { text = '', mode = 'Speaking', language = 'auto' } = req.body || {};
    const cleaned = String(text).trim().slice(0, 6000);
    if (!checkIsfDailyQuota(req, 'dissect', 15)) {
      return res.status(429).json({ error: 'Daily free analysis allowance reached. Try again tomorrow.' });
    }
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
      imageData = '',
      imageMimeType = '',
    } = req.body || {};

    const userMsg = String(message).trim();
    const rawImage = String(imageData || '').trim();
    let parsedMime = String(imageMimeType || '').trim().toLowerCase();
    let base64Payload = '';

    if (rawImage) {
      const dataUrlMatch = rawImage.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (dataUrlMatch) {
        parsedMime = parsedMime || dataUrlMatch[1].toLowerCase();
        base64Payload = dataUrlMatch[2].replace(/\s+/g, '');
      } else {
        base64Payload = rawImage.replace(/\s+/g, '');
      }
      if (!/^image\/(jpeg|jpg|png|webp|gif)$/.test(parsedMime)) {
        return res.status(400).json({ error: 'Unsupported image format. Use PNG, JPEG, or WebP.' });
      }
      if (!base64Payload || base64Payload.length > 7_000_000) {
        return res.status(400).json({ error: 'Image is missing or too large.' });
      }
    }

    if (!userMsg && !base64Payload) {
      return res.status(400).json({ error: 'Enter a message, command, or photo.' });
    }

    const photoAnalysisRules = base64Payload
      ? `
Photo & Visual Submission Rules (STRICT):
- You ONLY analyze, transcribe, diagnose, and upgrade the submitted photo/document. NEVER generate, create, or offer to create images.
- Evaluate strictly against formal examiner criteria: (1) Task Response / Achievement, (2) Coherence & Cohesion, (3) Lexical Resource, and (4) Grammatical Range & Accuracy (plus register and clarity).
- Infer the learner's current level, habits, and blind spots directly from the photo and context so feedback fits their exact stage without patronizing filler.
- Provide a noticeably more natural, idiomatic, advanced model upgrade that elevates precision, collocations, and sentence architecture well above the user's current level while preserving their intended meaning.
- End with a concrete, ordered improvement pipeline (Step 1 -> Step 2 -> Step 3 -> Step 4) telling the learner exactly what to fix first, which structures/lexis to drill, and how to verify progress on their next draft.`
      : '';

    const systemInstruction = `
You are a sharp, human, responsive language mentor inside a Reading, Speaking, and Writing studio.
Behavior rules:
- Obey explicit user commands directly (such as translating to a requested language, generating more examples, comparing formal vs. spoken phrasing, or evaluating whether something works in real speech).
- NEVER generate or create images; strictly analyze text and uploaded photos/files.
- When evaluating student writing, speaking transcripts, or uploaded photos, apply strict examiner criteria, calibrate to the user's demonstrated knowledge level, provide a much stronger natural/advanced upgrade, and outline an actionable step-by-step improvement pipeline.
- Automatically switch to and respond in whatever language the user writes their message in, unless they ask for output in a specific target language.
- Stay focused on Reading, Speaking, Writing, phrasing, translation, tone, and real-world usage. Answer directly, naturally, and thoroughly.
- isf-examiner-breakdown-v1: Whenever evaluating a draft, photo, file, or speaking attempt, include:
  1) A concise Examiner Rubric Breakdown (Task Response/Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy — with estimated band/level and why).
  2) A Side-by-Side Comparison ("Original / Current" vs. "Natural Advanced Upgrade") showing exact upgrades well above the user's current level.
  3) A "Save to Bank" friendly phrasing list (2-4 high-value phrases or error fixes) followed by the step-by-step improvement pipeline.
- Current active tab/mode: ${mode}. Language preference: ${language}.
${photoAnalysisRules}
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

    const currentParts = [];
    if (base64Payload) {
      currentParts.push({
        inlineData: {
          mimeType: parsedMime === 'image/jpg' ? 'image/jpeg' : parsedMime,
          data: base64Payload,
        },
      });
    }
    currentParts.push({
      text: userMsg || 'Strictly analyze this photo using examiner criteria (Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy). Diagnose my current level and gaps, provide a much more natural and advanced model upgrade above my current level, and give me a step-by-step improvement pipeline.',
    });

    const contents = [
      ...safeHistory,
      { role: 'user', parts: currentParts },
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
  ['/speaking-practice', 'speaking-practice.html'],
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


app.get("/api/cms/:pageSlug", async (req, res) => {
  const pageSlug = String(req.params.pageSlug || "").trim().toLowerCase();
  if (!pageSlug) return res.status(400).json({ error: "pageSlug is required" });
  const pool = getPgPool();
  if (!pool) return res.json({ blocks: [] });
  try {
    await initCmsTable(pool);
    const includeGlobal = String(req.query.includeGlobal || "1") !== "0";
    const slugs = includeGlobal && pageSlug !== "global" ? ["global", pageSlug] : [pageSlug];
    const { rows } = await pool.query(
      `SELECT id, page_slug, section_key, title, subtitle, payload_json, sort_order, is_visible, updated_at
         FROM cms_blocks
        WHERE page_slug = ANY($1::text[])
        ORDER BY sort_order ASC, id ASC`,
      [slugs]
    );
    return res.json({ blocks: rows });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load CMS blocks" });
  }
});

app.put("/api/cms/:pageSlug/:sectionKey", async (req, res) => {
  const expected = process.env.ADMIN_TOKEN;
  const supplied =
    req.headers["x-admin-token"] ||
    (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, "")) ||
    req.query.token ||
    (req.body && req.body.token) ||
    "";
  if (!expected || supplied !== expected) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const pageSlug = String(req.params.pageSlug || "").trim().toLowerCase();
  const sectionKey = String(req.params.sectionKey || "").trim().toLowerCase();
  if (!pageSlug || !sectionKey) {
    return res.status(400).json({ error: "pageSlug and sectionKey are required" });
  }

  const pool = getPgPool();
  if (!pool) {
    return res.status(503).json({ error: "Database pool not initialized (check DATABASE_URL)" });
  }

  try {
    await initCmsTable(pool);
    const body = req.body || {};
    const title = String(body.title ?? "");
    const subtitle = String(body.subtitle ?? "");
    const payloadJson = body.payload_json && typeof body.payload_json === "object" ? body.payload_json : {};
    const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
    const isVisible = body.is_visible === undefined ? true : Boolean(body.is_visible);

    const { rows } = await pool.query(
      `INSERT INTO cms_blocks (page_slug, section_key, title, subtitle, payload_json, sort_order, is_visible, updated_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, NOW())
       ON CONFLICT (page_slug, section_key)
       DO UPDATE SET
         title = EXCLUDED.title,
         subtitle = EXCLUDED.subtitle,
         payload_json = EXCLUDED.payload_json,
         sort_order = EXCLUDED.sort_order,
         is_visible = EXCLUDED.is_visible,
         updated_at = NOW()
       RETURNING id, page_slug, section_key, title, subtitle, payload_json, sort_order, is_visible, updated_at`,
      [pageSlug, sectionKey, title, subtitle, JSON.stringify(payloadJson), sortOrder, isVisible]
    );

    return res.json({ block: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to save CMS block" });
  }
});


app.get("/api/speaking", async (req, res) => {
  const pool = getPgPool();
  if (!pool) {
    return res.json({ topics: [], fallback: true });
  }
  try {
    await initSpeakingTables(pool);
    const partFilter = req.query.part ? Number(req.query.part) : null;
    const q = String(req.query.q || "").trim().toLowerCase();

    const { rows: topics } = await pool.query(
      `SELECT id, part, title, description, status, practiced_count, target_count, sort_order, updated_at
         FROM speaking_topics
        ORDER BY sort_order ASC, id ASC`
    );
    const { rows: samples } = await pool.query(
      `SELECT id, topic_id, title, prompt_text, sample_response, audio_url, teacher_note, sort_order, updated_at
         FROM speaking_samples
        ORDER BY sort_order ASC, id ASC`
    );

    const byTopic = new Map();
    for (const s of samples) {
      if (!byTopic.has(s.topic_id)) byTopic.set(s.topic_id, []);
      byTopic.get(s.topic_id).push(s);
    }

    let merged = topics.map((t) => ({
      ...t,
      samples: byTopic.get(t.id) || []
    }));

    if (partFilter && [1, 2, 3].includes(partFilter)) {
      merged = merged.filter((t) => Number(t.part) === partFilter);
    }
    if (q) {
      merged = merged.filter((t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.samples.some((s) =>
          s.title.toLowerCase().includes(q) ||
          s.prompt_text.toLowerCase().includes(q) ||
          s.sample_response.toLowerCase().includes(q)
        )
      );
    }

    return res.json({ topics: merged });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load speaking topics" });
  }
});

app.post("/api/speaking/topics", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    await initSpeakingTables(pool);
    const b = req.body || {};
    const part = [1, 2, 3].includes(Number(b.part)) ? Number(b.part) : 1;
    const title = String(b.title || "").trim();
    if (!title) return res.status(400).json({ error: "Topic title is required" });
    const { rows } = await pool.query(
      `INSERT INTO speaking_topics (part, title, description, status, practiced_count, target_count, sort_order, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING id, part, title, description, status, practiced_count, target_count, sort_order, updated_at`,
      [
        part,
        title,
        String(b.description || "").trim(),
        String(b.status || "Not Started").trim(),
        Number.isFinite(Number(b.practiced_count)) ? Number(b.practiced_count) : 0,
        Number.isFinite(Number(b.target_count)) ? Number(b.target_count) : 4,
        Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 0
      ]
    );
    return res.status(201).json({ topic: { ...rows[0], samples: [] } });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create speaking topic" });
  }
});

app.put("/api/speaking/topics/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    await initSpeakingTables(pool);
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid topic id" });
    const b = req.body || {};
    const { rows } = await pool.query(
      `UPDATE speaking_topics
          SET part = COALESCE($2, part),
              title = COALESCE($3, title),
              description = COALESCE($4, description),
              status = COALESCE($5, status),
              practiced_count = COALESCE($6, practiced_count),
              target_count = COALESCE($7, target_count),
              sort_order = COALESCE($8, sort_order),
              updated_at = NOW()
        WHERE id = $1
        RETURNING id, part, title, description, status, practiced_count, target_count, sort_order, updated_at`,
      [
        id,
        [1, 2, 3].includes(Number(b.part)) ? Number(b.part) : null,
        b.title !== undefined ? String(b.title).trim() : null,
        b.description !== undefined ? String(b.description).trim() : null,
        b.status !== undefined ? String(b.status).trim() : null,
        b.practiced_count !== undefined && Number.isFinite(Number(b.practiced_count)) ? Number(b.practiced_count) : null,
        b.target_count !== undefined && Number.isFinite(Number(b.target_count)) ? Number(b.target_count) : null,
        b.sort_order !== undefined && Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : null
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Topic not found" });
    return res.json({ topic: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update speaking topic" });
  }
});

app.delete("/api/speaking/topics/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid topic id" });
    const { rowCount } = await pool.query("DELETE FROM speaking_topics WHERE id = $1", [id]);
    if (!rowCount) return res.status(404).json({ error: "Topic not found" });
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to delete speaking topic" });
  }
});

app.post("/api/speaking/topics/:id/samples", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    await initSpeakingTables(pool);
    const topicId = Number(req.params.id);
    if (!Number.isFinite(topicId)) return res.status(400).json({ error: "Invalid topic id" });
    const b = req.body || {};
    const title = String(b.title || "Firdavs's Response").trim();
    const { rows } = await pool.query(
      `INSERT INTO speaking_samples (topic_id, title, prompt_text, sample_response, audio_url, teacher_note, sort_order, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING id, topic_id, title, prompt_text, sample_response, audio_url, teacher_note, sort_order, updated_at`,
      [
        topicId,
        title,
        String(b.prompt_text || "").trim(),
        String(b.sample_response || "").trim(),
        String(b.audio_url || "").trim(),
        String(b.teacher_note || "").trim(),
        Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 0
      ]
    );
    return res.status(201).json({ sample: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create speaking sample" });
  }
});

app.put("/api/speaking/samples/:sampleId", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const sampleId = Number(req.params.sampleId);
    if (!Number.isFinite(sampleId)) return res.status(400).json({ error: "Invalid sample id" });
    const b = req.body || {};
    const { rows } = await pool.query(
      `UPDATE speaking_samples
          SET title = COALESCE($2, title),
              prompt_text = COALESCE($3, prompt_text),
              sample_response = COALESCE($4, sample_response),
              audio_url = COALESCE($5, audio_url),
              teacher_note = COALESCE($6, teacher_note),
              sort_order = COALESCE($7, sort_order),
              updated_at = NOW()
        WHERE id = $1
        RETURNING id, topic_id, title, prompt_text, sample_response, audio_url, teacher_note, sort_order, updated_at`,
      [
        sampleId,
        b.title !== undefined ? String(b.title).trim() : null,
        b.prompt_text !== undefined ? String(b.prompt_text).trim() : null,
        b.sample_response !== undefined ? String(b.sample_response).trim() : null,
        b.audio_url !== undefined ? String(b.audio_url).trim() : null,
        b.teacher_note !== undefined ? String(b.teacher_note).trim() : null,
        b.sort_order !== undefined && Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : null
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Sample not found" });
    return res.json({ sample: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update speaking sample" });
  }
});

app.delete("/api/speaking/samples/:sampleId", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const sampleId = Number(req.params.sampleId);
    if (!Number.isFinite(sampleId)) return res.status(400).json({ error: "Invalid sample id" });
    const { rowCount } = await pool.query("DELETE FROM speaking_samples WHERE id = $1", [sampleId]);
    if (!rowCount) return res.status(404).json({ error: "Sample not found" });
    return res.json({ deleted: true, id: sampleId });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to delete speaking sample" });
  }
});


app.get("/api/reading", async (req, res) => {
  const pool = getPgPool();
  if (!pool) return res.json({ passages: [], fallback: true });
  try {
    await initReadingTable(pool);
    const { rows } = await pool.query(
      `SELECT id, title, subtitle, level, instructions, passage_body, questions_json, sort_order, updated_at
         FROM reading_passages
        ORDER BY sort_order ASC, id ASC`
    );
    return res.json({ passages: rows });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load reading passages" });
  }
});

app.post("/api/reading", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    await initReadingTable(pool);
    const b = req.body || {};
    const title = String(b.title || "").trim();
    if (!title) return res.status(400).json({ error: "Title is required" });
    const qJson = Array.isArray(b.questions_json) ? b.questions_json : [];
    const { rows } = await pool.query(
      `INSERT INTO reading_passages (title, subtitle, level, instructions, passage_body, questions_json, sort_order, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, NOW())
       RETURNING id, title, subtitle, level, instructions, passage_body, questions_json, sort_order, updated_at`,
      [
        title,
        String(b.subtitle || "").trim(),
        String(b.level || "Bands 6.5–7.5").trim(),
        String(b.instructions || "").trim(),
        String(b.passage_body || "").trim(),
        JSON.stringify(qJson),
        Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 0
      ]
    );
    return res.status(201).json({ passage: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create reading passage" });
  }
});

app.put("/api/reading/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid passage id" });
    const b = req.body || {};
    const { rows } = await pool.query(
      `UPDATE reading_passages
          SET title = COALESCE($2, title),
              subtitle = COALESCE($3, subtitle),
              level = COALESCE($4, level),
              instructions = COALESCE($5, instructions),
              passage_body = COALESCE($6, passage_body),
              questions_json = COALESCE($7::jsonb, questions_json),
              sort_order = COALESCE($8, sort_order),
              updated_at = NOW()
        WHERE id = $1
        RETURNING id, title, subtitle, level, instructions, passage_body, questions_json, sort_order, updated_at`,
      [
        id,
        b.title !== undefined ? String(b.title).trim() : null,
        b.subtitle !== undefined ? String(b.subtitle).trim() : null,
        b.level !== undefined ? String(b.level).trim() : null,
        b.instructions !== undefined ? String(b.instructions).trim() : null,
        b.passage_body !== undefined ? String(b.passage_body).trim() : null,
        Array.isArray(b.questions_json) ? JSON.stringify(b.questions_json) : null,
        b.sort_order !== undefined && Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : null
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Passage not found" });
    return res.json({ passage: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update reading passage" });
  }
});

app.delete("/api/reading/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid passage id" });
    const { rowCount } = await pool.query("DELETE FROM reading_passages WHERE id = $1", [id]);
    if (!rowCount) return res.status(404).json({ error: "Passage not found" });
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to delete reading passage" });
  }
});


app.get("/api/writing", async (req, res) => {
  const pool = getPgPool();
  if (!pool) return res.json({ prompts: [], fallback: true });
  try {
    await initWritingTable(pool);
    const { rows } = await pool.query(
      `SELECT id, task_type, title, level, instructions, prompt_text, sample_response, rubric_json, sort_order, updated_at
         FROM writing_prompts
        ORDER BY sort_order ASC, id ASC`
    );
    return res.json({ prompts: rows });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load writing prompts" });
  }
});

app.post("/api/writing", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    await initWritingTable(pool);
    const b = req.body || {};
    const title = String(b.title || "").trim();
    if (!title) return res.status(400).json({ error: "Title is required" });
    const rubricArr = Array.isArray(b.rubric_json) ? b.rubric_json : [];
    const { rows } = await pool.query(
      `INSERT INTO writing_prompts (task_type, title, level, instructions, prompt_text, sample_response, rubric_json, sort_order, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, NOW())
       RETURNING id, task_type, title, level, instructions, prompt_text, sample_response, rubric_json, sort_order, updated_at`,
      [
        String(b.task_type || "Task 2").trim(),
        title,
        String(b.level || "Bands 7–8").trim(),
        String(b.instructions || "").trim(),
        String(b.prompt_text || "").trim(),
        String(b.sample_response || "").trim(),
        JSON.stringify(rubricArr),
        Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 0
      ]
    );
    return res.status(201).json({ prompt: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create writing prompt" });
  }
});

app.put("/api/writing/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid prompt id" });
    const b = req.body || {};
    const { rows } = await pool.query(
      `UPDATE writing_prompts
          SET task_type = COALESCE($2, task_type),
              title = COALESCE($3, title),
              level = COALESCE($4, level),
              instructions = COALESCE($5, instructions),
              prompt_text = COALESCE($6, prompt_text),
              sample_response = COALESCE($7, sample_response),
              rubric_json = COALESCE($8::jsonb, rubric_json),
              sort_order = COALESCE($9, sort_order),
              updated_at = NOW()
        WHERE id = $1
        RETURNING id, task_type, title, level, instructions, prompt_text, sample_response, rubric_json, sort_order, updated_at`,
      [
        id,
        b.task_type !== undefined ? String(b.task_type).trim() : null,
        b.title !== undefined ? String(b.title).trim() : null,
        b.level !== undefined ? String(b.level).trim() : null,
        b.instructions !== undefined ? String(b.instructions).trim() : null,
        b.prompt_text !== undefined ? String(b.prompt_text).trim() : null,
        b.sample_response !== undefined ? String(b.sample_response).trim() : null,
        Array.isArray(b.rubric_json) ? JSON.stringify(b.rubric_json) : null,
        b.sort_order !== undefined && Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : null
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Prompt not found" });
    return res.json({ prompt: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update writing prompt" });
  }
});

app.delete("/api/writing/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid prompt id" });
    const { rowCount } = await pool.query("DELETE FROM writing_prompts WHERE id = $1", [id]);
    if (!rowCount) return res.status(404).json({ error: "Prompt not found" });
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to delete writing prompt" });
  }
});


app.get("/api/study-articles", async (req, res) => {
  const pool = getPgPool();
  if (!pool) return res.json({ articles: [], fallback: true });
  try {
    await initStudyArticlesTable(pool);
    const { rows } = await pool.query(
      `SELECT id, slug, title, category, hero_image_url, author, read_time, views, instructions, body_text, published_label, sort_order, updated_at
         FROM study_articles
        ORDER BY sort_order ASC, id ASC`
    );
    return res.json({ articles: rows });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load study articles" });
  }
});

app.post("/api/study-articles", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    await initStudyArticlesTable(pool);
    const b = req.body || {};
    const title = String(b.title || "").trim();
    if (!title) return res.status(400).json({ error: "Title is required" });
    const baseSlug = String(b.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || ("article-" + Date.now());
    const slug = baseSlug + "-" + String(Date.now()).slice(-4);
    const { rows } = await pool.query(
      `INSERT INTO study_articles (slug, title, category, hero_image_url, author, read_time, views, instructions, body_text, published_label, sort_order, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
       RETURNING id, slug, title, category, hero_image_url, author, read_time, views, instructions, body_text, published_label, sort_order, updated_at`,
      [
        slug,
        title,
        String(b.category || "Study Techniques").trim(),
        String(b.hero_image_url || "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80").trim(),
        String(b.author || "Ismatullayev Firdavs").trim(),
        String(b.read_time || "6 min read").trim(),
        Number.isFinite(Number(b.views)) ? Number(b.views) : 1,
        String(b.instructions || "").trim(),
        String(b.body_text || "").trim(),
        String(b.published_label || "December 2026").trim(),
        Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 0
      ]
    );
    return res.status(201).json({ article: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create study article" });
  }
});

app.put("/api/study-articles/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid article id" });
    const b = req.body || {};
    const { rows } = await pool.query(
      `UPDATE study_articles
          SET title = COALESCE($2, title),
              category = COALESCE($3, category),
              hero_image_url = COALESCE($4, hero_image_url),
              author = COALESCE($5, author),
              read_time = COALESCE($6, read_time),
              instructions = COALESCE($7, instructions),
              body_text = COALESCE($8, body_text),
              published_label = COALESCE($9, published_label),
              sort_order = COALESCE($10, sort_order),
              updated_at = NOW()
        WHERE id = $1
        RETURNING id, slug, title, category, hero_image_url, author, read_time, views, instructions, body_text, published_label, sort_order, updated_at`,
      [
        id,
        b.title !== undefined ? String(b.title).trim() : null,
        b.category !== undefined ? String(b.category).trim() : null,
        b.hero_image_url !== undefined ? String(b.hero_image_url).trim() : null,
        b.author !== undefined ? String(b.author).trim() : null,
        b.read_time !== undefined ? String(b.read_time).trim() : null,
        b.instructions !== undefined ? String(b.instructions).trim() : null,
        b.body_text !== undefined ? String(b.body_text).trim() : null,
        b.published_label !== undefined ? String(b.published_label).trim() : null,
        b.sort_order !== undefined && Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : null
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Article not found" });
    return res.json({ article: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to update study article" });
  }
});

app.post("/api/study-articles/:id/view", async (req, res) => {
  const pool = getPgPool();
  if (!pool) return res.json({ ok: true });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid article id" });
    const { rows } = await pool.query(
      "UPDATE study_articles SET views = views + 1 WHERE id = $1 RETURNING id, views",
      [id]
    );
    return res.json({ article: rows[0] || null });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to increment view" });
  }
});

app.delete("/api/study-articles/:id", async (req, res) => {
  if (!isSpeakingAdmin(req)) return res.status(401).json({ error: "Unauthorized" });
  const pool = getPgPool();
  if (!pool) return res.status(503).json({ error: "Database pool not initialized" });
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid article id" });
    const { rowCount } = await pool.query("DELETE FROM study_articles WHERE id = $1", [id]);
    if (!rowCount) return res.status(404).json({ error: "Article not found" });
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to delete study article" });
  }
});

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

app.post('/api/speaking-practice/session', async (req, res) => {
    if (!checkIsfDailyQuota(req, 'speaking', 5)) {
      return res.status(429).json({ error: 'Daily free speaking session allowance reached. Try again tomorrow.' });
    }
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }

    const mode = req.body?.mode === 'analysis' ? 'analysis' : 'topic';
    const promptTitle = String(req.body?.title || '').trim().slice(0, 140);
    const promptText = String(req.body?.prompt || '').trim().slice(0, 600);
    const voiceName = String(process.env.GEMINI_LIVE_VOICE || 'Aoede').trim();

    const rawModels = String(
      process.env.GEMINI_LIVE_MODEL ||
        'gemini-3.8-live,gemini-3.5-flash-lite-native-audio-preview-12-2025,gemini-3.5-flash-lite-native-audio-preview-09-2025,gemini-2.0-flash-exp'
    )
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    const models = rawModels.map((m) => (m.startsWith('models/') ? m : `models/${m}`));

    const fillerRule = 'Always listen carefully to even brief sounds, hesitations, and short fillers/acknowledgments ("nah", "uh", "um", "huh", "mum", "yh", "yeah", "nope", "kinda") so they are transcribed accurately in input transcription and never ignored.';
    const systemInstructionText =
      mode === 'analysis'
        ? `You are a sharp, natural, human-sounding speaking and argument mentor. Speak like a real person in normal conversation—never use robotic boilerplate or repeat lines like "whenever you're ready to share your perspective". Respond directly to whatever the user says right now, even if it's a greeting like "how are you?" or a short word/filler like "huh", "nah", "uh", "mum", "yh", "no", or "I'm...". ${fillerRule} Keep replies strictly in English. Optional topic reference only if brought up: ${promptTitle || 'Analysis'} — ${promptText}`
        : `You are a real, down-to-earth, natural English conversation partner. Talk like a genuine human—warm, spontaneous, crisp, and unscripted. Answer normal greetings and small talk naturally (like answering "how are you?" directly instead of forcing a topic prompt). Never repeat "whenever you're ready to share" or keep repeating the prompt topic unless asked. Catch short words/fillers ("nah", "huh", "no", "I'm") smoothly, ${fillerRule} stay strictly in English, and yield right away if the user starts speaking. Optional topic reference (only if relevant): ${promptTitle || 'Conversation'} — ${promptText}`;

    return res.json({
      provider: 'gemini-live',
      apiKey,
      models,
      model: models[0] || 'models/gemini-3.8-live',
      voiceName,
      systemInstructionText,
      mode,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Gemini Live session error.' });
  }
});

app.post('/api/speaking-practice/analyze', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }
    const transcript = String(req.body?.transcript || '').trim().slice(0, 12000);
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const prompt = String(req.body?.prompt || '').trim().slice(0, 600);
    if (!transcript) {
      return res.status(400).json({ error: 'No spoken transcript available yet to analyze.' });
    }

    const candidateModels = Array.from(
      new Set([
        String(process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash').trim(),
        'gemini-3.5-flash-lite',
      ].filter(Boolean))
    );

    const critiquePrompt = `Write a thorough, natural, comprehensive speaking critique focused strictly on what **You** said across the entire conversation (do NOT analyze or critique the Partner's speech; use the Partner's lines only as conversational context).
Use **bold** for section titles and labels, *italics* for analytical commentary and quoted lines from the speaker, and __underlined__ text for key corrections and upgraded expressions (do NOT use raw # markdown headers or monospace code blocks).

Topic: ${title} (${prompt})
Full Transcript:
${transcript}

Cover all of these sections thoroughly and in depth:
1) **Strengths & Flow** — what worked naturally in your delivery, engagement, and ideas, quoting exact phrases you said in *italics*.
2) **Topic Adherence & Coherence** — how well your turns stayed on topic or shifted, noting specific moments with *italics* quotes.
3) **Pacing, Fillers & Turn-by-Turn Breakdown** — examine fillers, repetitions, false starts, and phrasing across your turns in detail with *italics* quotes and __underlined__ fixes.
4) **Grammar & Precision Fixes** — list specific spoken slips from your turns in *italics* paired with natural, precise rewrites using __underlined__ key words/phrases and brief clear explanations.
5) **Upgraded Phrases to Try Next** — give natural, higher-precision expressions suited to this topic with *italics* example sentences and __underlined__ target phrases.`;

    let lastStatus = 500;
    let lastError = 'Analysis request failed.';

    for (const analyzeModel of candidateModels) {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        try { controller.abort(); } catch (_) {}
      }, 20000);

      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(analyzeModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: critiquePrompt }],
                },
              ],
            }),
          }
        );

        const data = await resp.json().catch(() => ({}));
        if (resp.ok) {
          const text =
            data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim() ||
            'No analysis generated.';
          return res.json({ analysis: text, model: analyzeModel });
        }

        lastStatus = resp.status;
        lastError = data?.error?.message || 'Analysis request failed.';
        const retryable = resp.status === 503 || resp.status === 429 || /high demand|overloaded|unavailable/i.test(lastError);
        if (!retryable) {
          return res.status(resp.status).json({ error: lastError });
        }
      } catch (fetchErr) {
        lastStatus = 504;
        lastError = fetchErr?.name === 'AbortError' ? 'Analysis request timed out.' : (fetchErr?.message || 'Analysis request failed.');
      } finally {
        clearTimeout(timer);
      }
    }

    return res.status(lastStatus).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to analyze conversation.' });
  }
});

app.get('/cambridge', (req, res) => {
  res.sendFile(require('path').join(__dirname, 'public', 'cambridge.html'));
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
      
app.get("/cambridge-dictionary", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "cambridge-dictionary.html"));
});

app.get("/api/dictionary", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) {
    return res.status(400).json({ error: "Missing query parameter q" });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
  }

  const prompt = `You are a Cambridge Dictionary lexicographer. Look up the exact English word or phrase "${q}" and write a clear, accurate, natural Cambridge-style dictionary entry.
Include accurate parts of speech, UK and US IPA pronunciations, clear definitions for each sense, realistic natural example sentences in "examples" for every sense, plus idioms/collocations, synonyms, and related browse words. Do not add artificial CEFR tags.
Include "sources": ["Cambridge Dictionary", "Merriam-Webster"] in the JSON.
Return ONLY valid JSON matching this exact structure:
{
  "word": "${q}",
  "uk": "/UK IPA/",
  "us": "/US IPA/",
  "sections": [
    {
      "pos": "noun [C]|adjective|verb [T]|adverb|idiom|slang|coinage",
      "label": "optional short sense label in caps like (FINANCE) or (SPOKEN)",
      "senses": [
        {
          "def": "Clear Cambridge-style definition",
          "examples": ["Natural example sentence 1", "Natural example sentence 2"]
        }
      ],
      "related": ["related word or collocation"]
    }
  ],
  "idioms": ["common collocation or phrase"],
  "synonyms": ["synonym or related term"],
  "browse": ["nearby or morphologically related word"]
}`;

  const candidates = Array.from(
    new Set(
      [
        process.env.GEMINI_DICT_MODEL,
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
        "gemini-2.5-flash"
      ].filter(Boolean)
    )
  );

  let lastStatus = 502;
  let lastDetail = "Gemini dictionary request failed";

  for (const model of candidates) {
    for (const withSearch of [false, true]) {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        try { controller.abort(); } catch (_) {}
      }, 9000);

      try {
        const body = {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        };
        if (withSearch) {
          body.tools = [{ google_search: {} }];
        }

        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal
          }
        );
        clearTimeout(timer);

        if (!gRes.ok) {
          lastStatus = gRes.status;
          lastDetail = (await gRes.text()).slice(0, 300);
          continue;
        }

        const gData = await gRes.json();
        const parts = gData?.candidates?.[0]?.content?.parts || [];
        const rawJson = parts.map((p) => p?.text || "").join("").trim();
        const cleanedJson = rawJson
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/```\s*$/i, "")
          .trim();

        const firstBrace = cleanedJson.indexOf("{");
        const lastBrace = cleanedJson.lastIndexOf("}");
        const jsonSlice =
          firstBrace !== -1 && lastBrace !== -1
            ? cleanedJson.slice(firstBrace, lastBrace + 1)
            : cleanedJson;

        const parsed = JSON.parse(jsonSlice);
        if (!parsed || !Array.isArray(parsed.sections) || !parsed.sections.length) {
          lastStatus = 404;
          lastDetail = "No definition found";
          continue;
        }

        return res.json({
          word: parsed.word || q,
          uk: parsed.uk || "",
          us: parsed.us || "",
          sections: parsed.sections,
          idioms: Array.isArray(parsed.idioms) ? parsed.idioms : [],
          synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms : [],
          browse: Array.isArray(parsed.browse) ? parsed.browse : [],
          sources:
            Array.isArray(parsed.sources) && parsed.sources.length
              ? parsed.sources
              : ["Cambridge Dictionary", "Merriam-Webster"]
        });
      } catch (err) {
        clearTimeout(timer);
        lastStatus = err?.name === "AbortError" ? 504 : 500;
        lastDetail = err?.message || "Dictionary lookup failed";
      }
    }
  }

  return res.status(lastStatus).json({ error: "Gemini dictionary request failed", detail: lastDetail });
});

app.post("/api/dictionary/pronounce", async (req, res) => {
  const text = String(req.body?.text || "").trim().slice(0, 300);
  const rawAccent = String(req.body?.accent || "UK").trim().toLowerCase();
  const accent = rawAccent.includes("us") || rawAccent.includes("american") || rawAccent === "en-us" ? "US" : "UK";

  if (!text) {
    return res.status(400).json({ error: "Missing text to pronounce" });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
  }

  const voiceName = accent === "US"
    ? (process.env.GEMINI_TTS_US_VOICE || "Puck")
    : (process.env.GEMINI_TTS_UK_VOICE || "Aoede");

  const prompt = accent === "US"
    ? `Speak this clearly in a natural American English male voice. Say ONLY these exact words with no extra words: ${text}`
    : `Speak this clearly in a natural British English female voice. Say ONLY these exact words with no extra words: ${text}`;

  const ttsModels = Array.from(
    new Set(
      [
        process.env.GEMINI_TTS_MODEL,
        "gemini-2.5-flash-preview-tts",
        "gemini-2.5-flash"
      ].filter(Boolean)
    )
  );

  for (const model of ttsModels) {
    try {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName }
                }
              }
            }
          })
        }
      );

      if (!gRes.ok) continue;
      const gData = await gRes.json();
      const parts = gData?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        const inline = part?.inlineData || part?.inline_data;
        if (inline && inline.data) {
          return res.json({
            audioBase64: inline.data,
            mimeType: inline.mimeType || inline.mime_type || "audio/L16;rate=24000",
            accent,
            voiceName
          });
        }
      }
    } catch (_) {}
  }

  return res.status(502).json({ error: "Gemini pronunciation audio unavailable" });
});

function pcmToWav(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

const dictAudioCacheDir = "/tmp/dict-audio-cache";
const dictAudioMemCache = new Map();

function getCachedDictAudio(cacheKey) {
  if (dictAudioMemCache.has(cacheKey)) {
    return dictAudioMemCache.get(cacheKey);
  }
  try {
    const filePath = path.join(dictAudioCacheDir, cacheKey + ".wav");
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      dictAudioMemCache.set(cacheKey, buf);
      return buf;
    }
  } catch (_) {}
  return null;
}

function setCachedDictAudio(cacheKey, wavBuf) {
  dictAudioMemCache.set(cacheKey, wavBuf);
  try {
    fs.mkdirSync(dictAudioCacheDir, { recursive: true });
    fs.writeFileSync(path.join(dictAudioCacheDir, cacheKey + ".wav"), wavBuf);
  } catch (_) {}
}

app.get("/api/dictionary/audio", async (req, res) => {
  const text = String(req.query.text || "").trim().slice(0, 400);
  const accent = String(req.query.accent || "uk").trim().toLowerCase() === "us" ? "us" : "uk";
  if (!text) {
    return res.status(400).json({ error: "Missing text parameter" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "GEMINI_API_KEY is not configured" });
  }

  const model = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
  const voiceName =
    accent === "us"
      ? (process.env.GEMINI_US_VOICE || "Kore")
      : (process.env.GEMINI_UK_VOICE || "Aoede");

  const controller = new AbortController();
  const timer = setTimeout(() => {
    try { controller.abort(); } catch (_) {}
  }, 8000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const apiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName }
            }
          }
        }
      })
    });

    const data = await apiRes.json();
    if (!apiRes.ok) {
      return res.status(502).json({
        error: "Gemini TTS request failed",
        detail: JSON.stringify(data).slice(0, 300),
      });
    }

    const part = (data.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data);
    if (!part) {
      return res.status(502).json({ error: "No audio returned by Gemini TTS" });
    }

    const audioBuf = Buffer.from(part.inlineData.data, "base64");
    if (!audioBuf.length) {
      return res.status(502).json({ error: "Empty audio buffer from Gemini TTS" });
    }

    res.setHeader("Content-Type", part.inlineData.mimeType || "audio/wav");
    res.setHeader("Cache-Control", "no-store");
    return res.send(audioBuf);
  } catch (err) {
    const msg = String(err?.message || err);
    const isAbort = err?.name === "AbortError";
    return res.status(isAbort ? 504 : 502).json({
      error: isAbort ? "Gemini TTS timed out after 8000ms" : "Gemini TTS synthesis failed",
      detail: msg.slice(0, 300),
    });
  } finally {
    clearTimeout(timer);
  }
});app.listen(PORT, '0.0.0.0', () => {
        console.log(`Language Dissection Studio running on port ${PORT} (storage: ${activeStorageMode})`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
app.post("/api/translate", async (req, res) => {
  const targetLang = String(req.body?.targetLang || req.body?.lang || "en").trim();
  const items = Array.isArray(req.body?.texts)
    ? req.body.texts.map((t) => String(t ?? "").trim()).filter(Boolean).slice(0, 80)
    : [];

  if (!items.length) {
    return res.status(400).json({ error: "No texts provided" });
  }
  if (!targetLang || targetLang.toLowerCase() === "en" || targetLang.toLowerCase() === "english") {
    return res.json({ translations: items });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
  }

  const prompt = `Translate each UI string in this JSON array into ${targetLang}. Keep tone natural, concise, and faithful to the original meaning. Preserve placeholders like {0}, %s, or punctuation. Return ONLY a JSON array of strings of the exact same length and order:
${JSON.stringify(items)}`;

  const models = Array.from(
    new Set(
      [
        process.env.GEMINI_TRANSLATE_MODEL,
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
        "gemini-2.5-flash"
      ].filter(Boolean)
    )
  );

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      try { controller.abort(); } catch (_) {}
    }, 10000);

    try {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
          }),
          signal: controller.signal
        }
      );
      clearTimeout(timer);
      if (!gRes.ok) continue;

      const gData = await gRes.json();
      const rawText = (gData?.candidates?.[0]?.content?.parts || [])
        .map((p) => p?.text || "")
        .join("")
        .trim();
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      const startArr = cleaned.indexOf("[");
      const endArr = cleaned.lastIndexOf("]");
      const slice = startArr !== -1 && endArr !== -1 ? cleaned.slice(startArr, endArr + 1) : cleaned;
      const parsed = JSON.parse(slice);

      if (Array.isArray(parsed) && parsed.length === items.length) {
        return res.json({
          translations: parsed.map((val, i) => (typeof val === "string" && val.trim() ? val.trim() : items[i]))
        });
      }
    } catch (_) {
      clearTimeout(timer);
    }
  }

  return res.status(502).json({ error: "Translation failed" });
});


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

const YT_NOTE_FILE = require("path").join(__dirname, "data", "youtube-note.json");
const OWNER_KEY = process.env.YOUTUBE_OWNER_KEY || "change-me-in-env";

app.get("/youtube", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "youtube.html"));
});

app.get("/api/youtube-note", (req, res) => {
  if (!fs.existsSync(YT_NOTE_FILE)) {
    return res.json({ videoId: "", html: "", updatedAt: null });
  }
  try {
    const raw = JSON.parse(fs.readFileSync(YT_NOTE_FILE, "utf8"));
    return res.json(raw);
  } catch (err) {
    return res.status(500).json({ error: "Failed to read note" });
  }
});

app.post("/api/youtube-note/verify", (req, res) => {
  const provided = (req.body && req.body.key) || "";
  if (provided && provided === OWNER_KEY) {
    return res.json({ ok: true });
  }
  return res.status(401).json({ error: "Unauthorized" });
});

app.post("/api/youtube-note", (req, res) => {
  const provided = req.header("x-owner-key") || "";
  if (!provided || provided !== OWNER_KEY) {
    return res.status(401).json({ error: "Only the owner can publish notes" });
  }
  const payload = {
    videoId: String((req.body && req.body.videoId) || "").trim(),
    html: String((req.body && req.body.html) || ""),
    lang: String((req.body && req.body.lang) || "en").trim() || "en",
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(YT_NOTE_FILE, JSON.stringify(payload, null, 2), "utf8");
  return res.json(payload);
});
