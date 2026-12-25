const INK = '#1f130c', R = Math.round;
export const WALL = '#efb23c';
const rnd = seed => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
const slab = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)) };
const oval = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = R(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2))); g.fillRect(R(cx - w), R(cy + y), w * 2, 1) } };
export function paintRoom(g, W, H, ox, oy, o) {
  const F = o.floor + oy, T = o.rail + oy, r = rnd(17); slab(g, 0, 0, W, H, WALL);
  for (let i = 0; i < W * T / 190; i++) { const x = r() * W, y = 6 + r() * T; slab(g, x, y, 3 + r() * 7, 1, r() < .5 ? '#f3ba48' : '#e9aa34') }
  const pane = (x, y, w, h, c) => { g.fillStyle = c; for (let j = 0; j < h; j++) g.fillRect(R(x + (y + j) * .42), R(y + j), R(w), 1) };
  for (let x = ox + o.cx - 120 - 190; x < W; x += 190) for (const [c, k] of [['#f5c45a', 0], ['#f9d27a', 3]]) for (const [a, b, h] of [[0, 8, T * .45], [32, 8, T * .45], [0, 14 + T * .45, T], [32, 14 + T * .45, T]]) pane(x + a + k, b + k, 28 - 2 * k, Math.min(h, T - b) - 2 * k, c);
  slab(g, 0, T, W, F - T, '#c4572f'); const at = ((o.cx + ox) % 26) - 26; for (let x = at; x < W; x += 26) { slab(g, x, T, 1, F - T, '#8f3a20'); slab(g, x + 1, T, 1, F - T, '#dc7747'); slab(g, x + 5, T + 9, 17, F - T - 19, '#b04a27'); slab(g, x + 5, T + 9, 17, 1, '#8f3a20'); slab(g, x + 5, T + 9, 1, F - T - 19, '#8f3a20'); slab(g, x + 5, F - 11, 17, 1, '#dc7747') }
  slab(g, 0, T - 1, W, 6, INK); slab(g, 0, T, W, 4, '#fff0cf'); slab(g, 0, T + 2, W, 2, '#dcbf8e'); slab(g, 0, F - 6, W, 6, INK); slab(g, 0, F - 5, W, 4, '#fff0cf'); slab(g, 0, F - 3, W, 2, '#dcbf8e');
  const tones = ['#9a5b38', '#a46440', '#935434']; let y = F, h = 5, k = 0; while (y < H) { slab(g, 0, y, W, h, tones[k % 3]); slab(g, 0, y, W, 1, '#b67850'); slab(g, 0, y + h - 1, W, 1, '#6d3a25'); for (let x = r() * 60; x < W; x += 60 + r() * 50) { slab(g, x, y, 1, h, '#6d3a25'); slab(g, x + 1, y, 1, h - 1, '#b67850'); slab(g, x + 12 + r() * 20, y + (h >> 1), 6 + r() * 12, 1, '#854b2f') } y += h; h += 1; k++ }
  const cx = o.cx + ox + 6, cy = o.base + oy - 2; for (const [d, c] of [[0, INK], [1, '#1d6470'], [3, '#f0dcae'], [5, '#24808a'], [9, '#1d6470'], [10, '#24808a']]) oval(g, cx, cy, o.rug - d * 2.6, Math.max(1, 13 - d), c);
  for (const [x, z, c] of [[-60, 17, '#e0607e'], [-52, 21, '#e0607e'], [104, 20, '#f6d25a'], [-96, 14, '#5fa3b8'], [118, 25, '#5fa3b8'], [-130, 24, '#f6d25a'], [98, 24, '#fffaf0']]) { slab(g, o.cx + ox + x, F + z, 4, 2, c); slab(g, o.cx + ox + x + 1, F + z - 1, 2, 4, c) }
}
export const shade = (g, x, y, rx) => { oval(g, x, y, rx, 2, 'rgb(31 19 12/.3)') };
export function stampBack(g, cx, cy, w, h, k, up) {
  w = R(w * k); h = R(h * k); const x = R(cx - w / 2), y = R(cy - h / 2), d = R(up); g.fillStyle = 'rgb(31 19 12/.3)'; g.fillRect(x + d, y + d, w + 3, h + 4);
  slab(g, x - 1, y - 1, w + 2, h + 6, INK); slab(g, x, y + h, w, 3, '#ef8fa0'); slab(g, x, y + h + 2, w, 2, '#a8322c'); slab(g, x, y + h - 1, w, 1, INK);
  slab(g, x, y, w, h - 1, '#d08a45'); const r = rnd(5), n = 5, bw = w / n; for (let i = 0; i < n; i++) { slab(g, x + i * bw, y, bw, h - 1, ['#d08a45', '#c98040', '#d6924d'][i % 3]); if (i) { slab(g, x + i * bw, y, 1, h - 1, '#8c5528'); slab(g, x + i * bw + 1, y, 1, h - 1, '#e6ad6c') } for (let j = 0; j < 5; j++) slab(g, x + (i + .2 + r() * .55) * bw, y + r() * (h - 16) + 3, 1, 5 + r() * 9, '#b06f35') }
  for (const j of [.16, .84]) { slab(g, x, y + h * j - 4, w, 9, '#8c5528'); slab(g, x, y + h * j - 4, w, 8, '#b97539'); slab(g, x, y + h * j - 4, w, 1, '#e6ad6c'); for (const i of [.1, .5, .9]) slab(g, x + w * i - 1, y + h * j - 1, 2, 2, '#f6d25a') }
  slab(g, x, y, w, 1, '#f3c78c'); slab(g, x, y, 1, h - 1, '#f3c78c'); slab(g, x + w - 2, y, 2, h - 1, '#a3622c'); slab(g, x, y + h - 3, w, 2, '#a3622c');
  const q = Math.max(9, R(21 * k)), X = R(cx), Y = R(cy); oval(g, X + 3, Y + 4, q + 2, q + 2, 'rgb(31 19 12/.35)'); oval(g, X, Y, q + 2, q + 2, INK); oval(g, X, Y, q + 1, q + 1, '#a8683a'); oval(g, X - 1, Y - 1, q - 1, q - 1, '#8c5528');
  const t = R(up * .3), z = R(q * .74); oval(g, X - t, Y - t - 1, z + 1, z + 1, INK); oval(g, X - t, Y - t - 1, z, z, '#b97539'); oval(g, X - t - 1, Y - t - 2, z - 2, z - 2, '#d08a45'); oval(g, X - t - 3, Y - t - 4, R(z * .55), R(z * .5), '#e9b478'); slab(g, X - t - R(z * .5), Y - t - R(z * .6), 4, 3, '#fff0cf');
}
