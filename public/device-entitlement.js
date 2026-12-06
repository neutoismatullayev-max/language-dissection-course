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

  // isf-2fa-totp-v1: Built-in TOTP / second verification + owner passcode rotation + one-time codes
  const TWO_FA_KEY = "ldc_owner_2fa_v1";
  const ONE_TIME_CODES_KEY = "ldc_one_time_codes_v1";
  const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  function randomBase32Secret(length = 20) {
    const bytes = new Uint8Array(length);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    let out = "";
    for (let i = 0; i < length; i++) {
      out += B32_ALPHABET[bytes[i] % 32];
    }
    return out;
  }

  function decodeBase32(secret) {
    const clean = String(secret || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
    if (!clean) return null;
    let bits = 0;
    let value = 0;
    const out = [];
    for (let i = 0; i < clean.length; i++) {
      const idx = B32_ALPHABET.indexOf(clean[i]);
      if (idx === -1) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  }

  async function totpAtCounter(keyBytes, counter) {
    const msg = new Uint8Array(8);
    let c = counter;
    for (let i = 7; i >= 0; i--) {
      msg[i] = c & 0xff;
      c = Math.floor(c / 256);
    }
    const cryptoKey = await window.crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );
    const sig = new Uint8Array(await window.crypto.subtle.sign("HMAC", cryptoKey, msg));
    const offset = sig[sig.length - 1] & 0x0f;
    const code =
      ((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff);
    return String(code % 1000000).padStart(6, "0");
  }

  function readTwoFaConfig() {
    try {
      const raw = window.localStorage.getItem(TWO_FA_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeTwoFaConfig(cfg) {
    try {
      window.localStorage.setItem(TWO_FA_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  function readOneTimeCodes() {
    try {
      const raw = window.localStorage.getItem(ONE_TIME_CODES_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeOneTimeCodes(map) {
    try {
      window.localStorage.setItem(ONE_TIME_CODES_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  async function verifySecondFactor(tokenInput) {
    const token = String(tokenInput || "").trim();
    const cfg = readTwoFaConfig();
    if (cfg.backupPin && token && token === String(cfg.backupPin).trim()) {
      return true;
    }
    if (!cfg.secret) {
      throw new Error("Configure your 2FA secret or backup code first.");
    }
    if (!/^d{6}$/.test(token)) {
      throw new Error("Enter a 6-digit 2FA code.");
    }
    const keyBytes = decodeBase32(cfg.secret);
    if (!keyBytes || !keyBytes.length || !window.crypto || !window.crypto.subtle) {
      throw new Error("Invalid 2FA secret on this device.");
    }
    const step = Math.floor(Date.now() / 1000 / 30);
    for (const delta of [-1, 0, 1]) {
      const expected = await totpAtCounter(keyBytes, step + delta);
      if (expected === token) return true;
    }
    throw new Error("2FA code did not match.");
  }

  // Extend DeviceAccess API cleanly without replacing existing methods
  if (window.DeviceAccess) {
    const origRedeem = window.DeviceAccess.redeemBypassCode.bind(window.DeviceAccess);

    window.DeviceAccess.getTwoFaStatus = function getTwoFaStatus() {
      const cfg = readTwoFaConfig();
      const codes = readOneTimeCodes();
      const activeOneTime = Object.entries(codes).filter(([, info]) => info && !info.used).map(([k]) => k);
      return {
        configured: Boolean(cfg.secret || cfg.backupPin),
        secret: cfg.secret || "",
        activePasscode: cfg.activePasscode || "",
        otpauthUri: cfg.secret
          ? `otpauth://totp/CredenceStudio:Owner?secret=${encodeURIComponent(cfg.secret)}&issuer=CredenceStudio`
          : "",
        activeOneTimeCodes: activeOneTime,
      };
    };

    window.DeviceAccess.setupTwoFa = function setupTwoFa({ secret, backupPin } = {}) {
      const cleanSecret = normCode(secret) || randomBase32Secret(20);
      const cleanPin = String(backupPin || "").trim();
      const cfg = readTwoFaConfig();
      cfg.secret = cleanSecret;
      if (cleanPin) cfg.backupPin = cleanPin;
      cfg.enabledAt = new Date().toISOString();
      writeTwoFaConfig(cfg);
      return window.DeviceAccess.getTwoFaStatus();
    };

    window.DeviceAccess.rotatePasscodeWith2FA = async function rotatePasscodeWith2FA({ twoFaCode, newPasscode, oneTimeCode } = {}) {
      await verifySecondFactor(twoFaCode);
      const cfg = readTwoFaConfig();
      const nextPass = normCode(newPasscode);
      if (nextPass) {
        if (nextPass.length < 6) throw new Error("New passcode must be at least 6 characters.");
        cfg.activePasscode = nextPass;
        cfg.rotatedAt = new Date().toISOString();
        writeTwoFaConfig(cfg);
      }
      const otc = normCode(oneTimeCode);
      if (otc) {
        if (otc.length < 6) throw new Error("One-time code must be at least 6 characters.");
        const map = readOneTimeCodes();
        map[otc] = { createdAt: new Date().toISOString(), used: false };
        writeOneTimeCodes(map);
      }
      return window.DeviceAccess.getTwoFaStatus();
    };

    window.DeviceAccess.redeemBypassCode = function redeemBypassCode(email, code) {
      const cleanEmail = normEmail(email);
      const cleanCode = normCode(code);
      if (!cleanEmail) throw new Error("Sign in with an email first.");
      if (!cleanCode) throw new Error("Enter a passcode.");

      const cfg = readTwoFaConfig();
      const otcMap = readOneTimeCodes();

      if (otcMap[cleanCode]) {
        if (otcMap[cleanCode].used) {
          throw new Error("This one-time code has already been used.");
        }
        otcMap[cleanCode].used = true;
        otcMap[cleanCode].usedAt = new Date().toISOString();
        otcMap[cleanCode].usedBy = cleanEmail;
        writeOneTimeCodes(otcMap);
        const record = {
          unlocked: true,
          plan: "one-time-passcode",
          code: cleanCode,
          unlockedAt: new Date().toISOString(),
        };
        window.localStorage.setItem(entitlementKey(cleanEmail), JSON.stringify(record));
        return record;
      }

      if (cfg.activePasscode && cleanCode === normCode(cfg.activePasscode)) {
        const record = {
          unlocked: true,
          plan: "rotating-passcode",
          code: cleanCode,
          unlockedAt: new Date().toISOString(),
        };
        window.localStorage.setItem(entitlementKey(cleanEmail), JSON.stringify(record));
        return record;
      }

      return origRedeem(email, code);
    };
  }

})();
