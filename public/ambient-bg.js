(function () {
  const path = window.location.pathname.toLowerCase();

  // Per-subpage glass tint palettes so icons match each section's character
  function getPageGlassPalette(pathname) {
    if (pathname.includes("speaking")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(219,234,254,0.46) 55%, rgba(196,181,253,0.36))",
        border: "rgba(147, 197, 253, 0.78)",
        shadow: "0 6px 18px rgba(59, 130, 246, 0.16), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        ribbons: [
          "rgba(59, 130, 246, 0.105)",
          "rgba(139, 92, 246, 0.09)",
          "rgba(56, 189, 248, 0.085)",
          "rgba(244, 114, 182, 0.075)"
        ]
      };
    }
    if (pathname.includes("reading") || pathname.includes("writing") || pathname.includes("article")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(204,251,241,0.48) 55%, rgba(186,230,253,0.36))",
        border: "rgba(94, 234, 212, 0.78)",
        shadow: "0 6px 18px rgba(20, 184, 166, 0.15), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        ribbons: [
          "rgba(20, 184, 166, 0.105)",
          "rgba(14, 165, 233, 0.09)",
          "rgba(16, 185, 129, 0.085)",
          "rgba(168, 85, 247, 0.075)"
        ]
      };
    }
    if (pathname.includes("mentor") || pathname.includes("dissection")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(243,232,255,0.48) 55%, rgba(252,231,243,0.38))",
        border: "rgba(216, 180, 254, 0.8)",
        shadow: "0 6px 18px rgba(139, 92, 246, 0.15), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        ribbons: [
          "rgba(139, 92, 246, 0.105)",
          "rgba(236, 72, 153, 0.09)",
          "rgba(59, 130, 246, 0.085)",
          "rgba(251, 191, 36, 0.075)"
        ]
      };
    }
    if (pathname.includes("words") || pathname.includes("cambridge") || pathname.includes("lessons")) {
      return {
        bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(254,243,199,0.5) 55%, rgba(224,242,254,0.38))",
        border: "rgba(253, 211, 77, 0.8)",
        shadow: "0 6px 18px rgba(217, 119, 6, 0.14), inset 0 1px 1.5px rgba(255,255,255,0.95)",
        ribbons: [
          "rgba(245, 158, 11, 0.105)",
          "rgba(59, 130, 246, 0.09)",
          "rgba(236, 72, 153, 0.08)",
          "rgba(20, 184, 166, 0.08)"
        ]
      };
    }
    return {
      bg: "linear-gradient(145deg, rgba(255,255,255,0.82), rgba(224,231,255,0.46) 55%, rgba(204,251,241,0.36))",
      border: "rgba(165, 180, 252, 0.78)",
      shadow: "0 6px 18px rgba(79, 70, 229, 0.14), inset 0 1px 1.5px rgba(255,255,255,0.95)",
      ribbons: [
        "rgba(99, 102, 241, 0.105)",
        "rgba(20, 184, 166, 0.095)",
        "rgba(236, 72, 153, 0.08)",
        "rgba(245, 158, 11, 0.08)"
      ]
    };
  }

  const palette = getPageGlassPalette(path);

  // Consistent betta fish look across all pages (pearl-white & blue body, crimson & cobalt flowing veil fins)
  const canonicalBetta = {
    bodyLight: "rgba(252, 253, 255, 0.96)",
    bodyBlue: "rgba(37, 99, 235, 0.82)",
    crimson: "rgba(220, 38, 38, 0.88)",
    cobalt: "rgba(29, 78, 216, 0.82)",
    goldTip: "rgba(251, 191, 36, 0.75)",
    whiteVeil: "rgba(255, 255, 255, 0.78)"
  };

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

      // Skip huge container SVGs or full-width wrappers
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
    opacity: "0.86"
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

  const fishes = Array.from({ length: 3 }, (_, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    return {
      x: ((i * 0.34 + 0.16) % 1) * 1280,
      yRatio: 0.24 + i * 0.24,
      scale: 0.72 + (i % 2) * 0.18,
      speedPxPerSec: (18 + i * 5) * dir,
      dir,
      bobAmp: 15 + i * 5,
      bobFreq: 0.58 + i * 0.14,
      tailFreq: 4.4 + i * 0.55,
      seed: i * 1.9,
      alpha: 0.26
    };
  });

  const bubbles = Array.from({ length: 14 }, (_, i) => ({
    xRatio: ((i * 0.21) + 0.08) % 1,
    yRatio: ((i * 0.29) + 0.12) % 1,
    radius: 8 + (i % 4) * 4,
    riseSpeed: 0.00008 + (i % 3) * 0.000025,
    swayAmp: 12 + (i % 3) * 6,
    swayFreq: 0.65 + (i % 3) * 0.18,
    seed: i * 1.51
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
    const steps = 80;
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

  // Soft, feathered multi-layer betta fish with smooth edges and no harsh seams
  function drawBettaFish(fish, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(fish.scale * fish.dir, fish.scale);
    ctx.globalAlpha = fish.alpha;

    const wag = Math.sin(phase * fish.tailFreq + fish.seed) * 0.28;
    const finWave = Math.cos(phase * (fish.tailFreq * 0.82) + fish.seed) * 0.18;

    // Soft feathered outer tail veil (gradual radial/linear fade so edges never look jagged)
    ctx.save();
    ctx.translate(-20, 0);
    ctx.rotate(wag * 0.5);

    const outerTailGrad = ctx.createLinearGradient(4, 0, -54, 0);
    outerTailGrad.addColorStop(0, canonicalBetta.crimson);
    outerTailGrad.addColorStop(0.38, canonicalBetta.cobalt);
    outerTailGrad.addColorStop(0.75, canonicalBetta.whiteVeil);
    outerTailGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = outerTailGrad;
    ctx.beginPath();
    ctx.moveTo(4, -3);
    ctx.bezierCurveTo(-18, -26 + wag * 16, -46, -24 + wag * 22, -52, -4 + wag * 12);
    ctx.bezierCurveTo(-56, 16 + wag * 20, -26, 28 + wag * 16, 4, 4);
    ctx.closePath();
    ctx.fill();

    // Inner flowing crimson & gold fin ray
    const innerTailGrad = ctx.createLinearGradient(2, 0, -36, 6);
    innerTailGrad.addColorStop(0, canonicalBetta.crimson);
    innerTailGrad.addColorStop(0.65, canonicalBetta.goldTip);
    innerTailGrad.addColorStop(1, "rgba(251, 191, 36, 0)");

    ctx.fillStyle = innerTailGrad;
    ctx.beginPath();
    ctx.moveTo(3, 1);
    ctx.bezierCurveTo(-14, 6 + wag * 8, -28, 20 + wag * 14, -34, 14 + wag * 12);
    ctx.bezierCurveTo(-20, 12 + wag * 8, -6, 5, 3, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Soft feathered dorsal fin
    ctx.save();
    ctx.translate(-3, -9);
    ctx.rotate(finWave * 0.3);
    const dorsalGrad = ctx.createLinearGradient(8, 2, -22, -18);
    dorsalGrad.addColorStop(0, canonicalBetta.cobalt);
    dorsalGrad.addColorStop(0.6, canonicalBetta.crimson);
    dorsalGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = dorsalGrad;
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.bezierCurveTo(2, -21 + finWave * 9, -20, -19 + finWave * 11, -22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Soft feathered anal fin underneath
    ctx.save();
    ctx.translate(-5, 8);
    ctx.rotate(-finWave * 0.3);
    const analGrad = ctx.createLinearGradient(8, -2, -24, 20);
    analGrad.addColorStop(0, canonicalBetta.crimson);
    analGrad.addColorStop(0.65, canonicalBetta.cobalt);
    analGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = analGrad;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.bezierCurveTo(0, 22 - finWave * 9, -24, 20 - finWave * 11, -22, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Smooth pearl-white & cobalt-marbled body with soft edge blending
    const bodyGrad = ctx.createLinearGradient(-22, -10, 24, 10);
    bodyGrad.addColorStop(0, canonicalBetta.cobalt);
    bodyGrad.addColorStop(0.32, canonicalBetta.bodyLight);
    bodyGrad.addColorStop(0.68, canonicalBetta.bodyLight);
    bodyGrad.addColorStop(1, "rgba(254, 226, 226, 0.92)");

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.bezierCurveTo(14, -11.5, -8, -11.5, -22, 0);
    ctx.bezierCurveTo(-8, 11.5, 14, 11.5, 24, 0);
    ctx.closePath();
    ctx.fill();

    // Soft cobalt scale mottling along mid-body
    ctx.fillStyle = "rgba(37, 99, 235, 0.28)";
    ctx.beginPath();
    ctx.ellipse(2, -2, 8, 4.5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(-8, 2, 7, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Soft translucent pectoral fin
    ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
    ctx.beginPath();
    ctx.moveTo(5, 3);
    ctx.quadraticCurveTo(-5, 13 + wag * 5, -9, 5);
    ctx.closePath();
    ctx.fill();

    // Gentle dark eye
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.beginPath();
    ctx.arc(15.5, -2.2, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(now) {
    const dt = Math.min(34, Math.max(0, now - lastTime));
    lastTime = now;
    phase += dt / 1000;

    ctx.clearRect(0, 0, width, height);

    drawRibbon(0.24, 28, 0.004, 0.68, palette.ribbons[0], 28);
    drawRibbon(0.48, 36, 0.0035, -0.55, palette.ribbons[1], 32);
    drawRibbon(0.70, 30, 0.0045, 0.78, palette.ribbons[2], 26);
    drawRibbon(0.87, 22, 0.0052, -0.5, palette.ribbons[3], 20);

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
      grad.addColorStop(0, "rgba(255, 255, 255, 0.48)");
      grad.addColorStop(0.65, "rgba(186, 230, 253, 0.16)");
      grad.addColorStop(1, "rgba(216, 180, 254, 0)");

      ctx.beginPath();
      ctx.arc(bx, by, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    for (const fish of fishes) {
      fish.x += (fish.speedPxPerSec * dt) / 1000;
      const margin = 100;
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
