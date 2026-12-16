(function initUniversalSilkLiquidLock() {
  const CFG_KEY = "isf_ios_lock_cfg_v2";
  const UNLOCKED_KEY = "isf_ios_lock_unlocked_v2";
  const LAST_ACTIVE_KEY = "isf_ios_lock_last_active_v2";

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (raw && typeof raw === "object") {
        return {
          enabled: Boolean(raw.enabled),
          type: raw.type || "pin6",
          hash: raw.hash || "",
          bioCredId: raw.bioCredId || "",
          autoLockMs: typeof raw.autoLockMs === "number" ? raw.autoLockMs : 0
        };
      }
    } catch (_) {}
    return { enabled: false, type: "pin6", hash: "", bioCredId: "", autoLockMs: 0 };
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  async function hashSecret(secret) {
    const clean = String(secret || "");
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode("isf-silk-glass-salt:" + clean);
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

  function pillIconSvg(locked) {
    return locked
      ? `<svg width="14" height="15" viewBox="0 0 16 18" fill="none" aria-hidden="true"><path d="M4.5 7.5V5.2C4.5 3.15 6.07 1.5 8 1.5C9.93 1.5 11.5 3.15 11.5 5.2V7.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="2.5" y="7.5" width="11" height="9" rx="2.6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/></svg>`
      : `<svg width="14" height="15" viewBox="0 0 16 18" fill="none" aria-hidden="true"><path d="M4.5 7.5V5.2C4.5 3.15 6.07 1.5 8 1.5C9.45 1.5 10.7 2.4 11.2 3.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="2.5" y="7.5" width="11" height="9" rx="2.6" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.5"/></svg>`;
  }

  const SILK_WAVES_SVG = `
    <svg class="isf-silk-waves" viewBox="0 0 800 1400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="silkBase" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#17191e"/>
          <stop offset="50%" stop-color="#0d0f13"/>
          <stop offset="100%" stop-color="#07080b"/>
        </linearGradient>
        <linearGradient id="silkFold1" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stop-color="#3a3f4b" stop-opacity="0.48"/>
          <stop offset="55%" stop-color="#1c2028" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#08090c" stop-opacity="0.05"/>
        </linearGradient>
        <linearGradient id="silkFold2" x1="1" y1="0.1" x2="0" y2="0.9">
          <stop offset="0%" stop-color="#474d5c" stop-opacity="0.34"/>
          <stop offset="60%" stop-color="#14171d" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#060709" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="800" height="1400" fill="url(#silkBase)"/>
      <path d="M-120,260 C160,120 340,420 620,220 C740,135 840,70 920,120 L920,760 C680,620 460,920 180,740 C20,636 -70,710 -120,760 Z" fill="url(#silkFold1)"/>
      <path d="M880,440 C620,560 440,340 160,560 C20,670 -60,820 -120,900 L-120,1450 L920,1450 L920,540 Z" fill="url(#silkFold2)"/>
      <path d="M-90,1040 C210,880 420,1180 710,960 C810,885 870,840 920,860 L920,1450 L-90,1450 Z" fill="url(#silkFold1)" opacity="0.72"/>
    </svg>
  `;

  function injectStyles() {
    if (document.getElementById("isf-silk-lock-style")) return;
    const style = document.createElement("style");
    style.id = "isf-silk-lock-style";
    style.textContent = `
      .isf-silk-pill {
        position: fixed;
        left: 14px;
        bottom: max(16px, env(safe-area-inset-bottom));
        max-width: calc(100vw - 165px);
        z-index: 99985;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 13px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.24);
        background: rgba(18, 22, 32, 0.78);
        backdrop-filter: blur(20px) saturate(165%);
        -webkit-backdrop-filter: blur(20px) saturate(165%);
        color: #f4f6fa;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif;
        font-size: 12.5px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22);
        transition: transform 0.26s cubic-bezier(0.22, 1.3, 0.36, 1), background 0.2s ease;
        will-change: transform;
      }
      .isf-silk-pill:hover {
        transform: translate3d(0, -1px, 0);
        background: rgba(30, 36, 52, 0.9);
      }
      .isf-silk-pill:active {
        transform: translate3d(0, 1px, 0) scale(0.95);
      }

      .isf-silk-screen {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        height: 100%;
        min-height: 100vh;
        min-height: 100dvh;
        z-index: 100000;
        background: #090a0d;
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Roboto, system-ui, sans-serif;
        overflow: hidden;
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        transition: opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: opacity, transform;
        user-select: none;
        -webkit-user-select: none;
      }
      .isf-silk-screen.is-hidden {
        opacity: 0;
        pointer-events: none;
        transform: translate3d(0, -22px, 0) scale(1.02);
      }

      .isf-silk-waves {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
        z-index: 0;
      }

      /* Balanced vertical layout with no big top void */
      .isf-silk-inner {
        position: relative;
        z-index: 1;
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: clamp(18px, 3.4vh, 36px);
        padding: max(16px, env(safe-area-inset-top)) 20px max(22px, env(safe-area-inset-bottom));
      }

      .isf-silk-top {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        margin-top: 2px;
      }
      .isf-silk-clock {
        font-size: clamp(3.5rem, 11.5vw, 5.1rem);
        font-weight: 500;
        line-height: 1;
        letter-spacing: -0.03em;
        color: rgba(255, 255, 255, 0.96);
        font-variant-numeric: tabular-nums;
        text-shadow: 0 4px 24px rgba(0, 0, 0, 0.45);
      }

      .isf-silk-center {
        width: 100%;
        max-width: 336px;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .isf-silk-title {
        margin: 0 0 4px;
        font-size: 1.15rem;
        font-weight: 500;
        letter-spacing: -0.01em;
        color: #ffffff;
      }
      .isf-silk-sub {
        margin: 0 0 14px;
        min-height: 16px;
        font-size: 0.8rem;
        color: rgba(255, 255, 255, 0.68);
        text-align: center;
      }

      .isf-silk-dots {
        display: flex;
        justify-content: center;
        gap: 18px;
        margin-bottom: 22px;
        min-height: 16px;
      }
      .isf-silk-dot {
        width: 13px;
        height: 13px;
        border-radius: 50%;
        border: 1.5px solid rgba(255, 255, 255, 0.88);
        background: transparent;
        transform: scale(1);
        transition: transform 0.22s cubic-bezier(0.22, 1.45, 0.36, 1),
                    background-color 0.16s ease,
                    box-shadow 0.2s ease;
      }
      .isf-silk-dot.filled {
        background: #ffffff;
        border-color: #ffffff;
        transform: scale(1.18);
        box-shadow: 0 0 12px rgba(255, 255, 255, 0.7);
      }
      .isf-silk-dot.error {
        background: #ff453a;
        border-color: #ff453a;
      }

      @keyframes isfSilkShake {
        0%, 100% { transform: translate3d(0, 0, 0); }
        18% { transform: translate3d(-12px, 0, 0); }
        36% { transform: translate3d(12px, 0, 0); }
        54% { transform: translate3d(-8px, 0, 0); }
        72% { transform: translate3d(8px, 0, 0); }
        90% { transform: translate3d(-3px, 0, 0); }
      }
      .isf-silk-shake {
        animation: isfSilkShake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97);
      }

      .isf-silk-alpha {
        width: 100%;
        display: none;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 18px;
      }
      .isf-silk-alpha input {
        width: 100%;
        padding: 13px 16px;
        border-radius: 16px;
        border: 1px solid rgba(255, 255, 255, 0.24);
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
        font-size: 1rem;
        text-align: center;
        outline: none;
      }
      .isf-silk-alpha button {
        padding: 11px 18px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
        font-weight: 600;
        cursor: pointer;
      }

      .isf-silk-pad {
        display: grid;
        grid-template-columns: repeat(3, clamp(68px, 19vw, 78px));
        gap: clamp(12px, 2vh, 16px) clamp(18px, 5vw, 24px);
        justify-content: center;
      }
      .isf-silk-key {
        --lx: 50%;
        --ly: 45%;
        position: relative;
        overflow: hidden;
        width: clamp(68px, 19vw, 78px);
        height: clamp(68px, 19vw, 78px);
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background:
          radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.22), transparent 62%),
          rgba(38, 41, 49, 0.44);
        backdrop-filter: blur(26px) saturate(180%);
        -webkit-backdrop-filter: blur(26px) saturate(180%);
        box-shadow:
          inset 0 1px 1px rgba(255, 255, 255, 0.34),
          inset 0 -2px 5px rgba(0, 0, 0, 0.35),
          0 8px 22px rgba(0, 0, 0, 0.35);
        color: #ffffff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        transition: transform 0.34s cubic-bezier(0.22, 1.45, 0.36, 1),
                    background 0.28s cubic-bezier(0.22, 1, 0.36, 1),
                    border-color 0.28s ease,
                    box-shadow 0.28s ease;
        will-change: transform, background;
        touch-action: manipulation;
      }
      .isf-silk-key.is-zero {
        grid-column: 2;
      }
      .isf-silk-num {
        position: relative;
        z-index: 1;
        font-size: clamp(1.75rem, 5.2vw, 2.05rem);
        font-weight: 400;
        line-height: 1;
        letter-spacing: -0.02em;
      }
      .isf-silk-sub {
        position: relative;
        z-index: 1;
        font-size: 0.56rem;
        font-weight: 700;
        letter-spacing: 0.18em;
        color: rgba(255, 255, 255, 0.85);
        margin-top: 3px;
        min-height: 8px;
      }
      .isf-silk-key.is-lit,
      .isf-silk-key:active {
        transition-duration: 0.04s;
        transform: scale(0.9) translate3d(0, 1px, 0);
        border-color: rgba(255, 255, 255, 0.72);
        background:
          radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.26) 65%);
        box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.85), 0 0 24px rgba(255, 255, 255, 0.26);
      }

      .isf-silk-bottom {
        width: 100%;
        max-width: 356px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 6px;
      }
      .isf-silk-corner-btn {
        background: transparent;
        border: 0;
        color: rgba(255, 255, 255, 0.92);
        font-size: 1rem;
        font-weight: 400;
        padding: 8px 6px;
        cursor: pointer;
        transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.22, 1.3, 0.36, 1);
      }
      .isf-silk-corner-btn:hover {
        opacity: 0.75;
      }
      .isf-silk-corner-btn:active {
        transform: scale(0.94);
      }

      .isf-silk-sheet-bg {
        position: fixed;
        inset: 0;
        z-index: 100010;
        background: rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 16px;
        opacity: 1;
        transition: opacity 0.22s ease;
      }
      .isf-silk-sheet-bg.is-hidden {
        opacity: 0;
        pointer-events: none;
      }
      .isf-silk-sheet {
        width: 100%;
        max-width: 390px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transform: translate3d(0, 0, 0);
        transition: transform 0.3s cubic-bezier(0.22, 1.2, 0.36, 1);
      }
      .isf-silk-sheet-bg.is-hidden .isf-silk-sheet {
        transform: translate3d(0, 26px, 0);
      }
      .isf-silk-sheet-group {
        border-radius: 18px;
        overflow: hidden;
        background: rgba(30, 33, 42, 0.94);
        border: 1px solid rgba(255, 255, 255, 0.16);
      }
      .isf-silk-sheet-title {
        padding: 12px 16px;
        font-size: 0.78rem;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.6);
        text-align: center;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .isf-silk-sheet-btn {
        width: 100%;
        padding: 14px 16px;
        border: 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        background: transparent;
        color: #ffffff;
        font-size: 1rem;
        text-align: center;
        cursor: pointer;
      }
      .isf-silk-sheet-btn:last-child { border-bottom: 0; }
      .isf-silk-sheet-btn:hover { background: rgba(255, 255, 255, 0.08); }
      .isf-silk-sheet-btn.danger { color: #ff453a; }
      .isf-silk-sheet-btn.bold { font-weight: 600; }

      @media print {
        .isf-silk-pill, .isf-silk-screen, .isf-silk-sheet-bg { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function boot() {
    injectStyles();

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "isf-silk-pill";
    pill.setAttribute("aria-label", "Passcode Lock Settings");
    document.body.appendChild(pill);

    const screen = document.createElement("div");
    screen.className = "isf-silk-screen is-hidden";
    screen.innerHTML = `
      ${SILK_WAVES_SVG}
      <div class="isf-silk-inner">
        <div class="isf-silk-top">
          <div class="isf-silk-clock" id="isfSilkClock"></div>
        </div>

        <div class="isf-silk-center" id="isfSilkCenter">
          <h2 class="isf-silk-title" id="isfSilkTitle">Enter Passcode</h2>
          <p class="isf-silk-sub" id="isfSilkSub"></p>
          <div class="isf-silk-dots" id="isfSilkDots"></div>
          <div class="isf-silk-alpha" id="isfSilkAlpha">
            <input type="password" id="isfSilkAlphaInput" placeholder="Enter password..." autocomplete="off" />
            <button type="button" id="isfSilkAlphaBtn">Continue</button>
          </div>
          <div class="isf-silk-pad" id="isfSilkPad"></div>
        </div>

        <div class="isf-silk-bottom">
          <button type="button" class="isf-silk-corner-btn" id="isfSilkLeftBtn">Settings</button>
          <button type="button" class="isf-silk-corner-btn" id="isfSilkRightBtn">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(screen);

    const sheetBg = document.createElement("div");
    sheetBg.className = "isf-silk-sheet-bg is-hidden";
    sheetBg.innerHTML = `<div class="isf-silk-sheet" id="isfSilkSheet"></div>`;
    document.body.appendChild(sheetBg);

    const clockEl = screen.querySelector("#isfSilkClock");
    const centerEl = screen.querySelector("#isfSilkCenter");
    const titleEl = screen.querySelector("#isfSilkTitle");
    const subEl = screen.querySelector("#isfSilkSub");
    const dotsEl = screen.querySelector("#isfSilkDots");
    const alphaWrap = screen.querySelector("#isfSilkAlpha");
    const alphaInput = screen.querySelector("#isfSilkAlphaInput");
    const alphaBtn = screen.querySelector("#isfSilkAlphaBtn");
    const padEl = screen.querySelector("#isfSilkPad");
    const leftBtn = screen.querySelector("#isfSilkLeftBtn");
    const rightBtn = screen.querySelector("#isfSilkRightBtn");
    const sheetEl = sheetBg.querySelector("#isfSilkSheet");

    let mode = "unlock";
    let setupType = "pin6";
    let buffer = "";
    let firstSecret = "";
    let busy = false;

    function updateClock() {
      const now = new Date();
      try {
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
      pill.innerHTML = `${pillIconSvg(cfg.enabled)}<span>${cfg.enabled ? "Lock" : "Passcode"}</span>`;
    }

    function activeType() {
      if (mode === "set-new" || mode === "confirm-new") return setupType;
      return loadCfg().type || "pin6";
    }

    function targetLen() {
      const t = activeType();
      if (t === "pin4") return 4;
      if (t === "pin6") return 6;
      return 0;
    }

    function renderDots(isError = false) {
      const len = targetLen();
      if (!len) {
        dotsEl.style.display = "none";
        return;
      }
      dotsEl.style.display = "flex";
      dotsEl.innerHTML = "";
      for (let i = 0; i < len; i++) {
        const d = document.createElement("span");
        d.className = "isf-silk-dot" + (i < buffer.length ? " filled" : "") + (isError ? " error" : "");
        dotsEl.appendChild(d);
      }
    }

    function updateCornerLabels() {
      if (buffer.length > 0 && activeType() !== "alpha") {
        rightBtn.textContent = "Delete";
      } else {
        rightBtn.textContent = "Cancel";
      }
      if (mode === "set-new" || mode === "confirm-new") {
        leftBtn.textContent = "Options";
      } else {
        leftBtn.textContent = "Settings";
      }
    }

    function syncInputMode() {
      const isAlpha = activeType() === "alpha";
      padEl.style.display = isAlpha ? "none" : "grid";
      alphaWrap.style.display = isAlpha ? "flex" : "none";
      dotsEl.style.display = isAlpha ? "none" : "flex";
      if (isAlpha) {
        alphaInput.value = "";
        setTimeout(() => alphaInput.focus(), 60);
      } else {
        renderDots();
      }
      updateCornerLabels();
    }

    function closeSheet() {
      sheetBg.classList.add("is-hidden");
    }
    sheetBg.addEventListener("click", (e) => {
      if (e.target === sheetBg) closeSheet();
    });

    function openSheet(title, items) {
      sheetEl.innerHTML = "";
      const grp = document.createElement("div");
      grp.className = "isf-silk-sheet-group";
      const t = document.createElement("div");
      t.className = "isf-silk-sheet-title";
      t.textContent = title;
      grp.appendChild(t);
      items.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "isf-silk-sheet-btn" + (it.danger ? " danger" : "");
        b.textContent = it.label;
        b.onclick = () => {
          closeSheet();
          it.onSelect();
        };
        grp.appendChild(b);
      });
      const cGrp = document.createElement("div");
      cGrp.className = "isf-silk-sheet-group";
      const cBtn = document.createElement("button");
      cBtn.type = "button";
      cBtn.className = "isf-silk-sheet-btn bold";
      cBtn.textContent = "Cancel";
      cBtn.onclick = closeSheet;
      cGrp.appendChild(cBtn);
      sheetEl.appendChild(grp);
      sheetEl.appendChild(cGrp);
      sheetBg.classList.remove("is-hidden");
    }

    function openPasscodeTypeSheet() {
      openSheet("Passcode Options", [
        {
          label: "6-Digit Numeric Code",
          onSelect: () => {
            setupType = "pin6";
            buffer = "";
            firstSecret = "";
            mode = "set-new";
            titleEl.textContent = "Enter New Passcode";
            subEl.textContent = "6-Digit Numeric Code";
            syncInputMode();
          }
        },
        {
          label: "4-Digit Numeric Code",
          onSelect: () => {
            setupType = "pin4";
            buffer = "";
            firstSecret = "";
            mode = "set-new";
            titleEl.textContent = "Enter New Passcode";
            subEl.textContent = "4-Digit Numeric Code";
            syncInputMode();
          }
        },
        {
          label: "Custom Alphanumeric Password",
          onSelect: () => {
            setupType = "alpha";
            buffer = "";
            firstSecret = "";
            mode = "set-new";
            titleEl.textContent = "Enter New Password";
            subEl.textContent = "Letters, numbers, or symbols";
            syncInputMode();
          }
        }
      ]);
    }

    function openSettingsSheet() {
      const cfg = loadCfg();
      const items = [
        {
          label: "Lock Screen Now",
          onSelect: () => {
            try { sessionStorage.removeItem(UNLOCKED_KEY); } catch (_) {}
            openScreen("unlock");
          }
        },
        {
          label: "Change Passcode",
          onSelect: () => openScreen("verify-change")
        }
      ];
      if (supportsPlatformBiometrics()) {
        if (cfg.bioCredId) {
          items.push({
            label: "Unlock with Face ID / Touch ID",
            onSelect: () => triggerBiometric()
          });
          items.push({
            label: "Disable Face ID / Touch ID",
            onSelect: () => {
              const latest = loadCfg();
              latest.bioCredId = "";
              saveCfg(latest);
              updateCornerLabels();
            }
          });
        } else {
          items.push({
            label: "Enable Face ID / Touch ID",
            onSelect: async () => {
              try {
                const id = await enrollBiometric();
                if (id) {
                  const latest = loadCfg();
                  latest.bioCredId = id;
                  saveCfg(latest);
                  updateCornerLabels();
                }
              } catch (_) {}
            }
          });
        }
      }
      items.push({
        label: "Turn Passcode Off",
        danger: true,
        onSelect: () => openScreen("verify-disable")
      });
      openSheet("Passcode Settings", items);
    }

    function openScreen(nextMode) {
      mode = nextMode;
      buffer = "";
      firstSecret = "";
      busy = false;
      const cfg = loadCfg();
      if (nextMode === "set-new") {
        setupType = cfg.type || "pin6";
        titleEl.textContent = "Enter New Passcode";
        subEl.textContent =
          setupType === "pin4"
            ? "4-Digit Numeric Code"
            : setupType === "alpha"
            ? "Custom Alphanumeric Password"
            : "6-Digit Numeric Code";
      } else if (nextMode === "unlock") {
        titleEl.textContent = cfg.type === "alpha" ? "Enter Password" : "Enter Passcode";
        subEl.textContent = "";
      } else if (nextMode === "verify-change") {
        titleEl.textContent = "Enter Old Passcode";
        subEl.textContent = "Verify current passcode";
      } else if (nextMode === "verify-disable") {
        titleEl.textContent = "Turn Off Passcode";
        subEl.textContent = "Enter current passcode";
      }
      syncInputMode();
      screen.classList.remove("is-hidden");
    }

    function closeScreen() {
      buffer = "";
      closeSheet();
      screen.classList.add("is-hidden");
      refreshPill();
    }

    function unlockSuccess() {
      try {
        sessionStorage.setItem(UNLOCKED_KEY, "1");
        localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
      } catch (_) {}
      closeScreen();
    }

    function triggerError(msg) {
      subEl.textContent = msg;
      renderDots(true);
      centerEl.classList.remove("isf-silk-shake");
      void centerEl.offsetWidth;
      centerEl.classList.add("isf-silk-shake");
      setTimeout(() => {
        buffer = "";
        alphaInput.value = "";
        renderDots(false);
        updateCornerLabels();
        busy = false;
      }, 420);
    }

    async function triggerBiometric() {
      if (busy) return;
      const cfg = loadCfg();
      if (!cfg.bioCredId) return;
      busy = true;
      subEl.textContent = "Face ID / Touch ID...";
      try {
        if (await verifyBiometric(cfg.bioCredId)) {
          unlockSuccess();
          return;
        }
        subEl.textContent = "";
      } catch (_) {
        subEl.textContent = "";
      }
      busy = false;
    }

    async function evaluateSecret(secret) {
      if (!secret) return;
      busy = true;
      const cfg = loadCfg();

      if (mode === "unlock") {
        if ((await hashSecret(secret)) === cfg.hash) unlockSuccess();
        else triggerError("Wrong Passcode");
        return;
      }
      if (mode === "verify-change") {
        if ((await hashSecret(secret)) === cfg.hash) openScreen("set-new");
        else triggerError("Wrong Passcode");
        return;
      }
      if (mode === "verify-disable") {
        if ((await hashSecret(secret)) === cfg.hash) {
          saveCfg({ enabled: false, type: "pin6", hash: "", bioCredId: "", autoLockMs: 0 });
          try { sessionStorage.removeItem(UNLOCKED_KEY); } catch (_) {}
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
        titleEl.textContent = "Verify Passcode";
        subEl.textContent = "Re-enter to confirm";
        syncInputMode();
        busy = false;
        return;
      }
      if (mode === "confirm-new") {
        if (secret !== firstSecret) {
          mode = "set-new";
          firstSecret = "";
          titleEl.textContent = "Enter New Passcode";
          triggerError("Passcodes did not match");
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
      const len = targetLen();
      if (!len || buffer.length >= len) return;
      buffer += d;
      renderDots();
      updateCornerLabels();
      if (buffer.length === len) {
        setTimeout(() => evaluateSecret(buffer), 110);
      }
    }

    function popDigit() {
      if (busy || screen.classList.contains("is-hidden")) return;
      if (!buffer.length) return;
      buffer = buffer.slice(0, -1);
      renderDots();
      updateCornerLabels();
    }

    function updateLiquidOrigin(btn, ev) {
      const rect = btn.getBoundingClientRect();
      const px = ev && typeof ev.clientX === "number" ? ((ev.clientX - rect.left) / rect.width) * 100 : 50;
      const py = ev && typeof ev.clientY === "number" ? ((ev.clientY - rect.top) / rect.height) * 100 : 45;
      btn.style.setProperty("--lx", `${Math.max(0, Math.min(100, px)).toFixed(1)}%`);
      btn.style.setProperty("--ly", `${Math.max(0, Math.min(100, py)).toFixed(1)}%`);
    }

    const DIGITS = [
      { n: "1", s: "" },
      { n: "2", s: "ABC" },
      { n: "3", s: "DEF" },
      { n: "4", s: "GHI" },
      { n: "5", s: "JKL" },
      { n: "6", s: "MNO" },
      { n: "7", s: "PQRS" },
      { n: "8", s: "TUV" },
      { n: "9", s: "WXYZ" },
      { n: "0", s: "", zero: true }
    ];

    DIGITS.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "isf-silk-key" + (item.zero ? " is-zero" : "");
      btn.dataset.num = item.n;
      btn.innerHTML = `<span class="isf-silk-num">${item.n}</span><span class="isf-silk-sub">${item.s}</span>`;

      const release = () => btn.classList.remove("is-lit");
      btn.addEventListener("pointermove", (ev) => updateLiquidOrigin(btn, ev), { passive: true });
      btn.addEventListener("pointerdown", (ev) => {
        updateLiquidOrigin(btn, ev);
        btn.classList.add("is-lit");
        pushDigit(item.n);
      });
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("pointercancel", release);
      padEl.appendChild(btn);
    });

    leftBtn.addEventListener("click", () => {
      if (mode === "set-new" || mode === "confirm-new") {
        openPasscodeTypeSheet();
      } else {
        openSettingsSheet();
      }
    });

    rightBtn.addEventListener("click", () => {
      if (buffer.length > 0 && activeType() !== "alpha") {
        popDigit();
      } else {
        closeScreen();
      }
    });

    alphaBtn.addEventListener("click", () => evaluateSecret(alphaInput.value));
    alphaInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        evaluateSecret(alphaInput.value);
      }
    });

    window.addEventListener("keydown", (e) => {
      if (screen.classList.contains("is-hidden")) return;
      if (activeType() === "alpha") return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        const kBtn = padEl.querySelector(`[data-num="${e.key}"]`);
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
        try { localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())); } catch (_) {}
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
      if (!cfg.enabled) openScreen("set-new");
      else openSettingsSheet();
    });

    refreshPill();

    const initialCfg = loadCfg();
    if (initialCfg.enabled && initialCfg.hash) {
      let isUnlocked = false;
      try { isUnlocked = sessionStorage.getItem(UNLOCKED_KEY) === "1"; } catch (_) {}
      if (!isUnlocked) {
        openScreen("unlock");
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
