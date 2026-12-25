import { h, scope, reduced, clamp, lerp } from './util.js';

const W = 900, H = 560, WIN = [250, 180];
const SPOTS = [[232, 168], [676, 214], [468, 424]];

/* ---------- land: value noise, light from the north west, tree crowns; heat uses the same ground ---------- */
let art = null;
function build() {
  if (art) return art;
  let seed = 31; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const grid = Float32Array.from({ length: 4096 }, rnd), cell = (x, y) => grid[(x & 63) + (y & 63) * 64];
  const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(cell(xi, yi), cell(xi + 1, yi), u), lerp(cell(xi, yi + 1), cell(xi + 1, yi + 1), u), v); };
  const land = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const m = noise(x * 0.0052 + 9, y * 0.0074 + x * 0.002 + 3) * 2 - 1, r = 1 - Math.sqrt(m * m + 0.012); land[y * W + x] = r * r * 74 + noise(x * 0.016, y * 0.016) * 26 + noise(x * 0.06, y * 0.06) * 4; }
  const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, day = make(), heat = make(), a = day.getContext('2d'), b = heat.getContext('2d'), A = a.createImageData(W, H), B = b.createImageData(W, H);
  const lite = new Float32Array(W * H), temp = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = land[y * W + Math.min(W - 1, x + 1)] - land[y * W + Math.max(0, x - 1)], dy = land[Math.min(H - 1, y + 1) * W + x] - land[Math.max(0, y - 1) * W + x];
    lite[i] = 0.5 + 0.42 * Math.tanh((dx * 0.62 + dy * 0.5) * 0.5) + (noise(x * 0.35, y * 0.35) - 0.5) * 0.05; temp[i] = 0.16 + lite[i] * 0.2 + (noise(x * 0.03 + 20, y * 0.03) - 0.5) * 0.1;
  }
  for (let n = 0; n < 13000; n++) {
    const x = rnd() * W, y = rnd() * H, hgt = land[(y | 0) * W + (x | 0)]; if (noise(x * 0.017 + 40, y * 0.017 + 7) + (60 - hgt) * 0.004 < 0.38 + rnd() * 0.2) continue;
    const r = 2 + rnd() * 2.6, tone = (rnd() - 0.5) * 0.1;
    for (let j = -5; j <= 6; j++) for (let k = -5; k <= 6; k++) {
      const px = (x | 0) + k, py = (y | 0) + j; if (px < 0 || py < 0 || px >= W || py >= H) continue; const i = py * W + px, d = Math.hypot(k, j) / r, sh = Math.hypot(k - 2, j - 2) / r;
      if (d <= 1) { lite[i] = clamp(0.3 + tone - (k + j) * 0.045); temp[i] = 0.11 + tone * 0.4 + (1 - d) * 0.03; } else if (sh <= 1) lite[i] *= 0.82;
    }
  }
  for (const [sx, sy] of SPOTS) for (let y = sy - 90; y < sy + 90; y++) for (let x = sx - 90; x < sx + 90; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const q = Math.hypot((x - sx) * (1 + noise(x * 0.05, y * 0.05) * 0.5), y - sy); temp[y * W + x] += 0.8 * Math.exp(-q * q / 170) + 0.2 * Math.exp(-q * q / 1500); }
  const mix = (s, t) => { t = clamp(t) * (s.length - 1); const i = Math.min(s.length - 2, Math.floor(t)), f = t - i; return s[i].map((v, k) => v + (s[i + 1][k] - v) * f); };
  const DAY = [[30, 44, 38], [56, 76, 58], [98, 113, 80], [146, 151, 108], [188, 184, 142]], IRON = [[10, 8, 30], [58, 16, 92], [148, 30, 92], [222, 82, 36], [250, 176, 52], [255, 246, 204]];
  for (let i = 0; i < W * H; i++) { const p = mix(DAY, lite[i]), q = mix(IRON, temp[i]); for (let k = 0; k < 3; k++) { A.data[i * 4 + k] = p[k]; B.data[i * 4 + k] = q[k]; } A.data[i * 4 + 3] = B.data[i * 4 + 3] = 255; }
  a.putImageData(A, 0, 0); b.putImageData(B, 0, 0); art = { day, heat }; return art;
}

export function mount(el) {
  const c = scope(), canvas = h('canvas'), g = canvas.getContext('2d');
  const view = h('div', { class: 'kit-thermal-view', tabindex: 0, role: 'group', 'aria-label': 'Aerial view of a forest. Use the arrow keys to move the thermal view.' }, canvas);
  const say = h('p', { class: 'kit-thermal-say', 'aria-live': 'off' }), all = h('button', { type: 'button', 'aria-pressed': 'false' }, 'Show it all in thermal');
  const root = h('div', { class: 'kit-thermal' }, view, h('div', { class: 'kit-thermal-bar' }, say, all), h('p', { class: 'kit-thermal-fine' }, 'Illustration, not real drone data. Move the thermal view over the forest to look for heat.'));
  el.append(root);
  let auto = true, full = 0, fullTo = 0, x = 120, y = SPOTS[0][1], tx = x, ty = y, found = new Map(), dwell = 0, clock = 0, crop = [0, 0, W, H], keys = new Set(), dirty = true, rest = 0;
  const win = () => { const k = Math.min(1, crop[2] / 620); return [WIN[0] * k, WIN[1] * k]; };
  const names = ['Nothing hot yet', 'One hot spot found', 'Two hot spots found', 'All three hot spots found'];
  const tell = () => { const t = names[found.size]; if (say.textContent !== t) say.textContent = t; };
  function mine() { if (auto) { auto = false; found.clear(); say.setAttribute('aria-live', 'polite'); tell(); } rest = 0; }

  function size() {
    const w = view.clientWidth, hh = view.clientHeight; if (!w) return; const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr);
    const want = w / hh; crop = want > W / H ? [0, (H - W / want) / 2, W, W / want] : [(W - H * want) / 2, 0, H * want, H]; dirty = true; draw();
  }
  function draw() {
    const { day, heat } = build(), k = canvas.width / crop[2], [ww, wh] = win(), dpr = canvas.width / (view.clientWidth || 1);
    g.setTransform(k, 0, 0, k, -crop[0] * k, -crop[1] * k); g.imageSmoothingQuality = 'high'; g.drawImage(day, 0, 0);
    const L = x - ww / 2, T = y - wh / 2;
    if (full > 0.01) { g.globalAlpha = full; g.drawImage(heat, 0, 0); g.globalAlpha = 1; }
    if (full < 0.99) {
      g.save(); g.beginPath(); g.rect(L, T, ww, wh); g.clip(); g.drawImage(heat, 0, 0); g.restore();
      g.globalAlpha = 1 - full; g.lineWidth = (1.5 * dpr) / k; g.strokeStyle = '#fff'; g.strokeRect(L, T, ww, wh); g.globalAlpha = 1;
    }
    if (full < 0.99) for (const i of found.keys()) { const [sx, sy] = SPOTS[i]; g.save(); g.beginPath(); g.rect(sx - 34, sy - 34, 68, 68); g.clip(); g.drawImage(heat, 0, 0); g.restore(); }
    g.font = `600 ${(14 * dpr) / k}px ${getComputedStyle(root).fontFamily}`; g.textBaseline = 'middle';
    for (const [i, at] of found) {
      const [sx, sy] = SPOTS[i], p = reduced.matches ? 1 : clamp((clock - at) / 0.22), r = 34 + (1 - p) * 18, q = 11; g.globalAlpha = p;
      for (const [col, lw] of [['rgba(10,8,20,.6)', 5], ['#fff', 2.25]]) { g.strokeStyle = col; g.lineWidth = (lw * dpr) / k; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(sx + a * r, sy + b * (r - q)); g.lineTo(sx + a * r, sy + b * r); g.lineTo(sx + a * (r - q), sy + b * r); } g.stroke(); }
      const tw = g.measureText('Hot spot').width, pad = (7 * dpr) / k, th = (24 * dpr) / k; g.fillStyle = 'rgba(14,14,20,.86)'; g.fillRect(sx - tw / 2 - pad, sy + r + pad, tw + pad * 2, th); g.fillStyle = '#fff'; g.fillText('Hot spot', sx - tw / 2, sy + r + pad + th / 2 + dpr / k); g.globalAlpha = 1;
    }
  }
  const place = (px, py) => { const [ww, wh] = win(); tx = clamp(px, crop[0] + ww * 0.3, crop[0] + crop[2] - ww * 0.3); ty = clamp(py, crop[1] + wh * 0.3, crop[1] + crop[3] - wh * 0.3); };
  const aim = (e) => { const r = canvas.getBoundingClientRect(); mine(); place(crop[0] + ((e.clientX - r.left) / r.width) * crop[2], crop[1] + ((e.clientY - r.top) / r.height) * crop[3]); };
  c.on(view, 'pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) aim(e); }); c.on(view, 'click', aim);
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  c.on(view, 'keydown', (e) => { if (!DIR[e.key]) return; e.preventDefault(); mine(); keys.add(e.key); place(tx + DIR[e.key][0] * 14, ty + DIR[e.key][1] * 14); }); c.on(view, 'keyup', (e) => keys.delete(e.key)); c.on(view, 'blur', () => keys.clear());
  c.on(all, 'click', () => { fullTo = fullTo ? 0 : 1; all.setAttribute('aria-pressed', !!fullTo); all.textContent = fullTo ? 'Back to daylight' : 'Show it all in thermal'; if (fullTo) { auto = false; SPOTS.forEach((_, i) => { if (!found.has(i)) found.set(i, clock); }); tell(); } else { found.clear(); tell(); } dirty = true; });
  const LANES = () => { const a = crop[0] + 70, b = crop[0] + crop[2] - 70; return [[a, 178], [b, 196], [b, 414], [a, 424]]; }; let leg = 1;
  c.loop(view, (dt) => {
    clock += dt;
    if (auto && !reduced.matches) {
      const P = LANES(), [gx, gy] = P[leg % 4], dx = gx - tx, dy = gy - ty, d = Math.hypot(dx, dy), v = 105 * dt;
      if (rest > 0) { rest -= dt; if (rest <= 0) { found.clear(); tell(); } } else if (d < v) { leg++; if (leg % 4 === 0 && found.size === 3) rest = 3; } else { tx += (dx / d) * v; ty += (dy / d) * v; }
    } else if (keys.size) for (const q of keys) place(tx + DIR[q][0] * 260 * dt, ty + DIR[q][1] * 260 * dt);
    const e = reduced.matches ? 1 : 1 - Math.exp(-dt * 11), ox = x, oy = y, of = full; x = lerp(x, tx, e); y = lerp(y, ty, e); full = Math.abs(fullTo - full) < 0.005 ? fullTo : lerp(full, fullTo, reduced.matches ? 1 : 1 - Math.exp(-dt * 7));
    const [ww, wh] = win(), i = SPOTS.findIndex(([sx, sy], k) => !found.has(k) && Math.abs(sx - x) < ww * 0.38 && Math.abs(sy - y) < wh * 0.38);
    if (i >= 0) { dwell += dt; if (dwell > 0.25) { found.set(i, clock); dwell = 0; tell(); } } else dwell = 0;
    const fresh = [...found.values()].some((t) => clock - t < 0.3);
    if (dirty || fresh || Math.abs(ox - x) > 0.02 || Math.abs(oy - y) > 0.02 || of !== full) { draw(); dirty = false; }
  });
  if (reduced.matches) { x = tx = SPOTS[1][0]; y = ty = SPOTS[1][1]; found.set(1, 0); }
  tell(); c.size(view, size); size();
  c.add(() => root.remove());
  return { destroy: c.destroy };
}
