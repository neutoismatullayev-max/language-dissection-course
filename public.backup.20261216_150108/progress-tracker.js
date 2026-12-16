(function () {
  if (window.__isfProgressTrackerMounted) return;
  window.__isfProgressTrackerMounted = true;

  const STORAGE_KEY = "isf_device_progress_v1";
  const DB_NAME = "isf_device_storage_db";
  const STORE_NAME = "snapshots";

  function todayKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatShortDate(dayStr) {
    const today = todayKey();
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterday = todayKey(y);
    const parts = String(dayStr).split("-");
    const dt = parts.length === 3 ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) : new Date();
    const label = dt.toLocaleDateString([], { month: "short", day: "numeric" });
    if (dayStr === today) return `Today · ${label}`;
    if (dayStr === yesterday) return `Yesterday · ${label}`;
    return label;
  }

  function formatTime(isoStr) {
    try {
      return new Date(isoStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "--:--";
    }
  }

  function defaultState() {
    return {
      entries: [],
      progress: {
        pagesVisited: [],
        speakingCount: 0,
        dissectionsCount: 0,
        notesCount: 0,
        masteryPct: 0
      },
      dailyEnhancements: {}
    };
  }

  function loadState() {
    const fallback = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      return {
        entries: Array.isArray(p.entries) ? p.entries : [],
        progress: {
          pagesVisited: Array.isArray(p.progress?.pagesVisited) ? p.progress.pagesVisited : [],
          speakingCount: Number(p.progress?.speakingCount || 0),
          dissectionsCount: Number(p.progress?.dissectionsCount || 0),
          notesCount: Number(p.progress?.notesCount || 0),
          masteryPct: Number(p.progress?.masteryPct || 0)
        },
        dailyEnhancements:
          p.dailyEnhancements && typeof p.dailyEnhancements === "object" ? p.dailyEnhancements : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  function mirrorToIndexedDB(state) {
    try {
      if (!("indexedDB" in window)) return;
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(state, STORAGE_KEY);
        } catch (_) {}
      };
    } catch (_) {}
  }

  function computeMastery(st) {
    const raw =
      st.progress.speakingCount * 4 +
      st.progress.dissectionsCount * 3 +
      st.progress.notesCount * 2 +
      st.progress.pagesVisited.length * 3;
    return Math.min(100, raw);
  }

  function saveState(st) {
    st.progress.masteryPct = computeMastery(st);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
    mirrorToIndexedDB(st);
  }

  function computeStreak(dailyEnhancements) {
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const k = todayKey(cursor);
      if (dailyEnhancements[k] && dailyEnhancements[k].entriesCount > 0) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        if (i === 0) {
          cursor.setDate(cursor.getDate() - 1);
          continue;
        }
        break;
      }
    }
    return Math.max(1, streak);
  }

  let state = loadState();
  const pageName = window.location.pathname || "/";
  const sessionStartMs = Date.now();
  const enteredAt = new Date(sessionStartMs).toISOString();
  const day = todayKey();
  let settingsStatusMsg = "";

  function logCurrentVisit() {
    if (!state.progress.pagesVisited.includes(pageName)) {
      state.progress.pagesVisited.push(pageName);
    }
    state.entries.unshift({ path: pageName, enteredAt, online: Boolean(navigator.onLine) });
    state.entries = state.entries.slice(0, 30);

    if (!state.dailyEnhancements[day]) {
      state.dailyEnhancements[day] = {
        entriesCount: 0,
        speaking: 0,
        dissections: 0,
        notes: 0,
        enhancements: 0,
        firstEntry: enteredAt,
        lastEntry: enteredAt
      };
    }
    state.dailyEnhancements[day].entriesCount += 1;
    state.dailyEnhancements[day].lastEntry = enteredAt;
    saveState(state);
  }

  logCurrentVisit();

  let activeTab = "entry"; // "entry" | "progress" | "daily" | "settings"
  let isPanelOpen = false;

  function addActivity(kind) {
    const curDay = todayKey();
    const nowIso = new Date().toISOString();
    if (!state.dailyEnhancements[curDay]) {
      state.dailyEnhancements[curDay] = {
        entriesCount: 0,
        speaking: 0,
        dissections: 0,
        notes: 0,
        enhancements: 0,
        firstEntry: nowIso,
        lastEntry: nowIso
      };
    }
    const dRec = state.dailyEnhancements[curDay];
    dRec.lastEntry = nowIso;
    dRec.enhancements += 1;
    if (kind === "speaking") {
      state.progress.speakingCount += 1;
      dRec.speaking += 1;
    } else if (kind === "dissection") {
      state.progress.dissectionsCount += 1;
      dRec.dissections += 1;
    } else if (kind === "note") {
      state.progress.notesCount += 1;
      dRec.notes += 1;
    }
    saveState(state);
    updateBadge();
    if (isPanelOpen) renderPanel();
  }

  let lastSpeakingReport = "";
  try { lastSpeakingReport = String(localStorage.getItem("last_speaking_report_html") || ""); } catch (_) {}

  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function (...args) {
      const res = await origFetch.apply(this, args);
      try {
        const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
        if (res.ok && url.includes("/api/dissect")) addActivity("dissection");
        if (res.ok && url.includes("/api/speaking-practice/session")) addActivity("speaking");
      } catch (_) {}
      return res;
    };
  }

  setInterval(() => {
    try {
      const curReport = String(localStorage.getItem("last_speaking_report_html") || "");
      if (curReport && curReport !== lastSpeakingReport) {
        lastSpeakingReport = curReport;
        addActivity("speaking");
      }
    } catch (_) {}
    if (isPanelOpen && activeTab === "entry") {
      const activeEl = document.getElementById("isf-active-mins");
      if (activeEl) {
        const mins = String(Math.max(1, Math.floor((Date.now() - sessionStartMs) / 60000))).padStart(2, "0");
        activeEl.textContent = `${mins}m`;
      }
    }
  }, 5000);

  function updateBadge() {
    const pill = document.getElementById("isf-workspace-pill");
    if (!pill) return;
    if (activeTab === "progress") {
      pill.textContent = `Progress · ${state.progress.masteryPct}%`;
    } else if (activeTab === "daily") {
      pill.textContent = `Daily Log`;
    } else if (activeTab === "settings") {
      pill.textContent = `Settings · ${formatTime(enteredAt)}`;
    } else {
      pill.textContent = `Entered · ${formatTime(enteredAt)}`;
    }
  }

  function renderPanelBody() {
    const todayRec = state.dailyEnhancements[day] || { enhancements: 0, speaking: 0, dissections: 0, notes: 0 };
    const activeMins = String(Math.max(1, Math.floor((Date.now() - sessionStartMs) / 60000))).padStart(2, "0");
    const streakDays = computeStreak(state.dailyEnhancements);

    if (activeTab === "progress") {
      const todayDelta = todayRec.enhancements * 3;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-weight:700;font-size:13px;color:#0f172a;">Learning Progress</span>
          <span style="font-weight:700;font-size:12px;color:#16a34a;">+${todayDelta}% today</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:#334155;margin-bottom:6px;">
          <span>Overall Curriculum Mastery</span>
          <strong>${state.progress.masteryPct}%</strong>
        </div>
        <div style="height:8px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-bottom:12px;">
          <div style="height:100%;width:${state.progress.masteryPct}%;background:#2563eb;border-radius:999px;"></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
          <div style="border:1px solid #cbd5e1;border-radius:10px;padding:8px 6px;background:#f8fafc;">
            <div style="font-weight:700;font-size:15px;color:#0f172a;">${state.progress.speakingCount}</div>
            <div style="font-size:11px;color:#64748b;">Speaking</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:10px;padding:8px 6px;background:#f8fafc;">
            <div style="font-weight:700;font-size:15px;color:#0f172a;">${state.progress.dissectionsCount}</div>
            <div style="font-size:11px;color:#64748b;">Dissections</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:10px;padding:8px 6px;background:#f8fafc;">
            <div style="font-weight:700;font-size:15px;color:#0f172a;">${state.progress.notesCount}</div>
            <div style="font-size:11px;color:#64748b;">Notes</div>
          </div>
        </div>
      `;
    }

    if (activeTab === "daily") {
      const days = Object.keys(state.dailyEnhancements).sort().reverse().slice(0, 7);
      const cards = days.map((dKey) => {
        const item = state.dailyEnhancements[dKey];
        const parts = [];
        if (item.speaking) parts.push(`${item.speaking} speaking`);
        if (item.dissections) parts.push(`${item.dissections} dissection${item.dissections > 1 ? "s" : ""}`);
        if (item.notes) parts.push(`${item.notes} note${item.notes > 1 ? "s" : ""}`);
        if (!parts.length) parts.push(`${item.entriesCount} entry check${item.entriesCount > 1 ? "s" : ""}`);
        return `
          <div style="border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;padding:9px 11px;margin-bottom:7px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12.5px;color:#0f172a;">${formatShortDate(dKey)}</strong>
              <span style="font-weight:700;font-size:12px;color:#15803d;">+${item.enhancements} enhancements</span>
            </div>
            <div style="font-size:11.5px;color:#475569;margin-top:3px;">
              Entered ${formatTime(item.firstEntry)} · ${parts.join(" · ")}
            </div>
          </div>
        `;
      }).join("");

      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-weight:700;font-size:13px;color:#0f172a;">Daily Enhancements</span>
          <span style="font-size:11.5px;color:#64748b;">By Day</span>
        </div>
        ${cards || `<div style="font-size:12px;color:#64748b;">No daily records yet.</div>`}
      `;
    }

    if (activeTab === "settings") {
      const storedVer = window.__isfUpdater ? window.__isfUpdater.getStoredVersion() : "dev-1";
      const swSupported = "serviceWorker" in navigator;
      const isStandalone =
        window.matchMedia?.("(display-mode: standalone)")?.matches || Boolean(navigator.standalone);
      return `
        <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:8px;">App Settings & Device Storage</div>
        <div style="border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;padding:10px;margin-bottom:8px;font-size:12px;color:#334155;">
          <div><strong>Build Version:</strong> ${storedVer}</div>
          <div><strong>Storage:</strong> On-device (localStorage + IndexedDB)</div>
          <div><strong>Offline Shell:</strong> ${swSupported ? "Enabled" : "Browser default"} · ${isStandalone ? "App/PWA" : "Browser"}</div>
          <div><strong>Daily Fair-Use Cap:</strong> 15 dissections · 5 speaking / day</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <button id="isf-check-update-btn" type="button" style="border:0;border-radius:8px;padding:7px 11px;background:#2563eb;color:#ffffff;font-weight:600;font-size:12px;cursor:pointer;-webkit-tap-highlight-color:transparent;">
            Check Update ISF
          </button>
          <button id="isf-reset-progress-btn" type="button" style="border:1px solid #cbd5e1;border-radius:8px;padding:7px 11px;background:#ffffff;color:#0f172a;font-weight:600;font-size:12px;cursor:pointer;-webkit-tap-highlight-color:transparent;">
            Reset Local Progress
          </button>
        </div>
        <div id="isf-settings-msg" style="font-size:11.5px;color:#2563eb;min-height:16px;">${settingsStatusMsg}</div>
      `;
    }

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-weight:700;font-size:13px;color:#0f172a;">Session Entry Log</span>
        <span style="font-weight:700;font-size:11.5px;color:#2563eb;">${navigator.onLine ? "Live" : "Offline"}</span>
      </div>
      <div style="border-left:3px solid #2563eb;background:#f1f5f9;border-radius:8px;padding:9px 11px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:12.5px;color:#0f172a;">${formatShortDate(day)} · ${formatTime(enteredAt)}</strong>
          <span style="font-size:11.5px;color:#475569;">
            Active: <strong id="isf-active-mins">${activeMins}m</strong> · Streak: <strong>${streakDays}d</strong>
          </span>
        </div>
      </div>
    `;
  }

  function bindSettingsActions() {
    const checkBtn = document.getElementById("isf-check-update-btn");
    const resetBtn = document.getElementById("isf-reset-progress-btn");
    if (checkBtn) {
      checkBtn.onclick = async () => {
        settingsStatusMsg = "Checking version & service worker...";
        const msgEl = document.getElementById("isf-settings-msg");
        if (msgEl) msgEl.textContent = settingsStatusMsg;
        if (window.__isfUpdater) {
          const res = await window.__isfUpdater.triggerPrompt();
          settingsStatusMsg = res?.status || "Checked";
        } else {
          settingsStatusMsg = "Updater ready";
        }
        if (msgEl) msgEl.textContent = settingsStatusMsg;
      };
    }
    if (resetBtn) {
      resetBtn.onclick = () => {
        state = defaultState();
        logCurrentVisit();
        settingsStatusMsg = "Local device progress reset for fresh start.";
        updateBadge();
        renderPanel();
      };
    }
  }

  function renderPanel() {
    let panel = document.getElementById("isf-workspace-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "isf-workspace-panel";
      panel.style.cssText = [
        "position:fixed",
        "right:calc(14px + env(safe-area-inset-right, 0px))",
        "bottom:calc(58px + env(safe-area-inset-bottom, 0px))",
        "width:380px",
        "max-width:calc(100% - 28px)",
        "max-height:70vh",
        "overflow-y:auto",
        "-webkit-overflow-scrolling:touch",
        "z-index:99998",
        "padding:14px",
        "border-radius:16px",
        "background:#ffffff",
        "color:#0f172a",
        "font:400 12.5px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
        "border:1px solid #cbd5e1",
        "box-shadow:0 18px 42px rgba(15,23,42,0.22)"
      ].join(";");
      document.body.appendChild(panel);
    }

    const tabStyle = (t) =>
      `border:0;border-radius:999px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;` +
      (activeTab === t ? "background:#2563eb;color:#ffffff;" : "background:#f1f5f9;color:#334155;");

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;border-bottom:1px solid #e2e8f0;margin-bottom:10px;gap:6px;flex-wrap:wrap;">
        <strong style="font-size:13px;color:#0f172a;">Workspace Header</strong>
        <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
          <button type="button" data-isf-tab="entry" style="${tabStyle("entry")}">Entry</button>
          <button type="button" data-isf-tab="progress" style="${tabStyle("progress")}">Progress</button>
          <button type="button" data-isf-tab="daily" style="${tabStyle("daily")}">Daily Log</button>
          <button type="button" data-isf-tab="settings" style="${tabStyle("settings")}">Settings</button>
          <button id="isf-panel-close" type="button" aria-label="Close" style="border:0;background:transparent;color:#64748b;font-size:16px;cursor:pointer;padding:0 2px;-webkit-tap-highlight-color:transparent;">&times;</button>
        </div>
      </div>
      <div id="isf-panel-content">${renderPanelBody()}</div>
    `;

    panel.querySelectorAll("[data-isf-tab]").forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.getAttribute("data-isf-tab");
        settingsStatusMsg = "";
        updateBadge();
        renderPanel();
      };
    });
    document.getElementById("isf-panel-close").onclick = () => {
      isPanelOpen = false;
      panel.remove();
    };
    if (activeTab === "settings") {
      bindSettingsActions();
    }
  }

  function mountPill() {
    if (document.getElementById("isf-workspace-pill")) return;
    const btn = document.createElement("button");
    btn.id = "isf-workspace-pill";
    btn.type = "button";
    btn.style.cssText = [
      "position:fixed",
      "right:calc(14px + env(safe-area-inset-right, 0px))",
      "bottom:calc(14px + env(safe-area-inset-bottom, 0px))",
      "z-index:99997",
      "padding:7px 13px",
      "border-radius:999px",
      "border:1.5px solid #2563eb",
      "background:#ffffff",
      "color:#2563eb",
      "font:700 12px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
      "cursor:pointer",
      "-webkit-tap-highlight-color:transparent",
      "box-shadow:0 8px 20px rgba(15,23,42,0.14)"
    ].join(";");
    btn.onclick = () => {
      isPanelOpen = !isPanelOpen;
      if (isPanelOpen) {
        renderPanel();
      } else {
        const el = document.getElementById("isf-workspace-panel");
        if (el) el.remove();
      }
    };
    document.body.appendChild(btn);
    updateBadge();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountPill);
  } else {
    mountPill();
  }
})();
