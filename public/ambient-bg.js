(function () {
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
    opacity: "0.78"
  });

  // Ensure direct body children sit cleanly above the background without altering existing styles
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

  // Palette tuned to pair softly with crisp light surfaces and slate/indigo/teal/amber accents
  const ribbonColors = [
    "rgba(59, 130, 246, 0.11)",   // soft sky blue
    "rgba(139, 92, 246, 0.095)",  // gentle violet
    "rgba(20, 184, 166, 0.095)",  // calm teal
    "rgba(245, 158, 11, 0.08)"    // warm amber
  ];

  const bubbleTones = [
    ["rgba(96, 165, 250, 0.22)", "rgba(59, 130, 246, 0.09)"],
    ["rgba(167, 139, 250, 0.20)", "rgba(139, 92, 246, 0.08)"],
    ["rgba(45, 212, 191, 0.20)", "rgba(20, 184, 166, 0.08)"],
    ["rgba(251, 191, 36, 0.18)", "rgba(245, 158, 11, 0.07)"],
    ["rgba(244, 114, 182, 0.17)", "rgba(236, 72, 153, 0.07)"]
  ];

  let width = 0;
  let height = 0;
  let phase = 0;
  let lastTime = performance.now();

  const bubbles = Array.from({ length: 18 }, (_, i) => {
    const palette = bubbleTones[i % bubbleTones.length];
    return {
      xRatio: ((i * 0.19) + 0.07) % 1,
      yRatio: ((i * 0.27) + 0.11) % 1,
      radius: 12 + (i % 5) * 8,
      riseSpeed: 0.00011 + (i % 4) * 0.000035,
      swayAmp: 14 + (i % 3) * 9,
      swayFreq: 0.75 + (i % 4) * 0.22,
      seed: i * 1.37,
      coreColor: palette[0],
      rimColor: palette[1]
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

  function drawSwirlRibbon(yFactor, amplitude, freq, speed, strokeStyle, widthPx) {
    ctx.beginPath();
    const segments = 72;
    const baseY = height * yFactor;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = u * width;
      const waveA = Math.sin(x * freq + phase * speed) * amplitude;
      const waveB = Math.cos(x * (freq * 0.52) - phase * (speed * 0.68) + yFactor * 6) * (amplitude * 0.45);
      const y = baseY + waveA + waveB;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = widthPx;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function render(now) {
    const dt = Math.min(50, Math.max(0, now - lastTime));
    lastTime = now;
    phase += (dt / 1000) * 0.72;

    ctx.clearRect(0, 0, width, height);

    drawSwirlRibbon(0.22, 30, 0.0042, 0.85, ribbonColors[0], 28);
    drawSwirlRibbon(0.46, 38, 0.0036, -0.7, ribbonColors[1], 34);
    drawSwirlRibbon(0.68, 32, 0.0048, 0.95, ribbonColors[2], 26);
    drawSwirlRibbon(0.86, 24, 0.0054, -0.62, ribbonColors[3], 22);

    for (const b of bubbles) {
      b.yRatio -= b.riseSpeed * dt;
      if (b.yRatio < -0.08) {
        b.yRatio = 1.08;
      }

      const cx = b.xRatio * width + Math.sin(phase * b.swayFreq + b.seed) * b.swayAmp;
      const cy = b.yRatio * height;

      const grad = ctx.createRadialGradient(
        cx - b.radius * 0.28,
        cy - b.radius * 0.28,
        b.radius * 0.1,
        cx,
        cy,
        b.radius
      );
      grad.addColorStop(0, b.coreColor);
      grad.addColorStop(0.72, b.rimColor);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.beginPath();
      ctx.arc(cx, cy, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
