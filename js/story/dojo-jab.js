import { stage, clock, spring, tween, onArrive, reduced, clamp, ease } from '../paper.js';
const UPPER = .3, FORE = .25, ARM = .5499, SHOULDERS = .4; // metres, from the game's test body (tests/poseFixture.ts)
const GUARD = { f: .24, u: .1 }, FRAME = 1000 / 30;       // f forward, u up, from the shoulder
const PX = 600, HIP = { x: 762, y: 548 }, WATCH = 1000, GO = 3000;
function arm(f, u) {
  const far = Math.hypot(f, u) || .001, d = clamp(far, .1, ARM), k = d / far; f *= k; u *= k;
  const e = Math.atan2(u, f) - Math.acos((UPPER ** 2 + d ** 2 - FORE ** 2) / (2 * UPPER * d));
  return { f, u, d, ef: UPPER * Math.cos(e), eu: UPPER * Math.sin(e), bend: Math.acos((UPPER ** 2 + FORE ** 2 - d ** 2) / (2 * UPPER * FORE)) * 57.2958 };
}
function bodyFrame(t, fist, size) {
  const a = arm(fist.f, fist.u), b = arm(GUARD.f, GUARD.u), y = -.5;
  const at = { 0: [0, -.75, -.05], 11: [-.2, y, 0], 12: [.2, y, 0], 13: [-.2, y - a.eu, -a.ef], 14: [.2, y - b.eu, -b.ef], 15: [-.2, y - a.u, -a.f], 16: [.2, y - b.u, -b.f], 23: [-.125, 0, 0], 24: [.125, 0, 0] };
  const all = fn => Array.from({ length: 33 }, (_, i) => at[i] ? { z: 0, visibility: 1, ...fn(at[i]) } : { x: 0, y: 0, z: 0, visibility: 0 });
  return { t, image: all(p => ({ x: .5 + p[0] * size * .4, y: .65 + p[1] * size * .6 })), world: all(p => ({ x: p[0] * size, y: p[1] * size, z: p[2] * size })) };
}

export async function mount(root) {
  const $ = s => root.querySelector(s), el = $('.jab-stage'), knob = $('.jab-fist'), say = $('[data-say]');
  const [coach, st] = await Promise.all([import('./dojo-coach.js'), stage(el, 'dojo-story', { w: 1000, h: 640 })]);
  const cv = $('.jab-px'), px = cv.getContext('2d'); cv.width = 250; cv.height = 160;
  const pair = id => { const a = st.sprite(id), b = st.sprite(id + 'S'); return { get ox() { return a.ox }, get oy() { return a.oy }, // full size and small are two drawings; the nearer one shows
    place(k, x, y, r) { const small = k < .8, on = small ? b : a, f = small ? k / .6 : k; (small ? a : b).show(false); on.show(true).set({ s: 1, sx: f, sy: f, r, x: x - on.ox, y: y - on.oy }) } } };
  st.sprite('wall'); st.sprite('laptop', { x: 36, y: 292 }); el.append(cv);
  const far = { fore: pair('foreFar'), upper: pair('upperFar') }, torso = pair('torso'), head = pair('head'), near = { fore: pair('fore'), upper: pair('upper') };
  st.sprite('desk', { x: -16, y: 532 });
  const words = { excellent: [st.sprite('excellent', { x: 34, y: 34 })], good: [st.sprite('good', { x: 40, y: 34 })], needs_work: [st.sprite('needs', { x: 34, y: 24 }), st.sprite('improvement', { x: 34, y: 76 })] };
  Object.values(words).flat().forEach(w => w.show(false));
  const over = cv.cloneNode(); over.classList.add('jab-over'); const top = over.getContext('2d'), tag = $('.jab-tag'), cue = $('.jab-cue'), counts = $('.jab-counts'); el.append(over, counts, tag, cue, knob);

  let size = 1, fist = { ...GUARD }, mode = 'rest', demo = false, touched = false, breath = 0, nod = 0;
  const sf = spring(GUARD.f, { k: 260, c: 20 }), su = spring(GUARD.u, { k: 260, c: 20 }), grow = spring(1, { k: 150, c: 13 }), recoil = spring(0, { k: 190, c: 12 });
  let run = null, shown = null;
  function begin() {
    let s = coach.startDojo({ moves: ['jab'], reps: 1, showMs: WATCH, goMs: GO }, 0), t = 0;
    for (; t < WATCH; t += FRAME) s = coach.tickDojo(s, t, bodyFrame(t, fist, size)); // the second of standing on guard before "go"
    run = { s, t, bentAt: t, snap: null, start: { ...fist }, over: false }; clearWord();
  }
  function feed() {
    if (!run || run.over) return; const bend = arm(fist.f, fist.u).bend;
    if (bend < 115) { run.bentAt = run.t; run.snap = null } else if (bend >= 145 && run.snap === null) run.snap = run.t - run.bentAt;
    run.s = coach.tickDojo(run.s, run.t, bodyFrame(run.t, fist, size)); run.t += FRAME; if (run.s.phase === 'result') finish();
  }
  function close() { if (!run || run.over) return; run.s = coach.tickDojo(run.s, WATCH + GO + FRAME, null); if (run.s.phase === 'result') finish() }
  function finish() {
    run.over = true; const r = run.s.last, tier = r.grade.tier; const tip = tier === 'excellent' ? coach.dojoPraiseFor(coach.jab) : r.tip ?? 'No tip this time. A faster snap gets Excellent.';
    root.dataset.tier = tier; $('.jab-grade').textContent = r.grade.label; $('.jab-tip').textContent = tip; if (!demo) say.textContent = `${r.grade.label} ${tip}`;
    readout(true); popWord(tier);
  }
  function clearWord() { shown?.forEach(w => w.show(false)); shown = null; delete root.dataset.tier; $('.jab-grade').textContent = 'Your turn'; $('.jab-tip').textContent = 'Punch straight out with your left fist.' }
  function popWord(tier) {
    clearInterval(popWord.t); shown = words[tier]; const pose = [[1.2, 0], [.86, 0], [1.08, 0], [1, 0]]; let i = reduced ? 3 : 0;
    const put = () => shown?.forEach((w, n) => w.set({ sx: pose[i][0], sy: pose[i][0], r: pose[i][1] * (n ? .6 : 1) }).show(true)); put();
    if (reduced) return; recoil.kick(tier === 'excellent' ? 16 : 7); popWord.t = setInterval(() => { if (++i > 3) return clearInterval(popWord.t); put() }, 83);
    if (tier === 'excellent') st.scraps(280, 90, ['#f2b531', '#c8322b', '#fff3dc', '#4a2450'], 22, .9);
  }
  const row = (k, text, ok) => { const d = $(`[data-r=${k}]`); d.querySelector('b').textContent = text; ok == null ? delete d.dataset.ok : d.dataset.ok = ok };
  function readout(final) {
    if (run?.over && !final) return void (tag.textContent = (arm(fist.f, fist.u).d / SHOULDERS).toFixed(2)); // a graded try keeps its numbers until the next one
    const a = arm(fist.f, fist.u), wide = a.d / SHOULDERS, off = Math.abs(a.u) / SHOULDERS; tag.textContent = wide.toFixed(2); row('reach', wide.toFixed(2));
    const live = mode !== 'rest' || final || run?.over; row('elbow', Math.round(a.bend) + '°', live ? a.bend >= 160 : null); row('height', off.toFixed(2), live ? off <= .525 : null);
    const sn = run?.snap; row('snap', sn == null ? 'not yet' : Math.max(33, Math.round(sn)) + ' ms', sn == null ? (final ? false : null) : sn <= 150);
  }
  const S = () => PX * grow.x, shoulder = () => ({ x: HIP.x + recoil.x * .4, y: HIP.y - .5 * S() });
  const limb = (sp, x, y, dx, dy) => { let r = Math.atan2(dy, dx) * 57.2958 - 180; if (r < -180) r += 360; sp.place(grow.x, x, y, r) };
  function drawArm(set, a, ox, oy) { const p = shoulder(), k = S(), x = p.x + ox * k, y = p.y + oy * k, ex = x - a.ef * k, ey = y - a.eu * k, wx = x - a.f * k, wy = y - a.u * k; limb(set.fore, ex, ey, wx - ex, wy - ey); limb(set.upper, x, y, ex - x, ey - y); return { x, y, ex, ey, wx, wy } }
  const dot = (c, x, y, r, col) => { x = Math.round(x / 4); y = Math.round(y / 4); c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r + r * .8 - j * j)); c.fillRect(x - w, y + j, w * 2 + 1, 1) } };
  const run2 = (c, a, b, col, t = 2, gap = 0) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 4); c.fillStyle = col; for (let i = 0; i <= n; i++) if (!gap || i % (gap * 2) < gap) c.fillRect(Math.round((a[0] + (b[0] - a[0]) * i / n) / 4), Math.round((a[1] + (b[1] - a[1]) * i / n) / 4), t, t) };
  const at = (n, x, y) => { n.style.transform = `translate3d(${Math.round(x * st.u)}px,${Math.round(y * st.u)}px,0) translate(-50%,-50%)` };
  function draw() {
    const k = grow.x, p = shoulder(), a = arm(fist.f, fist.u), lean = clamp((a.f - GUARD.f) * 9, -1, 4);
    torso.place(k, p.x, p.y + 6 * k + breath, -lean * .6); head.place(k, p.x - 6 * k, p.y - 10 * k + breath, -lean * 1.2 + nod);
    drawArm(far, arm(GUARD.f - .03, GUARD.u - .03), -.05, -.012); const n = drawArm(near, a, 0, 0);
    const L = Math.hypot(n.wx - n.ex, n.wy - n.ey) || 1, gx = n.wx + (n.wx - n.ex) / L * 50 * k, gy = n.wy + (n.wy - n.ey) / L * 50 * k, box = Math.max(56, 150 * k * st.u);
    knob.style.width = knob.style.height = box + 'px'; knob.style.transform = `translate3d(${gx * st.u - box / 2}px,${gy * st.u - box / 2}px,0)`; at(cue, gx - 95 * k - 78 - (st.u < .5 ? 40 : 0), gy + 10); cue.style.opacity = shown || mode !== 'rest' ? 0 : '';
    top.clearRect(0, 0, 250, 160); run2(top, [n.x, n.y], [n.wx, n.wy], '#1f130c', 1, 2); for (let i = 1; i * .2 < a.d; i++) { const t = i * .2 / a.d; dot(top, n.x + (n.wx - n.x) * t, n.y + (n.wy - n.y) * t, 2, '#1f130c'); dot(top, n.x + (n.wx - n.x) * t, n.y + (n.wy - n.y) * t, 1, '#e8574a') } dot(top, n.x, n.y, 2, '#1f130c'); dot(top, n.x, n.y, 1, '#fffaf0');
    px.clearRect(0, 0, 250, 160); const R = Math.sqrt(UPPER ** 2 + FORE ** 2 - 2 * UPPER * FORE * Math.cos(104 / 57.2958)) * S(), q = d => [n.x - R * Math.cos(d / 57.3), n.y - R * Math.sin(d / 57.3)]; for (let d = 30; d >= -34; d -= 5 / k) { const [x, y] = q(d); px.fillStyle = '#ffd65c'; px.fillRect(Math.round(x / 4), Math.round(y / 4), 2, 2) } const [bx, by] = q(-34); at(counts, bx - 34, by + 34);
    at(tag, n.x - (n.x - n.wx) * .5, Math.min(n.y, n.wy) + Math.abs(n.wy - n.y) * .5 + 92 * Math.sqrt(k));
    const f = bodyFrame(0, fist, k), P = i => [192 + (f.image[i].x - .5) * 560, 476 + (f.image[i].y - .65) * 270], path = (col, ...q) => q.slice(1).forEach((i, j) => run2(px, P(q[j]), P(i), col)), [hx, hy] = P(0), r = Math.round(5 * k);
    path('#8cc7e8', 11, 12, 24, 23, 11); path('#8cc7e8', 12, 14, 16); path('#f7b92f', 11, 13, 15); dot(px, hx, hy, r, '#8cc7e8'); dot(px, hx, hy, r - 2, '#241136');
    dot(px, ...P(16), Math.round(4 * k), '#8cc7e8'); dot(px, ...P(15), Math.round((3 + a.f * 9) * k), '#f7b92f');
  }
  const to = (f, u) => { const a = arm(f, u); fist = { f: a.f, u: a.u }; sf.x = a.f; su.x = a.u; sf.v = su.v = 0 };
  let acc = 0, held = 0; const keys = new Set();
  const home = () => { mode = 'rest'; sf.to = GUARD.f; su.to = GUARD.u };
  clock.add(el, (t, dt) => {
    grow.step(dt); recoil.step(dt);
    if (mode === 'rest') { fist = { f: sf.step(dt), u: su.step(dt) } }
    if (mode === 'keys') {
      const v = dt * 2.6, dx = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0), dy = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0); if (dx || dy) { to(Math.max(-.05, fist.f + dx * v), fist.u + dy * v); held = 0 } else if ((held += dt) > .5) { close(); if (held > 1.8) home() }
    }
    if ((mode === 'drag' || mode === 'keys') && (acc += dt * 1000) >= FRAME) { acc %= FRAME; feed() }
    draw(); readout();
  });
  clock.add(el, t => { if (reduced) return; breath = Math.sin(t * 2.4) * 2; nod = Math.sin(t * 1.3) * .8 }, { fps: 12 });
  let token = 0;
  async function throwJab({ ms, f, u }) {
    const id = ++token; mode = 'throw'; to(GUARD.f, GUARD.u); begin(); const from = { ...fist }; let i = 0;
    const at = t => { const k = clamp(t / ms); to(from.f + (f - from.f) * k, from.u + (u - from.u) * k) }, upTo = t => { while (i * FRAME <= t && !run.over) { at(i * FRAME); feed(); i++ } };
    const total = Math.max(ms + 420, 520); if (reduced) { upTo(GO); at(ms); close(); draw(); readout(true); return }
    await new Promise(done => { const t0 = performance.now(); (function step(now) { if (id !== token) return done(); const t = Math.max(0, now - t0); upTo(t); at(t); t < total ? requestAnimationFrame(step) : done() })(t0) });
    if (id !== token) return; close(); await new Promise(r => setTimeout(r, 1500)); if (id === token) home();
  }
  const throws = { clean: { ms: 150, f: .55, u: 0 }, slow: { ms: 1000, f: .55, u: 0 }, short: { ms: 150, f: .38, u: 0 } };
  root.querySelectorAll('[data-throw]').forEach(b => b.addEventListener('click', () => { touched = true; cue.hidden = true; demo = false; say.textContent = ''; throwJab(throws[b.dataset.throw]) }));
  const shrink = $('[data-size]'); shrink.addEventListener('click', () => { touched = true; cue.hidden = true; const small = shrink.getAttribute('aria-pressed') !== 'true'; shrink.setAttribute('aria-pressed', small); size = small ? .6 : 1; grow.to = size; if (reduced) grow.x = size; root.classList.toggle('small', small); $('.jab-metres').textContent = `One width is ${small ? '0.24' : '0.40'} m on this body.`; draw() });
  let grab = null; const here = e => { const [x, y] = st.toUnits(e), p = shoulder(), k = S(); return { f: (p.x - x) / k, u: (p.y - y) / k } };
  knob.addEventListener('pointerdown', e => { if (e.button) return; touched = true; cue.hidden = true; demo = false; token++; knob.setPointerCapture(e.pointerId); const h = here(e); mode = 'drag'; say.textContent = ''; grab = { f: h.f - fist.f, u: h.u - fist.u }; begin(); root.classList.add('grabbing') });
  knob.addEventListener('pointermove', e => { if (!grab) return; const h = here(e); to(Math.max(-.08, h.f - grab.f), h.u - grab.u) });
  for (const k of ['pointerup', 'pointercancel']) knob.addEventListener(k, () => { if (!grab) return; grab = null; root.classList.remove('grabbing'); feed(); const id = ++token; close(); mode = 'hold'; setTimeout(() => { if (id === token && mode === 'hold') home() }, 700) });
  knob.addEventListener('keydown', e => {
    if (e.key.startsWith('Arrow')) { e.preventDefault(); touched = true; cue.hidden = true; demo = false; if (mode !== 'keys') { token++; say.textContent = ''; mode = 'keys'; begin() } else if (run?.over && !e.repeat) begin(); held = 0; keys.add(e.key) }
    else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); touched = true; cue.hidden = true; demo = false; say.textContent = ''; keys.clear(); throwJab(throws.clean) }
  });
  knob.addEventListener('keyup', e => keys.delete(e.key)); knob.addEventListener('blur', () => keys.clear());
  st.onfit = draw; clearWord(); draw(); readout(); root.classList.add('ready');
  if (reduced) { demo = true; throwJab(throws.clean) } else onArrive(el, () => setTimeout(() => { if (!touched) { demo = true; throwJab(throws.clean) } }, 1300), .6);
}
