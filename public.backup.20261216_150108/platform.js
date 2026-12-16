async function handlePostComment({ author, type, text, section }) {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      author: author || "Student",
      kind: type || "Feedback",
      message: text,
      scope: section || "general",
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to save comment");
  }

  const data = await res.json();
  const raw = data.comment || data;
  return {
    ...raw,
    replies: Array.isArray(raw.replies) ? raw.replies : [],
  };
}

(function () {
  const CATEGORY_META = {
    articles: {
      key: 'articles',
      label: 'Articles',
      subtitle: 'Long-form essays & deep-dive written pieces',
      href: '/articles',
      accent: '#b45309',
      bgSoft: '#fef3c7',
      border: '#f59e0b',
      badgeText: '#78350f'
    },
    reading: {
      key: 'reading',
      label: 'Reading',
      subtitle: 'Comprehension passages, clauses & inference',
      href: '/reading-writing',
      accent: '#1d4ed8',
      bgSoft: '#dbeafe',
      border: '#3b82f6',
      badgeText: '#1e3a8a'
    },
    writing: {
      key: 'writing',
      label: 'Writing',
      subtitle: 'Prompts, argument structure & sharp revisions',
      href: '/reading-writing#writing-lab',
      accent: '#047857',
      bgSoft: '#d1fae5',
      border: '#10b981',
      badgeText: '#064e3b'
    },
    speaking: {
      key: 'speaking',
      label: 'Speaking / Spoken',
      subtitle: 'Conversational cadence, idioms & audio drills',
      href: '/speaking-guide',
      accent: '#c2410c',
      bgSoft: '#ffedd5',
      border: '#f97316',
      badgeText: '#7c2d12'
    },
    mentor: {
      key: 'mentor',
      label: 'Mentor',
      subtitle: '1-on-1 style coaching, feedback & study strategy',
      href: '/mentor',
      accent: '#6d28d9',
      bgSoft: '#ede9fe',
      border: '#8b5cf6',
      badgeText: '#4c1d95'
    }
  };

  const TOKEN_KEY = 'isf_admin_token';

  function getAdminToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function setAdminToken(token) {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  }

  async function verifyAdminToken(token) {
    if (!token) return false;
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ token })
      });
      if (!res.ok) return false;
      const data = await res.json();
      return Boolean(data && data.isAdmin);
    } catch {
      return false;
    }
  }

  function injectPlatformStyles() {
    if (document.getElementById('isf-platform-css')) return;
    const style = document.createElement('style');
    style.id = 'isf-platform-css';
    style.textContent = `
      .isf-cat-strip {
        max-width: 1120px;
        margin: 14px auto 0;
        padding: 0 20px;
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 10px;
      }
      @media (max-width: 900px) {
        .isf-cat-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 520px) {
        .isf-cat-strip { grid-template-columns: 1fr; }
      }
      .isf-cat-pill {
        display: flex;
        flex-direction: column;
        gap: 2px;
        text-decoration: none;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--cat-border, #dde3ec);
        background: var(--cat-bg, #ffffff);
        color: #111827;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .isf-cat-pill:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
      }
      .isf-cat-pill strong {
        font-size: 0.85rem;
        color: var(--cat-text, #111827);
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .isf-cat-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: var(--cat-accent, #111827);
        flex-shrink: 0;
      }
      .isf-cat-pill span.isf-cat-sub {
        font-size: 0.74rem;
        color: #4b5563;
        line-height: 1.3;
      }
      .isf-admin-panel {
        max-width: 1120px;
        margin: 24px auto;
        padding: 20px;
        background: #ffffff;
        border: 2px solid #111827;
        border-radius: 14px;
      }
      .isf-admin-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-top: 12px;
      }
      @media (max-width: 720px) {
        .isf-admin-grid { grid-template-columns: 1fr; }
      }
      .isf-feedback-section {
        max-width: 1120px;
        margin: 28px auto 72px;
        padding: 22px;
        background: #ffffff;
        border: 1px solid #dde3ec;
        border-radius: 14px;
      }
      .isf-comment-item {
        padding: 12px 14px;
        border-radius: 10px;
        background: #f4f6fa;
        border: 1px solid #e2e8f0;
        margin-top: 10px;
      }
      .isf-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: grid;
        place-items: center;
        z-index: 100;
        padding: 16px;
      }
      .isf-modal-card {
        width: 100%;
        max-width: 400px;
        background: #ffffff;
        border-radius: 14px;
        padding: 20px;
        border: 1px solid #dde3ec;
      }
    `;
    document.head.appendChild(style);
  }

  function renderCategoryStrip(containerId, activeKey) {
    injectPlatformStyles();
    const el = document.getElementById(containerId);
    if (!el) return;
    el.className = 'isf-cat-strip';
    el.innerHTML = Object.values(CATEGORY_META).map((c) => {
      const isActive = c.key === activeKey;
      return `
        <a href="${c.href}" class="isf-cat-pill" style="
          --cat-accent:${c.accent};
          --cat-bg:${isActive ? c.bgSoft : '#ffffff'};
          --cat-border:${isActive ? c.border : '#dde3ec'};
          --cat-text:${c.badgeText};
          ${isActive ? 'box-shadow: 0 0 0 2px ' + c.border + '33;' : ''}
        ">
          <strong><i class="isf-cat-dot"></i>${c.label}</strong>
          <span class="isf-cat-sub">${c.subtitle}</span>
        </a>
      `;
    }).join('');
  }

  function mountAdminStudio(options) {
    const {
      hostId = 'admin-studio-host',
      defaultCategory = 'articles',
      onPublished = null
    } = options || {};

    injectPlatformStyles();
    const host = document.getElementById(hostId);
    if (!host) return;

    let isAdmin = false;

    function openLoginModal() {
      const existing = document.getElementById('isf-login-modal');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'isf-login-modal';
      backdrop.className = 'isf-modal-backdrop';
      backdrop.innerHTML = `
        <div class="isf-modal-card">
          <h3 style="margin:0 0 6px; font-size:1.05rem;">Editor Sign In</h3>
          <p style="margin:0 0 12px; font-size:0.84rem; color:#5b6577;">
            Exclusive access for Ismatullayev Firdavs (ismatullayevfirdavs).
          </p>
          <input id="isf-token-input" type="password" placeholder="Enter ADMIN_TOKEN" style="width:100%; padding:9px 11px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:10px;" />
          <div style="display:flex; gap:8px; justify-content:flex-end;">
            <button type="button" id="isf-cancel-login" style="padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; cursor:pointer;">Cancel</button>
            <button type="button" id="isf-submit-login" style="padding:8px 14px; border-radius:8px; border:none; background:#111827; color:#ffffff; font-weight:600; cursor:pointer;">Unlock Editor</button>
          </div>
          <div id="isf-login-err" style="margin-top:8px; font-size:0.8rem; color:#b91c1c;"></div>
        </div>
      `;
      document.body.appendChild(backdrop);

      document.getElementById('isf-cancel-login').onclick = () => backdrop.remove();
      document.getElementById('isf-submit-login').onclick = async () => {
        const val = document.getElementById('isf-token-input').value.trim();
        const ok = await verifyAdminToken(val);
        if (!ok) {
          document.getElementById('isf-login-err').textContent = 'Invalid admin token.';
          return;
        }
        setAdminToken(val);
        isAdmin = true;
        backdrop.remove();
        render();
      };
    }

    async function render() {
      const saved = getAdminToken();
      if (saved && !isAdmin) {
        isAdmin = await verifyAdminToken(saved);
        if (!isAdmin) setAdminToken('');
      }

      if (!isAdmin) {
        host.innerHTML = '';
        return;
      }

      host.innerHTML = `
        <section class="isf-admin-panel" aria-label="Editorial Auto-Publish Studio">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <span style="font-size:0.72rem; font-weight:800; background:#111827; color:#ffffff; padding:3px 8px; border-radius:6px;">ADMIN · AUTO-PUBLISH</span>
              <h2 style="margin:6px 0 2px; font-size:1.1rem;">Editorial Publisher — ismatullayevfirdavs</h2>
              <div style="font-size:0.82rem; color:#5b6577;">Published entries go live immediately with zero manual approval queue.</div>
            </div>
            <button type="button" id="isf-lock-btn" style="padding:7px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; font-weight:600; cursor:pointer;">Lock Studio</button>
          </div>

          <div class="isf-admin-grid">
            <select id="isf-post-cat" style="padding:9px 11px; border:1px solid #cbd5e1; border-radius:8px;">
              <option value="articles" ${defaultCategory === 'articles' ? 'selected' : ''}>Articles</option>
              <option value="reading" ${defaultCategory === 'reading' ? 'selected' : ''}>Reading</option>
              <option value="writing" ${defaultCategory === 'writing' ? 'selected' : ''}>Writing</option>
              <option value="speaking" ${defaultCategory === 'speaking' ? 'selected' : ''}>Speaking / Spoken</option>
              <option value="mentor" ${defaultCategory === 'mentor' ? 'selected' : ''}>Mentor</option>
            </select>
            <input id="isf-post-title" type="text" placeholder="Title (e.g., Cadence & Stress in Long Turns)" style="padding:9px 11px; border:1px solid #cbd5e1; border-radius:8px;" />
          </div>

          <textarea id="isf-post-body" placeholder="Write the full content, passage, prompt, or coaching note..." style="width:100%; min-height:105px; margin-top:10px; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;"></textarea>

          <div style="display:flex; gap:10px; align-items:center; margin-top:10px; flex-wrap:wrap;">
            <button type="button" id="isf-autopublish-btn" style="padding:9px 16px; border-radius:8px; border:none; background:#f97316; color:#ffffff; font-weight:700; cursor:pointer;">Auto-Publish Now</button>
            <span id="isf-admin-status" style="font-size:0.84rem; color:#4b5563;"></span>
          </div>
        </section>
      `;

      document.getElementById('isf-lock-btn').onclick = () => {
        setAdminToken('');
        isAdmin = false;
        render();
      };

      document.getElementById('isf-autopublish-btn').onclick = async () => {
        const category = document.getElementById('isf-post-cat').value;
        const title = document.getElementById('isf-post-title').value.trim();
        const body = document.getElementById('isf-post-body').value.trim();
        const statusEl = document.getElementById('isf-admin-status');

        if (!title || !body) {
          statusEl.textContent = 'Enter both a title and content.';
          return;
        }

        statusEl.textContent = 'Auto-publishing...';
        try {
          const res = await fetch('/api/posts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-token': getAdminToken()
            },
            body: JSON.stringify({ category, title, body, published: true })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Publish failed');
          document.getElementById('isf-post-title').value = '';
          document.getElementById('isf-post-body').value = '';
          statusEl.textContent = `Published live under ${CATEGORY_META[category]?.label || category}.`;
          if (typeof onPublished === 'function') onPublished(data.post);
        } catch (err) {
          statusEl.textContent = `Error: ${err.message}`;
        }
      };
    }

    document.querySelectorAll('[data-open-admin-login]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openLoginModal();
      });
    });

    render();
    return {
      isAdmin: () => isAdmin,
      openLogin: openLoginModal,
      getToken: getAdminToken
    };
  }

  async function mountFeedbackSection(options) {
    const {
      hostId = 'feedback-section-host',
      pageScope = 'general'
    } = options || {};

    injectPlatformStyles();
    const host = document.getElementById(hostId);
    if (!host) return;

    host.className = 'isf-feedback-section';
    host.innerHTML = `
      <h2 style="margin:0 0 4px; font-size:1.12rem;">Comments &amp; Learner Feedback</h2>
      <p style="margin:0 0 14px; font-size:0.85rem; color:#5b6577;">
        Share questions, reviews, or study notes on this section (${pageScope}).
      </p>
      <div style="display:grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap:10px; margin-bottom:10px;">
        <input id="isf-fb-name" type="text" placeholder="Your name" style="padding:9px 11px; border:1px solid #dde3ec; border-radius:8px;" />
        <select id="isf-fb-type" style="padding:9px 11px; border:1px solid #dde3ec; border-radius:8px;">
          <option value="Question">Question</option>
          <option value="Review">Review</option>
          <option value="Feedback">Feedback</option>
        </select>
      </div>
      <textarea id="isf-fb-msg" placeholder="Write your comment or feedback..." style="width:100%; min-height:84px; padding:10px 12px; border:1px solid #dde3ec; border-radius:8px; font-family:inherit;"></textarea>
      <div style="display:flex; gap:10px; align-items:center; margin-top:10px;">
        <button type="button" id="isf-fb-submit" style="padding:8px 15px; border-radius:8px; border:none; background:#111827; color:#ffffff; font-weight:600; cursor:pointer;">Post Comment</button>
        <span id="isf-fb-status" style="font-size:0.84rem; color:#5b6577;"></span>
      </div>
      <div id="isf-fb-list" style="margin-top:14px;"></div>
    `;

    const listEl = document.getElementById('isf-fb-list');
    const statusEl = document.getElementById('isf-fb-status');

    async function loadComments() {
      try {
        const res = await fetch(`/api/feedback?scope=${encodeURIComponent(pageScope)}`);
        const data = await res.json();
        const items = Array.isArray(data.comments) ? data.comments : [];
        if (!items.length) {
          listEl.innerHTML = `<div style="font-size:0.85rem; color:#64748b;">No comments yet on this section. Start the thread above.</div>`;
          return;
        }
        listEl.innerHTML = items.map((c) => `
          <div class="isf-comment-item">
            <div style="display:flex; justify-content:space-between; gap:8px; font-size:0.82rem; font-weight:700;">
              <span>${escapeHtml(c.author || 'Learner')} · <span style="color:#2563eb;">${escapeHtml(c.kind || 'Feedback')}</span></span>
              <span style="color:#64748b; font-weight:500;">${escapeHtml((c.created_at || '').slice(0, 10))}</span>
            </div>
            <div style="margin-top:5px; font-size:0.9rem; color:#1e293b;">${escapeHtml(c.message || '')}</div>
          </div>
        `).join('');
      } catch {
        listEl.innerHTML = `<div style="font-size:0.85rem; color:#64748b;">Comments will appear here once connected.</div>`;
      }
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    document.getElementById('isf-fb-submit').onclick = async () => {
      const author = document.getElementById('isf-fb-name').value.trim() || 'Learner';
      const kind = document.getElementById('isf-fb-type').value;
      const message = document.getElementById('isf-fb-msg').value.trim();
      if (!message) {
        statusEl.textContent = 'Please write a message first.';
        return;
      }
      statusEl.textContent = 'Posting...';
      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope: pageScope, author, kind, message })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not post');
        document.getElementById('isf-fb-msg').value = '';
        statusEl.textContent = 'Posted.';
        await loadComments();
      } catch (err) {
        statusEl.textContent = `Error: ${err.message}`;
      }
    };

    await loadComments();
  }

  
function applyArticlePhotoBackground(options = {}) {
  const {
    imageUrl = "/images/my-bg.jpg",
    overlay = "rgba(254, 243, 199, 0.78)",
    accent = "#b45309",
    softBg = "#fef3c7",
    border = "#f59e0b"
  } = options;

  let styleEl = document.getElementById("isf-article-photo-bg");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "isf-article-photo-bg";
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    body.isf-photo-bg-active {
      background-image: linear-gradient(${overlay}, ${overlay}), url("${imageUrl}");
      background-size: cover;
      background-position: center;
      background-attachment: fixed;
      background-repeat: no-repeat;
    }
    body.isf-photo-bg-active main > section,
    body.isf-photo-bg-active .isf-feedback-section,
    body.isf-photo-bg-active .isf-admin-panel {
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(4px);
    }
    .isf-article-accent-badge {
      display: inline-block;
      background: ${softBg};
      color: ${accent};
      border: 1px solid ${border};
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
    }
  `;

  document.body.classList.add("isf-photo-bg-active");
}

window.ISFPlatform = {
    applyArticlePhotoBackground,
    CATEGORY_META,
    renderCategoryStrip,
    mountAdminStudio,
    mountFeedbackSection,
    getAdminToken
  };
})();
