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
    zIndex: "999",
    pointerEvents: "none",
    opacity: "0.98"
  });

  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let phase = 0;
  let lastTime = performance.now();

  const blueTones = [
    { stroke: "rgba(37, 99, 235, 0.68)", tip: "rgba(29, 78, 216, 0.92)", glow: "rgba(147, 197, 253, 0.24)" },
    { stroke: "rgba(14, 165, 233, 0.72)", tip: "rgba(2, 132, 199, 0.94)", glow: "rgba(125, 211, 252, 0.26)" },
    { stroke: "rgba(59, 130, 246, 0.66)", tip: "rgba(30, 64, 175, 0.90)", glow: "rgba(186, 230, 253, 0.24)" },
    { stroke: "rgba(79, 70, 229, 0.60)", tip: "rgba(67, 56, 202, 0.88)", glow: "rgba(165, 180, 252, 0.22)" }
  ];

  // Horizontal tornado vortex pockets sweeping across the viewport
  const vortices = [
    { xRatio: 0.2, yRatio: 0.3, rx: 280, ry: 135, dir: 1, spinSpeed: 1.7, driftSpeed: 54 },
    { xRatio: 0.72, yRatio: 0.58, rx: 320, ry: 150, dir: -1, spinSpeed: 1.45, driftSpeed: -48 },
    { xRatio: 0.48, yRatio: 0.24, rx: 260, ry: 115, dir: 1, spinSpeed: 1.9, driftSpeed: 64 },
    { xRatio: 0.55, yRatio: 0.76, rx: 300, ry: 125, dir: -1, spinSpeed: 1.55, driftSpeed: -52 }
  ];

  function createThinTipFlake(index, randomStart) {
    const tone = blueTones[index % blueTones.length];
    const tier = index % 4;
    const radius =
      tier === 0
        ? 18 + Math.random() * 11
        : tier === 1
        ? 13 + Math.random() * 6
        : tier === 2
        ? 9.5 + Math.random() * 4
        : 7 + Math.random() * 3;

    const stormDir = Math.random() < 0.78 ? 1 : -1;
    const baseVx = stormDir * (160 + Math.random() * 170);
    const baseVy = (Math.random() - 0.35) * 68 + 26;

    const w = width || 1280;
    const h = height || 720;

    let x = Math.random() * w;
    let y = Math.random() * h;

    if (!randomStart) {
      if (stormDir > 0) {
        x = -45 - Math.random() * 160;
        y = -60 + Math.random() * (h + 120);
      } else {
        x = w + 45 + Math.random() * 160;
        y = -60 + Math.random() * (h + 120);
      }
    }

    return {
      x,
      y,
      radius,
      vx: baseVx,
      vy: baseVy,
      swirlAmp: 24 + Math.random() * 36,
      swirlFreq: 1.3 + Math.random() * 2.1,
      swirlPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 2.4),
      variant: index % 3,
      vortexIdx: index % vortices.length,
      alpha: tier === 0 ? 0.54 + Math.random() * 0.22 : 0.44 + Math.random() * 0.24,
      tone
    };
  }

  let flakes = [];

  function initFlakes() {
    const count = 125;
    flakes = Array.from({ length: count }, (_, i) => createThinTipFlake(i, true));
  }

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
  initFlakes();
  window.addEventListener("resize", resize, { passive: true });

  // Draws sharp, needle/spike-tipped 6-pointed snowflakes
  function drawThinTipSnowflake(f, x, y, tiltAngle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tiltAngle);
    ctx.globalAlpha = f.alpha;

    const r = f.radius;
    const tipLen = r * 0.28;
    const halfSpike = Math.max(1.1, r * 0.085);

    // Subtle cool blue halo so crystals pop on bright backgrounds
    const halo = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 1.25);
    halo.addColorStop(0, f.tone.glow);
    halo.addColorStop(1, "rgba(147, 197, 253, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = f.tone.stroke;
    ctx.fillStyle = f.tone.tip;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const cos45 = Math.cos(Math.PI / 4);
    const sin45 = Math.sin(Math.PI / 4);

    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      // Main shaft
      ctx.lineWidth = Math.max(1.15, r * 0.068);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.82);
      ctx.stroke();

      // Sharp thin spike tip extending past the shaft
      ctx.beginPath();
      ctx.moveTo(-halfSpike, -r * 0.78);
      ctx.lineTo(0, -r - tipLen);
      ctx.lineTo(halfSpike, -r * 0.78);
      ctx.closePath();
      ctx.fill();

      // Delicate thin-tipped side barbs
      ctx.lineWidth = Math.max(0.95, r * 0.05);
      if (f.variant === 0) {
        const p1 = -r * 0.38;
        const l1 = r * 0.34;
        const p2 = -r * 0.68;
        const l2 = r * 0.24;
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
      } else if (f.variant === 1) {
        const p1 = -r * 0.34;
        const l1 = r * 0.32;
        const p2 = -r * 0.64;
        const l2 = r * 0.26;
        ctx.beginPath();
        ctx.moveTo(0, p1);
        ctx.lineTo(-l1 * 0.85, p1 - l1 * 0.52);
        ctx.moveTo(0, p1);
        ctx.lineTo(l1 * 0.85, p1 - l1 * 0.52);
        ctx.moveTo(0, p2);
        ctx.lineTo(-l2 * 0.78, p2 - l2 * 0.62);
        ctx.moveTo(0, p2);
        ctx.lineTo(l2 * 0.78, p2 - l2 * 0.62);
        ctx.stroke();
      } else {
        const p1 = -r * 0.48;
        const l1 = r * 0.3;
        ctx.beginPath();
        ctx.moveTo(-l1 * sin45, p1 - l1 * cos45);
        ctx.lineTo(0, p1 + l1 * 0.25);
        ctx.lineTo(l1 * sin45, p1 - l1 * cos45);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Small sharp crystal center
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.4, r * 0.09), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    const sec = dt / 1000;
    phase += sec;

    ctx.clearRect(0, 0, width, height);

    const activeVortices = vortices.map((v, idx) => {
      const span = width + v.rx * 2;
      const rawX = (((v.xRatio * width + phase * v.driftSpeed) % span) + span) % span - v.rx;
      const cy = v.yRatio * height + Math.sin(phase * 0.75 + idx * 1.7) * 32;
      return { ...v, cx: rawX, cy };
    });

    const galePulse = Math.sin(phase * 0.95) * 60 + Math.cos(phase * 0.44) * 35;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const v = activeVortices[f.vortexIdx];

      const dx = f.x - v.cx;
      const dy = f.y - v.cy;
      const normDist = Math.hypot(dx / v.rx, dy / v.ry);
      const vortexInfluence = Math.max(0, 1 - normDist * 0.75);

      const tx = -dy / Math.max(1, v.ry);
      const ty = dx / Math.max(1, v.rx);

      const swirlVx = tx * v.spinSpeed * v.dir * 95 * vortexInfluence;
      const swirlVy = ty * v.spinSpeed * v.dir * 70 * vortexInfluence;

      const curVx = f.vx + galePulse + swirlVx;
      const curVy = f.vy + Math.sin(phase * f.swayFreq + f.swayPhase) * f.swayAmp + swirlVy;

      f.x += curVx * sec;
      f.y += curVy * sec;
      f.angle += (f.rotSpeed + vortexInfluence * v.dir * 1.9) * sec;

      drawThinTipSnowflake(f, f.x, f.y, f.angle);

      const margin = 130;
      if (f.x > width + margin || f.x < -margin || f.y > height + margin || f.y < -margin) {
        flakes[i] = createThinTipFlake(i, false);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
