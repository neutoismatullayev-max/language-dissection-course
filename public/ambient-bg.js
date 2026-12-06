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

  let width = window.innerWidth || document.documentElement.clientWidth || 1280;
  let height = window.innerHeight || document.documentElement.clientHeight || 720;
  let phase = 0;
  let lastTime = performance.now();

  // Soft storm & sky clouds drifting in the background
  const clouds = [
    { xRatio: 0.10, yRatio: 0.14, scale: 1.25, speed: 18, alpha: 0.24, tint: "186, 230, 253" },
    { xRatio: 0.45, yRatio: 0.22, scale: 1.45, speed: 24, alpha: 0.20, tint: "191, 219, 254" },
    { xRatio: 0.80, yRatio: 0.16, scale: 1.15, speed: 15, alpha: 0.22, tint: "165, 180, 252" },
    { xRatio: 0.26, yRatio: 0.58, scale: 1.35, speed: 28, alpha: 0.16, tint: "186, 230, 253" },
    { xRatio: 0.72, yRatio: 0.70, scale: 1.50, speed: 22, alpha: 0.17, tint: "191, 219, 254" }
  ];

  // Builds a detailed macro-style icy-blue dendrite crystal with faceted plates & stepped tips
  function buildDendriteSprite(sizePx, styleIdx, blurPx) {
    const pad = Math.ceil(sizePx * 0.24 + blurPx * 2);
    const dim = sizePx + pad * 2;
    const off = document.createElement("canvas");
    off.width = dim;
    off.height = dim;
    const octx = off.getContext("2d");
    if (!octx) return off;

    const cx = dim / 2;
    const cy = dim / 2;
    const r = sizePx * 0.46;

    octx.save();
    octx.translate(cx, cy);
    if (blurPx > 0) {
      octx.filter = `blur(${blurPx}px)`;
    }

    const palettes = [
      {
        outerFill: "rgba(59, 130, 246, 0.22)",
        innerPlate: "rgba(147, 197, 253, 0.34)",
        stroke: "rgba(29, 78, 216, 0.88)",
        highlight: "rgba(224, 242, 254, 0.92)",
        core: "rgba(30, 64, 175, 0.92)"
      },
      {
        outerFill: "rgba(14, 165, 233, 0.22)",
        innerPlate: "rgba(125, 211, 252, 0.36)",
        stroke: "rgba(3, 105, 161, 0.90)",
        highlight: "rgba(240, 249, 255, 0.94)",
        core: "rgba(12, 74, 110, 0.92)"
      },
      {
        outerFill: "rgba(79, 70, 229, 0.20)",
        innerPlate: "rgba(165, 180, 252, 0.32)",
        stroke: "rgba(55, 48, 163, 0.86)",
        highlight: "rgba(238, 242, 255, 0.90)",
        core: "rgba(49, 46, 129, 0.90)"
      }
    ];
    const pal = palettes[styleIdx % palettes.length];

    // Subtle icy crystal backing glow so intricate facets read clearly on light & dark surfaces
    const glow = octx.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 1.12);
    glow.addColorStop(0, "rgba(219, 234, 254, 0.45)");
    glow.addColorStop(0.6, "rgba(147, 197, 253, 0.16)");
    glow.addColorStop(1, "rgba(147, 197, 253, 0)");
    octx.fillStyle = glow;
    octx.beginPath();
    octx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    octx.fill();

    // Central hexagonal ice plate
    octx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 - Math.PI / 2;
      const pr = r * 0.22;
      const px = Math.cos(a) * pr;
      const py = Math.sin(a) * pr;
      if (k === 0) octx.moveTo(px, py);
      else octx.lineTo(px, py);
    }
    octx.closePath();
    octx.fillStyle = pal.innerPlate;
    octx.fill();
    octx.strokeStyle = pal.stroke;
    octx.lineWidth = Math.max(1.1, r * 0.026);
    octx.stroke();

    // Six intricate dendrite arms with faceted plates and chiseled crown tips
    for (let arm = 0; arm < 6; arm++) {
      octx.save();
      octx.rotate((arm * Math.PI) / 3);

      // Faceted shoulder plate along each arm
      const w1 = r * 0.16;
      const w2 = r * 0.25;
      const w3 = r * 0.14;
      octx.beginPath();
      octx.moveTo(-w1, -r * 0.22);
      octx.lineTo(-w2, -r * 0.48);
      octx.lineTo(-w3, -r * 0.72);
      octx.lineTo(0, -r * 0.60);
      octx.lineTo(w3, -r * 0.72);
      octx.lineTo(w2, -r * 0.48);
      octx.lineTo(w1, -r * 0.22);
      octx.closePath();
      octx.fillStyle = pal.outerFill;
      octx.fill();
      octx.strokeStyle = pal.stroke;
      octx.lineWidth = Math.max(1.0, r * 0.022);
      octx.stroke();

      // Secondary dendrite side-fronds & angled spurs
      const levels = [
        { y: -r * 0.36, span: r * 0.34, tilt: 0.58 },
        { y: -r * 0.58, span: r * 0.30, tilt: 0.64 },
        { y: -r * 0.78, span: r * 0.19, tilt: 0.72 }
      ];

      octx.strokeStyle = pal.stroke;
      octx.lineWidth = Math.max(1.15, r * 0.028);
      octx.lineCap = "round";

      for (const lv of levels) {
        const dx = Math.sin(lv.tilt) * lv.span;
        const dy = -Math.cos(lv.tilt) * lv.span;

        // Left & right side branches
        octx.beginPath();
        octx.moveTo(0, lv.y);
        octx.lineTo(-dx, lv.y + dy);
        octx.moveTo(0, lv.y);
        octx.lineTo(dx, lv.y + dy);
        octx.stroke();

        // Fine sub-twigs off each side branch
        const midX = dx * 0.55;
        const midY = dy * 0.55;
        const twig = lv.span * 0.36;
        octx.lineWidth = Math.max(0.85, r * 0.018);
        octx.beginPath();
        octx.moveTo(-midX, lv.y + midY);
        octx.lineTo(-midX - twig * 0.75, lv.y + midY - twig * 0.55);
        octx.moveTo(-midX, lv.y + midY);
        octx.lineTo(-midX - twig * 0.25, lv.y + midY - twig * 0.9);
        octx.moveTo(midX, lv.y + midY);
        octx.lineTo(midX + twig * 0.75, lv.y + midY - twig * 0.55);
        octx.moveTo(midX, lv.y + midY);
        octx.lineTo(midX + twig * 0.25, lv.y + midY - twig * 0.9);
        octx.stroke();
        octx.lineWidth = Math.max(1.15, r * 0.028);
      }

      // Main spine
      octx.beginPath();
      octx.moveTo(0, -r * 0.18);
      octx.lineTo(0, -r * 0.92);
      octx.stroke();

      // Faceted hexagonal/chiseled crystal tip at the end of the arm
      const tipW = r * 0.13;
      octx.beginPath();
      octx.moveTo(0, -r * 1.06);
      octx.lineTo(tipW, -r * 0.94);
      octx.lineTo(tipW * 0.75, -r * 0.80);
      octx.lineTo(0, -r * 0.85);
      octx.lineTo(-tipW * 0.75, -r * 0.80);
      octx.lineTo(-tipW, -r * 0.94);
      octx.closePath();
      octx.fillStyle = pal.innerPlate;
      octx.fill();
      octx.strokeStyle = pal.stroke;
      octx.lineWidth = Math.max(1.0, r * 0.022);
      octx.stroke();

      // Crisp inner ice highlight along the main spine
      octx.beginPath();
      octx.moveTo(0, -r * 0.24);
      octx.lineTo(0, -r * 0.98);
      octx.strokeStyle = pal.highlight;
      octx.lineWidth = Math.max(0.7, r * 0.014);
      octx.stroke();

      octx.restore();
    }

    // Center star/hex detail
    octx.beginPath();
    octx.arc(0, 0, Math.max(1.5, r * 0.075), 0, Math.PI * 2);
    octx.fillStyle = pal.core;
    octx.fill();

    octx.restore();
    return off;
  }

  const sprites = [
    buildDendriteSprite(92, 0, 0),
    buildDendriteSprite(88, 1, 0),
    buildDendriteSprite(84, 2, 0),
    buildDendriteSprite(68, 0, 1.2),
    buildDendriteSprite(64, 1, 1.5),
    buildDendriteSprite(96, 1, 4.5) // soft bokeh crystal like the background flakes in the photo
  ];

  // Horizontal swirling vortex pockets across the screen
  const vortices = [
    { xRatio: 0.22, yRatio: 0.30, rx: 290, ry: 140, dir: 1,  spinSpeed: 1.65, driftSpeed: 54 },
    { xRatio: 0.72, yRatio: 0.56, rx: 330, ry: 155, dir: -1, spinSpeed: 1.45, driftSpeed: -48 },
    { xRatio: 0.48, yRatio: 0.24, rx: 270, ry: 120, dir: 1,  spinSpeed: 1.85, driftSpeed: 62 },
    { xRatio: 0.58, yRatio: 0.76, rx: 310, ry: 130, dir: -1, spinSpeed: 1.55, driftSpeed: -50 }
  ];

  function createFallingFlake(index, randomStart) {
    const depthRoll = index % 5;
    // Mix sharp foreground/mid crystals, slightly softer depth crystals, and bokeh background crystals
    const spriteIdx =
      depthRoll === 0
        ? index % 3
        : depthRoll === 1
        ? index % 3
        : depthRoll === 2
        ? 3 + (index % 2)
        : depthRoll === 3
        ? 3 + (index % 2)
        : 5;

    const scale =
      spriteIdx === 5
        ? 0.55 + Math.random() * 0.75
        : depthRoll === 0
        ? 0.58 + Math.random() * 0.44
        : depthRoll === 1
        ? 0.36 + Math.random() * 0.24
        : 0.22 + Math.random() * 0.16;

    const stormDir = Math.random() < 0.75 ? 1 : -1;
    const baseVx = stormDir * (120 + Math.random() * 145);
    const baseVy = 48 + Math.random() * 78; // steady falling + swirling wind

    const w = Math.max(320, width);
    const h = Math.max(240, height);

    let x = Math.random() * w;
    let y = Math.random() * h;

    if (!randomStart) {
      if (Math.random() < 0.45) {
        x = -50 + Math.random() * (w + 100);
        y = -55 - Math.random() * 90;
      } else if (stormDir > 0) {
        x = -55 - Math.random() * 130;
        y = -50 + Math.random() * (h + 90);
      } else {
        x = w + 55 + Math.random() * 130;
        y = -50 + Math.random() * (h + 90);
      }
    }

    return {
      x,
      y,
      spriteIdx,
      scale,
      vx: baseVx,
      vy: baseVy,
      swirlAmp: 22 + Math.random() * 32,
      swirlFreq: 1.1 + Math.random() * 1.8,
      swirlPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 2.1),
      vortexIdx: index % vortices.length,
      alpha:
        spriteIdx === 5
          ? 0.28 + Math.random() * 0.22
          : depthRoll === 0
          ? 0.76 + Math.random() * 0.2
          : 0.62 + Math.random() * 0.24
    };
  }

  // Dense swarm of swirling, falling dendrite snowflakes
  const flakes = Array.from({ length: 135 }, (_, i) => createFallingFlake(i, true));

  // Fine drifting snow specks & wind streaks between the crystals
  const specks = Array.from({ length: 160 }, (_, i) => ({
    x: Math.random() * 1280,
    y: Math.random() * 720,
    r: 1.1 + (i % 4) * 0.65,
    vx: 140 + Math.random() * 160,
    vy: 45 + Math.random() * 75,
    alpha: 0.32 + Math.random() * 0.36,
    blue: i % 2 === 0
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevW = Math.max(1, width);
    const prevH = Math.max(1, height);
    width = window.innerWidth || document.documentElement.clientWidth || 1280;
    height = window.innerHeight || document.documentElement.clientHeight || 720;

    for (const f of flakes) {
      f.x = (f.x / prevW) * width;
      f.y = (f.y / prevH) * height;
    }
    for (const s of specks) {
      s.x = (s.x / prevW) * width;
      s.y = (s.y / prevH) * height;
    }

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });

  function drawCloudBank(c, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(c.scale, c.scale);
    ctx.globalAlpha = c.alpha;

    const puffs = [
      { dx: -72, dy: 12, r: 46 },
      { dx: -30, dy: -8, r: 60 },
      { dx: 18,  dy: -14, r: 66 },
      { dx: 66,  dy: 4,  r: 52 },
      { dx: 104, dy: 16, r: 38 },
      { dx: 0,   dy: 16, r: 58 }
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

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    const sec = dt / 1000;
    phase += sec;

    ctx.clearRect(0, 0, width, height);

    // 1. Drifting storm/sky clouds behind the snow
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const span = width + 300;
      const cx = (((c.xRatio * width + phase * c.speed) % span) + span) % span - 150;
      const cy = c.yRatio * height + Math.sin(phase * 0.45 + i * 1.4) * 14;
      drawCloudBank(c, cx, cy);
    }

    // 2. Fine drifting snow specks & wind streaks
    for (let i = 0; i < specks.length; i++) {
      const s = specks[i];
      s.x += s.vx * sec;
      s.y += (s.vy + Math.sin(phase * 2 + i) * 18) * sec;
      if (s.x > width + 30 || s.y > height + 30) {
        s.x = Math.random() < 0.5 ? -20 : Math.random() * width;
        s.y = s.x < 0 ? Math.random() * height : -20;
      }
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.blue ? "rgba(37, 99, 235, 0.78)" : "rgba(186, 230, 253, 0.88)";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Swirling, falling crowd of detailed dendrite crystal snowflakes
    const activeVortices = vortices.map((v, idx) => {
      const span = width + v.rx * 2;
      const rawX = (((v.xRatio * width + phase * v.driftSpeed) % span) + span) % span - v.rx;
      const cy = v.yRatio * height + Math.sin(phase * 0.75 + idx * 1.7) * 32;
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

      const swirlVx = tx * v.spinSpeed * v.dir * 92 * vortexInfluence;
      const swirlVy = ty * v.spinSpeed * v.dir * 68 * vortexInfluence;

      const curVx = f.vx + galePulse + swirlVx;
      const curVy = f.vy + Math.sin(phase * f.swayFreq + f.swayPhase) * f.swayAmp + swirlVy;

      f.x += curVx * sec;
      f.y += curVy * sec;
      f.angle += (f.rotSpeed + vortexInfluence * v.dir * 1.8) * sec;

      const spr = sprites[f.spriteIdx] || sprites[0];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.scale(f.scale, f.scale);
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
      ctx.restore();

      const margin = 120;
      if (f.x > width + margin || f.x < -margin || f.y > height + margin || f.y < -margin) {
        flakes[i] = createFallingFlake(i, false);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
