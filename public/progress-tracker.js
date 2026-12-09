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

  function formatTime(isoStr) {
    try {
      return new Date(isoStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "--:--";
    }
  }

  function loadState() {
    const fallback = {
      entries: [],
      progress: {
        pagesVisited: [],
        dissectionsObserved: 0,
        speakingReportsObserved: 0,
        milestones: 0
      },
      dailyEnhancements: {}
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        progress: {
          pagesVisited: Array.isArray(parsed.progress?.pagesVisited) ? parsed.progress.pagesVisited : [],
          dissectionsObserved: Number(parsed.progress?.dissectionsObserved || 0),
          speakingReportsObserved: Number(parsed.progress?.speakingReportsObserved || 0),
          milestones: Number(parsed.progress?.milestones || 0)
        },
        dailyEnhancements:
          parsed.dailyEnhancements && typeof parsed.dailyEnhancements === "object"
            ? parsed.dailyEnhancements
            : {}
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
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(state, STORAGE_KEY);
        } catch (_) {}
      };
    } catch (_) {}
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    mirrorToIndexedDB(state);
  }

  const state = loadState();
  const pageName = window.location.pathname || "/";
  const enteredAt = new Date().toISOString();
  const day = todayKey();

  if (!state.progress.pagesVisited.includes(pageName)) {
    state.progress.pagesVisited.push(pageName);
  }
  state.entries.unshift({ path: pageName, enteredAt, online: Boolean(navigator.onLine) });
  state.entries = state.entries.slice(0, 30);

  if (!state.dailyEnhancements[day]) {
    state.dailyEnhancements[day] = {
      entriesCount: 0,
      dissections: 0,
      speakingSessions: 0,
      firstEntry: enteredAt,
      lastEntry: enteredAt
    };
  }
  state.dailyEnhancements[day].entriesCount += 1;
  state.dailyEnhancements[day].lastEntry = enteredAt;
  saveState(state);

  function recordEnhancement(kind) {
    const curDay = todayKey();
    if (!state.dailyEnhancements[curDay]) {
      state.dailyEnhancements[curDay] = {
        entriesCount: 0,
        dissections: 0,
        speakingSessions: 0,
        firstEntry: new Date().toISOString(),
        lastEntry: new Date().toISOString()
      };
    }
    state.dailyEnhancements[curDay].lastEntry = new Date().toISOString();
    if (kind === "dissection") {
      state.progress.dissectionsObserved += 1;
      state.dailyEnhancements[curDay].dissections += 1;
    } else if (kind === "speaking") {
      state.progress.speakingReportsObserved += 1;
      state.dailyEnhancements[curDay].speakingSessions += 1;
    }
    state.progress.milestones =
      state.progress.pagesVisited.length +
      state.progress.dissectionsObserved +
      state.progress.speakingReportsObserved;
    saveState(state);
    refreshPillText();
  }

  // Passive read-only observer for existing storage outputs & network responses
  let lastSeenReport = "";
  try {
    lastSeenReport = String(localStorage.getItem("last_speaking_report_html") || "");
  } catch (_) {}

  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function (...args) {
      const res = await origFetch.apply(this, args);
      try {
        const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
        if (res.ok && url.includes("/api/dissect")) {
          recordEnhancement("dissection");
        }
      } catch (_) {}
      return res;
    };
  }

  setInterval(() => {
    try {
      const currentReport = String(localStorage.getItem("last_speaking_report_html") || "");
      if (currentReport && currentReport !== lastSeenReport) {
        lastSeenReport = currentReport;
        recordEnhancement("speaking");
      }
    } catch (_) {}
  }, 2000);

  function renderDrawer() {
    const existing = document.getElementById("isf-progress-drawer");
    if (existing) {
      existing.remove();
      return;
    }

    const latest = state.entries[0];
    const totalScore = Math.min(
      100,
      state.progress.pagesVisited.length * 15 +
        state.progress.dissectionsObserved * 10 +
        state.progress.speakingReportsObserved * 15
    );
    const days = Object.keys(state.dailyEnhancements).sort().reverse().slice(0, 10);

    const drawer = document.createElement("div");
    drawer.id = "isf-progress-drawer";
    drawer.style.cssText = [
      "position:fixed",
      "right:14px",
      "bottom:56px",
      "width:min(360px,calc(100vw - 28px))",
      "max-height:70vh",
      "overflow-y:auto",
      "z-index:99998",
      "padding:14px",
      "border-radius:14px",
      "background:rgba(15,23,42,0.96)",
      "color:#f8fafc",
      "font:400 12.5px/1.45 system-ui,-apple-system,sans-serif",
      "border:1px solid rgba(148,163,184,0.25)",
      "box-shadow:0 16px 40px rgba(0,0,0,0.45)"
    ].join(";");

    const daysHtml = days.length
      ? days
          .map((d) => {
            const info = state.dailyEnhancements[d];
            return `<div style="padding:8px 10px;border-radius:10px;background:rgba(30,41,59,0.75);margin-bottom:6px;">
              <div style="display:flex;justify-content:space-between;font-weight:600;">
                <span>${d}</span>
                <span style="color:#38bdf8;">${formatTime(info.firstEntry)} – ${formatTime(info.lastEntry)}</span>
              </div>
              <div style="color:#cbd5e1;font-size:11.5px;margin-top:2px;">
                Entries: ${info.entriesCount} · Dissections: ${info.dissections} · Speaking: ${info.speakingSessions}
              </div>
            </div>`;
          })
          .join("")
      : `<div style="color:#94a3b8;">No daily enhancements recorded yet.</div>`;

    drawer.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:13.5px;">Device Learning Progress</strong>
        <button id="isf-progress-close" type="button" style="border:0;background:transparent;color:#94a3b8;font-size:16px;cursor:pointer;">&times;</button>
      </div>
      <div style="font-size:11.5px;color:#94a3b8;margin-bottom:8px;">
        Stored on this device (${navigator.onLine ? "Online" : "Offline"}) · Last entry: ${latest ? formatTime(latest.enteredAt) : "--:--"}
      </div>
      <div style="height:7px;border-radius:999px;background:rgba(51,65,85,0.9);overflow:hidden;margin-bottom:8px;">
        <div style="height:100%;width:${totalScore}%;background:#38bdf8;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11.5px;color:#cbd5e1;margin-bottom:12px;">
        <span>Pages: ${state.progress.pagesVisited.length}</span>
        <span>Dissections: ${state.progress.dissectionsObserved}</span>
        <span>Speaking: ${state.progress.speakingReportsObserved}</span>
      </div>
      <div style="font-weight:600;margin-bottom:6px;">Daily Enhancements</div>
      ${daysHtml}
    `;

    document.body.appendChild(drawer);
    document.getElementById("isf-progress-close").onclick = () => drawer.remove();
  }

  function refreshPillText() {
    const btn = document.getElementById("isf-progress-pill");
    if (!btn) return;
    btn.textContent = `Progress · ${formatTime(enteredAt)} · +${state.progress.milestones}`;
  }

  function mountPill() {
    if (document.getElementById("isf-progress-pill")) return;
    const btn = document.createElement("button");
    btn.id = "isf-progress-pill";
    btn.type = "button";
    btn.style.cssText = [
      "position:fixed",
      "right:14px",
      "bottom:14px",
      "z-index:99997",
      "padding:7px 12px",
      "border-radius:999px",
      "border:1px solid rgba(148,163,184,0.3)",
      "background:rgba(15,23,42,0.9)",
      "color:#f8fafc",
      "font:500 12px/1 system-ui,-apple-system,sans-serif",
      "cursor:pointer",
      "box-shadow:0 8px 20px rgba(0,0,0,0.28)"
    ].join(";");
    btn.onclick = renderDrawer;
    document.body.appendChild(btn);
    refreshPillText();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountPill);
  } else {
    mountPill();
  }
})();
