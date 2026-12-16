(function () {
  const EMAIL_STORAGE_KEY = "isfd_history_email";
  const TEMP_SESSION_KEY = "isfd_temp_history";

  function getSavedEmail() {
    return (localStorage.getItem(EMAIL_STORAGE_KEY) || "").trim().toLowerCase();
  }

  function setSavedEmail(email) {
    const clean = (email || "").trim().toLowerCase();
    if (clean) {
      localStorage.setItem(EMAIL_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(EMAIL_STORAGE_KEY);
    }
  }

  function getTempSessionItems() {
    try {
      const raw = sessionStorage.getItem(TEMP_SESSION_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function addTempSessionItem(entry) {
    const items = getTempSessionItems();
    items.unshift({
      ...entry,
      id: entry.id || crypto.randomUUID(),
      createdAt: entry.createdAt || new Date().toISOString(),
      ephemeral: true,
    });
    sessionStorage.setItem(TEMP_SESSION_KEY, JSON.stringify(items.slice(0, 50)));
  }

  function clearTempSessionItems() {
    sessionStorage.removeItem(TEMP_SESSION_KEY);
    fetch("/api/history/guest/clear", { method: "POST" }).catch(() => {});
  }

  window.addEventListener("pagehide", () => {
    if (!getSavedEmail()) {
      sessionStorage.removeItem(TEMP_SESSION_KEY);
    }
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureModalElement() {
    let modal = document.getElementById("isfd-history-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "isfd-history-modal";
    modal.style.cssText = `
      display: none; position: fixed; inset: 0; z-index: 9999;
      background: rgba(0, 0, 0, 0.65); align-items: center; justify-content: center;
      padding: 16px; font-family: system-ui, -apple-system, sans-serif;
    `;

    modal.innerHTML = `
      <div style="
        width: 100%; max-width: 420px; background: #141821; color: #f3f4f6;
        border: 1px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 20px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.45);
      ">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <h3 style="margin:0; font-size:18px;">Saved History</h3>
          <button id="isfd-modal-close" type="button" style="
            background:none; border:none; color:#9ca3af; font-size:20px; cursor:pointer;
          ">&times;</button>
        </div>
        <p style="margin:0 0 14px; font-size:13.5px; line-height:1.5; color:#cbd5e1;">
          Add your email to save and view your history. If you skip, your session stays temporary and is removed automatically.
        </p>
        <form id="isfd-email-form">
          <input
            id="isfd-email-input"
            type="email"
            required
            placeholder="you@example.com"
            style="
              width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 8px;
              border: 1px solid rgba(255,255,255,0.18); background: #0d1017; color: #fff;
              font-size: 14px; margin-bottom: 10px;
            "
          />
          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:#94a3b8; margin-bottom:14px; cursor:pointer;">
            <input id="isfd-import-temp" type="checkbox" checked />
            Save current temporary session items to this email
          </label>
          <div id="isfd-email-error" style="color:#f87171; font-size:12.5px; margin-bottom:10px; min-height:16px;"></div>
          <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
            <button id="isfd-skip-btn" type="button" style="
              padding: 9px 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.18);
              background: transparent; color: #e2e8f0; font-size: 13.5px; cursor:pointer;
            ">Skip for now</button>
            <button id="isfd-later-btn" type="button" style="
              padding: 9px 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);
              background: rgba(255,255,255,0.05); color: #cbd5e1; font-size: 13.5px; cursor:pointer;
            ">Later</button>
            <button id="isfd-save-email-btn" type="submit" style="
              padding: 9px 16px; border-radius: 8px; border: none;
              background: #2563eb; color: #fff; font-weight: 600; font-size: 13.5px; cursor:pointer;
            ">Save &amp; View History</button>
          </div>
        </form>
        <div id="isfd-history-list" style="margin-top:16px; max-height:220px; overflow:auto; display:none;"></div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => {
      modal.style.display = "none";
      const err = document.getElementById("isfd-email-error");
      if (err) err.textContent = "";
    };

    document.getElementById("isfd-modal-close").addEventListener("click", closeModal);
    document.getElementById("isfd-skip-btn").addEventListener("click", closeModal);
    document.getElementById("isfd-later-btn").addEventListener("click", closeModal);

    document.getElementById("isfd-email-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("isfd-email-input");
      const errEl = document.getElementById("isfd-email-error");
      const importGuestData = document.getElementById("isfd-import-temp").checked;
      const email = (input.value || "").trim().toLowerCase();

      if (!email) {
        errEl.textContent = "Please enter an email address.";
        return;
      }

      try {
        const res = await fetch("/api/history/link-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, importGuestData }),
        });
        const data = await res.json();
        if (!res.ok) {
          errEl.textContent = data.error || "Could not save email.";
          return;
        }
        setSavedEmail(email);
        if (importGuestData) {
          sessionStorage.removeItem(TEMP_SESSION_KEY);
        }
        renderSavedHistoryList(data.items || [], email);
      } catch {
        errEl.textContent = "Network error while saving email.";
      }
    });

    return modal;
  }

  function renderSavedHistoryList(items, email) {
    const listEl = document.getElementById("isfd-history-list");
    if (!listEl) return;
    listEl.style.display = "block";
    if (!items.length) {
      listEl.innerHTML = `<div style="font-size:13px; color:#94a3b8;">No saved history yet for <strong>${escapeHtml(email)}</strong>.</div>`;
      return;
    }
    listEl.innerHTML =
      `<div style="font-size:12px; color:#94a3b8; margin-bottom:8px;">Saved history for <strong>${escapeHtml(email)}</strong>:</div>` +
      items
        .map(
          (it) => `
          <div style="padding:8px 10px; border-radius:8px; background:rgba(255,255,255,0.04); margin-bottom:8px; font-size:13px;">
            <div style="font-weight:600;">${escapeHtml(it.title)}</div>
            ${it.summary ? `<div style="color:#cbd5e1; margin-top:2px;">${escapeHtml(it.summary)}</div>` : ""}
            <div style="color:#64748b; font-size:11px; margin-top:4px;">${new Date(it.createdAt).toLocaleString()}</div>
          </div>`
        )
        .join("");
  }

  window.ISFDHistory = {
    async openHistory() {
      const modal = ensureModalElement();
      const email = getSavedEmail();
      const input = document.getElementById("isfd-email-input");
      const listEl = document.getElementById("isfd-history-list");
      modal.style.display = "flex";

      if (email) {
        input.value = email;
        listEl.style.display = "block";
        listEl.innerHTML = `<div style="font-size:13px; color:#94a3b8;">Loading history...</div>`;
        const res = await fetch(`/api/history?email=${encodeURIComponent(email)}`);
        const data = await res.json();
        renderSavedHistoryList(data.items || [], email);
      } else {
        listEl.style.display = "none";
      }
    },

    async recordActivity({ title, summary, payload }) {
      const email = getSavedEmail();
      if (!email) {
        addTempSessionItem({ title, summary, payload });
      }
      await fetch("/api/history/entry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email || undefined, title, summary, payload }),
      }).catch(() => {});
    },

    clearTemporary: clearTempSessionItems,
    getEmail: getSavedEmail,
    clearEmail() {
      setSavedEmail("");
    },
  };
})();
