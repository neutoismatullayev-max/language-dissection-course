(() => {
  const skip = '[class*="bubble"], [class*="msg"], [class*="transcript"], [class*="ribbon"]';
  const show = (el, delay = 0) => {
    if (!(el instanceof HTMLElement) || el.dataset.isfPicSeen || el.matches(skip)) return;
    el.dataset.isfPicSeen = '1';
    if (delay > 0) el.style.animationDelay = `${delay}ms`;
    el.classList.add('isf-pic-enter');
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.card, .panel, .studio-card, .lesson-card, main > section').forEach((el, i) => {
      show(el, Math.min(i * 35, 210));
    });

    const mo = new MutationObserver((list) => {
      for (const m of list) {
        for (const n of m.addedNodes) {
          if (n instanceof HTMLElement && n.offsetHeight > 20 && !n.matches(skip)) {
            show(n, 0);
          }
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
  });
})();
