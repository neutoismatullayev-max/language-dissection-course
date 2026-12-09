(function () {
  if (window.__isfUpdaterMounted) return;
  window.__isfUpdaterMounted = true;

  const VERSION_KEY = "isf_installed_version";
  let waitingWorker = null;
  let refreshing = false;

  function showUpdatePill(onApply, labelText) {
    if (document.getElementById("isf-update-pill")) return;
    const pill = document.createElement("div");
    pill.id = "isf-update-pill";
    pill.setAttribute("role", "status");
    pill.style.cssText = [
      "position:fixed",
      "left:50%",
      "bottom:calc(18px + env(safe-area-inset-bottom, 0px))",
      "transform:translateX(-50%)",
      "z-index:99999",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "max-width:calc(100% - 24px)",
      "padding:10px 14px",
      "border-radius:999px",
      "background:#111827",
      "color:#f9fafb",
      "font:500 13px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
      "box-shadow:0 10px 28px rgba(0,0,0,0.32)",
      "border:1px solid rgba(255,255,255,0.16)"
    ].join(";");

    const dot = document.createElement("span");
    dot.style.cssText = "width:8px;height:8px;border-radius:50%;background:#38bdf8;flex:none;";

    const text = document.createElement("span");
    text.textContent = labelText || "Update ISF available";

    const btn = document.createElement("button");
    btn.id = "isf-update-now-btn";
    btn.type = "button";
    btn.textContent = "Update";
    btn.style.cssText = [
      "border:0",
      "border-radius:999px",
      "padding:6px 12px",
      "background:#38bdf8",
      "color:#0f172a",
      "font-weight:700",
      "font-size:12px",
      "cursor:pointer",
      "-webkit-tap-highlight-color:transparent"
    ].join(";");

    const closeBtn = document.createElement("button");
    closeBtn.id = "isf-update-dismiss-btn";
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Dismiss");
    closeBtn.innerHTML = "&times;";
    closeBtn.style.cssText = [
      "border:0",
      "background:transparent",
      "color:#9ca3af",
      "font-size:16px",
      "line-height:1",
      "cursor:pointer",
      "padding:0 2px",
      "-webkit-tap-highlight-color:transparent"
    ].join(";");

    pill.appendChild(dot);
    pill.appendChild(text);
    pill.appendChild(btn);
    pill.appendChild(closeBtn);
    document.body.appendChild(pill);

    btn.onclick = onApply;
    closeBtn.onclick = () => pill.remove();
  }

  async function applyUpdate(latestVersion) {
    if (latestVersion) {
      try { localStorage.setItem(VERSION_KEY, latestVersion); } catch (_) {}
    }
    if ("caches" in window) {
      const keys = await caches.keys().catch(() => []);
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => {})));
    }
    if (waitingWorker) {
      try { waitingWorker.postMessage({ type: "SKIP_WAITING" }); } catch (_) {}
      setTimeout(() => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      }, 400);
      return;
    }
    window.location.reload();
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        window.__isfSwReg = reg;
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          showUpdatePill(() => applyUpdate(null));
        }
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              waitingWorker = nw;
              showUpdatePill(() => applyUpdate(null));
            }
          });
        });
        reg.update().catch(() => {});
      })
      .catch(() => {});
  }

  async function checkServerVersion(forcePrompt) {
    if (!navigator.onLine) {
      return { ok: false, status: "Offline — using local device cache" };
    }
    try {
      if (window.__isfSwReg && typeof window.__isfSwReg.update === "function") {
        await window.__isfSwReg.update().catch(() => {});
      }
      const res = await fetch("/api/version?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return { ok: false, status: "Version check unavailable" };
      const data = await res.json();
      const remoteVer = String(data.version || "").trim();
      if (!remoteVer) return { ok: false, status: "No version tag returned" };

      const localVer = localStorage.getItem(VERSION_KEY);
      if (!localVer) {
        localStorage.setItem(VERSION_KEY, remoteVer);
        if (forcePrompt) {
          showUpdatePill(() => applyUpdate(remoteVer), `ISF ${remoteVer.slice(0, 8)} ready`);
          return { ok: true, version: remoteVer, status: "Update prompt shown" };
        }
        return { ok: true, version: remoteVer, status: `Up to date (${remoteVer.slice(0, 8)})` };
      }
      if (localVer !== remoteVer || forcePrompt) {
        showUpdatePill(() => applyUpdate(remoteVer), `Update ISF (${remoteVer.slice(0, 8)})`);
        return { ok: true, version: remoteVer, status: `New build detected (${remoteVer.slice(0, 8)})` };
      }
      return { ok: true, version: remoteVer, status: `Up to date (${remoteVer.slice(0, 8)})` };
    } catch (_) {
      return { ok: false, status: "Could not reach server" };
    }
  }

  window.__isfUpdater = {
    checkNow: () => checkServerVersion(false),
    triggerPrompt: () => checkServerVersion(true),
    getStoredVersion: () => {
      try { return localStorage.getItem(VERSION_KEY) || "none"; } catch (_) { return "none"; }
    }
  };

  window.addEventListener("load", () => setTimeout(() => checkServerVersion(false), 1500));
  window.addEventListener("online", () => checkServerVersion(false));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkServerVersion(false);
  });
})();
