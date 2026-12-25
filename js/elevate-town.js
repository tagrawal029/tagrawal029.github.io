import { sprite } from './sprites.js';
const INK = '#1f130c', CREAM = '#fff6e2', LAND = 158, UNIT = 13, GX = 160, GY = 83; // LAND: the grass line. GX, GY: the graph's origin.
const SKY = ['#4fa6d8', '#5fb2de', '#74bfe5', '#8cccea', '#a6d9ee', '#c1e5f0'];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const lite = (c, t = .35) => mix(c, '#ffffff', t), dark = (c, t = .25) => mix(c, INK, t), mod = (a, n) => ((a % n) + n) % n;
const noise = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); return { c, g, r: (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h) } } };

function paintSky(W, H, ox, oy) {
  const s = sheet(W, H), foot = oy + LAND + 2, n = SKY.length;
  for (let y = 0; y < Math.min(H, foot); y++) {
    const f = y / foot * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, next = SKY[Math.min(n - 1, i + 1)]; s.r(0, y, W, 1, SKY[i]);
    if (k > .86) for (let x = y % 2; x < W; x += 2) s.r(x, y, 1, 1, next); else if (k > .72 && y % 2 === 0) for (let x = y % 4; x < W; x += 4) s.r(x, y, 1, 1, next);
  }
  s.g.fillStyle = 'rgba(255,255,255,.3)'; for (let x = mod(ox + GX, UNIT); x < W; x += UNIT) s.g.fillRect(x, 0, 1, H); for (let y = mod(oy + GY, UNIT); y < foot; y += UNIT) s.g.fillRect(0, y, W, 1);
  const X = ox + GX, Y = oy + GY, up = Math.ceil(Y / UNIT); s.r(X, 0, 1, Y + 4 * UNIT, '#27506e'); s.r(X, Y, 7 * UNIT - 5, 1, '#27506e');
  for (let i = 0; i < 7; i++) s.r(X + i * UNIT, Y - 1, 1, 3, '#27506e'); for (let i = -4; i <= up; i++) s.r(X - 1, Y - i * UNIT, 3, 1, '#27506e');
  return s.c;
}
function house(s, x, base, o, lamps) {
  const { w, h, wall, roof, kind = 'gable' } = o, y = base - h, edge = dark(wall, .22), c = x + (w >> 1), pane = (X, Y, a = 5, b = 6) => { s.r(X - 1, Y - 1, a + 2, b + 2, INK); s.r(X, Y, a, b, '#3f6b8c'); s.r(X, Y, a, 1, '#6f9dbb'); lamps.push([X, Y, a, b]) };
  if (o.chimney) { s.r(x + w - 10, y - 17, 7, 14, INK); s.r(x + w - 9, y - 16, 5, 13, '#a8453d'); s.r(x + w - 11, y - 18, 9, 3, INK); s.r(x + w - 10, y - 17, 7, 1, '#d8736a'); o.smoke?.push([x + w - 7, y - 20]) }
  s.r(x - 1, y - 1, w + 2, h + 1, INK); s.r(x, y, w, h, wall); s.r(x, y, 1, h, lite(wall)); s.r(x + w - 2, y, 2, h, edge); for (let j = 5; j < h; j += 5) for (let i = (j / 5 % 2) * 6 + 3; i < w - 6; i += 12) s.r(x + i, y + j, 3, 1, edge);
  if (kind === 'gable') { const H = o.rise || 13; for (let j = 0; j < H; j++) { const half = Math.round((w / 2 + 4) * (j + 1) / H); s.r(c - half - 1, y - H + j, half * 2 + 2, 1, INK); s.r(c - half, y - H + j, half * 2, 1, j % 4 === 3 ? dark(roof, .2) : roof); s.r(c - half, y - H + j, 2, 1, lite(roof)) } s.r(c - (w >> 1) - 5, y, w + 10, 2, INK); s.r(c - (w >> 1) - 4, y, w + 8, 1, dark(roof, .3)) }
  if (kind === 'shop') { s.r(x - 3, y - 5, w + 6, 6, INK); s.r(x - 2, y - 4, w + 4, 4, roof); s.r(x - 2, y - 4, w + 4, 1, lite(roof)); const a = base - 17; s.r(x - 2, a - 1, w + 4, 8, INK); for (let i = 0; i < w + 2; i++) s.r(x - 1 + i, a, 1, (i >> 2) % 2 ? 6 : 5, (i >> 2) % 2 ? CREAM : roof) }
  if (kind === 'hall') { for (let j = 0; j < 9; j++) { const half = Math.round((w / 2 + 3) * (j + 1) / 9); s.r(c - half - 1, y - 11 + j, half * 2 + 2, 1, INK); s.r(c - half, y - 11 + j, half * 2, 1, roof) } s.r(x - 4, y - 2, w + 8, 4, INK); s.r(x - 3, y - 1, w + 6, 2, CREAM); for (let i = 3; i < w - 3; i += 10) { s.r(x + i - 1, y + 2, 5, h - 5, dark(wall, .3)); s.r(x + i, y + 2, 3, h - 5, CREAM); s.r(x + i + 2, y + 2, 1, h - 5, '#d9c29a') } s.r(x - 3, base - 3, w + 6, 3, INK); s.r(x - 2, base - 2, w + 4, 2, '#e8d8b6') }
  const door = o.door ?? c - 3; if (kind !== 'hall') { s.r(door - 1, base - 12, 8, 12, INK); s.r(door, base - 11, 6, 11, o.trim || '#7a4a2c'); s.r(door + 4, base - 6, 1, 1, '#ffd766') } else { s.r(c - 3, base - 13, 7, 10, INK) }
  if (kind === 'shop') { pane(x + 4, base - 10, 9, 6); pane(x + w - 13, base - 10, 9, 6) }
  else if (kind === 'gable') { for (let Y = y + 5; Y + 7 < base; Y += 12) for (const X of [x + 4, x + w - 10]) if (Y + 8 < base - 3 && (Y + 7 < base - 12 || X + 7 < door - 1 || X > door + 8)) pane(X, Y) }
}
const tree = (s, x, base, h = 20, a = '#2f8a57') => { s.r(x - 2, base - 6, 4, 6, INK); s.r(x - 1, base - 6, 2, 6, '#6b3d28'); for (let j = 0; j < h; j++) { const k = j / h, w = 2 + Math.round((k * 1.5 % .52 + k * .55) * 8); s.r(x - w - 1, base - 5 - h + j, w * 2 + 2, 1, INK); s.r(x - w, base - 5 - h + j, w * 2, 1, a); s.r(x - w, base - 5 - h + j, Math.max(1, w >> 1), 1, lite(a, .2)); s.r(x + w - 2, base - 5 - h + j, 2, 1, dark(a)) } s.r(x - 1, base - 6 - h, 2, 1, INK) };
const round = (s, x, base, r = 9, a = '#3f9a5f') => { s.r(x - 2, base - 9, 4, 9, INK); s.r(x - 1, base - 9, 2, 9, '#6b3d28'); const cy = base - 8 - r; for (const [R, f] of [[r + 1, INK], [r, a]]) for (let j = -R; j <= R; j++) { const w = Math.round(Math.sqrt(R * R - j * j)); s.r(x - w, cy + j, w * 2, 1, f); if (f !== INK) { s.r(x - w, cy + j, Math.max(1, w >> 1), 1, j < 1 ? lite(a, .22) : a); s.r(x + w - Math.min(3, w), cy + j, Math.min(3, w), 1, dark(a)) } } };
const lamp = (s, x, base, lamps) => { s.r(x - 1, base - 25, 3, 25, INK); s.r(x - 3, base - 32, 7, 8, INK); s.r(x - 2, base - 31, 5, 6, '#3f6b8c'); s.r(x - 2, base - 1, 5, 1, INK); lamps.push([x - 2, base - 31, 5, 6]) };
const STREET = [
  { w: 30, h: 38, wall: '#f4a9b8', roof: '#7d2c40', rise: 14, chimney: true, trim: '#3a3f9e' }, 'round', { w: 46, h: 28, wall: '#ffd98a', roof: '#c8322b', kind: 'shop', trim: '#3a3f9e' }, 'lamp',
  { w: 34, h: 26, wall: '#8cc7e8', roof: '#3a3f9e', rise: 15, chimney: true, trim: '#c8322b' }, 'tree', { w: 53, h: 32, wall: '#d9a066', roof: '#ef6a2d', kind: 'hall' }, 'round',
  { w: 28, h: 40, wall: '#ffd98a', roof: '#a8322c', rise: 13, trim: '#1f6b4a' }, 'lamp', { w: 44, h: 27, wall: '#fff6e2', roof: '#3a3f9e', kind: 'shop' }, 'tree', { w: 36, h: 25, wall: '#ef8a5a', roof: '#7d2c40', rise: 16, chimney: true }, 'round'];
function row(s, from, to, dir, base, lamps, smoke, shift = 0) {
  let x = from; for (let i = shift, n = 0; dir > 0 ? x < to : x > to; i++, n++) { const o = STREET[i % STREET.length], w = o.w || { tree: 20, round: 22, lamp: 9 }[o], X = dir > 0 ? x : x - w; if (o === 'tree') tree(s, X + 10, base, 24); else if (o === 'round') round(s, X + 11, base); else if (o === 'lamp') lamp(s, X + 4, base, lamps); else house(s, X, base, { ...o, smoke }, lamps); x += dir * (w + 6) }
}

function paintLand(W, H, ox, oy, open) {
  const s = sheet(W, H), base = oy + LAND, lamps = [], smoke = [], at = x => x - ox;
  const ridge = (f, c, line) => { for (let x = 0; x < W; x++) { const y = base - Math.round(f(at(x))); s.r(x, y, 1, base - y + 2, c); if (line) s.r(x, y + 1, 1, 1, lite(c, .22)); if (line) s.r(x, y, 1, 1, INK) } };
  ridge(x => 47 + 9 * Math.sin(x / 57 + .4) + 5 * Math.sin(x / 23), '#8ec9c0'); ridge(x => 40 + 6 * Math.sin(x / 41 + 2.6) + 3 * Math.sin(x / 15), '#6fb79f');
  const far = x => 28 + 8 * Math.sin(x / 38 + 1.7) + 4 * Math.sin(x / 17 + 1), near = x => 14 + 5 * Math.sin(x / 31 + .6) + 2 * Math.sin(x / 13);
  ridge(far, '#2c8a5c', 1);
  for (let i = 0; i < W / 26; i++) { const x = i * 26 + Math.floor(noise(i) * 12), a = at(x); if (a > 100 && a < open + 6) continue; const y = base - Math.round(far(a + 4)) + 4, c = ['#ffd98a', '#f4a9b8', '#fff6e2'][i % 3]; for (let j = 0; j < 4; j++) s.r(x + 4 - j - 1, y - 9 + j, j * 2 + 3, 1, j < 3 ? '#a8322c' : INK); s.r(x + 1, y - 5, 7, 6, c); s.r(x + 6, y - 5, 2, 6, dark(c)); s.r(x + 3, y - 3, 2, 2, '#3f6b8c'); lamps.push([x + 3, y - 3, 2, 2]) }
  ridge(near, '#4aa86f', 1); for (let x = 0; x < W; x += 5) { const a = at(x), y = base - Math.floor(noise(a) * (near(a) - 4)) - 1; s.r(x, y, 2, 1, '#3c9560') }
  row(s, ox + open + 10, W, 1, base, lamps, smoke); row(s, ox + 1, 0, -1, base, lamps, smoke, 4);
  s.r(0, base, W, H - base, '#7a3b2b'); for (const [d, c] of [[26, '#662f24'], [52, '#552520'], [80, '#451d1b']]) if (base + d < H) for (let x = 0; x < W; x++) { const y = base + d + Math.round(2 * Math.sin(at(x) / 19 + d) + noise(at(x) >> 2)); s.r(x, y, 1, H - y, c) }
  for (let x = 0; x < W; x++) { const a = mod(at(x) + 10, 9), h = a < 4 ? 5 : a < 6 ? 6 : 4; s.r(x, base + 1, 1, h, '#4aa86f'); s.r(x, base + 1, 1, 1, '#8fd39a'); s.r(x, base + h, 1, 1, '#2c7a4c') } s.r(0, base, W, 1, INK);
  for (let i = 0; i < W * (H - base) / 190; i++) { const x = Math.floor(noise(i + 3) * W), y = base + 9 + Math.floor(noise(i * 1.7 + 50) * (H - base - 8)); s.r(x, y, 2 + Math.floor(noise(i + 90) * 3), 1, i % 2 ? '#94503a' : '#4a201b') }
  for (let i = 0; i < W * (H - base) / 1500; i++) { const x = Math.floor(noise(i + 210) * W), y = base + 11 + Math.floor(noise(i * 2.3 + 7) * (H - base - 8)); s.r(x + 1, y, 4, 1, '#c9a58c'); s.r(x, y + 1, 6, 2, '#a98370'); s.r(x + 1, y + 3, 4, 1, '#7f5c4e') }
  { const x = ox + 39, y = base + 11; s.r(x - 1, y - 1, 8, 8, '#7a3b2b'); s.r(x, y, 6, 5, '#ead9bd'); s.r(x + 1, y + 5, 4, 1, '#ead9bd'); s.r(x + 1, y + 2, 1, 1, INK); s.r(x + 4, y + 2, 1, 1, INK); s.r(x + 2, y + 5, 2, 1, '#b89f7d') }
  const px = s.g.getImageData(0, 0, W, H).data, clear = ([x, y, w, h]) => [[x, y + h - 1], [x + w - 1, y + h - 1], [x + w - 1, y + 1]].every(([a, b]) => { const i = (b * W + a) * 4; return a >= 0 && a < W && b >= 0 && b < H && px[i] === 0x3f && px[i + 1] === 0x6b });
  return { c: s.c, lamps: lamps.map((l, i) => [...l, i % 4]).filter(clear), smoke };
}

const balloon = () => { const s = sheet(33, 50), cx = 16, cy = 16; for (const [R, k] of [[16, 0], [15, 1]]) for (let j = -R; j <= R + 6; j++) { const w = j <= 4 ? Math.round(Math.sqrt(R * R + R - j * j)) : Math.max(3 - k, Math.round(Math.sqrt(R * R - 16) - (j - 4) * .72)); if (!k) { s.r(cx - w, cy + j, w * 2 + 1, 1, INK); continue } for (let i = -w; i <= w; i++) { const a = Math.asin(i / (w + .5)) / Math.PI * 5 + 2.5, b = Math.floor(a), c = b % 2 ? CREAM : ['#c8322b', '', '#f2a71b', '', '#c8322b'][b] || '#c8322b'; s.r(cx + i, cy + j, 1, 1, i < -w * .55 ? lite(c, .25) : i > w * .6 ? dark(c, .2) : c) } }
  s.r(12, 38, 1, 5, INK); s.r(20, 38, 1, 5, INK); s.r(11, 42, 11, 8, INK); s.r(12, 43, 9, 6, '#c78b4e'); s.r(12, 43, 9, 1, '#eac68e'); s.r(12, 46, 9, 1, '#8a4b2a'); return s.c };

export async function town() {
  const art = Object.fromEntries(['sun', 'sun2', 'cloudA', 'cloudB'].map(id => [id, sprite('elevate', id)])); await Promise.all(Object.values(art).map(a => a.decode().catch(() => { })));
  const air = balloon(); let v = null, sky, land;
  return {
    build(size, open = 250) { v = { ...size }; sky = paintSky(v.W, v.H, v.ox, v.oy); land = paintLand(v.W, v.H, v.ox, v.oy, open) },
    draw(g, { q = 0, sun = 0, sunX = 171, lit = 0 }) {
      if (!v) return; const { W, oy, ox, clear } = v, put = (im, x, y) => g.drawImage(im, Math.round(x) - 2, Math.round(y) - 2); g.drawImage(sky, 0, 0);
      put(Math.floor(q * 1.5) % 2 ? art.sun2 : art.sun, ox + sunX, oy + sun);
      const drift = (id, a, y, speed) => { const w = id === 'cloudA' ? 38 : 26, left = a < .3 ? 2 : ox + 164, lane = clear && y + 16 > clear.y0 && y < clear.y1 ? (a < .3 ? ox + 84 : clear.x0) - w - left : 0; if (lane > 0) { const m = mod(a * lane + q * speed, lane * 2); return put(art[id], left + (m > lane ? lane * 2 - m : m), y) } put(art[id], mod(a * W + q * speed + 56, W + 60) - 56, y) };
      drift('cloudB', .06, oy * .16 + 4, 1.1); drift('cloudA', (ox + 236) / W, oy + 8, 1.4); drift('cloudB', .9, oy + 48, 2); if (oy > 40) { drift('cloudA', .72, oy * .3, 1.7); drift('cloudB', .52, oy * .62, 1.3) } if (oy > 110) drift('cloudA', .16, oy * .5, 1.5);
      for (let i = 0; i < 2; i++) { const x = Math.round(mod(W * .3 + i * 9 - q * 4, W + 40) - 20), y = Math.round(oy * .45 + 14 + i * 5 + 2 * Math.sin(q + i)), up = Math.floor(q * 4 + i) % 3; g.fillStyle = '#27506e'; g.fillRect(x + 2, y, 2, 1); g.fillRect(x, y - (up ? 1 : -1), 2, 1); g.fillRect(x + 4, y - (up ? 1 : -1), 2, 1) }
      if (oy > 60) g.drawImage(air, ox + 88 + Math.round(3 * Math.sin(q * .3)), Math.round(oy - 46 - Math.min(oy - 54, 40) * lit / 4 + 1.5 * Math.sin(q * .9)));
      g.drawImage(land.c, 0, 0);
      for (const [x, y, w, h, i] of land.lamps) if (i < lit) { g.fillStyle = '#ffd95e'; g.fillRect(x, y, w, h); g.fillStyle = '#fff6c8'; g.fillRect(x, y, w, 1) }
      for (const [x, y] of land.smoke) for (let k = 0; k < 3; k++) { const a = mod(q * .35 + k / 3 + x * .07, 1), r = a < .3 ? 2 : a < .75 ? 3 : 2; g.fillStyle = k % 2 ? '#fffaf0' : '#e3eef0'; g.fillRect(x + Math.round(a * 7), y - Math.round(a * 17), r, r) }
    }
  };
}
