(function () {
  const SEED_ARTICLES = [
    {
      id: 1,
      slug: "how-to-best-study-articles",
      title: "How to Best Study Articles",
      category: "Study Techniques",
      hero_image_url: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80",
      author: "Ismatullayev Firdavs",
      read_time: "6 min read",
      views: 104,
      published_label: "December 2026",
      instructions: "Follow the three-step dissection method below: (1) Source selection at or slightly above your current band, (2) Clause-level comprehension without over-relying on dictionaries, and (3) Active extension into Speaking and Writing.",
      body_text: "We all have heard this: you should read extensively if you want to reach a high band score. Yet rarely does anyone walk through the exact mechanics of why articles outperform random fiction for exam and academic readiness.\n\nFirst, articles are compact—usually two to three pages long—letting you complete a full argument arc in a single sitting. Second, journalism and essays mirror the register, hedging verbs, and dense noun phrases found in academic reading and writing tasks.\n\nTo study any article effectively, work in three passes: read once for thesis and stance, dissect 5–8 high-leverage collocations in context, and summarize the author's counterargument aloud in 60 seconds."
    }
  ];

  function getToken() {
    try { return localStorage.getItem("isf_admin_token") || ""; } catch (_) { return ""; }
  }
  function setToken(t) {
    try { if (t) localStorage.setItem("isf_admin_token", t.trim()); else localStorage.removeItem("isf_admin_token"); } catch (_) {}
  }

  async function apiCall(path, method = "GET", body = null) {
    const headers = { "Content-Type": "application/json" };
    const tok = getToken();
    if (tok) headers["x-admin-token"] = tok;
    const res = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  
  // isf-art-responsive-signals-v1
  const SIGNAL_GLOSSES = {
    however: "Contrast / shift: introduces a counter-point or limitation to what came before.",
    therefore: "Logical result: signals a conclusion drawn from earlier evidence or premises.",
    moreover: "Addition (stronger): adds another supporting point in the same direction.",
    furthermore: "Addition: introduces a further point or detail extending the argument.",
    consequently: "Cause & effect: marks an outcome following directly from an action or condition.",
    nevertheless: "Concession: holds a point true despite an opposing fact or argument.",
    although: "Subordinating contrast: frames a limiting condition alongside a main claim.",
    whereas: "Direct contrast: sets two ideas, groups, or mechanisms side by side.",
    "in contrast": "Comparison shift: highlights a sharp difference between two items.",
    "for instance": "Illustration: introduces a concrete example to ground an abstract claim.",
    crucial: "Importance marker: flags a decisive factor or high-stakes requirement.",
    significant: "Magnitude/meaning marker: signals a notable or measurable effect.",
    potential: "Possibility/capacity: points to what could happen or be achieved.",
    instead: "Replacement/alternative: contrasts a chosen option with another possibility.",
    thus: "Inference/summary: leads into a direct deduction or wrap-up statement.",
    yet: "Contrast/pivot: introduces an unexpected turn or tension."
  };

  function ensureArticleSignalStyles() {
    if (document.getElementById("isf-art-signal-style")) return;
    const style = document.createElement("style");
    style.id = "isf-art-signal-style";
    style.textContent = `
      #article-bank-root, #article-bank-root *,
      #reading-bank-root, #reading-bank-root *,
      #writing-bank-root, #writing-bank-root * { box-sizing: border-box; }

      #article-bank-root h1, #article-bank-root h2, #article-bank-root h3,
      #reading-bank-root h1, #reading-bank-root h2, #reading-bank-root h3,
      #writing-bank-root h1, #writing-bank-root h2, #writing-bank-root h3 {
        word-break: normal;
        overflow-wrap: break-word;
        hyphens: none;
        line-height: 1.24;
      }

      .isf-art-main-row { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
      .isf-art-primary-col { flex: 1 1 460px; min-width: 0; }
      .isf-art-side-col { flex: 0 1 310px; min-width: 0; width: 100%; max-width: 340px; }
      .isf-art-headline { word-break: normal; overflow-wrap: break-word; hyphens: none; line-height: 1.22; }
      .isf-art-signal { font-weight: 700; color: #0f172a; background: rgba(251, 191, 36, 0.22); border-bottom: 1.5px solid #d97706; border-radius: 3px; padding: 0 3px; cursor: pointer; }
      .isf-art-signal:hover { background: rgba(251, 191, 36, 0.42); }
      .isf-art-meaning-strip { margin-top: 18px; padding: 12px 14px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; }
      .isf-art-popover { position: fixed; z-index: 9999; max-width: 300px; background: #0f172a; color: #f8fafc; padding: 10px 12px; border-radius: 10px; box-shadow: 0 10px 25px rgba(15,23,42,0.28); font-size: 12px; line-height: 1.45; }

      @media (max-width: 820px) {
        #article-bank-root [style*="display:flex"],
        #article-bank-root [style*="display: flex"],
        #reading-bank-root [style*="display:flex"],
        #reading-bank-root [style*="display: flex"],
        #writing-bank-root [style*="display:flex"],
        #writing-bank-root [style*="display: flex"] {
          flex-wrap: wrap !important;
        }
        #article-bank-root [style*="flex:1"],
        #article-bank-root [style*="flex: 1"],
        #reading-bank-root [style*="flex:1"],
        #reading-bank-root [style*="flex: 1"],
        #writing-bank-root [style*="flex:1"],
        #writing-bank-root [style*="flex: 1"] {
          flex: 1 1 100% !important;
          min-width: 100% !important;
        }
        .isf-art-main-row { flex-direction: column; }
        .isf-art-primary-col, .isf-art-side-col { flex: 1 1 100%; max-width: 100%; width: 100%; }
      }
    `;
    document.head.appendChild(style);
  }

  function highlightSignalWords(htmlOrText) {
    const raw = String(htmlOrText || "");
    const pattern = /\b(however|therefore|moreover|furthermore|consequently|nevertheless|although|whereas|in contrast|for instance|crucial|significant|potential|instead|thus|yet)\b/gi;
    return raw.replace(pattern, (match) => {
      const key = match.toLowerCase();
      return `<span class="isf-art-signal" data-signal-word="${match.replace(/"/g, "&quot;")}" data-signal-key="${key}">${match}</span>`;
    });
  }

  function enhanceRenderedArticleView(host) {
    if (!host) return;
    ensureArticleSignalStyles();

    // Prevent narrow flex/grid columns from turning headlines into single-word towers
    host.querySelectorAll("h1, h2, h3").forEach((h) => {
      h.classList.add("isf-art-headline");
      if (h.parentElement) {
        h.parentElement.style.minWidth = "0";
        if (window.innerWidth <= 820) {
          h.parentElement.style.flex = "1 1 100%";
          h.parentElement.style.width = "100%";
        }
      }
    });

    // Highlight signal words inside text nodes without breaking tags or inputs
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (["SCRIPT", "STYLE", "INPUT", "TEXTAREA", "BUTTON", "SELECT"].includes(p.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (p.classList && p.classList.contains("isf-art-signal")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textNodes = [];
    let current;
    while ((current = walker.nextNode())) {
      if (/\b(however|therefore|moreover|furthermore|consequently|nevertheless|although|whereas|in contrast|for instance|crucial|significant|potential|instead|thus|yet)\b/i.test(current.nodeValue)) {
        textNodes.push(current);
      }
    }

    textNodes.forEach((tn) => {
      const span = document.createElement("span");
      span.innerHTML = highlightSignalWords(tn.nodeValue);
      tn.parentNode.replaceChild(span, tn);
    });

    // Ensure a clean Word & Signal Meanings strip exists beneath the main content
    let strip = host.querySelector("#isf-art-meanings-below");
    if (!strip) {
      strip = document.createElement("div");
      strip.id = "isf-art-meanings-below";
      strip.className = "isf-art-meaning-strip";
      strip.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <strong style="font-size:0.84rem;color:#0f172a;">Word & Signal Meanings (Click any highlighted word)</strong>
          <button type="button" id="isf-art-clear-meanings" style="border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:6px;padding:2px 8px;font-size:11px;cursor:pointer;">Clear</button>
        </div>
        <div id="isf-art-meanings-items" style="display:flex;flex-direction:column;gap:6px;font-size:0.82rem;color:#334155;">
          <div style="color:#64748b;">Tap any bolded signal word in the article to see its meaning here and in a quick pop-up.</div>
        </div>
      `;
      host.appendChild(strip);
      const clearBtn = strip.querySelector("#isf-art-clear-meanings");
      const itemsBox = strip.querySelector("#isf-art-meanings-items");
      if (clearBtn && itemsBox) {
        clearBtn.addEventListener("click", () => {
          itemsBox.innerHTML = '<div style="color:#64748b;">Tap any bolded signal word in the article to see its meaning here and in a quick pop-up.</div>';
        });
      }
    }

    if (!host.dataset.isfSignalClickBound) {
      host.dataset.isfSignalClickBound = "1";
      host.addEventListener("click", async (e) => {
        const sigEl = e.target && e.target.closest ? e.target.closest(".isf-art-signal") : null;
        if (!sigEl) return;

        const word = sigEl.getAttribute("data-signal-word") || sigEl.textContent || "";
        const key = (sigEl.getAttribute("data-signal-key") || word).toLowerCase();
        let meaning = SIGNAL_GLOSSES[key] || "";

        if (!meaning) {
          meaning = "Looking up meaning...";
        }

        // Remove any prior pop-up
        const oldPop = document.getElementById("isf-art-word-popover");
        if (oldPop) oldPop.remove();

        const pop = document.createElement("div");
        pop.id = "isf-art-word-popover";
        pop.className = "isf-art-popover";
        const rect = sigEl.getBoundingClientRect();
        const left = Math.min(window.innerWidth - 312, Math.max(12, rect.left));
        const top = Math.min(window.innerHeight - 130, rect.bottom + 8);
        pop.style.left = left + "px";
        pop.style.top = top + "px";
        pop.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong>${word}</strong>
            <button type="button" id="isf-art-pop-close" style="border:none;background:transparent;color:#cbd5e1;cursor:pointer;font-size:14px;line-height:1;">×</button>
          </div>
          <div id="isf-art-pop-body">${meaning}</div>
        `;
        document.body.appendChild(pop);
        const closeBtn = pop.querySelector("#isf-art-pop-close");
        if (closeBtn) closeBtn.addEventListener("click", () => pop.remove());

        if (!SIGNAL_GLOSSES[key]) {
          try {
            const res = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                message: `Give a concise 1-sentence meaning and usage note for the word/phrase "${word}" in context.`,
                mode: "Articles",
                language: "auto",
              }),
            });
            if (res.ok) {
              const data = await res.json();
              if (data && data.reply) meaning = String(data.reply).trim();
            }
          } catch (_) {}
          const popBody = pop.querySelector("#isf-art-pop-body");
          if (popBody) popBody.textContent = meaning;
        }

        const itemsBox = host.querySelector("#isf-art-meanings-items");
        if (itemsBox) {
          if (itemsBox.textContent && itemsBox.textContent.includes("Tap any bolded signal word")) {
            itemsBox.innerHTML = "";
          }
          const existing = Array.from(itemsBox.querySelectorAll("[data-meaning-key]")).find(
            (el) => el.getAttribute("data-meaning-key") === key
          );
          if (!existing) {
            const row = document.createElement("div");
            row.setAttribute("data-meaning-key", key);
            row.style.cssText = "padding:6px 8px;border-radius:6px;background:#ffffff;border:1px solid #e2e8f0;";
            row.innerHTML = `<strong>${word}:</strong> <span>${meaning}</span>`;
            itemsBox.prepend(row);
          }
        }
      });
    }
  }

  function mountArticleBank(hostId = "article-bank-root") {
    const host = document.getElementById(hostId);
    if (!host) return;

    let articles = SEED_ARTICLES;
    let activeId = 1;
    let shareOpen = false;
    let statusMsg = "";

    async function refresh() {
      try {
        const data = await apiCall("/api/study-articles");
        if (Array.isArray(data.articles) && !data.fallback && data.articles.length) {
          articles = data.articles;
          if (!articles.some((a) => a.id === activeId)) {
            activeId = articles[0].id;
          }
        }
      } catch (err) {
        statusMsg = err.message;
      }
      render();
    }

    function render() {
      const current = articles.find((a) => a.id === activeId) || articles[0];
      if (!current) return;

      const rawText = String(current.body_text ?? current.body ?? "").trim();
      const splitChunks = rawText.includes("\n\n") || /\r?\n\s*\r?\n/.test(rawText)
        ? rawText.split(/\r?\n\s*\r?\n/)
        : rawText.split(/\r?\n/);
      const paragraphs = splitChunks.map((p) => p.trim()).filter(Boolean);

      const pageUrl = encodeURIComponent(window.location.href);
      const shareTitle = encodeURIComponent(current.title || "Article Study");

      host.innerHTML = `
        <section style="max-width:1100px;
      enhanceRenderedArticleView(host);margin:24px auto 32px;padding:0 16px 88px;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;box-shadow:0 4px 16px rgba(15,23,42,0.04);">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid #e2e8f0;">
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <button type="button" id="art-add" style="padding:7px 12px;border:none;background:#0284c7;color:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">+ New Article</button>
                <button type="button" id="art-edit" style="padding:6px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;">Edit Current</button>
                <button type="button" id="art-del" style="padding:6px 10px;border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:6px;font-size:0.82rem;cursor:pointer;">Delete</button>
              </div>
              <div style="position:relative;">
                <button type="button" id="art-share-btn" style="padding:6px 12px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">Share ▾</button>
                ${shareOpen ? `
                  <div style="position:absolute;right:0;top:36px;z-index:50;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 10px 25px rgba(0,0,0,0.12);padding:6px;display:grid;gap:4px;min-width:150px;font-size:0.82rem;">
                    <a href="https://t.me/share/url?url=${pageUrl}&text=${shareTitle}" target="_blank" rel="noopener" style="padding:6px 8px;color:#0f172a;text-decoration:none;border-radius:5px;">Telegram</a>
                    <a href="https://api.whatsapp.com/send?text=${shareTitle}%20${pageUrl}" target="_blank" rel="noopener" style="padding:6px 8px;color:#0f172a;text-decoration:none;border-radius:5px;">WhatsApp</a>
                    <a href="https://twitter.com/intent/tweet?text=${shareTitle}&url=${pageUrl}" target="_blank" rel="noopener" style="padding:6px 8px;color:#0f172a;text-decoration:none;border-radius:5px;">X (Twitter)</a>
                    <button type="button" id="art-copy-link" style="text-align:left;padding:6px 8px;background:none;border:none;color:#0284c7;cursor:pointer;font-weight:600;">Copy Link</button>
                  </div>
                ` : ""}
              </div>
            </div>

            ${statusMsg ? `<div style="margin-bottom:12px;padding:8px 12px;background:#fef2f2;color:#b91c1c;border-radius:8px;font-size:0.84rem;">${statusMsg}</div>` : ""}

            <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:24px;align-items:start;">
              <div>
                ${current.hero_image_url ? `
                  <img src="${current.hero_image_url}" alt="${current.title}" style="width:100%;max-height:290px;object-fit:cover;border-radius:12px;margin-bottom:16px;border:1px solid #e2e8f0;" />
                ` : ""}
                <span style="display:inline-block;background:#e0f2fe;color:#0369a1;font-size:0.75rem;font-weight:700;padding:4px 10px;border-radius:999px;">${current.category || "Study Techniques"}</span>
                <h1 style="margin:10px 0 8px;font-size:1.75rem;color:#0f172a;">${current.title}</h1>
                <div style="font-size:0.82rem;color:#64748b;margin-bottom:16px;">
                  By <strong>${current.author || "Ismatullayev Firdavs"}</strong> &nbsp;•&nbsp; ${current.published_label || "December 2026"} &nbsp;•&nbsp; ${current.read_time || "6 min read"} &nbsp;•&nbsp; ${current.views || 1} views
                </div>

                ${current.instructions ? `
                  <div style="background:#f0f9ff;border-left:4px solid #0284c7;padding:12px 14px;border-radius:8px;margin-bottom:18px;font-size:0.88rem;color:#0c4a6e;line-height:1.55;">
                    <strong>Study Instructions:</strong> ${current.instructions}
                  </div>
                ` : ""}

                <div style="margin-top:6px;">
                  <div style="font-size:0.76rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid #e2e8f0;">
                    Article
                  </div>
                  <div style="display:grid;gap:14px;font-size:0.98rem;line-height:1.75;color:#1e293b;">
                    ${
                      paragraphs.length
                        ? paragraphs.map((p) => `<p style="margin:0;">${p}</p>`).join("")
                        : `<p style="margin:0;color:#64748b;font-style:italic;">No article body text saved yet. Click "Edit Current" to add the full passage.</p>`
                    }
                  </div>
                </div>
              </div>

              <aside style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;display:grid;gap:10px;">
                <strong style="font-size:0.88rem;color:#0f172a;">More Posts</strong>
                ${articles.map((a) => `
                  <button type="button" data-pick-art="${a.id}" style="text-align:left;padding:9px 10px;border-radius:8px;border:1px solid ${a.id === current.id ? "#0284c7" : "#e2e8f0"};background:${a.id === current.id ? "#eff6ff" : "#ffffff"};cursor:pointer;">
                    <div style="font-weight:700;font-size:0.85rem;color:#0f172a;">${a.title}</div>
                    <div style="font-size:0.74rem;color:#64748b;margin-top:2px;">${a.category || "Article"} • ${a.read_time || "6 min read"}</div>
                  </button>
                `).join("")}
              </aside>
            </div>
          </div>
        </section>
      `;

      host.querySelector("#art-share-btn").addEventListener("click", () => {
        shareOpen = !shareOpen;
        render();
      });

      const copyBtn = host.querySelector("#art-copy-link");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(() => {});
          shareOpen = false;
          render();
        });
      }

      host.querySelectorAll("[data-pick-art]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeId = Number(btn.getAttribute("data-pick-art"));
          shareOpen = false;
          apiCall("/api/study-articles/" + activeId + "/view", "POST").catch(() => {});
          render();
        });
      });


      function openArticleEditor(mode, initial = {}) {
        return new Promise((resolve) => {
          const existing = document.getElementById("art-composer-backdrop");
          if (existing) existing.remove();

          const backdrop = document.createElement("div");
          backdrop.id = "art-composer-backdrop";
          backdrop.style.cssText = "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,23,42,0.52);backdrop-filter:blur(8px);";

          const esc = (v) => String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

          backdrop.innerHTML = `
            <form id="art-composer-form" style="width:100%;max-width:680px;max-height:90vh;overflow:auto;background:rgba(255,255,255,0.96);color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;padding:22px;box-shadow:0 24px 60px rgba(15,23,42,0.28);display:grid;gap:14px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <h2 style="margin:0;font-size:1.15rem;">${mode === "edit" ? "Edit Article" : "Publish New Article"}</h2>
                <button type="button" id="art-modal-close" style="padding:4px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;">✕</button>
              </div>
              <div id="art-modal-err" style="display:none;padding:8px 12px;border-radius:8px;background:#fef2f2;color:#b91c1c;font-size:0.84rem;"></div>
              <label style="display:grid;gap:5px;font-size:0.84rem;font-weight:600;">
                Title *
                <input name="title" type="text" value="${esc(initial.title || "")}" placeholder="Enter article title" style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.92rem;font-weight:400;" />
              </label>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
                <label style="display:grid;gap:5px;font-size:0.84rem;font-weight:600;">
                  Category
                  <input name="category" type="text" value="${esc(initial.category || "Study Techniques")}" placeholder="Study Techniques" style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.9rem;font-weight:400;" />
                </label>
                <label style="display:grid;gap:5px;font-size:0.84rem;font-weight:600;">
                  Hero Image URL
                  <input name="hero_image_url" type="text" value="${esc(initial.hero_image_url ?? "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80")}" placeholder="https://..." style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.9rem;font-weight:400;" />
                </label>
              </div>
              <label style="display:grid;gap:5px;font-size:0.84rem;font-weight:600;">
                Study Instructions
                <textarea name="instructions" rows="2" placeholder="How should learners approach this passage?" style="padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.9rem;font-weight:400;resize:vertical;">${esc(initial.instructions || "")}</textarea>
              </label>
              <label style="display:grid;gap:5px;font-size:0.84rem;font-weight:600;">
                Article Body * (separate paragraphs with a blank line)
                <textarea name="body_text" rows="9" placeholder="Paste or write the full article text here..." style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.92rem;line-height:1.55;font-weight:400;resize:vertical;">${esc(initial.body_text || "")}</textarea>
              </label>
              <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:4px;">
                <button type="button" id="art-modal-cancel" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:600;">Cancel</button>
                <button type="submit" style="padding:8px 16px;border-radius:8px;border:none;background:#0284c7;color:#fff;cursor:pointer;font-weight:600;">${mode === "edit" ? "Save Changes" : "Publish Article"}</button>
              </div>
            </form>
          `;

          document.body.appendChild(backdrop);
          const form = backdrop.querySelector("#art-composer-form");
          const errBox = backdrop.querySelector("#art-modal-err");
          const titleInput = form.elements.title;
          const bodyInput = form.elements.body_text;

          const cleanup = (val) => {
            document.removeEventListener("keydown", onKey);
            backdrop.remove();
            resolve(val);
          };
          const onKey = (e) => {
            if (e.key === "Escape") cleanup(null);
          };
          document.addEventListener("keydown", onKey);
          backdrop.querySelector("#art-modal-close").addEventListener("click", () => cleanup(null));
          backdrop.querySelector("#art-modal-cancel").addEventListener("click", () => cleanup(null));
          backdrop.addEventListener("click", (e) => {
            if (e.target === backdrop) cleanup(null);
          });

          form.addEventListener("submit", (e) => {
            e.preventDefault();
            const title = String(form.elements.title.value || "").trim();
            const category = String(form.elements.category.value || "").trim() || "Study Techniques";
            const hero_image_url = String(form.elements.hero_image_url.value || "").trim();
            const instructions = String(form.elements.instructions.value || "").trim();
            const body_text = String(form.elements.body_text.value || "").trim();
            if (!title || !body_text) {
              errBox.textContent = "Title and article body are both required.";
              errBox.style.display = "block";
              return;
            }
            cleanup({ title, category, hero_image_url, instructions, body_text });
          });

          setTimeout(() => titleInput.focus(), 30);
        });
      }

      host.querySelector("#art-add").addEventListener("click", async () => {
        const payload = await openArticleEditor("create");
        if (!payload) return;
        try {
          statusMsg = "";
          const out = await apiCall("/api/study-articles", "POST", payload);
          if (out.article) activeId = out.article.id;
          await refresh();
        } catch (err) {
          statusMsg = err.message;
          render();
        }
      });

      host.querySelector("#art-edit").addEventListener("click", async () => {
        const payload = await openArticleEditor("edit", current);
        if (!payload) return;
        try {
          statusMsg = "";
          await apiCall("/api/study-articles/" + current.id, "PUT", payload);
          await refresh();
        } catch (err) {
          statusMsg = err.message;
          render();
        }
      });

      host.querySelector("#art-del").addEventListener("click", async () => {
        if (!confirm("Delete this article?")) return;
        try {
          statusMsg = "";
          await apiCall("/api/study-articles/" + current.id, "DELETE");
          await refresh();
        } catch (err) {
          statusMsg = err.message;
          render();
        }
      });
    }

    render();
    refresh();
  }

  window.ISFArticleBank = { mountArticleBank };
})();
