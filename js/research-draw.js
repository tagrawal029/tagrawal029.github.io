import { sprite } from './sprites.js';
import { spring, clamp, ease } from './paper.js';
const url = f => new URL('../art/research/' + f, import.meta.url), load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 };
export const INK = '#1f130c', RAW = ['#ef6a2d', '#e0607e', '#f2a71b'], LITE = ['#ff9a5c', '#ff9db4', '#ffd069'];
export const IN = { w: 146, h: 106 }; // the glass of the monitor
const SCREEN = '#171a45', GRID = '#23275f', LINE = '#23265f', NOISE = ['#e0607e', '#fff3dc', '#8cc7e8', '#ef6a2d', '#9aa0f0'];
export const CODE = [u => -Math.sin(u * Math.PI) * 1.6 + .8, u => Math.sin(u * Math.PI) * 1.6 - .8, u => 1 - 2 * u, u => .9 - Math.abs(Math.sin(u * Math.PI * 2)) * 1.8];
const TILE = { '#fff3dc': ['#ffffff', '#cdbb95'], '#f2a71b': ['#ffd069', '#b56e10'], '#f4a9b8': ['#ffd3dc', '#c26a80'], '#8cc7e8': ['#cdeafa', '#4f8fb8'] };
const MID = [23, 57, 88], AMP = [8, 7, 6]; // middle and size of each wave
const BITS = [[[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], [[0, 0], [1, 1], [2, 0], [0, 2], [2, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]]];

export const box = (g, x, y, w, h, c, r = 1) => { g.fillStyle = INK; g.fillRect(x + r, y, w - 2 * r, h); g.fillRect(x, y + r, w, h - 2 * r); g.fillStyle = c; g.fillRect(x + 1, y + 1, w - 2, h - 2) };
export function tile(g, x, y, w, h, c, code) {
  if (w < 3 || h < 3) { g.fillStyle = INK; g.fillRect(x, y, w, h); return } box(g, x, y, w, h, c); const [a, b] = TILE[c]; g.fillStyle = a; g.fillRect(x + 1, y + 1, w - 2, 1); g.fillRect(x + 1, y + 1, 1, h - 2); g.fillStyle = b; g.fillRect(x + 1, y + h - 2, w - 2, 1); g.fillRect(x + w - 2, y + 1, 1, h - 2);
  if (w < 9 || h < 9) return; g.fillStyle = LINE; let p; const m = y + (h >> 1) - 1, A = (h - 8) / 2; for (let i = 3; i < w - 3; i++) { const q = m + Math.round(CODE[code]((i - 3) / (w - 7)) * A), a = p ?? q; g.fillRect(x + i, Math.min(a, q), 1, Math.abs(a - q) + 2); p = q }
}
let assets; export const ready = () => assets ||= fetch(url('layout.json')).then(r => r.json()).then(async L => ({ L, imgs: await Promise.all(L.tiles.map((_, i) => { const c = sprite('research', 'l' + i); return c.decode().then(() => c) })) }));

export async function signal({ still = false } = {}) {
  const { L, imgs } = await ready(), N = L.tiles.length, S = (k, c) => spring(0, { k, c });
  const tiles = L.tiles.map((d, i) => ({ ...d, i, col: L.codes[d.code], h: d.top - 2, jx: Math.round(hash(i, 1) * 3), jy: Math.round(hash(i, 2) * 7) || 4, chop: S(260, 15), line: S(190, 14), flip: S(150, 13), hop: S(230, 9), back: false }));
  const own = [0, 1, 2].map(r => { const T = tiles.filter(t => t.r === r); return Array.from({ length: IN.w }, (_, x) => (T.find(t => x <= t.x + t.w) || T.at(-1)).i) });
  const specks = Array.from({ length: 46 }, (_, i) => ({ x: 3 + (hash(i, 4) + 1) / 2 * (IN.w - 8), y: MID[i % 3] + hash(i, 5) * 15, s: i % BITS.length, c: NOISE[i % 5], at: .06 + .8 * ((i * 17) % 46) / 46, p: 0 }));
  const o = { tiles, codes: L.codes, v: 0, q: 0,
    set(v) { o.v = v; for (const t of tiles) { const f = t.i / N; t.chop.to = v > 1.1 + f * .78 ? 1 : 0; t.line.to = v > 2.08 + f * .78 ? 1 : 0; t.flip.to = v > 3.08 + f * .84 && !t.back ? 1 : 0 } if (still) { for (const t of tiles) for (const k of ['chop', 'line', 'flip']) t[k].x = t[k].to; for (const s of specks) s.p = v > s.at ? 1 : 0 } },
    step(dt) { for (const t of tiles) for (const k of ['chop', 'line', 'flip', 'hop']) if (!t[k].still) t[k].step(dt); for (const s of specks) { const to = v0() > s.at ? 1 : 0; if (s.p !== to) s.p = clamp(s.p + Math.sign(to - s.p) * dt * 3.4) } },
    hit(x, y) { return tiles.findIndex(t => x >= t.x - 1 && x <= t.x + t.w + 1 && y >= t.base - t.top - 3 && y <= t.base + 4) },
    draw(g, X, Y, t) {
      const q = Math.round(t * 12), n = clamp(1 - o.v / .92), done = o.v > 3.97; g.save(); g.beginPath(); g.rect(X, Y, IN.w, IN.h); g.clip(); g.fillStyle = SCREEN; g.fillRect(X, Y, IN.w, IN.h); g.fillStyle = GRID;
      for (let x = 9; x < IN.w; x += 16) for (let y = 5; y < IN.h; y += 16) { g.fillRect(X + x - 1, Y + y, 3, 1); g.fillRect(X + x, Y + y - 1, 1, 3) }
      if (n > 0) for (let i = 0; i < n * 70; i++) { g.fillStyle = i % 3 ? '#3a3f8e' : '#6a70c8'; g.fillRect(X + (hash(i, q) + 1) / 2 * IN.w | 0, Y + (hash(i, q + 7) + 1) / 2 * IN.h | 0, i % 4 ? 1 : 2, 1) }
      for (const a of tiles) { const k = clamp(a.line.x); if (k > .05 && a.flip.x < .9) { const w = Math.round(a.w * k); g.fillStyle = '#fff3dc'; g.fillRect(X + a.x + (a.w - w >> 1), Y + a.base + 2, w, 2) } }
      for (let r = 0; r < 3; r++) { let p; const run = [];
        for (let x = 0; x < IN.w; x++) { if (tiles[own[r][x]].chop.x > .35) { p = undefined; continue } const w = Math.sin(x * .125 - t * 3.6 + r * 2) * .72 + Math.sin(x * .06 - t * 1.9 + r * 4) * .5, y = Math.round(MID[r] + w * AMP[r] + (n ? hash(x >> 1, q + r * 31) * 12 * n : 0)), a = p ?? y; run.push([x, Math.min(a, y) - 1, Math.abs(a - y) + 3]); p = y }
        g.fillStyle = INK; for (const [x, y, h] of run) g.fillRect(X + x - 1, Y + y - 1, 3, h + 2); g.fillStyle = RAW[r]; for (const [x, y, h] of run) g.fillRect(X + x, Y + y, 1, h); g.fillStyle = LITE[r]; for (const [x, y] of run) g.fillRect(X + x, Y + y, 1, 1) }
      for (const a of tiles) {
        const c = a.chop.x, k = clamp(a.line.x, 0, 1.15), f = a.flip.x; if (c <= .35) continue; const hop = Math.round(a.hop.x + (done && !still ? ripple(a.i, t) : 0)), base = Y + a.base + hop;
        if (f < .5) { const s = Math.min(1.18, (c - .35) / .65), w = Math.max(3, Math.round(a.w * (c > 1 ? 1 + (c - 1) * .5 : s))), h = Math.max(2, Math.round(a.h * s * Math.cos(clamp(f) * Math.PI))), x = X + a.x + Math.round((a.w - w) / 2 + a.jx * (1 - k)), y = base - 1 - Math.round((a.h - h) / 2 * (f > .01 ? 0 : 1)) - h + Math.round(a.jy * (1 - k) + (n ? hash(a.i, q) * n : 0)); tile(g, x, y, w, h, a.col, a.code) }
        else { const im = imgs[a.i], s = f < 1 ? Math.sin((f - .5) * Math.PI) : 1 + (f - 1) * .8, h = Math.max(1, Math.round(im.height * s)), foot = Math.round((im.height - 2 - a.top) * s); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, im.width, im.height, X + a.x - 2, base + foot - h, im.width, h) }
      }
      for (const s of specks) { const x = X + Math.round(s.x + (s.p ? 0 : hash(s.x, q >> 1) * 1.5)), y = Y + Math.round(s.y + (s.p ? 0 : hash(s.y, q >> 1) * 1.5)); if (!s.p) { g.fillStyle = INK; for (const [a, b] of BITS[s.s]) g.fillRect(x + a - 1, y + b - 1, 3, 3); g.fillStyle = s.c; for (const [a, b] of BITS[s.s]) g.fillRect(x + a, y + b, 1, 1) } else if (s.p < 1) { const d = 1 + Math.round(s.p * 4); g.fillStyle = s.p < .4 ? '#ffffff' : s.c; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(x + 1 + a * d, y + 1 + b * d, 1, 1) } }
      if (done && !still) for (let i = 0; i < 5; i++) { const life = (q + i * 7) % 35, k = q + i * 7 - life; if (life > 5) continue; const x = X + 6 + (hash(i, k) + 1) / 2 * (IN.w - 12) | 0, y = Y + [4, 42, 74, 101][Math.abs(hash(i, k + 1)) * 4 | 0], d = [1, 2, 3, 2, 1, 0][life]; g.fillStyle = '#fff3dc'; g.fillRect(x - d, y, 2 * d + 1, 1); g.fillRect(x, y - d, 1, 2 * d + 1) }
      g.restore();
    } };
  const v0 = () => o.v, ripple = (i, t) => { const p = (t * .8) % 4.4 * 6 - i; return p > 0 && p < 3 ? -Math.sin(p / 3 * Math.PI) * 3 : 0 }; return o;
}
export function monitor(g, x, y) { const w = IN.w + 10, h = IN.h + 17; box(g, x, y, w, h, '#d8c7a4', 2); g.fillStyle = '#fff3dc'; g.fillRect(x + 2, y + 1, w - 4, 2); g.fillRect(x + 1, y + 2, 2, h - 4); g.fillStyle = '#a8936a'; g.fillRect(x + 2, y + h - 3, w - 4, 2); g.fillRect(x + w - 3, y + 2, 2, h - 4); g.fillStyle = INK; g.fillRect(x + 4, y + 4, IN.w + 2, IN.h + 2); g.fillStyle = '#8f7a54'; for (let i = 0; i < 5; i++) g.fillRect(x + 10 + i * 4, y + h - 9, 2, 5) }
export function lamps(g, x, y, v) { const on = Math.floor(v + .06); for (let i = 0; i < 4; i++) { const X = x + IN.w - 38 + i * 10, Y = y + IN.h + 8; g.fillStyle = INK; g.fillRect(X, Y, 7, 6); g.fillStyle = i < on ? '#f2a71b' : '#5a4c38'; g.fillRect(X + 1, Y + 1, 5, 4); if (i < on) { g.fillStyle = '#fff3dc'; g.fillRect(X + 1, Y + 1, 2, 1) } } }
