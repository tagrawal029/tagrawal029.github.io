import { stage, clock, spring, reduced } from './paper.js';
import { me } from './guide.js';
import './scenes.js';
{ let x = 0, d = '', y = 3, s = 41; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280); while (x < 640) { const n = 4 + (r() * 14 | 0); y = Math.max(0, Math.min(5, y + (r() * 3 | 0) - 1)); d += `M${x} ${y}h${n}V6H${x}z`; if (r() < .3) d += `M${x + 1} ${y - 2}h1v2h-1zM${x + 3} ${y - 1}h1v1h-1z`; x += n } document.querySelector('.ground').innerHTML = `<svg viewBox="0 0 640 6" width="2560" height="24" shape-rendering="crispEdges"><path d="${d}"/></svg>` }
const hi = document.querySelector('#hi'), mk = me('happy'); hi.prepend(mk);
const row = document.querySelector('.letters .stage'), links = [...document.querySelectorAll('.ltr')];
const small = matchMedia('(max-width:700px)'), W = { T: 277.4, A: 345, N: 363.5, U: 339.8, S: 312.3, H: 348.2 };
const K = .66, place = () => { const o = {}; if (small.matches) { const k = .62; let x = 0; for (const c of 'TAN') { o[c] = { x, y: 14, k }; x += W[c] * k + 4 } x = 4; for (const c of 'USH') { o[c] = { x, y: 336, k }; x += W[c] * k + 2 } o.w = 626; o.h = 541 } else { // art pixels stay whole, so any width left over goes between the letters
    const base = [...'TANUSH'].reduce((n, c) => n + W[c] * K + 3, 0), cs = getComputedStyle(row.parentElement), room = (row.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * (innerWidth > 1100 ? .72 : 1), d = devicePixelRatio || 1, p = Math.max(1, Math.floor(room / (base / 4) * d + .14)) / d, gap = 3 + Math.max(0, Math.min(60, Math.floor((room / p * 4 - base) / 5 / 4) * 4));
    let x = 0; for (const c of 'TANUSH') { o[c] = { x, y: 26, k: K }; x += W[c] * K + gap } o.w = Math.round(x - gap + 3); o.h = 242 } return o };
let P = place(); const st = await stage(row, 'home', { w: P.w, h: P.h }), L = {};
for (const c of 'TANUSH') L[c] = st.sprite(c, { });
const on = st.sprite('Uon', {}); on.img.style.opacity = 0; on.img.style.transition = 'opacity .25s steps(3)';
const sketch = st.sprite('Asketch', {}); sketch.img.style.opacity = 0;
const rotors = [st.sprite('rotor', {}), st.sprite('rotor', {})], chain = Array.from({ length: 6 }, () => st.sprite('link', {}));
const layout = () => { P = place(); st.w = P.w; st.h = P.h; row.style.setProperty('--ar', `${P.w}/${P.h}`); st.fit(); for (const c of 'TANUSH') { L[c].set({ x: P[c].x, y: P[c].y, }); const a = links.find(l => l.dataset.l === c); a.style.cssText = `left:${P[c].x / P.w * 100}%;width:${W[c] * P[c].k / P.w * 100}%;top:${P[c].y / P.h * 100}%;height:${320 * P[c].k / P.h * 100}%` } on.set({ x: P.U.x, y: P.U.y }); sketch.set({ x: P.A.x, y: P.A.y }) };
layout(); st.fit(); small.addEventListener('change', layout); addEventListener('resize', () => { layout(); st.fit() });

const sw = spring(0, { k: 34, c: 1.7 }), lift = spring(0, { k: 46, c: 7 }), up = spring(0, { k: 130, c: 13 }), crash = spring(0, { k: 210, c: 12 }), nudge = spring(0, { k: 260, c: 9 }); let noise = 0, spin = 0, held = '';
const act = { T() { up.to = -20; setTimeout(() => up.to = 0, 700) }, A() { sketch.img.style.opacity = 1; sketch.img.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 900, delay: 250, easing: 'steps(12)', fill: 'forwards' }) }, N() { noise = 1 }, U() { on.img.style.opacity = 1; clearTimeout(act.u); act.u = setTimeout(() => { if (held !== 'U') on.img.style.opacity = 0 }, 1100) }, S() { sw.kick(sw.v < 0 ? -2.1 : 2.1) }, H() { lift.to = -34; clearTimeout(act.h); act.h = setTimeout(() => { if (held !== 'H') lift.to = 0 }, 1200) } };
let q = 0, qa = 0;
function draw(t, dt) {
  for (const s of [sw, lift, up, crash, nudge]) s.step(dt);
  if ((qa += dt) > 1 / 12) { qa = 0; q++ } // things nobody is touching move on a 12 fps count
  noise *= Math.exp(-dt * 2.2); const k = P.S.k, j = (n, a) => Math.sin(q * 12.99 + n * 78.2) * a;
  L.T.set({ dy: Math.round(up.x / 6) * 6 }); L.A.set({ dx: crash.x, r: crash.x * .12 }); L.N.set({ r: nudge.x + j(1, 5 * noise), dx: j(2, 9 * noise) + Math.max(0, nudge.x * 2), dy: j(3, 7 * noise) });
  L.S.set({ ox: 156, oy: -190, r: sw.x * 57.3 * .5 }); const a = sw.x * .5, sx = P.S.x + 156 * k, py = P.S.y - 190 * k; chain.forEach((l, i) => { const d = i * 24 + 4; l.set({ x: sx - 8 - Math.sin(a) * d, y: py + d * Math.cos(a), r: a * 57.3 + (i % 2 ? 8 : -8), sx: i % 2 ? .6 : 1 }); l.img.style.opacity = (small.matches && i < 4) || (innerWidth < 1400 && i < 3) ? 0 : 1 });
  const fly = lift.x + (Math.abs(lift.x) > 3 ? Math.sin(t * 5) * 2.5 : 0); if (!reduced) spin += dt * (6 + Math.abs(lift.x) * 1.6); L.H.set({ dy: fly, r: Math.sin(t * 2.6) * Math.min(2, -lift.x * .06) });
  const hk = P.H.k; rotors.forEach((r, i) => r.set({ x: P.H.x + (i ? 279 : 64) * hk - 53, y: P.H.y - 12 + fly, sx: Math.cos(spin * (i ? 1.13 : 1)) }));
}
clock.add(row, draw); draw(0, 0);
links.forEach(a => { const c = a.dataset.l, go = () => { if (reduced) { if (c === 'U') on.img.style.opacity = 1; return } held = c; act[c](); mk.mood('cheer') }, stop = () => { held = ''; mk.mood('happy'); if (c === 'H') lift.to = 0; if (c === 'U') on.img.style.opacity = 0 }; a.addEventListener('pointerenter', go); a.addEventListener('focus', () => a.matches(':focus-visible') && go()); a.addEventListener('pointerleave', stop); a.addEventListener('blur', stop) });
if (!reduced) { [...'SHUNAT'].forEach((c, i) => setTimeout(() => act[c](), 350 + i * 190)); let i = 0; setInterval(() => { if (!held && !document.hidden && scrollY < innerHeight * .5) act['SHTUAN'[i++ % 6]]() }, 5200) }
