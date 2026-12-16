(function () {
  const NAV_ITEMS = [
    { label: "Home", href: "/" },
    { label: "Articles", href: "/article-lessons", badge: "NEW" },
    { label: "Reading", href: "/reading-lessons" },
    { label: "Writing", href: "/writing-lessons", badge: "LIVE" },
    { label: "Speaking Practice", href: "/speaking-practice", badge: "LIVE" },
    { label: "Cambridge", href: "/cambridge-dictionary" },
    { label: "Mentor", href: "/mentor-lessons", badge: "GUIDE" }
  ];

  const CENTER_LINKS = [
    { label: "Articles", href: "/article-lessons" },
    { label: "Reading", href: "/reading-lessons" },
    { label: "Writing", href: "/writing-lessons" }
  ];

  const FEATURE_CARDS = [
    {
      badge: "FREE",
      title: "Article Lessons",
      desc: "Dissect essays, vocabulary in context, and clear arguments.",
      cta: "Explore →",
      href: "/article-lessons"
    },
    {
      badge: "FREE",
      title: "Reading Practice",
      desc: "Split-pane passages, evidence mapping, and inference drills.",
      cta: "Start Practice →",
      href: "/reading-lessons"
    },
    {
      badge: "LIVE",
      title: "Speaking & Writing",
      desc: "Task prompts, part drills, and Mentor coaching feedback.",
      cta: "Start Learning →",
      href: "/speaking-practice"
    }
  ];

  const WHATS_NEW = [
    {
      badge: "NEW",
      title: "Article Lessons Explorer",
      desc: "Browse, read, and dissect study articles with instant Mentor breakdown.",
      cta: "Open Articles →",
      href: "/article-lessons"
    },
    {
      badge: "LIVE",
      title: "Speaking Practice & Zoom-Style Live Transcript",
      desc: "Continuous live speech-to-text, Part 1–3 topic drills, and Speaking Mentor coaching.",
      cta: "Open Speaking Practice →",
      href: "/speaking-practice"
    },
    {
      badge: "GUIDE",
      title: "Reading & Writing Desks",
      desc: "Work through passages and prompts with dedicated Reading Mentor and Writing Mentor support.",
      cta: "Open Writing →",
      href: "/writing-lessons"
    }
  ];

  function ensureStyles() {
    if (document.getElementById("isf-ref-theme-css")) return;
    const style = document.createElement("style");
    style.id = "isf-ref-theme-css";
    style.textContent = `
      .isf-menu-admin-box {
        margin: 14px;
        padding: 12px;
        border: 1px solid var(--isf-line, #e2e8f0);
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.72);
      }
      .isf-menu-admin-title {
        font-size: 0.78rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--isf-muted, #64748b);
        margin-bottom: 8px;
      }
      .isf-menu-admin-input {
        width: 100%;
        box-sizing: border-box;
        padding: 7px 10px;
        margin-bottom: 8px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.84rem;
        background: #fff;
        color: #0f172a;
      }
      .isf-menu-admin-btn {
        width: 100%;
        padding: 8px 10px;
        border: none;
        border-radius: 8px;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        background: #0f172a;
        color: #fff;
      }
      .isf-menu-admin-btn.lock {
        background: #e2e8f0;
        color: #0f172a;
      }
      .isf-menu-admin-msg {
        margin-top: 6px;
        font-size: 0.78rem;
        min-height: 16px;
      }
  
      :root {
        --isf-bg: #f4f6fa;
        --isf-surface: #ffffff;
        --isf-surface-2: #f8fafc;
        --isf-ink: #0f172a;
        --isf-muted: #475569;
        --isf-line: #e2e8f0;
        --isf-line-strong: #cbd5e1;
        --isf-blue: #2563eb;
        --isf-blue-soft: #eff6ff;
        --isf-orange: #f97316;
        --isf-orange-hover: #ea580c;
        --isf-emerald-soft: #dcfce7;
        --isf-emerald-ink: #166534;
        --isf-amber-soft: #fef3c7;
        --isf-amber-ink: #b45309;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: var(--isf-bg);
        color: var(--isf-ink);
        font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .isf-ref-topbar {
        position: sticky;
        top: 0;
        z-index: 1200;
        min-height: 60px;
        background: rgba(255, 255, 255, 0.84);
        backdrop-filter: blur(18px) saturate(160%);
        -webkit-backdrop-filter: blur(18px) saturate(160%);
        border-bottom: 1px solid rgba(203, 213, 225, 0.75);
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        padding: 8px 16px;
        gap: 12px;
      }
      .isf-ref-nav-left {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .isf-glass-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 36px;
        padding: 0 13px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.78);
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.85) 0%, rgba(241, 245, 249, 0.65) 100%);
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        color: var(--isf-ink);
        font-weight: 700;
        font-size: 0.84rem;
        cursor: pointer;
        text-decoration: none;
        transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease;
        white-space: nowrap;
      }
      .isf-glass-btn:hover {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(226, 232, 240, 0.78) 100%);
        border-color: rgba(148, 163, 184, 0.65);
      }
      .isf-glass-btn:active { transform: scale(0.96); }
      .isf-ref-center-nav {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        flex-wrap: wrap;
        min-width: 0;
      }
      .isf-ref-center-pill {
        padding: 6px 13px;
        border-radius: 999px;
        color: var(--isf-muted);
        text-decoration: none;
        font-size: 0.84rem;
        font-weight: 700;
        border: 1px solid transparent;
        transition: all 0.14s ease;
        white-space: nowrap;
      }
      .isf-ref-center-pill:hover {
        background: rgba(255, 255, 255, 0.75);
        color: var(--isf-ink);
        border-color: var(--isf-line);
      }
      .isf-ref-center-pill.active {
        background: var(--isf-blue-soft);
        color: var(--isf-blue);
        border-color: #bfdbfe;
      }
      .isf-ref-nav-right {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
      }
      .isf-ref-cta-orange {
        display: inline-flex;
        align-items: center;
        height: 36px;
        padding: 0 14px;
        border-radius: 999px;
        background: linear-gradient(180deg, #fb923c 0%, var(--isf-orange) 100%);
        box-shadow: 0 4px 12px rgba(249, 115, 22, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.45);
        color: #ffffff;
        text-decoration: none;
        font-weight: 700;
        font-size: 0.83rem;
        border: none;
        cursor: pointer;
        white-space: nowrap;
      }
      .isf-ref-cta-orange:hover { background: var(--isf-orange-hover); }
      .isf-ref-drawer-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.35);
        z-index: 1500;
        display: none;
      }
      .isf-ref-drawer-backdrop.open { display: block; }
      .isf-ref-drawer {
        position: fixed;
        top: 0;
        left: 0;
        width: min(290px, 86vw);
        height: 100dvh;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border-right: 1px solid var(--isf-line);
        z-index: 1600;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        display: flex;
        flex-direction: column;
        padding: 16px;
        gap: 8px;
      }
      .isf-ref-drawer.open { transform: translateX(0); }
      .isf-ref-drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--isf-line);
        margin-bottom: 6px;
      }
      .isf-ref-drawer-link {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px;
        border-radius: 10px;
        color: var(--isf-ink);
        text-decoration: none;
        font-weight: 600;
        font-size: 0.92rem;
      }
      .isf-ref-drawer-link:hover, .isf-ref-drawer-link.active {
        background: var(--isf-blue-soft);
        color: var(--isf-blue);
      }
      .isf-ref-pill {
        font-size: 0.68rem;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--isf-emerald-soft);
        color: var(--isf-emerald-ink);
      }
      .isf-ref-pill.amber {
        background: var(--isf-amber-soft);
        color: var(--isf-amber-ink);
      }
      .isf-ref-hero {
        position: relative;
        overflow: hidden;
        background:
          linear-gradient(90deg, #f4f6fa 0%, #f4f6fa 46%, rgba(244, 246, 250, 0.78) 68%, rgba(244, 246, 250, 0.25) 100%),
          linear-gradient(180deg, rgba(244, 246, 250, 0.25) 0%, rgba(244, 246, 250, 0.05) 55%, rgba(244, 246, 250, 0.92) 100%);
        border-bottom: 1px solid var(--isf-line);
      }
      .isf-ref-hero-inner {
        max-width: 1240px;
        margin: 0 auto;
        padding: 36px 20px 32px;
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.85fr);
        gap: 24px;
        align-items: center;
      }
      .isf-ref-kicker {
        font-size: 0.82rem;
        font-weight: 700;
        color: var(--isf-blue);
        margin-bottom: 8px;
      }
      .isf-ref-title {
        margin: 0 0 10px;
        font-size: clamp(1.7rem, 3vw, 2.35rem);
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--isf-ink);
      }
      .isf-ref-sub {
        margin: 0 0 20px;
        color: var(--isf-muted);
        font-size: 0.98rem;
        line-height: 1.55;
        max-width: 56ch;
      }
      .isf-ref-cards-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 22px;
      }
      .isf-ref-card {
        background: var(--isf-surface);
        border: 1px solid var(--isf-line);
        border-radius: 14px;
        padding: 14px;
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      }
      .isf-ref-card-title { margin: 8px 0 4px; font-size: 0.96rem; font-weight: 700; }
      .isf-ref-card-desc { margin: 0 0 10px; font-size: 0.82rem; color: var(--isf-muted); line-height: 1.45; }
      .isf-ref-card-cta {
        display: inline-block;
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid var(--isf-line-strong);
        background: var(--isf-surface-2);
        color: var(--isf-ink);
        text-decoration: none;
        font-size: 0.8rem;
        font-weight: 700;
      }
      .isf-ref-card-cta:hover { border-color: var(--isf-blue); color: var(--isf-blue); background: var(--isf-blue-soft); }
      .isf-ref-news-box {
        background: rgba(255, 255, 255, 0.94);
        border: 1px solid var(--isf-line);
        border-radius: 14px;
        padding: 14px 16px;
        max-width: 720px;
      }
      .isf-ref-news-heading { font-size: 0.86rem; font-weight: 800; margin: 0 0 10px; color: var(--isf-ink); }
      .isf-ref-news-item {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 0;
        border-top: 1px solid var(--isf-line);
        font-size: 0.84rem;
      }
      .isf-ref-news-item:first-of-type { border-top: none; padding-top: 0; }
      .isf-ref-news-item a { color: var(--isf-blue); font-weight: 700; text-decoration: none; white-space: nowrap; }
      .isf-ref-photo-frame {
        justify-self: end;
        width: 100%;
        max-width: 340px;
        aspect-ratio: 4 / 5;
        border-radius: 20px;
        overflow: hidden;
        border: 1px solid var(--isf-line);
        background: linear-gradient(145deg, #e2e8f0, #f8fafc);
        box-shadow: 0 16px 36px rgba(15, 23, 42, 0.08);
        position: relative;
      }
      .isf-ref-photo-frame img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .isf-zoom-live-box {
        background: var(--isf-surface);
        border: 1px solid var(--isf-line);
        border-radius: 14px;
        padding: 14px;
        margin-top: 12px;
      }
      .isf-zoom-live-feed {
        max-height: 180px;
        overflow-y: auto;
        background: var(--isf-surface-2);
        border: 1px solid var(--isf-line);
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 0.9rem;
        line-height: 1.5;
      }
      .isf-zoom-interim {
        color: var(--isf-blue);
        font-style: italic;
        margin-top: 6px;
        min-height: 1.2em;
      }
      .isf-ref-footer {
        margin-top: 28px;
        padding: 24px 20px 22px;
        background: #f1f5f9;
        border-top: 1px solid #e2e8f0;
        font-size: 0.8rem;
      }
      .isf-ref-footer-inner {
        max-width: 1120px;
        margin: 0 auto;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
        gap: 14px 20px;
      }
      .isf-ref-footer h4 { margin: 0 0 7px; color: var(--isf-ink); font-size: 0.82rem; font-weight: 700; }
      .isf-ref-footer ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 0.78rem; }
      .isf-ref-footer a { color: var(--isf-muted); text-decoration: none; }
      .isf-ref-footer a:hover { color: var(--isf-blue); }
      @media (max-width: 860px) {
        .isf-ref-topbar { grid-template-columns: auto auto; padding: 8px 12px; }
        .isf-ref-center-nav {
          grid-column: 1 / -1;
          order: 3;
          justify-content: center;
          padding-top: 6px;
          border-top: 1px solid rgba(203, 213, 225, 0.5);
        }
        .isf-ref-hero-inner { grid-template-columns: 1fr; }
        .isf-ref-photo-frame { max-width: 240px; justify-self: start; aspect-ratio: 16 / 10; }
        .isf-ref-cards-row { grid-template-columns: 1fr; }
        .isf-ref-footer-inner { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  function createZoomTranscriber(options = {}) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null;
    let listening = false;
    let autoScroll = true;
    const lines = [];

    const container = document.createElement("div");
    container.className = "isf-zoom-live-box";
    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="isf-ref-pill" id="zoom-live-badge" style="background:#e2e8f0;color:#334155;">LIVE TRANSCRIPT</span>
          <strong style="font-size:0.9rem;">Zoom-Style Live Captions</strong>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="isf-glass-btn" id="zoom-start-btn" style="height:30px;padding:0 11px;font-size:0.78rem;">● Start Live</button>
          <button type="button" class="isf-glass-btn" id="zoom-stop-btn" style="height:30px;padding:0 11px;font-size:0.78rem;" disabled>■ Stop</button>
          <button type="button" class="isf-glass-btn" id="zoom-clear-btn" style="height:30px;padding:0 11px;font-size:0.78rem;">Clear</button>
        </div>
      </div>
      <div class="isf-zoom-live-feed" id="zoom-live-feed">
        <div style="color:var(--isf-muted);">Press <strong>Start Live</strong> and speak—lines appear live with timestamps just like a meeting caption stream.</div>
      </div>
      <div class="isf-zoom-interim" id="zoom-live-interim"></div>
      <div id="zoom-live-status" style="margin-top:6px;font-size:0.78rem;color:var(--isf-muted);"></div>
    `;

    const feedEl = container.querySelector("#zoom-live-feed");
    const interimEl = container.querySelector("#zoom-live-interim");
    const statusEl = container.querySelector("#zoom-live-status");
    const badgeEl = container.querySelector("#zoom-live-badge");
    const startBtn = container.querySelector("#zoom-start-btn");
    const stopBtn = container.querySelector("#zoom-stop-btn");
    const clearBtn = container.querySelector("#zoom-clear-btn");

    feedEl.addEventListener("scroll", () => {
      const nearBottom = feedEl.scrollHeight - feedEl.scrollTop - feedEl.clientHeight < 28;
      autoScroll = nearBottom;
    });

    function renderLines() {
      if (!lines.length) {
        feedEl.innerHTML = `<div style="color:var(--isf-muted);">No finalized lines yet.</div>`;
        return;
      }
      feedEl.innerHTML = lines
        .map((item) => `<div style="margin-bottom:6px;"><span style="color:#64748b;font-size:0.76rem;font-weight:700;margin-right:6px;">[${item.time}]</span><span>${escapeHtml(item.text)}</span></div>`)
        .join("");
      if (autoScroll) {
        feedEl.scrollTop = feedEl.scrollHeight;
      }
    }

    function escapeHtml(s) {
      return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    function syncTargetText() {
      const combined = lines.map((l) => l.text).join(" ").trim();
      if (typeof options.onTranscriptChange === "function") {
        options.onTranscriptChange(combined, lines);
      }
    }

    function start() {
      if (!SpeechRec) {
        statusEl.textContent = "Live SpeechRecognition is not supported in this browser; you can still type or paste text directly.";
        return;
      }
      if (listening) return;
      rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = options.lang || "en-US";

      rec.onstart = () => {
        listening = true;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        badgeEl.textContent = "LIVE • LISTENING";
        badgeEl.style.background = "#dcfce7";
        badgeEl.style.color = "#166534";
        statusEl.textContent = "Listening continuously...";
      };

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const txt = (res[0] && res[0].transcript || "").trim();
          if (!txt) continue;
          if (res.isFinal) {
            const now = new Date();
            const stamp = now.toTimeString().slice(0, 8);
            lines.push({ time: stamp, text: txt });
            renderLines();
            syncTargetText();
          } else {
            interim += (interim ? " " : "") + txt;
          }
        }
        interimEl.textContent = interim ? `Speaking: ${interim}` : "";
      };

      rec.onerror = (e) => {
        statusEl.textContent = `Transcription notice: ${e.error || "speech error"}`;
      };

      rec.onend = () => {
        interimEl.textContent = "";
        if (listening) {
          try { rec.start(); } catch { listening = false; }
        } else {
          startBtn.disabled = false;
          stopBtn.disabled = true;
          badgeEl.textContent = "LIVE TRANSCRIPT";
          badgeEl.style.background = "#e2e8f0";
          badgeEl.style.color = "#334155";
          statusEl.textContent = "Stopped.";
        }
      };

      try { rec.start(); } catch (err) {
        statusEl.textContent = `Could not start microphone: ${err.message || err}`;
      }
    }

    function stop() {
      listening = false;
      startBtn.disabled = false;
      stopBtn.disabled = true;
      interimEl.textContent = "";
      badgeEl.textContent = "LIVE TRANSCRIPT";
      badgeEl.style.background = "#e2e8f0";
      badgeEl.style.color = "#334155";
      if (rec) {
        try { rec.stop(); } catch {}
      }
    }

    startBtn.addEventListener("click", start);
    stopBtn.addEventListener("click", stop);
    clearBtn.addEventListener("click", () => {
      lines.length = 0;
      interimEl.textContent = "";
      renderLines();
      syncTargetText();
    });

    return { element: container, start, stop };
  }

  function mountReferenceChrome(options = {}) {
    ensureStyles();
    if (document.getElementById("isf-ref-topbar")) return;

    const currentPath = window.location.pathname || "/";
    const topbar = document.createElement("header");
    topbar.id = "isf-ref-topbar";
    topbar.className = "isf-ref-topbar";
    topbar.innerHTML = `
      <div class="isf-ref-nav-left">
        <button type="button" class="isf-glass-btn" id="isf-ref-back-btn" aria-label="Go Back">← Back</button>
        <button type="button" class="isf-glass-btn" id="isf-ref-menu-btn" aria-label="Open Menu">☰ Menu</button>
      </div>
      <nav class="isf-ref-center-nav" aria-label="Study Tracks">
        ${CENTER_LINKS.map((n) => {
          const active = currentPath === n.href ? "active" : "";
          return `<a href="${n.href}" class="isf-ref-center-pill ${active}">${n.label}</a>`;
        }).join("")}
      </nav>
      <div class="isf-ref-nav-right">
        <a href="/speaking-practice" class="isf-ref-cta-orange">Speaking Practice</a>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.id = "isf-ref-drawer-backdrop";
    backdrop.className = "isf-ref-drawer-backdrop";

    const drawer = document.createElement("aside");
    drawer.id = "isf-ref-drawer";
    drawer.className = "isf-ref-drawer";
    drawer.setAttribute("aria-label", "Navigation Menu");
    drawer.innerHTML = `
      <div class="isf-ref-drawer-head">
        <div>
          <div style="font-weight:800;font-size:0.98rem;">Menu</div>
          <div style="font-size:0.76rem;color:var(--isf-muted);">Study tracks &amp; Mentor</div>
        </div>
        <span class="isf-menu-user" style="display:inline-flex;align-items:center;gap:8px;padding:4px 10px 4px 5px;border-radius:999px;background:rgba(30,41,59,0.72);border:1px solid rgba(148,163,184,0.35);margin-left:auto;margin-right:8px;">
            <img src="/avatar-firdavs.jpg" alt="Firdavs" width="26" height="26" style="width:26px;height:26px;border-radius:50%;object-fit:cover;object-position:50% 25%;display:block;flex-shrink:0;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
            <span aria-hidden="true" style="display:none;width:26px;height:26px;border-radius:50%;align-items:center;justify-content:center;font-size:12px;font-weight:700;background:#0f172a;color:#f8fafc;flex-shrink:0;">F</span>
            <span style="font-size:0.86rem;font-weight:700;color:#f8fafc;white-space:nowrap;">Firdavs</span>
          </span>
          <button type="button" class="isf-glass-btn" id="isf-ref-drawer-close" style="height:30px;padding:0 10px;">✕</button>
      </div>
      ${NAV_ITEMS.map((n) => {
        const active = currentPath === n.href ? "active" : "";
        const badgeHtml = n.badge
          ? `<span class="isf-ref-pill ${n.badge === "NEW" ? "amber" : ""}">${n.badge}</span>`
          : "";
        return `<a href="${n.href}" class="isf-ref-drawer-link ${active}"><span>${n.label}</span>${badgeHtml}</a>`;
      }).join("")}
      <div class="isf-menu-admin-box" id="isf-menu-admin-box">
        <div class="isf-menu-admin-title" id="isf-menu-admin-status">Editorial Access</div>
        <div id="isf-menu-admin-form">
          <input type="text" id="isf-menu-admin-user" class="isf-menu-admin-input" placeholder="Username" autocomplete="username" />
          <input type="password" id="isf-menu-admin-pass" class="isf-menu-admin-input" placeholder="Password" autocomplete="current-password" />
          <button type="button" id="isf-menu-admin-login" class="isf-menu-admin-btn">Unlock Editorial</button>
          <div id="isf-menu-passcode-box" style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.25);display:flex;flex-direction:column;gap:6px;">
            <label for="isf-menu-passcode-input" style="font-size:11px;font-weight:700;letter-spacing:0.04em;opacity:0.8;">USER PASSCODE</label>
            <div style="display:flex;gap:6px;">
              <input type="password" id="isf-menu-passcode-input" placeholder="Enter passcode" autocomplete="off" style="flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.45);font-size:12px;" />
              <button type="button" id="isf-menu-passcode-btn" style="padding:6px 10px;border-radius:6px;border:1px solid rgba(148,163,184,0.45);font-size:12px;font-weight:600;cursor:pointer;">Unlock</button>
            </div>
            <div id="isf-menu-passcode-status" style="font-size:11px;opacity:0.8;"></div>
          </div>
          <div id="isf-menu-2fa-box" style="margin-top:8px;padding-top:8px;border-top:1px dashed rgba(148,163,184,0.3);display:flex;flex-direction:column;gap:6px;">
            <button type="button" id="isf-menu-2fa-toggle" style="padding:5px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;font-weight:600;cursor:pointer;text-align:left;">2FA & Passcode Rotation</button>
            <div id="isf-menu-2fa-panel" style="display:none;flex-direction:column;gap:6px;font-size:11px;">
              <div style="display:flex;gap:4px;">
                <input type="text" id="isf-menu-2fa-secret" placeholder="2FA Secret (Base32)" autocomplete="off" style="flex:1;min-width:0;padding:5px 6px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;" />
                <button type="button" id="isf-menu-2fa-gen" style="padding:5px 7px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;cursor:pointer;">Gen</button>
              </div>
              <input type="text" id="isf-menu-2fa-pin" placeholder="Optional 2nd Backup PIN" autocomplete="off" style="padding:5px 6px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;" />
              <button type="button" id="isf-menu-2fa-save" style="padding:5px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.45);font-size:11px;font-weight:600;cursor:pointer;">Save 2FA Setup</button>
              <div style="padding-top:4px;border-top:1px solid rgba(148,163,184,0.2);display:flex;flex-direction:column;gap:5px;">
                <input type="text" id="isf-menu-2fa-code" placeholder="6-digit 2FA code (required)" autocomplete="off" style="padding:5px 6px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;" />
                <input type="text" id="isf-menu-new-passcode" placeholder="New universal passcode" autocomplete="off" style="padding:5px 6px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;" />
                <input type="text" id="isf-menu-one-time-code" placeholder="Optional one-time user code" autocomplete="off" style="padding:5px 6px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);font-size:11px;" />
                <button type="button" id="isf-menu-rotate-btn" style="padding:5px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.45);font-size:11px;font-weight:600;cursor:pointer;">Verify 2FA & Update</button>
              </div>
              <div id="isf-menu-2fa-meta" style="opacity:0.85;word-break:break-word;"></div>
            </div>
          </div>
        </div>
        <div id="isf-menu-admin-active" style="display:none;">
          <button type="button" id="isf-menu-admin-lock" class="isf-menu-admin-btn lock">Lock Editorial</button>
        </div>
        <div id="isf-menu-admin-msg" class="isf-menu-admin-msg"></div>
      </div>
      <div class="isf-menu-admin-box" id="isf-app-updates-box">
        <div class="isf-menu-admin-title">App &amp; Updates</div>
        <div id="isf-app-platform-note" style="font-size:0.78rem;margin-bottom:8px;line-height:1.4;"></div>
        <div id="isf-app-version-info" style="font-size:0.76rem;opacity:0.85;margin-bottom:8px;">Build: v1.0.0 (code 1)</div>
        <div id="isf-app-apk-actions" style="display:flex;flex-direction:column;gap:6px;">
          <a id="isf-app-download-apk" href="/student-analyzer.apk" download="student-analyzer.apk" class="isf-menu-admin-btn" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box;">Download Android APK</a>
          <button type="button" id="isf-app-check-update" class="isf-menu-admin-btn lock">Check for Updates</button>
        </div>
        <div id="isf-app-update-msg" class="isf-menu-admin-msg"></div>
      </div>
    `;

    const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent || "") ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const platformNote = drawer.querySelector("#isf-app-platform-note");
    const apkActions = drawer.querySelector("#isf-app-apk-actions");
    const versionInfo = drawer.querySelector("#isf-app-version-info");
    const checkBtn = drawer.querySelector("#isf-app-check-update");
    const updateMsg = drawer.querySelector("#isf-app-update-msg");

    if (isAppleMobile) {
      if (apkActions) apkActions.style.display = "none";
      if (platformNote) platformNote.textContent = "iPhone/iOS detected: use the web app directly here. Android APK downloads are hidden on iOS.";
    } else if (platformNote) {
      platformNote.textContent = "Download the Android APK or check for new app releases.";
    }

    if (checkBtn) {
      checkBtn.addEventListener("click", async () => {
        if (updateMsg) updateMsg.textContent = "Checking release info...";
        try {
          const res = await fetch("/app-version.json?t=" + Date.now(), { cache: "no-store" });
          if (!res.ok) throw new Error("HTTP " + res.status);
          const data = await res.json();
          if (versionInfo && data.versionName && data.versionCode != null) {
            versionInfo.textContent = "Latest: v" + data.versionName + " (code " + data.versionCode + ")";
          }
          if (updateMsg) {
            updateMsg.textContent = isAppleMobile
              ? "Web app is up to date on iOS (v" + (data.versionName || "1.0.0") + ")."
              : (data.notes || "Latest APK ready at /student-analyzer.apk");
          }
        } catch (_) {
          if (updateMsg) updateMsg.textContent = "Using current release v1.0.0 (code 1).";
        }
      });
    }

    document.body.prepend(drawer);
    document.body.prepend(backdrop);
    document.body.prepend(topbar);

    topbar.querySelector("#isf-ref-back-btn").addEventListener("click", () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "/";
      }
    });

    const setDrawer = (open) => {
      drawer.classList.toggle("open", Boolean(open));
      backdrop.classList.toggle("open", Boolean(open));
    };
    topbar.querySelector("#isf-ref-menu-btn").addEventListener("click", () => setDrawer(true));
    drawer.querySelector("#isf-ref-drawer-close").addEventListener("click", () => setDrawer(false));

    const ADMIN_USER = "fneut0";
    const ADMIN_PASS = "fmature0505";
    const ADMIN_SESSION_KEY = "isf_editorial_unlocked";

    const syncEditorialVisibility = (unlocked) => {
      document.documentElement.dataset.isfEditorial = unlocked ? "1" : "0";
      document.querySelectorAll("[data-admin-only], .admin-only, .editorial-only, .editor-controls").forEach((el) => {
        el.style.display = unlocked ? "" : "none";
      });
      const formEl = drawer.querySelector("#isf-menu-admin-form");
      const activeEl = drawer.querySelector("#isf-menu-admin-active");
      const statusEl = drawer.querySelector("#isf-menu-admin-status");
      if (formEl && activeEl && statusEl) {
        formEl.style.display = unlocked ? "none" : "block";
        activeEl.style.display = unlocked ? "block" : "none";
        statusEl.textContent = unlocked ? "Editorial Access (Unlocked)" : "Editorial Access";
      }
      window.dispatchEvent(new CustomEvent("isf-admin-state-change", { detail: { isAdmin: unlocked } }));
    };

    const initialUnlocked = (() => {
      try { return localStorage.getItem(ADMIN_SESSION_KEY) === "1"; } catch (_) { return false; }
    })();
    syncEditorialVisibility(initialUnlocked);

    const loginBtn = drawer.querySelector("#isf-menu-admin-login");
    const lockBtn = drawer.querySelector("#isf-menu-admin-lock");
    const msgEl = drawer.querySelector("#isf-menu-admin-msg");

    if (loginBtn) {
      loginBtn.addEventListener("click", async () => {
        const u = (drawer.querySelector("#isf-menu-admin-user")?.value || "").trim();
        const p = drawer.querySelector("#isf-menu-admin-pass")?.value || "";
        if (u === ADMIN_USER && p === ADMIN_PASS) {
          try {
            localStorage.setItem(ADMIN_SESSION_KEY, "1");
            localStorage.setItem("isf_admin_token", p);
            localStorage.setItem("isf_editor_token", p);
          } catch (_) {}
          try {
            await fetch("/api/auth/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-admin-token": p },
              body: JSON.stringify({ username: u, password: p, token: p })
            });
          } catch (_) {}
          if (msgEl) {
            msgEl.style.color = "#15803d";
            msgEl.textContent = "Unlocked.";
          }
          syncEditorialVisibility(true);
        } else {
          if (msgEl) {
            msgEl.style.color = "#dc2626";
            msgEl.textContent = "Invalid credentials.";
          }
        }
      });
    }

    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        try {
          localStorage.removeItem(ADMIN_SESSION_KEY);
          localStorage.removeItem("isf_admin_token");
          localStorage.removeItem("isf_editor_token");
        } catch (_) {}
        const uInput = drawer.querySelector("#isf-menu-admin-user");
        const pInput = drawer.querySelector("#isf-menu-admin-pass");
        if (uInput) uInput.value = "";
        if (pInput) pInput.value = "";
        if (msgEl) {
          msgEl.style.color = "#475569";
          msgEl.textContent = "Locked.";
        }
        syncEditorialVisibility(false);
      });
    }
    backdrop.addEventListener("click", () => setDrawer(false));

    if (options.includeHero) {
      const hero = document.createElement("section");
      hero.className = "isf-ref-hero";
      hero.innerHTML = `
        <div class="isf-ref-hero-inner">
          <div>
            <div class="isf-ref-kicker">Expert-guided study tracks, lessons &amp; Mentor feedback</div>
            <h1 class="isf-ref-title">Language Dissection Studio</h1>
            <p class="isf-ref-sub">
              Practice reading, writing, speaking, and article dissection in one clean workspace with dedicated Mentor guidance on every track.
            </p>
            <div class="isf-ref-cards-row">
              ${FEATURE_CARDS.map((c) => `
                <div class="isf-ref-card">
                  <span class="isf-ref-pill ${c.badge === "FREE" ? "amber" : ""}">${c.badge}</span>
                  <h2 class="isf-ref-card-title">${c.title}</h2>
                  <p class="isf-ref-card-desc">${c.desc}</p>
                  <a href="${c.href}" class="isf-ref-card-cta">${c.cta}</a>
                </div>
              `).join("")}
            </div>
            <div class="isf-ref-news-box">
              <div class="isf-ref-news-heading">What's New</div>
              ${WHATS_NEW.map((w) => `
                <div class="isf-ref-news-item">
                  <div>
                    <span class="isf-ref-pill ${w.badge === "NEW" ? "amber" : ""}" style="margin-right:6px;">${w.badge}</span>
                    <strong>${w.title}</strong> — <span style="color:var(--isf-muted);">${w.desc}</span>
                  </div>
                  <a href="${w.href}">${w.cta}</a>
                </div>
              `).join("")}
            </div>
          </div>
          </div>
        <div style="max-width:1120px;margin:18px auto 0;padding:12px 20px 0;border-top:1px solid rgba(148,163,184,0.22);font-size:0.74rem;color:#64748b;">© 2026 ISF Firdavs's. All rights reserved.</div>
      `;
      topbar.insertAdjacentElement("afterend", hero);
    }

    if (options.includeFooter !== false) {
      const footer = document.createElement("footer");
      footer.className = "isf-ref-footer";
      footer.innerHTML = `
        <div class="isf-ref-footer-inner">
          <div>
            <h4>Navigation</h4>
            <ul>
              <li><a href="/">Home</a></li>
              <li><a href="/article-lessons">Articles</a></li>
              <li><a href="/reading-lessons">Reading</a></li>
              <li><a href="/writing-lessons">Writing</a></li>
              <li><a href="/speaking-practice">Speaking Practice</a></li>
              <li><a href="/cambridge-dictionary">Cambridge</a></li>
            </ul>
          </div>
          <div>
            <h4>Study &amp; Mentor</h4>
            <ul>
              <li><a href="/mentor-lessons">Mentor Coaching</a></li>
              <li><a href="/article-lessons">Articles Explorer</a></li>
              <li><a href="/reading-lessons">Reading Explorer</a></li>
              <li><a href="/writing-lessons">Writing Desk</a></li>
            </ul>
          </div>
          <div>
            <h4>Workspace</h4>
            <ul>
              <li><a href="/speaking-practice">Speaking Topics</a></li>
              <li><a href="/mentor-lessons#feedback">Feedback &amp; Notes</a></li>
            </ul>
          </div>
          <div>
            <h4>Socials</h4>
            <ul>
              <li><a href="https://t.me/fn3ut0" target="_blank" rel="noopener noreferrer">Telegram</a></li>
              <li><a href="https://www.reddit.com/user/No-Comparison-9536/" target="_blank" rel="noopener noreferrer">Reddit</a></li>
            </ul>
          </div>
        </div>
      `;
      document.body.appendChild(footer);
    }
  }

  window.ISFRefTheme = { mountReferenceChrome, createZoomTranscriber };
})();


    (function initMenuUserPasscode() {
      const input = document.getElementById("isf-menu-passcode-input");
      const btn = document.getElementById("isf-menu-passcode-btn");
      const status = document.getElementById("isf-menu-passcode-status");
      if (!input || !btn || !status) return;

      function activeEmail() {
        try {
          if (window.DeviceAuth && typeof window.DeviceAuth.getCurrentUser === "function") {
            const u = window.DeviceAuth.getCurrentUser();
            if (u && u.email) return String(u.email).trim().toLowerCase();
          }
        } catch (_) {}
        try {
          const e = window.localStorage.getItem("ldc_active_email_v1");
          if (e && e.trim()) return e.trim().toLowerCase();
        } catch (_) {}
        return "guest-device@local";
      }

      function refreshPasscodeStatus(msg = "") {
        if (msg) {
          status.textContent = msg;
          return;
        }
        if (!window.DeviceAccess) {
          status.textContent = "";
          return;
        }
        const ent = window.DeviceAccess.getEntitlement(activeEmail());
        status.textContent = ent && ent.fullAccess ? "Full access unlocked on this device." : "12h limits active unless unlocked.";
      }

      function ensureDeviceAccessThen(fn) {
        if (window.DeviceAccess) return fn();
        const s = document.createElement("script");
        s.src = "/device-entitlement.js";
        s.onload = () => {
          refreshPasscodeStatus();
          fn();
        };
        document.head.appendChild(s);
      }

      btn.addEventListener("click", () => {
        ensureDeviceAccessThen(() => {
          if (!window.DeviceAccess) return;
          try {
            window.DeviceAccess.redeemBypassCode(activeEmail(), input.value);
            input.value = "";
            refreshPasscodeStatus("Full access unlocked on this device.");
          } catch (err) {
            refreshPasscodeStatus(err.message || "Invalid passcode.");
          }
        });
      });

      refreshPasscodeStatus();
    })();


    (function initMenuTwoFaManager() {
      const toggleBtn = document.getElementById("isf-menu-2fa-toggle");
      const panel = document.getElementById("isf-menu-2fa-panel");
      const secretInput = document.getElementById("isf-menu-2fa-secret");
      const genBtn = document.getElementById("isf-menu-2fa-gen");
      const pinInput = document.getElementById("isf-menu-2fa-pin");
      const saveBtn = document.getElementById("isf-menu-2fa-save");
      const codeInput = document.getElementById("isf-menu-2fa-code");
      const newPassInput = document.getElementById("isf-menu-new-passcode");
      const otcInput = document.getElementById("isf-menu-one-time-code");
      const rotateBtn = document.getElementById("isf-menu-rotate-btn");
      const metaEl = document.getElementById("isf-menu-2fa-meta");
      if (!toggleBtn || !panel || !metaEl) return;

      function withDeviceAccess(cb) {
        if (window.DeviceAccess) return cb();
        const s = document.createElement("script");
        s.src = "/device-entitlement.js";
        s.onload = () => cb();
        document.head.appendChild(s);
      }

      function renderMeta(msg = "") {
        withDeviceAccess(() => {
          if (!window.DeviceAccess || !window.DeviceAccess.getTwoFaStatus) return;
          const st = window.DeviceAccess.getTwoFaStatus();
          if (secretInput && st.secret && !secretInput.value) secretInput.value = st.secret;
          const otcCount = (st.activeOneTimeCodes || []).length;
          const parts = [
            st.configured ? "2FA: Active" : "2FA: Not set yet",
            st.activePasscode ? "Passcode: Set" : "Passcode: Default",
            "Active 1-time codes: " + otcCount,
          ];
          if (msg) parts.push(msg);
          metaEl.textContent = parts.join(" · ");
        });
      }

      toggleBtn.addEventListener("click", () => {
        const open = panel.style.display === "flex";
        panel.style.display = open ? "none" : "flex";
        renderMeta();
      });

      if (genBtn && secretInput) {
        genBtn.addEventListener("click", () => {
          const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
          let s = "";
          for (let i = 0; i < 20; i++) s += chars[Math.floor(Math.random() * chars.length)];
          secretInput.value = s;
        });
      }

      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          withDeviceAccess(() => {
            try {
              window.DeviceAccess.setupTwoFa({
                secret: secretInput ? secretInput.value : "",
                backupPin: pinInput ? pinInput.value : "",
              });
              if (pinInput) pinInput.value = "";
              renderMeta("Saved 2FA config.");
            } catch (err) {
              renderMeta(err.message || "2FA setup error.");
            }
          });
        });
      }

      if (rotateBtn) {
        rotateBtn.addEventListener("click", async () => {
          withDeviceAccess(async () => {
            try {
              await window.DeviceAccess.rotatePasscodeWith2FA({
                twoFaCode: codeInput ? codeInput.value : "",
                newPasscode: newPassInput ? newPassInput.value : "",
                oneTimeCode: otcInput ? otcInput.value : "",
              });
              if (codeInput) codeInput.value = "";
              if (newPassInput) newPassInput.value = "";
              if (otcInput) otcInput.value = "";
              renderMeta("Updated after 2FA.");
            } catch (err) {
              renderMeta(err.message || "2FA check failed.");
            }
          });
        });
      }

      renderMeta();
    })();

// UI Language Switcher (EN default, RU, DE, UZ) - UI labels only
(function initUiLanguageSwitcher() {
  const STORAGE_KEY = "ui_lang";
  const SUPPORTED = ["en", "ru", "de", "uz"];
  const UI_STRINGS = {
    en: {
      Home: "Home",
      Articles: "Articles",
      Reading: "Reading",
      Writing: "Writing",
      "Speaking Practice": "Speaking Practice",
      Cambridge: "Cambridge",
      Mentor: "Mentor"
    },
    ru: {
      Home: "Главная",
      Articles: "Статьи",
      Reading: "Чтение",
      Writing: "Письмо",
      "Speaking Practice": "Разговорная практика",
      Cambridge: "Кембридж",
      Mentor: "Наставник"
    },
    de: {
      Home: "Startseite",
      Articles: "Artikel",
      Reading: "Lesen",
      Writing: "Schreiben",
      "Speaking Practice": "Sprechtraining",
      Cambridge: "Cambridge",
      Mentor: "Mentor"
    },
    uz: {
      Home: "Bosh sahifa",
      Articles: "Maqolalar",
      Reading: "O'qish",
      Writing: "Yozish",
      "Speaking Practice": "Og'zaki mashq",
      Cambridge: "Kembrij",
      Mentor: "Mentor"
    }
  };

  function getLang() {
    try {
      const saved = (localStorage.getItem(STORAGE_KEY) || "en").toLowerCase();
      return SUPPORTED.includes(saved) ? saved : "en";
    } catch (_) {
      return "en";
    }
  }

  function applyUiLanguage(lang) {
    const active = SUPPORTED.includes(lang) ? lang : "en";
    const dict = UI_STRINGS[active] || UI_STRINGS.en;
    document.querySelectorAll("nav a, .nav-link, .hub-nav a").forEach((el) => {
      if (!el.dataset.enLabel) {
        el.dataset.enLabel = (el.textContent || "").trim();
      }
      const base = el.dataset.enLabel;
      if (dict[base]) {
        el.textContent = dict[base];
      }
    });
    const sel = document.getElementById("ui-lang-select");
    if (sel) sel.value = active;
  }

  const POS_KEY = "ui_lang_pos";

  function clampPosition(left, top, el) {
    const pad = 8;
    const rect = el.getBoundingClientRect();
    const w = rect.width || 92;
    const h = rect.height || 34;
    const maxLeft = Math.max(pad, window.innerWidth - w - pad);
    const maxTop = Math.max(pad, window.innerHeight - h - pad);
    return {
      left: Math.min(Math.max(pad, left), maxLeft),
      top: Math.min(Math.max(pad, top), maxTop)
    };
  }

  function setSmoothCoords(el, left, top) {
    el.style.left = "0px";
    el.style.top = "0px";
    el.style.right = "auto";
    el.style.bottom = "auto";
    el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
  }

  function applySavedOrDefaultPosition(el) {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.left === "number" && typeof parsed?.top === "number") {
          const pos = clampPosition(parsed.left, parsed.top, el);
          setSmoothCoords(el, pos.left, pos.top);
          return;
        }
      }
    } catch (_) {}
  }

  function enableDraggable(el) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let baseLeft = 0;
    let baseTop = 0;
    let currentLeft = 0;
    let currentTop = 0;
    let suppressNextChange = false;

    function onMove(e) {
      if (!dragging) return;
      const clientX = e.touches && e.touches.length ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches && e.touches.length ? e.touches[0].clientY : e.clientY;
      const dx = clientX - startX;
      const dy = clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        el.style.transition = "none";
        el.style.cursor = "grabbing";
        el.style.touchAction = "none";
      }
      if (e.cancelable) e.preventDefault();
      const clamped = clampPosition(baseLeft + dx, baseTop + dy, el);
      currentLeft = clamped.left;
      currentTop = clamped.top;
      setSmoothCoords(el, currentLeft, currentTop);
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      el.style.cursor = "grab";
      el.style.touchAction = "auto";
      window.removeEventListener("pointermove", onMove, { passive: false });
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      window.removeEventListener("touchmove", onMove, { passive: false });
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);

      if (moved) {
        const finalPos = clampPosition(currentLeft, currentTop, el);
        setSmoothCoords(el, finalPos.left, finalPos.top);
        try {
          localStorage.setItem(POS_KEY, JSON.stringify(finalPos));
        } catch (_) {}
        suppressNextChange = true;
        setTimeout(() => {
          suppressNextChange = false;
        }, 140);
      }
    }

    function onStart(e) {
      if (e.type === "pointerdown" && e.pointerType === "mouse" && e.button !== 0) return;
      const rect = el.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = e.touches && e.touches.length ? e.touches[0].clientX : e.clientX;
      startY = e.touches && e.touches.length ? e.touches[0].clientY : e.clientY;
      baseLeft = rect.left;
      baseTop = rect.top;
      currentLeft = baseLeft;
      currentTop = baseTop;
      el.style.transition = "none";
      setSmoothCoords(el, baseLeft, baseTop);

      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
      window.addEventListener("touchmove", onMove, { passive: false });
      window.addEventListener("touchend", onEnd);
      window.addEventListener("touchcancel", onEnd);
    }

    el.addEventListener("pointerdown", onStart);
    el.addEventListener("touchstart", onStart, { passive: true });

    el.addEventListener(
      "change",
      (e) => {
        if (suppressNextChange) {
          e.stopImmediatePropagation();
          suppressNextChange = false;
        }
      },
      true
    );

    window.addEventListener("resize", () => {
      if (el.style.transform && el.style.transform.includes("translate3d")) {
        const m = el.style.transform.match(/translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px/);
        if (m) {
          const pos = clampPosition(parseFloat(m[1]), parseFloat(m[2]), el);
          setSmoothCoords(el, pos.left, pos.top);
        }
      }
    });
  }

  function mountSwitcher() {
    if (document.getElementById("ui-lang-select")) return;
    const select = document.createElement("select");
    select.id = "ui-lang-select";
    select.setAttribute("aria-label", "Interface language");
    select.title = "Drag smoothly · Tap or click to change UI language";
    select.style.cssText =
      "position:fixed;right:14px;bottom:14px;z-index:9999;padding:6px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.45);background:#0f172a;color:#f8fafc;font-size:12px;font-weight:600;cursor:grab;box-shadow:0 4px 12px rgba(0,0,0,0.2);user-select:none;-webkit-user-select:none;will-change:transform;transition:none;";

    [
      { val: "en", label: "EN (Main)" },
      { val: "ru", label: "RU" },
      { val: "de", label: "DE" },
      { val: "uz", label: "UZ" }
    ].forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.val;
      option.textContent = opt.label;
      select.appendChild(option);
    });

    select.value = getLang();
    select.addEventListener("change", () => {
      const chosen = select.value;
      try { localStorage.setItem(STORAGE_KEY, chosen); } catch (_) {}
      applyUiLanguage(chosen);
    });

    document.body.appendChild(select);
    applySavedOrDefaultPosition(select);
    enableDraggable(select);
    applyUiLanguage(select.value);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSwitcher);
  } else {
    mountSwitcher();
  }
})();
