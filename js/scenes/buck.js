import { stage, world, wideView, clock, spring, tween, drag, onArrive, reduced, clamp, lerp, ease } from '../paper.js';
import { room as makeRoom, railColor, dimOf } from '../buck-room.js';
const NAMES = {
  Q1: 'Q1, the top switch. When it closes, the input goes through.', Q2: 'Q2, the bottom switch. It closes whenever Q1 opens.', L1: 'The inductor, a coil of copper wire. It evens out the current.', C2: 'A capacitor on the output. It holds the voltage steady.',
  IC2: 'The gate driver. It tells the two switches when to take turns.', R1: 'A 0.5 Ω sense resistor. The inductor current returns through it, so its voltage shows that current.', Vin1: 'The input. Power comes in here.', Vout1: 'The output. The lower voltage leaves here.', C1: 'An input capacitor. It keeps the input steady while the switches flip.',
};
const TAG = { Q1: 'Q1, top switch', Q2: 'Q2, bottom switch', L1: 'Inductor', C2: 'Output capacitor', IC2: 'Gate driver', R1: 'Sense resistor', Vin1: 'Input', Vout1: 'Output', C1: 'Input capacitor' };
const wait = ms => new Promise(r => setTimeout(r, ms)), P4 = 4; // stage units per art pixel

export async function mount(root) {
  const el = root.querySelector('.buck-stage'), $ = s => root.querySelector(s), say = $('[data-say]'), btn = $('[data-plug]'), range = $('[data-range]'), column = el.closest('.in').lastElementChild;
  const room = el.parentElement.clientWidth, fits = w => Math.floor(room / w * (devicePixelRatio || 1) + .08), slim = room < 420 && fits(240) > fits(250);
  const [st, G] = await Promise.all([stage(el, 'buck', { w: slim ? 960 : 1000, h: 864 }), fetch(new URL('../../art/buck/geo.json', import.meta.url)).then(r => r.json())]);
  const { W, H, at } = G, place = (id, [x, y], o) => st.sprite(id, { x: x * P4, y: y * P4, ...o });
  const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.className = 'buck-px'; el.append(c); const g = c.getContext('2d'); g.box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), w, h) }; return g };
  const glow = layer(), lab = makeRoom(at); place('supply', at.supply); place('scope', at.scope); place('board', [32, 96]);
  const dim = document.createElement('div'); dim.className = 'buck-dim'; el.append(dim);
  place('bulb', at.lamp); const bulbOn = place('bulbon', at.lamp); bulbOn.show(false); const cu = layer(), plug = place('plug', at.plugRest), hood = place('hood', at.hood);
  const parts = {}; for (const id of G.order) { const g = G.parts[id]; parts[id] = { id, g, s: place(id, g), up: spring(1, { k: 260, c: 13 }), hop: spring(0, { k: 320, c: 14 }), live: true } }
  const fx = layer(), fixed = ['Vin1', 'Vout1']; // these hold the cables, so they always stand
  const tag = document.createElement('div'); tag.className = 'buck-tag'; tag.hidden = true; tag.setAttribute('aria-hidden', 'true'); el.append(tag); let tagT;
  const label = id => { clearTimeout(tagT); const [x, y, w] = G.parts[id], u = st.u * P4; tag.textContent = TAG[id]; tag.hidden = false; const half = tag.offsetWidth / 2 + 10, full = el.clientWidth; tag.style.transform = `translate(${Math.round(clamp((x + w / 2) * u, half, full - half) - tag.offsetWidth / 2)}px,${Math.round(Math.max(8, y * u - tag.offsetHeight - 14))}px)`; tagT = setTimeout(() => tag.hidden = true, 2600) };
  let level = 0, wob = 0, beat = 0, v;
  v = world(root, st, (g, now) => { v = now; paintRoom() }); function info() { if (!wideView.matches) return { W, H, ox: 0, oy: 0 }; const p = st.u * P4, s = el.getBoundingClientRect(), c = column.getBoundingClientRect(); return { W: v.W, H: v.H, ox: v.ox, oy: v.oy, boxL: Math.round((c.left - s.left) / p) + v.ox, boxR: Math.round((c.right - s.left) / p) + v.ox + 2 } }
  function paintRoom() {
    const wide = wideView.matches, i = info(), o = { lvl: level, wob, beat }; if (wide && !v.W) return; if (wide) glow.clearRect(0, 0, W, H); lab.draw(wide ? v.g : glow, i, o); const d = dimOf(level); dim.style.opacity = d;
    dim.style.cssText = `opacity:${d};` + (wide ? `inset:auto;left:calc(var(--px)*${-v.ox});top:calc(var(--px)*${-v.oy});width:calc(var(--px)*${v.W});height:calc(var(--px)*${v.H})` : ''); wide ? root.style.setProperty('--sheet', railColor(d)) : root.style.removeProperty('--sheet');
  }
  let base = 0, baseW = 0; const hold = () => { if (!wideView.matches) { column.style.marginBottom = ''; return } const knobRoom = parseFloat(getComputedStyle(root).getPropertyValue("--knob")), knob = $('.buck-knob').offsetHeight, w = innerWidth + "," + innerHeight, h = column.offsetHeight; if (w !== baseW) { baseW = w; base = h - knob } const full = Math.max(base + knobRoom, Math.min(base + knobRoom + 48, innerHeight - 2 * parseFloat(getComputedStyle(root).paddingTop))); column.style.marginBottom = Math.max(4, full - h) + 'px' };
  new ResizeObserver(hold).observe(column); hold();
  wideView.addEventListener('change', () => { hold(); paintRoom() }); lab.ready.then(() => paintRoom());
  let D = .4, run = 0, on = false, sq = false, filt = false, sense = false, phase = 0, lampV = 0, lampOn = false, touched = false, plugged = false, dirty = true;
  const [SX, SY, N, SH] = at.screen, P = 40, hist = Array(N).fill(0), outs = Array(N).fill(null), win = Array(P).fill(0); // one period = 40 samples
  const lit = {}; for (const k in G.routes) { const [w, ...q] = G.routes[k], pts = []; for (let i = 1; i < q.length; i++) { const [a, b] = q[i - 1], [c, d] = q[i], n = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let t = i > 1 ? 1 : 0; t <= n; t++) pts.push([Math.round(a + (c - a) * t / n), Math.round(b + (d - b) * t / n)]) } lit[k] = { w, pts, a: 0, b: 0 } }
  const SIGNAL = ['pwm', 'hi', 'lo'], POWER = Object.keys(lit).filter(k => !SIGNAL.includes(k));
  const spot = p => ({ x: p[0] * P4, y: p[1] * P4 }), REST = { ...spot(at.plugRest), r: 12 }, IN = { ...spot(at.plugIn), r: 0 }, pl = { x: spring(REST.x, { k: 170, c: 15 }), y: spring(REST.y, { k: 170, c: 15 }), r: spring(REST.r, { k: 140, c: 12 }) };
  const plugTo = (p, now) => { for (const k of 'xyr') { pl[k].to = p[k]; if (now) { pl[k].x = p[k]; pl[k].v = 0 } } };
  function cable(g, a, b, c, d, [dark, mid, hi], w = 3) { const pts = []; let X, Y; for (let i = 0; i <= 240; i++) { const t = i / 240, u = 1 - t, x = Math.round(u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0]), y = Math.round(u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]); if (x !== X || y !== Y) pts.push([X = x, Y = y]) } const o = w >> 1; for (const [x, y] of pts) { g.box(x - o - 1, y - o, w + 2, w, dark); g.box(x - o, y - o - 1, w, w + 2, dark) } for (const [x, y] of pts) g.box(x - o, y - o, w, w, mid); for (const [x, y] of pts) g.box(x - o, y - o, 1, 1, hi) }
  const run2 = (r, grow, c, a = r.a, b = r.b) => { const w = r.w + grow, o = w >> 1; if (w > 0) for (let i = Math.round(a * r.pts.length), n = Math.round(b * r.pts.length); i < n; i++) cu.box(r.pts[i][0] - o, r.pts[i][1] - o, w, w, c) };
  let flow = { in: 0, sw: 0, low: 0 };
  function drawBack() {
    cu.clearRect(0, 0, W, H);
    const show = k => k === 'q2' || k === 'q2d' ? !(on && sq) : true, pass = (keys, dark, mid, hi) => { keys = keys.filter(show); for (const k of keys) run2(lit[k], 2, dark); for (const k of keys) run2(lit[k], 0, mid(k)); for (const k of keys) run2(lit[k], -2, hi(k)) };
    const gate = k => !on || (k === 'hi' ? sq : k === 'lo' ? !sq : true); pass(SIGNAL, '#0b3f57', k => gate(k) ? '#54d4f5' : '#2b7f9c', k => gate(k) ? '#eafcff' : '#54a9c4');
    const live = k => !on || !(k === 'vin' && !sq); pass(POWER, '#7a3a06', k => live(k) ? '#ffb917' : '#d08a2a', k => live(k) ? '#fff0a0' : '#eab75c');
    for (const y of [139, 153]) { cu.box(82, y - 2, 5, 5, '#ffd48a'); cu.box(84, y - 1, 1, 3, '#5a3416'); cu.box(83, y, 3, 1, '#5a3416') }
    const packets = (k, off) => { const r = lit[k]; if (r.b < 1 || r.a > 0) return; for (let i = ((Math.round(off) % 16) + 16) % 16; i < r.pts.length; i += 16) { const [x, y] = r.pts[i], s = r.w > 3 ? 3 : 1; cu.box(x - (s >> 1), y - (s >> 1), s, s, '#e2432f') } };
    if (on && !reduced) { if (sq) packets('vin', flow.in); else { packets('q2', flow.low); packets('q2d', flow.low) } if (filt) { packets('sw', flow.sw); packets('out', flow.sw); packets('ret', flow.sw); if (sense) packets('gnd', flow.sw) } }
    for (const k in lit) { const r = lit[k]; if (r.b > 0 && r.b < 1 && !r.a) { const [x, y] = r.pts[Math.floor(r.b * (r.pts.length - 1))], s = beat % 2 ? 4 : 3; cu.box(x - s, y, s * 2 + 1, 1, '#fff'); cu.box(x, y - s, 1, s * 2 + 1, '#fff'); cu.box(x - 2, y - 2, 5, 5, '#fff') } }
    const lx = pl.x.x / P4 + 7, ly = pl.y.x / P4 + 22, a = pl.r.x / 57.3, ex = lx - Math.sin(a) * 20, ey = ly + Math.cos(a) * 20;
    cable(cu, [ex, ey], [ex - Math.sin(a) * 18, ey + 14 + Math.max(0, 130 - ey) * .35], [6, 152 + Math.max(0, ey - 120) * .9], [27, 151], ['#5f1512', '#d5382c', '#ff9a86']);
    cable(cu, [230, 151], [slim ? 242 : 252, 150], [slim ? 239 : 243, 112], [234, 88], ['#5d4a3a', '#fff3dc', '#ffffff']);
    cable(cu, [56, 86], [56, 100], [72, 86], [72, 98], [INK, '#3f3d4b', '#8b889c']); cu.box(68, 95, 9, 8, INK); cu.box(69, 96, 7, 6, '#c9ced6'); cu.box(69, 96, 7, 1, '#f1f3f6'); cu.box(69, 99, 7, 1, '#8b92a0');
    cu.box(44, 73, 3, 3, plugged ? '#7dff8a' : '#7a2a1e'); drawScope();
  }
  const INK = '#1f130c';
  function drawScope() {
    const Y = v => SY + SH - 7 - Math.round(v * (SH - 15)), trace = (arr, c, w) => { let py = null; arr.forEach((v, i) => { if (v == null) { py = null; return } const y = Y(v), a = py == null ? y : Math.min(y, py), b = py == null ? y : Math.max(y, py); cu.box(SX + i, a, i < N - 1 ? 2 : 1, b - a + w, c); py = y }) };
    trace(hist, '#ffd23a', 2); trace(outs, '#12201f', 4); trace(outs, '#ff8a4c', 3);
  }
  function lamp(x) { const l = x < .01 ? 0 : Math.round(clamp(.35 + x * .75) * 12), w = l && !reduced ? beat >> 2 & 1 : 0, changed = l !== level || w !== wob; level = l; wob = w; bulbOn.show(l > 0); if (changed) paintRoom() }
  function drawFront() {
    fx.clearRect(0, 0, W, H);
    cable(fx, [159, 74], [159, 104], [131, 84], [131, 134], [INK, '#f2c430', '#fff0a0'], 1); fx.box(128, 130, 7, 11, INK); fx.box(129, 131, 5, 9, '#4c4a5a'); fx.box(129, 131, 1, 9, '#8b889c'); fx.box(130, 141, 3, 4, INK); fx.box(131, 141, 1, 4, '#f1f3f6');
    const a = lerp(-225, 45, (D - .1) / .8) / 57.3, [kx, ky] = at.knob; for (let r = 3; r < 10; r++) fx.box(kx + Math.cos(a) * r - 1, ky - 1 + Math.sin(a) * r - 1, 3, 3, INK); for (let r = 3; r < 9.5; r++) fx.box(kx + Math.cos(a) * r - .5, ky - 1.5 + Math.sin(a) * r, 2, 2, '#fffaf0');
    if (on && parts.Q2.up.to) { const p = parts[sq ? 'Q1' : 'Q2'], [x, y, w, h] = p.g; if (p.up.x > .9) { const lift = Math.round(Math.max(0, p.hop.x) * 6.5), X = x - 2, Y = y - 2 - lift, c = '#fff0a0', n = 5, R = X + w + 4, B = Y + 34; for (const [cx, sx] of [[X, 1], [R, -1]]) for (const [cy, sy] of [[Y, 1], [B, -1]]) { fx.box(sx > 0 ? cx - 1 : cx - n, cy - 1, n + 1, 3, INK); fx.box(cx - 1, sy > 0 ? cy - 1 : cy - n, 3, n + 1, INK) } for (const [cx, sx] of [[X, 1], [R, -1]]) for (const [cy, sy] of [[Y, 1], [B, -1]]) { fx.box(sx > 0 ? cx : cx - n + 1, cy, n, 1, c); fx.box(cx, sy > 0 ? cy : cy - n + 1, 1, n, c) } } }
    if (on && filt && !reduced && parts.L1.up.still) { const [x, y] = G.parts.L1, i = Math.floor(flow.sw / 5) % 5; for (let k = 7; k < 35; k++) { const d = Math.round(5.5 * Math.sqrt(1 - ((k - 20.5) / 17) ** 2)); if (i < 4) fx.box(x + k, y + 16 + i * 4 + d - 4, 1, 1, '#fff6cf') } }
  }
  const draw = () => { drawBack(); drawFront(); dirty = false };
  function sample() { phase += 1 / P; if (phase >= 1) phase -= 1; const s = on && phase < D; if (on && s !== sq) { const p = parts[s ? 'Q1' : 'Q2']; p.hop.kick(3.4); p.live = true } sq = s; hist.push(s ? 1 : 0); hist.shift(); win.push(s && filt ? 1 : 0); win.shift(); lampV = win.reduce((a, b) => a + b, 0) / P; outs.push(filt || (outs.at(-1) != null && lampV > .001) ? lampV : null); outs.shift() }
  function tick() { beat++; if (wideView.matches && !(beat & 1)) paintRoom(); if (on || lampV > 0 || hist.some(v => v)) { for (let i = 0; i < 2; i++) sample(); if (sq) flow.in += 3; else flow.low += 3; flow.sw += 2; lamp(lampOn ? lampV : 0); dirty = true } if (dirty) draw(); if (!plugged && !touched) pl.r.to = REST.r + (beat % 14 < 2 ? -9 : 0) }
  function step(t, dt) { for (const k of 'xyr') pl[k].step(dt); const p = { x: pl.x.x, y: pl.y.x, r: pl.r.x }; if (Math.abs(p.x - plug.x) + Math.abs(p.y - plug.y) + Math.abs(p.r - plug.r) > .3) { plug.set(p); dirty = true; drawBack() } for (const p of Object.values(parts)) { if (!p.live) continue; const v = p.up.step(dt), h = p.hop.step(dt); if (p.up.still && p.hop.still) p.live = false; const s = Math.max(0, v); p.s.show(s >= .06); p.s.set({ sy: Math.abs(s - 1) < .02 ? 1 : s, sx: Math.abs(s - 1) < .04 ? 1 : 1 + (1 - s) * .18, dy: -Math.max(0, h) * 26 }) } }
  const up = (id, v) => { const p = parts[id]; p.live = true; p.up.to = v }, stand = (...ids) => ids.forEach(id => { up(id, 1); parts[id].up.v += 3; const [x, y, w, h] = G.parts[id]; st.scraps((x + w / 2) * P4, (y + h) * P4, ['#ffd48a', '#fffaf0', '#7cc4a0'], 6, .32) });
  let demo = false;
  async function wake() {
    const me = ++run, ok = () => me === run, L = (ms, ...ks) => tween(ms, t => { if (ok()) { for (const k of ks) lit[k].b = t; dirty = true; drawBack() } }, { ease: t => t, steps: Math.max(4, Math.round(ms / 45)) });
    const play = async steps => { for (const [ms, f] of steps) { await wait(ms); if (!ok()) return false; f() } return true };
    for (const k in lit) lit[k].a = lit[k].b = 0; for (const id in parts) if (!fixed.includes(id)) up(id, 0); sense = on = filt = lampOn = false; btn.textContent = demo ? 'Plug it in yourself' : 'Unplug it'; plugTo(IN);
    await play([
      [260, () => { tween(240, t => hood.set({ dy: Math.sin(t * 9) * (1 - t) * 9 })); st.scraps(80, 236, ['#ffd23a', '#fffaf0', '#e2432f'], 10, .5); lab.swing(4); say.textContent = 'Power runs in. Q1 and Q2 take turns, which chops it up.'; L(420, 'vin') }],
      [160, () => { stand('C1'); L(220, 'vinC', 'gndA') }], [220, () => { stand('Q1'); L(140, 'pwm') }], [140, () => { stand('IC2'); L(260, 'hi'); L(320, 'lo') }],
      [320, () => stand('Q2')], [200, () => { on = true; phase = 0; L(160, 'q2', 'q2d'); L(260, 'sw') }],
      [1050, () => { stand('L1'); L(260, 'out') }], [260, () => { stand('C2'); L(160, 'outC', 'gndB'); filt = true }],
      [240, () => { lampOn = true; root.classList.add('buck-lit'); lab.swing(3); st.scraps(856, 110, ['#ffd23a', '#fff0a0', '#ef6a2d'], 14, .7); say.textContent = 'The coil and a capacitor smooth it into one steady, lower voltage.' }],
      [900, () => { stand('R1'); L(320, 'ret') }], [300, () => { sense = true; L(500, 'gnd') }], [2200, () => { say.textContent = 'It works. Now move the slider to change the voltage.'; jiggle(ok) }],
    ]);
  }
  const pct = () => Math.round(D * 100) + '%';
  async function jiggle(ok) { if (touched) return; const go = (a, b) => tween(700, t => { if (!touched && ok()) setD(lerp(a, b, t)) }, { ease: ease.inOut }); await go(D, .75); await wait(1500); await go(.75, .5) }
  async function sleep() { tag.hidden = true; const me = ++run; btn.textContent = 'Plug it in'; plugTo(REST); on = filt = sq = lampOn = sense = false; lamp(0); say.textContent = 'Off. The parts drop back out of sight.'; const ends = Object.values(lit).map(r => [r, r.b]); tween(480, t => { if (me === run) { for (const [r, b] of ends) r.a = t * b; dirty = true } }, { steps: 10 }); for (const id of ['R1', 'C2', 'L1', 'Q2', 'IC2', 'Q1', 'C1']) { if (me !== run) return; up(id, 0); await wait(55) } }
  const toggle = () => { touched = true; if (demo) { demo = false; plugged = true; plugTo(REST, true); plug.set(REST); lamp(0); return wake() } plugged = !plugged; plugged ? wake() : sleep() };
  function setD(v) { D = clamp(v, .1, .9); range.value = Math.round(D * 100); range.setAttribute('aria-valuetext', `${pct()}, so the output is ${pct()} of the input`); range.style.setProperty('--p', (D - .1) / .8 * 100 + '%'); $('[data-duty]').textContent = pct(); dirty = true; if (reduced) still(); else drawFront() }
  function still() { root.classList.add('buck-lit'); hist.forEach((_, i) => { hist[i] = (i / P % 1) < D ? 1 : 0; outs[i] = D }); lampV = D; sq = true; lamp(D); draw() }
  btn.addEventListener('click', () => { if (!reduced) toggle() });
  range.addEventListener('input', () => { touched = true; setD(range.value / 100); if (demo) { demo = false; btn.textContent = 'Unplug it' } if (!plugged && !reduced) { plugged = true; wake() } });
  const grab = (x, y, w, h) => { const d = document.createElement('div'); d.className = 'buck-grab'; d.style.cssText = `left:calc(var(--px)*${x});top:calc(var(--px)*${y});width:calc(var(--px)*${w});height:calc(var(--px)*${h})`; el.append(d); return d };
  const kg = grab(29, 34, 36, 40); let d0 = 0, moved = false; drag(kg, { start: () => { d0 = D; moved = false }, move: p => { const m = (p.dx - p.dy) / st.u; if (Math.abs(m) > 4) { moved = touched = true; setD(d0 + m / 320) } } }); kg.addEventListener('click', e => { e.stopPropagation(); if (!moved) { touched = true; const v = D, to = v > .8 ? .15 : v + .15; tween(260, t => setD(lerp(v, to, t))) } });
  const pg = grab(0, 94, 31, 56), holdPlug = e => { const [x, y] = st.toUnits(e); pl.x.to = clamp(x - 28, 0, 900); pl.y.to = clamp(y - 88, IN.y, 660); pl.r.to = lerp(REST.r, 0, clamp((520 - y) / 200)) }; let pulled = false;
  drag(pg, { start: () => { pulled = false }, move: p => { if (plugged || reduced) return; if (Math.hypot(p.dx, p.dy) > 5) { pulled = touched = true; holdPlug(p.e); const [x, y] = st.toUnits(p.e); if (Math.hypot(x - IN.x - 28, y - IN.y - 88) < 70) { plugged = true; wake() } } }, end: () => { if (pulled && !plugged) { plugTo(REST); say.textContent = 'Almost. Bring the plug up to the red socket.' } } });
  pg.addEventListener('click', e => { if (pulled) e.stopPropagation() });
  const hit = (x, y) => Object.values(parts).filter(p => { const [a, b, w, h] = p.g; return p.up.to > .5 && x > a - 2 && x < a + w + 2 && y > b - 2 && y < b + h + 2 }).pop()?.id;
  el.addEventListener('click', e => { const [X, Y] = st.toUnits(e), x = X / P4, y = Y / P4, id = hit(x, y); touched = true; if (!reduced && (!plugged || (x < 32 && y > 36 && y < 96))) return toggle(); if (!id) { const [a, b, w, h] = at.screen; if (x > a && x < a + w && y > b && y < b + h) say.textContent = 'Yellow is the chopped voltage after the switches. Orange is the smooth output.'; return } if (!reduced) { parts[id].live = true; parts[id].hop.kick(9) } label(id); say.textContent = NAMES[id] });

  plugTo(REST, true); plug.set(REST); setD(D);
  if (reduced) { plugTo(IN, true); plug.set(IN); plugged = on = filt = sense = lampOn = true; for (const k in lit) lit[k].b = 1; still(); btn.hidden = true; say.textContent = 'Move the slider: the longer Q1 stays on, the higher the output and the brighter the lamp.'; return {} }
  for (const id in parts) if (!fixed.includes(id)) parts[id].up.x = parts[id].up.to = 0;
  lamp(0); draw(); say.textContent = 'Press the button to switch the board on.';
  step(0, 0); clock.add(el, step); clock.add(el, tick, { fps: 12 });
  onArrive(el, async () => { await wait(3600); if (touched || plugged) return; demo = plugged = true; wake(); await wait(13000); if (demo && !touched) { demo = plugged = false; sleep() } else if (demo) { demo = false; btn.textContent = 'Unplug it' } }, .5);
  return { wake, sleep };
}
