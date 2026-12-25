import { Px, stage, title, turn, rise, random, clamp, calm, cell, textWidth, INK } from './px.js';
import glyphs from './glyphs.js';
const $ = id => document.getElementById(id);
const C = { sky: '#8cc7e8', grass: '#5aa552', wall: '#1f6b4a', red: '#c8322b', cream: '#fffaf0', pink: '#f4a9b8', gold: '#f2a71b', teal: '#1d8a86', blue: '#3a3f9e', skin: '#cd8d5f' };

for (const h of document.querySelectorAll('[data-title]')) title(h, glyphs, h.dataset.title, { size: +h.dataset.size || 30, colour: h.dataset.colour || '#3b2a2e', lines: h.dataset.lines?.split('|'), split: 'split' in h.dataset });
import('./guide.js').then(({ guide }) => document.querySelectorAll('[data-guide]').forEach(guide)).catch(() => {});
const ground = (px, y, h, top, below, seed = 3) => {
  const r = random(seed); px.rect(0, y, px.w, h, below).rect(0, y, px.w, 3, top[1]).rect(0, y, px.w, 1, top[0]);
  for (let x = 0; x < px.w; x += 2 + (r() * 5 | 0)) px.rect(x, y + 3, 1 + (r() * 3 | 0), 1 + (r() * 3 | 0), top[2]);
};
const cloud = (px, x, y, s = 1) => { px.rect(x + 4 * s, y, 9 * s, 2 * s, '#ffffff').rect(x, y + 2 * s, 20 * s, 3 * s, '#ffffff').rect(x + 2 * s, y + 5 * s, 15 * s, 1, '#d5ebf7'); };
const mixPath = (p, k) => { // the first k (0 to 1) of a bent line
  const L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])); let left = L.reduce((a, b) => a + b) * k; const out = [p[0]];
  for (let i = 0; i < L.length && left > 0; i++) { const t = Math.min(1, left / L[i]); out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]); left -= L[i]; } return out;
};
const demoOnce = (el, touched, run) => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); setTimeout(() => touched() || run(), 1500); } }, { threshold: .6 }); if (!calm) o.observe(el); };

/* ---------- The cardboard hydraulic tiger ---------- */
if ($('tiger')) {
  const slider = $('syringe'), H = 102, G = 86, K = '#dc9145', D = '#b06a2c', S = '#2b1b18';
  let goal = .1, p = .1, v = 0, touched = false, roar = 0;
  const T = [[126, 74], [120, 66], [118, 54], [106, 48], [88, 53], [68, 52], [52, 47]];
  const tiger = (px, q, breathe) => {
    const hd = o => turn(o, 11 * q, [54, 42]), jw = o => turn(o, -30 * q, [50, 48]);
    px.line(turn([[122, 38], [130, 36], [135, 24], [143, 18]], 14 * q + breathe * 3, [122, 38]), 2.6, D);
    for (const t of [.45, .7, .95]) { const [x, y] = mixPath(turn([[122, 38], [130, 36], [135, 24], [143, 18]], 14 * q + breathe * 3, [122, 38]), t).at(-1); px.rect(x - 2, y - 1, 5, 2, S); }
    px.poly('68 50 80 50 77 86 66 86', D).poly('98 50 109 50 106 86 95 86', D);
    px.poly('46 33 70 28 108 28 123 36 129 86 115 86 111 60 76 61 72 86 57 86 55 60 48 52', K);
    for (const s of ['70 28 78 28 74 44', '82 27 90 27 86 45', '94 27 102 27 99 44', '106 28 113 31 111 45', '56 70 64 68 57 74', '127 68 118 72 127 74']) px.poly(s, S, { edge: false, flat: true });
    for (const x of [59, 62, 65, 68, 117, 120, 123, 126]) px.rect(x, 82, 1, 4, '#a9692c');
    px.poly(turn('50 44 26 44 28 52 50 54', -15 * q, [50, 48]), '#8f1f2c', { flat: true });
    for (const t of ['24 47 26 41 28 47', '31 48 33 43 35 48']) px.poly(jw(t), C.cream, { flat: true, edge: false });
    px.poly(jw('54 44 23 46 19 51 24 58 48 60 57 53'), K);
    px.poly(hd('41 20 38 8 49 12 53 24'), D).poly(hd('43 18 42 12 47 14 49 20'), C.pink, { edge: false, flat: true });
    for (const t of ['21 43 24 50 27 43', '31 44 33 49 36 44']) px.poly(hd(t), C.cream, { flat: true });
    px.poly(hd('60 28 48 18 36 19 25 28 15 34 14 43 34 45 58 49 64 38'), K);
    px.poly(hd('25 28 15 34 14 43 28 44'), '#fff0d8', { edge: false });
    for (const s of ['43 18 49 18 45 28', '52 21 57 25 49 31', '63 35 63 38 50 37', '60 44 58 47 49 42']) px.poly(hd(s), S, { edge: false, flat: true });
    px.poly(hd('11 32 18 30 17 36 12 37'), '#e0607e');
    const [ex, ey] = hd([[32, 28]])[0]; px.rect(ex - 1, ey - 1, 7, 6, INK).rect(ex, ey, 5, 4, '#ffd95a').rect(ex + 1, ey, 2, 4, INK).dot(ex + 1, ey, '#ffffff'); if (q > .9) px.rect(ex - 1, ey - 2, 7, 2, INK);
    for (const [a, b] of [[[13, 39], [6, 37]], [[14, 41], [7, 43]]]) { const [m, n] = hd([a, b]); for (let i = 0; i <= 6; i++) px.dot(m[0] + (n[0] - m[0]) * i / 6, m[1] + (n[1] - m[1]) * i / 6, INK); }
    px.line(T, 1.9, '#e8f4fb', { flat: true }).line(mixPath(T, .08 + q * .92), 1.1, '#2f8fd0', { edge: false, flat: true });
  };
  const syringe = (px, q) => {
    const out = Math.round((1 - q) * 16);
    px.rect(131 + out, 73, 21, 3, INK).rect(131 + out, 74, 21, 1, '#aab3c2').poly([[151 + out, 67], [154 + out, 67], [154 + out, 82], [151 + out, 82]], '#e4472f');
    px.rect(125, 72, 4, 5, INK).rect(126, 73, 3, 3, C.cream).poly('129 69 148 69 148 80 129 80', '#eaf4fa', { flat: true }).rect(129, 69, Math.max(1, 1 + out), 11, '#2f8fd0').rect(129, 69, Math.max(1, 1 + out), 2, '#6fbbe8').rect(130 + out, 69, 2, 11, INK);
    for (const x of [133, 137, 141, 145]) px.rect(x, 69, 1, 3, INK);
  };
  const s = stage($('tigerart'), { need: 176,
    h: H, label: 'A cardboard tiger. Water runs from a syringe through a tube to its jaw.', draw(px, s) {
      if (calm) p = goal; else { v += ((goal - p) * 160 - v * 17) * Math.min(s.dt, .05); p += v * Math.min(s.dt, .05); if (Math.abs(goal - p) > .3) p += (goal - p) * .25; }
      const q = clamp(p, 0, 1.06), x = s.cx - 80; px.clear();
      const drift = s.t * 1.2 % (px.w + 60); cloud(px, (px.w * .72 + drift) % (px.w + 50) - 30, 6); cloud(px, (px.w * .1 + drift * .6) % (px.w + 50) - 30, 20);
      const hill = (o, w, top, c) => px.poly([[o - w, G + 9], [o - w * .55, top + 8], [o - w * .2, top], [o + w * .25, top + 1], [o + w * .6, top + 9], [o + w, G + 9]], c, { edge: false });
      hill(px.w * .16, 70, 52, '#7dbb8a'); hill(px.w * .88, 80, 46, '#7dbb8a');
      const shake = q > .93 && s.t - roar < .6 ? (Math.floor(s.t * 24) % 2 ? 1 : -1) : 0;
      px.at(x + shake, rise(s.pop, 96)); tiger(px, q, calm ? 0 : Math.sin(s.t * 1.6)); px.at(x, rise(s.pop, 40, .3)); syringe(px, q);
      if (q > .93) { px.at(x, rise(s.pop, 96)); const n = calm ? 0 : Math.floor((s.t - roar) * 8) % 2; for (const [a, b, c, d] of [[8, 48, 0, 42], [6, 54, -5, 54], [9, 60, 1, 67]]) px.line([[a - n, b], [c - n * 2, d]], .8, C.red, { flat: true }); }
      px.at(0, 0); ground(px, G, H - G, ['#8fd17c', C.grass, '#3f7f3c'], C.gold);
      const r = random(9); for (let i = 0; i < px.w / 14; i++) { const gx = r() * px.w | 0, sway = !calm && Math.sin(s.t * 2 + gx) > .4 ? 1 : 0; px.rect(gx, G - 2, 1, 2, C.grass).dot(gx + 1 + sway, G - 3, '#8fd17c'); if (i % 4 === 0) px.rect(gx - 1, G - 4, 3, 2, i % 8 ? C.pink : '#ffd95a').dot(gx, G - 4, C.cream); }
    }
  });
  const set = to => { to = clamp(to); if (to > .9 && goal <= .9) roar = s.t; goal = to; slider.value = to * 100; $('tiger').classList.toggle('is-roaring', to > .9); if (calm) s.paint(); };
  slider.oninput = () => { touched = true; set(slider.value / 100); };
  let from = null; const c = s.canvas;
  const over = e => { const [x, y] = s.from(e); return x > s.cx + 42 && x < s.cx + 98 && y > 58 && y < 90; };
  c.addEventListener('pointerdown', e => { if (!over(e)) return; e.preventDefault(); touched = true; from = [e.clientX, goal]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (from) set(from[1] - (e.clientX - from[0]) / (16 * s.k)); else c.style.cursor = over(e) ? 'grab' : ''; });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => from = null);
  c.addEventListener('touchstart', e => { if (over(e.touches[0])) e.preventDefault(); }, { passive: false });
  set(.1); demoOnce($('tiger'), () => touched, () => { set(1); setTimeout(() => touched || set(.1), 1700); });
}

/* ---------- A person, about 54 tall, facing right. arm: 0 holding, 1 follow-through. step: walk frame ---------- */
const person = (px, { shirt = C.cream, trim = C.blue, step = 0, arm = 0, flip = 1, brush, shorts } = {}) => {
  const f = p => p.map(([x, y]) => [x * flip, y]), P = (p, c, o) => px.poly(f(p), c, o), L = (p, r, c, o) => px.line(f(p), r, c, o), dot = (x, y, c) => px.dot(x * flip, y, c), S = ['#e3a877', C.skin, '#a56a44'], H = ['#56506a', '#2e2937', '#1d1923'];
  if (!brush) L(arm ? [[2, -31], [9, -40], [14, -46]] : [[2, -31], [10, -35], [10, -44]], 1.5, S[2]); // far arm
  for (const [x, k] of [[-3.5, -step * 2], [3.5, step * 2]]) { // legs and shoes
    if (shorts) { L([[x, -14], [x + k * .5, -9], [x + k, -3]], 1.6, S); P([[x + k - 2, -6], [x + k + 2, -6], [x + k + 2, -3], [x + k - 2, -3]], C.cream, { edge: false }); } else P([[x - 3, -19], [x + 3, -19], [x + k + 2.5, -3], [x + k - 2.5, -3]], '#3a4a86');
    P([[x + k - 3, -4], [x + k + 2, -4], [x + k + 6, -2], [x + k + 6, 0], [x + k - 3, 0]], ['#ffffff', C.cream, '#cfc3ab']); px.rect(flip > 0 ? x + k - 2 : -(x + k) - 5, -1, 7, 1, C.red);
  }
  if (shorts) P([[-6, -21], [6, -21], [8, -10], [1, -10], [0, -14], [-1, -10], [-8, -10]], trim);
  P([[-3, -38], [3, -38], [3, -32], [-3, -32]], S); // neck
  P([[-6, -34], [-2, -35], [0, -33], [3, -35], [6, -34], [7, -28], [6, -19], [-6, -19], [-7, -28]], shirt); if (shorts) { for (let y = -32; y < -19; y++) dot(-5, y, trim); } else px.rect(-5, -21, 10, 1, '#c98528');
  P([[-5, -40], [-6, -46], [-4, -51], [1, -52], [5, -50], [6, -46], [8, -43], [6, -42], [6, -39], [3, -37], [-2, -37]], S); // head in profile
  P([[-6, -40], [-8, -45], [-7, -51], [-4, -55], [1, -56], [6, -54], [8, -50], [5, -49], [1, -49], [-1, -46], [-3, -45], [-4, -41]], H, { tex: (x, y) => (x * 3 + y * 5) % 7 === 0 && H[0] }); // hair
  dot(-2, -43, S[2]); dot(-1, -44, S[0]); dot(-2, -42, S[2]); for (const [x, y] of [[2, -47], [3, -47], [4, -47], [5, -47], [2, -46], [2, -45], [2, -44], [3, -44], [4, -44], [5, -44], [1, -46], [0, -46]]) dot(x, y, '#f7ead9'); dot(4, -46, INK); dot(4, -45, INK); dot(3, -49, H[1]); dot(4, -49, H[1]); dot(5, -40, '#6b3a22'); dot(4, -40, '#6b3a22');
  if (brush) { L([[12, -27], [18, -42]], .7, '#f3d3a2'); px.rect(flip > 0 ? 17 : -20, -45, 3, 3, '#aab3c2').rect(flip > 0 ? 17 : -20, -49, 4, 4, INK).rect(flip > 0 ? 18 : -20, -50, 3, 4, '#3b82c4'); L([[-1, -31], [5, -25], [12, -28]], 1.6, S); P([[-4, -34], [2, -34], [4, -28], [-1, -26]], shirt); }
  else { L(arm ? [[-2, -31], [7, -38], [15, -44]] : [[-2, -31], [6, -33], [7, -43]], 1.7, S); if (arm) L([[15, -44], [18, -41]], 1, S); }
};

/* ---------- Art slideshow ---------- */
if ($('slides')) {
  const strip = $('slides'), slides = [...strip.children], thumbs = [...$('thumbs').children];
  let now = -1, goal = 0, timer;
  const mark = i => {
    if (i === now) return;
    now = i;
    clearTimeout(timer); timer = setTimeout(() => goal = now, 400); // catches swipes
    slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.inert = k !== i; });
    thumbs.forEach((t, k) => t.setAttribute('aria-current', k === i));
    dispatchEvent(new CustomEvent('piece', { detail: i / (slides.length - 1) }));
    const t = thumbs[i], row = $('thumbs');
    row.scrollTo({ left: t.offsetLeft - row.offsetLeft - row.clientWidth / 2 + 28, behavior: calm ? 'auto' : 'smooth' });
  };
  const go = i => {
    i = goal = (i + slides.length) % slides.length;
    clearTimeout(timer);
    const far = Math.abs(i - now) > 1;
    strip.scrollTo({ left: slides[i].offsetLeft - strip.offsetLeft, behavior: calm || far || innerWidth >= 1000 ? 'instant' : 'smooth' });
  };
  const watcher = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && mark(slides.indexOf(e.target))), { root: strip, threshold: .6 });
  slides.forEach(s => watcher.observe(s));
  $('prev').onclick = () => go(goal - 1);
  $('next').onclick = () => go(goal + 1);
  thumbs.forEach((t, i) => t.onclick = () => go(i));
  strip.onkeydown = e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(goal + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(goal - 1); }
  };
  slides.forEach(s => s.querySelector('.m-sheet').onclick = () => {
    const from = s.querySelector('img'), to = $('box').querySelector('img');
    to.src = from.src; to.alt = from.alt;
    $('box').showModal();
  });
  $('box').onclick = e => { if (e.target.tagName !== 'BUTTON') $('box').close(); };
}
if ($('floor')) {
  let to = 0, at = 0, still = 0; addEventListener('piece', e => { to = e.detail; });
  stage($('floor'), { h: 72, label: 'A painter walking along a gallery floor with an easel, a bench, and a plant', draw(px, s) {
    const w = px.w, m = Math.min(26, w * .12), F = 58; px.clear(); px.at(0, 0).rect(0, F - 6, w, 6, '#174f37').rect(0, F - 6, w, 1, '#3c8d66');
    px.rect(0, F, w, 14, '#a8322c').rect(0, F, w, 8, '#c98d55').rect(0, F, w, 1, '#eec08a').rect(0, F + 8, w, 1, '#8a5a3c'); for (let x = 5; x < w; x += 23) px.rect(x, F + 1, 1, 3, '#a56f3e').rect(x + 11, F + 4, 1, 4, '#a56f3e'); px.rect(0, F + 4, w, 1, '#a56f3e');
    for (let x = 0; x < w; x += 6) px.rect(x, F + 9, 3, 2, '#8a5a3c');
    px.at(w * .3, rise(s.pop, 40) + F + 2); px.poly([[-20, -13], [20, -13], [20, -9], [-20, -9]], '#e2b377').poly([[-17, -9], [-13, -9], [-13, 0], [-17, 0]], '#7b4a2b').poly([[13, -9], [17, -9], [17, 0], [13, 0]], '#7b4a2b');
    px.at(w * .9, rise(s.pop, 50, .2) + F + 2); for (const [a, b] of [[-9, -26], [-4, -33], [3, -34], [9, -27]]) px.line([[0, -10], [a * .5, b * .7], [a, b]], 1.8, '#5aa552'); px.poly([[-7, -12], [7, -12], [5, 0], [-5, 0]], '#e08a4a');
    px.at(w * .62, rise(s.pop, 60, .3) + F + 2); px.line([[0, -44], [-13, 0]], 1, '#b9854c').line([[0, -44], [13, 0]], 1, '#b9854c').poly([[-15, -38], [15, -38], [15, -14], [-15, -14]], C.cream).disc(0, -26, 7.5, C.gold).rect(-8, -26, 16, 1, INK).rect(0, -34, 1, 16, INK).poly([[-17, -13], [17, -13], [17, -11], [-17, -11]], '#b9854c');
    const gap = to - at, go = Math.abs(gap) > .004; if (calm) at = to; else if (go) at += Math.sign(gap) * Math.min(Math.abs(gap), s.dt * Math.max(.16, Math.abs(gap) * 1.4)); if (go) s.flip = Math.sign(gap); still = go ? 0 : still + s.dt;
    px.at(m + at * (w - 2 * m), rise(s.pop, 60, .45) + F + 6); person(px, { shirt: C.gold, step: go && !calm ? Math.floor(s.t * 7) % 2 : 0, flip: s.flip || 1, brush: true });
  } });
}

/* ---------- Eraser stamps on a basketball ---------- */
if ($('ball')) {
  const rnd = random(11), B = 160; const REST = [106, 58]; let hand = [...REST], showHand = true, last = null, marks = [], drop = 0;
  const press = (x, y) => { // positions on a 160-wide ball, so stamps survive a resize
    if (Math.hypot(x - 80, y - 80) > 78) return false; const dots = [];
    for (let ring = 0; ring < 3; ring++) { const n = [1, 6, 11][ring]; for (let k = 0; k < n; k++) if (rnd() > .1) { const a = k / n * 6.283 + rnd() * .4; dots.push([x + Math.cos(a) * ring * 4.6, y + Math.sin(a) * ring * 4.6, rnd() > .45 ? 2 : 1]); } } marks.push(dots); return true;
  };
  const s = stage($('ball'), { h: 180, label: 'A basketball to stamp. Click it, or move with the arrow keys and press space.', still: true, draw(px, s) {
    const w = px.w, q = Math.min(1, (w - 4) / B), R = 80 * q, cx = s.cx, cy = 98, X = v => cx + (v - 80) * q, Y = v => cy + (v - 80) * q; px.clear();
    px.disc(cx, cy, R - 1, ['#ffa06a', '#ee6f33', '#c9501f']); const on = (x, y) => (x - cx) ** 2 + (y - cy) ** 2 < (R - 2) ** 2;
    for (let y = -R; y < R; y++) for (let x = -R; x < R; x++) { const d = Math.hypot(x - R * .1, y - R * .1), e = Math.hypot(x, y); if (e < R - 2) { if (Math.hypot(x + R * .3, y + R * .3) > R * 1.08 && (Math.hypot(x + R * .3, y + R * .3) > R * 1.2 || (x + y | 0) % 2)) px.dot(cx + x, cy + y, '#d45a26'); } }
    for (const dots of marks) for (const [x, y, z] of dots) { const a = Math.round(X(x)), b = Math.round(Y(y)); if (on(a, b)) px.rect(a, b, z, z, '#3a1a14'); }
    for (let i = -R; i < R; i++) { for (const [a, b] of [[cx + i, cy], [cx, cy + i]]) if (on(a, b)) px.rect(a, b, 2, 2, INK); for (const side of [-1, 1]) { const y = cy + i, x = cx + side * (R * 1.36 - Math.sqrt(Math.max(0, (R * .94) ** 2 - i * i))); if (on(x, y)) px.rect(x, y, 2, 2, INK); } }
    if (showHand) { const a = Math.round(X(hand[0])), b = Math.round(Y(hand[1])) - (drop ? 0 : 6); px.at(a, b); for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283; px.dot(Math.cos(t) * 11, Math.sin(t) * 11 + (drop ? 0 : 6), C.cream); } px.poly([[-7, -20], [7, -20], [7, -3], [-7, -3]], C.pink).poly([[-7, -20], [7, -20], [7, -15], [-7, -15]], C.blue).rect(-7, -4, 14, 3, '#3a1a14'); px.at(0, 0); }
  } });
  const c = s.canvas; c.tabIndex = 0; c.setAttribute('role', 'application'); 
  const at = e => { const [x, y] = s.from(e), q = Math.min(1, (s.w - 4) / B); return [(x - s.cx) / q + 80, (y - 98) / q + 80]; };
  const inside = ([x, y]) => Math.hypot(x - 80, y - 80) < 78;
  const stampIt = () => { press(...hand); last = [...hand]; drop = 1; showHand = true; s.paint(); setTimeout(() => { drop = 0; s.paint(); }, 130); };
  c.onpointerdown = e => { if (e.pointerType === 'mouse' && inside(at(e))) { hand = at(e); stampIt(); } }; c.onclick = e => { if (e.pointerType !== 'mouse' && inside(at(e))) { hand = at(e); stampIt(); } };
  c.onpointermove = e => { if (e.pointerType !== 'mouse') return; const p = at(e); c.style.cursor = inside(p) ? 'none' : ''; if (!inside(p)) return; hand = p; showHand = true; if (e.buttons && last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 13) stampIt(); else s.paint(); };
  c.onpointerleave = c.onblur = () => { hand = [...REST]; s.paint(); }; c.onfocus = () => { if (c.matches(':focus-visible')) { showHand = true; s.paint(); } };
  c.onkeydown = e => { const d = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key]; if (d) { const p = [hand[0] + d[0], hand[1] + d[1]]; if (inside(p)) hand = p; showHand = true; s.paint(); } else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) stampIt(); } else return; e.preventDefault(); };
  for (let y = 9; y < 154; y += 11.4) for (let x = 9; x < 154; x += 11.4) if (x + y * .55 < 65 + rnd() * 14) press(x + rnd() * 4, y + rnd() * 4);
  s.paint();
}

/* ---------- Free throw ---------- */
if ($('court')) {
  const G = 9.81, DX = 4.19, H0 = 2.1, RIM = 3.05, S = 24, H = 146, FL = 130; let X0 = 40, ball = [0, H0], trail = [], shot = null, net = 0, arm = 0;
  const X = x => X0 + x * S, Y = h => FL - h * S, height = (x, a, v) => H0 + x * Math.tan(a) - G * x * x / (2 * v * v * Math.cos(a) ** 2);
  const crossing = (a, v) => { const vy = v * Math.sin(a), d = vy * vy - 2 * G * (RIM - H0); return d < 0 ? null : v * Math.cos(a) * (vy + Math.sqrt(d)) / G; };
  const read = () => [$('ang').value * Math.PI / 180, $('spd').value / 10];
  const s = stage($('court'), { need: 150, h: H, label: 'A player at a free throw line, a basketball and a hoop on an outdoor court', draw(px, s) {
    const w = px.w; X0 = Math.round(s.cx - DX * S / 2 - 8); px.clear();
    const r = random(21); for (let a = -6; a < w;) { const bw = 16 + r() * 22 | 0, bh = 40 + r() * 46 | 0; px.rect(a, FL - bh, bw, bh, '#dc5a22').rect(a, FL - bh, bw, 1, '#f58a52'); for (let q = 4; q < bw - 4; q += 6) for (let z = 5; z < bh - 30; z += 8) if (r() > .5) px.rect(a + q, FL - bh + z, 2, 3, r() > .7 ? '#ffd95a' : '#c44c18'); a += bw + (r() * 8 | 0); }
    px.disc(w - Math.min(50, w * .12), 22, 11, ['#ffe9a8', '#ffd95a', '#f6bd3a'], { edge: false });
    for (let y = FL - 30; y < FL; y++) for (let x = 0; x < w; x++) if ((x + y) % 8 === 0 || (x - y + 800) % 8 === 0) px.dot(x, y, '#b9481a'); px.rect(0, FL - 31, w, 1, '#8a3312'); for (let x = 14; x < w; x += 46) px.rect(x, FL - 32, 2, 32, '#8a3312');
    px.rect(0, FL, w, H - FL, '#c9713d').rect(0, FL, w, 1, '#eda06c').rect(X0 + 6, FL, 3, 7, C.cream).rect(0, FL + 7, w, 1, C.cream).rect(0, H - 6, w, 6, C.wall); for (let x = 0; x < w; x += 7) px.rect(x, H - 7 - x % 2, 4, 2, '#a5552a');
    if (shot) { shot.t += s.dt * .95; arm = shot.t < .6 ? 1 : 0; const { t, vx, a, v, flight, made, off, stop } = shot; if (t < flight) { ball = [vx * t, height(vx * t, a, v)]; } else { const u = t - flight, top = made ? RIM : Math.max(.15, height(stop, a, v)), h = top + (made ? -1.2 : off[1]) * u - .5 * G * u * u; ball = [stop + off[0] * u, Math.max(.2, h)]; if (made) net = u < .45 ? 1 + Math.floor(u * 16) % 2 : 0; if (h <= .2) { shot.end(); shot = null; } } if (shot) trail.push([...ball]); }
    for (const [i, q] of trail.entries()) if (i % 2 === 0) px.rect(X(q[0]) - 1, Y(q[1]) - 1, 2, 2, C.cream);
    px.at(0, rise(s.pop, 120, .1)); const bx = X(4.67); px.poly([[bx + 9, Y(3.4)], [bx + 13, Y(3.4)], [bx + 13, FL + 3], [bx + 9, FL + 3]], '#4a4266').line([[bx, Y(3.3)], [bx + 10, Y(3)]], 1, '#4a4266').poly([[bx - 2, Y(4)], [bx + 1, Y(4)], [bx + 1, Y(2.9)], [bx - 2, Y(2.9)]], C.cream);
    const rx = X(DX), ry = Math.round(Y(RIM)); for (let j = 1; j < 10; j++) { const k = 6 - j * .32 + (net ? 1 : 0); for (const q of [-k, -k / 3, k / 3, k]) if ((j + Math.round(q)) % 2) px.dot(rx + q, ry + j + net * 2, C.cream); }
    px.at(X0 - 9, rise(s.pop, 60) + FL + 3 - (shot && shot.t < .3 ? 4 : 0)); person(px, { arm, shorts: true, step: 0 });
    px.at(0, 0); if (s.pop > .55) { const bX = Math.round(X(ball[0])), bY = Math.round(Y(ball[1])); px.disc(bX, bY, 4, ['#ffa06a', '#ee6f33', '#b9481a']).rect(bX - 4, bY, 8, 1, INK).rect(bX, bY - 4, 1, 8, INK); }
    px.at(0, rise(s.pop, 120, .1)).rect(rx - 7, ry, 14, 2, C.red).rect(rx + 6, ry, 6, 2, INK);
  } });
  const tell = t => { if ($('say').textContent !== t) $('say').textContent = t; };
  const preview = () => { shot = null; arm = 0; net = 0; const [a, v] = read(); trail = []; for (let x = .2; x <= 1.5; x += .1) trail.push([x, height(x, a, v)]); $('ao').textContent = $('ang').value + '°'; $('so').textContent = v.toFixed(1) + ' m/s'; $('ang').setAttribute('aria-valuetext', $('ang').value + ' degrees'); $('spd').setAttribute('aria-valuetext', v.toFixed(1) + ' meters per second'); ball = [0, H0]; tell('Press Shoot. If it misses, change the angle or the speed.'); if (calm) s.paint(); };
  const shoot = () => {
    const [a, v] = read(), land = crossing(a, v), miss = land === null ? null : land - DX, made = miss !== null && Math.abs(miss) <= .17, vx = v * Math.cos(a), ground = vx * (v * Math.sin(a) + Math.sqrt((v * Math.sin(a)) ** 2 + 2 * G * H0)) / G, wall = height(4.52, a, v), rim = !made && miss !== null && Math.abs(miss) < .4, board = !made && !rim && miss > 0 && wall > 2.8 && wall < 3.7, stop = made ? DX : rim ? land : board ? 4.52 : ground, off = rim ? [miss > 0 ? -1.7 : -.9, 2.6] : board ? [-2, 2.4] : [0, 0];
    const end = () => { arm = 0; net = 0; $('say').textContent = made ? 'Swish.' : miss === null ? 'It never gets up to the rim. Try more speed.' : `${Math.round(Math.abs(miss) * 100)} cm ${miss < 0 ? 'short' : 'long'}. Try again.`; };
    trail = []; tell('There it goes.'); if (calm) { for (let x = 0; x <= stop; x += .12) trail.push([x, Math.max(.15, height(x, a, v))]); ball = made ? [DX, RIM - .3] : [stop, Math.max(.2, height(stop, a, v))]; end(); s.paint(); return; }
    ball = [0, H0]; shot = { t: 0, a, v, vx, flight: stop / vx, made, off, stop, end };
  };
  let touched = false; for (const id of ['ang', 'spd']) $(id).addEventListener('input', () => { touched = true; preview(); }); $('shoot').onclick = () => { touched = true; shoot(); }; preview();
  demoOnce($('court'), () => touched, shoot);
}

/* ---------- Baritone sax: notes pop out of the bell while a key is held ---------- */
if ($('horn')) {
  let notes = [], wait = 0; const tint = ['#ffd95a', C.pink, '#8cc7e8', C.cream, '#ff9d5c'];
  stage($('horn'), { need: 124, h: 124, label: 'A brass baritone saxophone. Notes come out of the bell while you play.', draw(px, s) {
    const name = $('horn').dataset.note, x = s.cx - 58, puff = name ? Math.floor(s.t * 8) % 2 : 0, B = ['#ffe08a', '#e8a93a', '#a86a1e'], D = ['#f6c65a', '#c98528', '#8a5216']; px.clear();
    px.at(x, rise(s.pop, 124) + 10);
    const round = (cx, cy, rx, ry) => Array.from({ length: 24 }, (_, i) => [cx + Math.cos(i / 24 * 6.284) * rx, cy + Math.sin(i / 24 * 6.284) * ry]);
    const curve = p => p.slice(1, -2).flatMap((b, i) => { const a = p[i], c = p[i + 2], d = p[i + 3]; return [0, .2, .4, .6, .8].map(t => [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); });
    const tube = (p, r0, r1, col) => { const q = curve([p[0], ...p, p.at(-1)]).concat([p.at(-1)]), side = k => q.map((v, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = (r0 + (r1 - r0) * i / (q.length - 1)) * k; return [v[0] - (b[1] - a[1]) / l * r, v[1] + (b[0] - a[0]) / l * r]; }); px.poly([...side(1), ...side(-1).reverse()], col); };
    tube([[82, 15], [72, 10], [60, 8], [49, 12], [43, 21], [35, 28], [25, 27]], 1.8, 2.6, B); tube([[25, 27], [18, 21], [18, 12], [25, 6], [33, 8], [37, 16], [37, 28]], 2.6, 3.6, B);
    tube([[37, 26], [37, 50], [37, 74], [38, 90], [45, 101], [56, 104], [66, 98], [71, 86], [72, 78]], 3.6, 7, B);
    px.poly([[65, 82], [65, 72], [64, 64], [61, 57], [56 - puff, 51], [50 - puff, 47], [95 + puff, 47], [89 + puff, 51], [83, 57], [80, 64], [79, 72], [79, 82]], B).rect(66, 82, 13, 1, D[1]).rect(66, 84, 12, 1, D[2]); // the bell
    px.poly(round(72.5, 46, 23.5 + puff, 4.2), D).poly(round(72.5, 46, 18.5 + puff, 2.2), '#5a3310', { edge: false, flat: true });
    px.poly([[81, 11], [92, 15], [91, 20], [80, 17]], INK).rect(82, 14, 2, 3, '#d9dee6'); // mouthpiece and its ring
    px.line([[48, 32], [48, 86]], .7, D).line([[48, 60], [55, 66], [61, 66]], .7, D).disc(68, 68, 4, D).disc(68, 68, 2, '#fff1c4', { edge: false }).disc(55, 99, 3.4, D); for (const y of [36, 58, 80]) px.rect(43, y, 5, 1, D[2]);
    for (const [i, y] of [36, 47, 58, 69, 80].entries()) { const on = name === ['C', 'E♭', 'F', 'G', 'B♭'][i]; px.disc(on ? 38 : 36, y, 4, on ? ['#ffffff', '#fff1c4', '#e0c070'] : ['#fff1c4', '#f0cf7a', '#b98a34']).rect(on ? 37 : 35, y - 1, 2, 2, '#b98a34'); } 
    px.at(0, 0); wait -= s.dt; if (name && wait <= 0) { wait = .28; notes.push({ x: x + 72, y: 52, t: 0, k: notes.length + Math.floor(s.t * 3), c: tint[['C', 'E♭', 'F', 'G', 'B♭'].indexOf(name)] }); }
    notes = notes.filter(n => { n.t += s.dt; const y = n.y - n.t * 22, dx = Math.round(Math.sin(n.t * 4 + n.k) * 3 + n.t * (14 + n.k % 3 * 7)); if (n.t > 2) return false; if (n.t > 1.6 && Math.floor(n.t * 12) % 2) return true; px.at(n.x + dx, y).disc(0, 0, 3, n.c, { flat: true }).rect(2, -11, 2, 11, INK).rect(1, -11, 2, 10, n.c); if (n.k % 2) px.rect(3, -11, 5, 2, n.c).rect(6, -9, 2, 3, n.c); return true; }); px.at(0, 0);
  } });
}
/* ---------- Baritone sax keys ---------- */
if ($('keys')) {
  const notes = [['C', 65.41], ['E♭', 77.78], ['F', 87.31], ['G', 98], ['B♭', 116.54]]; // low concert pitches a baritone sax can play
  const horn = $('horn'); let audio, tone, gain, air = 1, held = false, down = null, last = 0;
  const say = t => { if ($('breath').textContent !== t) $('breath').textContent = t; };
  const begin = (btn, hz) => {
    if (down === btn) return;
    end();
    try {
      audio ||= new AudioContext(); audio.resume();
      gain = audio.createGain(); gain.gain.setValueAtTime(0, audio.currentTime); gain.gain.linearRampToValueAtTime(.22, audio.currentTime + .06);
      const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(300, audio.currentTime); filter.frequency.linearRampToValueAtTime(1150, audio.currentTime + .12);
      tone = [0, 4].map(cents => { const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = cents; o.connect(filter); o.start(); return o; });
      filter.connect(gain).connect(audio.destination);
    } catch { tone = null; } // no sound available: the breath still moves
    down = btn; btn.classList.add('is-down'); if (horn) horn.dataset.note = btn.textContent; run();
  };
  const end = () => {
    if (!down) return;
    down.classList.remove('is-down'); down = null; if (horn) horn.dataset.note = '';
    if (tone) { const t = audio.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, .05); tone.forEach(o => o.stop(t + .4)); tone = null; }
  };
  let ticking = false;
  const run = () => { if (!ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } };
  const tick = now => {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    air = clamp(air + (down ? -dt / 6 : held ? 0 : dt / 1.6), 0, 1);
    $('air').style.setProperty('--air', air);
    if (down && air === 0) { end(); say('Out of air. Let go to breathe.'); }
    else if (down) say('Playing');
    else if (air === 1) say('Full breath');
    if (down || (air < 1 && !held)) requestAnimationFrame(tick); else ticking = false;
  };
  for (const [name, hz] of notes) {
    const b = document.createElement('button');
    b.textContent = name; b.setAttribute('aria-label', 'Play ' + name.replace('♭', ' flat'));
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); held = true; begin(b, hz); };
    const free = () => { held = false; end(); if (air < 1) run(); };
    b.onpointerup = b.onpointercancel = b.onblur = b.onkeyup = free;
    b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); held = true; begin(b, hz); } };
    b.oncontextmenu = e => e.preventDefault();
    $('keys').append(b);
  }
}


/* ---------- Pip, the animated volleyball coach, sets a ball to herself. A tap asks for a high one ---------- */
if ($('pip')) {
  const H = 146, F = 130, SK = ['#ffd9bd', '#f3b591', '#cf8663'], HR = ['#8a5636', '#64391f', '#432412'], TL = ['#37c2bd', '#149a97', '#0c6d6c'];
  let t = 0, high = false, next = false;
  const pip = (px, up, look, sway, blink) => { // feet at 0, 0. up: 0 hands loaded, 1 arms straight
    const y = up ? -1 : 1, hand = up ? [[-9, -73], [9, -73]] : [[-10, -66], [10, -66]];
    px.poly([[9, -57 + y], [15, -58 + y], [20 + sway, -48 + y], [21 + sway * 2, -34 + y], [17 + sway * 2, -26 + y], [15 + sway, -36 + y], [10, -46 + y]], HR);
    for (const x of [-4.5, 4.5]) { px.line([[x, -18], [x * 1.1, -9 + y], [x * 1.1, -3]], 2.1, SK); px.poly([[x - 3, -13 + y], [x + 3, -13 + y], [x + 3, -8 + y], [x - 3, -8 + y]], ['#ffffff', C.cream, '#cfc3ab']); px.poly([[x * 1.1 - 3, -4], [x * 1.1 + 3, -4], [x * 1.1 + 4, 0], [x * 1.1 - 4, 0]], ['#ffffff', C.cream, '#cfc3ab']).rect(Math.round(x * 1.1) - 3, -1, 7, 1, TL[1]); }
    px.poly([[-8, -24 + y], [8, -24 + y], [9, -15 + y], [1, -15 + y], [0, -17 + y], [-1, -15 + y], [-9, -15 + y]], '#23305c');
    px.rect(-2, -40 + y, 5, 5, SK[2]);
    px.poly([[-8, -37 + y], [-3, -38 + y], [0, -35 + y], [3, -38 + y], [8, -37 + y], [9, -31 + y], [8, -23 + y], [-8, -23 + y], [-9, -31 + y]], TL);
    for (const [a, b] of [[-3, -37], [-2, -36], [-1, -35], [0, -34], [1, -35], [2, -36], [3, -37]]) px.dot(a, b + y, C.cream);
    px.rect(-2, -32 + y, 5, 1, C.cream).dot(2, -31 + y, C.cream).dot(1, -30 + y, C.cream).dot(1, -29 + y, C.cream).dot(0, -28 + y, C.cream).dot(0, -27 + y, C.cream).rect(-8, -24 + y, 17, 1, C.cream);
    px.disc(-12, -48 + y, 2.2, SK).disc(12, -48 + y, 2.2, SK);
    px.poly([[-12, -58 + y], [12, -58 + y], [12.6, -47 + y], [9, -40 + y], [4, -37 + y], [-4, -37 + y], [-9, -40 + y], [-12.6, -47 + y]], SK);
    px.poly([[-13, -47 + y], [-14, -57 + y], [-10, -64 + y], [-3, -67 + y], [5, -67 + y], [11, -63 + y], [14, -56 + y], [13, -47 + y], [11, -52 + y], [8, -57 + y], [2, -60 + y], [-3, -57 + y], [-9, -55 + y], [-11, -51 + y]], HR);
    for (const [a, b, w] of [[-8, -63, 5], [-2, -65, 6], [6, -62, 3], [-11, -59, 3]]) px.rect(a, b + y, w, 1, HR[0]); px.rect(12, -60 + y, 3, 4, TL[1]);
    for (const e of [-6, 5]) { if (blink) px.rect(e - 2, -48 + y, 5, 1, INK); else px.rect(e - 2, -51 + y, 5, 6, C.cream).rect(e - 1, -51 + y + (look ? 0 : 1), 3, 4, '#7a3f1d').rect(e, -50 + y + (look ? 0 : 1), 1, 2, INK).dot(e - 1, -51 + y + (look ? 0 : 1), '#ffffff').rect(e - 2, -52 + y, 5, 1, INK); px.rect(e - 2, -54 + y, 4, 1, HR[1]); }
    px.rect(0, -45 + y, 2, 1, SK[2]).rect(-9, -44 + y, 2, 1, '#f08f7e').rect(8, -44 + y, 2, 1, '#f08f7e').rect(-4, -43 + y, 9, 1, C.cream).rect(-3, -42 + y, 7, 1, '#9c2d33').rect(-2, -41 + y, 5, 1, '#e0707a').dot(-5, -44 + y, INK).dot(5, -44 + y, INK);
    hand.forEach(([hx, hy], i) => { const f = i ? 1 : -1; px.line([[f * 8, -34 + y], [f * (up ? 15 : 18), (up ? -50 : -47) + y], [hx, hy + 2]], 1.8, SK); px.poly([[hx - 3, hy - 3], [hx + 2, hy - 3], [hx + 3, hy + 1], [hx, hy + 3], [hx - 3, hy + 1]], SK); });
  };
  const s = stage($('pip'), { need: 150, h: H, label: 'Pixel Pip, an animated girl with a brown ponytail and a teal number 7 jersey, sets a volleyball above her head in a gym', draw(px, s) {
    const w = px.w, c = s.cx, r = random(12); px.clear('#12573a');
    px.rect(0, 44, w, F - 44, '#17694a').rect(0, 44, w, 1, '#2c8a63'); for (let i = 0; i < 4; i++) { const y = 84 + i * 11; px.rect(0, y, w, 1, '#2c8a63').rect(0, y + 1, w, 2, '#0f4c34'); for (let x = 4 + i * 5; x < w; x += 13 + (r() * 9 | 0)) { if (Math.abs(x - c) < 34) continue; const k = ['#1f7d59', '#238a62', '#1b7050'][r() * 3 | 0], hop = !calm && high && Math.floor(s.t * 6 + x) % 3 === 0 ? 1 : 0; px.rect(x, y - 7 - hop, 7, 7, k).rect(x + 1, y - 12 - hop, 5, 5, k); } }
    px.rect(0, F, w, H - F, '#d99a5b').rect(0, F, w, 1, '#f3c48b').rect(0, F + 4, w, 1, C.cream); for (let x = 7; x < w; x += 26) px.rect(x, F + 6, 1, 3, '#b87a40').rect(x + 13, F + 10, 1, 3, '#b87a40');
    const nx = Math.min(w - 16, c + 62); px.at(0, rise(s.pop, 100, .1)); px.rect(nx, 52, 3, F - 50, INK).rect(nx + 1, 53, 1, F - 52, '#c9ced6'); for (let y = 60; y < 86; y += 4) px.rect(nx + 3, y, w - nx, 1, '#0b3625'); for (let x = nx + 6; x < w; x += 4) px.rect(x, 58, 1, 28, '#0b3625'); px.rect(nx + 3, 56, w - nx, 3, C.cream).rect(nx + 3, 86, w - nx, 2, C.cream);
    const T = high ? 1.5 : 1.05; t += calm ? 0 : s.dt; if (t > T) { t = 0; high = next; next = false; }
    const k = calm ? .5 : clamp((t - .12) / (T - .12)), up = t > .1 && t < .42 || calm, top = high ? 44 : 22, by = F - 78 - top * 4 * k * (1 - k);
    px.at(c, rise(s.pop, 100) + F + 3); pip(px, up, by > 20, calm ? 0 : Math.round(Math.sin(s.t * 5) * 1.6), !calm && s.t % 3.1 < .16);
    px.at(c, rise(s.pop, 100)); const b = Math.round(by); px.disc(0, b, 7, ['#ffffff', '#f6efe0', '#cfc3ab']); const q = calm ? 0 : Math.floor(s.t * 6) % 2; px.line([[-6, b - 2 + q], [0, b - q], [6, b + 2 - q]], .7, TL[1], { edge: false, flat: true }).line([[-1, b - 6], [1 - q * 2, b], [2, b + 6]], .7, '#ffd23f', { edge: false, flat: true });
  } });
  const ask = () => { next = true; }; $('set').onclick = ask; s.canvas.onclick = ask; s.canvas.style.cursor = 'pointer';
}
{ const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (to) {
  const keep = new ResizeObserver(() => to.scrollIntoView({ behavior: 'instant' })), stop = () => keep.disconnect(); keep.observe(document.body);
  for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, stop, { once: true, passive: true }); setTimeout(stop, 4000);
} }
