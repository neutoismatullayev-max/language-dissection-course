const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');

const SESSION_COOKIE_NAME = 'lds_session';

function createAuthStudyModule({ pool, getPool, googleClientId, sessionSecret, adminToken }) {
  const activePool = () => (typeof getPool === 'function' ? getPool() : pool) || pool;
  const oauthClient = new OAuth2Client(googleClientId || undefined);

  if (!sessionSecret) {
    console.warn('WARNING: SESSION_SECRET is not set; using ephemeral runtime secret.');
  }
  const secretKey = sessionSecret || crypto.randomBytes(32).toString('hex');

  
  function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
    return `${salt}:${derived}`;
  }

  function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(":")) return false;
    const [salt, originalHex] = storedHash.split(":");
    if (!salt || !originalHex) return false;
    const derivedBuf = crypto.scryptSync(String(password), salt, 64);
    const originalBuf = Buffer.from(originalHex, "hex");
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
  }

  function signSession(payloadObj) {
    const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', secretKey)
      .update(payloadB64)
      .digest('base64url');
    return `${payloadB64}.${sig}`;
  }

  function verifySession(token) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [payloadB64, sig] = token.split('.');
    if (!payloadB64 || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', secretKey)
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (!parsed || typeof parsed.userId !== 'number' || !parsed.email) return null;
      if (parsed.exp && Date.now() > parsed.exp) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function parseCookies(req) {
    const header = req.headers.cookie || '';
    const map = {};
    for (const part of header.split(';')) {
      const idx = part.indexOf('=');
      if (idx > -1) {
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        map[k] = decodeURIComponent(v);
      }
    }
    return map;
  }

  function setSessionCookie(res, req, user) {
    const token = signSession({
      userId: user.id,
      email: user.email,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 14,
    });
    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      process.env.NODE_ENV === 'production';

    const attrs = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${60 * 60 * 24 * 14}`,
    ];
    if (isHttps) attrs.push('Secure');
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function clearSessionCookie(res, req) {
    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      process.env.NODE_ENV === 'production';
    const attrs = [
      `${SESSION_COOKIE_NAME}=`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      'Max-Age=0',
    ];
    if (isHttps) attrs.push('Secure');
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function getClientIp(req) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.length > 0) {
      return xff.split(',')[0].trim();
    }
    return req.socket?.remoteAddress || '';
  }

  function getCountry(req) {
    return (
      req.headers['cf-ipcountry'] ||
      req.headers['x-render-country'] ||
      req.headers['x-country'] ||
      ''
    );
  }

  async function initTables() {
    await activePool().query(`
      CREATE TABLE IF NOT EXISTS app_users (
        id SERIAL PRIMARY KEY,
        google_sub TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        picture TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await activePool().query(`
      CREATE TABLE IF NOT EXISTS student_study_state (
        user_id INTEGER PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
        state JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await activePool().query(`
      CREATE TABLE IF NOT EXISTS auth_activity_events (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES app_users(id) ON DELETE SET NULL,
        email TEXT NOT NULL DEFAULT '',
        event_type TEXT NOT NULL CHECK (event_type IN ('connected', 'aborted', 'logged_out')),
        detail TEXT NOT NULL DEFAULT '',
        ip TEXT NOT NULL DEFAULT '',
        country TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  async function logAuthEvent({ userId = null, email = '', eventType, detail = '', req }) {
    await activePool().query(
      `
      INSERT INTO auth_activity_events (user_id, email, event_type, detail, ip, country)
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [
        userId,
        String(email || '').trim().toLowerCase(),
        eventType,
        String(detail || '').slice(0, 300),
        getClientIp(req),
        String(getCountry(req) || '').slice(0, 32),
      ]
    );
  }

  async function attachSessionUser(req, _res, next) {
    req.currentUser = null;
    try {
      const cookies = parseCookies(req);
      const session = verifySession(cookies[SESSION_COOKIE_NAME]);
      if (!session) return next();

      const { rows } = await activePool().query(
        `SELECT id, google_sub, email, name, picture, created_at, last_login_at
         FROM app_users
         WHERE id = $1`,
        [session.userId]
      );
      if (rows[0]) {
        req.currentUser = rows[0];
      }
    } catch (err) {
      console.error('Session lookup error:', err);
    }
    return next();
  }

  function requireStudentAuth(req, res, next) {
    if (!req.currentUser) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    return next();
  }

  function registerRoutes(app) {
    app.get('/api/config/google', (_req, res) => {
      res.json({ clientId: googleClientId || '' });
    });

    app.get('/api/me', (req, res) => {
      if (!req.currentUser) {
        return res.json({ authenticated: false, user: null });
      }
      return res.json({ authenticated: true, user: req.currentUser });
    });

    
    app.post("/api/auth/signup", async (req, res) => {
      try {
        const name = String(req.body?.name || "").trim().slice(0, 80);
        const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 120);
        const password = String(req.body?.password || "");

        if (!email || !email.includes("@")) {
          return res.status(400).json({ error: "Please enter a valid email address." });
        }
        if (password.length < 6) {
          return res.status(400).json({ error: "Password must be at least 6 characters." });
        }

        const existing = await activePool().query(
          "SELECT id, password_hash FROM app_users WHERE email = $1",
          [email]
        );
        if (existing.rows.length > 0) {
          return res.status(409).json({ error: "An account with this email already exists. Please log in." });
        }

        const displayName = name || email.split("@")[0];
        const passwordHash = hashPassword(password);

        const { rows } = await activePool().query(
          `
          INSERT INTO app_users (email, password_hash, name, created_at, last_login_at)
          VALUES ($1, $2, $3, NOW(), NOW())
          RETURNING id, email, name, picture, created_at, last_login_at
          `,
          [email, passwordHash, displayName]
        );

        const user = rows[0];
        await activePool().query(
          `
          INSERT INTO student_study_state (user_id, state, updated_at)
          VALUES ($1, '{}'::jsonb, NOW())
          ON CONFLICT (user_id) DO NOTHING
          `,
          [user.id]
        );

        await logAuthEvent({
          userId: user.id,
          email: user.email,
          eventType: "connected",
          detail: "Account sign-up completed",
          req,
        }).catch(() => {});

        setSessionCookie(res, req, user);
        return res.status(201).json({ authenticated: true, user });
      } catch (err) {
        console.error("Signup failed:", err);
        return res.status(500).json({ error: "Could not create account." });
      }
    });

    app.post("/api/auth/login", async (req, res) => {
      try {
        const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 120);
        const password = String(req.body?.password || "");

        if (!email || !password) {
          return res.status(400).json({ error: "Email and password are required." });
        }

        const { rows } = await activePool().query(
          "SELECT id, email, password_hash, name, picture, created_at, last_login_at FROM app_users WHERE email = $1",
          [email]
        );
        const user = rows[0];
        if (!user || !verifyPassword(password, user.password_hash)) {
          return res.status(401).json({ error: "Invalid email or password." });
        }

        await activePool().query(
          "UPDATE app_users SET last_login_at = NOW() WHERE id = $1",
          [user.id]
        );

        await logAuthEvent({
          userId: user.id,
          email: user.email,
          eventType: "connected",
          detail: "Account password sign-in",
          req,
        }).catch(() => {});

        const safeUser = {
          id: user.id,
          email: user.email,
          name: user.name,
          picture: user.picture,
        };
        setSessionCookie(res, req, safeUser);
        return res.json({ authenticated: true, user: safeUser });
      } catch (err) {
        console.error("Login failed:", err);
        return res.status(500).json({ error: "Could not log in." });
      }
    });

    app.post('/api/auth/google', async (req, res) => {
      try {
        const { credential } = req.body || {};
        if (!credential) {
          return res.status(400).json({ error: 'Missing Google credential token' });
        }
        if (!googleClientId) {
          return res.status(500).json({ error: 'GOOGLE_CLIENT_ID is not configured' });
        }

        const ticket = await oauthClient.verifyIdToken({
          idToken: credential,
          audience: googleClientId,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.sub || !payload.email || payload.email_verified === false) {
          return res.status(401).json({ error: 'Invalid or unverified Google account' });
        }

        const googleSub = String(payload.sub);
        const email = String(payload.email).trim().toLowerCase();
        const name = String(payload.name || email.split('@')[0] || '');
        const picture = String(payload.picture || '');

        const { rows } = await activePool().query(
          `
          INSERT INTO app_users (google_sub, email, name, picture, created_at, last_login_at)
          VALUES ($1, $2, $3, $4, NOW(), NOW())
          ON CONFLICT (google_sub) DO UPDATE SET
            email = EXCLUDED.email,
            name = CASE WHEN EXCLUDED.name <> '' THEN EXCLUDED.name ELSE app_users.name END,
            picture = CASE WHEN EXCLUDED.picture <> '' THEN EXCLUDED.picture ELSE app_users.picture END,
            last_login_at = NOW()
          RETURNING id, google_sub, email, name, picture, created_at, last_login_at
          `,
          [googleSub, email, name, picture]
        );

        const user = rows[0];

        await activePool().query(
          `
          INSERT INTO student_study_state (user_id, state, updated_at)
          VALUES ($1, '{}'::jsonb, NOW())
          ON CONFLICT (user_id) DO NOTHING
          `,
          [user.id]
        );

        await logAuthEvent({
          userId: user.id,
          email: user.email,
          eventType: 'connected',
          detail: 'Google sign-in verified',
          req,
        });

        setSessionCookie(res, req, user);
        return res.json({ authenticated: true, user });
      } catch (err) {
        console.error('Google auth verification failed:', err);
        await logAuthEvent({
          eventType: 'aborted',
          detail: `Token verification error: ${err.message || 'failed'}`,
          req,
        }).catch(() => {});
        return res.status(401).json({ error: 'Google sign-in verification failed' });
      }
    });

    app.post('/api/auth/event', async (req, res) => {
      try {
        const { eventType, detail, email } = req.body || {};
        if (eventType !== 'aborted') {
          return res.status(400).json({ error: 'Unsupported client auth event' });
        }
        await logAuthEvent({
          userId: req.currentUser ? req.currentUser.id : null,
          email: email || (req.currentUser ? req.currentUser.email : ''),
          eventType: 'aborted',
          detail: detail || 'User closed or cancelled Google sign-in',
          req,
        });
        return res.json({ ok: true });
      } catch (err) {
        console.error('Auth event log failed:', err);
        return res.status(500).json({ error: 'Failed to record auth event' });
      }
    });

    app.post('/api/auth/logout', async (req, res) => {
      try {
        if (req.currentUser) {
          await logAuthEvent({
            userId: req.currentUser.id,
            email: req.currentUser.email,
            eventType: 'logged_out',
            detail: 'User clicked Log out in menu',
            req,
          });
        }
        clearSessionCookie(res, req);
        return res.json({ authenticated: false, user: null });
      } catch (err) {
        console.error('Logout failed:', err);
        return res.status(500).json({ error: 'Failed to log out' });
      }
    });

    app.get('/api/study/state', requireStudentAuth, async (req, res) => {
      try {
        const { rows } = await activePool().query(
          `SELECT state, updated_at FROM student_study_state WHERE user_id = $1`,
          [req.currentUser.id]
        );
        const row = rows[0] || { state: {}, updated_at: null };
        return res.json({
          email: req.currentUser.email,
          state: row.state || {},
          updatedAt: row.updated_at,
        });
      } catch (err) {
        console.error('GET /api/study/state failed:', err);
        return res.status(500).json({ error: 'Failed to load study state' });
      }
    });

    app.put('/api/study/state', requireStudentAuth, async (req, res) => {
      try {
        const incomingState =
          req.body && typeof req.body.state === 'object' && req.body.state !== null
            ? req.body.state
            : req.body;

        if (!incomingState || typeof incomingState !== 'object' || Array.isArray(incomingState)) {
          return res.status(400).json({ error: 'Invalid study state payload' });
        }

        const { rows } = await activePool().query(
          `
          INSERT INTO student_study_state (user_id, state, updated_at)
          VALUES ($1, $2::jsonb, NOW())
          ON CONFLICT (user_id) DO UPDATE SET
            state = EXCLUDED.state,
            updated_at = NOW()
          RETURNING state, updated_at
          `,
          [req.currentUser.id, JSON.stringify(incomingState)]
        );

        return res.json({
          email: req.currentUser.email,
          state: rows[0].state,
          updatedAt: rows[0].updated_at,
        });
      } catch (err) {
        console.error('PUT /api/study/state failed:', err);
        return res.status(500).json({ error: 'Failed to save study state' });
      }
    });

    app.get('/api/admin/auth-events', async (req, res) => {
      const provided =
        req.headers['x-admin-token'] ||
        req.query.token ||
        (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!adminToken || provided !== adminToken) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      if (!activePool()) {
        return res.status(503).json({ error: 'Database pool not initialized (check DATABASE_URL)' });
      }
      try {
        await initTables();
        const { rows } = await activePool().query(
          `
          SELECT id, user_id, email, event_type, detail, ip, country, created_at
          FROM auth_activity_events
          ORDER BY created_at DESC
          LIMIT 200
          `
        );
        return res.json({ events: rows });
      } catch (err) {
        console.error('GET /api/admin/auth-events failed:', err);
        return res.status(500).json({ error: 'Failed to load auth events', detail: err.message });
      }
    });
  }

  return {
    initTables,
    attachSessionUser,
    requireStudentAuth,
    registerRoutes,
    logAuthEvent,
  };
}

module.exports = { createAuthStudyModule };