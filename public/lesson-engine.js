(function () {
  const THEMES = {
    articles: {
      key: 'articles',
      label: 'Articles',
      route: '/article-lessons',
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      softBg: '#eff6ff',
      softBorder: '#bfdbfe',
      badgeText: '#1e3a8a',
      tagline: 'Long-form written passages, vocabulary in context & deep analysis'
    },
    reading: {
      key: 'reading',
      label: 'Reading',
      route: '/reading-lessons',
      primary: '#059669',
      primaryHover: '#047857',
      softBg: '#ecfdf5',
      softBorder: '#a7f3d0',
      badgeText: '#064e3b',
      tagline: 'Comprehension passages, inference checks & evidence-based practice'
    },
    writing: {
      key: 'writing',
      label: 'Writing',
      route: '/writing-lessons',
      primary: '#d97706',
      primaryHover: '#b45309',
      softBg: '#fffbeb',
      softBorder: '#fde68a',
      badgeText: '#78350f',
      tagline: 'Task prompts, structured model responses & live revision practice'
    },
    speaking: {
      key: 'speaking',
      label: 'Speaking / Spoken',
      route: '/speaking-lessons',
      primary: '#7c3aed',
      primaryHover: '#6d28d9',
      softBg: '#f5f3ff',
      softBorder: '#ddd6fe',
      badgeText: '#4c1d95',
      tagline: 'Cue cards, spoken phrasing, pronunciation & read-aloud drills'
    },
    mentor: {
      key: 'mentor',
      label: 'Mentor',
      route: '/mentor-lessons',
      primary: '#0d9488',
      primaryHover: '#0f766e',
      softBg: '#fff1f2',
      softBorder: '#fecdd3',
      badgeText: '#881337',
      tagline: 'Study roadmaps, exam strategy & personal coaching notes'
    }
  };

  const DEFAULT_LESSONS = {
    articles: [
      {
        id: 'art-urban-memory',
        category: 'articles',
        level: 'Bands 6.5–7.5',
        title: 'How Public Libraries Anchor Civic Memory',
        body: 'Across shifting digital eras, neighborhood reading rooms remain rare spaces where strangers gather without commercial pressure. When cities invest in quiet study halls and archival shelves, they preserve a resilient civic commons that sustains lifelong inquiry.',
        vocab: [
          { term: 'civic', pos: 'adj.', def: 'Relating to a city or citizens and their public life.', example: 'Libraries strengthen civic participation across generations.' },
          { term: 'resilient', pos: 'adj.', def: 'Able to withstand pressure or adapt quickly after change.', example: 'A resilient study habit survives busy exam weeks.' },
          { term: 'inquiry', pos: 'noun', def: 'The act of asking questions and investigating ideas deeply.', example: 'Guided reading turns passive skimming into active inquiry.' }
        ],
        testQuestion: 'What core role do reading rooms play according to the passage?',
        testOptions: [
          'They provide a non-commercial public space for shared learning',
          'They replace digital archives completely',
          'They restrict access to certified researchers'
        ],
        testAnswerIndex: 0,
        instructions: '1. Read the passage in the Lesson tab and click any dotted word.\n2. Check comprehension in the Test tab.\n3. Drill definitions in Vocab Quiz or practice phrasing in Writing / Practice.',
        explanations: 'The passage contrasts commercial spaces with public reading rooms that support "lifelong inquiry," making option A the accurate summary.'
      },
      {
        id: 'art-shipping-lanes',
        category: 'articles',
        level: 'Bands 7.0–8.0',
        title: 'Margins of Error in Global Supply Chains',
        body: 'Modern logistics networks optimize for speed and lean inventory, yet razor-thin buffers can magnify small disruptions. Planners who build redundancy into routing and documentation protect operations when weather or port congestion strikes.',
        vocab: [
          { term: 'buffers', pos: 'noun', def: 'Extra time, stock, or capacity kept in reserve against delays.', example: 'Schedule buffers prevent one late pickup from cascading.' },
          { term: 'magnify', pos: 'verb', def: 'Make a small effect or problem appear much larger.', example: 'Unclear status notes magnify dispatch delays.' },
          { term: 'redundancy', pos: 'noun', def: 'Backup routes or secondary options built in for reliability.', example: 'Backup routing adds redundancy during peak freight seasons.' }
        ],
        testQuestion: 'Why do thin buffers create risk in logistics?',
        testOptions: [
          'Minor delays can quickly scale into wider disruptions',
          'Lean inventory eliminates the need for route planning',
          'Documentation slows down every shipment'
        ],
        testAnswerIndex: 0,
        instructions: '1. Scan for cause-and-effect collocations.\n2. Click dotted terms to inspect operational meanings.\n3. Complete the Test and Vocab Quiz tabs.',
        explanations: '"Razor-thin buffers can magnify small disruptions" directly links narrow margins to amplified delays.'
      }
    ],
    reading: [
      {
        id: 'rd-glacial-core',
        category: 'reading',
        level: 'Bands 6.5–8.0',
        title: 'Reading Passage: Air Bubbles in Polar Ice',
        body: 'Deep ice cores trap microscopic pockets of ancient atmosphere as snow compacts over millennia. By analyzing gas ratios inside these sealed inclusions, climate scientists reconstruct past temperature shifts with remarkable precision.',
        vocab: [
          { term: 'compacts', pos: 'verb', def: 'Presses together firmly so particles sit closer.', example: 'Snow compacts into dense firn and glacial ice over time.' },
          { term: 'inclusions', pos: 'noun', def: 'Tiny amounts of foreign matter or gas trapped inside a solid.', example: 'Gas inclusions inside ice cores preserve historical air samples.' },
          { term: 'reconstruct', pos: 'verb', def: 'Build an accurate picture of a past event from evidence.', example: 'Researchers reconstruct past climates from sediment and ice data.' }
        ],
        testQuestion: 'What do trapped air pockets inside ice cores allow scientists to do?',
        testOptions: [
          'Estimate historical atmospheric conditions and climate shifts',
          'Measure current ocean salinity directly in real time',
          'Predict exact daily rainfall six months ahead'
        ],
        testAnswerIndex: 0,
        instructions: '1. Read the passage carefully without rushing.\n2. Click underlined academic verbs/nouns.\n3. Answer the Reading check in the Test tab.',
        explanations: 'Scientists analyze gas ratios in trapped air pockets to reconstruct past temperature shifts—matching the first choice.'
      }
    ],
    writing: [
      {
        id: 'wr-task2-remote-work',
        category: 'writing',
        level: 'Bands 7.0–8.5',
        title: 'Writing Prompt: Hybrid Work & Mentorship',
        body: 'While remote flexibility saves commuting hours and broadens talent pools, junior staff sometimes miss spontaneous mentorship. Effective teams pair scheduled async writing with intentional live check-ins.',
        vocab: [
          { term: 'flexibility', pos: 'noun', def: 'Ability to adapt schedules or arrangements to changing needs.', example: 'Schedule flexibility helps writers protect deep-focus blocks.' },
          { term: 'spontaneous', pos: 'adj.', def: 'Happening naturally and without stiff planning.', example: 'Spontaneous hallway questions often clarify tricky tasks fast.' },
          { term: 'intentional', pos: 'adj.', def: 'Done on purpose with clear goals in mind.', example: 'Intentional feedback gives concrete steps rather than vague praise.' }
        ],
        testQuestion: 'Which thesis best balances both sides of this prompt?',
        testOptions: [
          'Although remote work reduces commute strain, structured check-ins are vital to protect mentoring',
          'Remote work has no drawbacks for new team members',
          'Writing practice is unnecessary when working from home'
        ],
        testAnswerIndex: 0,
        instructions: '1. Review the model framing in the Lesson tab.\n2. Test your judgment in Test.\n3. Draft your own 3-sentence paragraph inside Writing / Practice.',
        explanations: 'A strong Band 7.5+ thesis concedes the benefit ("reduces commute strain") while asserting a clear condition ("structured check-ins are vital").'
      }
    ],
    speaking: [
      {
        id: 'sp-part2-skill',
        category: 'speaking',
        level: 'Bands 6.5–8.0',
        title: 'Speaking Cue: A Practical Skill You Refined',
        body: 'At first I hesitated whenever I had to speak without notes, so I started practicing short two-minute summaries out loud every evening. Over a few weeks, my pacing smoothed out and I stopped searching for filler words.',
        vocab: [
          { term: 'hesitated', pos: 'verb', def: 'Paused briefly before acting or speaking due to uncertainty.', example: 'She hesitated for a second, then gave a clear answer.' },
          { term: 'pacing', pos: 'noun', def: 'The speed and rhythm at which someone speaks or moves.', steady: true, example: 'Steady pacing makes complex explanations easier to follow.' },
          { term: 'filler', pos: 'noun', def: 'Short sounds or words like "um" used while thinking.', example: 'Pausing silently works better than repeating filler words.' }
        ],
        testQuestion: 'What habit improved the speaker’s delivery most?',
        testOptions: [
          'Regular short spoken summaries out loud',
          'Memorizing word-for-word scripts for every topic',
          'Speaking as fast as possible to finish early'
        ],
        testAnswerIndex: 0,
        instructions: '1. Read the response and click dotted words for pronunciation.\n2. Use Read Aloud to hear and practice rhythm.\n3. Record/type your own spoken answer in Writing / Practice.',
        explanations: 'Consistent out-loud practice builds natural pacing and reduces reliance on filler phrases.'
      }
    ],
    mentor: [
      {
        id: 'mn-weekly-loop',
        category: 'mentor',
        level: 'All Levels · Mentorship',
        title: 'Mentor Note: The 45-Minute Dissection Loop',
        body: 'Progress accelerates when you stop collecting endless notes and start dissecting one high-value passage per session. Extract three target words, test your understanding immediately, and rewrite one idea in your own voice.',
        vocab: [
          { term: 'dissecting', pos: 'verb', def: 'Breaking a text or idea down into parts to see how it works.', example: 'Dissecting strong paragraphs shows how transitions connect claims.' },
          { term: 'extract', pos: 'verb', def: 'Pull out key information or useful phrases from a larger source.', example: 'Extract two collocations per article rather than twenty random words.' },
          { term: 'coherence', pos: 'noun', def: 'Logical flow and clear connection between ideas.', example: 'Clear topic sentences anchor paragraph coherence.' }
        ],
        testQuestion: 'What is the main principle of the 45-minute study loop?',
        testOptions: [
          'Deeply process fewer items and apply them actively',
          'Read as many articles as possible without reviewing vocabulary',
          'Skip practice until the final week before an exam'
        ],
        testAnswerIndex: 0,
        instructions: '1. Read the mentorship guidance.\n2. Click underlined key terms.\n3. Write your weekly target in Writing / Practice.',
        explanations: 'Active retrieval and rewriting one clear idea beats passive over-consumption.'
      }
    ]
  };

  const TOKEN_STORAGE_KEY = 'isf_editor_token';

  function getToken() {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  }

  function setToken(tok) {
    if (tok) sessionStorage.setItem(TOKEN_STORAGE_KEY, tok);
    else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  async function checkIsAdmin(tok) {
    if (!tok) return false;
    try {
      const r = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': tok },
        body: JSON.stringify({ token: tok })
      });
      if (!r.ok) return false;
      const d = await r.json();
      return Boolean(d && d.isAdmin);
    } catch {
      return false;
    }
  }


  function openCambridgeForTerm(term, view = "dictionary") {
    const clean = String(term || "").trim().toLowerCase();
    if (!clean) return;
    const slug = encodeURIComponent(clean.replace(/\s+/g, "-"));
    const url =
      view === "pronunciation"
        ? `https://dictionary.cambridge.org/pronunciation/english/${slug}`
        : `https://dictionary.cambridge.org/dictionary/english/${slug}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugify(s) {
    return String(s || 'lesson')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'lesson';
  }

  function buildSimplePdfBytes(title, categoryLabel, bodyText, vocabList) {
    const lines = [
      `Ismatullayev Firdavs (${categoryLabel})`,
      `Lesson: ${title}`,
      '',
      'Passage / Notes:',
      ...wrapText(bodyText, 78),
      '',
      'Vocabulary Sheet:',
      ...(vocabList || []).map((v) => `- ${v.term} (${v.pos || 'term'}): ${v.def}`)
    ].map((line) => line.replace(/[^\x20-\x7E]/g, '-').replace(/([()\\])/g, '\\$1'));

    let y = 740;
    const ops = ['BT', '/F1 12 Tf', '50 760 Td', '15 TL'];
    lines.slice(0, 42).forEach((ln, idx) => {
      if (idx === 0) ops.push(`(${ln}) Tj`);
      else ops.push(`T* (${ln}) Tj`);
      y -= 15;
    });
    ops.push('ET');
    const streamContent = ops.join('\n');

    const pdf = [
      '%PDF-1.4',
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
      `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj`,
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
      'trailer << /Root 1 0 R >>',
      '%%EOF'
    ].join('\n');
    return new Blob([pdf], { type: 'application/pdf' });
  }

  function wrapText(text, maxLen) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const out = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > maxLen) {
        if (cur) out.push(cur);
        cur = w;
      } else {
        cur = (cur + ' ' + w).trim();
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  function renderGlobalNav(activeKey, onAdminLoginClick) {
    const t = THEMES[activeKey] || THEMES.articles;
    return `
      <header style="background:#ffffff;border-bottom:1px solid #e2e8f0;position:sticky;top:0;z-index:30;">
        <div style="max-width:1120px;margin:0 auto;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;">
            <a href="/" style="text-decoration:none;font-size:0.85rem;font-weight:600;padding:6px 11px;border-radius:8px;border:1px solid #cbd5e1;color:#0f172a;background:#f8fafc;">Home</a>
            <button type="button" id="isf-menu-btn" style="font-size:0.85rem;font-weight:600;padding:6px 11px;border-radius:8px;border:1px solid #cbd5e1;color:#0f172a;background:#ffffff;cursor:pointer;">☰ Menu</button>
          </div>
          <a href="/" style="text-decoration:none;font-weight:800;font-size:1.05rem;color:#0f172a;">Ismatullayev Firdavs <span style="font-size:0.75rem;font-weight:600;color:${t.primary};">· ismatullayevfirdavs</span></a>
          <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" id="isf-editor-trigger" style="font-size:0.8rem;font-weight:600;padding:6px 11px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;cursor:pointer;">Editor</button>
          </div>
        </div>
        <nav id="isf-nav-drawer" style="max-width:1120px;margin:0 auto;padding:0 20px 12px;display:flex;gap:8px;flex-wrap:wrap;">
          ${Object.values(THEMES).map((item) => {
            const active = item.key === t.key;
            return `<a href="${item.route}" style="text-decoration:none;font-size:0.82rem;font-weight:700;padding:6px 12px;border-radius:8px;border:1px solid ${active ? item.primary : '#e2e8f0'};background:${active ? item.softBg : '#ffffff'};color:${active ? item.badgeText : '#334155'};">${item.label}</a>`;
          }).join('')}
        </nav>
      </header>
    `;
  }

  function renderGlobalFooter(activeKey) {
    const t = THEMES[activeKey] || THEMES.articles;
    return `
      <footer style="background:#ffffff;border-top:1px solid #e2e8f0;padding:24px 20px;margin-top:40px;">
        <div style="max-width:1120px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
          <div style="font-size:0.86rem;color:#475569;">
            <strong style="color:#0f172a;">Ismatullayev Firdavs</strong> · <span style="color:${t.primary};font-weight:600;">${t.label} Track</span>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.84rem;">
            <a href="/" style="color:#334155;text-decoration:none;font-weight:600;">Home</a>
            ${Object.values(THEMES).map((item) => `<a href="${item.route}" style="color:${item.primary};text-decoration:none;font-weight:600;">${item.label}</a>`).join('')}
          </div>
        </div>
      <div style="max-width:1120px;margin:14px auto 0;padding:12px 0 0;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;font-size:0.78rem;color:#64748b;">
          <span>© 2026 ISF Firdavs's. All rights reserved.</span>
          <span><a href="https://t.me/fn3ut0" target="_blank" rel="noopener noreferrer" style="color:#0284c7;text-decoration:none;font-weight:600;">Telegram</a> · <a href="https://www.reddit.com/user/YOUR_REDDIT_USERNAME/" target="_blank" rel="noopener noreferrer" style="color:#ea580c;text-decoration:none;font-weight:600;">Reddit</a></span>
        </div>
      </footer>
    `;
  }

  async function mountLessonPage(options) {
    const categoryKey = THEMES[options.category] ? options.category : 'articles';
    const theme = THEMES[categoryKey];
    const root = document.getElementById('app-root');
    if (!root) return;

    let isAdmin = await checkIsAdmin(getToken());
    if (!isAdmin) setToken('');

    let customLessons = [];
    try {
      const r = await fetch(`/api/lessons?category=${encodeURIComponent(categoryKey)}`);
      if (r.ok) {
        const d = await r.json();
        customLessons = Array.isArray(d.lessons) ? d.lessons : [];
      }
    } catch {}

    const allLessons = [...customLessons, ...(DEFAULT_LESSONS[categoryKey] || [])];
    let currentLesson = allLessons[0];
    let activeTab = 'lesson';
    let vocabIndex = 0;
    let vocabRevealed = false;
    let selectedWordObj = (currentLesson && currentLesson.vocab && currentLesson.vocab[0]) || null;

    function openAdminModal() {
      const existing = document.getElementById('isf-auth-modal');
      if (existing) existing.remove();
      const wrap = document.createElement('div');
      wrap.id = 'isf-auth-modal';
      wrap.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.45);display:grid;place-items:center;z-index:100;padding:16px;';
      wrap.innerHTML = `
        <div style="width:100%;max-width:390px;background:#ffffff;border-radius:14px;padding:20px;border:1px solid #cbd5e1;">
          <h3 style="margin:0 0 6px;">Sole Editor Sign In</h3>
          <p style="margin:0 0 12px;font-size:0.84rem;color:#475569;">Enter your ADMIN_TOKEN to unlock auto-publishing, PDF uploads, and moderation.</p>
          <input id="isf-tok-field" type="password" placeholder="ADMIN_TOKEN" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:10px;box-sizing:border-box;" />
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" id="isf-tok-cancel" style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;">Cancel</button>
            <button type="button" id="isf-tok-ok" style="padding:8px 14px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;cursor:pointer;">Sign In</button>
          </div>
          <div id="isf-tok-err" style="margin-top:8px;font-size:0.8rem;color:#dc2626;"></div>
        </div>
      `;
      document.body.appendChild(wrap);
      document.getElementById('isf-tok-cancel').onclick = () => wrap.remove();
      document.getElementById('isf-tok-ok').onclick = async () => {
        const val = document.getElementById('isf-tok-field').value.trim();
        const ok = await checkIsAdmin(val);
        if (!ok) {
          document.getElementById('isf-tok-err').textContent = 'Invalid token.';
          return;
        }
        setToken(val);
        isAdmin = true;
        wrap.remove();
        render();
      };
    }

    function renderPassageWithDottedVocab(lesson) {
      let html = escapeHtml(lesson.body);
      const list = Array.isArray(lesson.vocab) ? lesson.vocab : [];
      list.forEach((v, idx) => {
        if (!v || !v.term) return;
        const escapedTerm = v.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`\\b(${escapedTerm})\\b`, 'i');
        html = html.replace(
          re,
          `<span class="isf-dotted-vocab" data-vidx="${idx}" style="border-bottom:2px dotted ${theme.primary};color:${theme.badgeText};font-weight:600;cursor:pointer;padding:0 2px;border-radius:3px;background:${theme.softBg};">$1</span>`
        );
      });
      return html;
    }

    function renderTabBody(lesson) {
      const vocab = Array.isArray(lesson.vocab) && lesson.vocab.length
        ? lesson.vocab
        : [{ term: 'focus', pos: 'noun', def: 'Concentrated attention on a task or phrase.', example: 'Keep your focus on clear structure.' }];

      if (activeTab === 'lesson') {
        const w = selectedWordObj || vocab[0];
        return `
          <div style="font-size:1.02rem;line-height:1.75;color:#0f172a;margin-bottom:16px;">${renderPassageWithDottedVocab(lesson)}</div>
          <div style="background:${theme.softBg};border:1px solid ${theme.softBorder};border-radius:10px;padding:14px;">
            <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:${theme.badgeText};letter-spacing:0.04em;">Selected Vocabulary (Click underlined words above)</div>
            <div style="margin-top:6px;font-weight:700;font-size:0.98rem;color:#0f172a;">${escapeHtml(w.term)} <span style="font-size:0.82rem;font-weight:500;color:#475569;">(${escapeHtml(w.pos || 'word')})</span></div>
            <div style="margin-top:4px;font-size:0.9rem;color:#1e293b;">${escapeHtml(w.def)}</div>
            ${w.example ? `<div style="margin-top:6px;font-size:0.84rem;color:#475569;">Example: "${escapeHtml(w.example)}"</div>` : ''}
          </div>
        `;
      }

      if (activeTab === 'test') {
        const q = lesson.testQuestion || 'Which statement best captures the main point?';
        const opts = Array.isArray(lesson.testOptions) && lesson.testOptions.length
          ? lesson.testOptions
          : ['Main idea option A', 'Distractor option B', 'Distractor option C'];
        const ansIdx = Number.isInteger(lesson.testAnswerIndex) ? lesson.testAnswerIndex : 0;
        return `
          <div style="font-weight:700;font-size:0.98rem;margin-bottom:12px;">${escapeHtml(q)}</div>
          <div style="display:grid;gap:8px;">
            ${opts.map((opt, idx) => `
              <button type="button" class="isf-quiz-opt" data-idx="${idx}" style="text-align:left;padding:10px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.9rem;cursor:pointer;">${escapeHtml(opt)}</button>
            `).join('')}
          </div>
          <div id="isf-test-feedback" data-ans="${ansIdx}" style="margin-top:12px;font-size:0.88rem;font-weight:600;color:${theme.badgeText};"></div>
        `;
      }

      if (activeTab === 'quiz') {
        const safeIdx = vocabIndex % vocab.length;
        const card = vocab[safeIdx];
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:0.84rem;font-weight:700;color:${theme.badgeText};">
            <span>Flashcard Progress</span>
            <span>${safeIdx + 1} / ${vocab.length}</span>
          </div>
          <div id="isf-flashcard" style="background:${theme.softBg};border:1px solid ${theme.softBorder};border-radius:12px;padding:24px;text-align:center;cursor:pointer;min-height:125px;display:grid;place-items:center;">
            <div>
              <div style="font-size:1.25rem;font-weight:800;color:#0f172a;">${escapeHtml(card.term)}</div>
              <div style="margin-top:8px;font-size:0.9rem;color:#1e293b;">${vocabRevealed ? escapeHtml(card.def) : 'Tap to reveal definition'}</div>
            </div>
          </div>
          <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;">
            <button type="button" id="isf-reveal-btn" style="padding:8px 14px;border-radius:8px;border:1px solid ${theme.primary};background:#ffffff;color:${theme.primary};font-weight:700;cursor:pointer;">Tap to reveal definition</button>
            <button type="button" id="isf-next-card-btn" style="padding:8px 16px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;cursor:pointer;">Next Word →</button>
          </div>
        `;
      }

      if (activeTab === 'aloud') {
        return `
          <p style="margin:0 0 12px;font-size:0.9rem;color:#334155;">Listen to the passage or read aloud to practice stress, pauses, and clarity.</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:12px;font-size:0.95rem;line-height:1.65;">${escapeHtml(lesson.body)}</div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button type="button" id="isf-speak-lesson-btn" style="padding:8px 16px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;cursor:pointer;">▶ Read Aloud</button>
            <span id="isf-speak-status" style="font-size:0.84rem;color:#475569;"></span>
          </div>
        `;
      }

      return `
        <p style="margin:0 0 10px;font-size:0.9rem;color:#334155;">Write your own response, summary, or draft using target vocabulary from this <strong>${theme.label}</strong> lesson.</p>
        <textarea id="isf-practice-box" placeholder="Write your response here..." style="width:100%;min-height:110px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;box-sizing:border-box;"></textarea>
        <div style="display:flex;gap:10px;align-items:center;margin-top:10px;">
          <button type="button" id="isf-analyze-practice-btn" style="padding:8px 16px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;cursor:pointer;">Check Draft with AI</button>
          <span id="isf-practice-status" style="font-size:0.84rem;color:#475569;"></span>
        </div>
        <div id="isf-practice-out" style="margin-top:12px;white-space:pre-wrap;font-size:0.88rem;color:#0f172a;"></div>
      `;
    }

    function render() {
      const lesson = currentLesson || allLessons[0];
      const pdfFileName = `${slugify(lesson.title)}_with_vocabulary.pdf`;

      root.innerHTML = `
        ${renderGlobalNav(categoryKey, openAdminModal)}
        <main style="max-width:1120px;margin:24px auto 48px;padding:0 20px;">
          <section style="background:${theme.softBg};border:1px solid ${theme.softBorder};border-radius:14px;padding:20px;margin-bottom:20px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
              <span style="font-size:0.75rem;font-weight:800;padding:4px 10px;border-radius:999px;background:${theme.primary};color:#ffffff;">${theme.label} · ${escapeHtml(lesson.level || 'Study Track')}</span>
              <span style="font-size:0.82rem;font-weight:600;color:${theme.badgeText};">ismatullayevfirdavs</span>
            </div>
            <h1 style="margin:10px 0 6px;font-size:1.5rem;color:#0f172a;">${theme.label} Lessons &amp; Practice</h1>
            <p style="margin:0;font-size:0.9rem;color:#334155;">${theme.tagline}</p>

            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
              ${allLessons.map((item, idx) => {
                const isSel = item.id === lesson.id;
                return `<button type="button" class="isf-lesson-pick" data-idx="${idx}" style="padding:7px 12px;border-radius:8px;border:1px solid ${isSel ? theme.primary : '#cbd5e1'};background:${isSel ? theme.primary : '#ffffff'};color:${isSel ? '#ffffff' : '#0f172a'};font-size:0.83rem;font-weight:600;cursor:pointer;">${escapeHtml(item.title)}</button>`;
              }).join('')}
            </div>
          </section>

          <section style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:22px;margin-bottom:20px;">
            <h2 style="margin:0 0 14px;font-size:1.2rem;color:#0f172a;">${escapeHtml(lesson.title)}</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:16px;">
              ${[
                ['lesson', 'Lesson'],
                ['test', 'Test'],
                ['quiz', 'Vocab Quiz'],
                ['aloud', 'Read Aloud'],
                ['practice', 'Writing / Practice']
              ].map(([tKey, tLabel]) => {
                const on = activeTab === tKey;
                return `<button type="button" class="isf-tab-btn" data-tab="${tKey}" style="padding:7px 13px;border-radius:8px;border:1px solid ${on ? theme.primary : '#e2e8f0'};background:${on ? theme.primary : '#f8fafc'};color:${on ? '#ffffff' : '#334155'};font-size:0.84rem;font-weight:700;cursor:pointer;">${tLabel}</button>`;
              }).join('')}
            </div>

            <div id="isf-tab-content">${renderTabBody(lesson)}</div>
          </section>

          <section style="background:#ffffff;border:1px solid ${theme.softBorder};border-radius:14px;padding:20px;margin-bottom:20px;">
            <h2 style="margin:0 0 6px;font-size:1.08rem;color:${theme.badgeText};">Downloadable Vocabulary &amp; Study Files</h2>
            <p style="margin:0 0 12px;font-size:0.86rem;color:#475569;">Download the vocabulary sheet for this lesson as a PDF.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;min-width:0;max-width:100%;">
              <button type="button" id="isf-dl-vocab-pdf" title="${escapeHtml(pdfFileName)}" style="display:inline-flex;align-items:center;gap:7px;max-width:100%;min-width:0;padding:9px 14px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;font-size:0.84rem;cursor:pointer;overflow:hidden;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;">${escapeHtml(pdfFileName)}</span></button>
              ${lesson.pdfUrl ? `<a href="${escapeHtml(lesson.pdfUrl)}" download style="display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;padding:9px 14px;border-radius:8px;border:1px solid ${theme.primary};color:${theme.primary};text-decoration:none;font-weight:700;font-size:0.84rem;overflow:hidden;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;">Uploaded Lesson PDF</span></a>` : ''}
            </div>
          </section>

          <section style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:20px;margin-bottom:20px;">
            <h2 style="margin:0 0 8px;font-size:1.08rem;color:#0f172a;">Instructions &amp; Explanations</h2>
            <div style="font-size:0.88rem;color:#334155;white-space:pre-line;margin-bottom:12px;"><strong>Instructions:</strong>\n${escapeHtml(lesson.instructions || '')}</div>
            <div style="background:${theme.softBg};border-left:4px solid ${theme.primary};padding:12px 14px;border-radius:8px;font-size:0.88rem;color:#0f172a;white-space:pre-line;"><strong>Explanations:</strong>\n${escapeHtml(lesson.explanations || '')}</div>
          </section>

          <div id="isf-admin-zone"></div>

          <section id="isf-comments-zone" style="background:#ffffff;border:1px solid ${theme.softBorder};border-radius:14px;padding:22px;margin-top:20px;">
            <h2 style="margin:0 0 4px;font-size:1.12rem;color:${theme.badgeText};">Comments &amp; Feedback</h2>
            <p style="margin:0 0 12px;font-size:0.85rem;color:#475569;">Ask questions, discuss vocabulary, or leave feedback on this lesson.</p>
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:10px;">
              <input id="isf-c-author" type="text" placeholder="Your name" style="padding:8px 11px;border:1px solid #cbd5e1;border-radius:8px;" />
              <select id="isf-c-kind" style="padding:8px 11px;border:1px solid #cbd5e1;border-radius:8px;">
                <option value="Question">Question</option>
                <option value="Vocab">Vocab</option>
                <option value="Feedback">Feedback</option>
              </select>
            </div>
            <textarea id="isf-c-msg" placeholder="Write your question or feedback..." style="width:100%;min-height:78px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;box-sizing:border-box;"></textarea>
            <div style="display:flex;gap:10px;align-items:center;margin-top:10px;">
              <button type="button" id="isf-c-post" style="padding:8px 15px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;cursor:pointer;">Post Comment</button>
              <span id="isf-c-status" style="font-size:0.84rem;color:#475569;"></span>
            </div>
            <div id="isf-c-list" style="margin-top:16px;"></div>
          </section>
        </main>
        ${renderGlobalFooter(categoryKey)}
      `;

      document.getElementById('isf-editor-trigger').onclick = openAdminModal;

      document.querySelectorAll('.isf-lesson-pick').forEach((btn) => {
        btn.onclick = () => {
          currentLesson = allLessons[Number(btn.dataset.idx)];
          selectedWordObj = (currentLesson.vocab && currentLesson.vocab[0]) || null;
          vocabIndex = 0;
          vocabRevealed = false;
          render();
        };
      });

      document.querySelectorAll('.isf-tab-btn').forEach((btn) => {
        btn.onclick = () => {
          activeTab = btn.dataset.tab;
          render();
        };
      });

      document.querySelectorAll('.isf-dotted-vocab').forEach((el) => {
        el.onclick = () => {
          const vList = lesson.vocab || [];
          selectedWordObj = vList[Number(el.dataset.vidx)] || selectedWordObj;
          render();
        };
      });

      document.querySelectorAll('.isf-quiz-opt').forEach((btn) => {
        btn.onclick = () => {
          const fb = document.getElementById('isf-test-feedback');
          const correct = Number(btn.dataset.idx) === Number(fb.dataset.ans);
          fb.textContent = correct ? 'Correct! Great reading/comprehension check.' : 'Not quite—review the passage and try again.';
        };
      });

      const revealBtn = document.getElementById('isf-reveal-btn');
      const flashcard = document.getElementById('isf-flashcard');
      const nextCardBtn = document.getElementById('isf-next-card-btn');
      if (revealBtn) revealBtn.onclick = () => { vocabRevealed = !vocabRevealed; render(); };
      if (flashcard) flashcard.onclick = () => { vocabRevealed = !vocabRevealed; render(); };
      if (nextCardBtn) nextCardBtn.onclick = () => { vocabIndex += 1; vocabRevealed = false; render(); };

      const speakLessonBtn = document.getElementById('isf-speak-lesson-btn');
      if (speakLessonBtn) {
        speakLessonBtn.onclick = async () => {
          const st = document.getElementById('isf-speak-status');
          st.textContent = 'Playing...';
          try {
            const r = await fetch('/api/speak', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: lesson.body })
            });
            if (!r.ok) throw new Error('API fallback');
            const blob = await r.blob();
            await new Audio(URL.createObjectURL(blob)).play();
            st.textContent = 'Playing voice audio.';
          } catch {
            if ('speechSynthesis' in window) {
              window.speechSynthesis.cancel();
              window.speechSynthesis.speak(new SpeechSynthesisUtterance(lesson.body));
              st.textContent = 'Playing via browser voice.';
            } else {
              st.textContent = 'Voice unavailable.';
            }
          }
        };
      }

      const analyzeBtn = document.getElementById('isf-analyze-practice-btn');
      if (analyzeBtn) {
        analyzeBtn.onclick = async () => {
          const box = document.getElementById('isf-practice-box');
          const out = document.getElementById('isf-practice-out');
          const st = document.getElementById('isf-practice-status');
          const txt = box.value.trim();
          if (!txt) { st.textContent = 'Write something first.'; return; }
          st.textContent = 'Analyzing...';
          try {
            const r = await fetch('/api/dissect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: txt, mode: categoryKey === 'speaking' ? 'Speaking' : 'Writing', language: 'en-US' })
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error || 'Failed');
            const a = d.analysis || {};
            out.textContent = [a.headlineVerdict, a.primaryBreakdown, a.refinedVersion, a.takeaway].filter(Boolean).join('\n\n') || JSON.stringify(d, null, 2);
            st.textContent = 'Done.';
          } catch (err) {
            st.textContent = `Error: ${err.message}`;
          }
        };
      }

      document.getElementById('isf-dl-vocab-pdf').onclick = () => {
        const blob = buildSimplePdfBytes(lesson.title, theme.label, lesson.body, lesson.vocab);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = pdfFileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      mountAdminPanel(lesson);
      loadComments(lesson.id);
    }

    function mountAdminPanel(currentLesson) {
      const zone = document.getElementById('isf-admin-zone');
      if (!isAdmin) {
        zone.innerHTML = '';
        return;
      }

      zone.innerHTML = `
        <section style="background:#ffffff;border:2px solid ${theme.primary};border-radius:14px;padding:20px;margin-bottom:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <span style="font-size:0.72rem;font-weight:800;padding:3px 8px;border-radius:6px;background:${theme.primary};color:#ffffff;">ADMIN · AUTO-PUBLISH</span>
              <h2 style="margin:6px 0 2px;font-size:1.1rem;">Editorial Publisher &amp; PDF Uploader</h2>
            </div>
            <button type="button" id="isf-admin-logout" style="padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:600;cursor:pointer;">Lock Admin</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px;">
            <input id="isf-pub-title" type="text" placeholder="Lesson title" style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;" />
            <input id="isf-pub-level" type="text" placeholder="Level (e.g., Bands 7.0-8.0)" style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;" />
          </div>
          <textarea id="isf-pub-body" placeholder="Lesson passage, prompt, or guidance text..." style="width:100%;min-height:90px;margin-top:10px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;box-sizing:border-box;"></textarea>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px;">
            <textarea id="isf-pub-inst" placeholder="Step-by-step instructions..." style="min-height:68px;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;"></textarea>
            <textarea id="isf-pub-exp" placeholder="Answer & strategy explanations..." style="min-height:68px;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;"></textarea>
          </div>
          <div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <label style="font-size:0.84rem;font-weight:600;">Attach Vocab PDF: <input id="isf-pub-pdf" type="file" accept="application/pdf" /></label>
            <span id="isf-pdf-url-preview" style="font-size:0.8rem;color:#475569;"></span>
          </div>
          <div style="margin-top:12px;display:flex;gap:10px;align-items:center;">
            <button type="button" id="isf-pub-submit" style="padding:9px 16px;border-radius:8px;border:none;background:${theme.primary};color:#ffffff;font-weight:700;cursor:pointer;">Auto-Publish to ${theme.label}</button>
            <span id="isf-pub-status" style="font-size:0.84rem;color:#475569;"></span>
          </div>
        </section>
      `;

      let uploadedPdfUrl = '';
      document.getElementById('isf-admin-logout').onclick = () => {
        setToken('');
        isAdmin = false;
        render();
      };

      document.getElementById('isf-pub-pdf').onchange = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = String(reader.result || '');
          const r = await fetch('/api/lesson-pdfs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-admin-token': getToken() },
            body: JSON.stringify({ fileName: file.name, base64 })
          });
          if (r.ok) {
            const d = await r.json();
            uploadedPdfUrl = d.pdfUrl;
            document.getElementById('isf-pdf-url-preview').textContent = `Uploaded: ${d.fileName}`;
          }
        };
        reader.readAsDataURL(file);
      };

      document.getElementById('isf-pub-submit').onclick = async () => {
        const title = document.getElementById('isf-pub-title').value.trim();
        const level = document.getElementById('isf-pub-level').value.trim() || 'All Levels';
        const body = document.getElementById('isf-pub-body').value.trim();
        const instructions = document.getElementById('isf-pub-inst').value.trim();
        const explanations = document.getElementById('isf-pub-exp').value.trim();
        const st = document.getElementById('isf-pub-status');
        if (!title || !body) { st.textContent = 'Title and body required.'; return; }
        st.textContent = 'Auto-publishing...';
        const r = await fetch('/api/lessons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-token': getToken() },
          body: JSON.stringify({
            category: categoryKey,
            title,
            level,
            body,
            instructions,
            explanations,
            pdfUrl: uploadedPdfUrl,
            vocab: currentLesson.vocab || []
          })
        });
        const d = await r.json();
        if (!r.ok) { st.textContent = d.error || 'Publish failed'; return; }
        customLessons.unshift(d.lesson);
        currentLesson = d.lesson;
        render();
      };
    }

    async function loadComments(lessonId) {
      const scope = `${categoryKey}:${lessonId}`;
      const listEl = document.getElementById('isf-c-list');
      const postBtn = document.getElementById('isf-c-post');
      const statusEl = document.getElementById('isf-c-status');

      postBtn.onclick = async () => {
        const author = document.getElementById('isf-c-author').value.trim() || 'Student';
        const kind = document.getElementById('isf-c-kind').value;
        const message = document.getElementById('isf-c-msg').value.trim();
        if (!message) { statusEl.textContent = 'Enter a comment first.'; return; }
        const r = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope, author, kind, message })
        });
        if (r.ok) {
          document.getElementById('isf-c-msg').value = '';
          statusEl.textContent = 'Posted.';
          loadComments(lessonId);
        }
      };

      try {
        const r = await fetch(`/api/feedback?scope=${encodeURIComponent(scope)}`);
        const d = await r.json();
        const comments = Array.isArray(d.comments) ? d.comments : [];
        if (!comments.length) {
          listEl.innerHTML = `<div style="font-size:0.84rem;color:#64748b;">No comments yet. Ask a question or share feedback above.</div>`;
          return;
        }
        listEl.innerHTML = comments.map((c) => `
          <div style="background:#f8fafc;border:1px solid ${c.pinned ? theme.primary : '#e2e8f0'};border-radius:10px;padding:12px 14px;margin-top:10px;">
            <div style="display:flex;justify-content:space-between;gap:8px;font-size:0.82rem;font-weight:700;">
              <span>${c.pinned ? `📌 Pinned · ` : ''}${escapeHtml(c.author)} · <span style="color:${theme.primary};">${escapeHtml(c.kind)}</span></span>
              <span style="color:#64748b;font-weight:500;">${escapeHtml((c.createdAt || '').slice(0, 10))}</span>
            </div>
            <div style="margin-top:5px;font-size:0.9rem;color:#0f172a;">${escapeHtml(c.message)}</div>
            ${c.reply ? `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:${theme.softBg};font-size:0.85rem;color:${theme.badgeText};"><strong>Mentor / Editor Reply:</strong> ${escapeHtml(c.reply)}</div>` : ''}
            ${isAdmin ? `
              <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
                <button type="button" class="isf-mod-pin" data-id="${c.id}" data-pin="${!c.pinned}" style="font-size:0.76rem;padding:4px 9px;border-radius:6px;border:1px solid #cbd5e1;background:#ffffff;cursor:pointer;">${c.pinned ? 'Unpin' : 'Pin'}</button>
                <button type="button" class="isf-mod-reply" data-id="${c.id}" style="font-size:0.76rem;padding:4px 9px;border-radius:6px;border:1px solid #cbd5e1;background:#ffffff;cursor:pointer;">Reply</button>
                <button type="button" class="isf-mod-del" data-id="${c.id}" style="font-size:0.76rem;padding:4px 9px;border-radius:6px;border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;cursor:pointer;">Delete</button>
              </div>
            ` : ''}
          </div>
        `).join('');

        if (isAdmin) {
          document.querySelectorAll('.isf-mod-pin').forEach((b) => {
            b.onclick = async () => {
              await fetch(`/api/feedback/${b.dataset.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'x-admin-token': getToken() },
                body: JSON.stringify({ pinned: b.dataset.pin === 'true' })
              });
              loadComments(lessonId);
            };
          });
          document.querySelectorAll('.isf-mod-reply').forEach((b) => {
            b.onclick = async () => {
              const reply = prompt('Enter reply for student:');
              if (reply === null) return;
              await fetch(`/api/feedback/${b.dataset.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'x-admin-token': getToken() },
                body: JSON.stringify({ reply })
              });
              loadComments(lessonId);
            };
          });
          document.querySelectorAll('.isf-mod-del').forEach((b) => {
            b.onclick = async () => {
              await fetch(`/api/feedback/${b.dataset.id}`, {
                method: 'DELETE',
                headers: { 'x-admin-token': getToken() }
              });
              loadComments(lessonId);
            };
          });
        }
      } catch {}
    }

    render();
  }

  window.ISFLessonEngine = { mountLessonPage, THEMES };
})();
