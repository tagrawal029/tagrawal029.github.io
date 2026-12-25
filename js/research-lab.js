import { clamp } from './paper.js';
import { box, CODE, hash, IN, INK, RAW, LITE } from './research-draw.js';
const fill = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) };
const STARS = [[18, 13], [26, 20], [33, 12], [54, 24], [40, 27], [21, 28]];
const SPINE = ['#ef6a2d', '#e0607e', '#f2a71b', '#8cc7e8', '#fff3dc', '#6f77dd', '#1f8a5c'];
export function night(g, X, Y, moon = true) {
  g.save(); g.translate(X - 9, Y - 5); const R = fill(g); box(g, 9, 5, 54, 38, '#8a4b2a'); R(10, 6, 52, 1, '#b8693c'); R(12, 8, 48, 32, INK); R(13, 9, 46, 30, '#14173f'); for (const [x, y] of STARS) R(moon ? x : 72 - x, y, 1, 1, '#fff3dc');
  if (moon) for (const [y, a, b] of [[12, 47, 4], [13, 48, 4], [14, 49, 4], [15, 49, 4], [16, 49, 4], [17, 48, 4], [18, 47, 4]]) R(a, y, b, 1, '#ffd069'); for (let x = 13; x < 59; x++) { const k = 5 + Math.round(Math.sin((x + X) * .19) * 2); R(x, 39 - k, 1, k, '#2c317c') } R(35, 8, 2, 32, '#8a4b2a'); R(12, 23, 48, 2, '#8a4b2a'); R(7, 42, 58, 3, INK); R(8, 42, 56, 2, '#b8693c'); g.restore();
}
const plan = ({ W, H, ox, oy, fl, clear }) => { let bh = clamp(oy, 20, 30), gap = oy > 40 ? 7 : 1, by = Math.max(2, oy + 3 - bh - gap), end = W; if (clear && by + bh > clear.y0) { if (by <= 27 && clear.y0 >= 22) { by = Math.max(2, clear.y0 - bh); bh = clear.y0 - by } else end = Math.min(W, clear.x0) } return { bh, by, end, rx: ox + 262, ry: oy + 8, fl: fl || H - 20 } };
const RACK = 46, UNIT = 13, racks = (v, p) => { const out = []; for (let x = p.rx; x < v.W; x += RACK) out.push(x); return out };
const FACE = { '#fff3dc': ['#ffffff', '#cdbb95'], '#f2a71b': ['#ffd069', '#b56e10'], '#f4a9b8': ['#ffd3dc', '#c26a80'], '#8cc7e8': ['#cdeafa', '#4f8fb8'] };
function chip(g, x, y, w, h, c, code) { const R = fill(g), A = (h - 7) / 2, m = y + (h >> 1) - 1; box(g, x, y, w, h, c); R(x + 1, y + 1, w - 2, 1, FACE[c][0]); R(x + 1, y + h - 2, w - 2, 1, FACE[c][1]); let p; for (let i = 3; i < w - 3; i++) { const q = m + Math.round(CODE[code]((i - 3) / (w - 7)) * A), a = p ?? q; R(x + i, Math.min(a, q), 1, Math.abs(a - q) + 1, '#23265f'); p = q } }

export function lab(g, v, P, pw) {
  const ph = Math.ceil((Math.max(44, 18 * pw) + (pw < 3 ? 60 : 48)) / pw) + 4; v.fl = Math.min(v.H - 4, Math.max(v.H - 20, v.oy + P.desk + ph + 14));
  const { W, H, ox, oy } = v, p = plan(v), R = fill(g), D = oy + P.desk, cx = ox + P.mon[0] + 78, cy = oy + P.mon[1] + 58;
  R(0, 0, W, H, '#282c78'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - cx) * .8, y - cy), odd = (x + y) % 2; const c = d < 74 || d < 84 && !odd ? '#3d43a4' : d < 112 || d < 124 && !odd ? '#343997' : d < 160 || d < 174 && !odd ? '#2e3288' : 0; if (c && y > 3) { g.fillStyle = c; g.fillRect(x, y, 1, 1) } }
  for (let x = ox + 9; x > -60; x -= 64) night(g, x, oy + 5, x === ox + 9);
  if (p.by > 27) { const y = p.by - 6; R(0, y, W, 4, INK); R(0, y, W, 3, '#b8693c'); R(0, y, W, 1, '#dc9560'); for (let x = 5, i = 0; x < W - 6; i++) { if (i % 11 === 10) { x += 16; continue } const w = 5 + Math.round((hash(i, 3) + 1) * 1.5), h = 15 + Math.round((hash(i, 8) + 1) * 2.5), c = SPINE[(i * 3 + (i >> 3)) % 7]; R(x, y - h - 1, w + 2, h + 1, INK); R(x + 1, y - h, w, h, c); R(x + 1, y - h, 1, h, '#ffffff55'); R(x + 2, y - h + 3, w - 2, 4, '#fff3dc'); R(x + w, y - h, 1, h, '#1f130c40'); x += w + 1 } }
  if (p.by > 56) for (const f of [.2, .5, .8]) { const x = Math.round(W * f); R(x, 0, 1, 8, INK); for (let i = 0; i < 7; i++) { R(x - 4 - i * 2, 8 + i, 9 + i * 4, 1, INK); R(x - 3 - i * 2, 8 + i, 7 + i * 4, 1, i < 2 ? '#f2a71b' : '#c9791a') } R(x - 17, 15, 35, 1, INK); R(x - 8, 16, 17, 2, '#ffe9b0') }
  const E = p.end, cap = E < W ? 3 : 0; R(0, p.by, E, p.bh, INK); R(0, p.by + 1, E - (cap && 1), p.bh - 2, '#d8c7a4'); R(0, p.by + 1, E - (cap && 1), 1, '#fff3dc'); R(0, p.by + p.bh - 2, E - (cap && 1), 1, '#a8936a'); R(0, p.by + 3 - (p.bh < 24), E - cap, p.bh - 6 + 2 * (p.bh < 24), INK); RAW.forEach((c, i) => { const x = cx - 14 + i * 12; R(x - 1, p.by + p.bh, 4, oy + 5 - p.by - p.bh, INK); R(x, p.by + p.bh, 2, oy + 5 - p.by - p.bh, c) });
  R(0, p.fl, W, H - p.fl, '#1d2057'); R(0, p.fl, W, 1, INK); R(0, p.fl + 1, W, 1, '#3a3f9e'); for (let x = -40; x < W + 40; x += 26) for (let y = 2; y < H - p.fl; y++) R(x - Math.round((x - W / 2) * -y * .012), p.fl + y, 1, 1, '#2a2e78');
  for (const x of racks(v, p)) { box(g, x, p.ry, RACK - 2, p.fl - p.ry + 4, '#474da8'); R(x + 1, p.ry + 1, RACK - 4, 2, '#7f86e0'); const n = Math.floor((p.fl - p.ry - 8) / UNIT); R(x + 4, p.ry + 5, RACK - 10, n * UNIT + 1, INK); for (let y = p.ry + 6; y + UNIT <= p.fl - 1; y += UNIT) { R(x + 5, y, RACK - 12, UNIT - 1, '#2b2f7d'); R(x + 5, y, RACK - 12, 1, '#6067c6'); for (let i = 0; i < 6; i++) R(x + 23 + i * 2, y + 4, 1, 5, '#171a45') } }
  const e = ox + 256; R(0, D - 1, e, p.fl - D + 6, INK); R(0, D, e, 2, '#f4cf94'); R(0, D + 2, e - 1, 7, '#dfa861'); R(0, D + 10, e - 4, p.fl - D - 6, '#b97c3c'); R(0, D + 10, e - 4, 2, '#8a5625'); R(e - 4, D + 9, 4, 1, INK); R(e - 4, D + 10, 4, p.fl - D - 5, INK); for (const [x, y, n] of [[104, 4, 18], [150, 6, 26], [206, 4, 12], [-20, 5, 16]]) R(ox + x, D + y, n, 1, '#cb8f4b');
  box(g, ox + 91, D + 12, 158, ph, '#23265f'); R(ox + 92, D + 13, 156, 1, '#171a45'); // the panel the slider sits in
  const y = D + 12 + ph + 4; if (p.fl - y > 16) for (let x = ox + 91; x > -80; x -= 82) { const h = Math.min(30, p.fl - y - 4); for (const [a, w] of x === ox + 91 ? [[x, 77], [x + 81, 77]] : [[x, 77]]) { box(g, a, y, w, h, '#cb8f4b'); R(a + 1, y + 1, w - 2, 1, '#dfa861'); box(g, a + (w >> 1) - 7, y + (h >> 1) - 2, 14, 5, '#f2a71b') } }
  const s = oy + P.head[1] + 112; box(g, ox - 24, s, 30, H, '#6f77dd', 3); R(ox - 22, s + 2, 3, H, '#9aa0f0'); R(ox - 20, s + 1, 22, 2, '#9aa0f0'); for (let y = s + 14; y < H; y += 12) R(ox - 16, y, 18, 2, '#474da8');
}
export function live(g, v, S) {
  const { ox, oy } = v, p = plan(v), W = p.end < v.W ? p.end - 4 : v.W, R = fill(g), q = S.still ? 0 : S.q, y0 = p.by + 4 - (p.bh < 24), h = p.bh - (p.bh < 24 ? 6 : 8), mid = y0 + (h >> 1), A = h / 2 - 3, n = S.v;
  g.save(); g.beginPath(); g.rect(0, 0, W, v.H); g.clip();
  R(0, y0, W, h, '#171a45'); for (let x = 7; x < W; x += 16) R(x, mid, 3, 1, '#23275f');
  const clean = clamp(n) * W, cut = clamp(n - 1) * W, line = clamp(n - 2) * W, lit = clamp(n - 3) * W; let prev; const run = [];
  for (let x = 0; x < W; x++) { if (x < cut) { prev = undefined; continue } const w = Math.sin(x * .09 - q * .22) * .62 + Math.sin(x * .037 - q * .12) * .38, y = Math.round(mid + w * A * .9 + (x > clean ? hash(x >> 1, q) * A * .8 : 0)), t = clamp(y, y0 + 2, y0 + h - 3), a = prev ?? t; run.push([x, Math.min(a, t) - 1, Math.abs(a - t) + 2]); prev = t }
  for (const [x, y, k] of run) { const c = x > clean ? 1 : 2; R(x, y, 1, k, RAW[c]); R(x, y, 1, 1, LITE[c]) }
  for (let i = 0, x = 3; x < cut; i++) { const w = 15, code = Math.floor((hash(i, 5) + 1) * 2) % 4, up = x < line, beat = x < lit && !S.still && ((q >> 1) - i) % 18 === 0 ? 1 : 0, th = Math.min(h - 3, 15); if (x + w < W + w) { chip(g, x, y0 + (h - th >> 1) - 1 - beat + (up ? 0 : i % 2), w, th, S.codes[code], code); if (up) R(x, y0 + h - 1, w, 1, x < lit ? '#f2a71b' : '#fff3dc') } x += w + 4 }
  g.restore();
  let k = 0; for (const x of racks(v, p)) for (let y = p.ry + 6; y + UNIT <= p.fl - 1; y += UNIT, k++) for (let i = 0; i < 3; i++) { const on = hash(k * 3 + i, q >> 2) > .5 - n * .28; R(x + 8 + i * 4, y + 5, 2, 2, on ? ['#ffd069', '#8cc7e8', '#ff9db4'][(k + i) % 3] : '#171a45') }
  for (let x = ox + 9; x > -60; x -= 64) STARS.forEach(([a, b], i) => R(x - 9 + (x === ox + 9 ? a : 72 - a), oy + b, 1, 1, (q >> 3) % 6 === i ? '#5a61b8' : '#fff3dc'));
}
