import { sprite } from '../sprites.js';
import { stage, world, wideView, clock, spring, onArrive, reduced, clamp, lerp, PX } from '../paper.js';
const ZK = 2.42, FAR = 21, SEG = .62; // the kart's depth, how far things stand, their spacing
const SIZES = { phone: [640, 680], mid: [1000, 700], wide: [800, 700] }, small = matchMedia('(max-width:700px)');
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) };
const cell = (a, b) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pack = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
const shade = (a, b, k = .85) => Array.from({ length: 7 }, (_, i) => pack(rgb(a).map((v, j) => Math.round(lerp(v, rgb(b)[j], i / 6 * k)))));
const GRASS = [shade('#227a5f', '#38276a'), shade('#1a6350', '#38276a')], BLADE = shade('#3b9a72', '#38276a'), ROAD = [shade('#5d5583', '#4a3578'), shade('#544c78', '#4a3578')], GRIT = shade('#474069', '#4a3578'), CURB = [shade('#ef6a2d', '#7a4488'), shade('#fff3dc', '#8a6098')], CURBMID = shade('#f7af85', '#82528f'), DASH = shade('#ffd98a', '#7a5a90'), EDGE = shade('#2a2144', '#38276a');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SKY = ['#241a52', '#33236a', '#4c2f7e', '#743a86', '#a4467f', '#d25f6e', '#f0885c'].map(rgb).map(pack), ANG = 6, LEAN = 7;
export function paintSky(g, W, H, H0, mx, my, r = 62) { const im = g.createImageData(W, H), D = new Uint32Array(im.data.buffer); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const glow = Math.max(0, 1 - Math.hypot(x - mx, y - my) / r) * 1.7 * clamp(y / 6), v = clamp((y / (H0 + 8)) ** 1.25 * 6.2 + glow * (y < H0 ? 1 : 0), 0, 5.99), i = Math.floor(v), f = clamp((v - i - .35) / .3); D[y * W + x] = SKY[i + (f * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)] } g.putImageData(im, 0, 0) }
export function ridge(W, n, base, amp, [light, body, low], { bump, trees } = {}) {
  const H = 70, c = document.createElement('canvas'), g = c.getContext('2d'), top = []; c.width = W + 80; c.height = H;
  for (let x = 0; x < c.width; x++) { const u = x - (bump?.[0] ?? W / 2) - 40; top.push(H - Math.round(base + amp * (Math.sin(u * .031 + n) * .6 + Math.sin(u * .083 + n * 2.3) * .3 + Math.sin(u * .21 + n * 4) * .12) + (bump ? bump[1] * Math.exp(-((u / bump[2]) ** 2)) : 0))) }
  if (trees) for (let x = 6; x < c.width - 6; x += 5 + Math.floor(hash(x + n) * 13)) { const h = 5 + Math.floor(hash(x * 3 + n) * 9), y = top[x] + 2; g.fillStyle = trees; g.fillRect(x, y - h, 1, h); if (hash(x * 7) > .45) for (let k = 0; k < h - 1; k++) { const w = Math.ceil((k % 4 + k * .4) * .55); g.fillRect(x - w, y - h + k, w * 2 + 1, 1) } else { g.fillRect(x - 2, y - h + 2, 2, 1); g.fillRect(x - 3, y - h, 1, 2); g.fillRect(x + 1, y - h + 4, 2, 1); g.fillRect(x + 3, y - h + 1, 1, 3) } }
  for (let x = 0; x < c.width; x++) { g.fillStyle = body; g.fillRect(x, top[x], 1, H); g.fillStyle = light; g.fillRect(x, top[x], 1, 1); g.fillStyle = low; for (let y = H - 8; y < H; y++) if ((y - H + 9) * 1.8 > BAYER[(y & 3) * 4 + (x & 3)]) g.fillRect(x, y, 1, 1) }
  return c;
}
export const FARHILL = ['#a4608f', '#743f86', '#8f4d88'], MIDHILL = ['#6d4a94', '#4a2f74', '#5f3c80'], NEARHILL = ['#4a3680', '#33235f', '#38276a'];

export async function mount(root) {
  const el = root.querySelector('.hallowand-stage'), say = root.querySelector('[data-say]'), btn = root.querySelector('[data-boost]'), range = root.querySelector('[data-tilt]');
  let mode = '', SW, SH, CX, HY, CAM, RW, PY, W, H, ox = 0, oy = 0, H0, live = false, img, buf, under, stars = [], strips = [], view; const wide = () => mode === 'wide', pick = () => wideView.matches ? 'wide' : small.matches ? 'phone' : 'mid', layers = [];
  const base = new URL('../../art/hallowand/', import.meta.url), man = await fetch(new URL('sprites.json', base)).then(r => r.json());
  const st = await stage(el, 'hallowand', { w: SIZES[pick()][0], h: SIZES[pick()][1] });
  const layer = () => { const c = document.createElement('canvas'); c.className = 'hallowand-cv'; el.append(c); layers.push(c); return c.getContext('2d', { willReadFrequently: true }) };
  const skyG = layer(), moon = st.sprite('moon', {}), hills = st.sprite('hills', {}), g = layer();
  const house = sprite('hallowand', 'house'); await house.decode().catch(() => { });
  const pic = {}; await Promise.all(['pumpkin', 'pumpkin2', 'pile', 'grave', 'tree', 'lamp'].map(async id => { const i = sprite('hallowand', id); await i.decode().catch(() => { }); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0); pic[id] = { m: man[id], w: c.width, h: c.height, d: new Uint32Array(q.getImageData(0, 0, c.width, c.height).data.buffer), at: {} } }));
  const LIT = pack(rgb('#ffe08a')), DIM = pack(rgb('#ffb84a'));
  function sized(id, w, dim) {
    const p = pic[id], key = w + (dim ? 'd' : ''); if (p.at[key]) return p.at[key];
    const h = Math.max(1, Math.round(p.h * w / p.w)), c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h), D = new Uint32Array(im.data.buffer), k = p.w / w, seen = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { seen.clear(); let n = 0, on = 0, best = 0, bw = 0; const y1 = Math.min(p.h, Math.max(Math.floor(y * k) + 1, Math.floor((y + 1) * k))), x1 = Math.min(p.w, Math.max(Math.floor(x * k) + 1, Math.floor((x + 1) * k))); for (let v = Math.floor(y * k); v < y1; v++) for (let u = Math.floor(x * k); u < x1; u++) { n++; const px = p.d[v * p.w + u]; if (px >>> 24 < 128) continue; on++; const lum = (px & 255) + (px >> 8 & 255) + (px >> 16 & 255), a = (seen.get(px) || 0) + (px === LIT ? 1.9 : lum < 110 && k > 1.4 ? .45 : 1); seen.set(px, a); if (a > bw) { bw = a; best = px } } if (on >= n * .42) D[y * w + x] = dim && best === LIT ? DIM : best }
    q.putImageData(im, 0, 0); return p.at[key] = c;
  }

  const bats = (small.matches ? [[90, 120], [250, 62], [560, 176]] : [[130, 130], [330, 66], [560, 150], [900, 70]]).map(([x, y], i) => ({ x, y, i, f: [0, 1, 2].map(k => st.sprite('bat' + k, {})) }));
  const flames = [0, 1].map(() => [0, 1].map(i => st.sprite('flame' + i, {}).show(false)));
  const set = (names, o = {}) => { let on = -1; const s = names.map(n => st.sprite(n, o).show(false)); return { at(i, v) { if (i !== on) { s[on]?.show(false); s[i].show(true); on = i } s[i].set(v); return s[i] }, hide() { s[on]?.show(false); on = -1 } } };
  const five = [0, 1, 2, 3, 4], wheels = [0, 1].map(() => set(['wheel0', 'wheel1'])), scarf = set(['scarf0', 'scarf1']), ghost = set(['back', 'look', 'cheer'].flatMap(n => five.map(i => n + i))), kart = set(five.map(i => 'kart' + i));
  const fx = layer(), hands = set([0, 1].flatMap(p => Array.from({ length: 11 }, (_, i) => `phone${p}${i}`)));
  const read = document.createElement('p'); read.className = 'hallowand-read'; read.setAttribute('aria-hidden', 'true'); read.innerHTML = '<b>tilt</b> <span>0.00</span>'; const pop = document.createElement('p'); pop.className = 'hallowand-pop'; pop.setAttribute('aria-hidden', 'true'); pop.hidden = true; el.after(read); el.append(pop); const num = read.lastChild;
  const tilt = spring(0, { k: 190, c: 17 }), lean = spring(0, { k: 95, c: 8 }), nod = spring(0, { k: 60, c: 5 }), px = spring(0, { k: 26, c: 8.5 }), hop = spring(0, { k: 260, c: 13 }), shake = spring(0, { k: 900, c: 13 });
  let s = 3, speed = 2.4, want = 2.4, boost = 0, held = false, touched = false, demo = false, rest = 0, q = 0, look = 0, cheer = 0, squashed = new Set(), count = 0, lastSay = -9, now = 0, kx = 0, popT = 0, bits = [];
  const bend = d => 1.15 * Math.sin(d * .055) + .75 * Math.sin(d * .021 + 1.4); // how hard the road curves at distance d
  const items = i => { // what stands beside (or on) stretch i. x is in half road widths
    const h = hash(i), o = [];
    if (i % 5 === 0) o.push({ id: 'tree', x: (hash(i + 9) > .5 ? 1 : -1) * (2.5 + h * .9), s: 1 });
    if (i % 2) { const side = h > .5 ? 1 : -1, k = hash(i + 40); o.push(k < .28 ? { id: 'pile', x: side * (1.75 + h * .3), s: .92 } : k < .64 ? { id: h > .4 ? 'pumpkin' : 'pumpkin2', x: side * (1.5 + k * .5), s: .8 + k * .2 } : { id: 'grave', x: side * (1.75 + k * .5), s: .9 }) }
    if (i % 11 === 3) o.push({ id: 'lamp', x: (i % 2 ? -1 : 1) * 1.4, s: 1 });
    if (i % 9 === 6 && i > 16) o.push({ id: h > .5 ? 'pumpkin' : 'pumpkin2', x: (hash(i + 77) - .5) * 1.25, s: .62, road: true });
    if (wide()) { // the wide field needs more to look at, further from the road
      const a = hash(i + 200), b = hash(i + 300); if (i % 3 === 0) o.push({ id: b > .62 ? 'tree' : b > .24 ? 'grave' : 'pile', x: (a > .5 ? 1 : -1) * (2.6 + b * 4.2), s: 1 }); if (i % 3 === 1) o.push({ id: a > .7 ? 'pumpkin' : a > .5 ? 'tree' : 'grave', x: (b > .5 ? 1 : -1) * (3 + a * 4), s: .9 });
    }
    return o;
  };
  function lay() {
    root.style.setProperty('--px', st.u * PX + 'px');
    if (pick() !== mode) { mode = pick(); [st.w, st.h] = SIZES[mode]; el.style.setProperty('--ar', `${st.w}/${st.h}`); st.fit(); return }
    [SW, SH] = SIZES[mode]; CX = SW / 2; const big = wide() && view?.W, a = [W, H, ox, oy, mode] + ''; if (wide() && !big) return;
    [W, H, ox, oy] = big ? [view.W, view.H, view.ox, view.oy] : [SW / PX, SH / PX, 0, 0]; if (a === [W, H, ox, oy, mode] + '') return;
    if (big) { const hand = H - 38, kartY = hand - 30; H0 = Math.max(Math.round(H * .41), kartY - 94) - oy; HY = H0 * PX; PY = (hand - oy) * PX; CAM = (kartY - oy - H0) * PX * ZK; RW = 860 } else { HY = 300; H0 = 75; CAM = 400; RW = 590; PY = SH - 116 }
    for (const c of layers) { c.width = W; c.height = H; c.style.cssText = `left:calc(var(--px)*${-ox});top:calc(var(--px)*${-oy});width:calc(var(--px)*${W});height:calc(var(--px)*${H})` } for (const c of [g, fx]) c.setTransform(1, 0, 0, 1, ox, oy);
    root.style.setProperty('--ox', ox); root.style.setProperty('--oy', oy);
    img = g.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
    const mx = big ? CX + 288 : CX + (mode === 'phone' ? 64 : 160) + 104, my = big ? Math.max(HY - 200, -oy * PX + 160) : 136; moon.set({ x: mx - 104, y: my - 104 }); hills.show(!big).set({ x: CX - 740, y: 178 });
    paintSky(skyG, W, H, H0 + oy, mx / PX + ox, my / PX + oy, big ? 86 : 62); const sh = big ? H0 + oy : 46; under = skyG.getImageData(0, 0, W, sh); if (big) view.g.drawImage(skyG.canvas, 0, 0);
    stars = Array.from({ length: big ? Math.round(W / 7) : mode === 'phone' ? 16 : 26 }, (_, i) => ({ x: Math.floor(hash(i + 3) * W), y: 3 + Math.floor(hash(i + 60) * (big ? sh * .6 : 34)), big: i % 4 === 0, n: i }));
    if (big) { const m = CX / PX + ox, hx = Math.max(m - 72, 38), f = ridge(W, 1.2, 17, 8, FARHILL), n = ridge(W, 2.6, 10, 4, MIDHILL, { bump: [hx, 11, 52] }), t = ridge(W, 5.1, 4, 3, NEARHILL, { trees: '#33235f' }); const q = n.getContext('2d'); q.globalCompositeOperation = 'destination-over'; q.drawImage(house, hx + 40 - house.width / 2 | 0, 70 - 17 - 71); strips = [[f, .25], [n, .6], [t, 1.3]] } else strips = [];
    if (live) { g2stars(true); paint(); pose() }
  }
  const N = 90, DZ = .5, curve = new Float32Array(N + 2);
  function paint() {
    const camX = px.x * .72, yaw = tilt.x * .055 + px.v * .02; let X = 0, dX = 0;
    for (let i = 0; i <= N + 1; i++) { const z = i * DZ; if (z > ZK && z < 26) dX += bend(s + z) * DZ * .034; if (z > ZK) X += dX * DZ; curve[i] = X }
    const X0 = CX / PX + ox, far0 = H0 + oy; const cx = z => { const f = Math.min(N, z / DZ), i = f | 0; return lerp(curve[i], curve[i + 1], f - i) - camX - yaw * (z - ZK) * .9 };
    buf.fill(0);
    for (let y = far0; y < H; y++) {
      const z = Math.min(44, CAM / ((y - far0) * PX + 3)), d = s + z, mid = X0 + cx(z) * RW / z / PX, hw = RW / z / PX, t = clamp((z - 1.6) / 13) * 6, ti = Math.min(5, t | 0), tf = (t - ti) * 16, row = y * W, far = z > 9;
      const gs = far ? 0 : Math.floor(d / 1.24) & 1, cs = Math.floor(d / .62) & 1, dash = Math.floor(d / .62) % 3 === 0, L = Math.round(mid - hw), R = Math.round(mid + hw), c = Math.max(1, Math.round(hw * .13)), dw = Math.max(1, Math.round(hw * .035)), m0 = Math.round(mid - dw / 2), cd = Math.floor(d * 11), near = z < 6;
      for (let x = 0; x < W; x++) {
        const f = ti + (tf > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0); let p;
        if (x >= L && x < R) { p = ROAD[gs][f]; if (dash ? x >= m0 && x < m0 + dw : far && x === m0 && (y & 1)) p = DASH[f]; else if (near && cell(Math.floor((x - mid) / hw * 24), cd) < .03) p = GRIT[f]; else if (z < 12 && (x === L || x === R - 1)) p = EDGE[f] }
        else if (x >= L - c && x < R + c) p = far ? CURBMID[f] : CURB[cs][f];
        else if (z < 12 && (x === L - c - 1 || x === R + c)) p = EDGE[f];
        else { p = GRASS[gs][f]; if (near && cell(Math.floor((x - mid) / hw * 22), cd + 9000) < .045) p = BLADE[f] }
        buf[row + x] = p;
      }
    }
    g.putImageData(img, 0, 0); kx = CX + (cx(ZK) + camX - px.x * .72 + px.x) * RW / ZK;
    if (strips.length) { const sw = -(px.x * 4 + tilt.x * 6) - bend(s + 6) * 12; for (const [c, k] of strips) g.drawImage(c, -ox - 40 + Math.round(clamp(sw * k, -38, 38)), H0 - 70); mist() }
    for (let n = Math.ceil((s + FAR) / SEG); n >= Math.floor((s + .98) / SEG); n--) { const z = n * SEG - s; if (z < .98 || z > FAR) continue; for (const o of items(n)) {
      if (o.road && squashed.has(n)) continue; const p = pic[o.id], w = Math.max(3, Math.round(p.w * o.s / z)), x = (CX + (cx(z) + o.x) * RW / z) / PX; if (x < -ox - w || x > W - ox + w) continue;
      const pumpkin = o.id[0] === 'p', c = sized(o.id, w, pumpkin && (q + n * 5) % 11 < 3), y = Math.round(H0 + CAM / z / PX), jump = pumpkin && z < 7 && (q + n * 3) % 14 < 2 ? Math.round(4 / z) : 0;
      if (z < 9 && o.id !== 'tree') { g.fillStyle = 'rgb(18 12 38/.45)'; const sh = Math.max(1, Math.round(3 / z)); g.fillRect(Math.round(x - w * .4), y - 1, Math.round(w * .84), sh); g.fillRect(Math.round(x - w * .3), y - 1 + sh, Math.round(w * .68), sh) }
      g.drawImage(c, Math.round(x - w / 2), y - c.height + Math.round(2 * o.s / z) - jump) } }
  }
  function mist() { for (let i = 0; i < 7; i++) { const w = 34 + hash(i) * 50 | 0, x = ((hash(i + 9) * W + q * (.18 + hash(i + 5) * .2) * (i % 2 ? 1 : -1)) % (W + 100) + W + 100) % (W + 100) - 90 - ox | 0, y = H0 - 2 + (hash(i + 20) * 9 | 0); g.fillStyle = i % 2 ? '#5b4a8f' : '#6d5a9e'; g.fillRect(x + 6, y - 1, w * .5 | 0, 1); g.fillRect(x, y, w, 1); g.fillRect(x + w * .4 | 0, y + 1, w * .7 | 0, 1) } }
  function burst(x, y, colors, n, power) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (40 + Math.random() * 110) * power; bits.push({ x: x / PX, y: y / PX, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55 * power, w: 1 + (Math.random() * 3.4 | 0), c: colors[i % colors.length], t: .5 + Math.random() * .6 }) } }
  function bubble(text) { if (boost > .7 && text !== 'shake!') return; pop.textContent = text; pop.hidden = false; popT = 1.1; pop.classList.remove('up'); void pop.offsetWidth; pop.classList.add('up') }
  function step(dt) {
    now += dt; tilt.step(dt); const t = tilt.x;
    if (!reduced) {
      boost = Math.max(0, boost - dt); want = boost > 0 ? 11 : held || demo ? 6.2 : rest > 2 ? 2.4 : 5; rest = held || demo ? 0 : rest + dt; speed = lerp(speed, want, 1 - Math.exp(-dt * (boost > 0 ? 5 : 1.6)));
      const c = bend(s + ZK), drive = held || demo || Math.abs(t) > .06; px.to = drive ? clamp(px.to + (t * 1.75 - c * (demo ? .12 : .34) * speed / 6 - (demo && boost > 0 ? px.x * 2 : 0)) * dt * Math.min(1.3, speed / 5), -1.02, 1.02) : lerp(px.to, 0, 1 - Math.exp(-dt * 1.2));
      const old = s; s += speed * dt; hitTest(old);
      if (Math.abs(px.x) > .9 && speed > 3) { hop.kick((hash(Math.floor(now * 22)) - .3) * 26); if (Math.random() < dt * 30) burst(kx + Math.sign(px.x) * 90, HY + CAM / ZK, ['#3b9a72', '#227a5f', '#8a7a5a'], 1, .5) }
      else if (Math.abs(t) > .7 && speed > 4 && Math.random() < dt * 24) burst(kx - Math.sign(t) * 100, HY + CAM / ZK, ['#ffd766', '#fff6c9'], 1, .4);
    } else px.x = px.to = t * .62;
    px.step(dt); lean.to = clamp(t * 1.05 + px.v * .1, -1.3, 1.3); lean.step(dt); nod.to = -lean.x * .55 - bend(s) * .1; nod.step(dt); hop.step(dt); shake.step(dt);
    if (popT > 0 && (popT -= dt) <= 0) pop.hidden = true;
    bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.vy += 330 * dt; b.x += b.vx * dt; b.y += b.vy * dt }
  }
  function hitTest(old) {
    for (let n = Math.floor((old + ZK) / SEG); n <= Math.floor((s + ZK) / SEG) + 1; n++) { const z = n * SEG; if (z < old + ZK || z >= s + ZK || squashed.has(n)) continue; const o = items(n).find(o => o.road); if (!o || Math.abs(o.x - px.x) > .34) continue;
      squashed.add(n); count++; hop.kick(-560); lean.kick(o.x > px.x ? -5 : 5); look = 13; burst(kx + (o.x - px.x) * 160, 440, ['#ef7a2d', '#c4491a', '#ffe08a', '#3f7d4e'], 34, 1); bubble('squash!'); tell(count === 1 ? 'Squashed one. The ghost felt that.' : `${count} pumpkins squashed.`) }
  }
  const tell = m => { if (now - lastSay > 2.2) { lastSay = now; say.textContent = m } };

  const frame = (r, by, n) => clamp(Math.round(r / by) + n, 0, 2 * n);
  function pose() {
    const L = lean.x, T = tilt.x, y = HY + CAM / ZK + 4, up = hop.x, jolt = shake.x * 34;
    const sway = -(px.x * 16 + T * 24); moon.set({ dx: sway * .4 }); hills.set({ dx: sway * 1.6 + clamp(-bend(s + 6) * 26, -60, 60) });
    const r = L * 9, a = r / 57.3, rot = (dx, dy) => [kx + dx * Math.cos(a) - dy * Math.sin(a), y + up + dx * Math.sin(a) + dy * Math.cos(a)];
    wheels.forEach((w, i) => { const d = i ? 1 : -1; w.at(Math.floor(s * 5) & 1, { x: kx + d * 98 - 28, y: y - 96 + (up < 0 ? up * .55 : 0) - Math.max(0, -d * L) * 6 }) });
    kart.at(frame(r, LEAN, 2), { x: kx - 160, y: y - 252 + up + (speed > 3 && q % 2 ? -4 : 0) });
    const [gx, gy] = rot(0, -150), gr = r + nod.x * 13, gi = frame(gr, LEAN, 2), mood = cheer > 0 ? 10 : look > 0 || reduced ? 5 : 0, bob = reduced ? 0 : Math.sin(q * 1.2) > .3 ? 4 : 0;
    ghost.at(mood + gi, { x: gx - 116, y: gy - 172 + bob + (cheer > 0 ? -12 : 0) });
    if (mood) scarf.hide(); else scarf.at(q >> 1 & 1, { x: gx + 44, y: gy - 66 + bob });
    flames.forEach((f, k) => f.forEach((im, i) => { const on = boost > 0 && q % 2 === (i ^ k); im.show(on); if (on) { const [fx, fy] = rot(k ? 40 : -40, -4); im.set({ x: fx - 22, y: fy, sy: boost < .3 ? .6 : 1 }) } }));
    const jx = jolt, jy = -Math.abs(jolt) * .4, gas = held || demo || boost > 0 ? 11 : 0; hands.at(gas + frame(T * 28, ANG, 5), { x: CX - 520, y: PY - 200, dx: jx, dy: jy });
    fx.clearRect(-ox, -oy, W, H); const dot = (x, y, w, c) => { fx.fillStyle = c; fx.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w) };
    if (boost > 0 && !reduced) for (let i = 0; i < (wide() ? 34 : 18); i++) { const k = wide() ? 1.35 : 1, an = hash(i * 7 + (q >> 1)) * 6.28, r0 = (46 + hash(i + q) * 30) * k, len = (10 + hash(i * 3 + q) * 26) * k, ux = CX / PX, uy = H0 + 8; fx.fillStyle = i % 3 ? '#fff3dc' : '#7be0bd'; for (let n = 0; n < len; n++) fx.fillRect(Math.round(ux + Math.cos(an) * (r0 + n) * 1.5), Math.round(uy + Math.sin(an) * (r0 + n)), 1, 1) }
    const pa = T * 28 / 57.3, hx = (CX + jx + (-60 * Math.cos(pa) + 104 * Math.sin(pa))) / PX, hy = (PY + jy - 104 * Math.cos(pa) - 60 * Math.sin(pa)) / PX, [ex0, ey0] = rot(-104, -224), ex = ex0 / PX, ey = ey0 / PX, mx = Math.min(hx, ex) - 34, my = hy * .55 + ey * .45, busy = boost > 0 || Math.abs(T) > .08, ph = reduced ? .4 : (now * (busy ? 2.4 : .8)) % 1;
    const at = i => { const v = (i + ph) / 8, u = 1 - v; return [u * u * hx + 2 * v * u * mx + v * v * ex, u * u * hy + 2 * v * u * my + v * v * ey] };
    for (let i = 0; i < 8; i++) dot(...at(i), 5, '#1f130c'); for (let i = 0; i < 8; i++) dot(...at(i), 3, busy ? '#7be0bd' : '#fff3dc');
    for (const b of bits) dot(b.x, b.y, b.w, b.c);
    const v = clamp(T, -1, 1).toFixed(2), txt = v === '-0.00' ? '0.00' : v; if (num.textContent !== txt) num.textContent = txt;
    if (!pop.hidden) pop.style.transform = `translate(-50%,0) translate(${Math.round(clamp(kx, 110, SW - 110) / PX) * PX * st.u}px,${Math.round((y - 380) / PX) * PX * st.u}px)`;
  }
  function count12() { // things nobody touches move 12 times a second: bats, stars, scarf, flames, pumpkins, the ghost turning round
    q++; if (look > 0) look--; else if (q % 74 === 0 && !held) look = 16; if (cheer > 0) cheer--;
    bats.forEach(b => { const big = wide(), w = (big ? W * PX : SW) + 160, x0 = big ? b.x / 1000 * w : b.x, y = big ? -oy * PX + [150, 66, 200, 96][b.i % 4] : b.y, x = (reduced ? x0 : ((x0 + q * (5 + b.i * 1.5) * (b.i % 2 ? -1 : 1)) % w + w) % w - 100) - ox * PX, k = [0, 1, 2, 1][(q + b.i * 3 >> 1) % 4]; b.f.forEach((f, i) => f.show(i === k)); b.f[k].set({ x, y: y + Math.round(Math.sin(q * .16 + b.i * 2) * 4) * 4 + (k === 2 ? -4 : k ? 0 : 4) }) });
    g2stars();
  }
  const CLOUD = [[0, 3, 46], [6, 2, 30], [11, 1, 18], [14, 0, 8], [-8, 4, 40], [22, 4, 34]];
  function g2stars(force) { if (q % 6 && !reduced && q > 1 && !force) return; skyG.putImageData(under, 0, 0); for (const t of stars) { const on = reduced || hash(t.n + (q / 6 | 0) * 13) > .22; skyG.fillStyle = on ? '#ffe9b0' : '#8a6bb0'; skyG.fillRect(t.x, t.y, 1, 1); if (t.big && on) { skyG.fillStyle = '#c79bd0'; skyG.fillRect(t.x - 1, t.y, 1, 1); skyG.fillRect(t.x + 1, t.y, 1, 1); skyG.fillRect(t.x, t.y - 1, 1, 1); skyG.fillRect(t.x, t.y + 1, 1, 1) } }
    if (wide()) for (let i = 0; i < 5; i++) { const x = (hash(i + 31) * (W + 120) + (q / 6 | 0) * (i % 2 ? 1 : .5)) % (W + 120) - 60 | 0, y = 12 + i * (H0 + oy) * .13 | 0; for (const [a, b, w] of CLOUD) { skyG.fillStyle = b > 2 ? ['#4c2f7e', '#5e3684', '#8a4488'][i >> 1] : ['#5e3d92', '#74469a', '#a45a94'][i >> 1]; skyG.fillRect(x + a, y + b, w, 1) } } }

  const steer = v => { tilt.to = clamp(v, -1, 1); range.value = Math.round(tilt.to * 100); range.setAttribute('aria-valuetext', Math.abs(tilt.to) < .05 ? 'straight' : `${Math.abs(range.value)} percent ${tilt.to < 0 ? 'left' : 'right'}`); if (reduced) { tilt.x = tilt.to; tilt.v = 0; for (let i = 0; i < 160; i++) step(.016); paint(); pose() } };
  const go = () => { touched = true; demo = false };
  function fire() { if (reduced) return; bubble('shake!'); boost = 1.6; shake.kick(38); hop.kick(-220); cheer = 18; burst(kx, HY + CAM / ZK, ['#7be0bd', '#f6fff4', '#ffd766'], 26, .9); tell('Soul boost. In the real race you shake your phone for it.') }
  let from = 0, id = null; const lines = reduced ? 'Move the slider or drag the phone to turn it.' : 'Drag the phone left and right to steer. Arrow keys work on the slider.'; say.textContent = lines;
  root.addEventListener('pointerdown', e => { if (e.button || !(el.contains(e.target) || wide() && !e.target.closest('.in>div:not(.frame)'))) return; go(); id = e.pointerId; from = e.clientX; held = true; root.classList.add('held'); el.setPointerCapture(id); if (e.pointerType === 'mouse') e.preventDefault() });
  el.addEventListener('pointermove', e => { if (e.pointerId === id && held) steer((e.clientX - from) / (st.u * (mode === 'phone' ? 150 : 210))) });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => { if (e.pointerId !== id) return; id = null; held = false; root.classList.remove('held'); if (!reduced) steer(0) });
  range.addEventListener('input', () => { go(); steer(range.value / 100); rest = 0 }); range.addEventListener('change', () => rest = 0);
  btn.addEventListener('click', () => { go(); fire() });
  el.classList.add('wait'); Promise.race([Promise.all(st.all.filter(o => o.img.style.visibility !== 'hidden').map(o => o.img.decode())), new Promise(r => setTimeout(r, 6000))]).then(() => el.classList.remove('wait'));
  st.onfit = lay; lay(); view = world(root, st, () => lay()); lay(); live = true; count12(); paint(); pose(); wideView.addEventListener('change', lay); small.addEventListener('change', lay);
  if (reduced) { btn.style.display = 'none'; s = 20; steer(.5); return }
  let acc = 0; clock.add(el, (t, dt) => { acc += dt; const live = held || demo || boost > 0 || bits.length || rest < 2.4 || Math.abs(tilt.v) > .02; if (!live && acc < 1 / 12) return; step(Math.min(acc, .09)); acc = 0; paint(); pose() }); clock.add(el, count12, { fps: 12 });
  onArrive(el, async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(3600); if (touched) return; demo = true; for (const [v, ms] of [[-.85, 1000], [.9, 1200], [-.35, 650], [0, 200]]) { if (touched) return; steer(v); await wait(ms) } if (touched) return; fire(); await wait(1500); if (!touched) { demo = false; look = 20; await wait(1500); if (!touched) say.textContent = lines } }, .55);
}
