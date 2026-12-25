export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const INK = '#1f130c';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const cache = new Map();
const rgb = c => { let v = cache.get(c); if (!v) { const n = parseInt(c.slice(1), 16); cache.set(c, v = (255 << 24 | (n & 255) << 16 | (n & 65280) | n >> 16) >>> 0); } return v; };
const mix = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'); }).join('');
const ramps = new Map();
export const ramp = c => { if (Array.isArray(c)) return c; let r = ramps.get(c); if (!r) ramps.set(c, r = [mix(c, .28), c, mix(c, -.28)]); return r; };
const points = p => typeof p === 'string' ? p.trim().split(/[\s,]+/).map(Number).reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []) : p;
export const turn = (p, deg, [cx, cy]) => { const a = deg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a); return points(p).map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };

export class Px {
  constructor(w, h) { this.size(w, h); }
  size(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); this.ox = this.oy = 0; }
  clear(c) { this.d.fill(c ? rgb(c) : 0); return this; }
  at(x, y) { this.ox = Math.round(x); this.oy = Math.round(y); return this; }
  dot(x, y, c) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = rgb(c); return this; }
  rect(x, y, w, h, c) { const v = rgb(c); x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.d[j * this.w + i] = v; return this; }
  poly(p, colour, o = {}) {
    p = points(p); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; const w = Math.ceil(x1) - x0 + 2, h = Math.ceil(y1) - y0 + 2, m = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) {
      const y = y0 + j + .5, xs = [];
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - .5); x <= Math.floor(xs[i + 1] - .5); x++) if (x - x0 >= 0 && x - x0 < w) m[j * w + x - x0] = 1;
    }
    return this.mask(m, w, h, x0, y0, colour, o);
  }
  disc(cx, cy, r, colour, o = {}) {
    const x0 = Math.floor(cx - r) - 1, y0 = Math.floor(cy - r) - 1, w = Math.ceil(r * 2) + 4, m = new Uint8Array(w * w);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) if ((x0 + i + .5 - cx) ** 2 + (y0 + j + .5 - cy) ** 2 <= r * r) m[j * w + i] = 1;
    return this.mask(m, w, w, x0, y0, colour, o);
  }
  line(p, r, colour, o = {}) {
    p = points(p); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0 - r) - 2; y0 = Math.floor(y0 - r) - 2; const w = Math.ceil(x1 + r) - x0 + 3, h = Math.ceil(y1 + r) - y0 + 3, m = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + i + .5, y = y0 + j + .5;
      for (let k = 0; k + 1 < p.length; k++) { const [ax, ay] = p[k], dx = p[k + 1][0] - ax, dy = p[k + 1][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); if ((x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 <= r * r) { m[j * w + i] = 1; break; } }
    }
    return this.mask(m, w, h, x0, y0, colour, o);
  }
  mask(m, w, h, x0, y0, colour, { edge = INK, flat = false, tex } = {}) {
    const on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && m[j * w + i], [hi, mid, lo] = ramp(colour).map(rgb), e = edge && rgb(edge);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + i + this.ox, y = y0 + j + this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      if (on(i, j)) {
        let tone = 1;
        if (!flat) { if (!on(i + 1, j) || !on(i, j + 1) || (!on(i + 2, j + 1) || !on(i + 1, j + 2)) && (x + y) % 2 || !on(i, j + 2)) tone = 2; else if (!on(i - 1, j) || !on(i, j - 1)) tone = 0; }
        const t = tex && tex(x0 + i, y0 + j, tone);
        this.d[y * this.w + x] = t ? rgb(t) : [hi, mid, lo][tone];
      } else if (e && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) this.d[y * this.w + x] = e;
    }
    return this;
  }
  rows(x, y, rows, key, flip = false) { rows.forEach((r, j) => [...r].forEach((c, i) => key[c] && this.dot(x + (flip ? r.length - 1 - i : i), y + j, key[c]))); return this; }
  text(x, y, s, c, o = {}) { // 3 x 5 letters; o.up writes from bottom to top
    let k = 0; for (const ch of s.toUpperCase()) { const g = FONT[ch]; if (!g) { k += 2; continue; } const w = g[0].length; g.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') o.up ? this.dot(x + j, y - k - i, c) : this.dot(x + k + i, y + j, c); })); k += w + 1; } return this;
  }
}
export const textWidth = s => [...s.toUpperCase()].reduce((a, c) => a + (FONT[c] ? FONT[c][0].length + 1 : 2), -1);
const F = 'A 010101111101101 B 110101110101110 C 011100100100011 D 110101101101110 E 111100110100111 F 111100110100100 G 011100101101011 H 101101111101101 I 111010010010111 J 001001001101010 K 101101110101101 L 100100100100111 N 110101101101101 O 010101101101010 P 110101110100100 Q 010101101110011 R 110101110101101 S 011100010001110 T 111010010010010 U 101101101101111 V 101101101101010 X 101101010101101 Y 101101010010010 Z 111001010100111 ? 110001010000010 ! 010010010000010'.split(' ');
const FONT = { M: ['10001', '11011', '10101', '10001', '10001'], W: ['10001', '10001', '10101', '11011', '10001'], '.': ['0', '0', '0', '0', '1'], ',': ['0', '0', '0', '1', '1'], "'": ['1', '1', '0', '0', '0'] };
for (let i = 0; i < F.length; i += 2) FONT[F[i]] = F[i + 1].match(/.../g);

/* A canvas on the shared grid: one art pixel is 4 CSS pixels, or 2 on phones.
   draw(px, state) paints a frame; state = { w, h, cx, t, dt, pop }. It runs at 12 frames a second, only while on screen.
   `still` scenes repaint only when stage.paint() is called. */
export const cell = () => innerWidth < 760 ? 2 : 4;
const fitCell = (width, need) => { const top = cell(); return [4, 3, 2, 1.5].find(k => k <= top && width / k >= need) || 1.5; };
export function stage(el, { h, label, draw, still = false, need = 0, onpop }) {
  const c = document.createElement('canvas'); c.className = 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); el.prepend(c);
  const g = c.getContext('2d'), px = new Px(1, 1), s = { w: 1, h, cx: 0, t: 0, dt: 0, pop: calm ? 1 : 0, px, canvas: c };
  let img, on = false, last = 0, timer = 0, seen = calm;
  const paint = () => { px.at(0, 0); draw(px, s); new Uint32Array(img.data.buffer).set(px.d); g.putImageData(img, 0, 0); };
  const fit = () => {
    const k = fitCell(el.clientWidth, need), w = Math.max(1, Math.floor(el.clientWidth / k)); if (w === s.w && k === s.k) return;
    s.w = c.width = w; c.height = h; s.k = k; s.cx = Math.round(w / 2); c.style.width = w * k + 'px'; c.style.height = h * k + 'px'; px.size(w, h); img = g.createImageData(w, h); paint();
  };
  const tick = now => {
    if (!on) return; timer = requestAnimationFrame(tick);
    if (now - last < 80) return; s.dt = Math.min(.2, (now - last) / 1000); last = now; s.t += s.dt;
    if (seen && s.pop < 1) s.pop = Math.min(1, s.pop + s.dt * 1.6);
    if (!still || s.busy || s.pop < 1) paint();
  };
  new IntersectionObserver(es => { const e = es.at(-1); if (e.intersectionRatio > .3 && !seen) { seen = true; onpop?.(); } if (e.isIntersecting && !on && !calm) { on = true; last = performance.now(); timer = requestAnimationFrame(tick); } else if (!e.isIntersecting) { on = false; cancelAnimationFrame(timer); } }, { threshold: [0, .31] }).observe(c);
  new ResizeObserver(fit).observe(el); fit();
  s.paint = paint; s.from = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) / s.k, (e.clientY - b.top) / s.k]; };
  return s;
}
export const rise = (pop, h, delay = 0) => { const t = clamp((pop - delay) / (1 - .5) , 0, 1); return Math.round(h * (1 - (1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2))); };
export function title(el, glyphs, words, { size = 34, colour = '#231a1c', lines, split = false }) {
  const h1 = el, text = words; h1.setAttribute('aria-label', text);
  const build = () => {
    const k = cell(), rows = ((k === 2 || split) && lines) || [text], wide = z => Math.max(...rows.map(l => [...l].reduce((x, ch) => x + (ch === ' ' ? 34 * z / 100 : Math.round((glyphs[ch][0] + 3) * z / 100) + 2), 5)));
    let size2 = k === 2 ? Math.round(size * 1.45) : size; while (size2 > 10 && wide(size2) * k > h1.clientWidth) size2--;
    const sc = size2 / 100;
    let W = 0; const placed = []; rows.forEach((line, r) => { let x = 2; for (const ch of line) { if (ch === ' ') { x += 34 * sc; continue; } const [w, d] = glyphs[ch]; placed.push([d, Math.round(x), 4 + r * Math.round(size2 * 1.28)]); x += Math.round((w + 3) * sc) + 2; } W = Math.max(W, x + 3); });
    const H = Math.round(size2 * 1.28) * rows.length + 8, c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = H; c.className = 'px'; c.style.width = c.width * k + 'px'; c.style.height = H * k + 'px';
    const px = new Px(c.width, H).clear(), [hi, mid, lo] = ramp(colour);
    for (const [d, ox, oy] of placed) {
      const t = document.createElement('canvas'); t.width = c.width; t.height = H; const g = t.getContext('2d'); g.translate(ox, oy); g.scale(sc, sc); g.fill(new Path2D(d));
      const a = g.getImageData(0, 0, t.width, H).data, m = new Uint8Array(t.width * H); for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] > 120 ? 1 : 0;
      for (let q = 3; q; q--) for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % t.width + q, y = (i / t.width | 0) + q; if (x < t.width && y < H && q < 3) px.dot(x, y, INK); }
      px.mask(m, t.width, H, 0, 0, [hi, mid, lo]);
    }
    const im = c.getContext('2d').createImageData(c.width, H); new Uint32Array(im.data.buffer).set(px.d); c.getContext('2d').putImageData(im, 0, 0); h1.replaceChildren(c);
  };
  let was = ''; const go = () => { const now = cell() + ' ' + h1.clientWidth; if (was !== now) { was = now; build(); } }; go(); addEventListener('resize', go);
}
