(function () {
  const SEED_PROMPTS = [
    {
      id: 1,
      task_type: "Task 2",
      title: "Automated Feedback vs. Human Teacher Revision",
      level: "Bands 7–8",
      instructions: "Spend about 40 minutes on this task. Write at least 250 words. State a clear position in your introduction and support each body paragraph with concrete reasoning rather than general slogans.",
      prompt_text: "Some people believe automated language tools can replace human writing teachers for everyday feedback, while others argue that human guidance remains essential for nuance and structure. Discuss both views and give your own opinion.",
      sample_response: "Automated tools excel at catching surface mechanics quickly, yet sustained growth in argument logic and tone still benefits from human critique that reads intent behind an unconventional sentence.",
      rubric_json: [
        "Task Response: Clear stance maintained across introduction, body paragraphs, and conclusion.",
        "Coherence & Cohesion: Topic sentences carry clear progression without mechanical linkers.",
        "Lexical Resource & Grammar: Accurate collocations, hedging verbs, and varied sentence clauses."
      ]
    }
  ];

  function getToken() {
    try { return localStorage.getItem("isf_admin_token") || ""; } catch (_) { return ""; }
  }
  function setToken(t) {
    try { if (t) localStorage.setItem("isf_admin_token", t.trim()); else localStorage.removeItem("isf_admin_token"); } catch (_) {}
  }
  function countWords(txt) {
    const clean = String(txt || "").trim();
    return clean ? clean.split(/\s+/).length : 0;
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

  function mountWritingBank(hostId = "writing-bank-root") {
    const host = document.getElementById(hostId);
    if (!host) return;

    let prompts = SEED_PROMPTS;
    let drafts = {};
    let showModel = {};
    let statusMsg = "";

    async function refresh() {
      try {
        const data = await apiCall("/api/writing");
        if (Array.isArray(data.prompts) && !data.fallback && data.prompts.length) {
          prompts = data.prompts;
        }
      } catch (err) {
        statusMsg = err.message;
      }
      render();
    }

    function render() {
      host.innerHTML = `
        <section style="max-width:1040px;margin:24px auto 32px;padding:0 16px;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;box-shadow:0 4px 16px rgba(15,23,42,0.04);">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;">
              <div>
                <span style="display:inline-block;background:#fffbeb;color:#b45309;font-size:0.76rem;font-weight:700;padding:3px 10px;border-radius:999px;">Writing Studio</span>
                <h2 style="margin:6px 0 0;font-size:1.55rem;color:#0f172a;">Editable Writing Prompts, Instructions &amp; Draft Lab</h2>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <input id="wrt-token" type="password" value="${getToken()}" placeholder="Admin Token" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.82rem;" />
                <button type="button" id="wrt-save-token" style="padding:6px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">Set Token</button>
                <button type="button" id="wrt-add" style="padding:7px 12px;border:none;background:#d97706;color:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">+ New Prompt</button>
              </div>
            </div>

            ${statusMsg ? `<div style="margin-bottom:12px;padding:8px 12px;background:#fef2f2;color:#b91c1c;border-radius:8px;font-size:0.84rem;">${statusMsg}</div>` : ""}

            <div style="display:grid;gap:18px;">
              ${prompts.map((p) => {
                const draftVal = drafts[p.id] || "";
                const wc = countWords(draftVal);
                const modelOpen = Boolean(showModel[p.id]);
                const rubric = Array.isArray(p.rubric_json) ? p.rubric_json : [];
                return `
                  <article style="border:1px solid #e2e8f0;border-radius:12px;padding:18px;background:#f8fafc;display:grid;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                      <div>
                        <span style="font-size:0.75rem;font-weight:700;color:#b45309;">${p.task_type || "Task 2"} • ${p.level || "Bands 7–8"}</span>
                        <h3 style="margin:4px 0 0;font-size:1.15rem;color:#0f172a;">${p.title}</h3>
                      </div>
                      <div style="display:flex;gap:6px;">
                        <button type="button" data-toggle-model="${p.id}" style="padding:5px 9px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;">${modelOpen ? "Hide Sample" : "Model & Rubric"}</button>
                        <button type="button" data-edit-wrt="${p.id}" style="padding:5px 9px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;">Edit</button>
                        <button type="button" data-del-wrt="${p.id}" style="padding:5px 9px;border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:6px;font-size:0.78rem;cursor:pointer;">Delete</button>
                      </div>
                    </div>

                    ${p.instructions ? `<div style="background:#fffbeb;border-left:4px solid #d97706;padding:10px 12px;border-radius:6px;font-size:0.86rem;color:#78350f;"><strong>Task Instructions:</strong> ${p.instructions}</div>` : ""}

                    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;font-size:0.94rem;line-height:1.6;color:#0f172a;">
                      <strong>Prompt:</strong> ${p.prompt_text || ""}
                    </div>

                    <div>
                      <textarea data-draft="${p.id}" rows="5" placeholder="Write your response draft here..." style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;font-size:0.9rem;line-height:1.55;">${draftVal}</textarea>
                      <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:#64748b;margin-top:4px;">
                        <span>Live Draft Pad</span>
                        <span><strong>${wc}</strong> words</span>
                      </div>
                    </div>

                    ${modelOpen ? `
                      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;display:grid;gap:8px;">
                        <strong style="font-size:0.88rem;color:#0f172a;">Teacher Sample Excerpt</strong>
                        <p style="margin:0;font-size:0.88rem;color:#334155;line-height:1.55;">${p.sample_response || "No model excerpt added yet."}</p>
                        ${rubric.length ? `
                          <ul style="margin:4px 0 0;padding-left:18px;font-size:0.83rem;color:#047857;display:grid;gap:4px;">
                            ${rubric.map((r) => `<li>${r}</li>`).join("")}
                          </ul>
                        ` : ""}
                      </div>
                    ` : ""}
                  </article>
                `;
              }).join("")}
            </div>
          </div>
        </section>
      `;

      host.querySelector("#wrt-save-token").addEventListener("click", () => {
        setToken(host.querySelector("#wrt-token").value);
        statusMsg = "";
        refresh();
      });

      host.querySelectorAll("[data-draft]").forEach((ta) => {
        ta.addEventListener("input", () => {
          const id = Number(ta.getAttribute("data-draft"));
          drafts[id] = ta.value;
          const nextCounter = ta.parentElement && ta.parentElement.querySelector("strong");
          if (nextCounter) nextCounter.textContent = String(countWords(ta.value));
        });
      });

      host.querySelectorAll("[data-toggle-model]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.getAttribute("data-toggle-model"));
          showModel[id] = !showModel[id];
          render();
        });
      });

      host.querySelector("#wrt-add").addEventListener("click", async () => {
        const title = await glassPrompt("Writing prompt title:");
        if (!title) return;
        const task_type = await glassPrompt("Task type (e.g. Task 1, Task 2):", "Task 2") || "Task 2";
        const instructions = await glassPrompt("Task instructions:") || "";
        const prompt_text = await glassPrompt("Prompt question:") || "";
        const sample_response = await glassPrompt("Model response excerpt:") || "";
        try {
          statusMsg = "";
          await apiCall("/api/writing", "POST", { task_type, title, instructions, prompt_text, sample_response, rubric_json: [] });
          await refresh();
        } catch (err) {
          statusMsg = err.message;
          render();
        }
      });

      host.querySelectorAll("[data-edit-wrt]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-edit-wrt"));
          const cur = prompts.find((x) => x.id === id);
          if (!cur) return;
          const title = await glassPrompt("Title:", cur.title);
          if (title === null) return;
          const instructions = await glassPrompt("Task instructions:", cur.instructions || "");
          if (instructions === null) return;
          const prompt_text = await glassPrompt("Prompt question:", cur.prompt_text || "");
          if (prompt_text === null) return;
          const sample_response = await glassPrompt("Model response excerpt:", cur.sample_response || "");
          if (sample_response === null) return;
          try {
            statusMsg = "";
            await apiCall("/api/writing/" + id, "PUT", { title, instructions, prompt_text, sample_response });
            await refresh();
          } catch (err) {
            statusMsg = err.message;
            render();
          }
        });
      });

      host.querySelectorAll("[data-del-wrt]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-del-wrt"));
          if (!confirm("Delete this writing prompt?")) return;
          try {
            statusMsg = "";
            await apiCall("/api/writing/" + id, "DELETE");
            await refresh();
          } catch (err) {
            statusMsg = err.message;
            render();
          }
        });
      });
    }

    render();
    refresh();
  }

  window.ISFWritingBank = { mountWritingBank };
})();
