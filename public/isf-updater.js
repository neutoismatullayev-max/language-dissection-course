(function () {
  if (window.__isfUpdaterMounted) return;
  window.__isfUpdaterMounted = true;

  const VERSION_KEY = "isf_installed_version";
  let waitingWorker = null;
  let refreshing = false;

  function showUpdatePill(onApply) {
    if (document.getElementById("isf-update-pill")) return;
    const pill = document.createElement("div");
    pill.id = "isf-update-pill";
    pill.setAttribute("role", "status");
    pill.style.cssText = [
      "position:fixed",
      "left:50%",
      "bottom:18px",
      "transform:translateX(-50%)",
      "z-index:99999",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "padding:10px 14px",
      "border-radius:999px",
      "background:rgba(17,24,39,0.94)",
      "color:#f9fafb",
      "font:500 13px/1.2 system-ui,-apple-system,sans-serif",
      "box-shadow:0 10px 28px rgba(0,0,0,0.32)",
      "backdrop-filter:blur(10px)",
      "border:1px solid rgba(255,255,255,0.14)"
    ].join(";");

    pill.innerHTML = `
      <span style="width:8px;height:8px;border-radius:50%;background:#38bdf8;flex:none;"></span>
      <span>Update ISF available</span>
      <button id="isf-update-now-btn" type="button" style="
        border:0;border-radius:999px;padding:6px 12px;
        background:#38bdf8;color:#0f172a;font-weight:700;font-size:12px;cursor:pointer;
      ">Update</button>
      <button id="isf-update-dismiss-btn" type="button" aria-label="Dismiss" style="
        border:0;background:transparent;color:#9ca3af;font-size:16px;line-height:1;cursor:pointer;padding:0 2px;
      ">&times;</button>
    `;

    document.body.appendChild(pill);
    document.getElementById("isf-update-now-btn").onclick = onApply;
    document.getElementById("isf-update-dismiss-btn").onclick = () => pill.remove();
  }

  async function applyUpdate(latestVersion) {
    if (latestVersion) {
      try { localStorage.setItem(VERSION_KEY, latestVersion); } catch (_) {}
    }
    if ("caches" in window) {
      const keys = await caches.keys().catch(() => []);
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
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

  async function checkServerVersion() {
    if (!navigator.onLine) return;
    try {
      const res = await fetch("/api/version?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const remoteVer = String(data.version || "").trim();
      if (!remoteVer) return;

      const localVer = localStorage.getItem(VERSION_KEY);
      if (!localVer) {
        localStorage.setItem(VERSION_KEY, remoteVer);
        return;
      }
      if (localVer !== remoteVer) {
        showUpdatePill(() => applyUpdate(remoteVer));
      }
    } catch (_) {}
  }

  window.addEventListener("load", () => setTimeout(checkServerVersion, 1500));
  window.addEventListener("online", checkServerVersion);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkServerVersion();
  });
})();
