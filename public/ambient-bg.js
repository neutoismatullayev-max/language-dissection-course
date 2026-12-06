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

  // Soft icy-blue and cool-slate cloud banks drifting behind the sharp snowflakes
  const clouds = [
    { xRatio: 0.12, yRatio: 0.14, scale: 1.15, speed: 18, alpha: 0.22, tint: "186, 230, 253" },
    { xRatio: 0.48, yRatio: 0.22, scale: 1.35, speed: 24, alpha: 0.18, tint: "191, 219, 254" },
    { xRatio: 0.82, yRatio: 0.16, scale: 1.05, speed: 15, alpha: 0.20, tint: "165, 180, 252" },
    { xRatio: 0.28, yRatio: 0.56, scale: 1.25, speed: 28, alpha: 0.14, tint: "186, 230, 253" },
    { xRatio: 0.72, yRatio: 0.68, scale: 1.4,  speed: 22, alpha: 0.15, tint: "191, 219, 254" }
  ];

  // Sharp, high-contrast blue crystal palettes so flakes stay crisp against light surfaces
  const blueTones = [
    { stroke: "rgba(29, 78, 216, 0.76)",  tip: "rgba(30, 58, 138, 0.96)",  core: "rgba(59, 130, 246, 0.85)" },
    { stroke: "rgba(2, 132, 199, 0.78)",  tip: "rgba(3, 105, 161, 0.96)",  core: "rgba(14, 165, 233, 0.85)" },
    { stroke: "rgba(37, 99, 235, 0.74)",  tip: "rgba(23, 37, 84, 0.94)",   core: "rgba(96, 165, 250, 0.85)" },
    { stroke: "rgba(67, 56, 202, 0.70)",  tip: "rgba(49, 46, 129, 0.94)",  core: "rgba(129, 140, 248, 0.82)" }
  ];

  const vortices = [
    { xRatio: 0.22, yRatio: 0.30, rx: 280, ry: 135, dir: 1,  spinSpeed: 1.65, driftSpeed: 52 },
    { xRatio: 0.72, yRatio: 0.56, rx: 320, ry: 150, dir: -1, spinSpeed: 1.45, driftSpeed: -46 },
    { xRatio: 0.48, yRatio: 0.24, rx: 260, ry: 115, dir: 1,  spinSpeed: 1.85, driftSpeed: 62 },
    { xRatio: 0.56, yRatio: 0.76, rx: 300, ry: 125, dir: -1, spinSpeed: 1.55, driftSpeed: -50 }
  ];

  function drawCloudBank(c, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(c.scale, c.scale);
    ctx.globalAlpha = c.alpha;

    const puffs = [
      { dx: -68, dy: 10, r: 44 },
      { dx: -28, dy: -8, r: 58 },
      { dx: 18,  dy: -14, r: 64 },
      { dx: 64,  dy: 4,  r: 50 },
      { dx: 100, dy: 16, r: 36 },
      { dx: 0,   dy: 16, r: 56 }
    ];

    for (const p of puffs) {
      const grad = ctx.createRadialGradient(p.dx, p.dy - p.r * 0.2, p.r * 0.15, p.dx, p.dy, p.r);
      grad.addColorStop(0, `rgba(${c.tint}, 0.85)`);
      grad.addColorStop(0.65, `rgba(${c.tint}, 0.42)`);
      grad.addColorStop(1, `rgba(${c.tint}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.dx, p.dy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function createSharpFlake(index, randomStart) {
    const tone = blueTones[index % blueTones.length];
    const tier = index % 4;
    const radius =
      tier === 0
        ? 17 + Math.random() * 10
        : tier === 1
        ? 12.5 + Math.random() * 5.5
        : tier === 2
        ? 9 + Math.random() * 3.5
        : 6.5 + Math.random() * 3;

    const stormDir = Math.random() < 0.78 ? 1 : -1;
    const baseVx = stormDir * (145 + Math.random() * 155);
    const baseVy = 28 + Math.random() * 55;

    const w = width || 1280;
    const h = height || 720;

    let x = Math.random() * w;
    let y = Math.random() * h;

    if (!randomStart) {
      if (Math.random() < 0.35) {
        x = -40 + Math.random() * (w + 80);
        y = -40 - Math.random() * 90;
      } else if (stormDir > 0) {
        x = -45 - Math.random() * 140;
        y = -50 + Math.random() * (h + 100);
      } else {
        x = w + 45 + Math.random() * 140;
        y = -50 + Math.random() * (h + 100);
      }
    }

    return {
      x,
      y,
      radius,
      vx: baseVx,
      vy: baseVy,
      swirlAmp: 20 + Math.random() * 30,
      swirlFreq: 1.2 + Math.random() * 1.9,
      swirlPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 2.2),
      variant: index % 3,
      vortexIdx: index % vortices.length,
      alpha: tier === 0 ? 0.62 + Math.random() * 0.22 : 0.52 + Math.random() * 0.24,
      tone
    };
  }

  let flakes = [];

  function initFlakes() {
    const count = 175;
    flakes = Array.from({ length: count }, (_, i) => createSharpFlake(i, true));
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

  // Draws crisp, razor-sharp needle-tipped 6-arm crystal snowflakes
  function drawSharpSnowflake(f, x, y, tiltAngle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tiltAngle);
    ctx.globalAlpha = f.alpha;

    const r = f.radius;
    const spikeLen = r * 0.34;
    const halfBase = Math.max(1.0, r * 0.075);

    ctx.strokeStyle = f.tone.stroke;
    ctx.fillStyle = f.tone.tip;
    ctx.lineCap = "butt";
    ctx.lineJoin = "miter";

    const cos45 = Math.cos(Math.PI / 4);
    const sin45 = Math.sin(Math.PI / 4);

    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      // Sharp central ray
      ctx.lineWidth = Math.max(1.1, r * 0.062);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.14);
      ctx.lineTo(0, -r * 0.76);
      ctx.stroke();

      // Razor-sharp pointed tip
      ctx.beginPath();
      ctx.moveTo(-halfBase, -r * 0.72);
      ctx.lineTo(0, -r - spikeLen);
      ctx.lineTo(halfBase, -r * 0.72);
      ctx.closePath();
      ctx.fill();

      // Crisp angled crystal needles
      ctx.lineWidth = Math.max(0.95, r * 0.048);
      if (f.variant === 0) {
        const p1 = -r * 0.36;
        const l1 = r * 0.36;
        const p2 = -r * 0.65;
        const l2 = r * 0.25;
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
        const p1 = -r * 0.32;
        const l1 = r * 0.34;
        const p2 = -r * 0.62;
        const l2 = r * 0.28;
        ctx.beginPath();
        ctx.moveTo(0, p1);
        ctx.lineTo(-l1 * 0.88, p1 - l1 * 0.48);
        ctx.moveTo(0, p1);
        ctx.lineTo(l1 * 0.88, p1 - l1 * 0.48);
        ctx.moveTo(0, p2);
        ctx.lineTo(-l2 * 0.82, p2 - l2 * 0.56);
        ctx.moveTo(0, p2);
        ctx.lineTo(l2 * 0.82, p2 - l2 * 0.56);
        ctx.stroke();
      } else {
        const p1 = -r * 0.46;
        const l1 = r * 0.32;
        ctx.beginPath();
        ctx.moveTo(-l1 * sin45, p1 - l1 * cos45);
        ctx.lineTo(0, p1 + l1 * 0.22);
        ctx.lineTo(l1 * sin45, p1 - l1 * cos45);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Sharp hexagonal/diamond center
    ctx.fillStyle = f.tone.core;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.3, r * 0.09), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    const sec = dt / 1000;
    phase += sec;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw drifting clouds behind the snowstorm
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const span = width + 280;
      const cx = (((c.xRatio * width + phase * c.speed) % span) + span) % span - 140;
      const cy = c.yRatio * height + Math.sin(phase * 0.45 + i * 1.4) * 14;
      drawCloudBank(c, cx, cy);
    }

    // 2. Draw dense sharp crystal snowflakes swirling through horizontal vortices
    const activeVortices = vortices.map((v, idx) => {
      const span = width + v.rx * 2;
      const rawX = (((v.xRatio * width + phase * v.driftSpeed) % span) + span) % span - v.rx;
      const cy = v.yRatio * height + Math.sin(phase * 0.75 + idx * 1.7) * 30;
      return { ...v, cx: rawX, cy };
    });

    const galePulse = Math.sin(phase * 0.9) * 52 + Math.cos(phase * 0.42) * 30;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const v = activeVortices[f.vortexIdx];

      const dx = f.x - v.cx;
      const dy = f.y - v.cy;
      const normDist = Math.hypot(dx / v.rx, dy / v.ry);
      const vortexInfluence = Math.max(0, 1 - normDist * 0.75);

      const tx = -dy / Math.max(1, v.ry);
      const ty = dx / Math.max(1, v.rx);

      const swirlVx = tx * v.spinSpeed * v.dir * 90 * vortexInfluence;
      const swirlVy = ty * v.spinSpeed * v.dir * 66 * vortexInfluence;

      const curVx = f.vx + galePulse + swirlVx;
      const curVy = f.vy + Math.sin(phase * f.swayFreq + f.swayPhase) * f.swayAmp + swirlVy;

      f.x += curVx * sec;
      f.y += curVy * sec;
      f.angle += (f.rotSpeed + vortexInfluence * v.dir * 1.8) * sec;

      drawSharpSnowflake(f, f.x, f.y, f.angle);

      const margin = 120;
      if (f.x > width + margin || f.x < -margin || f.y > height + margin || f.y < -margin) {
        flakes[i] = createSharpFlake(i, false);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
