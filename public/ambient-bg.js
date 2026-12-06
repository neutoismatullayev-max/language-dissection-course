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
    { xRatio: 0.14, yRatio: 0.16, scale: 1.25, speed: 18, alpha: 0.22, tint: "186, 230, 253" },
    { xRatio: 0.48, yRatio: 0.24, scale: 1.45, speed: 24, alpha: 0.18, tint: "191, 219, 254" },
    { xRatio: 0.82, yRatio: 0.18, scale: 1.15, speed: 15, alpha: 0.20, tint: "165, 180, 252" },
    { xRatio: 0.30, yRatio: 0.60, scale: 1.35, speed: 26, alpha: 0.15, tint: "186, 230, 253" },
    { xRatio: 0.72, yRatio: 0.72, scale: 1.50, speed: 21, alpha: 0.16, tint: "191, 219, 254" }
  ];

  // Fog / mist puffs drifting with the storm
  const fogPuffs = Array.from({ length: 14 }, (_, i) => ({
    x: 80 + ((i * 197) % 1120),
    y: 70 + ((i * 131) % 580),
    r: 55 + (i % 4) * 26,
    vx: 22 + (i % 4) * 9,
    vy: 8 + (i % 3) * 6,
    alpha: 0.08 + (i % 3) * 0.025,
    tint: i % 2 === 0 ? "219, 234, 254" : "186, 230, 253"
  }));

  const collisionBursts = [];

  // Crisp, fine-branched needle-tipped dendrite crystal sprite (cleaner, less bulky than heavy rosette plates)
  function buildFineDendriteSprite(sizePx, styleIdx) {
    const pad = Math.ceil(sizePx * 0.22);
    const dim = sizePx + pad * 2;
    const off = document.createElement("canvas");
    off.width = dim;
    off.height = dim;
    const octx = off.getContext("2d");
    if (!octx) return off;

    const cx = dim / 2;
    const cy = dim / 2;
    const r = sizePx * 0.46;

    const palettes = [
      {
        plate: "rgba(147, 197, 253, 0.22)",
        stroke: "rgba(29, 78, 216, 0.92)",
        tip: "rgba(30, 58, 138, 0.96)",
        highlight: "rgba(224, 242, 254, 0.95)"
      },
      {
        plate: "rgba(125, 211, 252, 0.24)",
        stroke: "rgba(3, 105, 161, 0.93)",
        tip: "rgba(12, 74, 110, 0.96)",
        highlight: "rgba(240, 249, 255, 0.96)"
      },
      {
        plate: "rgba(165, 180, 252, 0.20)",
        stroke: "rgba(55, 48, 163, 0.90)",
        tip: "rgba(49, 46, 129, 0.95)",
        highlight: "rgba(238, 242, 255, 0.94)"
      }
    ];
    const pal = palettes[styleIdx % palettes.length];

    octx.save();
    octx.translate(cx, cy);
    octx.lineCap = "round";
    octx.lineJoin = "miter";

    // Delicate inner hexagon
    octx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 - Math.PI / 2;
      const pr = r * 0.15;
      const px = Math.cos(a) * pr;
      const py = Math.sin(a) * pr;
      if (k === 0) octx.moveTo(px, py);
      else octx.lineTo(px, py);
    }
    octx.closePath();
    octx.fillStyle = pal.plate;
    octx.fill();
    octx.strokeStyle = pal.stroke;
    octx.lineWidth = Math.max(1.0, r * 0.022);
    octx.stroke();

    // Six fine-branched dendrite arms with sharp pointed tips
    for (let arm = 0; arm < 6; arm++) {
      octx.save();
      octx.rotate((arm * Math.PI) / 3);

      // Main spine
      octx.strokeStyle = pal.stroke;
      octx.lineWidth = Math.max(1.15, r * 0.026);
      octx.beginPath();
      octx.moveTo(0, -r * 0.12);
      octx.lineTo(0, -r * 0.86);
      octx.stroke();

      // Sharp pointed needle tip
      const tipW = Math.max(1.1, r * 0.068);
      octx.fillStyle = pal.tip;
      octx.beginPath();
      octx.moveTo(-tipW, -r * 0.82);
      octx.lineTo(0, -r * 1.08);
      octx.lineTo(tipW, -r * 0.82);
      octx.closePath();
      octx.fill();

      // Delicate fern/dendrite side branches
      const branches = [
        { y: -r * 0.34, span: r * 0.33, tilt: 0.56 },
        { y: -r * 0.56, span: r * 0.28, tilt: 0.62 },
        { y: -r * 0.75, span: r * 0.18, tilt: 0.68 }
      ];

      octx.strokeStyle = pal.stroke;
      octx.lineWidth = Math.max(1.0, r * 0.022);
      for (const br of branches) {
        const dx = Math.sin(br.tilt) * br.span;
        const dy = -Math.cos(br.tilt) * br.span;

        octx.beginPath();
        octx.moveTo(0, br.y);
        octx.lineTo(-dx, br.y + dy);
        octx.moveTo(0, br.y);
        octx.lineTo(dx, br.y + dy);
        octx.stroke();

        // Fine sub-needles
        const mx = dx * 0.55;
        const my = dy * 0.55;
        const tw = br.span * 0.36;
        octx.lineWidth = Math.max(0.8, r * 0.016);
        octx.beginPath();
        octx.moveTo(-mx, br.y + my);
        octx.lineTo(-mx - tw * 0.72, br.y + my - tw * 0.6);
        octx.moveTo(mx, br.y + my);
        octx.lineTo(mx + tw * 0.72, br.y + my - tw * 0.6);
        octx.stroke();
        octx.lineWidth = Math.max(1.0, r * 0.022);
      }

      // Crisp inner frost highlight
      octx.strokeStyle = pal.highlight;
      octx.lineWidth = Math.max(0.65, r * 0.012);
      octx.beginPath();
      octx.moveTo(0, -r * 0.18);
      octx.lineTo(0, -r * 0.98);
      octx.stroke();

      octx.restore();
    }

    octx.restore();
    return off;
  }

  const crystalSprites = [
    buildFineDendriteSprite(108, 0),
    buildFineDendriteSprite(104, 1),
    buildFineDendriteSprite(100, 2)
  ];

  const eddies = Array.from({ length: 5 }, (_, i) => ({
    xRatio: 0.18 + i * 0.17,
    yRatio: 0.22 + ((i * 37) % 58) / 100,
    rx: 230 + (i % 3) * 65,
    ry: 120 + (i % 2) * 40,
    dir: i % 2 === 0 ? 1 : -1,
    spinSpeed: 1.2 + (i % 4) * 0.35,
    driftSpeed: (i % 2 === 0 ? 1 : -1) * (35 + (i % 3) * 16)
  }));

  function createRandomFlake(index, randomStart) {
    const spriteIdx = index % crystalSprites.length;
    const sizeTier = index % 4;

    const scale =
      sizeTier === 0
        ? 0.56 + Math.random() * 0.34
        : sizeTier === 1
        ? 0.40 + Math.random() * 0.22
        : sizeTier === 2
        ? 0.28 + Math.random() * 0.14
        : 0.20 + Math.random() * 0.10;

    const randDirX = (Math.random() - 0.3) * 250;
    const randFallY = 38 + Math.random() * 110;

    const w = Math.max(320, width);
    const h = Math.max(240, height);

    // Spawn well inside the viewport away from top-left corner pins on initial load
    let x = 95 + Math.random() * Math.max(120, w - 150);
    let y = 85 + Math.random() * Math.max(120, h - 140);

    if (!randomStart) {
      const edge = Math.floor(Math.random() * 4);
      if (edge === 0) {
        x = 60 + Math.random() * Math.max(80, w - 80);
        y = -50 - Math.random() * 60;
      } else if (edge === 1) {
        x = -55 - Math.random() * 80;
        y = 70 + Math.random() * Math.max(80, h - 70);
      } else if (edge === 2) {
        x = w + 55 + Math.random() * 80;
        y = Math.random() * h;
      } else {
        x = 60 + Math.random() * Math.max(80, w - 80);
        y = -45 - Math.random() * 50;
      }
    }

    return {
      x,
      y,
      spriteIdx,
      scale,
      radius: (crystalSprites[spriteIdx].width * 0.32) * scale,
      vx: randDirX,
      vy: randFallY,
      impVx: 0,
      impVy: 0,
      swirlAmp: 24 + Math.random() * 38,
      swirlFreq: 0.9 + Math.random() * 2.1,
      swirlPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.85 + Math.random() * 2.3),
      eddyIdx: index % eddies.length,
      alpha: sizeTier === 0 ? 0.72 + Math.random() * 0.18 : 0.58 + Math.random() * 0.22,
      hitCooldown: 0
    };
  }

  const flakes = Array.from({ length: 90 }, (_, i) => createRandomFlake(i, true));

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
    for (const p of fogPuffs) {
      p.x = (p.x / prevW) * width;
      p.y = (p.y / prevH) * height;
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

    // 1. Soft drifting clouds
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const span = width + 320;
      const cx = (((c.xRatio * width + phase * c.speed) % span) + span) % span - 160;
      const cy = c.yRatio * height + Math.sin(phase * 0.45 + i * 1.4) * 16;
      drawCloudBank(c, cx, cy);
    }

    // 2. Soft drifting fog / mist puffs
    for (let i = 0; i < fogPuffs.length; i++) {
      const p = fogPuffs[i];
      p.x += (p.vx + Math.sin(phase * 0.6 + i) * 14) * sec;
      p.y += (p.vy + Math.cos(phase * 0.5 + i) * 10) * sec;
      if (p.x > width + p.r * 1.5) p.x = -p.r * 1.5;
      if (p.y > height + p.r * 1.5) p.y = -p.r * 1.5;

      const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.1, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(${p.tint}, ${p.alpha})`);
      grad.addColorStop(1, `rgba(${p.tint}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Random swirling & falling motion
    const activeEddies = eddies.map((ed, idx) => {
      const span = width + ed.rx * 2;
      const rawX = (((ed.xRatio * width + phase * ed.driftSpeed) % span) + span) % span - ed.rx;
      const cy = ed.yRatio * height + Math.sin(phase * 0.8 + idx * 2.1) * 36;
      return { ...ed, cx: rawX, cy };
    });

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const ed = activeEddies[f.eddyIdx];

      if (f.hitCooldown > 0) f.hitCooldown -= sec;

      const dx = f.x - ed.cx;
      const dy = f.y - ed.cy;
      const normDist = Math.hypot(dx / ed.rx, dy / ed.ry);
      const swirlFactor = Math.max(0, 1 - normDist * 0.72);

      const tx = -dy / Math.max(1, ed.ry);
      const ty = dx / Math.max(1, ed.rx);

      const swirlVx = tx * ed.spinSpeed * ed.dir * 94 * swirlFactor;
      const swirlVy = ty * ed.spinSpeed * ed.dir * 76 * swirlFactor;

      f.impVx *= Math.pow(0.18, sec);
      f.impVy *= Math.pow(0.18, sec);

      const gustX = Math.sin(phase * 1.1 + i * 0.7) * 36;
      const gustY = Math.cos(phase * 0.85 + i * 1.1) * 24;

      const curVx = f.vx + swirlVx + gustX + f.impVx;
      const curVy = f.vy + Math.sin(phase * f.swirlFreq + f.swirlPhase) * f.swirlAmp + swirlVy + gustY + f.impVy;

      f.x += curVx * sec;
      f.y += curVy * sec;
      f.angle += (f.rotSpeed + swirlFactor * ed.dir * 2.1) * sec;
    }

    // 4. Crystal-to-crystal collision deflection & fog bursts
    for (let i = 0; i < flakes.length; i++) {
      const a = flakes[i];
      for (let j = i + 1; j < flakes.length; j++) {
        const b = flakes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.radius + b.radius) * 0.78;
        const distSq = dx * dx + dy * dy;

        if (distSq > 0.0001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          a.x -= nx * overlap * 0.5;
          a.y -= ny * overlap * 0.5;
          b.x += nx * overlap * 0.5;
          b.y += ny * overlap * 0.5;

          const bounce = 56;
          a.impVx -= nx * bounce;
          a.impVy -= ny * bounce;
          b.impVx += nx * bounce;
          b.impVy += ny * bounce;

          a.rotSpeed += (Math.random() - 0.5) * 2.3;
          b.rotSpeed += (Math.random() - 0.5) * 2.3;

          if (a.hitCooldown <= 0 && b.hitCooldown <= 0 && collisionBursts.length < 36) {
            a.hitCooldown = 0.25;
            b.hitCooldown = 0.25;
            collisionBursts.push({
              x: (a.x + b.x) * 0.5,
              y: (a.y + b.y) * 0.5,
              r: 10 + Math.random() * 12,
              maxR: 32 + Math.random() * 20,
              life: 0,
              maxLife: 0.42
            });
          }
        }
      }
    }

    for (let i = collisionBursts.length - 1; i >= 0; i--) {
      const burst = collisionBursts[i];
      burst.life += sec;
      if (burst.life >= burst.maxLife) {
        collisionBursts.splice(i, 1);
        continue;
      }
      const t = burst.life / burst.maxLife;
      const curR = burst.r + (burst.maxR - burst.r) * t;
      const alpha = (1 - t) * 0.24;

      const grad = ctx.createRadialGradient(burst.x, burst.y, curR * 0.1, burst.x, burst.y, curR);
      grad.addColorStop(0, `rgba(224, 242, 254, ${alpha})`);
      grad.addColorStop(0.7, `rgba(147, 197, 253, ${alpha * 0.45})`);
      grad.addColorStop(1, "rgba(147, 197, 253, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(burst.x, burst.y, curR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Draw fine dendrite crystals & recycle offscreen flakes
    const margin = 130;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const spr = crystalSprites[f.spriteIdx] || crystalSprites[0];

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.scale(f.scale, f.scale);
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
      ctx.restore();

      if (f.x > width + margin || f.x < -margin || f.y > height + margin || f.y < -margin) {
        flakes[i] = createRandomFlake(i, false);
      }
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
