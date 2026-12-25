import { clock, spring, onArrive, drag, reduced, clamp, lerp } from '../paper.js';
import { MOODS } from '../../kit/tanush.js';
const $ = (r, s) => r.querySelector(s), wait = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms)), H = 86, INK = '#1f130c', CREAM = '#fffaf0';
const fan = Object.fromEntries(['idle', 'blink', 'cheer'].map(m => { const c = Object.assign(document.createElement('canvas'), { width: 36, height: 36 }), g = c.getContext('2d'); for (const [f, d] of MOODS[m]) { g.fillStyle = f; for (const [, x, y, n] of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) g.fillRect(+x, +y, +n, 1) } return [m, c] }));
const art = n => new URL(`../../art/also/${n}`, import.meta.url), json = n => fetch(art(n)).then(r => r.json());
let sheet, at;

export async function mount(root) {
  sheet = new Image(); sheet.src = art('atlas.webp'); [at] = await Promise.all([json('atlas.json'), sheet.decode()]);
  plan(root); const lay = arcade(root), screens = await Promise.all([surge(root), nba(root), stock(root)]);
  const fit = () => { plan(root); screens.forEach(s => s.fit()); lay() }; new ResizeObserver(fit).observe(root); $(root, 'h2 img').addEventListener('load', lay); document.fonts?.ready.then(lay); addEventListener('resize', fit); fit();
}
const grid = { p: 3, C: 128, cols: 3, cheer: 0 };
function plan(root) {
  const w = root.clientWidth, d = devicePixelRatio || 1, cols = w >= 1100 ? 3 : 1, p = Math.max(1, Math.round((w >= 2400 && innerHeight > 1100 ? 5 : w >= 1760 && innerHeight >= 820 ? 4 : 3) * d)) / d, A = Math.floor(w / p); let C, g, L;
  if (cols > 1) { g = A >= 440 ? 16 : A >= 400 ? 14 : 7; C = Math.min(136, Math.floor((A - 2 * g - 2 * (A >= 440 ? 25 : A >= 400 ? 24 : 5)) / 3)) & ~1; L = Math.floor((A - 3 * C - 2 * g) / 2) }
  else if (w > 700) { C = w < 780 ? 114 : 128; g = 0; L = w < 780 ? 8 : 12 } else { C = Math.min(130, A - 8) & ~1; g = 0; L = Math.floor((A - C) / 2) }
  Object.assign(grid, { p, C, cols, A }); for (const [k, v] of [['--px', p + 'px'], ['--C', C], ['--g', g], ['--L', L]]) root.style.setProperty(k, v);
}
const LOOK = { surge: ['#d23c35', '#ff8d7c', '#8f2321', '#ffd23f'], nba: ['#ee7a2d', '#ffb884', '#a8450f', '#fffaf0'], stock: ['#1f8a6a', '#6fd6a0', '#0f5140', '#ffd23f'] };
function arcade(root, onpaint) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), back = document.createElement('canvas'), bg = back.getContext('2d'); cv.className = 'also-room'; cv.setAttribute('aria-hidden', 'true'); root.prepend(cv);
  const pen = g => ({ box: (x, y, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) } }, put: (id, x, y) => { const [u, v, w, h] = at[id]; g.drawImage(sheet, u + 2, v + 2, w, h, Math.round(x), Math.round(y), w, h) } });
  const B = pen(bg), F = pen(g), { box, put } = B; let W = 0, HH = 0, R, key = '', q = 0, stars = [], mk = null;
  const seeded = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const lamp = (P, x, y, on, c = '#fff3c4') => { P.box(x, y, 2, 2, on ? c : '#a8752a'); if (on) P.box(x, y, 1, 1, '#ffffff') };
  const ring = (P, [x, y, w, h], k) => { let i = 0; const go = (a, b) => lamp(P, a, b, (i++ + k) % 3 > 0); for (let a = 0; a <= w - 2; a += 8) go(x + a, y); for (let b = 8; b <= h - 2; b += 8) go(x + w - 2 - (w - 2) % 8, y + b); for (let a = (w - 2) - (w - 2) % 8 - 8; a >= 0; a -= 8) go(x + a, y + h - 2); for (let b = h - 10; b >= 6; b -= 8) go(x, y + b) };
  const marquee = (P, c, k) => { for (let a = 5, i = 0; a < c.w - 5; a += 6, i++) lamp(P, c.x + a, c.y + 1, (i + k) % 3 > 0) };
  const wall = (y0, y1, rail) => {
    box(0, y0, W, y1 - y0, '#4b2f7d'); for (let x = (R.cx % 24) - 24; x < W; x += 24) box(x, y0, 12, y1 - y0, '#472c77');
    for (let y = y0 + 16, r = 0; y < y1 - 44; y += 18, r++) for (let x = (R.cx % 24) - 24 + (r % 2 ? 18 : 6); x < W; x += 24) { box(x - 1, y, 3, 1, '#5d3d95'); box(x, y - 1, 1, 3, '#5d3d95') }
    box(0, y0, W, 6, '#2a1b52'); box(0, y0 + 5, W, 1, INK); box(0, y0 + 6, W, 2, '#3a2465');
    const d = y1 - 40; box(0, d, W, 40, '#352768'); box(0, d, W, 1, INK); box(0, d + 1, W, 2, '#7a57b8'); box(0, d + 3, W, 1, '#241a4c'); for (let x = (R.cx % 24) - 24; x < W; x += 24) { box(x, d + 4, 1, 32, '#281d55'); box(x + 1, d + 4, 1, 32, '#443480') } box(0, y1 - 5, W, 5, '#241a4c'); box(0, y1 - 5, W, 1, '#5a44a0');
  };
  const carpet = (y0, y1, seed) => {
    box(0, y0, W, y1 - y0, '#262a6c'); box(0, y0, W, 1, INK); box(0, y0 + 1, W, 3, '#1c1f55'); const r = seeded(seed), cs = ['#2f8f9e', '#b0487f', '#c08a2e', '#5a62c8'];
    for (let y = y0 + 7, n = 0; y < y1 - 5; y += 11, n++) for (let x = (n % 2) * 11 - 4; x < W; x += 22) { const c = cs[r() * 4 | 0], X = x + (r() * 8 | 0), Y = y + (r() * 4 | 0), k = r() * 4 | 0; if (k < 1) for (let i = 0; i < 4; i++) box(X + i, Y + i, 7 - 2 * i, 1, c); else if (k < 2) for (let i = 0; i < 9; i++) box(X + i, Y + [0, 1, 2, 1][i % 4], 1, 2, c); else if (k < 3) { box(X, Y, 4, 4, c); box(X + 1, Y + 1, 2, 2, '#262a6c') } else { box(X, Y + 1, 5, 1, c); box(X + 2, Y - 1, 1, 5, c) } }
  };
  const view = (x, y, w, h) => {
    box(x - 4, y - 4, w + 8, h + 8, INK); box(x - 3, y - 3, w + 6, h + 6, '#a5673f'); box(x - 3, y - 3, w + 6, 1, '#d99a66'); box(x - 3, y + h + 1, w + 6, 2, '#6f3d22'); box(x - 1, y - 1, w + 2, h + 2, INK);
    const sky = ['#1d2160', '#2b2a78', '#4a3490', '#7d429b', '#c0568f', '#ef7f77', '#ffb26b'], cuts = [0, .2, .36, .5, .64, .78, .9, 1]; sky.forEach((c, i) => { const a = Math.round(h * cuts[i]), b = Math.round(h * cuts[i + 1]); box(x, y + a, w, b - a, c); if (i) for (let u = 0; u < w; u += 2) box(x + u, y + a - 1, 1, 1, c) });
    stars = []; const r = seeded(31); for (let i = 0; i < w / 9; i++) stars.push([x + 2 + (r() * (w - 4) | 0), y + 1 + (r() * h * .4 | 0), r() * 40 | 0]);
    for (const [c, lo, hi, s] of [['#6a3a86', .2, .42, 5], ['#2a1f58', .08, .34, 9]]) { const t = seeded(s * 7 + 1); for (let a = 0; a < w;) { const n = Math.min(w - a, 7 + (t() * 9 | 0)), k = Math.round(h * (lo + t() * (hi - lo))); box(x + a, y + h - k, n, k, c); if (s === 9) { for (let v = y + h - k + 3; v < y + h - 2; v += 4) for (let u = 2; u < n - 2; u += 3) if (t() < .5) box(x + a + u, v, 1, 2, '#ffd97a') } else if (t() < .4) box(x + a + (n >> 1), y + h - k - 3, 1, 3, c); a += n } }
    for (let a = Math.round(w / Math.round(w / 48)), n = a; a < w - 8; a += n) { box(x + a - 1, y, 3, h, INK); box(x + a, y, 1, h, '#a5673f') }
  };
  const NEON = { star: ['.......x.......', '......x.x......', '......x.x......', '.....x...x.....', 'xxxxxx...xxxxxx', '.x...........x.', '..xx.......xx..', '...x.......x...', '...x...x...x...', '..x..xx.xx..x..', '..x.x.....x.x..', '..xx.......xx..'], pad: ['...xxxxxxxxxxxxx...', '..x.............x..', '.x...o.......z...x.', '.x..ooo.....z.z..x.', 'x....o.......z....x', 'x.................x', 'x...xxxxxxxxxxx...x', 'x..x...........x..x', '.xx.............xx.'], heart: ['.xxx...xxx.', 'x...x.x...x', 'x....x....x', 'x.........x', 'x.........x', '.x.......x.', '..x.....x..', '...x...x...', '....x.x....', '.....x.....'], bolt: ['.....xxxxx', '....x...x.', '...x...x..', '..x...xxxx', '.x......x.', 'xxxx...x..', '...x..x...', '..x..x....', '..x.x.....', '.xxx......', '.x........'] };
  const neon = (id, cx, cy, c, o = '#fffaf0') => { const m = NEON[id], w = m[0].length, h = m.length, x = Math.round(cx - w / 2), y = Math.round(cy - h / 2); box(x - 6, y - 5, w + 12, h + 10, INK); box(x - 5, y - 4, w + 10, h + 8, '#241a4c'); box(x - 5, y - 4, w + 10, 1, '#5a44a0'); m.forEach((r, j) => [...r].forEach((k, i) => k !== '.' && box(x + i, y + j, 1, 1, k === 'x' ? c : o))) };
  const cabinet = c => {
    const { x, y, w, h, s, d, face, look: [C, Li, D, T] } = c, b = y + h;
    for (let i = 0; i < 5; i++) box(x + 1 + i, b - 1 + i, w + 2 - i * 2 + 4, 1, '#161846'); // its shadow
    box(x + 4, b - 3, 10, 4, INK); box(x + w - 14, b - 3, 10, 4, INK);
    box(x + 2, y + 10, w - 4, h - 12, INK); box(x + 3, y + 10, w - 6, h - 13, C); box(x + 3, y + 10, 2, h - 13, Li); box(x + w - 6, y + 10, 3, h - 13, D); box(x + 3, b - 9, w - 6, 6, '#241d30'); box(x + 3, b - 10, w - 6, 1, INK); box(x + 3, b - 9, w - 6, 1, '#4a4358');
    for (let k = 0; k < 2; k++) for (let v = d[1] + 8; v < b - 11; v++) { const u = (v + k * 5) % 10; if (u < 5) { if (k) box(x + w - 8, v, 2, 1, T); else box(x + 5, v, 2, 1, T) } }
    box(x + 3, y + 22, w - 6, s[1] + s[3] - y - 18, INK); box(x + 4, y + 23, w - 8, s[1] + s[3] - y - 20, '#2b2438'); box(x + 4, y + 23, w - 8, 1, '#5d5470'); for (let u = 0; u < 30; u += 3) box(x + (w >> 1) - 15 + u, y + 23, 2, 1, INK); box(s[0] - 1, s[1] - 1, s[2] + 2, s[3] + 2, INK);
    box(x, y, w, 23, INK); box(x + 1, y + 1, w - 2, 21, D); box(x + 1, y + 1, w - 2, 1, Li); box(x + 1, y + 21, w - 2, 1, '#00000055'); box(x + 3, y + 3, w - 6, 18, INK); box(x + 4, y + 4, w - 8, 16, face); box(x + 4, y + 19, w - 8, 1, '#00000022');
    const py = s[1] + s[3] + 3, ph = d[1] + d[3] - py + 4; box(x - 2, py, w + 4, ph, INK); box(x - 1, py + 1, w + 2, ph - 2, C); box(x - 1, py + 1, w + 2, 2, Li); box(x - 1, py + 1, 1, ph - 2, Li); box(x + w - 1, py + 3, 2, ph - 4, D); box(x - 1, py + ph - 4, w + 2, 3, D); box(x + 3, py + ph, w - 6, 2, '#00000044');
    c.panel = [py, ph]; if (c.free > 21) put('stick', x + w - 21, c.btn - 9); if (c.free > 46) for (const [i, k] of [['#6fd6a0', '#1f8a5a'], ['#8fa4ff', '#4c62d6']].entries()) { const X = x + w - 44 + i * 10, Y = c.btn - (i ? 4 : 1); box(X, Y - 1, 8, 9, INK); box(X - 1, Y, 10, 7, INK); box(X, Y, 8, 6, k[1]); box(X + 1, Y, 6, 5, k[0]); box(X + 2, Y + 1, 2, 1, '#fffaf0') }
    if (!c.plateIn) { const y0 = py + ph + 5; put('door', x + (w >> 1) - 12, y0) } else { const y0 = c.plate[1] + c.plate[3] + 2, room = b - 10 - y0, mid = x + (w >> 1); if (room >= 33) put('door', mid - 12, y0 + (room - 30 >> 1)); else if (room >= 12) for (let v = y0 + 4, n = 0; v < b - 14 && n < 4; v += 5, n++) { box(mid - 22, v, 44, 3, INK); box(mid - 21, v + 2, 42, 1, Li) } }
  };
  const measure = () => {
    const p = grid.p, o = root.getBoundingClientRect(), of = e => { const r = e.getBoundingClientRect(); return [Math.round((r.left - o.left) / p), Math.round((r.top - o.top) / p), Math.round(r.width / p), Math.round(r.height / p)] };
    const cabs = [...root.querySelectorAll('article')].map(a => { const [x, y, w, h] = of($(a, '.also-cab')), pl = of($(a, '.also-plate')), k = a.dataset.cab, plateIn = pl[0] < x + w, bt = of($(a, '.btn')); return { k, x, y, w, h: plateIn ? pl[1] + pl[3] + 14 - y : h, s: of($(a, '.frame')), d: of($(a, '.also-do')), btn: bt[1] + (bt[3] >> 1), free: x + w - 6 - bt[0] - Math.max(bt[2], Math.ceil({ surge: 14, nba: 7, stock: 13.5 }[k] * parseFloat(getComputedStyle($(a, '.btn')).fontSize) / p)), plate: pl, plateIn, look: LOOK[k], face: getComputedStyle($(a, 'h3')).backgroundColor } });
    if (grid.cols > 1) { const h = Math.max(...cabs.map(c => c.h)); cabs.forEach(c => c.h = h) }
    return { cabs, title: of($(root, 'h2 img')), cx: cabs[0].x };
  };

  const scene = () => {
    const { cabs, title: t } = R, last = cabs.length - 1; mk = null;
    const floors = grid.cols > 1 ? [cabs[0]] : cabs; let top = 0; const zones = floors.map((c, i) => { const base = c.y + c.h - 12, next = floors[i + 1], end = next ? next.y - 17 : HH; const z = { top, base, end }; top = end; return z });
    zones.forEach((z, i) => { wall(z.top, z.base); carpet(z.base, z.end, 12 + i * 5); if (i) { box(0, z.top - 1, W, 1, INK) } });
    const u = t[3] / 37, even = n => n - (n + 2) % 8, sw = even(t[2] + (grid.cols > 1 ? 20 : 18)), sg = [t[0] - (sw - t[2] >> 1), t[1] - 8, sw, even(Math.round(28 * u) + 22)]; R.sign = [sg[0] + 2, sg[1] + 2, sg[2] - 4, sg[3] - 4]; for (const x of [sg[0] + 14, sg[0] + sg[2] - 17]) for (let y = 6; y < sg[1]; y += 3) { box(x, y, 3, 3, INK); box(x + 1, y, 1, 2, '#c9ced6') }
    box(sg[0] + 3, sg[1] + 3, sg[2], sg[3], '#33205c'); box(sg[0] - 1, sg[1] - 1, sg[2] + 2, sg[3] + 2, INK); box(...sg, '#8a4a2a'); box(sg[0], sg[1], sg[2], 1, '#c98251'); box(sg[0] + 5, sg[1] + 5, sg[2] - 10, sg[3] - 10, INK); box(sg[0] + 6, sg[1] + 6, sg[2] - 12, sg[3] - 12, '#fff3d6'); ring(B, R.sign, 0);
    const right = sg[0] + sg[2] + 2;
    if (grid.cols > 1) {
      const c = cabs[last], x0 = right + 14, x1 = Math.min(W - 10, c.x + c.w), h = c.y - 24; if (x1 - x0 > 60) view(x0, 13, x1 - x0, h); 
      mk = [c.x + c.w - 46, c.y - 35]; const m = cabs[0].x;
      if (m >= 25) { const k = Math.round((m - 25) / 2), b = cabs[0].y + cabs[0].h; put('gum', k, b - 56); put('plant', W - k - 26, b - 44); neon('bolt', m / 2, cabs[0].y + 26, '#ffd23f'); neon('heart', W - m / 2 + 1, cabs[0].y + 26, '#ff9db4') }
    } else {
      if (W - right > 34) view(right + 8, 13, W - right - 18, Math.max(16, cabs[0].y - 34));
      cabs.forEach((c, i) => { if (c.plateIn) return; const px = c.plate[0], pw = c.plate[2], b = c.y + c.h, room = b - c.plate[1] - c.plate[3], mid = px + pw / 2; if (i === 1) mk = [mid - 18, c.plate[1] - 35]; if (room > 66) { if (i === 0) { put('gum', px + 8, b - 56); put('stool', px + 50, b - 32) } else if (i === 1) { put('stool', px + 14, b - 32); put('plant', px + pw - 36, b - 44) } else { put('plant', px + 8, b - 44); put('gum', px + pw - 34, b - 56) } } if (i !== 1) neon(i ? 'pad' : 'star', mid, c.y + 11, i ? '#7fe3e0' : '#ff9db4', '#ff9db4') });
      if (cabs[0].plateIn) mk = [cabs[2].x + cabs[2].w - 44, cabs[2].y - 35];
    }
    cabs.forEach(c => { // a coloured glow from each screen on the carpet
      const b = c.y + c.h, col = { surge: '#3f6a78', nba: '#3c43a6', stock: '#6a4390' }[c.k]; for (let v = 0; v < 9; v++) for (let u = v * 2 + (v % 2); u < c.w - v * 2; u += v < 5 ? 1 : 2) if (b + 3 + v < HH) box(c.x + u, b + 3 + v, 1, 1, col); cabinet(c); marquee(B, c, 0) });
  };

  let beat = 0, wasUp = 0;
  const draw = () => {
    if (!W) return; g.clearRect(0, 0, W, HH); g.drawImage(back, 0, 0); if (reduced) { if (mk) g.drawImage(fan.idle, ...mk); return }
    const k = q >> 2; ring(F, R.sign, k); R.cabs.forEach((c, i) => marquee(F, c, k + i)); for (const [x, y, o] of stars) if ((q + o) % 40 > 5) F.box(x, y, 1, 1, '#fff3c4');
    if (mk) { const up = grid.cheer > 0; if (up) grid.cheer--; g.drawImage(up ? fan.cheer : q % 44 < 3 ? fan.blink : fan.idle, mk[0], mk[1] - (up ? [0, 2, 4, 5, 4, 2][q % 6] : 0)) }
  };
  const lay = () => { const p = grid.p, nw = Math.ceil(root.clientWidth / p), nh = Math.ceil(root.offsetHeight / p); const m = measure(), k = JSON.stringify([nw, nh, m]); if (k === key || !nw) return; key = k; R = m; W = nw; HH = nh; cv.width = back.width = W; cv.height = back.height = HH; cv.style.width = W * p + 'px'; cv.style.height = HH * p + 'px'; scene(); draw() };
  if (!reduced) clock.add(root, () => { q++; draw() }, { fps: 12 });
  return lay;
}

function screen(el, scenery, paint) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), back = document.createElement('canvas'), b = back.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
  const s = { el, g, W: 0, p: 1, q: 0, bits: [], labels: [] };
  const tools = g => ({ box: (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }, put: (id, x, y) => { const [u, v, w, h] = at[id]; g.drawImage(sheet, u + 2, v + 2, w, h, Math.round(x), Math.round(y), w, h) } });
  Object.assign(s, tools(g));
  s.toArt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / s.p, (e.clientY - r.top) / s.p] };
  s.burst = (x, y, colors, n, power = 1) => { if (!reduced) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (30 + Math.random() * 90) * power; s.bits.push({ x, y, u: Math.cos(a) * v, v: Math.sin(a) * v - 60 * power, c: colors[i % colors.length], k: 1 + (i % 3 > 1), t: 1.1 }) } };
  s.step = dt => { s.bits = s.bits.filter(b => (b.t -= dt) > 0); for (const b of s.bits) { b.v += 260 * dt; b.x += b.u * dt; b.y += b.v * dt } };
  s.label = (node, x, y, w) => { node.style.left = Math.round(x) * s.p + 'px'; node.style.top = Math.round(y) * s.p + 'px'; if (w) node.style.width = w * s.p + 'px' };
  s.draw = () => { if (!s.W) return; g.clearRect(0, 0, s.W, H); g.drawImage(back, 0, 0); paint(s); for (const b of s.bits) s.box(b.x, b.y, b.k, b.k, b.c) };
  s.fit = () => { const { p } = grid, W = grid.C - 10; if (W === s.W && p === s.p) return; s.p = p; s.W = W; cv.width = back.width = W; cv.height = back.height = H; el.style.cssText = `width:${W * p}px;height:${H * p}px;aspect-ratio:auto;--px:${p}px`; g.imageSmoothingEnabled = false; scenery({ ...tools(b), W }); s.fitted?.(); s.draw() };
  return s;
}
const run = (s, step) => { if (reduced) return; clock.add(s.el, () => s.q++, { fps: 12 }); clock.add(s.el, (t, dt) => { step(dt); s.step(dt); s.draw() }) };
async function surge(root) {
  const el = $(root, '.also-surge'), say = $(root, '[data-say-surge]'), btn = $(root, '[data-surge]'), tag = $(el, '.also-tag');
  const calls = [['red', '#e0433a', '#ffb3a8'], ['blue', '#4c62d6', '#b9c5ff'], ['yellow', '#f2a71b', '#fff0ad']].map(([id, c, light]) => ({ id, c, light, on: false, reach: 0, lift: spring(0, { k: 300, c: 15 }), talk: spring(0, { k: 340, c: 15 }) })), pin = spring(0, { k: 300, c: 13 }), tail = spring(1, { k: 60, c: 16 }), flag = spring(0, { k: 340, c: 16 });
  let T = [50, 43], foundIn = -1, touched = false, busy = false, shake = 0;
  const found = () => calls.every(c => c.on);
  const s = screen(el, ({ box, put, W }) => {
    const m = W / 2; box(0, 0, W, H, '#9ccb7c'); for (let i = 0; i < W * 1.1; i++) { const h = Math.imul(i + 7, 2654435761) >>> 0, x = (h >>> 8) % W, y = (h >>> 17) % H; box(x, y, i % 3 ? 1 : 2, 1, i % 4 ? '#8bbd6c' : '#b4dc92') }
    const road = (x, y, w, h) => { box(x, y, w, h, '#c9b27a'); box(x + 1, y + 1, w - 2, h - 2, '#efdcaa') };
    road(-2, 54, W + 4, 11); road(m + 13, -2, 10, 58); road(m - 24, 63, 10, 30); box(m + 14, 53, 8, 3, '#efdcaa'); box(m - 23, 62, 8, 3, '#efdcaa'); box(m - 1, 50, 4, 5, '#efdcaa'); for (let x = 3; x < W; x += 9) box(x, 59, 4, 1, '#d8c188');
    put('houseB', 3, 36); put('houseP', W - 20, 36); put('houseR', 5, 67); put('houseP', W - 20, 67);
    if (W > 118) { put('tree', 23, 68); put('tree', 22, 37); put('tree', W - 34, 37) } if (W > 130) put('tree', W - 34, 69);
  }, s => {
    const { W, q, box, put } = s, m = W / 2; T = [m, 43];
    calls[0].at = [3, 19]; calls[1].at = [W - 25, 19]; calls[2].at = [m - 11, 70];
    put('leak', m - 8 + (shake > 0 ? [0, 1, 0, -1][q % 4] : 0), 35);
    for (const c of calls) if (c.reach > 0) { const [x, y] = [c.at[0] + 11, c.at[1] + (c === calls[2] ? -2 : 5)], dx = T[0] - x, dy = T[1] - y, n = Math.max(Math.abs(dx), Math.abs(dy)), end = Math.round(n * (1 + 1.6 * clamp(tail.x)) * c.reach), dots = []; for (let i = 0; i < end; i++) dots.push([Math.round(x + dx * i / n), Math.round(y + dy * i / n)]); for (const [a, b] of dots) box(a - 1, b - 1, 4, 4, INK); for (const [a, b] of dots) box(a, b, 2, 2, c.c); dots.forEach(([a, b], i) => { if ((i - q * 2 + 9000) % 16 < 3) box(a, b, 2, 2, c.light) }) }
    if (pin.x > .05) for (let i = 0; i < 4; i++) { const k = ((q + i * 6) % 24) / 24; if (k < .85) put('puff', m - 5 + [-13, 8, -9, 12][i] + Math.sin(k * 6 + i) * 2, 42 - k * 20) }
    for (const [i, c] of calls.entries()) { const [x, y] = c.at, ring = !c.on && !reduced && (q + i * 9) % 30 < 12, j = ring ? q % 2 * 2 - 1 : 0, up = Math.round(clamp(c.lift.x, 0, 1.3) * (i > 1 ? 3 : 7)); put(c.id + 'Base', x + j, y); put(c.id + 'Top', x - 1 + j, y - 5 - up - (ring ? 1 : 0)); if (ring) for (const k of [-1, 1]) { const bx = x + 11 + k * 14; if (bx > 1 && bx < W - 2) { box(bx, y - 3, 1, 5, INK); box(bx + k * 2, y - 5, 1, 9, INK) } }
      const t = clamp(c.talk.x, 0, 1.15); if (t > .1) { const bx = [x + 23, x - 18, x + 24][i], by = [y - 15, y - 15, y - 6][i] + Math.round((1 - t) * 6); if (t > .5) { put('bubble', bx, by); for (let k = 0; k < 5; k++) { const h = found() || reduced ? [1, 3, 5, 3, 1][k] : 1 + (q * 3 + k * 5 + i * 2) % 6; box(bx + 3 + k * 2 + (k > 2 ? 1 : 0), by + 4 - (h >> 1), 1, h, c.c) } } } }
    if (pin.x > .03) { const [u, v, w, h] = at.pin, k = Math.max(.1, pin.x), bob = q % 12 < 6 ? 0 : 1, ph = Math.round(h * k), pw = Math.round(w * (2 - Math.min(k, 1.4)) * (k < .5 ? k * 1.4 : 1)); s.g.drawImage(sheet, u + 2, v + 2, w, h, Math.round(m + .5 - pw / 2), 35 - ph - bob, pw, ph) }
    tag.style.visibility = flag.x > .3 ? 'visible' : 'hidden'; s.label(tag, m - tag.offsetWidth / s.p / 2, 53 + (1 - flag.x) * 5);
  });
  const words = ['Three phones are ringing.', 'One caller only gives a direction.', 'Two callers. The lines cross.', 'All three point at one house. That is the gas leak nobody reported.'];
  const answer = c => { if (c.on) return; c.on = true; c.lift.to = c.talk.to = 1; if (reduced) c.reach = 1; say.textContent = words[calls.filter(c => c.on).length]; if (found()) { foundIn = .55; btn.textContent = 'Hang up and ring again' } if (reduced) settle() };
  const reset = () => { foundIn = -1; pin.to = flag.to = 0; tail.to = 1; calls.forEach(c => { c.on = false; c.lift.to = c.talk.to = 0 }); say.textContent = words[0]; btn.textContent = 'Answer the phones'; if (reduced) settle() };
  const settle = () => { if (found()) { pin.to = flag.to = 1; tail.to = 0 } for (const k of [pin, flag, tail]) k.x = k.to; calls.forEach(c => { c.lift.x = c.talk.x = c.lift.to; c.reach = +c.on }); s.draw() };
  let own = false, picked = false; // own: the scene is playing by itself, and a press on the button lets it finish. picked: the visitor took a phone
  const all = async auto => { if (busy) return; busy = true; own = !!auto; if (found()) { reset(); await wait(900) } for (const c of calls) { if (auto && picked) break; answer(c); await wait(560) } busy = own = false };
  btn.addEventListener('click', () => { touched = true; all() });
  el.addEventListener('click', e => { touched = picked = true; if (busy && !own) return; const [x, y] = s.toArt(e); if (found()) { if (Math.hypot(x - T[0], y - 34) < 20) { pin.kick(-9); s.burst(T[0], 32, ['#c7e36b', '#f1ffb8'], 8, .7) } else reset(); return } answer(calls.filter(c => !c.on).sort((a, b) => Math.hypot(a.at[0] + 11 - x, a.at[1] + 7 - y) - Math.hypot(b.at[0] + 11 - x, b.at[1] + 7 - y))[0]) });
  if (reduced) { calls.forEach(answer); return s }
  run(s, dt => { for (const c of calls) { c.lift.step(dt); c.talk.step(dt); c.reach = clamp(c.reach + (c.on ? dt * 3.2 : -dt * 5)) } pin.step(dt); flag.step(dt); tail.step(dt); shake -= dt; if (foundIn > 0 && (foundIn -= dt) <= 0) { tail.to = 0; pin.to = 1; shake = .5; grid.cheer = 24; s.burst(T[0], 34, ['#e0433a', '#ffd23f', CREAM], 14); setTimeout(() => { if (pin.to) flag.to = 1 }, 240) } });
  onArrive(el, async () => { await wait(1300); if (!touched) all(true) }, .7); return s;
}
export function winChance(h, a) { const z = .32 + .11 * (h.net - a.net) + 1.25 * (h.recent - a.recent) + .10 * (h.rest - a.rest) + .009 * (h.pace - a.pace) + .035 * ((h.off - a.def) - (a.off - h.def)) + .34 * (a.missing - h.missing) - .06; return clamp(1 / (1 + Math.exp(-z)), .04, .96) }
async function nba(root) {
  const el = $(root, '.also-nba'), say = $(root, '[data-say-nba]'), btn = $(root, '[data-nba]'), card = $(el, '.also-score'), { teams: T } = await json('teams.json');
  const games = [['NYK', 'CLE'], ['BOS', 'OKC'], ['ORL', 'MIA'], ['DEN', 'OKC'], ['PHI', 'NYK'], ['MIA', 'BOS'], ['CLE', 'IND'], ['MIL', 'PHI']]; let gi = 0, pct = 0, roll = 0, cheer = 0, net = 0, flash = 0;
  const write = () => { const [h, a] = games[gi % games.length].map(k => T[k]); pct = Math.round(winChance(h, a) * 100); card.children[0].textContent = `${h.name} win`; card.children[1].textContent = `at home to the ${a.name}`; return `${h.name} at home to the ${a.name}: ${pct}% to win.` };
  const HOME = [20, 72], RIM = 42, G = 325; let phase = 'rest', b = [...HOME], v = [0, 0], turn = 0, spin = 0, grab = null, touched = false; const jig = spring(0, { k: 420, c: 9 }), sq = spring(0, { k: 300, c: 12 });
  const top = Object.assign(document.createElement('canvas'), { className: 'also-ball' }), tg = top.getContext('2d'); el.append(top); // the ball in flight passes in front of the scoreboard text
  const goal = () => [s.W - 24, RIM + 1];
  const s = screen(el, ({ box, W }) => { box(0, 0, W, H, '#3a3f9e'); for (let x = 0; x < W; x += 12) box(x, 0, 6, 40, '#363b94'); box(0, 40, W, 26, '#23265f'); box(0, 64, W, H, INK); box(0, 65, W, H, '#e0a262'); box(0, 65, W, 1, '#f6c78d'); for (let y = 69, i = 0; y < H; y += 4, i++) { box(0, y, W, 1, '#c98845'); for (let x = (i * 17) % 26; x < W; x += 26) box(x, y - 3, 1, 3, '#c98845') } box(0, 78, W, 2, CREAM); box(W - 46, 66, 2, 12, CREAM) }, s => {
    const { W, q, box, put } = s, X = W - 35, j = Math.round(jig.x);
    for (let r = 0; r < 2; r++) for (let i = -1; i * 13 < W; i++) { const fx = i * 13 + r * 7; if (fx > X - 9 && fx < X + 24) continue; const k = ((i + 5) * 7 + r * 3) % 5, up = cheer > 0; put(`fan${k}${+up}`, i * 13 + r * 7, 39 + r * 9 - (up && (q + i + r) % 4 < 2 ? 2 : 0) + (!up && (q >> 3) % 7 === (i + 9 + r * 3) % 7 ? -1 : 0)) }
    box(0, 60, W, 4, '#2d3288'); box(0, 60, W, 1, '#6d78d8');
    const w = W - 44; box(12, 0, 1, 4, INK); box(w - 6, 0, 1, 4, INK); box(3, 3, w + 2, 36, INK); box(4, 4, w, 34, flash > 0 && q % 2 ? '#ffd23f' : '#6d78d8'); box(5, 5, w - 2, 32, '#171a45'); const n = String(roll > 0 ? 10 + (q * 37) % 89 : pct); [...n].forEach((c, i) => put('n' + c, 8 + i * 11, 8)); put('pct', 8 + n.length * 11 + 1, 8);
    box(W - 9, 24, 5, 48, INK); box(W - 8, 24, 3, 47, '#6d78d8'); box(W - 6, 24, 1, 47, '#4a52b0'); box(W - 13, 70, 13, 4, INK); box(W - 12, 71, 12, 2, '#6d78d8'); put('glass', X - 3, 20 + (j > 0 ? 1 : 0));
    const ball = () => { box(b[0] - 5, 80, 11, 1, '#b3743a'); put('ball' + ((Math.round(turn / 45) % 4 + 4) % 4), b[0] - 8, b[1] - 8 + Math.round(clamp(sq.x * 8, -2, 2))) }; if (phase === 'drop') ball();
    const nh = net > 4 ? 17 : net > 2 ? 9 : 13; for (let y = 0; y < nh; y++) { const inset = Math.round(y * (net > 4 ? .2 : .32)); for (let x = inset; x < 20 - inset; x++) if ((x + y) % 5 === 0 || (x - y + 40) % 5 === 0 || x === inset || x === 19 - inset) box(X + 1 + x, RIM + 3 + j + y, 1, 1, CREAM) }
    put('rim', X, RIM + j); if (top.width !== W) { top.width = W; top.height = H } tg.clearRect(0, 0, W, H); if (phase !== 'drop') { const [u, k, w, h] = at['ball' + ((Math.round(turn / 45) % 4 + 4) % 4)]; box(b[0] - 5, 80, 11, 1, '#b3743a'); tg.drawImage(sheet, u + 2, k + 2, w, h, Math.round(b[0]) - 8, Math.round(b[1]) - 8 + Math.round(clamp(sq.x * 8, -2, 2)), w, h) } s.label(card, 7, 22, w - 4);
  });
  const next = () => { gi++; say.textContent = write() };
  const shoot = (power = 1) => { if (phase === 'air' || phase === 'drop') return; if (reduced) { next(); s.draw(); return } phase = 'air'; const O = goal(), top = Math.min(b[1], O[1]) - 24 * power, vy = -Math.sqrt(2 * G * (b[1] - top)), t = (-vy + Math.sqrt(2 * G * (O[1] - top))) / G; v = [(O[0] - b[0]) / t, vy]; spin = -540; sq.kick(-8) };
  el.addEventListener('pointerdown', e => { if (e.button || e.pointerType !== 'mouse') return; touched = true; const [x, y] = s.toArt(e); if (!reduced && phase !== 'air' && phase !== 'drop' && Math.hypot(x - b[0], y - b[1]) < 14) { phase = 'rest'; grab = [x - b[0], y - b[1]]; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing' } else shoot() });
  el.addEventListener('click', e => { if (e.pointerType !== 'mouse') { touched = true; shoot() } });
  el.addEventListener('pointermove', e => { if (!grab) return; const [x, y] = s.toArt(e); b = [clamp(x - grab[0], 9, s.W - 50), clamp(y - grab[1], 34, 74)] });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { if (!grab) return; grab = null; el.style.cursor = ''; shoot(.8 + Math.random() * .3) });
  btn.addEventListener('click', () => { touched = true; shoot() });
  write(); s.draw(); if (reduced) { btn.textContent = 'Next game'; say.textContent = 'The scoreboard shows a new game each time.'; return s }
  let tick = 0; run(s, dt => {
    jig.step(dt); sq.step(dt); if (s.q !== tick) { tick = s.q; if (net) net--; if (cheer) cheer--; if (flash) flash--; if (roll) roll-- }
    if (phase !== 'rest') { v[1] += G * dt; b[0] += v[0] * dt; b[1] += v[1] * dt; turn += spin * dt; const O = goal();
      if (phase === 'air' && v[1] > 0 && b[1] >= O[1] - 3) { phase = 'drop'; b[0] = O[0]; v = [0, 62]; net = 7; roll = 8; flash = 14; cheer = 26; grid.cheer = 24; jig.kick(45); s.burst(O[0], O[1] + 14, ['#ffd23f', CREAM, '#ef7a2d'], 14); next() }
      if (b[1] > HOME[1]) { b[1] = HOME[1]; sq.kick(5); if (phase === 'drop') { phase = 'bounce'; v = [(HOME[0] - b[0]) / 1.15, -118]; spin = -260 } else v[1] *= -.6; if (Math.abs(v[1]) < 30) v[1] = 0; if (Math.abs(b[0] - HOME[0]) < 1.5) { phase = 'rest'; spin = 0 } }
      if (phase === 'bounce' && b[0] < HOME[0]) { b[0] = HOME[0]; v[0] = 0; spin = 0 } }
    else if (!grab) { b[0] = lerp(b[0], HOME[0], 1 - Math.exp(-dt * 6)); b[1] = lerp(b[1], HOME[1], 1 - Math.exp(-dt * 14)) }
  });
  onArrive(el, async () => { await wait(grid.cols > 1 ? 3600 : 1300); if (!touched) shoot() }, .7); return s;
}
async function stock(root) {
  const el = $(root, '.also-stock'), say = $(root, '[data-say-stock]'), btn = $(root, '[data-stock]'), key = $(el, 'input'), tags = [...$(el, '.also-key').children];
  const WEEKS = [{ seen: [12, 17, 15, 21, 19, 25, 29], real: [31, 34, 26, 35, 52, 50, 45], slope: 2.2 }, { seen: [16, 14, 20, 24, 23, 29, 33], real: [35, 33, 25, 17, 20, 13, 10], slope: 2 }, { seen: [21, 26, 23, 19, 22, 18, 21], real: [23, 21, 26, 24, 37, 45, 49], slope: .4 }];
  const N = 14, SEEN = 7, FLOOR = 72, half = i => 3.5 + i * 1.5; let wk = 0, W0 = WEEKS[0], n = 0, playing = false, touched = false, shake = 0, wave = 0, run0 = 0;
  const fan = spring(0, { k: 46, c: 11 }), drop = W0.real.map(() => spring(0, { k: 260, c: 14 })), pips = W0.real.map(() => spring(0, { k: 340, c: 13 }));
  const geo = () => { const w = Math.floor((s.W - 2) / N); return { w, x: Math.floor((s.W - w * N) / 2) } }, Y = v => FLOOR - 5 - Math.round(v), base = () => W0.seen.at(-1), mid = i => base() + W0.slope * (i + 1), inside = i => Math.abs(W0.real[i] - mid(i)) <= half(i + 1), hits = m => W0.real.slice(0, m).filter((_, i) => inside(i)).length;
  const wick = (i, k) => 2 + Math.floor(Math.abs(Math.sin(i * 12.9 + k * 7.7 + wk * 3)) * 3);
  const s = screen(el, ({ box, W }) => { box(0, 0, W, H, '#f7b9c5'); for (let y = 6; y < FLOOR; y += 11) for (let x = 1; x < W; x += 4) box(x, y, 2, 1, '#e996a8'); box(0, FLOOR, W, H - FLOOR, '#5b2440'); box(0, FLOOR, W, 1, INK); box(0, FLOOR + 1, W, 1, '#8a4163') }, s => {
    const { q, box } = s, { w, x } = geo(), x1 = x + SEEN * w, reach = clamp(fan.x) * SEEN * w, open = clamp(fan.x, 0, 1.12);
    for (let o = 0; o < reach; o++) { const i = o / w, h = Math.round(half(i) * open), y = Y(base() + W0.slope * i); for (let a = -h; a <= h; a++) { if (y + a >= FLOOR) continue; const rim = a === -h || a === h; box(x1 + o, y + a, 1, 1, rim ? '#b26a0c' : (x1 + o + y + a) % 2 ? '#ffd23f' : '#ffe27a') } if (o % 4 < 2) box(x1 + o, y, 1, 1, '#7a4526') }
    if (reach > 2 && reach < SEEN * w - 1) { const i = reach / w, h = Math.round(half(i) * open), y = Y(base() + W0.slope * i); box(x1 + reach - 1, y - h - 1, 2, h * 2 + 3, '#fff6c9') }
    for (let y = 1; y < FLOOR; y += 4) box(x1 - 1, y, 1, 2, INK);
    const candle = (i, o, c, dy, col, late) => { const X = x + i * w, bw = w - 1, a = Y(Math.max(o, c)) + dy, b = Y(Math.min(o, c)) + dy, m = X + (bw >> 1) - (bw % 2 ? 0 : 1), mw = bw % 2 ? 1 : 2; box(m, a - wick(i, 1), mw, b - a + wick(i, 1) + wick(i, 2), INK); box(X, a - 1, bw, b - a + 3, INK); box(X + 1, a, bw - 2, b - a + 1, col[0]); box(X + 1, a, 1, b - a + 1, col[1]); if (bw > 4) box(X + bw - 2, a, 1, b - a + 1, col[2]) };
    const UP = ['#1f8a5a', '#6fd6a0', '#12573a'], DOWN = ['#e0433a', '#ff8d7c', '#9c2422'], hop = i => wave > 0 && Math.abs((26 - wave) * .8 - i) < 1.2 ? -2 : 0;
    W0.seen.forEach((c, i) => { const o = i ? W0.seen[i - 1] : c - 3; candle(i, o, c, hop(i), c >= o ? UP : DOWN) });
    W0.real.forEach((c, i) => { const k = drop[i].x; if (k < .03) return; const o = i ? W0.real[i - 1] : base(), miss = !inside(i), j = miss && i === n - 1 && shake > 0 ? (q % 2 ? 1 : -1) : 0; candle(i + SEEN, o, c, Math.round((k - 1) * 46) + hop(i + SEEN), c >= o ? UP : DOWN); if (miss && k > .9) { const X = x + (i + SEEN) * w + j, y = c > mid(i) ? Y(Math.max(o, c)) - wick(i + SEEN, 1) - 8 : Y(Math.min(o, c)) + wick(i + SEEN, 2) + 3, z = Math.min(y, FLOOR - 8); box(X + 1, z, 3, 4, '#e0433a'); box(X + 1, z + 5, 3, 2, '#e0433a') } });
    for (let i = 0; i < SEEN; i++) { const X = x1 + i * w, k = pips[i].x, up = Math.round(Math.max(0, k - 1) * 8) + (wave > 0 && (q + i) % 6 < 2 ? 1 : 0), y = 76 - up; box(X, y, w - 1, 7, INK); box(X + 1, y + 1, w - 3, 5, k > .4 ? inside(i) ? '#6fd6a0' : '#ff8d7c' : '#7a3a58'); if (k > .4) { const c = X + (w - 1 >> 1); for (const [u, v] of inside(i) ? [[-2, 3], [-1, 4], [0, 3], [1, 2]] : [[-1, 2], [1, 2], [0, 3], [-1, 4], [1, 4]]) box(c + u + (inside(i) && w % 2 ? 1 : 0), y + v, 1, 1, INK) } }
    tags[0].style.visibility = fan.x > .15 ? 'visible' : 'hidden'; tags[1].style.visibility = n ? 'visible' : 'hidden'; s.label(tags[0].parentElement, 4, 4);
  });
  const words = m => m ? `Day ${m}: ${inside(m - 1) ? 'inside the guess' : 'outside the guess'}.` : 'The guess is drawn first. Then the real days arrive.';
  const end = () => { const h = hits(SEEN); say.textContent = `${h} of ${SEEN} days landed inside the guess.`; btn.textContent = 'Try another week' };
  const set = m => { m = clamp(Math.round(m), 0, SEEN); if (m === n) return; const up = m > n; n = m; fan.to = 1; drop.forEach((d, i) => { d.to = +(i < n); if (i >= n) d.x = 0; pips[i].to = d.to }); key.value = n; key.setAttribute('aria-valuetext', words(n));
    if (reduced) { drop.forEach((d, i) => d.x = pips[i].x = d.to); s.draw() } else if (up) { const { w, x } = geo(), i = n - 1, ok = inside(i); shake = ok ? 0 : .5; setTimeout(() => { if (n > i) s.burst(x + (i + SEEN + .5) * w, Y(W0.real[i]), ok ? ['#6fd6a0', '#ffd23f', CREAM] : ['#e0433a', '#ff8d7c', INK], ok ? 5 : 12, ok ? .5 : .9) }, 150) }
    if (n === SEEN) { end(); if (!reduced) { wave = 26; grid.cheer = 24 } } else { say.textContent = words(n); btn.textContent = 'Show what happened' } };
  const fresh = () => { wk = (wk + 1) % WEEKS.length; W0 = WEEKS[wk]; n = 0; wave = 0; [...drop, ...pips].forEach(d => { d.x = d.to = d.v = 0 }); fan.x = reduced ? 1 : 0; fan.v = 0; fan.to = 1; key.value = 0; key.setAttribute('aria-valuetext', words(0)); say.textContent = 'A new week. The guess goes first.'; s.draw() };
  const play = async () => { const me = ++run0; playing = true; if (n >= SEEN) { fresh(); await wait(1500) } else if (fan.x < .5) { fan.to = 1; await wait(1300) } while (me === run0 && n < SEEN) { set(n + 1); await wait(n === SEEN ? 0 : 470) } if (me === run0) playing = false };
  const hand = () => { touched = true; playing = false; run0++ };
  btn.addEventListener('click', () => { touched = true; if (playing) return; play() }); key.addEventListener('input', () => { hand(); set(+key.value) }); key.setAttribute('aria-valuetext', words(0));
  const go = p => { const { w, x } = geo(), a = s.toArt(p.e)[0]; set(Math.ceil((a - x) / w) - SEEN) };
  drag(el, { move: p => { if (Math.abs(p.dx) > 3) { hand(); go(p) } }, end: p => { if (p.e.type === 'pointercancel' || Math.abs(p.dx) > 3) return; touched = true; if (!playing) play() } });
  if (reduced) { fan.x = fan.to = 1; set(SEEN); return s }
  run(s, dt => { fan.step(dt); for (const d of drop) d.step(dt); for (const d of pips) d.step(dt); shake -= dt; if (wave > 0) wave -= dt * 12 });
  onArrive(el, async () => { fan.to = 1; await wait(grid.cols > 1 ? 5600 : 1900); if (!touched) play() }, .6); return s;
}
