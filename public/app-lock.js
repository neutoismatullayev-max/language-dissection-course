(function initSmoothAppLock() {
  const HASH_KEY = "isf_app_lock_hash_v1";
  const LEN_KEY = "isf_app_lock_len_v1";
  const UNLOCKED_SESSION_KEY = "isf_app_lock_unlocked_v1";

  async function hashPin(pin) {
    const clean = String(pin || "");
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode("isf-lock-salt:" + clean);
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

  function getSavedHash() {
    try {
      return localStorage.getItem(HASH_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function getSavedLen() {
    try {
      const n = parseInt(localStorage.getItem(LEN_KEY) || "4", 10);
      return n === 6 ? 6 : 4;
    } catch (_) {
      return 4;
    }
  }

  function injectStyles() {
    if (document.getElementById("isf-app-lock-style")) return;
    const style = document.createElement("style");
    style.id = "isf-app-lock-style";
    style.textContent = `
      .isf-lock-pill {
        position: fixed;
        left: 16px;
        bottom: 16px;
        z-index: 99990;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 9px 14px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.45);
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.72), rgba(30, 41, 59, 0.56));
        backdrop-filter: blur(16px) saturate(160%);
        -webkit-backdrop-filter: blur(16px) saturate(160%);
        color: #f8fafc;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 8px 22px rgba(2, 6, 23, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.35);
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                    background 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                    box-shadow 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform;
      }
      .isf-lock-pill:hover {
        transform: translate3d(0, -1px, 0);
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.85), rgba(37, 99, 235, 0.62));
      }
      .isf-lock-pill:active {
        transform: translate3d(0, 1px, 0) scale(0.97);
      }

      .isf-lock-overlay {
        position: fixed;
        inset: 0;
        z-index: 100000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: radial-gradient(circle at 20% 20%, rgba(30, 58, 138, 0.86), rgba(6, 10, 24, 0.94));
        backdrop-filter: blur(26px) saturate(175%);
        -webkit-backdrop-filter: blur(26px) saturate(175%);
        color: #f8fafc;
        font-family: system-ui, -apple-system, sans-serif;
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        transition: opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: opacity, transform;
        user-select: none;
        -webkit-user-select: none;
      }
      .isf-lock-overlay.is-hidden {
        opacity: 0;
        pointer-events: none;
        transform: translate3d(0, -18px, 0) scale(1.02);
      }

      .isf-lock-card {
        width: 100%;
        max-width: 340px;
        padding: 26px 22px 22px;
        border-radius: 28px;
        background: linear-gradient(155deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05));
        border: 1px solid rgba(255, 255, 255, 0.24);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.3);
        text-align: center;
      }
      .isf-lock-title {
        margin: 0 0 6px;
        font-size: 1.2rem;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .isf-lock-sub {
        margin: 0 0 20px;
        font-size: 0.86rem;
        color: rgba(226, 232, 240, 0.82);
        min-height: 20px;
      }

      .isf-dots {
        display: flex;
        justify-content: center;
        gap: 14px;
        margin-bottom: 24px;
      }
      .isf-dot {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 1.5px solid rgba(255, 255, 255, 0.65);
        background: transparent;
        transform: scale(1);
        transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                    background-color 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                    border-color 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .isf-dot.filled {
        background: #ffffff;
        border-color: #ffffff;
        transform: scale(1.18);
        box-shadow: 0 0 12px rgba(255, 255, 255, 0.55);
      }
      .isf-dot.error {
        background: #f87171;
        border-color: #f87171;
      }

      @keyframes isfShake {
        0%, 100% { transform: translate3d(0, 0, 0); }
        20% { transform: translate3d(-10px, 0, 0); }
        40% { transform: translate3d(10px, 0, 0); }
        60% { transform: translate3d(-7px, 0, 0); }
        80% { transform: translate3d(7px, 0, 0); }
      }
      .isf-shake {
        animation: isfShake 0.36s cubic-bezier(0.36, 0.07, 0.19, 0.97);
      }

      .isf-keypad {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
        justify-items: center;
      }
      .isf-key {
        width: 68px;
        height: 68px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
        font-size: 1.45rem;
        font-weight: 500;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1),
                    background-color 0.14s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform;
        touch-action: manipulation;
      }
      .isf-key:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      .isf-key:active, .isf-key.pressed {
        transform: scale(0.91);
        background: rgba(255, 255, 255, 0.34);
      }
      .isf-key.ghost {
        border-color: transparent;
        background: transparent;
        font-size: 0.85rem;
        font-weight: 600;
        color: rgba(226, 232, 240, 0.85);
      }
      .isf-key.ghost:hover {
        background: rgba(255, 255, 255, 0.1);
      }

      .isf-lock-footer {
        margin-top: 16px;
        display: flex;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .isf-mini-btn {
        padding: 7px 12px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.24);
        background: rgba(255, 255, 255, 0.1);
        color: #f8fafc;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.18s ease, transform 0.18s ease;
      }
      .isf-mini-btn:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      .isf-mini-btn.danger {
        border-color: rgba(248, 113, 113, 0.45);
        color: #fecaca;
      }

      @media print {
        .isf-lock-pill, .isf-lock-overlay { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function boot() {
    injectStyles();

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "isf-lock-pill";
    pill.setAttribute("aria-label", "Passcode Lock Settings");
    document.body.appendChild(pill);

    const overlay = document.createElement("div");
    overlay.className = "isf-lock-overlay is-hidden";
    overlay.innerHTML = `
      <div class="isf-lock-card" role="dialog" aria-modal="true" aria-label="Passcode Lock">
        <h2 class="isf-lock-title" id="isfLockTitle">Enter Passcode</h2>
        <p class="isf-lock-sub" id="isfLockSub">Unlock to continue</p>
        <div class="isf-dots" id="isfLockDots"></div>
        <div class="isf-keypad" id="isfLockKeypad"></div>
        <div class="isf-lock-footer" id="isfLockFooter"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const titleEl = overlay.querySelector("#isfLockTitle");
    const subEl = overlay.querySelector("#isfLockSub");
    const dotsEl = overlay.querySelector("#isfLockDots");
    const keypadEl = overlay.querySelector("#isfLockKeypad");
    const footerEl = overlay.querySelector("#isfLockFooter");

    // Modes: "unlock" | "set-new" | "confirm-new" | "verify-disable"
    let mode = "unlock";
    let buffer = "";
    let firstNewPin = "";
    let targetLen = getSavedLen();
    let busy = false;

    function refreshPill() {
      const enabled = Boolean(getSavedHash());
      pill.textContent = enabled ? "🔒 Passcode Lock" : "🔓 Set Passcode";
    }

    function renderDots(isError = false) {
      dotsEl.innerHTML = "";
      for (let i = 0; i < targetLen; i++) {
        const d = document.createElement("span");
        d.className = "isf-dot" + (i < buffer.length ? " filled" : "") + (isError ? " error" : "");
        dotsEl.appendChild(d);
      }
    }

    function renderFooter() {
      footerEl.innerHTML = "";
      const hasLock = Boolean(getSavedHash());

      if (mode === "set-new") {
        const toggleLenBtn = document.createElement("button");
        toggleLenBtn.type = "button";
        toggleLenBtn.className = "isf-mini-btn";
        toggleLenBtn.textContent = targetLen === 4 ? "Use 6-Digit PIN" : "Use 4-Digit PIN";
        toggleLenBtn.onclick = () => {
          targetLen = targetLen === 4 ? 6 : 4;
          buffer = "";
          renderDots();
          renderFooter();
        };
        footerEl.appendChild(toggleLenBtn);

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "isf-mini-btn";
        cancelBtn.textContent = "Cancel";
        cancelBtn.onclick = () => closeOverlay();
        footerEl.appendChild(cancelBtn);
      } else if (mode === "confirm-new" || mode === "verify-disable") {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "isf-mini-btn";
        cancelBtn.textContent = "Cancel";
        cancelBtn.onclick = () => closeOverlay();
        footerEl.appendChild(cancelBtn);
      } else if (mode === "unlock" && hasLock) {
        const disableBtn = document.createElement("button");
        disableBtn.type = "button";
        disableBtn.className = "isf-mini-btn danger";
        disableBtn.textContent = "Turn Off Lock";
        disableBtn.onclick = () => {
          openOverlay("verify-disable");
        };
        footerEl.appendChild(disableBtn);
      }
    }

    function openOverlay(nextMode) {
      mode = nextMode;
      buffer = "";
      firstNewPin = "";
      busy = false;
      targetLen = nextMode === "set-new" ? 4 : getSavedLen();

      if (mode === "unlock") {
        titleEl.textContent = "Enter Passcode";
        subEl.textContent = "Enter your passcode to unlock";
      } else if (mode === "set-new") {
        titleEl.textContent = "Set App Passcode";
        subEl.textContent = "Choose a new passcode";
      } else if (mode === "confirm-new") {
        titleEl.textContent = "Confirm Passcode";
        subEl.textContent = "Re-enter your new passcode";
      } else if (mode === "verify-disable") {
        titleEl.textContent = "Turn Off Passcode";
        subEl.textContent = "Enter current passcode to disable";
      }

      renderDots();
      renderFooter();
      overlay.classList.remove("is-hidden");
    }

    function closeOverlay() {
      buffer = "";
      overlay.classList.add("is-hidden");
      refreshPill();
    }

    function triggerError(msg) {
      subEl.textContent = msg;
      renderDots(true);
      dotsEl.classList.remove("isf-shake");
      void dotsEl.offsetWidth;
      dotsEl.classList.add("isf-shake");
      setTimeout(() => {
        buffer = "";
        renderDots(false);
        busy = false;
      }, 380);
    }

    async function handleCompletePin() {
      busy = true;
      if (mode === "unlock") {
        const enteredHash = await hashPin(buffer);
        if (enteredHash === getSavedHash()) {
          try {
            sessionStorage.setItem(UNLOCKED_SESSION_KEY, "1");
          } catch (_) {}
          closeOverlay();
        } else {
          triggerError("Wrong passcode — try again");
        }
      } else if (mode === "set-new") {
        firstNewPin = buffer;
        mode = "confirm-new";
        buffer = "";
        titleEl.textContent = "Confirm Passcode";
        subEl.textContent = "Re-enter your new passcode";
        renderDots();
        renderFooter();
        busy = false;
      } else if (mode === "confirm-new") {
        if (buffer !== firstNewPin) {
          mode = "set-new";
          firstNewPin = "";
          titleEl.textContent = "Set App Passcode";
          triggerError("Passcodes did not match");
          renderFooter();
          return;
        }
        const savedHash = await hashPin(buffer);
        try {
          localStorage.setItem(HASH_KEY, savedHash);
          localStorage.setItem(LEN_KEY, String(targetLen));
          sessionStorage.setItem(UNLOCKED_SESSION_KEY, "1");
        } catch (_) {}
        closeOverlay();
      } else if (mode === "verify-disable") {
        const enteredHash = await hashPin(buffer);
        if (enteredHash === getSavedHash()) {
          try {
            localStorage.removeItem(HASH_KEY);
            localStorage.removeItem(LEN_KEY);
            sessionStorage.removeItem(UNLOCKED_SESSION_KEY);
          } catch (_) {}
          closeOverlay();
        } else {
          triggerError("Incorrect passcode");
        }
      }
    }

    function pushDigit(digit) {
      if (busy || overlay.classList.contains("is-hidden")) return;
      if (buffer.length >= targetLen) return;
      buffer += digit;
      renderDots();
      if (buffer.length === targetLen) {
        setTimeout(handleCompletePin, 110);
      }
    }

    function popDigit() {
      if (busy || overlay.classList.contains("is-hidden")) return;
      if (!buffer.length) return;
      buffer = buffer.slice(0, -1);
      renderDots();
    }

    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"];
    keys.forEach((label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "isf-key" + (label === "Clear" || label === "⌫" ? " ghost" : "");
      btn.textContent = label;
      btn.dataset.key = label;
      btn.addEventListener("click", () => {
        if (label === "Clear") {
          buffer = "";
          renderDots();
        } else if (label === "⌫") {
          popDigit();
        } else {
          pushDigit(label);
        }
      });
      keypadEl.appendChild(btn);
    });

    window.addEventListener("keydown", (e) => {
      if (overlay.classList.contains("is-hidden")) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        const kBtn = keypadEl.querySelector(`[data-key="${e.key}"]`);
        if (kBtn) {
          kBtn.classList.add("pressed");
          setTimeout(() => kBtn.classList.remove("pressed"), 120);
        }
        pushDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        popDigit();
      }
    });

    pill.addEventListener("click", () => {
      const hasLock = Boolean(getSavedHash());
      if (!hasLock) {
        openOverlay("set-new");
      } else {
        try {
          sessionStorage.removeItem(UNLOCKED_SESSION_KEY);
        } catch (_) {}
        openOverlay("unlock");
      }
    });

    refreshPill();

    // If user previously enabled a passcode and hasn't unlocked this session, show lock screen immediately
    if (getSavedHash()) {
      let alreadyUnlocked = false;
      try {
        alreadyUnlocked = sessionStorage.getItem(UNLOCKED_SESSION_KEY) === "1";
      } catch (_) {}
      if (!alreadyUnlocked) {
        openOverlay("unlock");
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
