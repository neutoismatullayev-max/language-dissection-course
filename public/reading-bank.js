(function () {
  const SEED_PASSAGES = [
    {
      id: 1,
      title: "How Qualifying Modifiers Shift Meaning in Academic Passages",
      subtitle: "Reading Dissection & Evidence Mapping",
      level: "Bands 6.5–7.5",
      instructions: "Read the instructions first: underline hedging verbs and limiting clauses before answering True / False / Not Given questions.",
      passage_body: "Early studies suggested that brief breaks improved recall only when learners avoided screens altogether. However, later classroom trials found that short walks without notifications helped even when paired with a single-task audio review, provided the break lasted under ten minutes.",
      questions_json: [
        {
          question: "Later trials showed short walks helped only if learners took no audio review.",
          answer: "False",
          explanation: "The passage states they helped even when paired with a single-task audio review under ten minutes."
        },
        {
          question: "Breaks lasting longer than ten minutes were tested in every classroom trial.",
          answer: "Not Given",
          explanation: "The ten-minute limit is noted, but whether longer breaks were tested across every trial is not stated."
        }
      ]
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

  function mountReadingBank(hostId = "reading-bank-root") {
    const host = document.getElementById(hostId);
    if (!host) return;

    let passages = SEED_PASSAGES;
    let revealed = {};
    let statusMsg = "";

    async function refresh() {
      try {
        const data = await apiCall("/api/reading");
        if (Array.isArray(data.passages) && !data.fallback && data.passages.length) {
          passages = data.passages;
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
                <span style="display:inline-block;background:#ecfdf5;color:#047857;font-size:0.76rem;font-weight:700;padding:3px 10px;border-radius:999px;">Reading Dissection</span>
                <h2 style="margin:6px 0 0;font-size:1.55rem;color:#0f172a;">Editable Reading Passages &amp; Study Instructions</h2>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <input id="rdg-token" type="password" value="${getToken()}" placeholder="Admin Token" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.82rem;" />
                <button type="button" id="rdg-save-token" style="padding:6px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">Set Token</button>
                <button type="button" id="rdg-add" style="padding:7px 12px;border:none;background:#059669;color:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">+ New Passage</button>
              </div>
            </div>

            ${statusMsg ? `<div style="margin-bottom:12px;padding:8px 12px;background:#fef2f2;color:#b91c1c;border-radius:8px;font-size:0.84rem;">${statusMsg}</div>` : ""}

            <div style="display:grid;gap:18px;">
              ${passages.map((p) => {
                const qs = Array.isArray(p.questions_json) ? p.questions_json : [];
                return `
                  <article style="border:1px solid #e2e8f0;border-radius:12px;padding:18px;background:#f8fafc;display:grid;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                      <div>
                        <span style="font-size:0.75rem;font-weight:700;color:#059669;">${p.level || "Bands 6.5–7.5"}</span>
                        <h3 style="margin:4px 0 2px;font-size:1.15rem;color:#0f172a;">${p.title}</h3>
                        ${p.subtitle ? `<div style="font-size:0.84rem;color:#64748b;">${p.subtitle}</div>` : ""}
                      </div>
                      <div style="display:flex;gap:6px;">
                        <button type="button" data-edit-rdg="${p.id}" style="padding:5px 9px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;">Edit</button>
                        <button type="button" data-del-rdg="${p.id}" style="padding:5px 9px;border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:6px;font-size:0.78rem;cursor:pointer;">Delete</button>
                      </div>
                    </div>

                    ${p.instructions ? `<div style="background:#eff6ff;border-left:4px solid #2563eb;padding:10px 12px;border-radius:6px;font-size:0.86rem;color:#1e3a8a;"><strong>Study Instructions:</strong> ${p.instructions}</div>` : ""}

                    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;font-size:0.94rem;line-height:1.65;color:#0f172a;">
                      ${p.passage_body || ""}
                    </div>

                    ${qs.length ? `
                      <div style="display:grid;gap:8px;">
                        <strong style="font-size:0.86rem;color:#334155;">Comprehension &amp; Evidence Checks</strong>
                        ${qs.map((q, idx) => {
                          const key = p.id + "-" + idx;
                          const shown = Boolean(revealed[key]);
                          return `
                            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;">
                              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                                <span style="font-size:0.88rem;color:#0f172a;"><strong>Q${idx + 1}:</strong> ${q.question || ""}</span>
                                <button type="button" data-rev="${key}" style="padding:4px 8px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;font-size:0.75rem;cursor:pointer;">${shown ? "Hide Key" : "Show Key"}</button>
                              </div>
                              ${shown ? `<div style="margin-top:6px;font-size:0.82rem;color:#047857;"><strong>Answer:</strong> ${q.answer || ""} — ${q.explanation || ""}</div>` : ""}
                            </div>
                          `;
                        }).join("")}
                      </div>
                    ` : ""}
                  </article>
                `;
              }).join("")}
            </div>
          </div>
        </section>
      `;

      host.querySelector("#rdg-save-token").addEventListener("click", () => {
        setToken(host.querySelector("#rdg-token").value);
        statusMsg = "";
        refresh();
      });

      host.querySelector("#rdg-add").addEventListener("click", async () => {
        const title = await glassPrompt("Reading passage title:");
        if (!title) return;
        const instructions = await glassPrompt("Study instructions:") || "";
        const passage_body = await glassPrompt("Passage text:") || "";
        try {
          statusMsg = "";
          await apiCall("/api/reading", "POST", { title, instructions, passage_body, questions_json: [] });
          await refresh();
        } catch (err) {
          statusMsg = err.message;
          render();
        }
      });

      host.querySelectorAll("[data-rev]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-rev");
          revealed[k] = !revealed[k];
          render();
        });
      });

      host.querySelectorAll("[data-edit-rdg]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-edit-rdg"));
          const cur = passages.find((x) => x.id === id);
          if (!cur) return;
          const title = await glassPrompt("Title:", cur.title);
          if (title === null) return;
          const instructions = await glassPrompt("Study instructions:", cur.instructions || "");
          if (instructions === null) return;
          const passage_body = await glassPrompt("Passage text:", cur.passage_body || "");
          if (passage_body === null) return;
          try {
            statusMsg = "";
            await apiCall("/api/reading/" + id, "PUT", { title, instructions, passage_body });
            await refresh();
          } catch (err) {
            statusMsg = err.message;
            render();
          }
        });
      });

      host.querySelectorAll("[data-del-rdg]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-del-rdg"));
          if (!confirm("Delete this reading passage?")) return;
          try {
            statusMsg = "";
            await apiCall("/api/reading/" + id, "DELETE");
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

  window.ISFReadingBank = { mountReadingBank };
})();
