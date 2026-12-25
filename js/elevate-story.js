import { stage, clock, spring, reduced, clamp, cutEdge } from './paper.js';
import { guide } from './guide.js';
import { makeCurve } from './elevate-draw.js';
import { rooms } from './elevate-rooms.js';
import { moment } from './elevate-moment.js';
cutEdge(document.querySelector('.foot'), 5);
document.querySelectorAll('.elevate-both, .elevate-side').forEach(guide); rooms(document.querySelector('.elevate-rooms')); moment(document.querySelector('.elevate-moment'));
const el = document.querySelector('.elevate-plot'), star = el.querySelector('.elevate-star'), out = k => document.querySelector(`#elevate-out [data-${k}]`);
const WIDE = { w: 800, h: 600, ox: 400, oy: 300, u: 56, bg: 'plot', H: 6, K: 4 }, TALL = { w: 640, h: 640, ox: 320, oy: 320, u: 56, bg: 'plotP', H: 4, K: 4 };
const small = matchMedia('(max-width:700px)'); let L = small.matches ? TALL : WIDE;
const st = await stage(el, 'elevate', { w: L.w, h: L.h }); const bgs = { plot: st.sprite('plot'), plotP: st.sprite('plotP') };
const curve = makeCurve(el), pins = [st.sprite('pin'), st.sprite('pin')], mark = st.sprite('star'), say = document.querySelector('.elevate-side [data-say]');
let moved = false, h = 3, k = -4, dirty = true, held = false; const sh = spring(h, { k: 240, c: 18 }), sk = spring(k, { k: 240, c: 18 }), pop = spring(1, { k: 300, c: 14 });

const M = '−', num = n => (n < 0 ? M : '') + Math.abs(n), sign = n => (n < 0 ? ` ${M} ` : ' + ') + Math.abs(n), sq = '<sup>2</sup>';
const show = (q, v) => { if (q.innerHTML !== v) q.innerHTML = v };
function write() {
  show(out('v'), `y = ${h ? `(x${sign(-h)})` : 'x'}${sq}${k ? sign(k) : ''}`);
  const b = -2 * h, c = h * h + k; show(out('x'), `y = x${sq}${b ? sign(b) + 'x' : ''}${c ? sign(c) : ''}`);
  const s = Math.sqrt(-k), whole = Number.isInteger(s);
  show(out('r'), k > 0 ? 'No crossing' : k === 0 ? `x = ${num(h)}` : whole ? `x = ${num(h - s)} or x = ${num(h + s)}` : `x = ${h ? num(h) + ' ' : ''}± √${-k}`);
  if (moved) { const line = k > 0 ? 'No answers up here. The curve never comes down to the line.' : k === 0 ? 'One touch, one answer. That is a perfect square.' : h === 3 && k === -4 ? 'That is the problem from the school. It crosses at 1 and 5.' : 'It crosses twice, so there are two answers.'; if (say.textContent !== line) say.textContent = line }
  show(out('rn'), k > 0 ? 'the curve stays above the line' : k === 0 ? 'it touches the line once' : 'where it crosses the line');
}
function draw() {
  const X = x => L.ox + x * L.u + 2, Y = y => L.oy - y * L.u + 2, a = sh.x, b = sk.x;
  const arms = [-1, 1].map(dir => { const list = []; let d = 0, px = X(a), py = Y(b); for (let i = 0; i < 700; i++) { const x = a + dir * i * .006, y = (x - a) ** 2 + b, qx = X(x), qy = Y(y); d += Math.hypot(qx - px, qy - py); px = qx; py = qy; list.push([qx, qy, d]); if (qy < -20) break } return list });
  curve.path([...arms[0].reverse(), ...arms[1]], L.w, L.h); curve.draw();
  const r = b < 0 ? Math.sqrt(-b) : 0; pins.forEach((p, j) => p.show(b <= .03 && !(j && r < .12)).set({ x: X(a + (j ? r : -r)) - p.ox, y: Y(0) - p.oy }));
  mark.set({ x: X(a) - mark.ox, y: Y(b) - mark.oy, sx: pop.x, sy: pop.x }); const u = st.u, sz = Math.max(56, 74 * u); star.style.cssText = `width:${sz}px;height:${sz}px;transform:translate(${X(a) * u - sz / 2}px,${Y(b) * u - sz / 2}px)`;
}
function put(nh, nk) { nh = clamp(Math.round(nh), -L.H, L.H); nk = clamp(Math.round(nk), -L.K, L.K); if (nh === h && nk === k) return; h = nh; k = nk; moved = true; if (!held) { sh.to = h; sk.to = k } if (reduced) { sh.x = h; sk.x = k; draw() } write() }
let grab = [0, 0]; const val = e => { const [x, y] = st.toUnits(e); return [(x - L.ox) / L.u, (L.oy - y) / L.u] };
star.addEventListener('pointerdown', e => { if (e.button) return; held = true; star.setPointerCapture(e.pointerId); const v = val(e); grab = [v[0] - sh.x, v[1] - sk.x]; pop.to = 1.2 });
star.addEventListener('pointermove', e => { if (!held) return; const v = val(e), a = clamp(v[0] - grab[0], -L.H, L.H), b = clamp(v[1] - grab[1], -L.K, L.K); if (!reduced) { sh.x = sh.to = a; sk.x = sk.to = b } put(a, b) });
for (const n of ['pointerup', 'pointercancel']) star.addEventListener(n, () => { if (!held) return; held = false; sh.to = h; sk.to = k; pop.to = 1 });
star.addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (m) { e.preventDefault(); put(h + m[0], k + m[1]) } });
function layout() { L = small.matches ? TALL : WIDE; el.style.setProperty('--ar', `${L.w}/${L.h}`); st.w = L.w; st.h = L.h; for (const b in bgs) bgs[b].show(b === L.bg); if (Math.abs(h) > L.H) put(h, k); st.all.forEach(s => s.draw(true)); draw() }
st.onfit = layout; small.addEventListener('change', () => { layout(); st.fit() }); layout(); write();
if (!reduced) clock.add(el, (t, dt) => { if (held && sh.x === sh.to) { pop.step(dt); return draw() } if (sh.still && sk.still && pop.still) return; sh.step(dt); sk.step(dt); pop.step(dt); draw() });
