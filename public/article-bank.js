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

      const paragraphs = String(current.body_text || "")
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      const pageUrl = encodeURIComponent(window.location.href);
      const shareTitle = encodeURIComponent(current.title || "Article Study");

      host.innerHTML = `
        <section style="max-width:1100px;margin:24px auto 32px;padding:0 16px;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;box-shadow:0 4px 16px rgba(15,23,42,0.04);">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid #e2e8f0;">
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <input id="art-token" type="password" value="${getToken()}" placeholder="Admin Token" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.82rem;" />
                <button type="button" id="art-save-token" style="padding:6px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">Set Token</button>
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

                <div style="display:grid;gap:14px;font-size:0.96rem;line-height:1.72;color:#1e293b;">
                  ${paragraphs.map((p) => `<p style="margin:0;">${p}</p>`).join("")}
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

      host.querySelector("#art-save-token").addEventListener("click", () => {
        setToken(host.querySelector("#art-token").value);
        statusMsg = "";
        refresh();
      });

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

      host.querySelector("#art-add").addEventListener("click", async () => {
        const ask = async (label, defVal = "") => {
          if (typeof window.glassPrompt === "function") {
            return await window.glassPrompt(label, defVal);
          }
          return prompt(label, defVal);
        };
        const rawTitle = await ask("Article title:");
        if (rawTitle === null) return;
        const title = String(rawTitle).trim();
        if (!title) {
          statusMsg = "Please enter an article title before saving.";
          render();
          return;
        }
        const rawCategory = await ask("Category badge:", "Study Techniques");
        if (rawCategory === null) return;
        const category = String(rawCategory).trim() || "Study Techniques";

        const rawHero = await ask("Hero image URL:", "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80");
        if (rawHero === null) return;
        const hero_image_url = String(rawHero).trim();

        const rawInstructions = await ask("Study instructions:", "");
        if (rawInstructions === null) return;
        const instructions = String(rawInstructions).trim();

        const rawBody = await ask("Article body (separate paragraphs with blank lines):");
        if (rawBody === null) return;
        const body_text = String(rawBody).trim();
        if (!body_text) {
          statusMsg = "Please enter the article body text before saving.";
          render();
          return;
        }
        try {
          statusMsg = "";
          const out = await apiCall("/api/study-articles", "POST", { title, category, hero_image_url, instructions, body_text });
          if (out.article) activeId = out.article.id;
          await refresh();
        } catch (err) {
          statusMsg = err.message;
          render();
        }
      });

      host.querySelector("#art-edit").addEventListener("click", async () => {
        const title = prompt("Article title:", current.title);
        if (title === null) return;
        const category = prompt("Category badge:", current.category || "Study Techniques");
        if (category === null) return;
        const hero_image_url = prompt("Hero image URL:", current.hero_image_url || "");
        if (hero_image_url === null) return;
        const instructions = prompt("Study instructions:", current.instructions || "");
        if (instructions === null) return;
        const body_text = prompt("Article body:", current.body_text || "");
        if (body_text === null) return;
        try {
          statusMsg = "";
          await apiCall("/api/study-articles/" + current.id, "PUT", { title, category, hero_image_url, instructions, body_text });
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
