import { stage, clock, spring, tween, onArrive, reduced, ease, world, wideView } from '../paper.js';
import { ink } from './myta-ink.js';
import * as A from './myta-art.js';
const wait = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms)), PEN = '#22307c', RED = '#d8322b';
const APP = { slip: ['Hmm, take another look', 'Look at your second line. You took the derivative of the outside, but what happens to the 3x² inside it?'], h1: ['Hint 1', 'What two functions are stacked inside each other in sin(3x²)?'], h2: ['Hint 2', 'This is a job for the chain rule: what do you multiply the outer derivative by?'], got: ['You got it!', 'Yes! You remembered to multiply by the inside’s derivative.'] };
const OURS = { hello: ['One step here is wrong', 'Can you spot it? Draw a circle around it.'], first: ['That line is fine', 'It’s just the problem copied down. Look at the next one.'], left: ['So close', 'Right line. That part is fine, look further along it.'], none: ['Nothing there', 'Circle something on the page.'] };

export async function mount(root) {
  const el = root.querySelector('.myta-stage'), live = root.querySelector('[data-live]'), ask = root.querySelector('[data-ask]'), picks = root.querySelector('[data-picks]');
  const phone = matchMedia('(max-width:700px)').matches, L = phone
    ? { w: 160, h: 220, page: [4, 132, 152], tx: 8, mk: [83, 61], tiles: [[3, 109], [42, 109], [22, 86]], bub: [5, 150, 57], tail: 'down', rest: [121, 147], plane: [80, 146], sun: [36, 92], star: [131, 73], land: [96, 118, 150], k: .9 }
    : { w: 250, h: 175, page: [9, 76, 180], tx: 27, mk: [117, 5], tiles: [[201, 74], [201, 104], [201, 134]], bub: [8, 107, 63], tail: 'right', rest: [204, 88], plane: [150, 116], sun: [212, 50], star: [157, 74], land: [56, 78, 112], k: 1 };
  if (phone) OURS.hello[1] = 'Can you spot it? Tap it, or circle it.';
  const st = await stage(el, 'myta', { w: L.w * 4, h: L.h * 4 }), [cv, small] = A.canvas(L.w, L.h), [ringC, rg] = A.canvas(L.w, L.h), [PX, PY, PW] = L.page, TX = PX + L.tx, BASE = [34, 54, 74];
  cv.className = 'myta-canvas'; el.prepend(cv);
  let g = small, big = null, V = null; // big: the full-section picture, while the window is wide enough for it
  const at = v => { const x0 = -v.ox, y0 = -v.oy, x1 = v.W - v.ox, y1 = v.H - v.oy, desk = Math.max(PY + 88, Math.min(y1 - 46, PY + 134)); return { x0, y0, x1, y1, desk } }, E0 = { x0: 0, y0: 0, x1: L.w, y1: L.h }; let E = E0;
  const sky = A.sky(L.w, L.h), suns = [A.sun(20, 0), A.sun(20, 1), A.sun(20, 0, true), A.sun(20, 1, true)], far = A.far(80), mid = A.mid(110), near = A.near(240), pencilPic = A.pencil(), bigStar = A.star(), smallStar = A.star(7);
  const clouds = [[-6, phone ? 66 : 10, 0], [phone ? 104 : 74, phone ? 70 : 26, 1], [phone ? 48 : 178, phone ? 18 : 12, 2]].map(([x, y, k]) => ({ x, y, pic: A.cloud(k), v: .25 })), high = [];
  const L1 = ink('y = sin(3x²)'), L2 = ink('dy/dx = cos(3x²) · 6x'), L3 = ink('= 6x cos(3x²)'), short = ink('dy/dx = cos(3x²)').px.length;
  const tiles = ['3x', '6x', '2x'].map((label, i) => { const t = ink('· ' + label); return { label, pic: A.tile(t.px, t.w), x: L.tiles[i][0], y: L.tiles[i][1], home: L.tiles[i], sp: spring(120, { k: 150, c: 13 }), wob: spring(0, { k: 420, c: 10 }), show: true } });
  const prob = document.createElement('p'); prob.className = 'myta-prob'; prob.setAttribute('aria-hidden', 'true'); prob.textContent = 'Problem 2a. Find dy/dx for y = sin(3x²)'; el.append(prob);
  const bub = document.createElement('div'); bub.className = 'myta-bubble'; bub.setAttribute('aria-hidden', 'true'); bub.innerHTML = '<strong></strong><p></p>'; bub.hidden = true; el.append(bub);
  const tail = Object.fromEntries(Object.entries(A.TAILS).map(([k, rows]) => { const [c, q] = A.canvas(7, 7); rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && A.box(q, x, y, 1, 1, ch === 'W' ? '#fffaf0' : A.INK))); c.className = 'myta-tail'; return [k, c] }));
  const P = () => st.u * 4;
  function place() {
    const p = P(), fly = state === 'fly', side = fly ? 'down' : L.tail; el.style.setProperty('--fs', (phone ? 14 : p < 2.6 ? (big ? 15 : 13) : p < 3.6 ? 16 : 5 * p) + 'px');
    prob.style.cssText = `left:${TX * p}px;top:${PY * p}px;height:${15 * p}px;line-height:${15 * p}px`;
    bub.style.height = ''; const bw = big && !phone && p < 2.6 ? 136 : L.bub[1], bx = L.bub[0] + L.bub[1] - bw; bub.style.width = bw * p + 'px'; const h = Math.ceil(bub.offsetHeight / p - .01), top = fly ? (big ? 42 - h : 6) : Math.max(E.y0 + (big ? 14 : 5), L.bub[2] - h); bub.style.height = h * p + 'px'; bub.style.left = bx * p + 'px'; bub.style.top = top * p + 'px';
    const t = tail[side]; if (t.parentElement !== bub) { bub.querySelector('canvas')?.remove(); bub.append(t) } t.style.width = t.style.height = 7 * p + 'px'; t.style.left = (side === 'right' ? bw : phone ? (fly ? 70 : 98) : 88 + L.bub[0] - bx) * p + 'px'; t.style.top = (side === 'right' ? Math.min(h - 10, 50 - top) : h) * p + 'px';
  }

  let state = 'find', busy = false, touched = false, queued = null, tries = 0, drawing = null, q = 0, qa = 0, typing = 0, scroll = 0, fly = null;
  const pageY = spring(0, { k: 260, c: 13 }), px = spring(L.rest[0], { k: 260, c: 26 }), py = spring(L.rest[1], { k: 260, c: 26 });
  const mk = { show: false, front: false, y: 78, v: 0, mood: 'idle', dx: 0, squash: 0, air: false, gone: false }, mark = { box: 0, col: RED, ring: false }, page = { show: true, l2: short, l3: 0, star: 0 }, craft = { fold: -1, fx: 0, fy: 0, on: false, x: 0, y: 0, r: 0, seat: 0, rider: false }; let dashes = [];
  const jump = v => { mk.v = -v; mk.air = true };
  const setBub = b => { bub.hidden = !b };
  function tell([t, b], kind = '', quiet) {
    bub.dataset.kind = kind; const s = bub.firstChild, p = s.nextSibling; s.textContent = t; p.textContent = b; setBub(true); place(); bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); if (!quiet) live.textContent = /[!?.]$/.test(t) ? `${t} ${b}` : `${t}. ${b}`;
    if (reduced) return; const id = ++typing, i = document.createElement('i'); i.textContent = b; p.replaceChildren('', i); let n = 0; const tick = () => { if (id !== typing) return; n = Math.min(b.length, n + 2); p.firstChild.data = b.slice(0, n); i.textContent = b.slice(n); if (n < b.length) setTimeout(tick, 32); else tell.done = q }; tell.done = Infinity; setTimeout(tick, 120);
  }
  tell.done = 0; const hush = () => { typing++; tell.done = 0; setBub(false) };
  const lock = on => picks.querySelectorAll('button').forEach(b => b.setAttribute('aria-disabled', on));
  function options(text, list) { const had = picks.contains(document.activeElement); ask.textContent = text; picks.replaceChildren(...list.map(([label, fn, aria]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = label; if (aria) b.setAttribute('aria-label', aria); b.addEventListener('click', () => { touched = true; if (b.getAttribute('aria-disabled') === 'true') return; busy ? queued = fn : fn() }); return b })); if (had) picks.querySelector('button')?.focus({ preventScroll: true }) }
  const free = () => { busy = false; const f = queued; queued = null; f?.() };
  const put = (list, n, x, y, col = PEN) => { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(x + list[i][0], y + list[i][1], 1, 1) };
  const strip = (pic, off, y) => { const w = pic.width; let x = -(((Math.round(off) % w) + w) % w); while (x > E.x0) x -= w; for (; x < E.x1; x += w) if (x + w > E.x0) g.drawImage(pic, x, y) };
  const things = {}, lift = spring(0, { k: 60, c: 14 }), rise = spring(0, { k: 30, c: 9 }), birds = [], far2 = []; let bigSky, back, table, rail;
  function layout(v) {
    big = V = v; E = at(v); const { x0, y0, x1, y1, desk } = E, r = i => (i * .618 + .13) % 1; back ||= A.back(); things.mug ||= A.mug(); for (const k of ['books', 'apple', 'eraser', 'ruler', 'ball']) things[k] ||= A[k]();
    bigSky = A.sky(v.W, v.H, A.HIGH, 104 - y0); table = A.desk(v.W, y1 - desk, x0); rail = A.ledge(PW + 24);
    high.length = 0; const n = Math.ceil(v.W / 92); for (let i = 0; i < n; i++) high.push({ x: x0 + (i + r(i) * .6) * v.W / n, y: Math.round(y0 + 13 + r(i * 3 + 1) * Math.max(8, -y0 - 22)), pic: A.cloud(i % 3), v: .12 + r(i) * .14 });
    if (!far2.length) { far2.push({ x: x0 + 40, y: 8, v: .7 }, { x: x1 - 90, y: 24, v: .5 }); for (let i = 0; i < 5; i++) birds.push({ x: x1 - 40 + [0, 8, 9, 17, 19][i], y: [0, -5, 5, -9, 9][i] }) } if (state === 'fly') lift.x = lift.to;
  }
  const glider = (x, y) => { x = Math.round(x); y = Math.round(y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const s of [[[13, 0], [-7, -5], [-3, 1]], [[13, 0], [-3, 1], [-1, 5]], [[13, 0], [-9, 3], [-3, 0]]]) A.poly(g, s.map(p => [x + p[0] + a, y + p[1] + b]), '#6b4a86'); A.poly(g, [[x + 13, y], [x - 7, y - 5], [x - 3, y + 1]], '#dbe4f2'); A.poly(g, [[x + 13, y], [x - 3, y + 1], [x - 1, y + 5]], '#9fb0d0'); A.poly(g, [[x + 13, y], [x - 9, y + 3], [x - 3, y]], '#fffaf0') };
  const drawBack = () => {
    g.drawImage(bigSky, E.x0, E.y0); g.drawImage(suns[Math.floor(q / 6) % 2 + (page.star || state === 'fly' ? 2 : 0)], L.sun[0] - 29, L.sun[1] - 29 - Math.round(rise.x)); strip(back, scroll * .08 + 40, 4); for (const c of high) g.drawImage(c.pic, Math.round(c.x), c.y); for (const p of far2) glider(p.x, p.y + Math.sin(q * .07 + p.v * 9) * 3);
    strip(far, scroll * .2, L.land[0]); birds.forEach((b, i) => A.bird(g, b.x, b.y + 26 + Math.sin(q * .1) * 3, (q + i) % 6 < 3)); strip(mid, scroll * .5, L.land[1]); strip(near, scroll, L.land[2]);
  };
  const drawDesk = () => {
    const d = E.desk + Math.round(lift.x), hop = Math.min(3, Math.round(Math.abs(pageY.x) * .5)), stand = (pic, x, y, j = 1) => { A.box(g, x + 3, d + y - 2, pic.width - 1, 3, '#8f5226'); g.drawImage(pic, x, d + y - pic.height + 1 - hop * j) }; if (d > E.y1) return;
    g.drawImage(table, E.x0, d); stand(things.apple, PX - 32, 11); const m = PX + PW; stand(things.mug, m + 54, 10); stand(things.ball, m + 26, 8); stand(things.ruler, m + 34, 34, 0); stand(things.eraser, m + 20, 22); stand(things.books, E.x1 - 90, E.y1 - E.desk > 58 ? 28 : 13); stand(things.ball, PX - 22, 28);
  };
  function drawMonkey() { const s = mk.squash > 0 ? 4 : mk.air && mk.v < -150 ? -4 : 0, look = { flip: true, bob: q % 14 < 7 ? 0 : 1, blink: q % 41 < 2 && mk.mood !== 'happy', talk: !bub.hidden && tell.done === Infinity && q % 4 < 2 && mk.mood !== 'cheer' }; g.drawImage(A.monkey(mk.mood, look), 0, 0, 74, 74, L.mk[0] + mk.dx - s / 2, Math.round(L.mk[1] + mk.y) + s, 74 + s, 74 - s) }
  function drawPage() {
    const y = PY + Math.round(pageY.x), low = big ? E.desk + 12 : L.h + 40, h = low - y; if (big) { for (const [i, c] of [[5, '#d9cba6'], [3, '#f3ead2']]) { A.box(g, PX + i - 1, y + i - 1, PW + 2, h - i, A.INK); A.box(g, PX + i, y + i, PW, h - i, c) } g.save(); g.beginPath(); g.rect(E.x0, E.y0, E.x1 - E.x0, low - E.y0); g.clip() } else A.box(g, PX + 3, y + 3, PW, h, 'rgba(31,19,12,.35)'); A.box(g, PX - 1, y - 1, PW + 2, h, A.INK); A.box(g, PX, y, PW, h, '#fffaf0'); A.box(g, PX, y, PW, 15, '#ffe9a8'); A.box(g, PX, y, PW, 1, '#fff6d6'); A.box(g, PX, y + 15, PW, 1, A.INK); A.box(g, PX + PW - 1, y + 16, 1, h, '#dcd3bd');
    for (let i = 0; i < 7; i++) A.box(g, PX, y + 39 + i * 20, PW - 1, 1, '#a5cdec'); if (!phone) { A.box(g, PX + 21, y + 16, 1, h, '#f0909f'); for (const [t, col, dim] of [[28, '#7d78d6', '#5a55b8'], [68, '#3a9c68', '#237649']]) { A.box(g, PX + 7, y + t, 7, 7, A.INK); A.box(g, PX + 8, y + t + 1, 5, 5, col); A.box(g, PX + 8, y + t + 1, 5, 1, dim); A.box(g, PX + 7, y + t + 7, 7, 1, '#dcd3bd') } }
    if (mark.box) { const m = mark.box - 1, [x0, y0, x1, y1] = spots[2].b, X = x0 - 3 - m, Y = y0 + y - PY - m, W = x1 - x0 + 7 + m * 2, H = y1 - y0 + m * 2; A.box(g, X, Y, W, H, m ? '#fff' : mark.col); A.box(g, X + 2, Y + 2, W - 4, H - 4, mark.col === RED ? '#ffdcd5' : '#d3f3dc'); if (!m) { A.box(g, X, Y, W, 1, mark.col === RED ? '#ff7a5c' : '#63c98a'); for (const [a, b] of [[-1, -1], [W - 4, -1], [-1, H - 4], [W - 4, H - 4]]) A.box(g, X + a, Y + b, 5, 5, mark.col); A.box(g, X + 2, Y + 2, W - 4, H - 4, mark.col === RED ? '#ffdcd5' : '#d3f3dc') } }
    put(L1.px, L1.px.length, TX, y + BASE[0]); put(L2.px, page.l2, TX, y + BASE[1]); put(L3.px, page.l3, TX, y + BASE[2]);
    if (page.star) { const s = Math.round(38 * page.star); g.drawImage(bigStar, Math.round(PX + L.star[0] - s / 2), Math.round(y + L.star[1] - s / 2), s, s) }
    if (big) g.restore(); if (mark.ring) g.drawImage(ringC, 0, y - PY);
  }
  function drawCraft() {
    if (craft.fold >= 0) A.foldPose(g, craft.fold, craft.fx, craft.fy, L.k);
    if (craft.fold === 0) { const x = craft.fx - Math.round(84 * L.k) + 1, y = craft.fy - Math.round(56 * L.k) + 1; A.box(g, x, y, Math.round(168 * L.k) - 1, 14, '#ffe9a8'); [L1, L2, L3].forEach((l, i) => put(l.px, l.px.length, x + (phone ? 6 : 18), y + BASE[i])); g.drawImage(bigStar, Math.round(x + (phone ? 128 : 140)) - 19, y + 76 - 19 - (phone ? 6 : 0)) }
    if (!craft.on) return;
    const { x, y, r } = craft, a = r / 57.296, c = Math.cos(a), s = Math.sin(a); for (const d of dashes) A.box(g, Math.round(d.x), Math.round(d.y), d.w, 2, '#fffaf0');
    A.plane(g, 'back', x, y, r, L.k); if (craft.rider) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.round(r / 6) * 6 / 57.296); g.drawImage(A.monkey(mk.mood, { bob: q % 10 < 5 ? 0 : 1 }), -50, -69 + Math.round(craft.seat)); g.restore() }
    A.plane(g, 'front', x, y, r, L.k); g.drawImage(smallStar, Math.round(x + (-40 * c - 9 * s) * L.k) - 9, Math.round(y + (-40 * s + 9 * c) * L.k) - 9);
  }
  function render() {
    if (big && !wideView.matches) { big = null; E = E0; place() } else if (!big && V && wideView.matches) { layout(V); place() } g = big ? big.g : small; if (big) { g.setTransform(1, 0, 0, 1, big.ox, big.oy); drawBack(); drawDesk() } else { g.drawImage(sky, 0, 0); g.drawImage(suns[Math.floor(q / 6) % 2], L.sun[0] - 29, L.sun[1] - 29); strip(far, scroll * .2, L.land[0]); for (const c of clouds) g.drawImage(c.pic, Math.round(c.x), c.y); strip(mid, scroll * .5, L.land[1]); strip(near, scroll, L.land[2]) }
    if (mk.show && !mk.front) drawMonkey(); if (page.show) drawPage(); if (big && lift.x < 80) g.drawImage(rail, PX - 12, E.desk + 7 + Math.round(lift.x)); if (mk.show && mk.front) drawMonkey();
    for (const t of tiles) if (t.show && t.sp.x < 115) g.drawImage(t.pic, Math.round(t.x + t.wob.x), Math.round(t.y + t.sp.x));
    drawCraft(); if (state === 'find' || state === 'write') g.drawImage(pencilPic, Math.round(px.x) - 3, Math.round(py.x) - 3 + (q % 12 < 6 || state === 'write' || drawing ? 0 : 1));
  }
  function frame(t, dt) {
    for (const s of [pageY, px, py, lift, rise]) s.step(dt); for (const k of tiles) { k.sp.step(dt); k.wob.step(dt) }
    if (mk.air) { mk.v += 950 * dt; mk.y += mk.v * dt; if (mk.v > 0 && !mk.gone) { mk.front = true; if (mk.y >= 0) { mk.y = 0; mk.v = 0; mk.air = false; mk.squash = .11; pageY.kick(38) } } if (mk.gone && mk.y < -90) { mk.show = mk.air = false } } else mk.squash = Math.max(0, mk.squash - dt);
    if ((qa += dt) > 1 / 12) { qa = 0; q++; for (const c of clouds) { c.x -= state === 'fly' ? 2 : .25; if (c.x < E.x0 - 66) c.x = E.x1 + 8 } if (big) { const span = E.x1 - E.x0 + 90, fast = state === 'fly' ? 4 : 0; for (const c of high) { c.x -= c.v + fast * .3; if (c.x < E.x0 - 75) c.x += span } for (const p of far2) { p.x += p.v; if (p.x > E.x1 + 20) p.x -= span } const lead = birds[0]; for (const b of birds) b.x -= .45 + fast * .4; if (lead.x < E.x0 - 40) for (const b of birds) b.x += span } if (state === 'fly') scroll += 3; dashes = dashes.filter(d => { d.x -= 3; return q - d.q < 20 }) }
    if (page.show) prob.style.transform = `translateY(${Math.round(pageY.x) * P()}px)`; fly?.(); render();
  }
  const area = (t, a, b, i) => { const { at } = ink(t); return [TX + at[a], PY + BASE[i] - 16, TX + at[b] - 1, PY + BASE[i] + 6] };
  const spots = [{ t: 'y = sin(3x²)', b: area('y = sin(3x²)', 0, 12, 0), no: OURS.first }, { t: 'dy/dx', b: area('dy/dx = cos(3x²)', 0, 5, 1), no: OURS.left }, { t: 'cos(3x²)', b: area('dy/dx = cos(3x²)', 8, 16, 1), yes: true }];
  const clearRing = () => { rg.clearRect(0, 0, L.w, L.h); mark.ring = false };
  function stroke(a, b) { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); mark.ring = true; for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + (b[0] - a[0]) * i / n), y = Math.round(a[1] + (b[1] - a[1]) * i / n); A.box(rg, x - 1, y, 3, 1, RED); A.box(rg, x, y - 1, 1, 3, RED); A.box(rg, x, y - 1, 1, 1, '#ff7a5c') } }
  const pencilTo = (x, y, now) => { px.to = x; py.to = y; if (now) { px.x = x; py.x = y } }, rest = () => pencilTo(...L.rest);
  const poof = () => { if (!mark.ring) return; const D = rg.getImageData(0, 0, L.w, L.h).data, pts = []; for (let i = 3; i < D.length; i += 4 * 97) if (D[i]) pts.push(i >> 2); clearRing(); pts.slice(0, 5).forEach(i => st.scraps(i % L.w * 4, (i / L.w | 0) * 4, [RED, '#ff7a5c'], 3, .35)) };
  const loopAround = b => { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2 + 1, rx = (b[2] - b[0]) / 2 + 7, ry = (b[3] - b[1]) / 2 + 2; return Array.from({ length: 45 }, (_, i) => { const a = -2.3 + i / 44 * 6.7, k = 1 + .05 * Math.sin(i * .5); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] }) };
  async function drawLoop(spot) {
    busy = true; clearRing(); mk.mood = 'think'; const pts = loopAround(spot.b); pencilTo(...pts[0]); await wait(280); let last = 0;
    await tween(560, t => { const n = Math.round(t * (pts.length - 1)); for (; last < n; last++) stroke(pts[last], pts[last + 1]); pencilTo(...pts[n], true) }, { ease: ease.inOut }); judge(spot);
  }
  async function judge(spot) {
    busy = true; rest(); if (!spot) { mk.mood = 'idle'; tell(OURS.none); await wait(500); poof(); return free() }
    if (spot.yes) {
      state = 'fix'; mk.mood = 'alert'; jump(150); await wait(150); clearRing(); for (const m of [5, 3, 1]) { mark.box = m; await wait(84) } pageY.kick(50); st.scraps((spot.b[0] + spot.b[2]) * 2, spot.b[1] * 4, [RED, '#ff7a5c', '#fffaf0'], 9, .6);
      await wait(220); tell(APP.slip); tiles.forEach((k, i) => setTimeout(() => { k.sp.to = 0 }, 500 + i * 110)); options('Pick the missing piece', tiles.map(k => ['· ' + k.label, () => pick(k), 'Multiply by ' + k.label])); hintSoon();
    } else { await wait(120); mk.mood = 'think'; tell(spot.no); for (let i = 0; i < 6; i++) { mk.dx = i % 2 ? 2 : -2; await wait(84) } mk.dx = 0; await wait(500); poof(); mk.mood = 'idle' }
    free();
  }
  let hintT; const hintSoon = () => { clearTimeout(hintT); hintT = setTimeout(() => { if (state !== 'fix' || tries > 1) return; hint(); hintSoon() }, 9000) };
  const hint = () => { mk.mood = 'happy'; jump(90); tell(tries++ % 2 ? APP.h2 : APP.h1) };
  async function pick(k) {
    if (busy || state !== 'fix') return; busy = true; if (k.label !== '6x') { k.wob.kick(110); hint(); hintSoon(); await wait(350); return free() }
    clearTimeout(hintT); state = 'write'; lock(true); mk.mood = 'happy'; hush(); tiles.forEach(o => { if (o !== k) o.sp.to = 130 }); pencilTo(...L.rest, true);
    const x0 = k.x, y0 = k.y, x1 = TX + L2.at[17] - 6, y1 = PY + BASE[1] - 16; await tween(460, t => { k.x = x0 + (x1 - x0) * t; k.y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 26 }, { ease: ease.inOut });
    k.show = false; page.l2 = L2.px.length; pageY.kick(60); mark.col = '#1f8a55'; st.scraps((x1 + 19) * 4, (y1 + 10) * 4, ['#ffcf3a', '#fff0a8', '#fffaf0'], 14, .7); await wait(420); mark.box = 0;
    pencilTo(TX, PY + BASE[2]); await wait(200); await tween(900, t => { page.l3 = Math.round(t * L3.px.length); const p = L3.px[Math.max(0, page.l3 - 1)]; pencilTo(TX + p[0], PY + BASE[2] + p[1], true) }, { ease: t => t }); rest(); state = 'done';
    mk.mood = 'cheer'; jump(170); tell(APP.got, 'good'); await tween(200, t => { page.star = 2.4 - 1.4 * t }, { ease: t => t * t }); page.star = 1; rise.to = 26; pageY.kick(90); st.scraps((PX + L.star[0]) * 4, (PY + L.star[1]) * 4, ['#ffd23f', '#eda01c', '#fffaf0'], 14, .8);
    await wait(700); if (!mk.air) jump(120); await wait(1500); await fold(); free();
  }
  async function fold() {
    hush(); mk.gone = true; jump(480); await wait(170); page.show = false; prob.hidden = true; const [X, Y] = L.plane, cx = PX + PW / 2, cy = PY + 52;
    for (let i = 0; i < 4; i++) { const e = i / 3; craft.fold = i; for (const up of [-7, -3, 0, 0]) { craft.fx = Math.round(cx + (X - cx) * e); craft.fy = Math.round(cy + (Y - cy) * e) + up; await wait(84) } if (i < 3) st.scraps(craft.fx * 4, (craft.fy + 40) * 4, ['#fffaf0', '#a5cdec'], 4, .4) }
    await takeoff();
  }
  const pose = (x, y, r) => { craft.x = Math.round(x); craft.y = Math.round(y); craft.r = r };
  async function takeoff() {
    const [X, Y] = L.plane; craft.fold = -1; craft.on = craft.rider = true; craft.seat = reduced ? 0 : -130; mk.mood = 'cheer'; state = 'fly'; lift.to = 140; rise.to = 26; if (reduced) { lift.x = 140; rise.x = 26 } pose(X, Y, 0); options('That fixed it', [['Do a loop', () => loop()], ['Start over', reset]]);
    if (!reduced) { await tween(330, t => { craft.seat = -130 * (1 - t) }, { ease: t => t * t }); st.scraps(X * 4, (Y + 4) * 4, ['#fffaf0', '#a5cdec', '#ffd23f'], 10, .6); await tween(340, t => pose(X, Y + Math.sin(t * Math.PI) * 9, Math.sin(t * Math.PI) * -5), { ease: t => t, steps: 4 }); await loop(true) }
    hover(); tell(APP.got, 'good', !reduced);
  }
  const hover = () => { const [X, Y] = L.plane; fly = () => { pose(X + Math.sin(q * .13) * 3, Y + Math.sin(q * .21) * 3, Math.round(Math.sin(q * .21 + 1) * 2) - 3); mk.mood = q % 60 < 34 ? 'happy' : 'cheer' }; fly() };
  let looping = false;
  async function loop(first) {
    if (looping || state !== 'fly') return; if (reduced) return; looping = true; fly = null; hush(); mk.mood = 'cheer'; const [X, Y] = L.plane, R = L.h * (big ? .3 : .22), out = big ? E.x1 + 100 : L.w * .62 + 114 + X, back = big ? E.x0 - 95 : -95, up = big ? 100 : 46;
    const path = t => { if (t < .12) { const e = ease.inOut(t / .12); return [X - 16 * e, Y + 3 * e, 7 * e] } if (t < .34) { const e = ((t - .12) / .22) ** 2; return [X - 16 + (out - X + 16) * e, Y + 3 - up * e, 7 - 26 * e] } if (t < .5) { const e = (t - .34) / .16; return [back + (X - back) * e, Y + R * .5, 0] } if (t < .86) { const a = (t - .5) / .36 * 2 * Math.PI; return [X + Math.sin(a) * R, Y + R * .5 - R + Math.cos(a) * R, -a * 57.296] } const e = ease.back((t - .86) / .14); return [X + Math.sin(Math.min(1, e) * Math.PI) * 14, Y + R * .5 * (1 - e), -9 * Math.sin(e * 3)] };
    let last = null; await tween(first ? 3000 : 2900, t => { const [x, y, r] = path(t); pose(x, y, r); const a = r / 57.296, bx = x - Math.cos(a) * 62 * L.k, by = y - Math.sin(a) * 62 * L.k; if (t > .13 && t < .9 && (!last || Math.hypot(bx - last[0], by - last[1]) > 13)) { if (last && Math.hypot(bx - last[0], by - last[1]) < 65) dashes.push({ x: bx, y: by, w: 5, q }); last = [bx, by] } }, { ease: t => t, steps: 60 });
    looping = false; if (!first) { hover(); tell(APP.got, 'good', true) }
  }
  function reset() {
    if (looping || busy) return; hush(); fly = null; dashes = []; craft.on = craft.rider = false; craft.fold = -1; state = 'find'; lift.to = rise.to = 0; tries = 0; page.show = true; page.l2 = short; page.l3 = page.star = 0; mark.box = 0; mark.col = RED; clearRing(); prob.hidden = false; pageY.x = 105; pageY.v = 0; tiles.forEach(k => { [k.x, k.y] = k.home; k.show = true; k.sp.x = k.sp.to = 120 }); rest(); begin(420);
  }
  async function begin(ms) {
    options('One step is wrong. Tap it.', spots.map(s => [s.t, () => { if (state === 'find') { hush(); drawLoop(s) } }, 'Circle ' + s.t])); Object.assign(mk, { show: false, front: false, gone: false, y: 78, mood: 'happy', dx: 0 });
    if (ms == null) return; await wait(ms); mk.show = true; jump(425); await wait(620); mk.mood = 'idle'; if (state === 'find' && !busy) tell(OURS.hello, '', !touched);
  }

  st.onfit = place; world(root, st, (_, v) => { layout(v); place(); render() }); place();
  if (reduced) { page.show = false; prob.hidden = true; await takeoff(); options('', []); picks.parentElement.classList.add('done'); live.textContent = 'You got it! The app points at the slip and leaves the fix to you.'; render(); st.onfit = () => { place(); render() }; return {} }
  el.style.touchAction = 'pan-y'; const ptAt = e => st.toUnits(e).map(v => v / 4), cover = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) / ((b[2] - b[0]) * (b[3] - b[1])), over = (x, y) => tiles.find(k => x > k.x - 2 && x < k.x + 40 && y > k.y - 2 && y < k.y + 25);
  let tapped = false; el.addEventListener('click', e => { if (!tapped || state !== 'fix') return; tapped = false; const k = over(...ptAt(e)); if (k) busy ? queued = () => pick(k) : pick(k) });
  el.addEventListener('pointerdown', e => { tapped = false; if (e.button) return; touched = true; const [x, y] = ptAt(e); if (state === 'fly') return void (busy || loop()); if (state === 'fix') { if (e.pointerType !== 'mouse') return void (tapped = true); const k = over(x, y); if (k) busy ? queued = () => pick(k) : pick(k); return } if (state !== 'find' || busy) return; drawing = [[x, y]]; el.setPointerCapture(e.pointerId); hush(); clearRing(); mk.mood = 'think'; pencilTo(x, y, true) });
  el.addEventListener('pointermove', e => { const [x, y] = ptAt(e); if (drawing) { for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = ptAt(c), l = drawing.at(-1); if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .7) { stroke(l, p); drawing.push(p) } } pencilTo(x, y, true) } else if (e.pointerType === 'mouse' && state === 'find' && !busy) pencilTo(x, y); el.style.cursor = state === 'fly' || (state === 'fix' && over(x, y)) ? 'pointer' : state === 'find' ? 'none' : 'default' });
  el.addEventListener('pointerleave', () => { if (!drawing && state === 'find' && !busy) rest() });
  const end = e => { if (!drawing) return; const pts = drawing; drawing = null; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; if (e.type === 'pointercancel') { clearRing(); mk.mood = 'idle'; tell(OURS.hello, '', true); return rest() }
    if (b[2] - b[0] < 7 && b[3] - b[1] < 7) { clearRing(); const s = spots.find(s => b[0] > s.b[0] - 4 && b[0] < s.b[2] + 4 && b[1] > s.b[1] && b[1] < s.b[3]); return s ? drawLoop(s) : judge(null) }
    stroke(pts.at(-1), pts[0]); const best = spots.map(s => [cover(b, s.b), s]).sort((p, q) => q[0] - p[0]), right = best.find(([c, s]) => s.yes && c > .45), top = best[0]; judge(right && top[0] - right[0] < .35 ? right[1] : top[0] > .15 ? top[1] : null) };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  begin(); clock.add(el, frame); frame(0, 0);
  onArrive(el, async () => { await begin(250); await wait(3000); if (!touched && !busy && state === 'find') { hush(); drawLoop(spots[2]) } }, .5);
  return {};
}
