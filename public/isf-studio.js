(() => {
  if (document.body.dataset.isfStudioMounted === '1') return;
  document.body.dataset.isfStudioMounted = '1';

  const page = window.location.pathname.split('/').pop() || 'index.html';
  const nav = [
    { label: 'Modullar', href: 'index.html', icon: '◈' },
    { label: "O'qish", href: 'reading-lessons.html', icon: '📖' },
    { label: 'Yozish', href: 'writing-lessons.html', icon: '✍️' },
    { label: 'Tahlil', href: 'dissection.html', icon: '🔬' },
    { label: 'Progress Tracking', href: 'mentor.html', icon: '📈' },
  ];

  const shell = document.createElement('div');
  shell.className = 'isf-app-shell';

  const topbar = document.createElement('header');
  topbar.className = 'isf-topbar';
  topbar.innerHTML = `
    <div class="isf-brand-wrap">
      <div class="isf-logo-mark">ISF</div>
      <div class="isf-title-text">ISF Student Analyzer</div>
    </div>
    <div style="display:flex;gap:8px;">
      <a class="isf-quick-btn" style="padding:6px 11px;font-size:0.76rem;" href="speaking-practice.html">Speaking</a>
      <a class="isf-quick-btn primary" style="padding:6px 11px;font-size:0.76rem;" href="dissection.html">Tahlil qilish</a>
    </div>
  `;

  const sidebar = document.createElement('aside');
  sidebar.className = 'isf-sidebar';
  sidebar.innerHTML = nav
    .map(n => `<a class="isf-nav-link ${page === n.href ? 'active' : ''}" href="${n.href}"><span>${n.icon}</span><span>${n.label}</span></a>`)
    .join('');

  const main = document.createElement('main');
  main.className = 'isf-main';

  const nativeWrap = document.createElement('div');
  nativeWrap.className = 'isf-native-wrap';

  const children = Array.from(document.body.childNodes).filter(c => c !== shell);
  for (const c of children) {
    if (c.nodeType === Node.ELEMENT_NODE && ['SCRIPT', 'STYLE', 'LINK'].includes(c.tagName)) continue;
    nativeWrap.appendChild(c);
  }

  const deck = document.createElement('section');
  deck.innerHTML = `
    <div class="isf-kpi-row">
      <div class="isf-kpi-box">
        <div class="isf-kpi-label">Jami elementlar</div>
        <div class="isf-kpi-val">1,240</div>
      </div>
      <div class="isf-kpi-box">
        <div class="isf-kpi-label">Sessiya</div>
        <div class="isf-kpi-val">LIVE</div>
      </div>
      <div class="isf-kpi-box">
        <div class="isf-kpi-label">Aniqlik</div>
        <div class="isf-kpi-val">86</div>
      </div>
      <div class="isf-kpi-box">
        <div class="isf-kpi-label">Dinamika</div>
        <div class="isf-kpi-val">+14%</div>
      </div>
    </div>
    <div class="isf-dosye-row">
      <div class="isf-dosye-box">
        <div class="isf-dosye-top">
          <span>Lingvistik dosye</span>
          <span style="color:#22d3ee;font-size:0.72rem;font-family:'JetBrains Mono',monospace;">SIGNAL ACTIVE</span>
        </div>
        <div class="isf-wave-canvas-wrap">
          <canvas id="isfWaveCanvas"></canvas>
        </div>
      </div>
      <div class="isf-dosye-box">
        <div class="isf-dosye-top">
          <span>Tezkor boshqaruv</span>
          <span style="color:#8b9bb4;font-size:0.72rem;font-family:'JetBrains Mono',monospace;">STUDIO</span>
        </div>
        <div class="isf-quick-btns">
          <a class="isf-quick-btn primary" href="speaking-practice.html"><span>So'zlashuv amaliyoti</span><span>→</span></a>
          <a class="isf-quick-btn" href="dissection.html"><span>Tahlil qilish va o'rganish</span><span>→</span></a>
          <a class="isf-quick-btn" href="reading-writing.html"><span>Qayta yozish / tahlil</span><span>→</span></a>
        </div>
      </div>
    </div>
  `;

  main.appendChild(deck);
  main.appendChild(nativeWrap);
  shell.appendChild(topbar);
  shell.appendChild(sidebar);
  shell.appendChild(main);
  document.body.prepend(shell);

  const canvas = document.getElementById('isfWaveCanvas');
  if (canvas instanceof HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    let t = 0;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (amp, freq, spd, color, yMid) => {
      if (!ctx) return;
      const w = canvas.clientWidth || 600;
      const h = canvas.clientHeight || 116;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * yMid + Math.sin(x * freq + t * spd) * amp + Math.cos(x * freq * 0.5 - t * spd * 0.7) * (amp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    const loop = () => {
      if (ctx) {
        ctx.clearRect(0, 0, canvas.clientWidth || 600, canvas.clientHeight || 116);
        draw(17, 0.015, 1.0, 'rgba(34, 211, 238, 0.88)', 0.52);
        draw(13, 0.02, -0.8, 'rgba(129, 140, 248, 0.82)', 0.56);
        draw(10, 0.012, 0.65, 'rgba(59, 130, 246, 0.78)', 0.48);
      }
      t += 0.032;
      requestAnimationFrame(loop);
    };
    loop();
  }
})();
