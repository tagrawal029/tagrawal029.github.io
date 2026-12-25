export const INK = '#1f130c', CREAM = '#fffaf0', PINK = '#f0869c';
export const pen = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) };
const box = (R, x, y, w, h, c, lite, dark) => { R(x - 1, y, w + 2, h, INK); R(x, y - 1, w, h + 2, INK); R(x, y, w, h, c); R(x, y, w, 1, lite); R(x, y, 1, h, lite); R(x + w - 2, y + 1, 2, h - 1, dark); R(x + 1, y + h - 1, w - 1, 1, dark) };
export function bricks(g, x0, y0, x1, y1, ox, oy, lamp) {
  const R = pen(g); g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); R(x0, y0, x1 - x0, y1 - y0, '#27418a');
  for (let j = Math.floor((y0 - oy) / 13) - 1; oy - 2 + j * 13 < y1; j++) for (let i = Math.floor((x0 - ox) / 29) - 1; ox + i * 29 < x1; i++) {
    const x = ox + i * 29 + (j & 1 ? -14 : 0), y = oy - 2 + j * 13, odd = (((x - ox) * 7 + j * 31) % 5 + 5) % 5 === 0;
    let c = odd ? ['#2f4c97', '#3a5aa9'] : ['#33529f', '#3f61b1'];
    if (lamp) { const dx = Math.abs(x + 14 - lamp[0]), dy = y + 6 - lamp[1], w = lamp[2] * (.42 + Math.max(0, dy) / 240); if (dy > -6 && dx < w * .62) c = odd ? ['#4166b8', '#527aca'] : ['#476dc0', '#5c85d4']; else if (dy > -6 && dx < w) c = odd ? ['#385aa9', '#466bbb'] : ['#3c60b0', '#4c72c2']; else if (dx > lamp[2] * 1.7) c = odd ? ['#28438a', '#314f9b'] : ['#2c4993', '#3657a5'] }
    R(x + 1, y + 1, 28, 12, c[0]); R(x + 1, y + 1, 27, 1, c[1]) }
  g.restore() }
export const things = {
  can(R, x, b, c = '#e2574b', l = '#ff8d7e', d = '#a8322c') { box(R, x, b - 13, 13, 13, '#c3ccd9', '#f4f8fc', '#8b97ad'); R(x, b - 10, 13, 7, c); R(x + 1, b - 10, 2, 7, l); R(x + 11, b - 10, 2, 7, d); R(x + 3, b - 13, 4, 5, c); R(x + 4, b - 8, 1, 2, c) },
  toolbox(R, x, b) { R(x + 8, b - 18, 14, 2, INK); R(x + 8, b - 18, 2, 5, INK); R(x + 20, b - 18, 2, 5, INK); box(R, x, b - 13, 30, 13, '#d8392f', '#ff7a6c', '#8f231c'); R(x, b - 8, 30, 1, '#8f231c'); R(x + 12, b - 10, 6, 4, INK); R(x + 13, b - 9, 4, 2, '#ffc94d') },
  jar(R, x, b) { R(x + 2, b - 20, 2, 10, '#c98a4b'); R(x + 1, b - 22, 4, 4, INK); R(x + 6, b - 18, 2, 8, '#f2a71b'); R(x + 9, b - 21, 2, 12, '#e2574b'); box(R, x, b - 10, 12, 10, '#7fc4c0', '#c6efec', '#4c8f8c') },
  carton(R, x, b, w = 22, h = 14) { box(R, x, b - h, w, h, '#c98a4b', '#eab878', '#94602f'); R(x + w / 2 - 2, b - h, 4, h, '#e6c48f'); R(x + 3, b - 5, 5, 3, CREAM) },
  tape(R, x, b) { R(x + 2, b - 13, 9, 13, INK); R(x, b - 11, 13, 9, INK); R(x + 1, b - 11, 11, 9, '#f2a71b'); R(x + 3, b - 12, 7, 11, '#f2a71b'); R(x + 3, b - 12, 6, 1, '#ffd36b'); R(x + 4, b - 9, 5, 5, INK) },
  mug(R, x, b) { R(x + 9, b - 9, 4, 6, INK); R(x + 9, b - 7, 2, 2, CREAM); box(R, x, b - 11, 9, 11, CREAM, '#ffffff', '#d9cfc0'); R(x + 2, b - 7, 4, 4, '#e0607e') },
  bucket(R, x, b) { for (let i = 0; i < 12; i++) { const k = i >> 2; R(x + k - 1, b - 12 + i, 18 - k * 2, 1, INK); R(x + k, b - 12 + i, 16 - k * 2, 1, '#8b97ad'); R(x + k + 1, b - 12 + i, 3, 1, '#dbe4ee'); R(x + 13 - k, b - 12 + i, 3, 1, '#5d6880') } R(x - 2, b - 14, 20, 2, INK); R(x, b - 13, 16, 1, '#8cc7e8') } };
export function rail(g, x0, x1, y) { const R = pen(g); R(x0, y - 1, x1 - x0, 1, INK); R(x0, y, x1 - x0, 1, '#f2c68c'); R(x0, y + 1, x1 - x0, 3, '#c98a4b'); R(x0, y + 4, x1 - x0, 2, '#8a5226'); R(x0, y + 6, x1 - x0, 1, INK); R(x0, y + 7, x1 - x0, 3, 'rgb(20 30 80/.35)') }
export function order(g, x, y, swing = 0, mark = 0, tone = '#f2a71b') {
  const R = pen(g), at = i => Math.round(swing * i / 21); for (let i = 0; i < 22; i++) { const d = at(i); R(x + d - 1, y + i, 19, 1, INK); R(x + d, y + i, 17, 1, i < 4 ? tone : i > 19 ? '#d9cfc0' : CREAM); R(x + d + 16, y + i, 1, 1, '#d9cfc0') }
  R(x + at(21), y + 22, 17, 1, INK); R(x + 6, y - 3, 5, 6, INK); R(x + 7, y - 2, 3, 4, '#c3ccd9'); const d = at(9), e = at(15); R(x + d + 3, y + 7, 9, 1, '#8d8172'); R(x + d + 3, y + 9, 6, 1, '#b8ad9c');
  if (mark > 0) { R(x + e + 2, y + 11, 12, 9, '#1f7a4e'); for (const [a, b] of [[3, 15], [4, 16], [5, 17], [6, 16], [7, 15], [8, 14], [9, 13], [10, 12]]) R(x + e + a, y + b, 2, 2, CREAM) }
  else if (mark < 0) { R(x + e + 2, y + 11, 12, 9, '#b8322c'); for (let i = 0; i < 6; i++) { R(x + e + 4 + i, y + 13 + i, 2, 1, CREAM); R(x + e + 9 - i, y + 13 + i, 2, 1, CREAM) } }
  else { R(x + e + 3, y + 13, 10, 5, '#e2d8c8') } }
export function bench(g, x0, x1, y) { const R = pen(g); R(x0, y, x1 - x0, 1, INK); R(x0, y + 1, x1 - x0, 2, '#e0a566'); R(x0, y + 3, x1 - x0, 3, '#b8763f'); R(x0, y + 6, x1 - x0, 1, INK) }
export function room(g, { W, H, ox, oy }) {
  const R = pen(g), ry = oy - 16, by = oy + 158, lx = ox + 84;
  R(0, 0, W, ry, PINK); for (let x = lx % 40 - 40; x < W; x += 40) { R(x, 0, 1, ry, '#dd7089'); R(x + 1, 0, 1, ry, '#f8a3b4') } // painted boards
  bricks(g, 0, ry, W, by, ox, oy, [lx, oy - 6, 150]); rail(g, 0, W, ry);
  if (ry > 15) { const row = [['can'], ['tape'], ['carton'], ['jar'], ['can', '#2f9a63', '#7bd0a2', '#1f6b4a'], ['toolbox'], ['tape'], ['can', '#3a7fd0', '#8cc1f2', '#27559b']], gap = [22, 24, 34, 22, 26, 46, 26, 24]; let x = 8; for (let i = 0; x < ox + 30; i++) { const [k, ...a] = row[i % 8], tall = k === 'jar' || k === 'toolbox' ? 23 : 14; if (ry > tall) things[k](R, x, ry - 1, ...a); x += gap[i % 8] + (i * 7) % 9 } if (ry > 23) { things.carton(R, ox + 128, ry - 1, 26, 16); things.jar(R, ox + 166, ry - 1); things.can(R, ox + 190, ry - 1) } else { things.can(R, ox + 178, ry - 1); things.tape(R, ox + 200, ry - 1) } }
  const px = ox + 254; R(px - 1, 0, 11, by, INK); R(px, 0, 9, by, '#2a8a5c'); R(px + 1, 0, 2, by, '#6fcf9c'); R(px + 7, 0, 2, by, '#17573a'); for (const y of [oy + 14, oy + 118]) { R(px - 3, y, 15, 5, INK); R(px - 2, y + 1, 13, 3, '#c3ccd9'); R(px - 2, y + 1, 13, 1, '#f4f8fc') }
  R(px - 4, 0, 17, 5, INK); R(px - 3, 0, 15, 4, '#c3ccd9'); R(px - 3, 3, 15, 1, '#8b97ad'); R(lx - 6, 0, 12, 4, INK); R(lx - 5, 0, 10, 3, '#8a5226');
  bench(g, 0, W, by);
  const dy = by + 7, dh = 24, fy = Math.max(dy + dh, H - 14); R(0, dy, W, H - dy, '#2a1712'); for (let x = (ox + 4) % 58 - 58, i = 0; x < W; x += 58, i++) { R(x, dy, 57, dh - 1, '#7c4d2c'); R(x, dy, 57, 1, '#4e2d18'); R(x + 3, dy + 3, 51, dh - 7, INK); R(x + 4, dy + 4, 49, dh - 9, '#94602f'); R(x + 4, dy + 4, 49, 1, '#c98a4b'); R(x + 22, dy + 9, 13, 4, INK); R(x + 23, dy + 10, 11, 2, '#ffc94d') } R(0, dy + dh - 1, W, 1, INK);
  if (fy - dy - dh > 16) { for (let x = (ox + 4) % 116 - 116; x < W; x += 116) { R(x - 5, dy + dh, 9, fy - dy - dh, INK); R(x - 4, dy + dh, 7, fy - dy - dh, '#7c4d2c'); R(x - 4, dy + dh, 2, fy - dy - dh, '#b8763f') }
    const low = [['toolbox', 40], ['can', 20], ['carton', 34], ['jar', 24], ['bucket', 30], ['carton', 30], ['tape', 26]], fill = (y, k0) => { let x = (ox + 4) % 116 - 116 + 12; for (let i = k0; x < W; i++) { const [k, w] = low[i % 7], leg = ((x - (ox + 4)) % 116 + 116) % 116; if (leg + w > 112) { x += 116 - leg + 10; i--; continue } things[k](R, x, y); x += w + 6 } };
    fill(fy, 0); if (fy - dy - dh > 60) { const y = dy + dh + Math.round((fy - dy - dh) / 2); R(0, y, W, 5, INK); R(0, y + 1, W, 3, '#b8763f'); fill(y, 3) }
    g.fillStyle = 'rgb(30 14 12/.42)'; g.fillRect(0, dy + dh, W, fy - dy - dh) }
  R(0, fy, W, H - fy, '#5a3a5c'); R(0, fy, W, 1, INK); R(0, fy + 1, W, 1, '#7b5480'); for (let x = ox % 24 - 24; x < W; x += 24) R(x, fy + 2, 1, H, '#452a48');
  things.mug(R, ox - 14, by); if (ox > 160) things.jar(R, 5, by) }
export function alive(g, { W, H, ox, oy, clear }, s) {
  const R = pen(g), ry = oy - 16, by = oy + 158, lx = ox + 84, q = Math.floor(s.t * 12), tones = ['#f2a71b', '#e0607e', '#49ad7c', '#8cc7e8'];
  let i = 0; for (let x = 7; x < W - 12; x += 27, i++) { if (x > ox - 12 && x < ox + 268 || clear && x + 18 > clear.x0 && x - 1 < clear.x1 && ry + 31 > clear.y0) continue; const n = s.ghost ? Math.max(0, 1 - Math.hypot(x + 8 - s.ghost[0], ry + 14 - s.ghost[1]) / 46) : 0; order(g, x, ry + 8, Math.sin(q * .9 + i) * n * 4 + Math.sin(q * .11 + i * 1.7) * .8, [1, 0, 1, 0, 0, 1, -1][i % 7], tones[i % 4]) }
  const top = Math.max(6, oy - 15); for (let y = 0; y < top; y++) R(lx - 1 + Math.round(s.lamp * y / top), y, 2, 1, INK); const x = lx + Math.round(s.lamp); R(x - 4, top - 5, 8, 5, INK); R(x - 3, top - 4, 6, 4, '#c3ccd9'); [[7, 0], [9, 2], [12, 4], [14, 6]].forEach(([w, y]) => { R(x - w - 1, top + y, w * 2 + 2, 2, INK); R(x - w, top + y, w * 2, 2, '#1f6b4a'); R(x - w + 1, top + y, 4, 2, '#49ad7c') }); R(x - 15, top + 8, 30, 1, INK); R(x - 9, top + 9, 18, 2, '#ffe9a8'); R(x - 6, top + 11, 12, 1, '#fff6d6');
  for (let k = 0; k < 3; k++) { const a = (q * .5 + k * 5) % 15; R(ox - 11 + k + Math.round(Math.sin(a * .7 + k)), by - 14 - a, 1, a > 11 ? 1 : 2, a > 9 ? '#8fa9de' : '#dfe8fb') }
  const px = ox + 254, jy = oy + 58; if (s.fixed) { R(px - 4, jy - 1, 17, 13, INK); R(px - 3, jy, 15, 11, '#ef6a2d'); R(px - 3, jy, 15, 1, '#ffa06a'); R(px - 3, jy, 2, 11, '#ffa06a'); R(px + 9, jy + 1, 3, 10, '#b8481a'); R(px - 1, jy + 5, 11, 1, '#b8481a') }
  else { R(px - 3, jy - 1, 15, 11, INK); R(px - 2, jy, 13, 9, '#c3ccd9'); R(px - 2, jy, 13, 1, '#f4f8fc'); R(px + 2, jy + 9, 5, by - jy - 9, '#1d6a47'); const a = (q % 14) / 9, end = by - 14; if (q % 14 < 9) { const y = jy + 11 + (end - jy - 11) * a * a; R(px + 3, y - 1, 3, 5, INK); R(px + 4, y, 1, 3, '#bfe8fb'); R(px + 3, y + 1, 3, 2, '#8cc7e8') } }
  things.bucket(R, ox + 251, by); if (!s.fixed && q % 14 >= 9 && q % 14 < 12) { const k = q % 14 - 9; R(ox + 256 - k * 2, by - 17 - k, 2, 2, '#bfe8fb'); R(ox + 261 + k * 2, by - 17 - k, 2, 2, '#bfe8fb') } }
