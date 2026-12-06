(function () {
  const path = window.location.pathname.toLowerCase();

  // Per-subpage glass tint palettes so icons match each section's character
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyGlassyIcons, { once: true });
  } else {
    applyGlassyIcons();
  }

  if (document.getElementById("site-ambient-bg")) return;

  const canvas = document.createElement("canvas");
  canvas.id = "site-ambient-bg";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "0",
    pointerEvents: "none",
    opacity: "0.95"
  });

  Array.from(document.body.children).forEach((el) => {
    if (el.id === "site-ambient-bg" || el.id === "student-menu-wrap") return;
    const computed = window.getComputedStyle(el);
    if (computed.position === "static") {
      el.style.position = "relative";
    }
    const curZ = parseInt(computed.zIndex, 10);
    if (!el.style.zIndex && (Number.isNaN(curZ) || curZ === 0)) {
      el.style.zIndex = "1";
    }
  });

  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let phase = 0;
  let lastTime = performance.now();

  // Deterministic pseudo-random helper so flake distribution feels organic yet consistent
  function rand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  const flakeCount = 135;
  const flakes = Array.from({ length: flakeCount }, (_, i) => {
    const r1 = rand(i + 1.1);
    const r2 = rand(i + 2.7);
    const r3 = rand(i + 4.3);
    const r4 = rand(i + 6.9);
    const r5 = rand(i + 9.2);

    // Depth layer: 0 = distant sharp mist, 1 = mid crisp flakes, 2 = large foreground flakes
    const layer = r1 < 0.45 ? 0 : r1 < 0.8 ? 1 : 2;
    const radius =
      layer === 2
        ? 4.2 + r2 * 4.6
        : layer === 1
        ? 2.4 + r2 * 2.2
        : 1.2 + r2 * 1.3;

    // Mix of cross-breeze left-to-right and right-to-left drifts plus gravity
    const sideBias = (r3 - 0.5) * 2; // -1 (leftward) to +1 (rightward)
    const vx = sideBias * (layer === 2 ? 44 : layer === 1 ? 30 : 18) + (r4 - 0.5) * 16;
    const vy = (layer === 2 ? 46 : layer === 1 ? 33 : 22) + r5 * 24;

    const blueMix = r4;
    const coreColor =
      blueMix > 0.65
        ? "rgba(219, 239, 255, 0.96)"
        : blueMix > 0.3
        ? "rgba(238, 248, 255, 0.95)"
        : "rgba(252, 254, 255, 0.94)";

    const haloColor =
      blueMix > 0.5
        ? "rgba(125, 196, 255, 0.34)"
        : "rgba(186, 226, 255, 0.24)";

    return {
      x: r2 * 1440,
      y: r3 * 900,
      radius,
      vx,
      vy,
      flutterAmp: (layer === 2 ? 14 : layer === 1 ? 9 : 5) * (0.6 + r5 * 0.8),
      flutterFreq: 0.7 + r4 * 1.3,
      flutterPhase: r1 * Math.PI * 2,
      alpha: layer === 2 ? 0.58 + r5 * 0.22 : layer === 1 ? 0.42 + r5 * 0.2 : 0.26 + r5 * 0.16,
      coreColor,
      haloColor,
      hasFacet: layer >= 1 && r3 > 0.38
    };
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevW = width || window.innerWidth || 1280;
    const prevH = height || window.innerHeight || 720;
    width = window.innerWidth || document.documentElement.clientWidth || 1280;
    height = window.innerHeight || document.documentElement.clientHeight || 720;

    for (const f of flakes) {
      f.x = (f.x / Math.max(1, prevW)) * width;
      f.y = (f.y / Math.max(1, prevH)) * height;
    }

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });

  function respawnFromRandomEdge(f) {
    const edgePick = Math.random();
    if (edgePick < 0.68) {
      // Top edge across full width (including slight side overshoot)
      f.x = -80 + Math.random() * (width + 160);
      f.y = -18 - Math.random() * 40;
    } else if (edgePick < 0.84) {
      // Left edge drifting inward and down
      f.x = -18 - Math.random() * 30;
      f.y = -40 + Math.random() * (height * 0.78);
      f.vx = Math.abs(f.vx) * 0.85 + 16;
    } else {
      // Right edge drifting inward and down
      f.x = width + 18 + Math.random() * 30;
      f.y = -40 + Math.random() * (height * 0.78);
      f.vx = -(Math.abs(f.vx) * 0.85 + 16);
    }
  }

  function drawNaturalFlake(f, drawX, drawY) {
    ctx.save();
    ctx.globalAlpha = f.alpha;

    // Soft atmospheric ice glow
    const glowR = f.radius * 2.5;
    const grad = ctx.createRadialGradient(drawX, drawY, f.radius * 0.15, drawX, drawY, glowR);
    grad.addColorStop(0, f.coreColor);
    grad.addColorStop(0.42, f.haloColor);
    grad.addColorStop(1, "rgba(147, 197, 253, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(drawX, drawY, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Sharp icy core
    ctx.fillStyle = f.coreColor;
    ctx.beginPath();
    ctx.arc(drawX, drawY, f.radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp ice highlight on larger flakes
    if (f.hasFacet) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(drawX - f.radius * 0.65, drawY - f.radius * 0.25);
      ctx.lineTo(drawX + f.radius * 0.65, drawY + f.radius * 0.25);
      ctx.stroke();
    }

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    const sec = dt / 1000;
    phase += sec;

    ctx.clearRect(0, 0, width, height);

    // Smooth shifting wind gust wave so snow drifts naturally from varying angles
    const gust = Math.sin(phase * 0.35) * 18 + Math.cos(phase * 0.17) * 10;

    for (const f of flakes) {
      f.x += (f.vx + gust * 0.35) * sec;
      f.y += f.vy * sec;

      const flutterX = Math.sin(phase * f.flutterFreq + f.flutterPhase) * f.flutterAmp;
      const drawX = f.x + flutterX;
      const drawY = f.y;

      drawNaturalFlake(f, drawX, drawY);

      if (drawY > height + 36 || drawX < -120 || drawX > width + 120) {
        respawnFromRandomEdge(f);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
