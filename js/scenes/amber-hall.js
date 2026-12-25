const INK = '#1f130c', ROOF = '#f2a71b', NIGHT = [43, 32, 88], AMBER = [255, 176, 52];
const mod = (a, n) => ((a % n) + n) % n;
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - .5) * 7);
export const ROAD = 117, KERB = 177; // art pixels below the top of the stage
export function paintHall(g, { W, H, ox, oy }, pic, { scroll = 0, lit = true, tick = 0, cones = [], cams = true } = {}) {
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) };
  const back = Math.round(scroll * .125), near = Math.round(scroll / 4), railY = oy - 3, S = Math.max(0, railY);
  const tile = (id, sy, h, y, off) => { const im = pic(id); if (!im.naturalWidth) return; for (let x = -mod(off, 60); x < W; x += 60) g.drawImage(im, 62, 2 + sy, 60, h, x, y, 60, h) };
  const each = (step, off, fn) => { for (let x = -mod(off, step) - step; x < W + step; x += step) fn(x) };
  const o = ox - 60 * Math.ceil(ox / 60), at = back - o; // tiles line up with the ones the stage draws on small screens
  R('#7cbfb2', 0, 0, W, Math.max(0, oy)); each(60, at, x => { R('#5fa89c', x + 4, 0, 8, S); R('#7fc3b6', x + 4, 0, 2, S) });
  const girder = S > 44, roof = girder ? Math.min(26, Math.round(S * .26)) : S;
  if (girder) {
    const top = roof, bot = roof + 19;
    if (railY - bot > 16) each(60, at, x => { const y = bot + 5, h = railY - bot - 9; R(INK, x + 18, y, 36, h); R('#d9f0ea', x + 19, y + 1, 34, h - 2); R('#f4fffb', x + 19, y + 1, 34, Math.min(3, h - 2)); for (let i = 0; i < h - 2; i++) { const q = x + 45 - i; if (q > x + 19) R('#f4fffb', q, y + 1 + i, Math.min(5, x + 53 - q), 1) } R(INK, x + 35, y, 2, h); if (h > 26) R(INK, x + 18, y + (h >> 1), 36, 2) });
    R('#5fa89c', 0, top, W, 5); each(30, at, x => { for (let i = 0; i < 15; i++) { for (const q of [x + i, x + 29 - i]) { R(INK, q - 1, top + 3 + i, 5, 1); R('#d98a10', q, top + 3 + i, 3, 1) } } });
    R(INK, 0, bot - 3, W, 6); R('#f2a71b', 0, bot - 2, W, 2); R('#b96a10', 0, bot, W, 2);
  }
  R(ROOF, 0, 0, W, roof); each(12, at, x => R('#dc920f', x, 5, 2, Math.max(0, roof - 5))); R('#b96a10', 0, roof - 3, W, 2); R(INK, 0, roof - 1, W, 1);
  tile('wall', 0, 120, oy - 1, at); R('#93d0c4', 0, oy + 7, W, 12);
  each(60, at, x => { R('#5fa89c', x + 4, oy, 8, 20); R('#7fc3b6', x + 4, oy, 2, 20) });
  if (lit) { g.globalAlpha = .34; each(120, at - 38, x => { for (let y = 0; y < 86; y++) { const w = 8 + (y >> 2) * 1.15 | 0; R('#fff6d0', x + 11 - w, oy + 19 + y, w * 2, 1) } }); g.globalAlpha = 1 }
  tile('rail', 0, 10, railY, at); R(INK, 0, railY - 1, W, 1); R(INK, 0, railY + 10, W, 1);
  const lamp = pic(lit ? 'lampOn' : 'lampOff'); if (lamp.naturalWidth) each(120, at - 38, x => g.drawImage(lamp, x - 2, railY + 9));
  const cone = pic('cone'); if (cone.naturalWidth) cones.forEach(x => g.drawImage(cone, x, oy + 95));
  tile('track', 0, 60, oy + ROAD, near - o); R(INK, 0, oy + ROAD - 1, W, 1);
  const f = oy + KERB, F = H - f; if (F <= 0) return;
  R(INK, 0, f, W, 1); R('#b9aebf', 0, f + 1, W, 3); R('#8d8296', 0, f + 4, W, 2); R(INK, 0, f + 6, W, 1);
  let y = f + 7; [[12, '#6f6679', 1.12, 60], [22, '#665d70', 1.3, 90], [400, '#5c5366', 1.6, 130]].forEach(([h, c, k, step], n) => { if (y >= H) return; R(c, 0, y, W, h); R('#7d7388', 0, y, W, 1); each(step, Math.round(near * k), x => { R('#4d4557', x, y, 1, h); if (n === 1) for (let i = 0; i < 14; i++) { const q = i < 7 ? i : 13 - i; R('#e9d9b4', x + 30 + q, y + 4 + i, 6, 1); R('#e9d9b4', x + 40 + q, y + 4 + i, 6, 1) } }); y += h });
  const cam = pic('camera'); if (cams && F > 40 && cam.naturalWidth) { const span = W + 190; [40, 40 + (span >> 1)].forEach((x0, i) => { const x = mod(x0 - Math.round(near * 1.3), span) - 60, top = f + Math.max(3, Math.min(F - 46, 16)); g.drawImage(cam, x, top); if ((tick + i * 5) % 10 < 5 && lit) R('#ff5a4a', x + 7, top + 7, 2, 2) }) }
}
export function shade(g, { W, H }, { x = 0, y = 0, r = 0, turn = 0 } = {}) {
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let j = 0, n = 0; j < H; j++) for (let i = 0; i < W; i++, n += 4) {
    let l = 0;
    if (r && j > 3) { const u = i - x, v = j - y, q = Math.hypot(u, v) * (v > 0 ? .92 : 1.06) + DOTS[(j & 3) * 4 + (i & 3)]; l = q < r * .5 ? .8 : q < r * .78 ? .56 : q < r * 1.12 ? .34 : q < r * 1.6 ? .16 : 0; if (r > 60 && q < r * 3.2) { const a = mod((Math.atan2(v, u) / 6.28319) * 12 - turn / 3 + .5, 1) - .5; if (Math.abs(a) < .19) l += q < r * 1.6 ? .13 : .1 } }
    for (let c = 0; c < 3; c++) { const o = d[n + c], dark = o * .2 + NIGHT[c] * .8; d[n + c] = dark + (o * AMBER[c] / 255 * .62 + AMBER[c] * .34 - dark) * l }
  }
  g.putImageData(im, 0, 0);
}
