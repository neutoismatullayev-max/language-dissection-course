(function initSiteLanguageSwitcher() {
  const LANG_KEY = "site_ui_lang_v1";
  const POS_KEY = "ui_lang_pos";
  const CACHE_PREFIX = "site_lang_cache_v1_";

  const LANGUAGES = [
    { code: "en", label: "English" },
    { code: "uz", label: "O'zbekcha" },
    { code: "ru", label: "Русский" },
    { code: "es", label: "Español" },
    { code: "fr", label: "Français" },
    { code: "de", label: "Deutsch" },
    { code: "ar", label: "العربية" },
    { code: "tr", label: "Türkçe" },
    { code: "ja", label: "日本語" },
    { code: "ko", label: "한국어" },
    { code: "zh", label: "中文" }
  ];

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);
  const origTextMap = new WeakMap();
  let translating = false;

  function ensureSwitcher() {
    let el = document.getElementById("ui-lang-select");
    if (!el) {
      el = document.createElement("select");
      el.id = "ui-lang-select";
      el.setAttribute("aria-label", "Site language");
      el.style.cssText = [
        "position:fixed",
        "right:16px",
        "bottom:16px",
        "z-index:99999",
        "padding:8px 12px",
        "border-radius:999px",
        "border:1px solid rgba(15,23,42,0.18)",
        "background:#ffffff",
        "color:#0f172a",
        "font-size:13px",
        "font-weight:700",
        "box-shadow:0 8px 24px rgba(15,23,42,0.16)",
        "cursor:grab",
        "touch-action:none",
        "user-select:none",
        "will-change:transform",
        "transition:none"
      ].join(";");
      for (const l of LANGUAGES) {
        const opt = document.createElement("option");
        opt.value = l.code;
        opt.textContent = l.label;
        el.appendChild(opt);
      }
      document.body.appendChild(el);
    } else if (!el.options || el.options.length <= 1) {
      el.innerHTML = "";
      for (const l of LANGUAGES) {
        const opt = document.createElement("option");
        opt.value = l.code;
        opt.textContent = l.label;
        el.appendChild(opt);
      }
    }

    el.style.willChange = "transform";
    el.style.transition = "none";
    el.style.touchAction = "none";

    let x = 0;
    let y = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
        x = saved.x;
        y = saved.y;
      }
    } catch (_) {}

    const clampAndApply = (nx, ny) => {
      const rect = el.getBoundingClientRect();
      const pad = 8;
      const minX = -rect.left + pad;
      const maxX = window.innerWidth - rect.right - pad;
      const minY = -rect.top + pad;
      const maxY = window.innerHeight - rect.bottom - pad;
      if (rect.width > 0 && rect.height > 0) {
        x = Math.max(Math.min(nx, Math.max(minX, 0)), Math.min(minX, 0));
        y = Math.max(Math.min(ny, Math.max(minY, 0)), Math.min(minY, 0));
        if (maxX >= minX) x = Math.min(Math.max(nx, minX), maxX);
        if (maxY >= minY) y = Math.min(Math.max(ny, minY), maxY);
      } else {
        x = nx;
        y = ny;
      }
      el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    };

    requestAnimationFrame(() => clampAndApply(x, y));

    let dragging = false;
    let moved = false;
    let startClientX = 0;
    let startClientY = 0;
    let baseX = 0;
    let baseY = 0;
    let rafId = 0;
    let pendingX = x;
    let pendingY = y;
    let suppressChangeOnce = false;

    const flushFrame = () => {
      rafId = 0;
      clampAndApply(pendingX, pendingY);
    };

    const onDown = (ev) => {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      dragging = true;
      moved = false;
      startClientX = pt.clientX;
      startClientY = pt.clientY;
      baseX = x;
      baseY = y;
      el.style.transition = "none";
      el.style.cursor = "grabbing";
    };

    const onMove = (ev) => {
      if (!dragging) return;
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      const dx = pt.clientX - startClientX;
      const dy = pt.clientY - startClientY;
      if (!moved && Math.hypot(dx, dy) > 5) {
        moved = true;
        suppressChangeOnce = true;
      }
      if (!moved) return;
      if (ev.cancelable) ev.preventDefault();
      pendingX = baseX + dx;
      pendingY = baseY + dy;
      if (!rafId) rafId = requestAnimationFrame(flushFrame);
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      el.style.cursor = "grab";
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (moved) {
        clampAndApply(pendingX, pendingY);
        try {
          localStorage.setItem(POS_KEY, JSON.stringify({ x, y }));
        } catch (_) {}
        setTimeout(() => {
          suppressChangeOnce = false;
        }, 80);
      }
    };

    el.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });

    el.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp, { passive: true });
    window.addEventListener("touchcancel", onUp, { passive: true });

    el.addEventListener("change", (ev) => {
      if (suppressChangeOnce) {
        ev.preventDefault();
        return;
      }
      const nextLang = el.value || "en";
      try {
        localStorage.setItem(LANG_KEY, nextLang);
      } catch (_) {}
      applyLanguage(nextLang);
    });

    return el;
  }

  function collectTextNodes() {
    const out = [];
    if (!document.body) return out;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node || !node.parentElement) return NodeFilter.FILTER_REJECT;
        if (node.parentElement.closest("#ui-lang-select")) return NodeFilter.FILTER_REJECT;
        let p = node.parentElement;
        while (p && p !== document.body) {
          if (SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
          p = p.parentElement;
        }
        const raw = node.nodeValue || "";
        if (!raw.trim() || !/[A-Za-zÀ-ÖØ-öø-ÿА-Яа-яЁёЎўҚқҒғҲҳ]/.test(raw)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) {
      if (!origTextMap.has(n)) {
        origTextMap.set(n, n.nodeValue);
      }
      out.push(n);
    }
    return out;
  }

  function loadCache(lang) {
    try {
      return JSON.parse(localStorage.getItem(CACHE_PREFIX + lang) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveCache(lang, cacheObj) {
    try {
      localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(cacheObj));
    } catch (_) {}
  }

  async function applyLanguage(lang) {
    const target = String(lang || "en").trim().toLowerCase();
    const nodes = collectTextNodes();

    if (target === "en" || target === "english") {
      for (const node of nodes) {
        if (origTextMap.has(node)) {
          node.nodeValue = origTextMap.get(node);
        }
      }
      document.documentElement.setAttribute("lang", "en");
      return;
    }

    if (translating) return;
    translating = true;

    try {
      document.documentElement.setAttribute("lang", target);
      const cache = loadCache(target);
      const missingSet = new Set();

      for (const node of nodes) {
        const orig = origTextMap.get(node) || node.nodeValue;
        const trimmed = orig.trim();
        if (trimmed && !Object.prototype.hasOwnProperty.call(cache, trimmed)) {
          missingSet.add(trimmed);
        }
      }

      const missingList = Array.from(missingSet);
      for (let i = 0; i < missingList.length; i += 60) {
        const batch = missingList.slice(i, i + 60);
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetLang: target, texts: batch }),
          cache: "no-store"
        });
        if (!res.ok) continue;
        const data = await res.json();
        if (Array.isArray(data?.translations)) {
          batch.forEach((src, idx) => {
            const tr = data.translations[idx];
            if (typeof tr === "string" && tr.trim()) {
              cache[src] = tr.trim();
            }
          });
        }
      }

      saveCache(target, cache);

      for (const node of nodes) {
        const orig = origTextMap.get(node) || node.nodeValue;
        const trimmed = orig.trim();
        const translated = cache[trimmed];
        if (translated) {
          node.nodeValue = orig.replace(trimmed, translated);
        }
      }
    } catch (_) {
    } finally {
      translating = false;
    }
  }

  function boot() {
    const selectEl = ensureSwitcher();
    let savedLang = "en";
    try {
      savedLang = localStorage.getItem(LANG_KEY) || "en";
    } catch (_) {}
    selectEl.value = savedLang;
    if (savedLang && savedLang !== "en") {
      applyLanguage(savedLang);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
