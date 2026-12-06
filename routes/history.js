const express = require("express");
const crypto = require("crypto");

const router = express.Router();

const guestHistoryStore = new Map();
const emailHistoryStore = new Map();
const GUEST_TTL_MS = 24 * 60 * 60 * 1000;

function normalizeEmail(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseCookies(cookieHeader = "") {
  return cookieHeader.split(";").reduce((acc, part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      acc[k] = decodeURIComponent(v);
    }
    return acc;
  }, {});
}

function getOrCreateGuestId(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  let guestId = cookies.isfd_guest_sid;
  if (!guestId || !/^[a-f0-9]{32}$/.test(guestId)) {
    guestId = crypto.randomBytes(16).toString("hex");
  }
  res.cookie("isfd_guest_sid", guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: GUEST_TTL_MS,
    path: "/",
  });
  return guestId;
}

setInterval(() => {
  const now = Date.now();
  for (const [guestId, entry] of guestHistoryStore.entries()) {
    if (!entry || entry.expiresAt <= now) {
      guestHistoryStore.delete(guestId);
    }
  }
}, 15 * 60 * 1000).unref();

router.get("/", (req, res) => {
  const email = normalizeEmail(req.query.email || req.headers["x-user-email"] || "");
  if (!email) {
    const guestId = getOrCreateGuestId(req, res);
    const existing = guestHistoryStore.get(guestId);
    const now = Date.now();
    const activeGuestItems = existing && existing.expiresAt > now ? existing.items : [];
    return res.json({
      requiresEmailForSavedHistory: true,
      ephemeralMode: true,
      expiresInHours: GUEST_TTL_MS / (60 * 60 * 1000),
      guestCount: activeGuestItems.length,
      items: [],
    });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  return res.json({
    requiresEmailForSavedHistory: false,
    ephemeralMode: false,
    email,
    items: emailHistoryStore.get(email) || [],
  });
});

router.post("/entry", (req, res) => {
  const email = normalizeEmail(req.body.email || req.headers["x-user-email"] || "");
  const { title, summary, payload } = req.body || {};
  if (!title && !summary && !payload) {
    return res.status(400).json({ error: "History entry cannot be empty." });
  }
  const item = {
    id: crypto.randomUUID(),
    title: String(title || "Activity").slice(0, 140),
    summary: String(summary || "").slice(0, 1000),
    payload: payload ?? null,
    createdAt: new Date().toISOString(),
  };

  if (email) {
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Invalid email address." });
    }
    const list = emailHistoryStore.get(email) || [];
    list.unshift(item);
    emailHistoryStore.set(email, list.slice(0, 200));
    return res.status(201).json({ saved: true, mode: "persistent", email, item });
  }

  const guestId = getOrCreateGuestId(req, res);
  const now = Date.now();
  const current = guestHistoryStore.get(guestId);
  const items = current && current.expiresAt > now ? current.items : [];
  items.unshift(item);
  guestHistoryStore.set(guestId, {
    expiresAt: now + GUEST_TTL_MS,
    items: items.slice(0, 50),
  });

  return res.status(201).json({
    saved: true,
    mode: "ephemeral",
    expiresAt: new Date(now + GUEST_TTL_MS).toISOString(),
    item,
  });
});

router.post("/link-email", (req, res) => {
  const email = normalizeEmail(req.body.email || "");
  const importGuestData = Boolean(req.body.importGuestData);
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  const cookies = parseCookies(req.headers.cookie);
  const guestId = cookies.isfd_guest_sid;
  const savedList = emailHistoryStore.get(email) || [];

  if (importGuestData && guestId && guestHistoryStore.has(guestId)) {
    const guestEntry = guestHistoryStore.get(guestId);
    if (guestEntry && guestEntry.expiresAt > Date.now() && Array.isArray(guestEntry.items)) {
      const merged = [...guestEntry.items, ...savedList];
      emailHistoryStore.set(email, merged.slice(0, 200));
    }
    guestHistoryStore.delete(guestId);
  } else if (!emailHistoryStore.has(email)) {
    emailHistoryStore.set(email, savedList);
  }

  return res.json({
    ok: true,
    email,
    items: emailHistoryStore.get(email) || [],
  });
});

router.post("/guest/clear", (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const guestId = cookies.isfd_guest_sid;
  if (guestId) {
    guestHistoryStore.delete(guestId);
  }
  return res.json({ ok: true, cleared: true });
});

module.exports = router;
