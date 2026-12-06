(function () {
  const path = window.location.pathname.toLowerCase();

  // Per-subpage glass tint palettes so icons match each section's character
  function getPageGlassPalette(pathname) {
    if (pathname.includes("speaking")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(219,234,254,0.46) 55%, rgba(196,181,253,0.36))",
        border: "rgba(147, 197, 253, 0.78)",
        shadow: "0 6px 18px rgba(59, 130, 246, 0.16), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        snowStroke: "rgba(147, 197, 253, 0.65)",
        snowFill: "rgba(240, 249, 255, 0.85)"
      };
    }
    if (pathname.includes("reading") || pathname.includes("writing") || pathname.includes("article")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(204,251,241,0.48) 55%, rgba(186,230,253,0.36))",
        border: "rgba(94, 234, 212, 0.78)",
        shadow: "0 6px 18px rgba(20, 184, 166, 0.15), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        snowStroke: "rgba(125, 211, 252, 0.65)",
        snowFill: "rgba(248, 250, 252, 0.88)"
      };
    }
    if (pathname.includes("mentor") || pathname.includes("dissection")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(243,232,255,0.48) 55%, rgba(252,231,243,0.38))",
        border: "rgba(216, 180, 254, 0.8)",
        shadow: "0 6px 18px rgba(139, 92, 246, 0.15), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        snowStroke: "rgba(196, 181, 253, 0.62)",
        snowFill: "rgba(250, 245, 255, 0.88)"
      };
    }
    if (pathname.includes("words") || pathname.includes("cambridge") || pathname.includes("lessons")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(254,243,199,0.5) 55%, rgba(224,242,254,0.38))",
        border: "rgba(253, 211, 77, 0.8)",
        shadow: "0 6px 18px rgba(217, 119, 6, 0.14), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        snowStroke: "rgba(186, 230, 253, 0.68)",
        snowFill: "rgba(255, 255, 255, 0.9)"
      };
    }
    return {
      bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(224,231,255,0.46) 55%, rgba(204,251,241,0.36))",
      border: "rgba(165, 180, 252, 0.78)",
      shadow: "0 6px 18px rgba(79, 70, 229, 0.14), inset 0 1px 1.5px rgba(255,255,255,0.95)",
      snowStroke: "rgba(165, 216, 255, 0.65)",
      snowFill: "rgba(248, 250, 252, 0.88)"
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
    opacity: "0.9"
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

  const flakes = Array.from({ length: 24 }, (_, i) => {
    const tier = i % 3;
    const radius = tier === 0 ? 22 + (i % 4) * 5 : tier === 1 ? 14 + (i % 3) * 3 : 8 + (i % 3) * 2;
    return {
      xRatio: ((i * 0.173) + 0.05) % 1,
      yRatio: ((i * 0.237) + 0.04) % 1,
      radius,
      fallSpeed: tier === 0 ? 18 + (i % 3) * 4 : tier === 1 ? 26 + (i % 3) * 5 : 34 + (i % 3) * 6,
      swayAmp: tier === 0 ? 22 + (i % 3) * 6 : 14 + (i % 3) * 4,
      swayFreq: 0.45 + (i % 4) * 0.14,
      rotSpeed: ((i % 2 === 0 ? 1 : -1) * (0.14 + (i % 4) * 0.05)),
      angle: (i * 0.78) % (Math.PI * 2),
      seed: i * 1.37,
      alpha: tier === 0 ? 0.34 : tier === 1 ? 0.26 : 0.2
    };
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth || document.documentElement.clientWidth || 1280;
    height = window.innerHeight || document.documentElement.clientHeight || 720;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });

  function drawSnowflake(flake, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(flake.angle);
    ctx.globalAlpha = flake.alpha;

    const r = flake.radius;
    const softGlow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.25);
    softGlow.addColorStop(0, palette.snowFill);
    softGlow.addColorStop(0.65, "rgba(224, 242, 254, 0.22)");
    softGlow.addColorStop(1, "rgba(224, 242, 254, 0)");

    ctx.fillStyle = softGlow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.snowStroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(1.2, r * 0.075);

    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      // Main crystal stem
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.stroke();

      // Primary and secondary symmetric branches
      const b1Pos = -r * 0.42;
      const b1Len = r * 0.34;
      const b2Pos = -r * 0.72;
      const b2Len = r * 0.22;

      ctx.lineWidth = Math.max(1, r * 0.055);
      ctx.beginPath();
      ctx.moveTo(0, b1Pos);
      ctx.lineTo(-b1Len * Math.sin(Math.PI / 4), b1Pos - b1Len * Math.cos(Math.PI / 4));
      ctx.moveTo(0, b1Pos);
      ctx.lineTo(b1Len * Math.sin(Math.PI / 4), b1Pos - b1Len * Math.cos(Math.PI / 4));

      ctx.moveTo(0, b2Pos);
      ctx.lineTo(-b2Len * Math.sin(Math.PI / 4), b2Pos - b2Len * Math.cos(Math.PI / 4));
      ctx.moveTo(0, b2Pos);
      ctx.lineTo(b2Len * Math.sin(Math.PI / 4), b2Pos - b2Len * Math.cos(Math.PI / 4));
      ctx.stroke();

      // Delicate tip accent
      ctx.fillStyle = palette.snowFill;
      ctx.beginPath();
      ctx.arc(0, -r * 1.02, Math.max(1.2, r * 0.065), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Center crystal hub
    ctx.fillStyle = palette.snowFill;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.6, r * 0.11), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    phase += dt / 1000;

    ctx.clearRect(0, 0, width, height);

    const margin = 48;
    for (const flake of flakes) {
      flake.yRatio += (flake.fallSpeed * (dt / 1000)) / Math.max(1, height);
      flake.angle += flake.rotSpeed * (dt / 1000);

      if (flake.yRatio * height > height + margin) {
        flake.yRatio = -margin / Math.max(1, height);
      }

      const cx = flake.xRatio * width + Math.sin(phase * flake.swayFreq + flake.seed) * flake.swayAmp;
      const cy = flake.yRatio * height;
      drawSnowflake(flake, cx, cy);
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
