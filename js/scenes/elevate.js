import { sprite } from '../sprites.js';
import { stage, world, dialogRoom, wideView, clock, spring, tween, drag, onArrive, reduced, clamp, lerp, ease, PX } from '../paper.js';
import { makeCurve, foldBoard } from '../elevate-draw.js';
import { town } from '../elevate-town.js';
const WIDE = { w: 1000, h: 720, sky: 'sky', bx: 40, by: 228, kid: 176, u: 52, gx: 640, gy: 332, sun: [692, 28], low: 520, hills: [420, 446], trees: [[640, 652], [740, 640], [850, 656], [952, 642]], slot: 492, tag: [-92, 20], perch: [66, 90], roost: 330, chimney: true };
const TALL = { w: 640, h: 956, sky: 'skyP', bx: 28, by: 468, kid: 110, u: 40, gx: 200, gy: 204, sun: [216, 4], low: 480, hills: [-30, 690], trees: [[572, 860], [614, 868], [-90, 0], [-90, 0]], slot: 104, tag: [-92, 20], perch: [532, 306], roost: 250, chimney: false };
const SLAB = 80, GROUND = 412, STEP = 76, N = 4;
const LINES = ['x² − 6x + 5 = 0', 'x² − 6x + 9 = 4', '(x − 3)² = 4', 'x − 3 = ±2', 'x = 1 or x = 5'];
const SAY = ['Press the button. Each line you solve lifts the student.', 'Add 4 to both sides.', 'Now the left side is a perfect square.', 'Square root of both sides. Keep the plus and the minus.', 'Add 3. Two answers, 1 and 5, right where the curve crosses.'];
const f = x => x * x - 6 * x + 5;

export async function mount(root) {
  const el = root.querySelector('.elevate-stage'), say = root.querySelector('[data-say]'), btn = root.querySelector('[data-pull]'), range = root.querySelector('.elevate-range');
  const small = matchMedia('(max-width:700px)'); let L = small.matches ? TALL : WIDE;
  const st = await stage(el, 'elevate', { w: L.w, h: L.h });
  const skies = { sky: st.sprite('sky'), skyP: st.sprite('skyP') }, suns = [st.sprite('sun'), st.sprite('sun2')], clouds = [st.sprite('cloudA'), st.sprite('cloudB')], hills = st.sprite('hills'), trees = [0, 1, 2, 3].map(() => st.sprite('tree'));
  const curve = makeCurve(el);
  const school = st.sprite('school'), rails = [st.sprite('rail'), st.sprite('rail')];
  const chimney = st.sprite('chimney'), mast = st.sprite('mast'), books = st.sprite('books'), cables = [0, 1, 2].map(() => st.sprite('cable')), wheels = [0, 1].map(k => [0, 1].map(() => st.sprite('wheel' + k)));
  const stack = document.createElement('canvas'), sg = stack.getContext('2d'); stack.className = 'sp'; stack.width = 122; stack.height = 104; el.append(stack);
  const boards = await Promise.all(LINES.map(async (_, i) => { const m = sprite('elevate', 'line' + i); await m.decode().catch(() => { }); return m }));
  const platform = st.sprite('platform');
  const kid = { tail: st.sprite('tail'), body: st.sprite('body') }, faces = { idle: st.sprite('head'), blink: st.sprite('headBlink'), yay: st.sprite('headYay') }, held = st.sprite('planeS'); kid.arm = st.sprite('arm');
  const pigeon = st.sprite('pigeon'), flap = st.sprite('pigeonUp'); flap.show(false);
  const ground = st.sprite('ground'), slot = st.sprite('slot');
  const clip = document.createElement('div'); clip.className = 'elevate-clip'; el.append(clip); const tabs = [st.sprite('tab', { parent: clip }), st.sprite('tabDone', { parent: clip })];
  const star = st.sprite('vertex'), tag = st.sprite('tag'), pins = [st.sprite('pin1'), st.sprite('pin5')], plane = st.sprite('plane'), small2 = st.sprite('planeS'); plane.show(false); small2.show(false);
  const marks = [star, tag, ...pins]; marks.forEach(m => { m.pop = 0; m.on = false; m.show(false) }); trees.forEach(m => { m.pop = 0; m.show(false) });
  const pin = (s, X, Y, more) => s.set({ x: X - s.ox, y: Y - s.oy, ...more });
  const lift = spring(0, { k: 120, c: 15 }), slide = spring(0, { k: 260, c: 21 }), bob = spring(0, { k: 240, c: 13 }), lean = spring(0, { k: 90, c: 7 }), hair = spring(0, { k: 95, c: 7 }), gaze = spring(-3, { k: 90, c: 13 }), arm = spring(-12, { k: 150, c: 14 }), sway = spring(0, { k: 30, c: 2.4 });
  let n = 0, settled = 0, held1 = false, dragging = false, touched = false, flying = false, drawn = 0, planeAt = null, route = null, bird = 0, told = -1, face = 'idle', wide = false, view = null, above = 0; const place = await town();

  function measure() { // arc length along the curve, so the plane keeps an even pace
    const pt = x => [L.gx + x * L.u, L.gy - f(x) * L.u], tbl = [], x1 = L === TALL ? 6.05 : wide ? 3 + Math.sqrt(4 + (L.gy + above * PX) / L.u) : 6.3; let s = 0, p = pt(-.05);
    for (let x = -.05; x <= x1; x += .01) { const q = pt(x); s += Math.hypot(q[0] - p[0], q[1] - p[1]); tbl.push([s, x]); p = q }
    const at = d => { let a = 0, b = tbl.length - 1; while (a < b) { const m = a + b >> 1; tbl[m][0] < d ? a = m + 1 : b = m } return tbl[a][1] };
    route = { len: s, at, pt, ang: x => Math.atan2(-(2 * x - 6), 1) * 57.3 }; curve.path(tbl.map(([d, x]) => [...pt(x), d]), L.w + (wide ? 160 : 0), L.h, above);
    marks[0].at = marks[1].at = tbl.find(t => t[1] >= 3)[0]; pins[0].at = tbl.find(t => t[1] >= 1)[0]; pins[1].at = tbl.find(t => t[1] >= 5)[0];
    const [vx, vy] = pt(3); pin(star, vx + 2, vy + 2); tag.set({ x: vx + L.tag[0] + 2, y: vy + L.tag[1] }); pins.forEach((p, i) => pin(p, ...pt(i ? 5 : 1)));
  }
  function layout() {
    L = small.matches ? TALL : WIDE; wide = wideView.matches && !!view; above = wide ? view.oy : 0; st.w = L.w; st.h = L.h; el.style.setProperty('--ar', `${L.w}/${L.h}`);
    for (const k in skies) skies[k].show(!wide && k === L.sky); [...suns, ...clouds, hills, ground].forEach(s => s.show(!wide)); hills.set({ x: L.hills[0], y: L.hills[1] }); trees.forEach((t, i) => pin(t, ...L.trees[i])); school.set({ x: L.bx, y: L.by }); rails.forEach((r, i) => r.set({ x: L.bx + (i ? 468 : 20), y: L.by }));
    chimney.show(L.chimney).set({ x: L.bx + 26, y: L.by - 92 }); mast.set({ x: L.bx + 440, y: L.by - 132 });
    ground.set({ x: -40, y: L.by + 404 }); slot.set({ x: L.slot - 20, y: L.by + 408 });
    const u = st.u; clip.style.cssText = `left:${L.slot * u}px;top:${(L.by + 400) * u}px;width:${(L.w - L.slot) * u}px;height:${(L.h - L.by - 400) * u}px`;
    range.style.cssText = `left:${L.slot * u}px;top:${(L.by + 412) * u}px;height:${Math.max(44, 62 * u)}px`;
    stack.style.width = stack.width * PX * u + 'px'; stack.style.height = stack.height * PX * u + 'px';
    measure(); st.all.forEach(s => s.draw(true)); curve.fit(st.u); pose(0, 0); curve.draw(drawn); scenery(0);
  }

  const kidAt = { x: 0, y: 0, hand: [0, 0] };
  function pose(t, dt) {
    if (reduced) t = 0;
    const u = st.u, p = clamp(lift.x, 0, N + .12), g = L.by + GROUND, q = Math.floor(t * 12) / 12;
    let y = 104; sg.clearRect(0, 0, 122, 104);
    for (let i = N; i >= 0; i--) { const h = Math.round(20 * (i ? clamp(p - (i - 1)) : 1)); if (!h) continue; const j = (104 - y) / 20; y -= h; foldBoard(sg, boards[i], 6 + Math.round(lean.x * j * j * .14), y, h) }
    stack.style.transform = `translate3d(${(L.bx + 32 - 24) * u}px,${(g - 416) * u}px,0)`;
    const top = g - (104 - y) * PX - 16, sag = Math.round(clamp(bob.x * 1.2, -1, 2)) * PX, jt = (104 - y) / 20, dx = Math.round(lean.x * jt * jt * .14) * PX; platform.set({ x: L.bx + 4 + dx, y: top + sag });
    const rise = p * SLAB, wy = L.by - 112, cx = L.bx + 484, bx = L.bx + 556, booksY = wy + 36 + rise, sw = Math.round(sway.x * rise * .003) * PX; cables[0].set({ x: cx, y: wy, sy: Math.max(.05, (top - wy) / 200) }); cables[1].set({ x: cx + 16, y: wy - 16, r: -90, sy: .22 }); cables[2].set({ x: bx, y: wy, sy: (booksY - wy + 8) / 200 }); pin(books, bx + sw, booksY);
    const w = Math.floor(rise / 9) % 2; wheels.forEach((pair, k) => pair.forEach((s, i) => s.show(k === w).set({ x: L.bx + (i ? 532 : 484) - (i ? 0 : 4), y: L.by - 136 })));
    const sq = clamp(bob.x * .05, -.09, .12), kx = L.bx + L.kid + dx, feet = top + sag + Math.min(0, bob.x * 5), neck = feet - 104 * (1 - sq); Object.assign(kidAt, { x: kx - 60, y: neck - 80 });
    pin(kid.body, kx, feet + 4, { sx: 1 + sq * .8, sy: 1 - sq }); const mood = face === 'idle' && !reduced && Math.floor(t * 10) % 34 === 33 ? 'blink' : face; for (const k in faces) pin(faces[k].show(k === mood), kx, neck, { r: gaze.x });
    const ga = gaze.x / 57.3, ox = -16, oy = -40; pin(kid.tail, kx + ox * Math.cos(ga) - oy * Math.sin(ga), neck + ox * Math.sin(ga) + oy * Math.cos(ga), { r: hair.x + gaze.x * .5 });
    const ax = kx + 4, ay = neck + 16; pin(kid.arm, ax, ay, { r: arm.x }); const ar = arm.x / 57.3; kidAt.hand = [ax - Math.sin(ar) * 58, ay + Math.cos(ar) * 58];
    pin(held.show(held1), kidAt.hand[0], kidAt.hand[1] - 6, { r: -15 });
    const tx = 176 + slide.x * STEP + (touched || reduced || n ? 0 : [0, 0, 0, 4, 8, 12, 8, 12, 8, 4][Math.floor(q * 8) % 10]); tabs.forEach((s, i) => s.show(!!i === (settled === N && n === N)).set({ x: tx - 520, y: 16 })); range.style.width = tx * u + 'px';
    const sp = Math.round(clamp(p / N) * 26) / 26, blink = Math.floor(q * 1.5) % 2; if (!wide) { suns.forEach((s, i) => s.show(i === blink).set({ x: L.sun[0], y: lerp(L.low, L.sun[1], ease.inOut(sp)) })); clouds[0].set({ x: ((q * 5 + L.w * (L === TALL ? .98 : .5)) % (L.w + 220)) - 200, y: L.h * .05 }); clouds[1].set({ x: ((q * 8 + L.w * (L === TALL ? 1.05 : .92)) % (L.w + 200)) - 160, y: L.h * (L === TALL ? .2 : .27) }) }
    trees.forEach((s, i) => { const on = settled > i; if (on !== !!s.on) { s.on = on; s.pop = reduced ? 1 : 0; s.show(on); if (on) s.set({ sx: reduced ? 1 : .2, sy: reduced ? 1 : .1 }) } if (on && s.pop < 1) { s.pop = Math.min(1, s.pop + dt / .34); const k = ease.back(Math.round(s.pop * 6) / 6); s.set({ sx: .6 + .4 * k, sy: Math.max(.1, k) }) } });
  }
  function scenery(t) { if (!wide) return; const sp = Math.round(clamp(lift.x / N) * 26) / 26; place.draw(view.g, { q: reduced ? 0 : t, sun: lerp(L.low, L.sun[1], ease.inOut(sp)) / PX, sunX: L.sun[0] / PX, lit: settled }) }
  function birdStep(t) {
    const home = [L.bx + L.roost - 40, L.by - 56], perch = [L.perch[0], L.perch[1]], want = lift.x > 3.15 ? 1 : 0; if (reduced) bird = want; else bird += clamp(want - bird, -.09, .09);
    const moving = bird > .001 && bird < .999, k = ease.inOut(bird), x = lerp(home[0], perch[0], k), y = lerp(home[1], perch[1], k) - Math.sin(k * Math.PI) * 90, face = want ? (perch[0] > home[0] ? 1 : -1) : (perch[0] > home[0] ? -1 : 1), up = moving && Math.floor(t * 12) % 2;
    pigeon.show(!up).set({ x, y: y + (moving ? -8 : 0), sx: moving ? face : 1, r: !moving && Math.floor(t * 1.4) % 5 === 0 ? 9 : 0 }); flap.show(!!up).set({ x: x - 4, y: y - 8, sx: face });
  }

  function dust(x, y, count = 10, w = 440) { if (reduced) return; const px = PX * st.u; for (let i = 0; i < count; i++) { const d = document.createElement('b'), n = 2 + (Math.random() * 3 | 0), side = i % 2 ? 1 : -1, X = Math.round((x + side * w / 2 * (.88 + Math.random() * .14)) / PX), Y = Math.round(y / PX) - n, far = 3 + (Math.random() * 9 | 0), up = 1 + (Math.random() * 7 | 0); d.className = 'elevate-dust'; d.style.width = d.style.height = n * px + 'px'; el.append(d); d.animate([0, .34, .67, 1].map(k => ({ transform: `translate(${(X + side * Math.round(far * k)) * px}px,${(Y - Math.round(up * k)) * px}px)`, opacity: k < 1 ? 1 : 0, easing: 'steps(1)' })), { duration: 420 + Math.random() * 200 }).onfinish = () => d.remove() } }

  const tell = i => { if (i === told) return; told = i; say.textContent = SAY[i]; btn.textContent = i < N ? `Solve line ${i + 1} of ${N}` : 'Throw another plane'; range.value = i; range.setAttribute('aria-valuetext', LINES[i]) };
  function go(i) { n = clamp(i, 0, N); lift.to = slide.to = n; tell(n); if (reduced) { lift.x = slide.x = settled = n; showCurve(n === N); pose(0, 0); birdStep(0); scenery(0) } }

  function showCurve(on) { drawn = on ? 1e5 : 0; curve.draw(drawn); face = on ? 'yay' : 'idle'; marks.forEach(m => { m.on = on; m.show(on); m.pop = on ? 1 : 0; m.set({ sx: 1, sy: 1 }) }) }
  async function throwPlane() {
    if (flying || n !== N) return; flying = true;
    if (reduced) { showCurve(true); flying = false; return }
    showCurve(false); held1 = true; arm.k = 110; arm.to = 74; gaze.to = -20; await wait(430);
    if (n !== N) return stopPlane(); arm.k = 420; arm.to = -128; await wait(95); lean.kick(9); bob.kick(-3);
    held1 = false; const a = kidAt.hand.slice(), b = route.pt(-.05), c = [lerp(a[0], b[0], .35), Math.min(a[1], b[1]) - (L === TALL ? 40 : 60)]; setTimeout(() => { arm.k = 90; arm.to = -30 }, 260);
    const bez = t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k]);
    await tween(480, t => { const p = bez(t), o = bez(Math.min(1, t + .02)); fly(p, t > .97 ? 60 : Math.atan2(o[1] - p[1], o[0] - p[0]) * 57.3, .66 + .44 * t) }, { ease: t => t });
    let s = 0, last = performance.now(); while (s < route.len && n === N) { await new Promise(requestAnimationFrame); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; const x = route.at(s); s += dt * L.u * (6.5 + 1.5 * (5 - clamp(f(x), -4, 5))) * (x > 3 ? .82 : 1) * (f(x) > 6 ? 1.9 : 1); const X = route.at(s); fly(route.pt(X), route.ang(X), 1.1); drawn = s; reveal() }
    if (n !== N) return stopPlane(); face = 'yay'; drawn = 1e5; reveal(); planeAt = null; plane.show(false); small2.show(false); gaze.to = -9; flying = false; bob.kick(-7); arm.k = 200; arm.to = -122; setTimeout(() => { if (!flying) { arm.k = 90; arm.to = -20 } }, 1100); st.scraps(kidAt.x + 60, kidAt.y + 30, ['#fffaf0', '#f2a71b', '#e0607e', '#c8322b'], 14, .7);
  }
  function stopPlane() { held1 = false; planeAt = null; plane.show(false); small2.show(false); arm.k = 110; arm.to = -12; flying = false; if (n !== N) showCurve(false); else throwPlane() }
  function fly([x, y], r, s) { planeAt = [x, y]; const far = s > .85; plane.show(far); small2.show(!far); pin(far ? plane : small2, x, y, { r }) }
  function reveal() { curve.draw(drawn - 26); marks.forEach(m => { if (!m.on && m.at < drawn) { m.on = true; m.set({ sx: .2, sy: .2 }); m.show(true) } }) }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  clock.add(el, (t, dt) => {
    const v0 = lift.v; lift.step(dt); slide.step(dt); const acc = (lift.v - v0) / Math.max(dt, .001);
    bob.v += clamp(acc, -90, 90) * dt * .9; bob.step(dt); if (bob.x < 0 && bob.x < -9) bob.x = -9;
    lean.v += clamp(acc, -60, 60) * dt * .12; lean.step(dt); hair.to = clamp(-lift.v * 9, -34, 34); hair.step(dt); sway.v += acc * dt * .5; sway.step(dt);
    if (planeAt) { const dx = planeAt[0] - kidAt.x - 60, dy = planeAt[1] - kidAt.y - 30; gaze.to = clamp(Math.atan2(dy, Math.max(80, dx)) * 57.3 * .6, -30, 24) } else if (!flying) gaze.to = n === N && settled === N ? -9 : clamp(-7 - Math.abs(lift.v) * 9, -24, -7); gaze.step(dt);
    if (!flying && n < N) arm.to = -12 - clamp(lift.v * 9, -8, 26); arm.step(dt);
    const near = Math.round(lift.x); if (near !== settled && Math.abs(lift.x - near) < .06) { const upw = near > settled; settled = near; dust(L.bx + 252, L.by + 408); bob.kick(4); if (upw) { sway.kick(9); if (near === N && !dragging) wait(420).then(() => n === N && !flying && !marks[0].on && throwPlane()) } }
    if (n < N && !flying && marks.some(m => m.on)) showCurve(false);
    marks.forEach(m => { if (m.on && m.pop < 1) { m.pop = Math.min(1, m.pop + dt / .32); const k = ease.back(Math.round(m.pop * 5) / 5); m.set({ sx: k, sy: k }) } });
    pose(t, dt);
  });
  if (!reduced) clock.add(el, t => { birdStep(t); scenery(t) }, { fps: 12 });
  let from = 0, far = false; const next = () => { touched = true; n < N ? go(n + 1) : throwPlane() };
  drag(el, {
    start() { from = n; far = false },
    move({ dx, dy, e }) { if (e.pointerType === 'mouse' && Math.abs(dy) > Math.abs(dx)) dx = -dy; if (!far && Math.abs(dx) < 7) return; far = dragging = touched = true; const v = clamp(from + dx / st.u / STEP, -.12, N + .12); slide.to = v; slide.x = lerp(slide.x, v, .6); lift.to = clamp(v, 0, N); const near = clamp(Math.round(v), 0, N); if (near !== n) { n = near; tell(n) } },
    end({ e }) { dragging = false; if (e.type === 'pointercancel') return go(n); if (!far) return next(); go(n); if (n === N && settled === N && !marks[0].on) throwPlane() }
  });
  btn.addEventListener('click', next); range.addEventListener('input', () => { touched = true; go(+range.value) });
  range.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); touched = true; go(n + 1) } if (e.key === 'ArrowDown') { e.preventDefault(); touched = true; go(n - 1) } });

  st.onfit = layout; small.addEventListener('change', () => { layout(); st.fit() }); wideView.addEventListener('change', layout); layout(); birdStep(0); tell(0);
  const seen = world(root, st, (g, v) => { view = v; v.clear = dialogRoom(root, v); place.build(v); layout() }); view = seen.W ? seen : null; layout();
  if (reduced) { go(N); btn.hidden = true }
  else onArrive(el, async () => { await wait(3800); for (let i = 1; i <= N; i++) { if (touched) return; go(i); await wait(1050) } }, .5);
  return { go, throwPlane };
}
