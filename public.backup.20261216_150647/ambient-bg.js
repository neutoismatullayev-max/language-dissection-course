(function () {
  const path = window.location.pathname.toLowerCase();

  function getPageGlassPalette(pathname) {
    if (pathname.includes("speaking")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(219,234,254,0.46) 55%, rgba(196,181,253,0.36))",
        border: "rgba(147, 197, 253, 0.78)",
        shadow: "0 6px 18px rgba(59, 130, 246, 0.16), inset 0 1px 1.5px rgba(255,255,255,0.95)"
      };
    }
    if (pathname.includes("reading") || pathname.includes("writing") || pathname.includes("article")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(204,251,241,0.48) 55%, rgba(186,230,253,0.36))",
        border: "rgba(94, 234, 212, 0.78)",
        shadow: "0 6px 18px rgba(20, 184, 166, 0.15), inset 0 1px 1.5px rgba(255,255,255,0.95)"
      };
    }
    if (pathname.includes("mentor") || pathname.includes("dissection")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(243,232,255,0.48) 55%, rgba(252,231,243,0.38))",
        border: "rgba(216, 180, 254, 0.8)",
        shadow: "0 6px 18px rgba(139, 92, 246, 0.15), inset 0 1px 1.5px rgba(255,255,255,0.95)"
      };
    }
    if (pathname.includes("words") || pathname.includes("cambridge") || pathname.includes("lessons")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(254,243,199,0.5) 55%, rgba(224,242,254,0.38))",
        border: "rgba(253, 211, 77, 0.8)",
        shadow: "0 6px 18px rgba(217, 119, 6, 0.14), inset 0 1px 1.5px rgba(255,255,255,0.95)"
      };
    }
    return {
      bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(224,231,255,0.46) 55%, rgba(204,251,241,0.36))",
      border: "rgba(165, 180, 252, 0.78)",
      shadow: "0 6px 18px rgba(79, 70, 229, 0.14), inset 0 1px 1.5px rgba(255,255,255,0.95)"
    };
  }

  const palette = getPageGlassPalette(path);

  function applyGlassyIcons() {
    const styleId = "site-glassy-icon-styles";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        .glassy-icon-pill {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          background: ${palette.bg};
          border: 1px solid ${palette.border};
          box-shadow: ${palette.shadow};
          backdrop-filter: blur(10px) saturate(155%);
          -webkit-backdrop-filter: blur(10px) saturate(155%);
          overflow: hidden;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .glassy-icon-pill::before {
          content: "";
          position: absolute;
          top: 1px;
          left: 10%;
          width: 80%;
          height: 46%;
          border-radius: 999px;
          background: linear-gradient(180deg, rgba(255,255,255,0.88), rgba(255,255,255,0.05));
          pointer-events: none;
        }
        .glassy-icon-pill:hover {
          transform: translateY(-1px);
        }
      `;
      document.head.appendChild(style);
    }

    const candidates = document.querySelectorAll(
      "svg, .dock-btn > span:first-child, .card-icon, .nav-icon, .mode-icon, .badge-icon, [class*='icon'], [data-glass-icon]"
    );

    candidates.forEach((el) => {
      if (el.dataset.glassApplied === "1") return;
      if (el.closest("#site-ambient-bg")) return;

      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 24, height: 24 };
      if (rect.width > 120 || rect.height > 120) return;

      el.dataset.glassApplied = "1";
      el.classList.add("glassy-icon-pill");
      if (!el.style.padding && rect.width > 0 && rect.width < 44) {
        el.style.padding = "4px 6px";
      }
    });
  }

  function keepBackgroundBehindContent() {
    const backdropStyleId = "site-ambient-backdrop-rules";
    if (!document.getElementById(backdropStyleId)) {
      const style = document.createElement("style");
      style.id = backdropStyleId;
      style.textContent = `
        html {
          background-color: #f8fafc !important;
        }
        body {
          background-color: transparent !important;
          position: relative;
          z-index: 1;
        }
        #site-ambient-bg {
          z-index: -1 !important;
        }
      `;
      document.head.appendChild(style);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      applyGlassyIcons();
      keepBackgroundBehindContent();
    }, { once: true });
  } else {
    applyGlassyIcons();
    keepBackgroundBehindContent();
  }

  
})();
