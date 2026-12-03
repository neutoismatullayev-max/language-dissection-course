(function () {
  const TRACKS = [
    { id: "articles", label: "Articles", sub: "Long-form essays & deep-dive written pieces", href: "/article-lessons", color: "#d97706", bg: "#fffbeb", border: "#fcd34d" },
    { id: "reading", label: "Reading", sub: "Comprehension passages, clauses & inference", href: "/reading-lessons", color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" },
    { id: "writing", label: "Writing", sub: "Prompts, argument structure & sharp revisions", href: "/writing-lessons", color: "#059669", bg: "#ecfdf5", border: "#a7f3d0" },
    { id: "speaking", label: "Speaking / Spoken", sub: "Conversational cadence, idioms & audio drills", href: "/speaking-lessons", color: "#7c3aed", bg: "#f5f3ff", border: "#ddd6fe" },
    { id: "mentor", label: "Mentor", sub: "1-on-1 style coaching, feedback & study strategy", href: "/mentor-lessons", color: "#0d9488", bg: "#f0fdfa", border: "#99f6e4" }
  ];

  const WHATS_NEW = [
    { badge: "NEW", badgeBg: "#fef3c7", badgeColor: "#b45309", title: "Interactive Article & Text Dissection", desc: "Click vocabulary terms for definitions, Cambridge & YouGlish pronunciation, and voice playback.", cta: "Explore Articles →", href: "/article-lessons" },
    { badge: "LIVE", badgeBg: "#dbeafe", badgeColor: "#1d4ed8", title: "Reading, Writing & Speaking Tracks", desc: "Filter lessons by topic, band level, and sort order across every study track.", cta: "Start Practice →", href: "/writing-lessons" },
    { badge: "GUIDE", badgeBg: "#d1fae5", badgeColor: "#047857", title: "Mentor Notes & Feedback Replies", desc: "Leave questions or feedback on lessons and view mentor replies in one thread.", cta: "Open Mentor →", href: "/mentor-lessons" }
  ];

  const DEFAULT_LESSONS = [
    {
      id: "history-of-chocolate",
      track: "articles",
      category: "History",
      level: "Bands 6.5–7.5",
      title: "History of Chocolate",
      summary: "Trace cacao's cultural shift from ceremonial beverage to global commodity with guided vocabulary notes.",
      cta: "Start Reading →",
      image: "https://images.unsplash.com/photo-1511381939415-e44015466834?auto=format&fit=crop&w=900&q=80",
      href: "/article-lessons?lesson=history-of-chocolate"
    },
    {
      id: "two-sets-of-dna",
      track: "articles",
      category: "Science",
      level: "Bands 5–6",
      title: "Murder victim had two sets of DNA",
      summary: "Examine genetics terminology, passive reporting clauses, and precision argument verbs.",
      cta: "Start Reading →",
      image: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80",
      href: "/article-lessons?lesson=two-sets-of-dna"
    },
    {
      id: "good-heavens-views",
      track: "articles",
      category: "Environment",
      level: "Bands 6–7",
      title: "Good heavens! Views",
      summary: "Analyze descriptive imagery, stance markers, and environmental discourse.",
      cta: "Start Reading →",
      image: "https://images.unsplash.com/photo-1517783999520-f068d7431a60?auto=format&fit=crop&w=900&q=80",
      href: "/article-lessons?lesson=good-heavens-views"
    },
    {
      id: "argument-precision-lab",
      track: "writing",
      category: "Writing",
      level: "Bands 7–8",
      title: "Precision Verbs, Hedging & Paragraph Unity",
      summary: "Sharpen claim-support-concession structure and revise stiff phrasing into natural academic prose.",
      cta: "Start Writing →",
      image: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80",
      href: "/writing-lessons"
    },
    {
      id: "inference-and-clauses",
      track: "reading",
      category: "Reading",
      level: "Bands 6–7.5",
      title: "Complex Clauses & True/False/Not Given Logic",
      summary: "Spot qualifying modifiers, contrast shifts, and exact textual evidence under time pressure.",
      cta: "Start Reading →",
      image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80",
      href: "/reading-lessons"
    },
    {
      id: "spoken-cadence-idioms",
      track: "speaking",
      category: "Speaking",
      level: "Bands 6.5–8",
      title: "Natural Stress, Connected Speech & Idiomatic Framing",
      summary: "Practice fluent Part 1–3 responses, self-correction, and real-speaker pronunciation checks.",
      cta: "Start Learning →",
      image: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=900&q=80",
      href: "/speaking-lessons"
    }
  ];

  function injectStyles() {
    if (document.getElementById("isf-complete-site-css")) return;
    const style = document.createElement("style");
    style.id = "isf-complete-site-css";
    style.textContent = `
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; }
      .isf-app { min-height: 100vh; display: flex; flex-direction: column; background: #f8fafc; }
      .isf-topbar { position: sticky; top: 0; z-index: 60; background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .isf-topbar-side { display: flex; align-items: center; gap: 10px; }
      .isf-topbar-brand { font-size: 1.05rem; font-weight: 700; color: #0f172a; text-decoration: none; letter-spacing: -0.01em; }
      .isf-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; font-size: 0.86rem; font-weight: 600; text-decoration: none; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
      .isf-btn:hover { background: #f1f5f9; }
      .isf-btn-accent { background: #ea580c; border-color: #ea580c; color: #ffffff; }
      .isf-btn-accent:hover { background: #c2410c; }
      .isf-backdrop { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); z-index: 80; }
      .isf-backdrop.open { display: block; }
      .isf-drawer { position: fixed; top: 0; left: 0; bottom: 0; width: 290px; background: #ffffff; border-right: 1px solid #e2e8f0; z-index: 90; padding: 20px; transform: translateX(-100%); transition: transform 0.2s ease; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; }
      .isf-drawer.open { transform: translateX(0); }
      .isf-drawer-title { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin: 12px 0 4px 10px; }
      .isf-drawer a { padding: 10px 12px; border-radius: 8px; color: #0f172a; text-decoration: none; font-weight: 600; font-size: 0.92rem; }
      .isf-drawer a:hover, .isf-drawer a.active { background: #eff6ff; color: #1d4ed8; }
      .isf-main { flex: 1; max-width: 1140px; width: 100%; margin: 0 auto; padding: 20px 20px 56px; }
      .isf-editor-strip { display: flex; justify-content: flex-end; margin-bottom: 10px; }
      .isf-hero { display: grid; grid-template-columns: 1.42fr 0.78fr; gap: 24px; align-items: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; margin-bottom: 18px; overflow: hidden; }
      .isf-cred-pill { display: inline-flex; align-items: center; gap: 6px; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; padding: 4px 10px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; margin-bottom: 10px; }
      .isf-hero-h1 { margin: 0 0 8px; font-size: 1.55rem; font-weight: 800; color: #0f172a; line-height: 1.25; }
      .isf-hero-p { margin: 0 0 18px; color: #475569; font-size: 0.94rem; line-height: 1.5; }
      .isf-quick-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
      .isf-quick-card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; background: #ffffff; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; }
      .isf-quick-card h3 { margin: 0 0 4px; font-size: 0.94rem; font-weight: 700; }
      .isf-quick-card p { margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.4; }
      .isf-quick-card a { color: #0284c7; font-size: 0.85rem; font-weight: 700; text-decoration: none; }
      .isf-quick-card a:hover { text-decoration: underline; }
      .isf-news { border-top: 1px solid #e2e8f0; padding-top: 14px; }
      .isf-news-head { font-size: 0.9rem; font-weight: 700; margin-bottom: 8px; color: #0f172a; }
      .isf-news-item { padding: 9px 0; border-bottom: 1px solid #f1f5f9; }
      .isf-news-item:last-child { border-bottom: none; }
      .isf-news-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 0.88rem; }
      .isf-news-badge { font-size: 0.7rem; font-weight: 700; padding: 2px 7px; border-radius: 6px; }
      .isf-news-desc { font-size: 0.82rem; color: #475569; margin-top: 3px; }
      .isf-news-desc a { color: #0284c7; font-weight: 600; text-decoration: none; margin-left: 4px; }
      .isf-portrait-col { display: flex; justify-content: center; align-items: flex-end; }
      .isf-portrait-img { width: 100%; max-width: 310px; height: 275px; object-fit: cover; object-position: top center; border-radius: 14px; mask-image: linear-gradient(to left, #000 70%, transparent 100%); -webkit-mask-image: linear-gradient(to left, #000 70%, transparent 100%); }
      .isf-tracks { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
      .isf-track { text-align: left; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; cursor: pointer; transition: transform 0.12s ease; }
      .isf-track:hover { transform: translateY(-1px); }
      .isf-track-title { font-size: 0.9rem; font-weight: 700; margin-bottom: 4px; }
      .isf-track-sub { font-size: 0.75rem; color: #64748b; line-height: 1.35; }
      .isf-filters { display: flex; flex-wrap: wrap; gap: 10px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; margin-bottom: 12px; }
      .isf-select { padding: 7px 12px; border-radius: 8px; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; font-size: 0.88rem; cursor: pointer; }
      .isf-count { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; font-size: 0.88rem; font-weight: 600; color: #334155; margin-bottom: 18px; }
      .isf-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
      .isf-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
      .isf-card-img-wrap { position: relative; height: 220px; background: #e2e8f0; }
      .isf-card-img-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .isf-card-cat { position: absolute; top: 12px; left: 12px; background: rgba(15, 23, 42, 0.8); color: #ffffff; font-size: 0.74rem; font-weight: 600; padding: 4px 10px; border-radius: 999px; }
      .isf-card-body { padding: 18px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
      .isf-card-title { margin: 0; font-size: 1.12rem; font-weight: 700; color: #0f172a; }
      .isf-card-summary { margin: 0; font-size: 0.85rem; color: #475569; line-height: 1.45; }
      .isf-card-level { display: inline-block; width: fit-content; background: #1e293b; color: #ffffff; font-size: 0.74rem; font-weight: 600; padding: 3px 9px; border-radius: 6px; }
      .isf-card-btn { margin-top: auto; width: 100%; text-align: center; padding: 10px 14px; border-radius: 8px; background: #0284c7; color: #ffffff; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: none; cursor: pointer; }
      .isf-card-btn:hover { background: #0369a1; }
      .isf-footer { background: #eef2f6; border-top: 1px solid #cbd5e1; padding: 36px 24px 20px; margin-top: auto; }
      .isf-footer-grid { max-width: 1140px; margin: 0 auto; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
      .isf-footer h4 { margin: 0 0 10px; font-size: 0.9rem; color: #0f172a; }
      .isf-footer ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 7px; font-size: 0.85rem; }
      .isf-footer a { color: #334155; text-decoration: none; }
      .isf-footer a:hover { text-decoration: underline; }
      .isf-footer-bottom { max-width: 1140px; margin: 24px auto 0; padding-top: 14px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; font-size: 0.8rem; color: #64748b; }
      @media (max-width: 900px) {
        .isf-hero, .isf-cards, .isf-footer-grid { grid-template-columns: 1fr; }
        .isf-tracks, .isf-quick-cards { grid-template-columns: 1fr 1fr; }
      }
      @media (max-width: 560px) {
        .isf-tracks, .isf-quick-cards { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  function renderHeaderAndDrawer() {
    const currentPath = window.location.pathname || "/";
    const links = [
      { label: "Menu / Main Hub", href: "/" },
      { label: "Articles", href: "/article-lessons" },
      { label: "Reading", href: "/reading-lessons" },
      { label: "Writing", href: "/writing-lessons" },
      { label: "Speaking / Spoken", href: "/speaking-lessons" },
      { label: "Mentor", href: "/mentor-lessons" },
      { label: "Words", href: "/words" },
      { label: "Editor", href: "/editor" }
    ];
    return `
      <div class="isf-backdrop" id="isf-backdrop"></div>
      <aside class="isf-drawer" id="isf-drawer" aria-label="Site Menu">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>Menu</strong>
          <button type="button" class="isf-btn" id="isf-drawer-close">✕</button>
        </div>
        <div class="isf-drawer-title">Main &amp; Tracks</div>
        ${links.slice(0, 6).map((l) => `<a href="${l.href}" class="${currentPath === l.href ? "active" : ""}">${l.label}</a>`).join("")}
        <div class="isf-drawer-title">Tools &amp; Studio</div>
        ${links.slice(6).map((l) => `<a href="${l.href}" class="${currentPath === l.href ? "active" : ""}">${l.label}</a>`).join("")}
      </aside>
      <header class="isf-topbar">
        <div class="isf-topbar-side">
          <button type="button" class="isf-btn" id="isf-menu-toggle">☰ Menu</button>
        </div>
        <a href="/" class="isf-topbar-brand">Ismatullayev Firdavs</a>
        <div class="isf-topbar-side">
          <a href="/words" class="isf-btn">Words</a>
          <a href="/mentor-lessons" class="isf-btn isf-btn-accent">Mentor</a>
        </div>
      </header>
    `;
  }

  function renderFooter() {
    return `
      <footer class="isf-footer">
        <div class="isf-footer-grid">
          <div>
            <h4>Navigation</h4>
            <ul>
              <li><a href="/">Menu (Main Page)</a></li>
              <li><a href="/article-lessons">Article Lessons</a></li>
              <li><a href="/reading-lessons">Reading Lessons</a></li>
              <li><a href="/writing-lessons">Writing Lessons</a></li>
              <li><a href="/speaking-lessons">Speaking / Spoken</a></li>
            </ul>
          </div>
          <div>
            <h4>Study &amp; Dissection</h4>
            <ul>
              <li><a href="/words">Vocabulary &amp; Terms</a></li>
              <li><a href="/mentor-lessons">Mentor Coaching</a></li>
              <li><a href="/editor">Editor Studio</a></li>
            </ul>
          </div>
          <div>
            <h4>Community &amp; Feedback</h4>
            <ul>
              <li><a href="/mentor-lessons#feedback">Send Feedback &amp; Questions</a></li>
              <li><a href="/article-lessons">Browse All Essays</a></li>
            </ul>
          </div>
        </div>
        <div class="isf-footer-bottom">
          <span>Ismatullayev Firdavs — isf-dissection.vercel.app</span>
          <span>© 2026 All rights reserved</span>
        </div>
      </footer>
    `;
  }

  function attachDrawerEvents() {
    const drawer = document.getElementById("isf-drawer");
    const backdrop = document.getElementById("isf-backdrop");
    const open = () => {
      if (drawer) drawer.classList.add("open");
      if (backdrop) backdrop.classList.add("open");
    };
    const close = () => {
      if (drawer) drawer.classList.remove("open");
      if (backdrop) backdrop.classList.remove("open");
    };
    const toggleBtn = document.getElementById("isf-menu-toggle");
    const closeBtn = document.getElementById("isf-drawer-close");
    if (toggleBtn) toggleBtn.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", close);
    if (backdrop) backdrop.addEventListener("click", close);
  }

  async function loadLessons() {
    try {
      const res = await fetch("/api/lessons");
      if (!res.ok) return null;
      const data = await res.json();
      const rawList = Array.isArray(data) ? data : (data.lessons || data.posts || []);
      if (!Array.isArray(rawList) || !rawList.length) return null;
      return rawList.map((item, idx) => ({
        id: item.id || `lesson-${idx}`,
        track: String(item.track || item.section || "articles").toLowerCase(),
        category: item.category || item.topic || "General",
        level: item.level || item.band || "Bands 6–7",
        title: item.title || "Untitled Lesson",
        summary: item.summary || item.excerpt || "Structured text dissection, vocabulary notes, and guided practice.",
        cta: item.cta || "Start Reading →",
        image: item.image || item.coverImage || "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80",
        href: item.href || `/article-lessons?lesson=${encodeURIComponent(item.id || idx)}`
      }));
    } catch (_) {
      return null;
    }
  }


  const ADMIN_TOKEN_STORAGE_KEY = "isf_admin_token";

  function getAdminToken() {
    try {
      return localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function setAdminToken(tok) {
    try {
      if (tok) localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, tok.trim());
      else localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch (_) {}
  }

  async function fetchCmsBlocks(pageSlug = "home") {
    try {
      const res = await fetch("/api/cms/" + encodeURIComponent(pageSlug));
      if (!res.ok) return {};
      const data = await res.json();
      const map = {};
      for (const b of (data.blocks || [])) {
        map[b.page_slug + ":" + b.section_key] = b;
      }
      return map;
    } catch (_) {
      return {};
    }
  }

  async function saveCmsBlock(pageSlug, sectionKey, patch) {
    const token = getAdminToken();
    const res = await fetch("/api/cms/" + encodeURIComponent(pageSlug) + "/" + encodeURIComponent(sectionKey), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-token": token
      },
      body: JSON.stringify(patch)
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error || "Failed to save CMS block");
    return out.block;
  }

  function openCmsEditorModal(pageSlug, sectionKey, currentBlock, onSaved) {
    const existing = document.getElementById("isf-cms-modal");
    if (existing) existing.remove();

    const modal = document.createElement("div");
    modal.id = "isf-cms-modal";
    modal.style.cssText = "position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;padding:16px;";
    const payloadStr = JSON.stringify((currentBlock && currentBlock.payload_json) || {}, null, 2);
    const safeTitle = String((currentBlock && currentBlock.title) || "").replace(/"/g, "&quot;");
    const safeSub = String((currentBlock && currentBlock.subtitle) || "").replace(/"/g, "&quot;");

    modal.innerHTML = `
      <div style="background:#ffffff;color:#0f172a;border-radius:12px;max-width:640px;width:100%;padding:20px;box-shadow:0 20px 45px rgba(0,0,0,0.25);display:grid;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>Edit CMS Block — ${pageSlug} / ${sectionKey}</strong>
          <button type="button" id="isf-cms-close" class="isf-btn">✕</button>
        </div>
        <label style="font-size:0.8rem;font-weight:600;">Admin Token
          <input id="isf-cms-token" type="password" value="${getAdminToken()}" placeholder="Enter ADMIN_TOKEN" style="width:100%;margin-top:4px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />
        </label>
        <label style="font-size:0.8rem;font-weight:600;">Title
          <input id="isf-cms-title" type="text" value="${safeTitle}" style="width:100%;margin-top:4px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />
        </label>
        <label style="font-size:0.8rem;font-weight:600;">Subtitle
          <input id="isf-cms-subtitle" type="text" value="${safeSub}" style="width:100%;margin-top:4px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;" />
        </label>
        <label style="font-size:0.8rem;font-weight:600;">Payload JSON
          <textarea id="isf-cms-payload" rows="9" style="width:100%;margin-top:4px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:monospace;font-size:0.8rem;">${payloadStr}</textarea>
        </label>
        <div id="isf-cms-err" style="color:#dc2626;font-size:0.82rem;min-height:18px;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="isf-cms-cancel" class="isf-btn">Cancel</button>
          <button type="button" id="isf-cms-save" class="isf-btn isf-btn-accent">Save to Postgres</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    const closeModal = () => modal.remove();
    modal.querySelector("#isf-cms-close").addEventListener("click", closeModal);
    modal.querySelector("#isf-cms-cancel").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

    modal.querySelector("#isf-cms-save").addEventListener("click", async () => {
      const errEl = modal.querySelector("#isf-cms-err");
      errEl.textContent = "";
      try {
        const tok = modal.querySelector("#isf-cms-token").value.trim();
        setAdminToken(tok);
        const parsedPayload = JSON.parse(modal.querySelector("#isf-cms-payload").value || "{}");
        const saved = await saveCmsBlock(pageSlug, sectionKey, {
          title: modal.querySelector("#isf-cms-title").value,
          subtitle: modal.querySelector("#isf-cms-subtitle").value,
          payload_json: parsedPayload
        });
        closeModal();
        if (typeof onSaved === "function") onSaved(saved);
      } catch (err) {
        errEl.textContent = err.message || "Save failed";
      }
    });
  }

  function renderHub(targetSelector = "#app", opts = {}) {
    injectStyles();
    const host = document.querySelector(targetSelector) || document.body;
    const portraitUrl = opts.portraitUrl || "/images/firdavs-portrait.jpg";
    const showHero = opts.showHero !== false;

    let activeTrack = opts.defaultTrack || "articles";
    let catFilter = "all";
    let lvlFilter = "all";
    let sortMode = "newest";
    let items = [...DEFAULT_LESSONS];

    host.innerHTML = `
      <div class="isf-app">
        ${renderHeaderAndDrawer()}
        <main class="isf-main">
          <div class="isf-editor-strip">
            <a href="/editor" class="isf-btn" style="padding:4px 10px;font-size:0.78rem;">Editor</a>
            <button type="button" id="isf-cms-edit-home" class="isf-btn" style="padding:4px 10px;font-size:0.78rem;margin-left:6px;">Edit Hero</button>
            <button type="button" id="isf-cms-edit-news" class="isf-btn" style="padding:4px 10px;font-size:0.78rem;margin-left:6px;">Edit What's New</button>
            <button type="button" id="isf-cms-edit-header" class="isf-btn" style="padding:4px 10px;font-size:0.78rem;margin-left:6px;">Edit Header</button>
          </div>

          ${showHero ? `
            <section class="isf-hero">
              <div>
                <span class="isf-cred-pill">Text Dissection &amp; Structured Study</span>
                <h1 class="isf-hero-h1">Language Dissection, Lessons &amp; Coaching</h1>
                <p class="isf-hero-p">Deep-dive articles, reading passages, writing breakdowns, spoken drills, and mentor feedback in one place.</p>

                <div class="isf-quick-cards">
                  <div class="isf-quick-card">
                    <div>
                      <h3>Article Lessons</h3>
                      <p>Build vocabulary &amp; reading depth with interactive dissection.</p>
                    </div>
                    <a href="/article-lessons">Explore →</a>
                  </div>
                  <div class="isf-quick-card">
                    <div>
                      <h3>Reading &amp; Writing</h3>
                      <p>Analyze arguments, clause logic, and revision techniques.</p>
                    </div>
                    <a href="/writing-lessons">Start Practice →</a>
                  </div>
                  <div class="isf-quick-card">
                    <div>
                      <h3>Speaking &amp; Mentor</h3>
                      <p>Drill spoken cadence, real-speech pronunciation, and study plans.</p>
                    </div>
                    <a href="/speaking-lessons">Start Learning →</a>
                  </div>
                </div>

                <div class="isf-news">
                  <div class="isf-news-head">✦ What's New</div>
                  ${WHATS_NEW.map((n) => `
                    <div class="isf-news-item">
                      <div class="isf-news-top">
                        <span class="isf-news-badge" style="background:${n.badgeBg};color:${n.badgeColor};">${n.badge}</span>
                        <strong>${n.title}</strong>
                      </div>
                      <div class="isf-news-desc">${n.desc}<a href="${n.href}">${n.cta}</a></div>
                    </div>
                  `).join("")}
                </div>
              </div>

              <div class="isf-portrait-col">
                <img src="${portraitUrl}" alt="Ismatullayev Firdavs" class="isf-portrait-img" onerror="this.style.display='none';" />
              </div>
            </section>
          ` : ""}

          <nav class="isf-tracks" id="isf-tracks" aria-label="Study Tracks"></nav>

          <div class="isf-filters">
            <select id="isf-cat" class="isf-select" aria-label="Category">
              <option value="all">All Categories</option>
              <option value="History">History</option>
              <option value="Science">Science</option>
              <option value="Environment">Environment</option>
              <option value="Writing">Writing</option>
              <option value="Reading">Reading</option>
              <option value="Speaking">Speaking</option>
            </select>
            <select id="isf-lvl" class="isf-select" aria-label="Level">
              <option value="all">All Levels</option>
              <option value="Bands 5–6">Bands 5–6</option>
              <option value="Bands 6–7">Bands 6–7</option>
              <option value="Bands 6.5–7.5">Bands 6.5–7.5</option>
              <option value="Bands 6.5–8">Bands 6.5–8</option>
              <option value="Bands 7–8">Bands 7–8</option>
            </select>
            <select id="isf-sort" class="isf-select" aria-label="Sort">
              <option value="newest">Newest...</option>
              <option value="az">Title (A–Z)</option>
            </select>
          </div>

          <div class="isf-count" id="isf-count">6 lessons found</div>
          <section class="isf-cards" id="isf-cards"></section>
        </main>
        ${renderFooter()}
      </div>
    `;

    attachDrawerEvents();

    function paintTracks() {
      const el = document.getElementById("isf-tracks");
      el.innerHTML = TRACKS.map((t) => {
        const active = t.id === activeTrack;
        return `
          <button type="button" class="isf-track" data-track="${t.id}" style="
            background:${active ? t.bg : "#ffffff"};
            border-color:${active ? t.border : "#e2e8f0"};
          ">
            <div class="isf-track-title" style="color:${t.color};">• ${t.label}</div>
            <div class="isf-track-sub">${t.sub}</div>
          </button>
        `;
      }).join("");

      el.querySelectorAll(".isf-track").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTrack = btn.dataset.track;
          paintTracks();
          paintCards();
        });
      });
    }

    function paintCards() {
      const filtered = items.filter((entry) => {
        const trackMatch = activeTrack === "articles" ? true : entry.track === activeTrack;
        const catMatch = catFilter === "all" || entry.category.toLowerCase() === catFilter.toLowerCase();
        const lvlMatch = lvlFilter === "all" || entry.level.toLowerCase() === lvlFilter.toLowerCase();
        return trackMatch && catMatch && lvlMatch;
      });

      if (sortMode === "az") {
        filtered.sort((a, b) => a.title.localeCompare(b.title));
      }

      const noun = activeTrack === "articles" ? "articles / lessons" : `${activeTrack} lessons`;
      document.getElementById("isf-count").textContent = `${filtered.length} ${noun} found`;

      const grid = document.getElementById("isf-cards");
      if (!filtered.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;text-align:center;color:#64748b;">No lessons match your current filter selection.</div>`;
        return;
      }

      grid.innerHTML = filtered.map((entry) => `
        <article class="isf-card">
          <div class="isf-card-img-wrap">
            <img src="${entry.image}" alt="${entry.title}" loading="lazy" />
            <span class="isf-card-cat">${entry.category}</span>
          </div>
          <div class="isf-card-body">
            <h3 class="isf-card-title">${entry.title}</h3>
            <p class="isf-card-summary">${entry.summary}</p>
            <span class="isf-card-level">${entry.level}</span>
            <a href="${entry.href}" class="isf-card-btn">${entry.cta || "Start Reading →"}</a>
          </div>
        </article>
      `).join("");
    }

    document.getElementById("isf-cat").addEventListener("change", (e) => {
      catFilter = e.target.value;
      paintCards();
    });
    document.getElementById("isf-lvl").addEventListener("change", (e) => {
      lvlFilter = e.target.value;
      paintCards();
    });
    document.getElementById("isf-sort").addEventListener("change", (e) => {
      sortMode = e.target.value;
      paintCards();
    });

    paintTracks();
    paintCards();

    fetchCmsBlocks("home").then((blocks) => {
      const heroBlock = blocks["home:hero"];
      if (heroBlock) {
        const h1 = host.querySelector(".isf-hero-h1");
        const hp = host.querySelector(".isf-hero-p");
        const pill = host.querySelector(".isf-cred-pill");
        if (heroBlock.title && h1) h1.textContent = heroBlock.title;
        if (heroBlock.subtitle && hp) hp.textContent = heroBlock.subtitle;
        if (heroBlock.payload_json && heroBlock.payload_json.pill && pill) pill.textContent = heroBlock.payload_json.pill;
      }
      const newsBlock = blocks["home:whats_new"];
      if (newsBlock && Array.isArray(newsBlock.payload_json && newsBlock.payload_json.items)) {
        const newsBox = host.querySelector(".isf-news");
        if (newsBox) {
          const headText = newsBlock.title || "✦ What's New";
          newsBox.innerHTML = '<div class="isf-news-head">' + headText + '</div>' + newsBlock.payload_json.items.map((n) => (
            '<div class="isf-news-item">' +
              '<div class="isf-news-top">' +
                '<span class="isf-news-badge" style="background:' + (n.badgeBg || "#fef3c7") + ';color:' + (n.badgeColor || "#b45309") + ';">' + (n.badge || "NEW") + '</span>' +
                '<strong>' + (n.title || "") + '</strong>' +
              '</div>' +
              '<div class="isf-news-desc">' + (n.desc || "") + '<a href="' + (n.href || "/article-lessons") + '">' + (n.cta || "Explore →") + '</a></div>' +
            '</div>'
          )).join("");
        }
      }
      const brandBlock = blocks["global:header"];
      if (brandBlock && brandBlock.title) {
        const brandEl = document.querySelector(".isf-topbar-brand");
        if (brandEl) brandEl.textContent = brandBlock.title;
      }

      const editHeroBtn = document.getElementById("isf-cms-edit-home");
      if (editHeroBtn) {
        editHeroBtn.addEventListener("click", () => {
          openCmsEditorModal("home", "hero", heroBlock || {
            title: "Language Dissection, Lessons & Coaching",
            subtitle: "Deep-dive articles, reading passages, writing breakdowns, spoken drills, and mentor feedback in one place.",
            payload_json: { pill: "Text Dissection & Structured Study" }
          }, () => renderHub(targetSelector, opts));
        });
      }
      const editNewsBtn = document.getElementById("isf-cms-edit-news");
      if (editNewsBtn) {
        editNewsBtn.addEventListener("click", () => {
          openCmsEditorModal("home", "whats_new", newsBlock || {
            title: "✦ What's New",
            subtitle: "",
            payload_json: { items: WHATS_NEW }
          }, () => renderHub(targetSelector, opts));
        });
      }
      const editHeaderBtn = document.getElementById("isf-cms-edit-header");
      if (editHeaderBtn) {
        editHeaderBtn.addEventListener("click", () => {
          openCmsEditorModal("global", "header", brandBlock || {
            title: "Ismatullayev Firdavs",
            subtitle: "",
            payload_json: {}
          }, () => renderHub(targetSelector, opts));
        });
      }
    });
  

    loadLessons().then((apiItems) => {
      if (apiItems && apiItems.length) {
        items = apiItems;
        paintCards();
      }
    });
  }

  window.ISFHubLayout = { renderHub, renderHeaderAndDrawer, renderFooter, attachDrawerEvents, injectStyles, fetchCmsBlocks, saveCmsBlock, openCmsEditorModal };
})();
