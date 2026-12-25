import { LAYERS, MOODS } from '../../kit/monkey.js';
export const INK = '#1f130c';
export const TAILS = { right: ['W#.....', 'WW##...', 'WWWW##.', 'WWWWWW#', 'WWWW##.', 'WW##...', 'W#.....'], down: ['WWWWWWW', '#WWWWW#', '.#WWWW#', '..#WWW#', '...#WW#', '....#W#', '.....##'] };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g] };
export const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) };
export function poly(g, pts, c) {
  g.fillStyle = c; const ys = pts.map(p => p[1]);
  for (let y = Math.ceil(Math.min(...ys) - .5); y + .5 < Math.max(...ys); y++) { const m = y + .5, xs = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[1] <= m) !== (b[1] <= m)) xs.push(a[0] + (m - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]); if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1) } }
}
export function line(g, x0, y0, x1, y1, c, s = 1) { [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round); g.fillStyle = c; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (; ;) { g.fillRect(x0, y0, s, s); if (x0 === x1 && y0 === y1) return; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx } if (q <= dx) { e += dx; y0 += sy } } }
export function outline(c, col = INK) {
  const g = c.getContext('2d'), { width: w, height: h } = c, D = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && D[(y * w + x) * 4 + 3] > 0; g.fillStyle = col;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1); return c;
}
const N = 36;
function grid(list) { const a = new Array(N * N).fill(''); for (const l of list) for (const [f, d] of LAYERS[l]) for (const m of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g)) for (let y = 0; y < +m[4]; y++) for (let x = 0; x < +m[3]; x++) a[(+m[2] + y) * N + +m[1] + x] = f; return a }
function twice(a) {
  const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? '' : a[y * N + x], M = N * 2, o = new Array(M * M).fill('');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = at(x, y), u = at(x, y - 1), l = at(x - 1, y), r = at(x + 1, y), d = at(x, y + 1), i = y * 2 * M + x * 2; o[i] = l === u && l !== d && u !== r ? u : p; o[i + 1] = u === r && u !== l && r !== d ? r : p; o[i + M] = d === l && d !== r && l !== u ? l : p; o[i + M + 1] = r === d && r !== u && d !== l ? d : p }
  return o;
}
const LIT = { '#a46b3f': '#bb7f4d', '#7b4a2b': '#8f5933', '#e9b98f': '#f4cba4', '#c78c5a': '#d89d69', '#f7d9b8': '#ffeacd' }, DIM = { '#a46b3f': '#8c5834', '#7b4a2b': '#683c22', '#e9b98f': '#d8a177', '#c78c5a': '#b0784a', '#f7d9b8': '#ecc6a0' };
function pic(list, flip) {
  const M = N * 2, o = twice(grid(list)), [c, g] = canvas(M + 2, M + 2), at = (x, y) => x < 0 || y < 0 || x >= M || y >= M ? '' : o[y * M + x];
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { let p = at(x, y); if (!p) continue; if (LIT[p]) { const X = flip ? 1 : -1; if (at(x, y - 1) === INK || at(x + X, y) === INK) p = LIT[p]; else if (at(x, y + 1) === INK || at(x - X, y) === INK) p = DIM[p] } g.fillStyle = p; g.fillRect(1 + (flip ? M - 1 - x : x), 1 + y, 1, 1) }
  return c;
}
const HEAD = /^(head|cheeks|eyes|mouth)/, cache = new Map();
export function monkey(mood, { bob = 0, blink = false, talk = false, flip = false } = {}) {
  const key = [mood, bob, blink, talk, flip].join(); if (cache.has(key)) return cache.get(key);
  let list = MOODS[mood]; if (blink) list = list.map(l => l.startsWith('eyes_') ? 'eyes_happy' : l); if (talk) list = list.map(l => l.startsWith('mouth_') ? 'mouth_o' : l);
  const h0 = list.findIndex(l => HEAD.test(l)), h1 = list.findLastIndex(l => HEAD.test(l)), [c, g] = canvas(74, 74);
  g.drawImage(pic(list.slice(0, h0), flip), 0, 0); g.drawImage(pic(list.slice(h0, h1 + 1), flip), 0, bob); g.drawImage(pic(list.slice(h1 + 1), flip), 0, 0); cache.set(key, c); return c;
}

export const TILE = [38, 23];
export function tile(px, w) { const [c, g] = canvas(...TILE), [W, H] = TILE; box(g, 1, 0, W - 2, H, INK); box(g, 0, 1, W, H - 2, INK); box(g, 1, 1, W - 2, H - 2, '#ffcf3a'); box(g, 1, 1, W - 2, 1, '#fff0a8'); box(g, 1, 1, 1, H - 4, '#fff0a8'); box(g, 1, H - 4, W - 2, 3, '#d98a12'); box(g, W - 2, 2, 1, H - 6, '#efae24'); const x0 = Math.round((W - w) / 2); px.forEach(([x, y]) => box(g, x0 + x, 16 + y, 1, 1, '#22307c')); return c }

export function pencil() { // the point is at 2,2
  const [c, g] = canvas(38, 66), a = [Math.sin(.52), Math.cos(.52)], b = [a[1], -a[0]], P = (l, s) => [3 + a[0] * l + b[0] * s, 3 + a[1] * l + b[1] * s], strip = (l0, l1, s0, s1, col) => poly(g, [P(l0, s0), P(l1, s0), P(l1, s1), P(l0, s1)], col);
  poly(g, [P(0, 0), P(12, -4.5), P(12, 4.5)], '#f0cb95'); poly(g, [P(0, 0), P(4.5, -1.8), P(4.5, 1.8)], '#d8322b'); strip(12, 50, -4.5, -1.5, '#a32822'); strip(12, 50, -1.5, 1.8, '#d8322b'); strip(12, 50, 1.8, 4.5, '#ff7a5c'); strip(50, 56, -4.5, 0, '#8f97a8'); strip(50, 56, 0, 4.5, '#d9dee8'); strip(56, 63, -4.5, 0, '#e0788e'); strip(56, 63, 0, 4.5, '#ffb3c0'); return outline(c);
}
export function star(r = 17) {
  const [c, g] = canvas(r * 2 + 4, r * 2 + 4), m = r + 2, S = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; return [m + Math.cos(a) * q, m + 1 + Math.sin(a) * q] });
  poly(g, S, '#ffd23f'); S.forEach((p, i) => { if (i % 2 === 0) poly(g, [[m, m + 1], p, S[(i + 1) % 10]], '#eda01c') }); if (r > 12) { box(g, m - 5, m - 2, 3, 3, INK); box(g, m + 3, m - 2, 3, 3, INK); box(g, m - 5, m - 2, 1, 1, '#fff'); box(g, m + 3, m - 2, 1, 1, '#fff'); box(g, m - 2, m + 3, 5, 1, INK); box(g, m - 3, m + 2, 1, 1, INK); box(g, m + 3, m + 2, 1, 1, INK) } return outline(c);
}
export const HILLS = 320; const TAU = Math.PI * 2;
const DAWN = ['#ef7f99', '#f496a8', '#f9adb5', '#fdc5bd', '#ffdcc4', '#ffeccf'];
export const HIGH = ['#8cc7e8', '#a3c6e8', '#bcc3e6', '#d6bcdc', '#ecb3cc', ...DAWN.slice(2)]; // the big sky starts in the section's own blue
export function sky(w, h, B = DAWN, span = h * .8) {
  const [c, g] = canvas(w, h), n = B.length; for (let i = 0; i < n; i++) { const y0 = Math.round(span * i / n); box(g, 0, y0, w, h, B[i]); if (i) for (let r = 0; r < 4; r++) for (let x = 0; x < w; x++) if (r === 0 ? x % 4 === 0 : r === 1 ? (x % 2 === 0) : r === 2 ? x % 2 === 1 : x % 4 !== 2) box(g, x, y0 - 4 + r, 1, 1, B[i]) } return c;
}
export function sun(r, k, face) { const m = r + 9, [c, g] = canvas(m * 2, m * 2), disc = (q, col) => { for (let y = -q; y <= q; y++) { const w = Math.round(Math.sqrt((q + .4) ** 2 - y * y)); box(g, m - w, m + y, w * 2, 1, col) } }; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = (i + k) % 2 ? 7 : 4; line(g, m - 1 + Math.cos(a) * (r + 3), m - 1 + Math.sin(a) * (r + 3), m - 1 + Math.cos(a) * (r + l), m - 1 + Math.sin(a) * (r + l), '#fff0a8', 2) } disc(r, '#f59b23'); disc(r - 2, '#ffc53d'); disc(r - 7, '#ffd968'); if (face) { for (const x of [-7, 4]) { box(g, m + x, m - 4, 3, 2, INK); box(g, m + x - 1, m - 3, 1, 2, INK); box(g, m + x + 3, m - 3, 1, 2, INK) } box(g, m - 11, m + 1, 3, 2, '#f59b23'); box(g, m + 8, m + 1, 3, 2, '#f59b23'); box(g, m - 5, m + 3, 10, 1, INK); box(g, m - 4, m + 4, 8, 3, INK); box(g, m - 3, m + 7, 6, 1, INK); box(g, m - 2, m + 5, 4, 2, '#d8322b') } return c }
export function cloud(kind = 0) {
  const P = [[[10, 14, 8], [22, 10, 10], [35, 11, 9], [46, 15, 7]], [[8, 11, 6], [17, 8, 7], [27, 12, 5]], [[9, 15, 7], [20, 11, 9], [32, 7, 10], [44, 12, 8], [55, 15, 6]]][kind], w = Math.max(...P.map(p => p[0] + p[2])) + 3, b = Math.max(...P.map(p => p[1])) + 4, [c, g] = canvas(w, b + 3);
  const puff = (dx, dy, k, col) => { for (let y = 1; y < b; y++) for (let x = 1; x < w - 1; x++) if (P.some(([X, Y, R]) => (x - X - dx) ** 2 + (y - Y - dy) ** 2 < (R + k) ** 2)) box(g, x, y, 1, 1, col) }; puff(0, 0, 0, '#f3c3cf'); g.globalCompositeOperation = 'source-atop'; puff(-1, -2, -1, '#ffe9e4'); puff(-2, -3, -2, '#fffaf0'); g.globalCompositeOperation = 'source-over'; return outline(c, '#b8607c');
}
function ridge(f, h, tones, edge) { const [c, g] = canvas(HILLS, h); for (let x = 0; x < HILLS; x++) { const y = Math.round(f(x)); tones.forEach(([d, col]) => box(g, x, y + d, 1, h, col)); box(g, x, y, 1, 1, edge) } return [c, g] }
export function far(h) { // peaks with a lit left side
  const [c, g] = canvas(HILLS, h), K = [[20, 34], [66, 46], [118, 30], [160, 42], [206, 36], [250, 50], [298, 32]]; for (const off of [-HILLS, 0, HILLS]) for (const [x, y] of K) { const X = x + off, t = 56 - y; poly(g, [[X, t], [X - y * .95 - 8, 66], [X + y * .95 + 8, 66]], '#7d78d6'); poly(g, [[X, t], [X + 5, t + 14], [X - 3, t + 26], [X + 6, 66], [X + y * .95 + 8, 66]], '#5a55b8'); poly(g, [[X, t], [X - 9, t + 9], [X - 4, t + 8], [X, t + 11], [X + 4, t + 8], [X + 9, t + 9]], '#fff3e6') } box(g, 0, 64, HILLS, h, '#6a65c6'); return outline(c, '#38346f');
}
const pine = (g, x, y, s) => { box(g, x - 1, y - 2, 2, 4, '#5b3620'); for (let i = 0; i < 3; i++) { const w = s + i * 2, yy = y - 4 - (2 - i) * (s - 1); poly(g, [[x, yy - s - 1], [x - w, yy + 2], [x + w, yy + 2]], '#17573c'); poly(g, [[x, yy - s - 1], [x - w, yy + 2], [x - 1, yy + 2]], '#238055') } };
function school() { // a red schoolhouse on the hill
  const [c, g] = canvas(24, 30); box(g, 2, 14, 20, 12, '#d8493a'); box(g, 2, 14, 3, 12, '#ee6a55'); box(g, 19, 14, 3, 12, '#a8322c'); poly(g, [[12, 7], [1, 15], [23, 15]], '#5a3a70'); poly(g, [[12, 7], [1, 15], [12, 15]], '#7a53a0'); box(g, 10, 3, 4, 6, '#fffaf0'); box(g, 11, 5, 2, 2, '#e8a81c'); box(g, 9, 2, 6, 1, '#5a3a70'); box(g, 10, 19, 4, 7, '#5b3620'); for (const x of [5, 16]) box(g, x, 18, 3, 4, '#ffe9a8'); return outline(c);
}
export function back() {
  const w = 512, [c, g] = canvas(w, 150), K = [[64, 104], [150, 72], [232, 92], [322, 118], [410, 78], [478, 96]]; for (const off of [-w, 0, w]) for (const [x, y] of K) { const X = x + off, t = 122 - y; poly(g, [[X, t], [X - y * .8, 122], [X + y * .8, 122]], '#e6a9c6'); poly(g, [[X, t], [X + 7, t + 20], [X - 5, t + 44], [X + 9, t + 70], [X, 122], [X + y * .8, 122]], '#d594ba'); poly(g, [[X, t], [X - 14, t + 18], [X - 7, t + 15], [X - 1, t + 23], [X + 5, t + 16], [X + 14, t + 18]], '#fff0ea') } box(g, 0, 122, w, 28, '#d594ba'); return c;
}
export function mid(h) { const f = x => 28 + Math.sin(x / HILLS * TAU * 2) * 7 + Math.sin(x / HILLS * TAU * 3 + 1) * 4, [c, g] = ridge(f, h, [[0, '#4bb277'], [5, '#3a9c68']], '#8ddc93'); for (const [x, s] of [[24, 4], [34, 5], [104, 4], [150, 5], [161, 4], [214, 4], [262, 5], [272, 4], [281, 5]]) pine(g, x, Math.round(f(x)) + 2, s); g.drawImage(school(), 292, Math.round(f(303)) - 22); return c }
export function near(h) {
  const f = x => 12 + Math.sin(x / HILLS * TAU * 2 + 2.4) * 6 + Math.sin(x / HILLS * TAU * 5) * 2, [c, g] = ridge(f, h, [[0, '#2c8a58'], [7, '#237649'], [22, '#1c633d'], [96, '#185636']], '#5fc27c');
  for (let i = 0; i < h / 2; i++) { const x = (i * 73 + 11) % HILLS, y = Math.round(f(x)) + 4 + (i * 37) % (h - 76); if (i % 5 === 0) { const q = i % 2 ? '#ffd23f' : '#ffb3c0'; box(g, x - 1, y, 3, 1, q); box(g, x, y - 1, 1, 3, q); box(g, x, y, 1, 1, '#fffaf0') } else { box(g, x, y, 1, 2, '#48ab69'); box(g, x + 2, y - 1, 1, 3, '#48ab69'); box(g, x + 4, y, 1, 2, '#48ab69') } } return c;
}
const POSES = [
  { b: [[-84, -56], [84, -56], [84, 56], [-84, 56]] },
  { b: [[0, -60], [84, 4], [84, 56], [-84, 56], [-84, 4]], f: [[[0, -60], [0, 6], [-84, 6], '#d5dff0'], [[0, -60], [84, 6], [0, 6], '#b9c7e0']] },
  { b: [[0, -64], [52, 56], [-52, 56]], f: [[[0, -64], [0, 56], [-52, 56], '#d5dff0'], [[0, -64], [52, 56], [0, 56], '#b9c7e0']] },
  { b: [[72, -2], [-68, -26], [-74, 26]], f: [[[72, -2], [-68, -26], [-72, -2], '#d5dff0']] },
];
export function foldPose(g, i, cx, cy, k = 1) { const A = p => [cx + p[0] * k, cy + p[1] * k], P = POSES[i], edge = q => q.forEach((p, j) => line(g, ...A(p), ...A(q[(j + 1) % q.length]), INK)); poly(g, P.b.map(A), '#fffaf0'); if (i < 3) for (const y of [14, 28, 42]) { const w = i < 2 ? 82 : (y + 64) * .43 - 2; line(g, ...A([-w, y]), ...A([w, y]), '#a5cdec') } edge(P.b); for (const f of P.f || []) { poly(g, f.slice(0, 3).map(A), f[3]); edge(f.slice(0, 3)) } }
export function plane(g, part, x, y, deg, k = 1) {
  const c = Math.cos(deg / 57.296) * k, s = Math.sin(deg / 57.296) * k, A = ([u, v]) => [x + u * c - v * s, y + u * s + v * c], face = (q, col) => { poly(g, q.map(A), col); q.forEach((p, i) => line(g, ...A(p), ...A(q[(i + 1) % 3]), INK)) }, rule = (a, b, col) => line(g, ...A(a), ...A(b), col), nose = [72, 0], fold = [-36, -4];
  if (part === 'back') { const w = [nose, [-52, -38], fold]; poly(g, w.map(A), '#dbe4f2'); for (const t of [.3, .6]) rule([72 - 14, -3], [-52 + 16 * t + 3, -38 + 34 * t], '#a5cdec'); face(w, 'rgba(0,0,0,0)') }
  else { face([nose, fold, [-16, 30]], '#a9b8d2'); const w = [nose, fold, [-68, 24]]; poly(g, w.map(A), '#fffaf0'); for (const t of [.28, .55, .8]) rule([60, 1.5], [-36 - 32 * t + 3, -4 + 28 * t], '#a5cdec'); face(w, 'rgba(0,0,0,0)') }
}
export function desk(w, h, left = 0) { // top with a lit edge, then the front with its drawers
  const [c, g] = canvas(w, h), top = Math.min(h, 40); box(g, 0, 0, w, h, '#c27a42'); box(g, 0, 0, w, 1, INK); box(g, 0, 1, w, 2, '#f0b274'); box(g, 0, 3, w, 1, '#dc9657');
  for (const [i, y] of [10, 18, 28].entries()) { box(g, 0, y, w, 1, '#a9642f'); box(g, 0, y + 1, w, 1, '#d08a4e'); for (let x = (i * 47) % 90 - left % 90; x < w; x += 90) box(g, x, y + 1, 1, [8, 10, 12][i], '#a9642f') }
  for (let i = 0; i < w / 14; i++) { const x = (i * 61 + 9) % w, y = 6 + (i * 23) % 30; box(g, x, y, 5 + i * 7 % 9, 1, i % 3 ? '#b56d39' : '#d59055') }
  if (h > top) { box(g, 0, top, w, h, '#8a4b25'); box(g, 0, top, w, 1, INK); box(g, 0, top + 1, w, 2, '#e2a064'); box(g, 0, top + 3, w, 1, INK); box(g, 0, top + 4, w, 4, '#6d3819'); for (let x = -left % 130 - 20; x < w; x += 130) { box(g, x, top + 12, 112, 60, INK); box(g, x + 1, top + 13, 110, 58, '#a45d30'); box(g, x + 1, top + 13, 110, 1, '#c98149'); box(g, x + 48, top + 22, 16, 5, INK); box(g, x + 49, top + 23, 14, 3, '#ffcf3a'); box(g, x + 49, top + 23, 14, 1, '#fff0a8') } } return c;
}
export function ledge(w) { const [c, g] = canvas(w, 11); box(g, 0, 0, w, 11, INK); box(g, 1, 1, w - 2, 9, '#8a4b25'); box(g, 1, 1, w - 2, 2, '#e2a064'); box(g, 1, 8, w - 2, 2, '#6d3819'); for (const x of [8, w - 12]) { box(g, x, 4, 4, 3, '#ffcf3a'); box(g, x, 4, 4, 1, '#fff0a8') } return c }
export function mug() {
  const [c, g] = canvas(40, 50); const pen = (x, y, w, a, b, tip) => { box(g, x, y, w, 30, a); box(g, x, y, 1, 30, b); poly(g, [[x, y], [x + w, y], [x + w / 2, y - 6]], '#f0cb95'); box(g, x + (w >> 1), y - 5, 1, 2, tip) };
  pen(9, 11, 5, '#2f9e63', '#63c98a', '#1f6b4a'); pen(22, 8, 5, '#3a57c8', '#7d95f0', '#22307c'); box(g, 16, 4, 4, 30, '#ff7a5c'); box(g, 16, 4, 4, 5, '#ffb3c0'); box(g, 16, 9, 4, 2, '#d9dee8');
  box(g, 30, 28, 7, 3, '#eb6f8b'); box(g, 34, 28, 3, 12, '#eb6f8b'); box(g, 30, 38, 7, 3, '#c24f6c'); box(g, 5, 23, 26, 24, '#eb6f8b'); box(g, 5, 23, 4, 24, '#ffa3b5'); box(g, 26, 23, 5, 24, '#c24f6c'); box(g, 5, 23, 26, 2, '#ffd0d9'); g.drawImage(star(5), 11, 28); return outline(c);
}
export function books() { const [c, g] = canvas(66, 37); [[4, 24, 58, '#3a57c8', '#7d95f0', '#2a3f98'], [9, 13, 48, '#ffcf3a', '#fff0a8', '#d98a12'], [6, 2, 50, '#2f9e63', '#7ddb9f', '#1f6b4a']].forEach(([x, y, w, a, b, d]) => { box(g, x, y, w, 11, INK); box(g, x, y + 1, w - 1, 9, a); box(g, x, y + 1, w - 1, 2, b); box(g, x, y + 8, w - 1, 2, d); box(g, x + 6, y + 1, 3, 9, '#fffaf0'); box(g, x + w - 10, y + 1, 3, 9, '#fffaf0') }); return outline(c) }
export function apple() { const [c, g] = canvas(22, 25), disc = (X, Y, R, col) => { for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt((R + .4) ** 2 - y * y)); box(g, X - w, Y + y, w * 2, 1, col) } }; disc(8, 14, 6, '#d8322b'); disc(14, 14, 6, '#b3261f'); box(g, 6, 14, 10, 8, '#d8322b'); box(g, 14, 15, 4, 6, '#b3261f'); box(g, 5, 11, 3, 4, '#ff8f78'); box(g, 10, 3, 2, 7, '#5b3620'); poly(g, [[12, 6], [15, 2], [19, 3], [16, 7]], '#4bb277'); return outline(c) }
export function eraser() { const [c, g] = canvas(28, 14); box(g, 2, 2, 24, 10, '#ffb3c0'); box(g, 2, 2, 24, 2, '#ffd6dd'); box(g, 2, 10, 24, 2, '#e0788e'); box(g, 10, 2, 16, 10, '#3a57c8'); box(g, 10, 2, 16, 2, '#7d95f0'); box(g, 13, 6, 10, 2, '#fffaf0'); return outline(c) }
export function ruler() { const [c, g] = canvas(126, 13); box(g, 2, 2, 122, 9, '#ffd968'); box(g, 2, 2, 122, 1, '#fff0a8'); box(g, 2, 9, 122, 2, '#d98a12'); for (let i = 0; i < 24; i++) box(g, 6 + i * 5, 3, 1, i % 4 ? 2 : 5, '#7a4a12'); return outline(c) }
export function ball() { const [c, g] = canvas(17, 15); poly(g, [[5, 2], [11, 1], [15, 6], [14, 11], [8, 13], [2, 10], [2, 5]], '#fffaf0'); poly(g, [[11, 1], [15, 6], [14, 11], [8, 13], [10, 7]], '#d5dff0'); line(g, 4, 6, 8, 8, '#a9b8d2'); line(g, 8, 8, 7, 11, '#a9b8d2'); return outline(c) }
export function bird(g, x, y, up, col = '#5a3a70') { x = Math.round(x); y = Math.round(y); if (up) { box(g, x - 3, y - 2, 2, 1, col); box(g, x - 1, y - 1, 1, 1, col); box(g, x, y, 1, 1, col); box(g, x + 1, y - 1, 1, 1, col); box(g, x + 2, y - 2, 2, 1, col) } else { box(g, x - 3, y + 1, 1, 1, col); box(g, x - 2, y, 5, 1, col); box(g, x + 3, y + 1, 1, 1, col) } }
