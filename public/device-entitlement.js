(() => {
  const OWNER_EMAILS = new Set([
    // Add owner email(s) in lowercase here for permanent full access
  ]);

  const BYPASS_CODES = new Set([
    "FIRDAVSVOKHIDVICH2005",
  ]);

  const DAILY_PHOTO_LIMIT = 3;

  const normEmail = (email) => String(email || "").trim().toLowerCase();
  const normCode = (code) => String(code || "").trim().toUpperCase();
  const todayKey = () => new Date().toISOString().slice(0, 10);

  function entitlementKey(email) {
    return `ldc_entitlement_v1:${normEmail(email)}`;
  }

  function photoCountKey(email, day = todayKey()) {
    return `ldc_photo_usage_v1:${normEmail(email)}:${day}`;
  }

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  window.DeviceAccess = {
    isOwner(email) {
      return OWNER_EMAILS.has(normEmail(email));
    },

    getEntitlement(email) {
      const clean = normEmail(email);
      if (!clean) {
        return { fullAccess: false, plan: "guest", dailyPhotoLimit: DAILY_PHOTO_LIMIT };
      }
      if (this.isOwner(clean)) {
        return { fullAccess: true, plan: "owner", dailyPhotoLimit: Infinity };
      }
      const saved = readJson(entitlementKey(clean), null);
      if (saved && saved.unlocked === true) {
        return {
          fullAccess: true,
          plan: saved.plan || "bypass",
          code: saved.code || "",
          unlockedAt: saved.unlockedAt || "",
          dailyPhotoLimit: Infinity,
        };
      }
      return { fullAccess: false, plan: "free", dailyPhotoLimit: DAILY_PHOTO_LIMIT };
    },

    redeemBypassCode(email, code) {
      const cleanEmail = normEmail(email);
      const cleanCode = normCode(code);
      if (!cleanEmail) throw new Error("Sign in with an email first.");
      if (!cleanCode || !BYPASS_CODES.has(cleanCode)) {
        throw new Error("Invalid bypass or subscription code.");
      }
      const record = {
        unlocked: true,
        plan: "bypass",
        code: cleanCode,
        unlockedAt: new Date().toISOString(),
      };
      writeJson(entitlementKey(cleanEmail), record);
      return this.getEntitlement(cleanEmail);
    },

    getPhotoUsage(email, day = todayKey()) {
      const clean = normEmail(email);
      if (!clean) return 0;
      const n = Number(window.localStorage.getItem(photoCountKey(clean, day)) || 0);
      return Number.isFinite(n) && n > 0 ? n : 0;
    },

    canSendPhoto(email) {
      const clean = normEmail(email);
      if (!clean) return { allowed: false, reason: "Sign in required." };
      const ent = this.getEntitlement(clean);
      if (ent.fullAccess) {
        return { allowed: true, used: 0, limit: Infinity, remaining: Infinity, reason: "" };
      }
      const used = this.getPhotoUsage(clean);
      const remaining = Math.max(0, ent.dailyPhotoLimit - used);
      return {
        allowed: remaining > 0,
        used,
        limit: ent.dailyPhotoLimit,
        remaining,
        reason:
          remaining > 0
            ? ""
            : `Daily limit of ${ent.dailyPhotoLimit} photos reached. Enter your code for permanent full access.`,
      };
    },

    recordPhotoSent(email) {
      const clean = normEmail(email);
      if (!clean) return 0;
      const ent = this.getEntitlement(clean);
      if (ent.fullAccess) return 0;
      const next = this.getPhotoUsage(clean) + 1;
      try {
        window.localStorage.setItem(photoCountKey(clean), String(next));
      } catch (_) {}
      return next;
    },
  };
})();
