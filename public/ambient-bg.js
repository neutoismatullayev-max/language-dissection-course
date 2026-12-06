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

  // Rich icy-blue & cool-slate strokes so crystal arms stay sharp and visible on light surfaces
  const blueVariants = [
    { stroke: "rgba(37, 99, 235, 0.52)", accent: "rgba(59, 130, 246, 0.72)", glow: "rgba(147, 197, 253, 0.28)" },
    { stroke: "rgba(14, 165, 233, 0.56)", accent: "rgba(2, 132, 199, 0.75)", glow: "rgba(125, 211, 252, 0.28)" },
    { stroke: "rgba(79, 70, 229, 0.46)", accent: "rgba(99, 102, 241, 0.68)", glow: "rgba(165, 180, 252, 0.25)" },
    { stroke: "rgba(29, 78, 216, 0.50)", accent: "rgba(56, 189, 248, 0.74)", glow: "rgba(186, 230, 253, 0.30)" }
  ];

  function createFlake(index, randomStartY) {
    const styleSet = blueVariants[index % blueVariants.length];
    const sizeTier = index % 4;
    const radius =
      sizeTier === 0
        ? 20 + Math.random() * 12
        : sizeTier === 1
        ? 14 + Math.random() * 7
        : sizeTier === 2
        ? 10 + Math.random() * 5
        : 7 + Math.random() * 4;

    const fromLeft = Math.random() < 0.22;
    const fromRight = !fromLeft && Math.random() < 0.22;

    let x = Math.random() * (width || 1280);
    let y = randomStartY ? Math.random() * (height || 720) : -radius * 2 - Math.random() * 60;
    let vx = (Math.random() - 0.5) * 34;

    if (!randomStartY) {
      if (fromLeft) {
        x = -radius * 2;
        y = Math.random() * ((height || 720) * 0.75);
        vx = 18 + Math.random() * 32;
      } else if (fromRight) {
        x = (width || 1280) + radius * 2;
        y = Math.random() * ((height || 720) * 0.75);
        vx = -(18 + Math.random() * 32);
      }
    }

    const vy = 16 + Math.random() * 24 + (32 - radius) * 0.35;

    return {
      x,
      y,
      radius,
      vx,
      vy,
      swayAmp: 8 + Math.random() * 18,
      swayFreq: 0.35 + Math.random() * 0.75,
      swayPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.22),
      branchStyle: index % 3, // 3 distinct crystal branch patterns
      alpha: 0.42 + Math.random() * 0.28,
      styleSet
    };
  }

  let flakes = [];

  function initFlakes() {
    const count = 48;
    flakes = Array.from({ length: count }, (_, i) => createFlake(i, true));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth || document.documentElement.clientWidth || 1280;
    height = window.innerHeight || document.documentElement.clientHeight || 720;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  initFlakes();
  window.addEventListener("resize", resize, { passive: true });

  function drawCrystalSnowflake(f, drawX, drawY) {
    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(f.angle);
    ctx.globalAlpha = f.alpha;

    const r = f.radius;

    // Gentle icy aura behind crystal
    const halo = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.15);
    halo.addColorStop(0, f.styleSet.glow);
    halo.addColorStop(1, "rgba(147, 197, 253, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = f.styleSet.stroke;
    ctx.fillStyle = f.styleSet.accent;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const cos45 = Math.cos(Math.PI / 4);
    const sin45 = Math.sin(Math.PI / 4);

    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      // Main spoke
      ctx.lineWidth = Math.max(1.25, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.stroke();

      ctx.lineWidth = Math.max(1.05, r * 0.058);

      if (f.branchStyle === 0) {
        // Classic two-tier chevron branches
        const p1 = -r * 0.42;
        const l1 = r * 0.34;
        const p2 = -r * 0.74;
        const l2 = r * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, p1);
        ctx.lineTo(-l1 * sin45, p1 - l1 * cos45);
        ctx.moveTo(0, p1);
        ctx.lineTo(l1 * sin45, p1 - l1 * cos45);
        ctx.moveTo(0, p2);
        ctx.lineTo(-l2 * sin45, p2 - l2 * cos45);
        ctx.moveTo(0, p2);
        ctx.lineTo(l2 * sin45, p2 - l2 * cos45);
        ctx.stroke();
      } else if (f.branchStyle === 1) {
        // Swept fern/feather forks + tip diamond
        const p1 = -r * 0.36;
        const l1 = r * 0.3;
        const p2 = -r * 0.66;
        const l2 = r * 0.26;
        ctx.beginPath();
        ctx.moveTo(0, p1);
        ctx.lineTo(-l1 * 0.82, p1 - l1 * 0.56);
        ctx.moveTo(0, p1);
        ctx.lineTo(l1 * 0.82, p1 - l1 * 0.56);
        ctx.moveTo(0, p2);
        ctx.lineTo(-l2 * 0.72, p2 - l2 * 0.68);
        ctx.moveTo(0, p2);
        ctx.lineTo(l2 * 0.72, p2 - l2 * 0.68);
        ctx.stroke();
      } else {
        // Crossbar lattice + delicate side spurs
        const p1 = -r * 0.52;
        const l1 = r * 0.28;
        ctx.beginPath();
        ctx.moveTo(-l1 * sin45, p1 - l1 * cos45);
        ctx.lineTo(0, p1 + l1 * 0.35);
        ctx.lineTo(l1 * sin45, p1 - l1 * cos45);
        ctx.stroke();
      }

      // Crisp crystal tip dot
      ctx.beginPath();
      ctx.arc(0, -r * 1.03, Math.max(1.3, r * 0.068), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Center crystal ring/hub
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.8, r * 0.12), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    const sec = dt / 1000;
    phase += sec;

    ctx.clearRect(0, 0, width, height);

    const breeze = Math.sin(phase * 0.28) * 14;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.x += (f.vx + breeze * 0.4) * sec;
      f.y += f.vy * sec;
      f.angle += f.rotSpeed * sec;

      const drawX = f.x + Math.sin(phase * f.swayFreq + f.swayPhase) * f.swayAmp;
      const drawY = f.y;

      drawCrystalSnowflake(f, drawX, drawY);

      const pad = f.radius * 2.5 + 24;
      if (drawY > height + pad || drawX < -pad - 60 || drawX > width + pad + 60) {
        flakes[i] = createFlake(i, false);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
