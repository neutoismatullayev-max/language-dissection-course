(function () {
  if (window.glassPrompt) return;

  const style = document.createElement("style");
  style.textContent = `
    .glass-prompt-backdrop {
      position: fixed;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(5, 8, 15, 0.56);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
      z-index: 10000;
    }
    .glass-prompt-backdrop.open {
      opacity: 1;
      pointer-events: auto;
    }
    .glass-prompt-card {
      position: relative;
      width: 100%;
      max-width: 410px;
      padding: 20px;
      border-radius: 24px;
      background: linear-gradient(160deg, rgba(255,255,255,0.13), rgba(255,255,255,0.03)), rgba(22, 27, 38, 0.72);
      border: 1px solid rgba(255,255,255,0.18);
      box-shadow: 0 24px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.28);
      backdrop-filter: blur(24px) saturate(165%);
      -webkit-backdrop-filter: blur(24px) saturate(165%);
      transform: translateY(12px) scale(0.96);
      transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      overflow: hidden;
      color: #f5f8fc;
    }
    .glass-prompt-backdrop.open .glass-prompt-card {
      transform: translateY(0) scale(1);
    }
    .glass-prompt-bulb {
      position: absolute;
      top: -42px;
      right: -32px;
      width: 140px;
      height: 140px;
      border-radius: 999px;
      background: radial-gradient(circle, rgba(56, 242, 255, 0.32) 0%, transparent 72%);
      pointer-events: none;
    }
    .glass-prompt-label {
      position: relative;
      display: flex;
      align-items: center;
      gap: 9px;
      margin-bottom: 12px;
      font-size: 0.98rem;
      font-weight: 600;
    }
    .glass-prompt-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #38f2ff;
      box-shadow: 0 0 10px #38f2ff, 0 0 22px rgba(56, 242, 255, 0.45);
      flex: 0 0 auto;
    }
    .glass-prompt-input {
      position: relative;
      width: 100%;
      box-sizing: border-box;
      padding: 11px 14px;
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(9, 12, 20, 0.6);
      color: #ffffff;
      font-size: 0.95rem;
      outline: none;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .glass-prompt-input:focus {
      border-color: #38f2ff;
      box-shadow: 0 0 0 3px rgba(56, 242, 255, 0.18), 0 0 18px rgba(56, 242, 255, 0.18);
    }
    .glass-prompt-actions {
      position: relative;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
    }
    .glass-btn {
      appearance: none;
      border-radius: 999px;
      padding: 9px 18px;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid rgba(255,255,255,0.2);
      transition: transform 0.15s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, background 0.2s ease;
    }
    .glass-btn:active {
      transform: scale(0.94);
    }
    .glass-btn-cancel {
      background: rgba(255,255,255,0.08);
      color: rgba(255,255,255,0.86);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.18);
    }
    .glass-btn-ok {
      background: linear-gradient(180deg, rgba(125, 250, 255, 0.94), rgba(34, 211, 238, 0.8));
      color: #051218;
      border-color: rgba(255,255,255,0.6);
      box-shadow: 0 6px 20px rgba(56, 242, 255, 0.36), inset 0 1px 1px rgba(255,255,255,0.88);
    }
  `;
  document.head.appendChild(style);

  const backdrop = document.createElement("div");
  backdrop.className = "glass-prompt-backdrop";
  backdrop.innerHTML = `
    <div class="glass-prompt-card" role="dialog" aria-modal="true">
      <div class="glass-prompt-bulb"></div>
      <div class="glass-prompt-label">
        <span class="glass-prompt-dot"></span>
        <span id="glassPromptMessage"></span>
      </div>
      <input id="glassPromptInput" class="glass-prompt-input" type="text" autocomplete="off" />
      <div class="glass-prompt-actions">
        <button id="glassPromptCancel" type="button" class="glass-btn glass-btn-cancel">Cancel</button>
        <button id="glassPromptOk" type="button" class="glass-btn glass-btn-ok">OK</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const msgEl = document.getElementById("glassPromptMessage");
  const inputEl = document.getElementById("glassPromptInput");
  const okBtn = document.getElementById("glassPromptOk");
  const cancelBtn = document.getElementById("glassPromptCancel");

  window.glassPrompt = function (message, defaultValue = "") {
    msgEl.textContent = message;
    inputEl.value = defaultValue ?? "";
    backdrop.classList.add("open");
    setTimeout(() => {
      inputEl.focus();
      inputEl.select();
    }, 50);

    return new Promise((resolve) => {
      function done(val) {
        backdrop.classList.remove("open");
        okBtn.removeEventListener("click", onOk);
        cancelBtn.removeEventListener("click", onCancel);
        backdrop.removeEventListener("click", onBackdrop);
        inputEl.removeEventListener("keydown", onKey);
        resolve(val);
      }
      const onOk = () => done(inputEl.value);
      const onCancel = () => done(null);
      const onBackdrop = (e) => { if (e.target === backdrop) done(null); };
      const onKey = (e) => {
        if (e.key === "Enter") { e.preventDefault(); done(inputEl.value); }
        if (e.key === "Escape") { e.preventDefault(); done(null); }
      };

      okBtn.addEventListener("click", onOk);
      cancelBtn.addEventListener("click", onCancel);
      backdrop.addEventListener("click", onBackdrop);
      inputEl.addEventListener("keydown", onKey);
    });
  };
})();

(function mountAmbientRibbons() {
  if (document.querySelector(".isf-ambient-ribbons")) return;
  const layer = document.createElement("div");
  layer.className = "isf-ambient-ribbons";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `
    <div class="isf-ribbon isf-ribbon-1"></div>
    <div class="isf-ribbon isf-ribbon-2"></div>
    <div class="isf-ribbon isf-ribbon-3"></div>
  `;
  function attach() {
    if (document.body && !document.querySelector(".isf-ambient-ribbons")) {
      document.body.prepend(layer);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attach, { once: true });
  } else {
    attach();
  }
})();
