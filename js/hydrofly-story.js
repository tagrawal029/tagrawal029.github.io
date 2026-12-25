import { sprite } from './sprites.js';
import { clock, onArrive, reduced } from './paper.js';
const sec = document.querySelector('.hydrofly-count'), cv = sec.querySelector('canvas'), g = cv.getContext('2d'), btn = sec.querySelector('button');
const art = {}, R = Math.round, OTHER = ['tree3', 'fox', 'bush', 'tree3', 'doe', 'stag', 'tree3'], INK = '#1f130c', CREAM = '#fffaf0';
await Promise.all(['far', 't1', 'tree0', 'tree1', 'tree2', 'tree3', 'fox', 'bush', 'doe', 'stag', 'fire0', 'fire1', 'fire2'].map(id => (art[id] = sprite('hydrofly', id)).decode()));
let W = 0, H = 0, hz = 52, ground, items = [], trees = [], seed = 4, shown = reduced ? 99 : 0, going = reduced, q = 0;
const rng = s => () => ((s = (s * 9301 + 49297) % 233280) / 233280);
function plant() {
  const r = rng(seed * 7919), small = W < 300, cols = small ? 5 : 9, rows = small ? 6 : 3, cw = (W - 12) / cols, rh = small ? 33 : 41, spots = []; hz = small ? 54 : 70;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) spots.push([6 + cw * (i + .5), hz + 32 + rh * j + (i % 2) * (small ? 5 : 12), r()]); H = hz + 32 + rh * (rows - 1) + (small ? 18 : 28);
  const mix = [...spots].sort((a, b) => a[2] - b[2]).slice(0, 27); // 20 fires (the first 11 are found), then 7 other things
  items = mix.map(([x, y], n) => ({ id: n < 20 ? 'fire' : OTHER[n - 20], x: R(x - (small ? 6 : 8) + r() * 3), y: R(y), box: n < 11 || n >= 20, ok: n < 11 }));
  items.filter(i => i.box).sort((a, b) => a.x + a.y * .2 - b.x - b.y * .2).forEach((i, n) => i.at = n);
  trees = spots.flatMap(([x, y]) => small ? [[R(x + cw * .32), R(y - 4 + r() * 4), 'tree0']] : [[R(x + cw * .32 + r() * 3), R(y - 6 + r() * 8), r() < .5 ? 'tree1' : 'tree2'], [R(x + cw * .5 + r() * 3), R(y - 14 + r() * 5), 'tree0']]);
  cv.width = W; cv.height = H; ground = Object.assign(document.createElement('canvas'), { width: W, height: H }); const c = ground.getContext('2d');
  for (const [y, h, f] of [[0, hz - 38, '#6ba3bb'], [hz - 38, 16, '#f0b98d'], [hz - 22, 30, '#fbdc9a'], [hz, H, '#5aa066']]) { c.fillStyle = f; c.fillRect(0, y, W, h) }
  c.drawImage(art.far, -2, hz - 68); c.fillStyle = '#5aa066'; c.fillRect(0, hz + 6, W, H); c.drawImage(art.t1, -2, hz - 2);
  for (let i = 0; i < W * H / 420; i++) { const x = R(r() * W), y = R(hz + 26 + r() * (H - hz - 28)); c.fillStyle = r() < .8 ? '#3d7a58' : '#c3d67a'; c.fillRect(x, y, 1, 1); c.fillRect(x + 1, y - 1, 1, 1); c.fillRect(x + 2, y, 1, 1) }
}
function draw() {
  if (!W) return; g.imageSmoothingEnabled = false; g.drawImage(ground, 0, 0);
  const all = [...trees.map(([x, y, id]) => ({ x, y, id })), ...items].sort((a, b) => a.y - b.y);
  for (const o of all) { const id = o.id === 'fire' ? 'fire' + (reduced ? 0 : (q + o.x) % 3) : o.id, im = art[id]; g.drawImage(im, R(o.x - im.naturalWidth / 2), o.y - im.naturalHeight + 3);
    if (o.id === 'fire') for (let k = 0; k < 4; k++) { const a = ((reduced ? 0 : q >> 1) + k * 3 + o.x) % 12, s = a > 7 ? 1 : 2; g.fillStyle = a > 7 ? '#d8cfd0' : '#fff6e4'; g.fillRect(o.x + R(Math.sin(a * .7 + o.x) * 2), o.y - 14 - a, s, s) } }
  for (const o of items) { if (!o.box || o.at >= shown) continue; const im = art[o.id === 'fire' ? 'fire0' : o.id], grow = Math.max(0, 3 - (shown - o.at)) * 2 * !reduced, w = Math.max(10, im.naturalWidth / 2 + 1) + grow, x0 = R(o.x - w), y1 = o.y + 3 + grow, y0 = o.y - im.naturalHeight + 1 - grow, x1 = R(o.x + w); frame(x0, y0, x1 - x0, y1 - y0, !o.ok) }
}
function frame(x, y, w, h, dash) { for (const [c, o] of [[INK, 1], [CREAM, 0]]) { g.fillStyle = c; const run = (len, put) => { if (!dash) return put(0, len); const n = Math.max(1, R((len - 5) / 8)), s = (len - 5) / n; for (let i = 0; i <= n; i++) put(R(i * s), 5) }; run(w, (a, l) => { g.fillRect(x + a - o, y - o, l + 2 * o, 2 + 2 * o); g.fillRect(x + a - o, y + h - 2 - o, l + 2 * o, 2 + 2 * o) }); run(h, (a, l) => { g.fillRect(x - o, y + a - o, 2 + 2 * o, l + 2 * o); g.fillRect(x + w - 2 - o, y + a - o, 2 + 2 * o, l + 2 * o) }) } }
function fit() { // edge to edge, in whole screen pixels
  const w = document.documentElement.clientWidth, d = devicePixelRatio || 1, p = Math.max(1, Math.ceil(w * d / (w < 600 ? 215 : 480))) / d, n = Math.ceil(w / p); cv.style.width = w + 'px'; cv.style.left = -sec.getBoundingClientRect().left + 'px'; if (n !== W) { W = n; plant() } cv.style.height = H * p + 'px'; draw();
}
new ResizeObserver(fit).observe(document.documentElement); fit();
clock.add(cv, () => { q++; if (going && shown < 40 && q % 2) shown++; draw() }, { fps: reduced ? 1 : 12 });
if (!reduced) onArrive(cv, () => going = true, .5);
btn.addEventListener('click', () => { seed++; plant(); if (!reduced) shown = 0; going = true; draw() });
