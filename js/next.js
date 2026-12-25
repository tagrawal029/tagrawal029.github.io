const calm = matchMedia('(prefers-reduced-motion: reduce)'), FPS = 10;
for (const link of document.querySelectorAll('.next-scene')) {
  const img = link.querySelector('img'), way = link.closest('.next-way'), n = +link.style.getPropertyValue('--n');
  const hold = Object.fromEntries((link.dataset.hold || '').split(' ').filter(Boolean).map(p => p.split(':').map(Number)));
  const film = Array.from({ length: n }, (_, i) => Array(hold[i] || 1).fill(i)).flat();
  const show = f => { img.style.transform = f === n - 1 ? '' : `translateY(${-100 * f / n}%)` };
  let timer = 0, seen = false;
  const play = async () => {
    if (timer || calm.matches) return;
    let at = 0; timer = -1; await img.decode().catch(() => { });
    show(film[0]); timer = setInterval(() => { show(film[++at]); if (at >= film.length - 1) { clearInterval(timer); timer = 0 } }, 1000 / FPS);
  };
  if (!calm.matches) show(0);
  calm.addEventListener('change', () => { if (calm.matches) { clearInterval(timer); timer = 0; show(n - 1) } });
  new IntersectionObserver((es, io) => { if (!seen && es.some(e => e.isIntersecting)) { seen = true; io.disconnect(); setTimeout(play, 350) } }, { threshold: .55 }).observe(link.querySelector('.next-view'));
  link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && seen) play() });
  link.addEventListener('focus', () => { if (link.matches(':focus-visible')) { seen = true; play() } });
  const at = k => +link.style.getPropertyValue(k), x = at('--x'), fit = () => {
    const w = way.clientWidth, d = devicePixelRatio || 1, s = w > 960 ? Math.ceil(w * d / 480) / d : d > 1 ? Math.min(2, Math.max(Math.ceil(1.3 * d), Math.floor(w * d / at('--fit'))) / d) : 2;
    way.style.setProperty('--s', s); link.style.setProperty('--x', s < 2 ? at('--all') : x);
  };
  new ResizeObserver(fit).observe(way);
}
