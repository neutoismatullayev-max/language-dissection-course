(function initLiquidGlassIosLock() {
  const CFG_KEY = "isf_ios_lock_cfg_v2";
  const UNLOCKED_KEY = "isf_ios_lock_unlocked_v2";
  const LAST_ACTIVE_KEY = "isf_ios_lock_last_active_v2";

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (raw && typeof raw === "object") {
        return {
          enabled: Boolean(raw.enabled),
          type: raw.type || "pin4",
          hash: raw.hash || "",
          bioCredId: raw.bioCredId || "",
          autoLockMs: typeof raw.autoLockMs === "number" ? raw.autoLockMs : 0
        };
      }
    } catch (_) {}
    return { enabled: false, type: "pin4", hash: "", bioCredId: "", autoLockMs: 0 };
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  async function hashSecret(secret) {
    const clean = String(secret || "");
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode("isf-ios-glass-salt:" + clean);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    let h = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fb_" + (h >>> 0).toString(16);
  }

  function b64UrlEncode(buf) {
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64UrlDecode(str) {
    const pad = "=".repeat((4 - (str.length % 4)) % 4);
    const b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }

  function supportsPlatformBiometrics() {
    return Boolean(
      window.PublicKeyCredential &&
      window.isSecureContext &&
      navigator.credentials &&
      typeof navigator.credentials.create === "function"
    );
  }

  async function enrollBiometric() {
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);
    const userId = new Uint8Array(16);
    window.crypto.getRandomValues(userId);

    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: document.title || "ISF App", id: window.location.hostname },
        user: { id: userId, name: "device-owner", displayName: "Device Owner" },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "preferred"
        },
        timeout: 45000
      }
    });
    return cred ? b64UrlEncode(cred.rawId) : "";
  }

  async function verifyBiometric(credIdB64) {
    if (!credIdB64 || !supportsPlatformBiometrics()) return false;
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          { type: "public-key", id: b64UrlDecode(credIdB64), transports: ["internal"] }
        ],
        userVerification: "required",
        timeout: 45000
      }
    });
    return Boolean(assertion);
  }

  // Custom iOS-style SVG lock with animated shackle
  const IOS_LOCK_SVG = `
    <svg class="isf-ios-lock-svg" viewBox="0 0 28 32" width="22" height="25" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="isfShackleGrad" x1="5" y1="2" x2="23" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
          <stop offset="100%" stop-color="#93c5fd" stop-opacity="0.72"/>
        </linearGradient>
        <linearGradient id="isfBodyGrad" x1="4" y1="13" x2="24" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#60a5fa"/>
          <stop offset="55%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#1d4ed8"/>
        </linearGradient>
      </defs>
      <path
        class="isf-lock-shackle"
        d="M8.5 13V9.5C8.5 6.46243 10.9624 4 14 4C17.0376 4 19.5 6.46243 19.5 9.5V13"
        stroke="url(#isfShackleGrad)"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <rect
        x="4.5"
        y="12.5"
        width="19"
        height="16.5"
        rx="5"
        fill="url(#isfBodyGrad)"
        stroke="rgba(255,255,255,0.48)"
        stroke-width="1.1"
      />
      <circle cx="14" cy="19.5" r="1.8" fill="#ffffff"/>
      <path d="M14 21V24.2" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/>
    </svg>
  `;

  function injectStyles() {
    if (document.getElementById("isf-ios-lock-styles")) return;
    const style = document.createElement("style");
    style.id = "isf-ios-lock-styles";
    style.textContent = `
      /* App-matched Liquid Glass Pill */
      .isf-ios-pill {
        position: fixed;
        left: 16px;
        bottom: 16px;
        z-index: 99990;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 9px 15px;
        border-radius: 999px;
        border: 1px solid rgba(130, 170, 255, 0.34);
        background: linear-gradient(135deg, rgba(18, 25, 48, 0.78), rgba(37, 99, 235, 0.24));
        backdrop-filter: blur(22px) saturate(185%);
        -webkit-backdrop-filter: blur(22px) saturate(185%);
        color: #eef4ff;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        box-shadow:
          0 10px 26px rgba(5, 8, 17, 0.45),
          inset 0 1px 0 rgba(255, 255, 255, 0.32);
        transition: transform 0.28s cubic-bezier(0.22, 1.25, 0.36, 1),
                    background 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                    border-color 0.22s ease,
                    box-shadow 0.24s ease;
        will-change: transform;
      }
      .isf-ios-pill:hover {
        transform: translate3d(0, -1.5px, 0);
        border-color: rgba(147, 197, 253, 0.55);
        background: linear-gradient(135deg, rgba(24, 35, 68, 0.88), rgba(59, 130, 246, 0.34));
      }
      .isf-ios-pill:active {
        transform: translate3d(0, 1px, 0) scale(0.95);
      }

      /* Edge-to-edge full-bleed Lock Screen matching app's dark navy palette */
      .isf-ios-screen {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100vw;
        height: 100dvh;
        max-height: 100dvh;
        z-index: 100000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        padding: max(18px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom));
        background:
          radial-gradient(circle at 22% 14%, rgba(59, 130, 246, 0.24), transparent 46%),
          radial-gradient(circle at 80% 78%, rgba(99, 102, 241, 0.2), transparent 50%),
          linear-gradient(180deg, #090d1a 0%, #0d1326 52%, #080c17 100%);
        backdrop-filter: blur(36px) saturate(185%);
        -webkit-backdrop-filter: blur(36px) saturate(185%);
        color: #eef4ff;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif;
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: opacity, transform;
        user-select: none;
        -webkit-user-select: none;
        overflow-y: auto;
      }
      .isf-ios-screen.is-hidden {
        opacity: 0;
        pointer-events: none;
        transform: translate3d(0, -20px, 0) scale(1.02);
      }

      /* Lock Header with smooth iOS SVG Lock */
      .isf-ios-header {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      .isf-ios-lock-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: linear-gradient(145deg, rgba(255, 255, 255, 0.16), rgba(59, 130, 246, 0.14));
        border: 1px solid rgba(147, 197, 253, 0.36);
        box-shadow:
          0 8px 20px rgba(0, 0, 0, 0.35),
          inset 0 1px 0 rgba(255, 255, 255, 0.42);
        margin-bottom: 4px;
        transition: transform 0.32s cubic-bezier(0.22, 1.35, 0.36, 1),
                    box-shadow 0.3s ease;
      }
      .isf-lock-shackle {
        transform-origin: 19.5px 13px;
        transition: transform 0.34s cubic-bezier(0.22, 1.4, 0.36, 1);
      }
      .isf-ios-lock-badge.is-unlocked .isf-lock-shackle {
        transform: translate3d(2px, -3.5px, 0) rotate(24deg);
      }
      .isf-ios-lock-badge.is-unlocked {
        transform: scale(1.06);
        box-shadow: 0 0 22px rgba(96, 165, 250, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.6);
      }
      .isf-ios-date {
        font-size: 0.9rem;
        font-weight: 500;
        color: rgba(219, 234, 254, 0.78);
        letter-spacing: 0.01em;
      }
      .isf-ios-clock {
        font-size: clamp(2.5rem, 6.2vw, 3.4rem);
        font-weight: 200;
        line-height: 1.04;
        letter-spacing: -0.03em;
        color: #f8fafc;
        font-variant-numeric: tabular-nums;
      }

      /* Passcode Prompt & Liquid Dots */
      .isf-ios-center {
        width: 100%;
        max-width: 330px;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .isf-ios-prompt {
        font-size: 1.06rem;
        font-weight: 600;
        letter-spacing: -0.01em;
        color: #f8fafc;
        margin: 0 0 3px;
        text-align: center;
      }
      .isf-ios-sub {
        font-size: 0.8rem;
        color: rgba(159, 176, 214, 0.9);
        min-height: 18px;
        margin: 0 0 14px;
        text-align: center;
      }

      .isf-ios-dots {
        display: flex;
        justify-content: center;
        gap: 16px;
        margin-bottom: 20px;
        min-height: 16px;
      }
      .isf-ios-dot {
        width: 13px;
        height: 13px;
        border-radius: 50%;
        border: 1.5px solid rgba(147, 197, 253, 0.72);
        background: rgba(59, 130, 246, 0.08);
        transform: scale(1);
        transition: transform 0.22s cubic-bezier(0.22, 1.45, 0.36, 1),
                    background-color 0.18s ease,
                    border-color 0.18s ease,
                    box-shadow 0.2s ease;
      }
      .isf-ios-dot.filled {
        background: linear-gradient(135deg, #ffffff, #bfdbfe);
        border-color: #ffffff;
        transform: scale(1.22);
        box-shadow: 0 0 14px rgba(96, 165, 250, 0.85);
      }
      .isf-ios-dot.error {
        background: #ff453a;
        border-color: #ff453a;
        box-shadow: 0 0 14px rgba(255, 69, 58, 0.75);
      }

      @keyframes isfIosShake {
        0%, 100% { transform: translate3d(0, 0, 0); }
        18% { transform: translate3d(-12px, 0, 0); }
        36% { transform: translate3d(12px, 0, 0); }
        54% { transform: translate3d(-8px, 0, 0); }
        72% { transform: translate3d(8px, 0, 0); }
        90% { transform: translate3d(-3px, 0, 0); }
      }
      .isf-ios-shake {
        animation: isfIosShake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97);
      }

      /* Alphanumeric Liquid Input */
      .isf-ios-alpha-wrap {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 14px;
      }
      .isf-ios-alpha-input {
        width: 100%;
        padding: 13px 16px;
        border-radius: 16px;
        border: 1px solid rgba(130, 170, 255, 0.34);
        background: rgba(18, 25, 48, 0.82);
        color: #eef4ff;
        font-size: 1rem;
        text-align: center;
        outline: none;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
      }
      .isf-ios-alpha-submit {
        padding: 11px 18px;
        border-radius: 999px;
        border: 1px solid rgba(147, 197, 253, 0.42);
        background: linear-gradient(135deg, rgba(59, 130, 246, 0.55), rgba(37, 99, 235, 0.35));
        color: #ffffff;
        font-weight: 600;
        font-size: 0.92rem;
        cursor: pointer;
        transition: transform 0.24s cubic-bezier(0.22, 1.3, 0.36, 1), background 0.2s ease;
      }
      .isf-ios-alpha-submit:active {
        transform: scale(0.95);
      }

      /* Liquified Glass Keypad with touch-following meniscus glow */
      .isf-ios-keypad {
        display: grid;
        grid-template-columns: repeat(3, 76px);
        gap: 14px 20px;
        justify-content: center;
      }
      .isf-ios-key {
        --lx: 50%;
        --ly: 50%;
        position: relative;
        overflow: hidden;
        width: 76px;
        height: 76px;
        border-radius: 50%;
        border: 1px solid rgba(147, 197, 253, 0.28);
        background:
          radial-gradient(circle at var(--lx) var(--ly), rgba(147, 197, 253, 0.34), transparent 62%),
          linear-gradient(160deg, rgba(255, 255, 255, 0.15), rgba(18, 25, 48, 0.56) 72%);
        backdrop-filter: blur(24px) saturate(190%);
        -webkit-backdrop-filter: blur(24px) saturate(190%);
        box-shadow:
          inset 0 1.5px 1px rgba(255, 255, 255, 0.42),
          inset 0 -2px 6px rgba(8, 12, 26, 0.45),
          0 8px 22px rgba(4, 7, 16, 0.38);
        color: #f8fafc;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        /* Elastic liquid spring return */
        transition: transform 0.34s cubic-bezier(0.22, 1.45, 0.36, 1),
                    border-color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                    box-shadow 0.3s cubic-bezier(0.22, 1, 0.36, 1),
                    background 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform, background;
        touch-action: manipulation;
        padding: 0;
      }
      .isf-ios-key-num {
        position: relative;
        z-index: 1;
        font-size: 1.92rem;
        font-weight: 300;
        line-height: 1;
        letter-spacing: -0.02em;
      }
      .isf-ios-key-sub {
        position: relative;
        z-index: 1;
        font-size: 0.55rem;
        font-weight: 700;
        letter-spacing: 0.16em;
        color: rgba(191, 219, 254, 0.82);
        margin-top: 3px;
        min-height: 8px;
      }
      /* Instant liquid squash & bright meniscus on touch/press */
      .isf-ios-key.is-lit,
      .isf-ios-key:active {
        transition-duration: 0.05s;
        transform: scale(0.9) translate3d(0, 1px, 0);
        border-color: rgba(255, 255, 255, 0.78);
        background:
          radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.68), rgba(96, 165, 250, 0.42) 58%, rgba(37, 99, 235, 0.28) 100%);
        box-shadow:
          inset 0 1px 2px rgba(255, 255, 255, 0.9),
          0 0 26px rgba(96, 165, 250, 0.45);
      }
      .isf-ios-key.is-action {
        border-color: transparent;
        background: transparent;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        box-shadow: none;
        font-size: 0.88rem;
        font-weight: 500;
        color: rgba(219, 234, 254, 0.9);
      }
      .isf-ios-key.is-action:hover {
        background: rgba(59, 130, 246, 0.14);
      }

      /* Bottom Actions */
      .isf-ios-bottom {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 10px;
      }
      .isf-ios-link-btn {
        padding: 8px 15px;
        border-radius: 999px;
        border: 1px solid rgba(130, 170, 255, 0.3);
        background: rgba(18, 25, 48, 0.72);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        color: #eef4ff;
        font-size: 0.82rem;
        font-weight: 500;
        cursor: pointer;
        transition: transform 0.25s cubic-bezier(0.22, 1.3, 0.36, 1), background 0.2s ease;
      }
      .isf-ios-link-btn:hover {
        background: rgba(37, 99, 235, 0.32);
      }
      .isf-ios-link-btn:active {
        transform: scale(0.95);
      }

      /* Liquid Glass Action Sheet */
      .isf-ios-sheet-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100010;
        background: rgba(4, 7, 16, 0.56);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 16px;
        opacity: 1;
        transition: opacity 0.24s ease;
      }
      .isf-ios-sheet-backdrop.is-hidden {
        opacity: 0;
        pointer-events: none;
      }
      .isf-ios-sheet {
        width: 100%;
        max-width: 390px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transform: translate3d(0, 0, 0);
        transition: transform 0.32s cubic-bezier(0.22, 1.2, 0.36, 1);
      }
      .isf-ios-sheet-backdrop.is-hidden .isf-ios-sheet {
        transform: translate3d(0, 28px, 0);
      }
      .isf-ios-sheet-group {
        border-radius: 20px;
        overflow: hidden;
        background: rgba(18, 25, 48, 0.92);
        backdrop-filter: blur(28px) saturate(185%);
        -webkit-backdrop-filter: blur(28px) saturate(185%);
        border: 1px solid rgba(130, 170, 255, 0.28);
      }
      .isf-ios-sheet-title {
        padding: 12px 16px;
        font-size: 0.78rem;
        font-weight: 600;
        color: rgba(159, 176, 214, 0.85);
        text-align: center;
        border-bottom: 1px solid rgba(130, 170, 255, 0.14);
      }
      .isf-ios-sheet-item {
        width: 100%;
        padding: 14px 16px;
        border: 0;
        border-bottom: 1px solid rgba(130, 170, 255, 0.14);
        background: transparent;
        color: #93c5fd;
        font-size: 1rem;
        font-weight: 500;
        text-align: center;
        cursor: pointer;
        transition: background 0.16s ease;
      }
      .isf-ios-sheet-item:last-child {
        border-bottom: 0;
      }
      .isf-ios-sheet-item:hover {
        background: rgba(59, 130, 246, 0.16);
      }
      .isf-ios-sheet-item.danger {
        color: #f87171;
      }
      .isf-ios-sheet-item.cancel {
        font-weight: 700;
        color: #f8fafc;
      }

      @media print {
        .isf-ios-pill, .isf-ios-screen, .isf-ios-sheet-backdrop { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function boot() {
    injectStyles();

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "isf-ios-pill";
    pill.setAttribute("aria-label", "Passcode & Face ID Settings");
    document.body.appendChild(pill);

    const screen = document.createElement("div");
    screen.className = "isf-ios-screen is-hidden";
    screen.innerHTML = `
      <div class="isf-ios-header">
        <div class="isf-ios-lock-badge" id="isfIosLockBadge">${IOS_LOCK_SVG}</div>
        <div class="isf-ios-date" id="isfIosDate"></div>
        <div class="isf-ios-clock" id="isfIosClock"></div>
      </div>

      <div class="isf-ios-center" id="isfIosCenter">
        <div class="isf-ios-prompt" id="isfIosPrompt">Enter Passcode</div>
        <div class="isf-ios-sub" id="isfIosSub"></div>
        <div class="isf-ios-dots" id="isfIosDots"></div>
        <div class="isf-ios-alpha-wrap" id="isfIosAlphaWrap" style="display:none;">
          <input type="password" class="isf-ios-alpha-input" id="isfIosAlphaInput" placeholder="Enter password..." autocomplete="off" />
          <button type="button" class="isf-ios-alpha-submit" id="isfIosAlphaSubmit">Continue</button>
        </div>
        <div class="isf-ios-keypad" id="isfIosKeypad"></div>
      </div>

      <div class="isf-ios-bottom" id="isfIosBottom"></div>
    `;
    document.body.appendChild(screen);

    const sheetBackdrop = document.createElement("div");
    sheetBackdrop.className = "isf-ios-sheet-backdrop is-hidden";
    sheetBackdrop.innerHTML = `<div class="isf-ios-sheet" id="isfIosSheet"></div>`;
    document.body.appendChild(sheetBackdrop);

    const lockBadgeEl = screen.querySelector("#isfIosLockBadge");
    const dateEl = screen.querySelector("#isfIosDate");
    const clockEl = screen.querySelector("#isfIosClock");
    const centerEl = screen.querySelector("#isfIosCenter");
    const promptEl = screen.querySelector("#isfIosPrompt");
    const subEl = screen.querySelector("#isfIosSub");
    const dotsEl = screen.querySelector("#isfIosDots");
    const alphaWrapEl = screen.querySelector("#isfIosAlphaWrap");
    const alphaInputEl = screen.querySelector("#isfIosAlphaInput");
    const alphaSubmitEl = screen.querySelector("#isfIosAlphaSubmit");
    const keypadEl = screen.querySelector("#isfIosKeypad");
    const bottomEl = screen.querySelector("#isfIosBottom");
    const sheetEl = sheetBackdrop.querySelector("#isfIosSheet");

    let mode = "unlock";
    let setupType = "pin4";
    let buffer = "";
    let firstSecret = "";
    let busy = false;

    function updateClock() {
      const now = new Date();
      try {
        dateEl.textContent = now.toLocaleDateString(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric"
        });
        clockEl.textContent = now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        });
      } catch (_) {
        clockEl.textContent = now.toTimeString().slice(0, 5);
      }
    }
    updateClock();
    setInterval(updateClock, 15000);

    function refreshPill() {
      const cfg = loadCfg();
      pill.textContent = cfg.enabled ? "🔒 Lock Settings" : "🔓 Set Passcode";
    }

    function activeType() {
      if (mode === "set-new" || mode === "confirm-new") return setupType;
      return loadCfg().type || "pin4";
    }

    function targetLength() {
      const t = activeType();
      if (t === "pin6") return 6;
      if (t === "pin4") return 4;
      return 0;
    }

    function renderDots(isError = false) {
      const len = targetLength();
      if (!len) {
        dotsEl.style.display = "none";
        return;
      }
      dotsEl.style.display = "flex";
      dotsEl.innerHTML = "";
      for (let i = 0; i < len; i++) {
        const d = document.createElement("span");
        d.className = "isf-ios-dot" + (i < buffer.length ? " filled" : "") + (isError ? " error" : "");
        dotsEl.appendChild(d);
      }
    }

    function syncInputModeUI() {
      const t = activeType();
      const isAlpha = t === "alpha";
      keypadEl.style.display = isAlpha ? "none" : "grid";
      alphaWrapEl.style.display = isAlpha ? "flex" : "none";
      dotsEl.style.display = isAlpha ? "none" : "flex";
      if (isAlpha) {
        alphaInputEl.value = "";
        setTimeout(() => alphaInputEl.focus(), 60);
      } else {
        renderDots();
      }
    }

    function closeSheet() {
      sheetBackdrop.classList.add("is-hidden");
    }

    sheetBackdrop.addEventListener("click", (e) => {
      if (e.target === sheetBackdrop) closeSheet();
    });

    function openActionSheet(title, items) {
      sheetEl.innerHTML = "";
      const group = document.createElement("div");
      group.className = "isf-ios-sheet-group";

      const titleDiv = document.createElement("div");
      titleDiv.className = "isf-ios-sheet-title";
      titleDiv.textContent = title;
      group.appendChild(titleDiv);

      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "isf-ios-sheet-item" + (item.danger ? " danger" : "");
        btn.textContent = item.label;
        btn.onclick = () => {
          closeSheet();
          item.onSelect();
        };
        group.appendChild(btn);
      });

      const cancelGroup = document.createElement("div");
      cancelGroup.className = "isf-ios-sheet-group";
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "isf-ios-sheet-item cancel";
      cancelBtn.textContent = "Cancel";
      cancelBtn.onclick = closeSheet;
      cancelGroup.appendChild(cancelBtn);

      sheetEl.appendChild(group);
      sheetEl.appendChild(cancelGroup);
      sheetBackdrop.classList.remove("is-hidden");
    }

    function openPasscodeOptionsSheet() {
      openActionSheet("Passcode Options", [
        {
          label: "4-Digit Numeric Code",
          onSelect: () => {
            setupType = "pin4";
            buffer = "";
            firstSecret = "";
            mode = "set-new";
            promptEl.textContent = "Enter New Passcode";
            subEl.textContent = "4-Digit Numeric Code";
            syncInputModeUI();
          }
        },
        {
          label: "6-Digit Numeric Code",
          onSelect: () => {
            setupType = "pin6";
            buffer = "";
            firstSecret = "";
            mode = "set-new";
            promptEl.textContent = "Enter New Passcode";
            subEl.textContent = "6-Digit Numeric Code";
            syncInputModeUI();
          }
        },
        {
          label: "Custom Alphanumeric Password",
          onSelect: () => {
            setupType = "alpha";
            buffer = "";
            firstSecret = "";
            mode = "set-new";
            promptEl.textContent = "Enter New Password";
            subEl.textContent = "Letters, numbers, or symbols";
            syncInputModeUI();
          }
        }
      ]);
    }

    function openLockSettingsSheet() {
      const cfg = loadCfg();
      const bioSupported = supportsPlatformBiometrics();
      const items = [
        {
          label: "Lock Screen Now",
          onSelect: () => {
            try {
              sessionStorage.removeItem(UNLOCKED_KEY);
            } catch (_) {}
            openScreen("unlock");
          }
        },
        {
          label: "Change Passcode",
          onSelect: () => openScreen("verify-change")
        }
      ];

      if (bioSupported) {
        items.push({
          label: cfg.bioCredId ? "Disable Face ID / Touch ID" : "Enable Face ID / Touch ID",
          onSelect: async () => {
            const latest = loadCfg();
            if (latest.bioCredId) {
              latest.bioCredId = "";
              saveCfg(latest);
              refreshPill();
            } else {
              try {
                const credId = await enrollBiometric();
                if (credId) {
                  latest.bioCredId = credId;
                  saveCfg(latest);
                  refreshPill();
                }
              } catch (_) {}
            }
          }
        });
      }

      const autoLabel =
        cfg.autoLockMs === 0
          ? "Auto-Lock: Immediately"
          : cfg.autoLockMs === 60000
          ? "Auto-Lock: After 1 Min"
          : "Auto-Lock: After 5 Min";

      items.push({
        label: autoLabel,
        onSelect: () => {
          openActionSheet("Auto-Lock Timing", [
            {
              label: "Immediately (On Reload)",
              onSelect: () => {
                const c = loadCfg();
                c.autoLockMs = 0;
                saveCfg(c);
              }
            },
            {
              label: "After 1 Minute Away",
              onSelect: () => {
                const c = loadCfg();
                c.autoLockMs = 60000;
                saveCfg(c);
              }
            },
            {
              label: "After 5 Minutes Away",
              onSelect: () => {
                const c = loadCfg();
                c.autoLockMs = 300000;
                saveCfg(c);
              }
            }
          ]);
        }
      });

      items.push({
        label: "Turn Passcode Off",
        danger: true,
        onSelect: () => openScreen("verify-disable")
      });

      openActionSheet("Passcode & Face ID Settings", items);
    }

    function renderBottomActions() {
      bottomEl.innerHTML = "";
      const cfg = loadCfg();

      if (mode === "set-new" || mode === "confirm-new") {
        const optBtn = document.createElement("button");
        optBtn.type = "button";
        optBtn.className = "isf-ios-link-btn";
        optBtn.textContent = "Passcode Options";
        optBtn.onclick = openPasscodeOptionsSheet;
        bottomEl.appendChild(optBtn);

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "isf-ios-link-btn";
        cancelBtn.textContent = "Cancel";
        cancelBtn.onclick = closeScreen;
        bottomEl.appendChild(cancelBtn);
        return;
      }

      if (mode === "verify-change" || mode === "verify-disable") {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "isf-ios-link-btn";
        cancelBtn.textContent = "Cancel";
        cancelBtn.onclick = closeScreen;
        bottomEl.appendChild(cancelBtn);
        return;
      }

      if (cfg.bioCredId && supportsPlatformBiometrics()) {
        const faceBtn = document.createElement("button");
        faceBtn.type = "button";
        faceBtn.className = "isf-ios-link-btn";
        faceBtn.textContent = "Face ID / Touch ID";
        faceBtn.onclick = triggerBiometricUnlock;
        bottomEl.appendChild(faceBtn);
      }

      const settingsBtn = document.createElement("button");
      settingsBtn.type = "button";
      settingsBtn.className = "isf-ios-link-btn";
      settingsBtn.textContent = "Settings";
      settingsBtn.onclick = openLockSettingsSheet;
      bottomEl.appendChild(settingsBtn);
    }

    function openScreen(nextMode) {
      mode = nextMode;
      buffer = "";
      firstSecret = "";
      busy = false;
      lockBadgeEl.classList.remove("is-unlocked");

      const cfg = loadCfg();
      if (nextMode === "set-new") {
        setupType = cfg.type || "pin4";
        promptEl.textContent = "Enter New Passcode";
        subEl.textContent =
          setupType === "pin6"
            ? "6-Digit Numeric Code"
            : setupType === "alpha"
            ? "Custom Alphanumeric Password"
            : "4-Digit Numeric Code";
      } else if (nextMode === "unlock") {
        promptEl.textContent = cfg.type === "alpha" ? "Enter Password" : "Enter Passcode";
        subEl.textContent = "";
      } else if (nextMode === "verify-change") {
        promptEl.textContent = "Enter Old Passcode";
        subEl.textContent = "Verify current passcode to change";
      } else if (nextMode === "verify-disable") {
        promptEl.textContent = "Turn Off Passcode";
        subEl.textContent = "Enter current passcode";
      }

      syncInputModeUI();
      renderBottomActions();
      screen.classList.remove("is-hidden");
    }

    function closeScreen() {
      buffer = "";
      closeSheet();
      screen.classList.add("is-hidden");
      refreshPill();
    }

    function unlockSuccess() {
      lockBadgeEl.classList.add("is-unlocked");
      try {
        sessionStorage.setItem(UNLOCKED_KEY, "1");
        localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch (_) {}
      setTimeout(closeScreen, 210);
    }

    function triggerError(msg) {
      subEl.textContent = msg;
      renderDots(true);
      centerEl.classList.remove("isf-ios-shake");
      void centerEl.offsetWidth;
      centerEl.classList.add("isf-ios-shake");
      setTimeout(() => {
        buffer = "";
        alphaInputEl.value = "";
        renderDots(false);
        busy = false;
      }, 420);
    }

    async function triggerBiometricUnlock() {
      if (busy) return;
      const cfg = loadCfg();
      if (!cfg.bioCredId) return;
      busy = true;
      subEl.textContent = "Scanning Face ID / Touch ID...";
      try {
        const ok = await verifyBiometric(cfg.bioCredId);
        if (ok) {
          unlockSuccess();
          return;
        }
        subEl.textContent = "Try again or enter passcode";
      } catch (_) {
        subEl.textContent = "Enter passcode";
      }
      busy = false;
    }

    async function evaluateSecret(secret) {
      if (!secret) return;
      busy = true;
      const cfg = loadCfg();

      if (mode === "unlock") {
        const h = await hashSecret(secret);
        if (h === cfg.hash) {
          unlockSuccess();
        } else {
          triggerError("Wrong Passcode");
        }
        return;
      }

      if (mode === "verify-change") {
        const h = await hashSecret(secret);
        if (h === cfg.hash) {
          openScreen("set-new");
        } else {
          triggerError("Wrong Passcode");
        }
        return;
      }

      if (mode === "verify-disable") {
        const h = await hashSecret(secret);
        if (h === cfg.hash) {
          saveCfg({ enabled: false, type: "pin4", hash: "", bioCredId: "", autoLockMs: 0 });
          try {
            sessionStorage.removeItem(UNLOCKED_KEY);
          } catch (_) {}
          closeScreen();
        } else {
          triggerError("Wrong Passcode");
        }
        return;
      }

      if (mode === "set-new") {
        firstSecret = secret;
        mode = "confirm-new";
        buffer = "";
        promptEl.textContent = setupType === "alpha" ? "Verify Password" : "Verify Passcode";
        subEl.textContent = "Re-enter to confirm";
        syncInputModeUI();
        renderBottomActions();
        busy = false;
        return;
      }

      if (mode === "confirm-new") {
        if (secret !== firstSecret) {
          mode = "set-new";
          firstSecret = "";
          promptEl.textContent = setupType === "alpha" ? "Enter New Password" : "Enter New Passcode";
          triggerError("Passcodes did not match. Try again.");
          renderBottomActions();
          return;
        }
        const h = await hashSecret(secret);
        saveCfg({
          enabled: true,
          type: setupType,
          hash: h,
          bioCredId: cfg.bioCredId || "",
          autoLockMs: cfg.autoLockMs || 0
        });
        unlockSuccess();
      }
    }

    function pushDigit(d) {
      if (busy || screen.classList.contains("is-hidden")) return;
      const len = targetLength();
      if (!len || buffer.length >= len) return;
      buffer += d;
      renderDots();
      if (buffer.length === len) {
        setTimeout(() => evaluateSecret(buffer), 110);
      }
    }

    function popDigit() {
      if (busy || screen.classList.contains("is-hidden")) return;
      if (!buffer.length) return;
      buffer = buffer.slice(0, -1);
      renderDots();
    }

    function updateLiquidOrigin(btn, ev) {
      const rect = btn.getBoundingClientRect();
      const px = ev && typeof ev.clientX === "number" ? ((ev.clientX - rect.left) / rect.width) * 100 : 50;
      const py = ev && typeof ev.clientY === "number" ? ((ev.clientY - rect.top) / rect.height) * 100 : 50;
      btn.style.setProperty("--lx", `${Math.max(0, Math.min(100, px)).toFixed(1)}%`);
      btn.style.setProperty("--ly", `${Math.max(0, Math.min(100, py)).toFixed(1)}%`);
    }

    const KEY_DEFS = [
      { num: "1", sub: "" },
      { num: "2", sub: "ABC" },
      { num: "3", sub: "DEF" },
      { num: "4", sub: "GHI" },
      { num: "5", sub: "JKL" },
      { num: "6", sub: "MNO" },
      { num: "7", sub: "PQRS" },
      { num: "8", sub: "TUV" },
      { num: "9", sub: "WXYZ" },
      { num: "Options", sub: "", action: "options" },
      { num: "0", sub: "" },
      { num: "Delete", sub: "", action: "delete" }
    ];

    KEY_DEFS.forEach((k) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "isf-ios-key" + (k.action ? " is-action" : "");
      btn.dataset.num = k.num;

      if (k.action) {
        btn.textContent = k.num;
      } else {
        btn.innerHTML = `<span class="isf-ios-key-num">${k.num}</span><span class="isf-ios-key-sub">${k.sub}</span>`;
      }

      const releaseLight = () => {
        btn.classList.remove("is-lit");
      };

      btn.addEventListener("pointermove", (ev) => {
        if (!k.action) updateLiquidOrigin(btn, ev);
      }, { passive: true });

      btn.addEventListener("pointerdown", (ev) => {
        if (!k.action) {
          updateLiquidOrigin(btn, ev);
          btn.classList.add("is-lit");
        }
        if (k.action === "delete") {
          popDigit();
        } else if (k.action === "options") {
          if (mode === "set-new" || mode === "confirm-new") {
            openPasscodeOptionsSheet();
          } else {
            openLockSettingsSheet();
          }
        } else {
          pushDigit(k.num);
        }
      });

      btn.addEventListener("pointerup", releaseLight);
      btn.addEventListener("pointerleave", releaseLight);
      btn.addEventListener("pointercancel", releaseLight);

      keypadEl.appendChild(btn);
    });

    alphaSubmitEl.addEventListener("click", () => {
      evaluateSecret(alphaInputEl.value);
    });
    alphaInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        evaluateSecret(alphaInputEl.value);
      }
    });

    window.addEventListener("keydown", (e) => {
      if (screen.classList.contains("is-hidden")) return;
      if (activeType() === "alpha") return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        const kBtn = keypadEl.querySelector(`[data-num="${e.key}"]`);
        if (kBtn) {
          kBtn.style.setProperty("--lx", "50%");
          kBtn.style.setProperty("--ly", "45%");
          kBtn.classList.add("is-lit");
          setTimeout(() => kBtn.classList.remove("is-lit"), 150);
        }
        pushDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        popDigit();
      }
    });

    document.addEventListener("visibilitychange", () => {
      const cfg = loadCfg();
      if (!cfg.enabled) return;
      if (document.visibilityState === "hidden") {
        try {
          localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
        } catch (_) {}
      } else if (document.visibilityState === "visible" && cfg.autoLockMs > 0) {
        try {
          const last = parseInt(localStorage.getItem(LAST_ACTIVE_KEY) || "0", 10);
          if (last && Date.now() - last >= cfg.autoLockMs) {
            sessionStorage.removeItem(UNLOCKED_KEY);
            openScreen("unlock");
          }
        } catch (_) {}
      }
    });

    pill.addEventListener("click", () => {
      const cfg = loadCfg();
      if (!cfg.enabled) {
        openScreen("set-new");
      } else {
        openLockSettingsSheet();
      }
    });

    refreshPill();

    const initialCfg = loadCfg();
    if (initialCfg.enabled && initialCfg.hash) {
      let isUnlocked = false;
      try {
        isUnlocked = sessionStorage.getItem(UNLOCKED_KEY) === "1";
      } catch (_) {}
      if (!isUnlocked) {
        openScreen("unlock");
        if (initialCfg.bioCredId && supportsPlatformBiometrics()) {
          setTimeout(triggerBiometricUnlock, 260);
        }
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
