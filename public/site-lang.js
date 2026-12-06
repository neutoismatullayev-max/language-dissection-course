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

  function applyLiquidGlassStyle(el) {
    el.style.position = "fixed";
    el.style.right = "16px";
    el.style.bottom = "16px";
    el.style.left = "auto";
    el.style.top = "auto";
    el.style.zIndex = "99999";
    el.style.padding = "9px 14px";
    el.style.borderRadius = "999px";
    el.style.border = "1px solid rgba(255, 255, 255, 0.52)";
    el.style.background = "linear-gradient(135deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.16))";
    el.style.backdropFilter = "blur(18px) saturate(185%)";
    el.style.webkitBackdropFilter = "blur(18px) saturate(185%)";
    el.style.color = "#0f172a";
    el.style.fontSize = "13px";
    el.style.fontWeight = "700";
    el.style.letterSpacing = "0.01em";
    el.style.boxShadow =
      "0 10px 28px rgba(15, 23, 42, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.75), inset 0 -1px 2px rgba(255, 255, 255, 0.2)";
    el.style.cursor = "grab";
    el.style.touchAction = "none";
    el.style.userSelect = "none";
    el.style.webkitUserSelect = "none";
    el.style.willChange = "transform";
    el.style.transition = "none";
    el.style.webkitTransition = "none";
  }

  function ensureSwitcher() {
    let el = document.getElementById("ui-lang-select");
    if (!el) {
      el = document.createElement("select");
      el.id = "ui-lang-select";
      el.setAttribute("aria-label", "Site language");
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

    applyLiquidGlassStyle(el);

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
      const pad = 6;
      if (rect.width > 0 && rect.height > 0) {
        const baseLeft = rect.left - x;
        const baseTop = rect.top - y;
        const minX = pad - baseLeft;
        const maxX = window.innerWidth - rect.width - pad - baseLeft;
        const minY = pad - baseTop;
        const maxY = window.innerHeight - rect.height - pad - baseTop;
        x = maxX >= minX ? Math.min(Math.max(nx, minX), maxX) : nx;
        y = maxY >= minY ? Math.min(Math.max(ny, minY), maxY) : ny;
      } else {
        x = nx;
        y = ny;
      }
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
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

    const getPoint = (ev) => {
      if (ev.touches && ev.touches.length) return ev.touches[0];
      if (ev.changedTouches && ev.changedTouches.length) return ev.changedTouches[0];
      return ev;
    };

    const onDown = (ev) => {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
      const pt = getPoint(ev);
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
      const pt = getPoint(ev);
      const dx = pt.clientX - startClientX;
      const dy = pt.clientY - startClientY;
      if (!moved && Math.hypot(dx, dy) > 4) {
        moved = true;
        suppressChangeOnce = true;
      }
      if (!moved) return;
      if (ev.cancelable) ev.preventDefault();
      pendingX = baseX + dx;
      pendingY = baseY + dy;
      if (!rafId) {
        rafId = requestAnimationFrame(flushFrame);
      }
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

    el.addEventListener("mousedown", onDown, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: false });
    window.addEventListener("mouseup", onUp, { passive: true });

    window.addEventListener("resize", () => clampAndApply(x, y), { passive: true });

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
