(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const selector = '.year-section,.card,.stat,.filter-bar,.progress-bar-wrap';

  const reveal = root => {
    const items = [...(root.matches?.(selector) ? [root] : []), ...(root.querySelectorAll?.(selector) || [])];
    items.forEach((el, index) => {
      if (el.dataset.wowReady) return;
      el.dataset.wowReady = 'true';
      el.style.setProperty('--reveal-delay', `${Math.min(index * 28, 260)}ms`);
      if (!reduceMotion) requestAnimationFrame(() => el.classList.add('wow-in'));
      else el.classList.add('wow-in');
    });
  };

  document.body.classList.add('wow-ready');
  reveal(document);
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (node.nodeType === 1) reveal(node);
  }))).observe(document.getElementById('mainContent'), { childList: true, subtree: true });

  if (!reduceMotion) {
    document.addEventListener('pointermove', event => {
      const card = event.target.closest('.card');
      if (!card) return;
      const bounds = card.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      card.style.setProperty('--spot-x', `${x}px`);
      card.style.setProperty('--spot-y', `${y}px`);
      card.style.setProperty('--tilt-x', `${((y / bounds.height) - .5) * -4}deg`);
      card.style.setProperty('--tilt-y', `${((x / bounds.width) - .5) * 4}deg`);
    });
    document.addEventListener('pointerout', event => {
      const card = event.target.closest('.card');
      if (card && !card.contains(event.relatedTarget)) card.style.removeProperty('transform');
    });
  }

  // Atajo útil, no una función nueva: lleva la atención a la búsqueda existente.
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      event.preventDefault();
      document.getElementById('searchInput')?.focus();
    }
  });

  document.getElementById('quickSearch')?.addEventListener('click', () => document.getElementById('searchInput')?.focus());

  if (!reduceMotion) {
    const canvas = document.getElementById('constellation');
    const context = canvas?.getContext('2d');
    if (canvas && context) {
      let dots = [];
      let pointer = { x: -1000, y: -1000 };
      const resize = () => {
        const ratio = Math.min(devicePixelRatio || 1, 2);
        canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
        canvas.style.width = `${innerWidth}px`; canvas.style.height = `${innerHeight}px`;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        dots = Array.from({ length: Math.min(52, Math.max(24, Math.round(innerWidth / 30))) }, () => ({
          x: Math.random() * innerWidth, y: Math.random() * innerHeight,
          vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18, r: Math.random() * 1.4 + .5
        }));
      };
      const draw = () => {
        context.clearRect(0, 0, innerWidth, innerHeight);
        dots.forEach(dot => { dot.x += dot.vx; dot.y += dot.vy; if (dot.x < 0 || dot.x > innerWidth) dot.vx *= -1; if (dot.y < 0 || dot.y > innerHeight) dot.vy *= -1; });
        for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x, dy = dots[i].y - dots[j].y, distance = Math.hypot(dx, dy);
          if (distance < 115) { context.strokeStyle = `rgba(129,140,248,${(1 - distance / 115) * .14})`; context.beginPath(); context.moveTo(dots[i].x, dots[i].y); context.lineTo(dots[j].x, dots[j].y); context.stroke(); }
        }
        dots.forEach(dot => { const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y); context.fillStyle = distance < 150 ? '#6ee7b7' : '#a5b4fc'; context.globalAlpha = distance < 150 ? .9 : .35; context.beginPath(); context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2); context.fill(); });
        context.globalAlpha = 1; requestAnimationFrame(draw);
      };
      addEventListener('pointermove', event => { pointer = { x: event.clientX, y: event.clientY }; }, { passive: true });
      addEventListener('resize', resize, { passive: true }); resize(); draw();
    }
  }
})();
