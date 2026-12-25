import { sprite } from './sprites.js';
import { reduced } from './paper.js';
const INK = '#1f130c', DARK = [20, 26, 68], RAIL = [34, 52, 106], DIM = .3;
const THINGS = ['cabinet', 'reels', 'carton', 'pliers', 'driver1', 'driver2', 'lead', 'iron', 'solder', 'tray', 'clock'];
const FLOOR = 72, FRONT = 222; // stage rows where the bench top starts and where its front edge is
export const railColor = dim => `rgb(${RAIL.map((v, i) => Math.round(v + (DARK[i] - v) * dim))})`;
export const dimOf = lvl => lvl ? .24 * (1 - lvl / 12) : DIM;

export function room(at) {
  const art = Object.fromEntries(THINGS.map(id => [id, sprite('buck', id)])), ready = Promise.all(Object.values(art).map(c => c.decode()));
  let marks, things, hung = [], spots = {}, size = '', amp = 0;
  const layer = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.box = box(g); return g };
  const box = g => (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), w, h) };
  function build({ W, H, ox, oy, boxR = 0, boxL = 0 }) {
    const wide = boxR > 0, m = marks = layer(W, H), t = things = layer(W, H), top = oy + FLOOR, front = oy + FRONT; hung = []; spots = {};
    for (let y = (oy + 5) % 9 + (wide ? 9 : 0); y < top - 3; y += 9) for (let x = (ox + 5) % 9; x < W; x += 9) { m.box(x, y, 2, 2, '#141d4a99'); m.box(x + 1, y + 2, 1, 1, '#ffffff1c'); m.box(x + 2, y + 1, 1, 1, '#ffffff1c') }
    m.box(0, top - 2, W, 2, '#1d2c5a'); m.box(0, top, W, 1, INK); m.box(0, top + 1, W, 2, '#ffc2a3'); m.box(0, top + 3, W, 1, '#f7a383');
    const end = Math.min(H, wide ? front : H); for (const y of [30, 72, 118]) { m.box(0, top + y, W, 1, '#c9623fbb'); m.box(0, top + y + 1, W, 1, '#ffb898aa') }
    const grain = [[4, 40, 14], [10, 44, 8], [232, 56, 12], [6, 84, 16], [236, 112, 9], [12, 118, 10], [228, 20, 14]].map(([x, y, n]) => [x + ox, y + top, n]); if (wide) { let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < W / 9; i++) { const x = Math.round(r() * W), y = top + 8 + Math.round(r() * 138); if (x < ox - 6 || x > ox + 250) grain.push([x, y, 7 + Math.round(r() * 12)]) } } for (const [x, y, n] of grain) if (y < end) m.box(x, y, n, 1, '#c9623f99');
    if (!wide) return;
    for (let x = ox - 4 - 126 * 4; x < W; x += 126) if (x > 0) { m.box(x, 0, 1, top - 2, '#141d4a88'); m.box(x + 1, 0, 1, top - 2, '#ffffff14') }
    m.box(0, 0, W, 10, `rgb(${RAIL})`); m.box(0, 8, W, 1, '#3a5296'); m.box(0, 9, W, 1, INK); m.box(0, 10, W, 2, '#141d4a66');
    m.box(0, front, W, 1, INK); m.box(0, front - 1, W, 1, '#ffc2a3'); m.box(0, front + 1, W, 5, '#c9603f'); m.box(0, front + 1, W, 1, '#e88a68'); m.box(0, front + 6, W, 1, INK); m.box(0, front + 7, W, H, '#7c3426'); m.box(0, front + 7, W, 2, '#5a2219');
    for (let y = front + 11; y < H; y += 32) for (let x = ox - 100 * Math.ceil(ox / 100) + 34 - 100; x < W; x += 100) { m.box(x, y, 94, 28, INK); m.box(x + 1, y + 1, 92, 26, '#a34a34'); m.box(x + 1, y + 1, 92, 1, '#c9694c'); m.box(x + 1, y + 1, 1, 26, '#c9694c'); m.box(x + 1, y + 25, 92, 2, '#7c3426'); m.box(x + 34, y + 8, 26, 6, INK); m.box(x + 35, y + 9, 24, 3, '#c9ced6'); m.box(x + 35, y + 9, 24, 1, '#f1f3f6'); m.box(x + 35, y + 14, 24, 2, '#7c3426') }
    const put = (id, x, y) => { const c = art[id]; if (!c.naturalWidth) return; t.drawImage(c, Math.round(x), Math.round(y - c.naturalHeight + 3)); return [x, y] };
    const high = oy - 10; if (high >= 30) { const y = oy - 3, x1 = ox + 184; for (const x of [ox + 172, ox + 62, ox - 40, ox - 150, ox - 260]) if (x > 4) { t.box(x, y + 4, 4, 7, INK); t.box(x + 1, y + 4, 2, 6, '#8b92a0') } t.box(0, y, x1, 5, INK); t.box(0, y + 1, x1 - 1, 1, '#f7bd84'); t.box(0, y + 2, x1 - 1, 2, '#b8683a'); t.box(0, y + 5, x1 - 2, 2, '#141d4a66');
      const row = [['cabinet', 62], ['reels', 50], ['carton', 38]]; let x = x1 - 8, i = 0; for (; x > 20; i++) { const [id, w] = row[i % 3]; x -= w + (i % 3 === 2 ? 26 : 5); if (x > 0) put(id, x, y) } }
    const tool = (id, x, y) => hung.push({ id, x: Math.round(x), y, at: hung.length * 1.7 }), ty = high >= 30 ? oy + 12 : Math.max(16, oy + 1), gap = ox - boxR;
    if (gap >= 40) { tool('pliers', ox - 35, ty); tool('driver1', ox - 15, ty + 1) } else if (gap >= 24) tool('pliers', ox - 21, ty); else if (gap >= 13) tool('driver1', ox - 11, ty);
    for (let x = boxL - 24, i = 0; x > -6; x -= 24, i++) i % 2 ? tool('driver2', x + 6, ty) : boxL > 34 ? tool('lead', x - 6, ty) : tool('driver2', Math.round((boxL - 11) / 2), ty);
    const right = W - ox - 246; if (gap >= 26) put('solder', ox - 26, oy + 206); if (right >= 26) { const x = ox + 246 + Math.max(2, (right - 32) / 2); put('iron', x, oy + 204); spots.iron = [x + 27, oy + 188] } if (right >= 30) spots.clock = [Math.round(ox + 246 + (right - 28) / 2), oy + (right > 40 ? 4 : 0)];
    if (boxL) put('tray', Math.max(boxL + 14, 6), front - 3);
  }
  function light(g, { W, ox, oy }, lvl, wob, y0) {
    if (!lvl) return; const bx = ox + at.bulb[0], by = oy + at.bulb[1], k = lvl / 12, top = oy + FLOOR, b = box(g);
    const disc = (r, c, sy, cy, a, z) => { for (let y = Math.max(a, Math.floor(cy - r * sy)); y < Math.min(z, cy + r * sy); y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - ((y + .5 - cy) / sy) ** 2)) / 2) * 2; if (w) b(bx - w, y, w * 2, 1, c) } };
    disc(190 * k + wob, '#384f92', 1, by, y0, top); disc(118 * k + wob, '#46528f', 1, by, y0, top); disc(74 * k + wob, '#8d6f86', 1, by, y0, top); disc(46 * k + wob, '#e8a354', 1, by, y0, top); disc(31 * k + wob, '#ffd97a', 1, by, y0, top);
    const fl = oy + 86, z = oy + 160; disc(176 * k, '#f2937a', .34, fl, top + 4, z); disc(120 * k, '#f79c7c', .34, fl, top + 4, z); disc(72 * k, '#ffb893', .34, fl, top + 4, z); disc(44 * k, '#ffd6ac', .34, fl, top + 4, z);
  }
  function draw(g, v, { lvl = 0, wob = 0, beat = 0 } = {}) {
    const k = [v.W, v.H, v.ox, v.oy, v.boxL, v.boxR, art.clock.naturalWidth] + ''; if (k !== size) { size = k; build(v) }
    const b = box(g), top = v.oy + FLOOR, wide = v.boxR > 0; b(0, 0, v.W, top, '#2f4584'); b(0, top, v.W, v.H - top, '#ee8a6b'); light(g, v, lvl, wob, 0); g.drawImage(marks.canvas, 0, 0); if (!wide) return; g.drawImage(things.canvas, 0, 0);
    amp *= .9; if (amp < .4) amp = 0; for (const h of hung) { const c = art[h.id], n = c.naturalHeight; if (!n) continue; const a = amp * Math.sin(beat * .75 + h.at); b(h.x + (c.naturalWidth >> 1) - 2, h.y - 2, 3, 5, INK); b(h.x + (c.naturalWidth >> 1) - 1, h.y - 1, 1, 3, '#c9ced6'); if (!a) g.drawImage(c, h.x, h.y); else for (let y = 0; y < n; y++) g.drawImage(c, 0, y, c.width, 1, h.x + Math.round(a * y / n), h.y + y, c.width, 1) }
    if (spots.clock && art.clock.naturalWidth) { const [x, y] = spots.clock, d = new Date(), cx = x + 14, cy = y + 14, hand = (t, r, c) => { for (let i = 0; i <= r; i++) b(cx + Math.round(Math.sin(t) * i), cy - Math.round(Math.cos(t) * i), 1, 1, c) }, M = d.getMinutes() / 60; g.drawImage(art.clock, x, y); hand((d.getHours() % 12 + M) / 12 * 6.283, 4, INK); hand(M * 6.283, 7, INK); if (!reduced) hand(d.getSeconds() / 60 * 6.283, 7, '#e2432f'); b(cx, cy, 1, 1, INK) }
    if (spots.iron && !reduced) { const [x, y] = [spots.iron[0] - 1, spots.iron[1] - 14]; for (let i = 0; i < 4; i++) { const q = ((beat >> 1) + i * 7) % 28, s = q < 9 ? 1 : q < 20 ? 2 : 1; b(x + [0, 1, 2, 1, 0, -1, -2, -1][(q + i * 3 >> 1) % 8], y - q * 1.6, s, s, q < 20 ? '#fff3dcaa' : '#fff3dc55') } }
    if (lvl > 4 && !reduced) for (let i = 0; i < 9; i++) { const q = (beat * (.18 + i % 3 * .07) + i * 37) % 96, x = v.ox + 176 + (i * 29 % 88) + Math.round(Math.sin(beat / 14 + i) * 3), y = v.oy + 66 - q; if (y > 13 && Math.hypot(x - v.ox - at.bulb[0], y - v.oy - at.bulb[1]) < 74) b(x, y, 1, 1, '#ffe9b0') }
  }
  return { draw, ready, swing: n => { if (!reduced) amp = Math.max(amp, n) } };
}
