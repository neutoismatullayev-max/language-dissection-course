(function () {
  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatReply(text) {
    let out = escapeHtml(String(text || ""));
    out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/__([^_]+)__/g, "<u>$1</u>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return out.replace(/\n/g, "<br>");
  }

  function mountPageMentor(options = {}) {
    const label = options.label || "Mentor";
    const mode = options.mode || "Study";
    const getContext = typeof options.getContext === "function" ? options.getContext : () => "";
    const presets = Array.isArray(options.presets) && options.presets.length
      ? options.presets
      : [
          "Break down key phrasing & natural upgrades",
          "Quiz me on this material",
          "Give me a clearer structure or summary"
        ];

    if (document.getElementById("isf-page-mentor-launcher")) return;

    const style = document.createElement("style");
    style.textContent = `
      #isf-page-mentor-launcher {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 9990;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 12px 18px;
        border-radius: 999px;
        border: 1px solid #0f172a;
        background: #0f172a;
        color: #ffffff;
        font-family: inherit;
        font-size: 0.92rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.24);
      }
      #isf-page-mentor-launcher:hover { background: #1e293b; }
      #isf-page-mentor-drawer {
        position: fixed;
        top: 0;
        right: 0;
        width: min(440px, 100vw);
        height: 100dvh;
        z-index: 9995;
        background: #ffffff;
        color: #0f172a;
        border-left: 1px solid #cbd5e1;
        box-shadow: -16px 0 40px rgba(15, 23, 42, 0.18);
        display: none;
        flex-direction: column;
      }
      #isf-page-mentor-drawer.open { display: flex; }
      .isf-pm-head {
        padding: 14px 16px;
        background: #0f172a;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .isf-pm-title { font-weight: 800; font-size: 1rem; }
      .isf-pm-sub { font-size: 0.78rem; color: #cbd5e1; margin-top: 2px; }
      .isf-pm-close {
        background: rgba(255,255,255,0.12);
        color: #fff;
        border: none;
        border-radius: 8px;
        padding: 6px 10px;
        cursor: pointer;
        font-weight: 700;
      }
      .isf-pm-presets {
        padding: 10px 14px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .isf-pm-chip {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
      }
      .isf-pm-chip:hover { background: #eff6ff; border-color: #2563eb; }
      .isf-pm-log {
        flex: 1;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        background: #f8fafc;
      }
      .isf-pm-msg {
        max-width: 90%;
        padding: 10px 12px;
        border-radius: 12px;
        font-size: 0.9rem;
        line-height: 1.5;
      }
      .isf-pm-msg.user {
        align-self: flex-end;
        background: #0f172a;
        color: #ffffff;
      }
      .isf-pm-msg.mentor {
        align-self: flex-start;
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
      }
      .isf-pm-form {
        padding: 12px 14px;
        border-top: 1px solid #e2e8f0;
        background: #ffffff;
        display: flex;
        gap: 8px;
      }
      .isf-pm-input {
        flex: 1;
        padding: 10px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-family: inherit;
        font-size: 0.9rem;
      }
      .isf-pm-send {
        padding: 10px 14px;
        border: none;
        border-radius: 10px;
        background: #2563eb;
        color: #ffffff;
        font-weight: 700;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);

    const btn = document.createElement("button");
    btn.id = "isf-page-mentor-launcher";
    btn.type = "button";
    btn.textContent = label;

    const drawer = document.createElement("aside");
    drawer.id = "isf-page-mentor-drawer";
    drawer.setAttribute("aria-label", label);
    drawer.innerHTML = `
      <div class="isf-pm-head">
        <div>
          <div class="isf-pm-title">${escapeHtml(label)}</div>
          <div class="isf-pm-sub">Focused on ${escapeHtml(mode)} context</div>
        </div>
        <button type="button" class="isf-pm-close" id="isf-pm-close-btn">Close</button>
      </div>
      <div class="isf-pm-presets" id="isf-pm-presets"></div>
      <div class="isf-pm-log" id="isf-pm-log">
        <div class="isf-pm-msg mentor">
          <strong>${escapeHtml(label)}</strong> ready for <strong>${escapeHtml(mode)}</strong>. Ask a question or pick a prompt above using the current item on this page.
        </div>
      </div>
      <form class="isf-pm-form" id="isf-pm-form">
        <input class="isf-pm-input" id="isf-pm-input" type="text" placeholder="Ask ${escapeHtml(label)}..." autocomplete="off" required />
        <button class="isf-pm-send" type="submit">Ask</button>
      </form>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(drawer);

    const logEl = drawer.querySelector("#isf-pm-log");
    const presetsEl = drawer.querySelector("#isf-pm-presets");
    const formEl = drawer.querySelector("#isf-pm-form");
    const inputEl = drawer.querySelector("#isf-pm-input");
    const history = [];

    function setOpen(open) {
      drawer.classList.toggle("open", Boolean(open));
      if (open) setTimeout(() => inputEl.focus(), 50);
    }

    btn.addEventListener("click", () => setOpen(!drawer.classList.contains("open")));
    drawer.querySelector("#isf-pm-close-btn").addEventListener("click", () => setOpen(false));

    function appendBubble(role, htmlOrText, isHtml = false) {
      const div = document.createElement("div");
      div.className = "isf-pm-msg " + role;
      if (isHtml) div.innerHTML = htmlOrText;
      else div.textContent = htmlOrText;
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
      return div;
    }

    async function sendPrompt(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      appendBubble("user", clean, false);
      inputEl.value = "";
      const thinkingEl = appendBubble("mentor", "Thinking...", false);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: clean,
            history,
            sampleText: String(getContext() || "").slice(0, 3500),
            mode,
            language: "auto"
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Mentor request failed.");
        const reply = String(data.reply || "").trim();
        thinkingEl.innerHTML = formatReply(reply);
        history.push({ role: "user", text: clean }, { role: "model", text: reply });
      } catch (err) {
        thinkingEl.textContent = err.message || "Could not reach Mentor.";
      }
    }

    presets.forEach((p) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "isf-pm-chip";
      chip.textContent = p;
      chip.addEventListener("click", () => {
        setOpen(true);
        sendPrompt(p);
      });
      presetsEl.appendChild(chip);
    });

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      sendPrompt(inputEl.value);
    });
  }

  window.ISFPageMentor = { mountPageMentor };
})();
