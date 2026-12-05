(function () {
  const path = window.location.pathname.toLowerCase();

  // Per-subpage glass tint palettes so icons match each section's character
  function getPageTheme(pathname) {
    if (pathname.includes("speaking")) {
      return {
        glassBg: "linear-gradient(145deg, rgba(255,255,255,0.78), rgba(219,234,254,0.42) 55%, rgba(196,181,253,0.34))",
        glassBorder: "rgba(147, 197, 253, 0.72)",
        glassShadow: "0 6px 18px rgba(59, 130, 246, 0.14), inset 0 1px 1px rgba(255,255,255,0.92)",
        ribbons: [
          "rgba(59, 130, 246, 0.11)",
          "rgba(139, 92, 246, 0.095)",
          "rgba(56, 189, 248, 0.09)",
          "rgba(244, 114, 182, 0.075)"
        ],
        fishAccents: [
          { body: "#f8fafc", finPrimary: "#ef4444", finSecondary: "#3b82f6", finTrail: "#f59e0b" },
          { body: "#f1f5f9", finPrimary: "#8b5cf6", finSecondary: "#06b6d4", finTrail: "#f472b6" }
        ]
      };
    }
    if (pathname.includes("reading") || pathname.includes("writing") || pathname.includes("article")) {
      return {
        glassBg: "linear-gradient(145deg, rgba(255,255,255,0.78), rgba(204,251,241,0.44) 55%, rgba(186,230,253,0.34))",
        glassBorder: "rgba(94, 234, 212, 0.72)",
        glassShadow: "0 6px 18px rgba(20, 184, 166, 0.14), inset 0 1px 1px rgba(255,255,255,0.92)",
        ribbons: [
          "rgba(20, 184, 166, 0.105)",
          "rgba(14, 165, 233, 0.095)",
          "rgba(16, 185, 129, 0.085)",
          "rgba(168, 85, 247, 0.075)"
        ],
        fishAccents: [
          { body: "#f8fafc", finPrimary: "#14b8a6", finSecondary: "#0284c7", finTrail: "#f59e0b" },
          { body: "#f1f5f9", finPrimary: "#ec4899", finSecondary: "#38bdf8", finTrail: "#34d399" }
        ]
      };
    }
    if (pathname.includes("mentor") || pathname.includes("dissection")) {
      return {
        glassBg: "linear-gradient(145deg, rgba(255,255,255,0.78), rgba(243,232,255,0.45) 55%, rgba(252,231,243,0.36))",
        glassBorder: "rgba(216, 180, 254, 0.75)",
        glassShadow: "0 6px 18px rgba(139, 92, 246, 0.14), inset 0 1px 1px rgba(255,255,255,0.92)",
        ribbons: [
          "rgba(139, 92, 246, 0.105)",
          "rgba(236, 72, 153, 0.09)",
          "rgba(59, 130, 246, 0.085)",
          "rgba(251, 191, 36, 0.075)"
        ],
        fishAccents: [
          { body: "#f8fafc", finPrimary: "#a855f7", finSecondary: "#ec4899", finTrail: "#60a5fa" },
          { body: "#f1f5f9", finPrimary: "#ef4444", finSecondary: "#8b5cf6", finTrail: "#2dd4bf" }
        ]
      };
    }
    if (pathname.includes("words") || pathname.includes("cambridge") || pathname.includes("lessons")) {
      return {
        glassBg: "linear-gradient(145deg, rgba(255,255,255,0.78), rgba(254,243,199,0.46) 55%, rgba(224,242,254,0.36))",
        glassBorder: "rgba(253, 211, 77, 0.75)",
        glassShadow: "0 6px 18px rgba(217, 119, 6, 0.13), inset 0 1px 1px rgba(255,255,255,0.92)",
        ribbons: [
          "rgba(245, 158, 11, 0.105)",
          "rgba(59, 130, 246, 0.09)",
          "rgba(236, 72, 153, 0.08)",
          "rgba(20, 184, 166, 0.08)"
        ],
        fishAccents: [
          { body: "#f8fafc", finPrimary: "#f97316", finSecondary: "#2563eb", finTrail: "#f43f5e" },
          { body: "#f1f5f9", finPrimary: "#0ea5e9", finSecondary: "#a855f7", finTrail: "#fbbf24" }
        ]
      };
    }
    // Default / Home palette
    return {
      glassBg: "linear-gradient(145deg, rgba(255,255,255,0.78), rgba(224,231,255,0.44) 55%, rgba(204,251,241,0.34))",
      glassBorder: "rgba(165, 180, 252, 0.72)",
      glassShadow: "0 6px 18px rgba(79, 70, 229, 0.13), inset 0 1px 1px rgba(255,255,255,0.92)",
      ribbons: [
        "rgba(99, 102, 241, 0.105)",
        "rgba(20, 184, 166, 0.095)",
        "rgba(236, 72, 153, 0.08)",
        "rgba(245, 158, 11, 0.08)"
      ],
      fishAccents: [
        { body: "#f8fafc", finPrimary: "#ef4444", finSecondary: "#3b82f6", finTrail: "#f59e0b" },
        { body: "#f1f5f9", finPrimary: "#14b8a6", finSecondary: "#8b5cf6", finTrail: "#fb7185" }
      ]
    };
  }

  const theme = getPageTheme(path);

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
          border-radius: 999px;
          background: ${theme.glassBg};
          border: 1px solid ${theme.glassBorder};
          box-shadow: ${theme.glassShadow};
          backdrop-filter: blur(8px) saturate(145%);
          -webkit-backdrop-filter: blur(8px) saturate(145%);
          overflow: hidden;
        }
        .glassy-icon-pill::after {
          content: "";
          position: absolute;
          top: 1px;
          left: 14%;
          width: 72%;
          height: 42%;
          border-radius: 999px;
          background: linear-gradient(180deg, rgba(255,255,255,0.78), rgba(255,255,255,0));
          pointer-events: none;
        }
      `;
      document.head.appendChild(style);
    }

    const targets = document.querySelectorAll(
      ".dock-btn span:first-child, .card-icon, .nav-icon, .mode-icon, .badge-icon, [data-glass-icon]"
    );
    targets.forEach((el) => {
      if (el.dataset.glassApplied === "1") return;
      if (el.closest("#site-ambient-bg")) return;
      el.dataset.glassApplied = "1";
      el.classList.add("glassy-icon-pill");
      if (!el.style.width && !el.style.height) {
        el.style.minWidth = "26px";
        el.style.minHeight = "26px";
        el.style.padding = "3px 6px";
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
    opacity: "0.84"
  });

  Array.from(document.body.children).forEach((el) => {
    const computed = window.getComputedStyle(el);
    if (computed.position === "static") {
      el.style.position = "relative";
    }
    if (!el.style.zIndex) {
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

  const fishes = Array.from({ length: 4 }, (_, i) => {
    const palette = theme.fishAccents[i % theme.fishAccents.length];
    const dir = i % 2 === 0 ? 1 : -1;
    return {
      x: ((i * 0.28 + 0.12) % 1) * 1200,
      yRatio: 0.2 + ((i * 0.21) % 0.62),
      scale: 0.62 + (i % 3) * 0.16,
      speedPxPerSec: (22 + (i % 3) * 7) * dir,
      dir,
      bobAmp: 16 + (i % 3) * 7,
      bobFreq: 0.65 + (i % 3) * 0.18,
      tailFreq: 5.2 + (i % 2) * 1.1,
      seed: i * 2.15,
      alpha: 0.24 + (i % 2) * 0.06,
      palette
    };
  });

  const bubbles = Array.from({ length: 16 }, (_, i) => ({
    xRatio: ((i * 0.19) + 0.06) % 1,
    yRatio: ((i * 0.25) + 0.1) % 1,
    radius: 8 + (i % 4) * 5,
    riseSpeed: 0.00009 + (i % 3) * 0.00003,
    swayAmp: 12 + (i % 3) * 7,
    swayFreq: 0.7 + (i % 3) * 0.2,
    seed: i * 1.43
  }));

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

  function drawRibbon(yFactor, amplitude, freq, speed, color, lineW) {
    ctx.beginPath();
    const steps = 72;
    const baseY = height * yFactor;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * width;
      const w1 = Math.sin(x * freq + phase * speed) * amplitude;
      const w2 = Math.cos(x * (freq * 0.5) - phase * (speed * 0.65) + yFactor * 5) * (amplitude * 0.42);
      const y = baseY + w1 + w2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Smooth betta-style fish silhouette with flowing tail and fins
  function drawBettaFish(fish, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(fish.scale * fish.dir, fish.scale);
    ctx.globalAlpha = fish.alpha;

    const wag = Math.sin(phase * fish.tailFreq + fish.seed) * 0.34;
    const finWave = Math.cos(phase * (fish.tailFreq * 0.85) + fish.seed) * 0.22;

    // Flowing caudal tail veil (facing left in local coordinates)
    ctx.save();
    ctx.translate(-22, 0);
    ctx.rotate(wag * 0.55);
    const tailGrad = ctx.createLinearGradient(0, 0, -48, 0);
    tailGrad.addColorStop(0, fish.palette.finPrimary);
    tailGrad.addColorStop(0.55, fish.palette.finSecondary);
    tailGrad.addColorStop(1, fish.palette.finTrail);
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.bezierCurveTo(-20, -24 + wag * 18, -46, -20 + wag * 24, -44, 0 + wag * 10);
    ctx.bezierCurveTo(-48, 18 + wag * 22, -22, 26 + wag * 16, 2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Flowing dorsal fin
    ctx.save();
    ctx.translate(-4, -10);
    ctx.rotate(finWave * 0.35);
    ctx.fillStyle = fish.palette.finSecondary;
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.bezierCurveTo(2, -20 + finWave * 10, -22, -18 + finWave * 12, -20, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Flowing anal fin underneath
    ctx.save();
    ctx.translate(-6, 9);
    ctx.rotate(-finWave * 0.35);
    ctx.fillStyle = fish.palette.finPrimary;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.bezierCurveTo(0, 22 - finWave * 10, -26, 20 - finWave * 12, -22, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Sleek fish body
    const bodyGrad = ctx.createLinearGradient(-22, -10, 24, 10);
    bodyGrad.addColorStop(0, fish.palette.finSecondary);
    bodyGrad.addColorStop(0.45, fish.palette.body);
    bodyGrad.addColorStop(1, fish.palette.finPrimary);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.bezierCurveTo(14, -12, -8, -12, -22, 0);
    ctx.bezierCurveTo(-8, 12, 14, 12, 24, 0);
    ctx.closePath();
    ctx.fill();

    // Delicate pectoral fin
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.moveTo(4, 3);
    ctx.quadraticCurveTo(-5, 13 + wag * 6, -9, 5);
    ctx.closePath();
    ctx.fill();

    // Subtle eye
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.beginPath();
    ctx.arc(15, -2.2, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(50, Math.max(0, now - lastTime));
    lastTime = now;
    phase += dt / 1000;

    ctx.clearRect(0, 0, width, height);

    // Swirling ribbons
    drawRibbon(0.24, 28, 0.004, 0.72, theme.ribbons[0], 28);
    drawRibbon(0.48, 36, 0.0035, -0.58, theme.ribbons[1], 32);
    drawRibbon(0.70, 30, 0.0045, 0.82, theme.ribbons[2], 26);
    drawRibbon(0.87, 22, 0.0052, -0.52, theme.ribbons[3], 20);

    // Subtle iridescent bubbles
    for (const b of bubbles) {
      b.yRatio -= b.riseSpeed * dt;
      if (b.yRatio < -0.06) b.yRatio = 1.06;
      const bx = b.xRatio * width + Math.sin(phase * b.swayFreq + b.seed) * b.swayAmp;
      const by = b.yRatio * height;

      const grad = ctx.createRadialGradient(
        bx - b.radius * 0.3,
        by - b.radius * 0.3,
        b.radius * 0.1,
        bx,
        by,
        b.radius
      );
      grad.addColorStop(0, "rgba(255, 255, 255, 0.45)");
      grad.addColorStop(0.65, "rgba(186, 230, 253, 0.16)");
      grad.addColorStop(1, "rgba(216, 180, 254, 0)");

      ctx.beginPath();
      ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Smooth swimming betta fish across every page
    for (const fish of fishes) {
      fish.x += (fish.speedPxPerSec * dt) / 1000;
      const margin = 90;
      if (fish.dir > 0 && fish.x > width + margin) {
        fish.x = -margin;
      } else if (fish.dir < 0 && fish.x < -margin) {
        fish.x = width + margin;
      }
      const cy = fish.yRatio * height + Math.sin(phase * fish.bobFreq + fish.seed) * fish.bobAmp;
      drawBettaFish(fish, fish.x, cy);
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
