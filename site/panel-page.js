(() => {
  const toc = document.querySelector('[data-panel-toc]');
  if (!toc) return;
  const top = document.querySelector('.top');
  const place = () => document.documentElement.style.setProperty('--panel-top', `${top ? top.offsetHeight : 0}px`);
  place();
  addEventListener('resize', place, {passive: true});
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  const parts = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  if (!('IntersectionObserver' in window) || !parts.length) return;
  const mark = id => { for (const a of links) { if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); } };
  const seen = new Map();
  const io = new IntersectionObserver(es => {
    for (const e of es) seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null);
    const shown = parts.filter(p => seen.get(p.id) != null);
    if (shown.length) mark(shown[0].id);
  }, {rootMargin: '-30% 0px -55% 0px'});
  for (const p of parts) io.observe(p);
})();
