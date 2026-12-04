(function () {
  const SEED_TOPICS = [
    { id: 1, part: 1, title: "Art", description: "Part 1 speaking questions and teacher model answers on visual art and galleries.", status: "Not Started", practiced_count: 0, target_count: 4, samples: [
      { id: 101, title: "Art — Teacher Sample 1", prompt_text: "Do you like visiting art galleries?", sample_response: "I actually do when I'm in the mood for a quiet afternoon, especially exhibitions with bold photography or contemporary installations.", teacher_note: "Natural hedging ('actually') + specific detail." }
    ]},
    { id: 2, part: 1, title: "Chocolate", description: "Part 1 prompts on sweets, cacao flavors, and gifting chocolate.", status: "Not Started", practiced_count: 0, target_count: 4, samples: [] },
    { id: 3, part: 1, title: "Doing Sport at School", description: "Part 1 questions on physical education, school teams, and fitness habits.", status: "Not Started", practiced_count: 0, target_count: 4, samples: [] },
    { id: 4, part: 1, title: "Happiness", description: "Part 1 prompts about everyday joy, routines, and what lifts mood.", status: "Not Started", practiced_count: 0, target_count: 4, samples: [] },
    { id: 5, part: 1, title: "Jewellery", description: "Part 1 questions on accessories, keepsakes, and special occasions.", status: "Not Started", practiced_count: 0, target_count: 4, samples: [] }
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

  function mountSpeakingBank(hostId = "speaking-bank-root") {
    const host = document.getElementById(hostId);
    if (!host) return;

    let state = {
      part: 1,
      q: "",
      topics: SEED_TOPICS,
      expandedId: null,
      statusMsg: ""
    };

    async function refresh() {
      try {
        const qs = new URLSearchParams({ part: String(state.part), q: state.q });
        const data = await apiCall("/api/speaking?" + qs.toString());
        if (Array.isArray(data.topics) && !data.fallback) {
          state.topics = data.topics;
        }
      } catch (err) {
        state.statusMsg = err.message;
      }
      render();
    }

    function render() {
      const filtered = state.topics.filter((t) => {
        const partOk = Number(t.part) === Number(state.part);
        const ql = state.q.trim().toLowerCase();
        const qOk = !ql || t.title.toLowerCase().includes(ql) || (t.description || "").toLowerCase().includes(ql);
        return partOk && qOk;
      });

      host.innerHTML = `
        <section style="max-width:1040px;margin:24px auto 48px;padding:0 16px;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;box-shadow:0 4px 16px rgba(15,23,42,0.04);">
            <div style="text-align:center;margin-bottom:20px;">
              <span style="display:inline-block;background:#eff6ff;color:#0284c7;font-size:0.78rem;font-weight:700;padding:4px 12px;border-radius:999px;margin-bottom:8px;">Speaking Practice</span>
              <h2 style="margin:0;font-size:1.75rem;color:#0f172a;">IELTS Speaking Practice &amp; Teacher Samples</h2>
              <p style="margin:6px auto 0;max-width:580px;color:#475569;font-size:0.92rem;">Browse speaking topics by part, inspect teacher sample responses, and edit or add topics &amp; samples directly in PostgreSQL.</p>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:14px;">
              <input id="spk-search" type="search" value="${state.q.replace(/"/g, "&quot;")}" placeholder="Search questions or topics..." style="flex:1;min-width:220px;padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.9rem;" />
              <div style="display:inline-flex;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
                ${[1, 2, 3].map((p) => `<button type="button" data-part="${p}" class="spk-part-btn" style="padding:9px 14px;border:none;cursor:pointer;font-weight:600;font-size:0.85rem;background:${state.part === p ? "#0f172a" : "#ffffff"};color:${state.part === p ? "#ffffff" : "#334155"};">Part ${p}</button>`).join("")}
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:18px;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <input id="spk-admin-token" type="password" value="${getToken()}" placeholder="Admin Token to edit/add" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.82rem;" />
                <button type="button" id="spk-save-token" style="padding:6px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">Set Token</button>
              </div>
              <button type="button" id="spk-add-topic" style="padding:7px 12px;border:none;background:#0284c7;color:#fff;border-radius:6px;font-size:0.82rem;cursor:pointer;font-weight:600;">+ Add Topic (Part ${state.part})</button>
            </div>

            ${state.statusMsg ? `<div style="margin-bottom:12px;padding:8px 12px;background:#fef2f2;color:#b91c1c;border-radius:8px;font-size:0.84rem;">${state.statusMsg}</div>` : ""}

            <div style="display:grid;gap:12px;">
              ${filtered.map((t) => {
                const samples = Array.isArray(t.samples) ? t.samples : [];
                const isOpen = state.expandedId === t.id;
                const pct = t.target_count > 0 ? Math.min(100, Math.round(((t.practiced_count || 0) / t.target_count) * 100)) : 0;
                return `
                  <div style="border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;padding:14px 16px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                      <button type="button" data-toggle-topic="${t.id}" style="display:flex;align-items:center;gap:12px;background:none;border:none;padding:0;text-align:left;cursor:pointer;flex:1;">
                        <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;background:#f1f5f9;color:#334155;font-weight:700;">${isOpen ? "⌄" : "›"}</span>
                        <div style="flex:1;">
                          <div style="font-weight:700;color:#0f172a;font-size:1rem;">${t.title}</div>
                          <div style="font-size:0.8rem;color:#64748b;margin-top:2px;">${t.practiced_count || 0}/${t.target_count || 4} practiced &nbsp;•&nbsp; <span style="color:#059669;font-weight:600;">${samples.length} samples</span></div>
                          <div style="height:4px;background:#e2e8f0;border-radius:999px;margin-top:8px;overflow:hidden;">
                            <div style="width:${pct}%;height:100%;background:#0284c7;"></div>
                          </div>
                        </div>
                      </button>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:0.75rem;font-weight:600;color:#475569;border:1px solid #cbd5e1;padding:4px 10px;border-radius:999px;background:#f8fafc;">${t.status || "Not Started"}</span>
                        <button type="button" data-edit-topic="${t.id}" style="padding:4px 8px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;font-size:0.76rem;cursor:pointer;">Edit</button>
                        <button type="button" data-del-topic="${t.id}" style="padding:4px 8px;border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:6px;font-size:0.76rem;cursor:pointer;">Del</button>
                      </div>
                    </div>

                    ${isOpen ? `
                      <div style="margin-top:14px;padding-top:14px;border-top:1px solid #e2e8f0;display:grid;gap:10px;">
                        ${t.description ? `<p style="margin:0;font-size:0.86rem;color:#475569;">${t.description}</p>` : ""}
                        <div>
                          <button type="button" data-add-sample="${t.id}" style="padding:6px 10px;border:1px solid #0284c7;background:#eff6ff;color:#0369a1;border-radius:6px;font-size:0.8rem;font-weight:600;cursor:pointer;">+ Add Firdavs's Response</button>
                        </div>
                        ${samples.length ? samples.map((s) => `
                          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;display:grid;gap:6px;">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                              <strong style="font-size:0.9rem;color:#0f172a;">${s.title}</strong>
                              <div style="display:flex;gap:6px;">
                                <button type="button" data-edit-sample="${s.id}" data-topic-id="${t.id}" style="padding:3px 8px;border:1px solid #cbd5e1;background:#fff;border-radius:5px;font-size:0.75rem;cursor:pointer;">Edit Sample</button>
                                <button type="button" data-del-sample="${s.id}" style="padding:3px 8px;border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:5px;font-size:0.75rem;cursor:pointer;">Delete</button>
                              </div>
                            </div>
                            ${s.prompt_text ? `<div style="font-size:0.84rem;color:#334155;"><strong>Prompt:</strong> ${s.prompt_text}</div>` : ""}
                            ${s.sample_response ? `<div style="font-size:0.86rem;color:#0f172a;line-height:1.5;"><strong>Firdavs's Response:</strong> ${s.sample_response}</div>` : ""}
                            ${s.teacher_note ? `<div style="font-size:0.8rem;color:#047857;"><strong>Coaching Note:</strong> ${s.teacher_note}</div>` : ""}
                            ${s.audio_url ? `<div style="margin-top:6px;"><audio controls src="${s.audio_url}" style="height:32px;max-width:100%;"></audio></div>` : ""}
                          </div>
                        `).join("") : `<div style="font-size:0.84rem;color:#64748b;">No teacher sample responses yet for this topic.</div>`}
                      </div>
                    ` : ""}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </section>
      `;

      host.querySelector("#spk-search").addEventListener("input", (e) => {
        state.q = e.target.value;
        render();
      });

      host.querySelectorAll(".spk-part-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.part = Number(btn.getAttribute("data-part"));
          state.expandedId = null;
          refresh();
        });
      });

      host.querySelector("#spk-save-token").addEventListener("click", () => {
        setToken(host.querySelector("#spk-admin-token").value);
        state.statusMsg = "";
        refresh();
      });

      host.querySelector("#spk-add-topic").addEventListener("click", async () => {
        const title = await glassPrompt("New Speaking Topic title (Part " + state.part + "):");
        if (!title) return;
        const description = await glassPrompt("Short description (optional):") || "";
        try {
          state.statusMsg = "";
          await apiCall("/api/speaking/topics", "POST", { part: state.part, title, description });
          await refresh();
        } catch (err) {
          state.statusMsg = err.message;
          render();
        }
      });

      host.querySelectorAll("[data-toggle-topic]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.getAttribute("data-toggle-topic"));
          state.expandedId = state.expandedId === id ? null : id;
          render();
        });
      });

      host.querySelectorAll("[data-edit-topic]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-edit-topic"));
          const current = state.topics.find((x) => x.id === id);
          if (!current) return;
          const title = await glassPrompt("Topic title:", current.title);
          if (title === null) return;
          const status = await glassPrompt("Status (e.g. Not Started, In Progress, Completed):", current.status || "Not Started");
          if (status === null) return;
          try {
            state.statusMsg = "";
            await apiCall("/api/speaking/topics/" + id, "PUT", { title, status });
            await refresh();
          } catch (err) {
            state.statusMsg = err.message;
            render();
          }
        });
      });

      host.querySelectorAll("[data-del-topic]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-del-topic"));
          if (!confirm("Delete this speaking topic and its samples?")) return;
          try {
            state.statusMsg = "";
            await apiCall("/api/speaking/topics/" + id, "DELETE");
            await refresh();
          } catch (err) {
            state.statusMsg = err.message;
            render();
          }
        });
      });

      host.querySelectorAll("[data-add-sample]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const topicId = Number(btn.getAttribute("data-add-sample"));
          const title = await glassPrompt("Response title:", "Firdavs's Response");
          if (!title) return;
          const prompt_text = await glassPrompt("Speaking question / prompt:") || "";
          const sample_response = await glassPrompt("Firdavs's response / transcript:") || "";
          const teacher_note = await glassPrompt("Coaching / band note:") || "";
          const audio_url = await glassPrompt("Recorded audio URL (optional):") || "";
          try {
            state.statusMsg = "";
            state.expandedId = topicId;
            await apiCall("/api/speaking/topics/" + topicId + "/samples", "POST", {
              title,
              prompt_text,
              sample_response,
              teacher_note,
              audio_url: String(audio_url).trim()
            });
            await refresh();
          } catch (err) {
            state.statusMsg = err.message;
            render();
          }
        });
      });

      host.querySelectorAll("[data-edit-sample]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const sampleId = Number(btn.getAttribute("data-edit-sample"));
          const topicId = Number(btn.getAttribute("data-topic-id"));
          const topic = state.topics.find((t) => t.id === topicId);
          const cur = (topic && topic.samples || []).find((s) => s.id === sampleId);
          if (!cur) return;
          const title = await glassPrompt("Sample title:", cur.title);
          if (title === null) return;
          const sample_response = await glassPrompt("Firdavs's response:", cur.sample_response || "");
          if (sample_response === null) return;
          const teacher_note = await glassPrompt("Coaching note:", cur.teacher_note || "");
          if (teacher_note === null) return;
          const audio_url = await glassPrompt("Recorded audio URL (optional):", cur.audio_url || "");
          if (audio_url === null) return;
          try {
            state.statusMsg = "";
            state.expandedId = topicId;
            await apiCall("/api/speaking/samples/" + sampleId, "PUT", { title, sample_response, teacher_note, audio_url: String(audio_url).trim() });
            await refresh();
          } catch (err) {
            state.statusMsg = err.message;
            render();
          }
        });
      });

      host.querySelectorAll("[data-del-sample]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const sampleId = Number(btn.getAttribute("data-del-sample"));
          if (!confirm("Delete this teacher sample?")) return;
          try {
            state.statusMsg = "";
            await apiCall("/api/speaking/samples/" + sampleId, "DELETE");
            await refresh();
          } catch (err) {
            state.statusMsg = err.message;
            render();
          }
        });
      });
    }

    render();
    refresh();
  }

  window.ISFSpeakingBank = { mountSpeakingBank };
})();
