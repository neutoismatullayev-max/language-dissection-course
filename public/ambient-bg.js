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
    zIndex: "2",
    pointerEvents: "none",
    opacity: "0.96"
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

  const blueVariants = [
    { stroke: "rgba(37, 99, 235, 0.56)", accent: "rgba(59, 130, 246, 0.78)", streak: "rgba(59, 130, 246, 0.24)" },
    { stroke: "rgba(14, 165, 233, 0.58)", accent: "rgba(2, 132, 199, 0.80)", streak: "rgba(14, 165, 233, 0.24)" },
    { stroke: "rgba(79, 70, 229, 0.50)", accent: "rgba(99, 102, 241, 0.72)", streak: "rgba(99, 102, 241, 0.20)" },
    { stroke: "rgba(29, 78, 216, 0.54)", accent: "rgba(56, 189, 248, 0.78)", streak: "rgba(56, 189, 248, 0.24)" }
  ];

  // Horizontal cyclone/vortex centers that roll sideways across the viewport
  const vortices = [
    { xRatio: 0.22, yRatio: 0.34, rx: 240, ry: 115, dir: 1, spinSpeed: 1.45, driftSpeed: 42 },
    { xRatio: 0.68, yRatio: 0.62, rx: 280, ry: 130, dir: -1, spinSpeed: 1.25, driftSpeed: -36 },
    { xRatio: 0.52, yRatio: 0.28, rx: 210, ry: 95, dir: 1, spinSpeed: 1.65, driftSpeed: 54 }
  ];

  function createStormFlake(index, randomStart) {
    const styleSet = blueVariants[index % blueVariants.length];
    const isCrystal = index % 3 === 0; // Heavy storm mix: detailed crystals + fast wind-driven snow grains/flakes
    const tier = index % 4;
    const radius = isCrystal
      ? tier === 0
        ? 18 + Math.random() * 10
        : tier === 1
        ? 13 + Math.random() * 6
        : 9 + Math.random() * 4
      : tier === 0
      ? 4.2 + Math.random() * 2.4
      : 2.2 + Math.random() * 1.8;

    const stormDir = Math.random() < 0.76 ? 1 : -1; // Strong dominant horizontal gale + counter-swirl eddies
    const baseVx = stormDir * (145 + Math.random() * 155);
    const baseVy = (Math.random() - 0.35) * 65 + 22;

    const w = width || 1280;
    const h = height || 720;

    let x = Math.random() * w;
    let y = Math.random() * h;

    if (!randomStart) {
      if (stormDir > 0) {
        x = -40 - Math.random() * 140;
        y = -60 + Math.random() * (h + 120);
      } else {
        x = w + 40 + Math.random() * 140;
        y = -60 + Math.random() * (h + 120);
      }
    }

    return {
      x,
      y,
      radius,
      vx: baseVx,
      vy: baseVy,
      swirlAmp: 22 + Math.random() * 34,
      swirlFreq: 1.4 + Math.random() * 2.2,
      swirlPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2.6),
      isCrystal,
      branchStyle: index % 3,
      vortexIdx: index % vortices.length,
      alpha: isCrystal ? 0.44 + Math.random() * 0.28 : 0.48 + Math.random() * 0.32,
      styleSet
    };
  }

  let flakes = [];

  function initFlakes() {
    const count = 130;
    flakes = Array.from({ length: count }, (_, i) => createStormFlake(i, true));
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

  function drawCrystal(f, x, y, tiltAngle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tiltAngle);
    ctx.globalAlpha = f.alpha;

    const r = f.radius;
    ctx.strokeStyle = f.styleSet.stroke;
    ctx.fillStyle = f.styleSet.accent;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const cos45 = Math.cos(Math.PI / 4);
    const sin45 = Math.sin(Math.PI / 4);

    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);

      ctx.lineWidth = Math.max(1.2, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.stroke();

      ctx.lineWidth = Math.max(1.0, r * 0.056);

      if (f.branchStyle === 0) {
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
        const p1 = -r * 0.52;
        const l1 = r * 0.28;
        ctx.beginPath();
        ctx.moveTo(-l1 * sin45, p1 - l1 * cos45);
        ctx.lineTo(0, p1 + l1 * 0.35);
        ctx.lineTo(l1 * sin45, p1 - l1 * cos45);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, -r * 1.02, Math.max(1.2, r * 0.065), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.7, r * 0.11), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawWindFlake(f, x, y, vx) {
    ctx.save();
    ctx.globalAlpha = f.alpha;

    // Horizontal wind tail/streak so snow looks whipped sideways by a gale
    const tailLen = Math.min(28, Math.abs(vx) * 0.11 + f.radius * 2.2);
    const dirSign = vx >= 0 ? 1 : -1;
    const grad = ctx.createLinearGradient(x - dirSign * tailLen, y, x, y);
    grad.addColorStop(0, "rgba(59, 130, 246, 0)");
    grad.addColorStop(0.65, f.styleSet.streak);
    grad.addColorStop(1, f.styleSet.accent);

    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(1.4, f.radius * 0.75);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - dirSign * tailLen, y);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.fillStyle = f.styleSet.accent;
    ctx.beginPath();
    ctx.arc(x, y, f.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    const sec = dt / 1000;
    phase += sec;

    ctx.clearRect(0, 0, width, height);

    // Rolling horizontal vortex bands that sweep across the screen
    const activeVortices = vortices.map((v, idx) => {
      const span = width + v.rx * 2;
      const rawX = ((v.xRatio * width + phase * v.driftSpeed) % span + span) % span - v.rx;
      const cy = v.yRatio * height + Math.sin(phase * 0.7 + idx * 1.9) * 28;
      return { ...v, cx: rawX, cy };
    });

    const galePulse = Math.sin(phase * 0.9) * 55 + Math.cos(phase * 0.42) * 32;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const v = activeVortices[f.vortexIdx];

      // Tangential tornado/cyclone swirl force around the rolling horizontal vortex center
      const dx = f.x - v.cx;
      const dy = f.y - v.cy;
      const normDist = Math.hypot(dx / v.rx, dy / v.ry);
      const vortexInfluence = Math.max(0, 1 - normDist * 0.78);

      // Perpendicular tangent vector for rotational swirl
      const tx = -dy / Math.max(1, v.ry);
      const ty = dx / Math.max(1, v.rx);

      const swirlVx = tx * v.spinSpeed * v.dir * 85 * vortexInfluence;
      const swirlVy = ty * v.spinSpeed * v.dir * 62 * vortexInfluence;

      const curVx = f.vx + galePulse + swirlVx;
      const curVy = f.vy + Math.sin(phase * f.swayFreq + f.swayPhase) * f.swayAmp + swirlVy;

      f.x += curVx * sec;
      f.y += curVy * sec;
      f.angle += (f.rotSpeed + vortexInfluence * v.dir * 1.8) * sec;

      if (f.isCrystal) {
        drawCrystal(f, f.x, f.y, f.angle);
      } else {
        drawWindFlake(f, f.x, f.y, curVx);
      }

      const margin = 120;
      if (f.x > width + margin || f.x < -margin || f.y > height + margin || f.y < -margin) {
        flakes[i] = createStormFlake(i, false);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
