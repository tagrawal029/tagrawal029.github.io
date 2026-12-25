import { stage, world, dialogRoom, wideView, clock, spring, drag, onArrive, reduced, clamp, ease, lerp } from '../paper.js';
import { signal, monitor, lamps, tile, box, hash, IN, INK, RAW, LITE } from '../research-draw.js';
import { lab, live, night } from '../research-lab.js';
const LINES = ['Press the button to turn this noise into words.', 'EEG is weak and noisy. Clean it first.', 'Each piece becomes one tile from a set of four.', 'Line the tiles up with text, one over each blank.', 'A language model writes the words. Tap a letter.'];
const WIDE = { w: 250, h: 175, mon: [92, 5], head: [-6, 50], desk: 143, deskX: 0, tray: [[188, 0], [203, 0], [218, 0], [233, 0]], jacks: [[92, 30], [92, 48], [92, 66]], sag: [-16, -10, 2] };
const TALL = { w: 160, h: 226, mon: [2, 2], head: [0, 126], desk: 206, deskX: 0, tray: [[122, -15], [138, -15], [122, 0], [138, 0]], jacks: [[104, 126], [122, 126], [140, 126]], sag: [-4, 0, 6], tall: true };
const EL = [[55, 11], [74, 20], [84, 34]];

function room(g, P) { // wall, window, desk, monitor
  const { w, h, desk: D, mon: [mx, my] } = P, R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b) };
  R(0, 0, w, h, '#2f3488'); const cx = mx + 78, cy = my + 58; for (let y = 0; y < D; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x - cx) * .8, y - cy); if (d < 74 || d < 86 && (x + y) % 2 === 0) { g.fillStyle = '#3d43a4'; g.fillRect(x, y, 1, 1) } }
  if (!P.tall) night(g, 9, 5);
  R(0, D, w, h - D, '#b97c3c'); R(0, D - 1, w, 1, INK); R(0, D, w, 2, '#f4cf94'); R(0, D + 2, w, 7, '#dfa861'); R(0, D + 9, w, 1, INK); R(0, D + 10, w, 2, '#8a5625'); for (const [x, y, n] of [[104, 4, 18], [150, 6, 26], [20, 5, 20], [206, 4, 12]]) R(x, D + y, n, 1, '#cb8f4b');
  if (!P.tall) { for (const x of [112, 178]) { R(x, D + 15, 60, 14, '#8a5625'); R(x + 1, D + 16, 58, 13, '#cb8f4b'); R(x + 1, D + 16, 58, 1, '#dfa861'); R(x + 24, D + 20, 12, 4, INK); R(x + 25, D + 21, 10, 2, '#f2a71b') } }
  things(g, P);
}
function things(g, P) { // what stands on the desk
  const { desk: D, mon: [mx, my] } = P, R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b) };
  if (!P.tall) { box(g, mx + 60, my + 121, 36, D - my - 118, '#a8936a'); box(g, mx + 48, D - 2, 60, 5, '#d8c7a4');
    box(g, 113, D - 9, 13, 13, '#e0607e'); R(114, D - 8, 11, 2, '#6b2f1a'); R(114, D - 6, 2, 9, '#ff9db4'); R(126, D - 6, 3, 1, INK); R(128, D - 6, 1, 6, INK); R(126, D - 1, 3, 1, INK) }
  monitor(g, mx, my);
}
export async function mount(root) {
  const el = root.querySelector('.research-stage'), say = root.querySelector('[data-say]'), play = root.querySelector('[data-play]'), dial = root.querySelector('.research-dial'), input = dial.querySelector('input'), knob = dial.querySelector('img'), fill = dial.querySelector('i'), steps = [...dial.querySelectorAll('.research-steps button')], marks = [...dial.querySelectorAll('b')];
  const small = matchMedia('(max-width:560px)'); let P = small.matches ? TALL : WIDE;
  const back = document.createElement('canvas'), top = document.createElement('canvas'), bg = back.getContext('2d'), g = top.getContext('2d'); el.append(back);
  const [st, sig] = await Promise.all([stage(el, 'research', { w: P.w * 4, h: P.h * 4 }), signal({ still: reduced })]);
  const body = st.sprite('body'), heads = Object.fromEntries(['wince', 'calm', 'glad'].map(m => [m, st.sprite(m)])), collar = st.sprite('collar'); el.append(top);
  const pops = [0, 1, 2, 3].map(() => spring(0, { k: 240, c: 12 })); let v = 0, seen = -1, mood = '', t0 = 0, qa = 0, q = 0, over = -1, blink = 0, dirty = true; const nod = spring(0, { k: 200, c: 9 }), done = () => v > 3.97;
  const place = () => { const [x, y] = P.head; body.set({ x: x * 4 - 20, y: y * 4 + 360 }); collar.set({ x: x * 4, y: y * 4 + 484 }); for (const k in heads) heads[k].set({ x: x * 4, y: y * 4, dy: Math.round(nod.x) * 4 }) };
  function size() { P = small.matches ? TALL : WIDE; root.classList.toggle('research-tall', P === TALL); st.w = P.w * 4; st.h = P.h * 4; el.style.setProperty('--ar', `${P.w}/${P.h}`); for (const c of [back, top]) { c.width = P.w; c.height = P.h } if (!wideView.matches) room(bg, P); place(); st.fit() }
  let pw = 1, W = 0; const laid = () => { pw = st.u * 4; const on = wideView.matches; W = on ? 150 : P.w; dial.style.setProperty('--px', pw + 'px'); dial.style.width = W * pw + 'px'; dial.style.left = on ? el.offsetLeft + 95 * pw + 'px' : ''; dial.style.top = on ? el.offsetTop + (P.desk + 14) * pw + 'px' : ''; marks.forEach((m, i) => m.style.transform = `translate3d(${at(i / 4) * pw}px,0,0)`); show(); dirty = true };
  const KW = 13, at = k => Math.round(KW / 2 - .5 + k * (W - KW)), show = () => { const x = at(v / 4); knob.style.transform = `translate3d(${(x - 6) * pw}px,0,0)`; fill.style.width = x * pw + 'px'; const s = Math.floor(v + .06); marks.forEach((m, i) => m.className = i <= s ? 'on' : '') };
  const M = m => { if (m === mood) return; if (m === 'glad' && mood === 'calm' && !blink) nod.kick(-34); mood = m; for (const k in heads) heads[k].show(k === m) }, feel = () => v < .8 ? 'wince' : v < 3.85 ? 'calm' : 'glad';
  function set(n) {
    const was = done(); v = clamp(n, 0, 4); input.value = Math.round(v * 25); sig.set(v); show(); dirty = true; const s = Math.floor(v + .06);
    if (s !== seen) { seen = s; input.setAttribute('aria-valuetext', LINES[s]); say.textContent = LINES[s]; steps.forEach((b, i) => i === s - 1 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); play.textContent = s === 4 ? 'Scramble it again' : 'Line up the signal' }
    if (was && !done()) sig.tiles.forEach(t => t.back = false); pops.forEach((p, i) => { p.to = v > 1.02 + i * .1 ? 1 : 0; if (reduced) p.x = p.to }); if (reduced) { M(feel()); paint(); air() }
  }
  function paint() {
    const [mx, my] = P.mon, [hx, hy] = P.head, dy = Math.round(nod.x), n = clamp(1 - v / .92); g.clearRect(0, 0, P.w, P.h); sig.draw(g, mx + 5, my + 5, t0); lamps(g, mx, my, v);
    EL.forEach(([ex, ey], r) => { const [jx, jy] = P.jacks[r], x0 = hx + ex, y0 = hy + ey + dy, pts = []; let lx, ly; const up = P.tall; for (let i = 0; i <= 90; i++) { const k = i / 90, m = 1 - k, ax = up ? x0 : x0 + 6, ay = up ? y0 - 14 : y0 + P.sag[r] - 14, bx = up ? jx : jx - 14, by = up ? jy + 26 + P.sag[r] : jy + P.sag[r] * .3, x = Math.round(m ** 3 * x0 + 3 * m * m * k * ax + 3 * m * k * k * bx + k ** 3 * jx), y = Math.round(m ** 3 * y0 + 3 * m * m * k * ay + 3 * m * k * k * by + k ** 3 * jy); if (x !== lx || y !== ly) pts.push([lx = x, ly = y]) }
      g.fillStyle = INK; for (const [x, y] of pts) g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = RAW[r]; for (const [x, y] of pts) g.fillRect(x, y, 2, 2); pts.forEach(([x, y], i) => { const w = (i - q * 2 + r * 5) % 14; if (n > .3 ? hash(i >> 1, q) > .45 : (w + 14) % 14 < 3) { g.fillStyle = n > .3 ? LITE[r] : '#fff8e6'; g.fillRect(x, y, 2, 2) } });
      const jk = P.tall ? [jx - 3, jy - 3, 8, 6] : [jx - 3, jy - 3, 6, 8]; box(g, ...jk, RAW[r]); g.fillStyle = LITE[r]; g.fillRect(jk[0] + 1, jk[1] + 1, jk[2] - 2, 1) });
    P.tray.forEach(([x, y], i) => { const s = pops[i].x; if (s < .05) return; const h = Math.round(15 * s); tile(g, x, P.desk + 5 + y - h, 14, h, sig.codes[i], i) });
    if (!P.tall && !reduced) for (let i = 0; i < 3; i++) { const k = (q + i * 3 >> 1) % 6; if (k < 4) { g.fillStyle = '#8f95e6'; g.fillRect(117 + i * 2 + (k >> 2) % 2, P.desk - 11 - k, 1, 2) } }
  }
  const skirt = w => { const im = body.img, rows = w ? w.H - 1 - w.oy - P.head[1] - 88 : 1e9, y = Math.max(0, rows) * st.u * 4; im.style.clipPath = w ? `polygon(0 0,100% 0,100% ${y}px,0 ${y}px)` : '' };
  let v2; const air = () => v2?.W && wideView.matches && live(v2.g, v2, { v, q, still: reduced, codes: sig.codes });
  function tick(t, dt) {
    sig.step(dt); for (const p of pops) p.step(dt); nod.step(dt); if ((qa += dt) >= 1 / 12) { qa %= 1 / 12; q++; t0 = q / 12; if (mood && q % 43 === 0) blink = 2; M(blink-- > 0 && v > .8 ? 'calm' : feel()); if (blink < 0) blink = 0; for (const k in heads) heads[k].set({ dx: v < .8 && q % 3 === 0 ? 4 : 0, dy: Math.round(nod.x) * 4 }); air() } paint();
  }
  let touched = false, run = 0, v0 = 0, moved = false; const mine = () => { touched = true; run++ }, wait = ms => new Promise(r => setTimeout(r, ms));
  const settle = () => { const k = Math.round(v); if (Math.abs(v - k) < .2) go(k, 160) };
  function go(to, ms = 700) { const id = ++run, from = v; if (reduced) return set(to), Promise.resolve(true); return new Promise(res => { const s = performance.now(); (function f(now) { if (id !== run) return res(false); const p = clamp((now - s) / ms); set(lerp(from, to, ease.inOut(p))); p < 1 ? requestAnimationFrame(f) : res(true) })(s) }) }
  async function all() { if (reduced) return set(done() ? 0 : 4); if (done()) { if (!await go(0, 900)) return; await wait(600) } let id = run; for (let k = Math.floor(v + .01) + 1; k <= 4; k++) { if (id !== run || !await go(k, 1000)) return; id = run; if (k < 4) await wait(900) } }
  input.addEventListener('input', () => { mine(); set(input.value / 25) }); input.addEventListener('change', settle);
  input.addEventListener('keydown', e => { const d = { ArrowRight: .2, ArrowUp: .2, ArrowLeft: -.2, ArrowDown: -.2, PageUp: 1, PageDown: -1 }[e.key]; if (d) { e.preventDefault(); mine(); set(Math.round((v + d) * 5) / 5) } });
  steps.forEach((b, i) => b.addEventListener('click', () => { mine(); go(i + 1, 900) })); play.addEventListener('click', () => { mine(); all() });
  const hit = e => { const [x, y] = st.toUnits(e); return sig.hit(x / 4 - P.mon[0] - 5, y / 4 - P.mon[1] - 5) };
  drag(el, { start() { v0 = v; moved = false }, move(p) { if (!moved && Math.abs(p.dx) < 7) return; if (!moved) { mine(); moved = true } set(v0 + p.dx / el.clientWidth * 5) }, end(p) { if (moved) return settle(); if (p.e.type === 'pointercancel') return; mine(); if (!done()) return void go(Math.min(4, Math.floor(v + .01) + 1), 900); const i = hit(p.e); if (i < 0) return; const o = sig.tiles[i]; o.back = true; sig.set(v); pops[o.code].kick(9); clearTimeout(o.tm); o.tm = setTimeout(() => { o.back = false; sig.set(v); if (reduced) paint() }, 1300); if (reduced) paint() } });
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !done()) return; const i = hit(e); if (i !== over) { over = i; if (i >= 0) sig.tiles[i].hop.kick(-75) } });
  st.onfit = laid; size();
  v2 = world(root, st, (g, w) => { w.clear = dialogRoom(root, w); lab(g, w, P, st.u * 4); g.save(); g.translate(w.ox, w.oy); things(g, P); g.restore(); skirt(w); live(g, w, { v, q, still: reduced, codes: sig.codes }) }); wideView.addEventListener('change', () => { size(); skirt(wideView.matches ? v2 : 0); if (reduced) paint() }); laid(); new ResizeObserver(() => st.fit()).observe(el.parentElement); small.addEventListener('change', () => { size(); if (reduced) paint() }); dial.classList.add('on');
  if (reduced) set(4); else { M('wince'); set(0); paint(); clock.add(el, tick); onArrive(el, () => setTimeout(() => touched || all(), 3600), .5) }
  return { set };
}
