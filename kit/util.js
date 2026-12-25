export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => 1 - (1 - clamp(t)) ** 3;
export function h(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat().filter((k) => k != null));
  return n;
}
export function s(tag, attrs = {}, ...kids) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  n.append(...kids.flat());
  return n;
}
export function scope() {
  const undo = [];
  return {
    add(fn) { undo.push(fn); return fn; },
    on(target, type, fn, opts) { target.addEventListener(type, fn, opts); undo.push(() => target.removeEventListener(type, fn, opts)); },
    size(el, fn) { const o = new ResizeObserver(() => fn()); o.observe(el); undo.push(() => o.disconnect()); },
    loop(el, tick) {
      let seen = false, id = 0, last = 0;
      const frame = (now) => { id = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; tick(dt, now / 1000); };
      const set = () => {
        const run = seen && !document.hidden;
        if (run && !id) { last = performance.now(); id = requestAnimationFrame(frame); }
        if (!run && id) { cancelAnimationFrame(id); id = 0; }
      };
      const o = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; set(); }); o.observe(el);
      document.addEventListener('visibilitychange', set);
      undo.push(() => { cancelAnimationFrame(id); o.disconnect(); document.removeEventListener('visibilitychange', set); });
    },
    destroy() { undo.splice(0).reverse().forEach((f) => f()); },
  };
}
