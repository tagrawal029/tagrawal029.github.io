import { sprite } from '../sprites.js';
import { stage, world, wideView, SMALL, clock, spring, onArrive, reduced, clamp, lerp } from '../paper.js';

const HOT = { id: 'hot', x: -75, y: 46, up: 17, name: 'Hot spot' }, FOX = { id: 'fox', x: 88, y: 30, up: 27, name: 'Just a fox' }, DEER = { id: 'deer', x: 56, y: 60, up: 23, name: 'Just deer' }, FINDS = [HOT, FOX, DEER], PADX = 30;
const DW = 128, DH = 76, EDGE = 460; // one drone frame, and how far the wide layers start left of x = 0
const LAYERS = [['far', -66, 1], ['floor', 0, 2.5], ['t1', -2, 3], ['t2', 8, 4], ['t3', 24, 5.5], ['t4', 44, 7]]; // name, top row, how many pixels it slides when the drone crosses the valley
const SKY = { '': ['#3f78a3', '#6ba3bb', '#f0b98d', '#fbdc9a', '#fff6d6', '#ffe7ac'], H: ['#170b31', '#1f1040', '#271349', '#301654', '#4a2373', '#3f1d68'] };
const CREAM = '#fffaf0', INK = '#1f130c', { round: R, sin, floor, max, min } = Math;
const mid = y => PADX - 34 * (y / 100) ** 1.15 + sin(y / 12 + .4) * (4 + y * .075), half = y => 2 + y * .135; // the river, as in parts/hydrofly.mjs

export async function mount(root) {
  const el = root.querySelector('.hydrofly-stage'), say = root.querySelector('[data-say]'), btn = root.querySelector('[data-fly]'), box = root.querySelector('.in>div:not(.frame)');
  const st = await stage(el, 'hydrofly', { h: 720 }), art = {};
  await Promise.all(['drone', 'cloud', 'cloud2', 'cloud3', 'heat0', 'heat1', 'heat2', ...['pad', 'knoll', 'pineL', 'pineR', 'bush', 'fox', 'stag', 'doe', ...LAYERS.map(l => l[0])].flatMap(i => [i, i + 'H'])].map(async id => { const im = art[id] = sprite('hydrofly', id); await im.decode().catch(() => { }) }));
  const cv = Object.assign(document.createElement('canvas'), { className: 'hf-view' }), framed = cv.getContext('2d'); el.append(cv);
  const back = document.createElement('canvas'), hg = back.getContext('2d'), sky = { '': document.createElement('canvas'), H: document.createElement('canvas') }; // back: the thermal valley, shown only inside the light
  for (const f of FINDS) { const d = f.card = document.createElement('div'); d.className = 'hf-card'; d.textContent = f.name; d.hidden = true; el.append(d); f.on = 0; f.want = 0 }

  /* ---------- size: whole screen pixels per art pixel ---------- */
  let g = framed, v = null, wide = false, narrow = false, W = 250, H = 180, hz = 72, hill = 138, cx = 125, vx = -125, boxR = 0, skyX = 0, deep = 58, padY = 0, key = '';
  function fit() {
    const f = el.parentElement, room = f.clientWidth, d = devicePixelRatio || 1; if (!room) return; wide = wideView.matches; narrow = !wide && room < 500;
    if (wide) { const p = max(1, floor(SMALL * min(root.clientWidth / 400, (clamp(innerHeight, 640, 1200) - 96) / 180) * d + .14)) / d; st.w = floor(room / p) * 4; st.part = 1 }
    else { const p = max(1, floor(room / (narrow ? 155 : 250) * d + .08)) / d; st.w = clamp(floor(room / p), 150, 380) * 4 }
    const ar = `${st.w}/720`; if (el.style.getPropertyValue('--ar') !== ar) el.style.setProperty('--ar', ar); st.fit(); lay();
  }
  function lay() {
    if (wide && !v?.W) return; const u = st.u * 4; W = wide ? v.W : st.w / 4; H = wide ? v.H : 180;
    boxR = wide ? (box.getBoundingClientRect().right - v.cv.getBoundingClientRect().left) / u + 3 : 0;
    const k = [wide, W, H, R(boxR)] + ''; if (k === key) return; key = k; cv.style.display = wide ? 'none' : '';
    if (!wide) { cv.width = W; cv.height = H } g = wide ? v.g : framed; back.width = W; back.height = H;
    hz = R(H * .4); hill = min(H - clamp(R(H * .22), 42, 70), hz + 172); cx = R((boxR + W) / 2) - (wide ? 4 : 0); deep = wide ? H - hz - 12 : 58; padY = (hill - 2) * 4;
    if (mode === 'pad' || mode === 'spin') p.y = padY; for (const s in sky) paintSky(sky[s], SKY[s], !s);
  }
  function paintSky(c, col, day) {
    skyX = wide ? -cx - 8 : -190; c.width = wide ? W + 16 : 380; c.height = hz + 12; const q = c.getContext('2d'), n = c.width; q.fillStyle = col[3]; q.fillRect(0, 0, n, c.height); const x0 = -skyX;
    for (const [i, a, w, s] of [[2, .72, 29, 0], [1, .47, 33, 2], [0, .25, 27, 4]]) { q.fillStyle = col[i]; for (let x = 0; x < n; x++) { const X = x - x0, e = R(hz * a + 4 * sin(X / w + s) + 2 * sin(X / 10 + s)); q.fillRect(x, 0, 1, e); if (day) { if (x % 2) q.fillRect(x, e, 1, 1); if (x % 4 === 0) q.fillRect(x, e + 2, 1, 1) } } }
    const r = clamp(R(hz * .24), 18, 30), sy = hz - 17; for (const [k, z] of [[5, r + 4], [4, r]]) { q.fillStyle = col[k]; for (let y = -z; y <= z; y++) { const w = R(Math.sqrt(max(0, (z + .3) ** 2 - y * y))); q.fillRect(x0 + PADX - w, sy + y, w * 2, 1) } }
  }

  /* ---------- state ---------- */
  let mode = 'pad', power = 0, holding = false, touched = false, found = false, dwell = 0, climb = 0, q = 0, acc = 0, time = 0, idle = 0, over = false, plan = null, burst = 99;
  const p = { x: PADX * 4, y: 0, vx: 0, vy: 0 }, aim = { x: HOT.x * 4, y: HOT.y * 4 }, foot = { x: spring(PADX * 4, { k: 70, c: 15 }), y: spring(HOT.y * 4, { k: 70, c: 15 }) }; // aim and foot count y from the horizon, so they survive a resize
  const bank = spring(0, { k: 90, c: 11 }), squash = spring(0, { k: 260, c: 13 }), beam = spring(0, { k: 150, c: 15 }), pop = spring(0, { k: 330, c: 15 }), hop = spring(0, { k: 240, c: 13 }), keys = new Set(), bits = [], birds = [];
  const roosts = [[-150, 30], [-36, 34], [128, 48], [-118, 66], [24, 10]].map(([x, y]) => ({ x, y, t: -99 }));
  const touch = matchMedia('(hover:none)').matches;
  const LINES = { pad: 'Press the button to fly over the forest.', up: 'Up it goes. Looking for heat.', fly: (touch ? 'Tap or drag sideways to steer.' : 'Steer with the mouse or the arrow keys.') + ' The light shows the forest in thermal.', hot: 'Hot spot found. Other things out there are warm too.', fox: 'Just a fox. Warm, but not a fire risk.', deer: 'Two deer by the river. Warm, but no fire.', press: 'Press anywhere in the valley to move the light.', land: 'Back on the pad.', down: 'Coming home.' };
  const tell = k => { if (say.textContent !== LINES[k]) say.textContent = LINES[k] }, wind = () => power * clamp((p.y - padY + 290) / 260);

  let demo = false;
  function takeoff() { if (mode === 'fly') return; if (mode === 'pad') squash.kick(1.4); mode = p.y > padY - 4 ? 'spin' : 'fly'; climb = mode === 'spin' ? 0 : 1; btn.textContent = demo ? 'Fly it yourself' : 'Land it'; tell('up') }
  function land() { mode = 'land'; tell('down'); beam.to = 0; plan = null; btn.textContent = 'Take off' }
  function look(x, y, byKey) { const lo = wide ? (byKey ? boxR + 12 : 0) - cx : narrow ? -100 : -110, hi = wide ? W - cx : narrow ? 105 : 110; aim.x = clamp(x, lo * 4, hi * 4); aim.y = clamp(y, 20, deep * 4); idle = 0 }
  function flush(x, y) { [[-8, 4], [-3, 0], [3, 5], [8, 1], [12, 6]].forEach(([a, b], i) => birds.push({ x: x + a, y: hz + y + b, vx: (i < 2 ? -1 : 1) * (15 + i * 3), vy: -(19 + i % 3 * 4), wait: i * .09 })) }

  /* ---------- paint ---------- */
  const img = (c, id, x, y) => c.drawImage(art[id], R(x) - 2, R(y) - 2); // sprites carry 2 px of clear edge
  function bendy(c, id, x, y, sway) { const im = art[id], n = 6, h = im.naturalHeight / n; for (let i = 0; i < n; i++) { const a = R(i * h), b = R((i + 1) * h); c.drawImage(im, 0, a, im.naturalWidth, b - a, R(x + sway * (1 - i / (n - 1)) ** 1.6) - 2, R(y) - 2 + a, im.naturalWidth, b - a) } }
  function valley(c, s, cam, up, gust) {
    const off = n => -vx - R(cam * n), t = floor(time * 2), span = max(W, 262) + 190; c.drawImage(sky[s], skyX - vx - R(cam * .5), 0);
    if (!s) for (const [id, x, y, k] of [['cloud3', 40, .3, .35], ['cloud', 250, .5, .5], ['cloud2', 420, .16, .25], ['cloud2', 170, .1, .25], ['cloud3', 560, .62, .3], ['cloud', 640, .22, .4]]) if (wide || id !== 'cloud3') img(c, id, (x + t * k) % span - 95 + (wide ? 0 : -vx - cx), hz * y);
    for (const [id, y, n] of LAYERS) {
      if (hz + y > hill + 14) continue; img(c, id + s, off(n) - EDGE, hz + y);
      if (id === 'floor') { if (s) img(c, 'heat' + q % 3, HOT.x - 28 + off(n), hz + HOT.y - 14); else river(c, off(n)) }
      if (id === 't1' && !s) mist(c, off(3.5));
      if (id === 't2') {
        const o = off(n), fy = hz + FOX.y - 9 - R(up), w = up > 8 ? 24 : 14; c.save(); c.beginPath(); c.rect(0, 0, W, hz + FOX.y); c.clip(); c.drawImage(art['fox' + s], 0, 0, w, 21, FOX.x - 11 + o, fy - 2, w, 21); c.restore(); img(c, 'bush' + s, FOX.x - 17 + o, hz + FOX.y - 9);
        img(c, 'stag' + s, 58 + o, hz + 44 - (DEER.want && q % 6 < 2 ? 1 : 0)); img(c, 'doe' + s, 34 + o, hz + 60 + (q >> 3) % 5 % 2);
      }
    }
    const pl = wide ? -36 : (narrow ? -146 - vx : 0) - 42, pr = wide ? W - 38 : (narrow ? 137 - vx : W) - 42;
    img(c, 'knoll' + s, -vx - EDGE, hill); if (hill + 150 < H) { c.fillStyle = s ? '#7e2788' : '#276449'; c.fillRect(0, hill + 148, W, H) }
    bendy(c, 'pineL' + s, pl - cam * 8, wide ? H - 138 : 50, -gust); bendy(c, 'pineR' + s, pr - cam * 8, wide ? H - 112 : 70, gust); img(c, 'pad' + s, PADX - 31 - vx, hill + 3);
  }
  function river(c, o) { // sun glitter far away, slow ripples nearer
    for (let i = 0; i < 26; i++) { const y = 7 + i * 6, w = half(y); if (hz + y > hill + 12) break; if ((floor(q / 4) + i * 3) % 5 < 2) { c.fillStyle = y < 34 ? '#ffffff' : CREAM; c.fillRect(R(mid(y) + sin(i * 2.4) * w * .6) + o - 1, hz + y, 2 + min(5, R(w * .3)) + i % 2, 1) } }
  }
  function mist(c, o) { c.fillStyle = 'rgba(255,241,208,.34)'; const t = floor(time * 1.5); for (const [x, y, w, k] of [[-330, 7, 90, 1], [-170, 12, 70, -1], [-40, 8, 60, 1], [96, 11, 84, -1], [230, 6, 80, 1]]) { const a = x + o + R(sin(t * .02 * k + x) * 22); c.fillRect(a + 9, hz + y, w - 22, 1); c.fillRect(a, hz + y + 1, w, 2); c.fillRect(a + 14, hz + y + 3, w - 22, 1) } }
  function corners(cx, cy, k) { const w = R(24 + (1 - k) * 18), h = R(14 + (1 - k) * 14), L = 8; for (const [c, o] of [[INK, 1], [CREAM, 0]]) { g.fillStyle = c; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = cx + sx * w, y = cy + sy * h; g.fillRect(min(x, x - sx * (L - 1)) - o, min(y, y - sy) - o, L + o * 2, 2 + o * 2); g.fillRect(min(x, x - sx) - o, min(y, y - sy * (L - 1)) - o, 2 + o * 2, L + o * 2) } } }
  function pose() {
    if (wide && !v?.W) return;
    const cam = clamp((p.x / 4 - PADX) / 88, -2.5, 1.6), shake = (mode === 'spin' || (mode === 'land' && power > .3)) && p.y > padY - 2 && q % 2 ? 1 : 0, air = mode === 'fly' ? R(sin(time * 2.1) * 1.2) : 0;
    vx = narrow ? R(clamp(p.x / 4 + 6 + (beam.x > .3 ? (foot.x.x - p.x) / 14 : 0) - W / 2, -145, 137 - W)) : -cx;
    const X = R(p.x / 4) + shake - vx, sq = R(clamp(squash.x, -1, 2) * 1.4), Y = R(p.y / 4) + air + (mode === 'fly' ? 0 : sq), up = lerp(4, 17, hop.x) + (hop.to ? 0 : [0, 0, 0, 0, 0, 1, 0, 1][q >> 1 & 7]);
    const w = wind(), gust = w * 3 + (w > .2 ? sin(q * 1.9) * w * 2 : 0) + sin(q * .16) * .8;
    g.imageSmoothingEnabled = false; valley(g, '', cam, up, gust);
    for (const b of birds) if (b.wait <= 0) { g.fillStyle = INK; const x = R(b.x) - vx, y = R(b.y), f = (q + R(b.x)) % 2 ? -1 : 1; g.fillRect(x, y, 1, 1); g.fillRect(x - 2, y - f, 2, 1); g.fillRect(x + 1, y - f, 2, 1); g.fillRect(x - 3, y - (f > 0 ? 2 : 0), 1, 1); g.fillRect(x + 3, y - (f > 0 ? 2 : 0), 1, 1) }
    const low = clamp(1 - (padY - p.y) / 190); if (low > .05) { g.fillStyle = 'rgba(31,19,12,.42)'; for (let y = -4; y <= 4; y++) { const z = R(30 * low * Math.sqrt(1 - (y / 4.6) ** 2)); g.fillRect(PADX + 2 - vx - z, hill + 13 + y, z * 2, 1) } }
    const b = beam.x, ax = X + 1, ay = Y + 13;
    if (b > .04) {
      const fr = foot.y.x / 4, rx = (wide ? 40 + fr * .26 : 31 + fr * .28) * b, ry = rx * .3, reach = wide ? 260 : 70, fx = lerp(ax, clamp(foot.x.x / 4 - vx, ax - reach, ax + reach), b), fy = max(ay + 2, lerp(ay, hz + fr, b)), end = min(H + 3, R(fy + ry));
      const row = y => { if (y <= fy) { const t = (y - ay) / (fy - ay); return [R(lerp(ax - 2, fx - rx, t)), R(lerp(ax + 2, fx + rx, t))] } const w = rx * Math.sqrt(max(0, 1 - ((y - fy) / (ry + .4)) ** 2)); return [R(fx - w), R(fx + w)] };
      const rows = []; for (let y = ay; y <= end; y++) rows.push([y, ...row(y)]);
      const L = max(0, min(ax, R(fx - rx)) - 3), Z = min(W, max(ax, R(fx + rx)) + 3); if (Z > L) { hg.save(); hg.beginPath(); hg.rect(L, ay, Z - L, end - ay + 1); hg.clip(); hg.imageSmoothingEnabled = false; valley(hg, 'H', cam, up, gust); hg.restore() }
      const band = (o, c) => { g.fillStyle = c; for (const [y, l, r] of rows) g.fillRect(l - o, y - o, r - l + o * 2, o * 2 + 1) }; // grow the shape o pixels every way, so the edge never breaks
      band(2, INK); band(1, CREAM);
      rows.forEach(([y, l, r]) => { if (r > l && y < H) { const a = max(0, l), z = min(W, r); if (z > a) g.drawImage(back, a, y, z - a, 1, a, y, z - a, 1) } });
      if (mode === 'fly') { g.fillStyle = 'rgba(255,250,240,.3)'; const z = rows[reduced ? 40 : q * 3 % max(1, rows.length)]; if (z) g.fillRect(z[1], z[0], z[2] - z[1], 1) }
    }
    const hx = HOT.x - vx - R(cam * 2.5), hy = hz + HOT.y; if (pop.x > .05) corners(hx, hy, pop.x);
    if (burst < 5) { g.fillStyle = CREAM; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = 30 + burst * 5, z = burst < 3 ? 2 : 1; g.fillRect(R(hx + Math.cos(a) * r), R(hy + sin(a) * r * .62), z, z) } }
    const lean = clamp(R(bank.x / 5), -2, 2) + 2, prop = power < .02 ? 0 : power < .5 ? floor(q * (power < .25 ? .5 : 1)) % 4 : 4 + q % 3;
    g.drawImage(art.drone, 2 + lean * DW, 2 + prop * DH, DW, DH, X - 64, Y - 40, DW, DH);
    for (const d of bits) { g.fillStyle = d.c; g.fillRect(R(d.x) - vx, R(d.y), d.w, d.h) }
    const u = st.u * 4, ox = wide ? v.ox : 0, oy = wide ? v.oy : 0;
    for (const f of FINDS) { const d = f.card, x = f.x - vx - R(cam * (f === HOT ? 2.5 : 4)), on = f.on > 0 && x > boxR + 12 && x < W - 12; if (d.hidden === on) d.hidden = !on; if (on) { const w = d.offsetWidth / u, px = clamp(x - w / 2, boxR + 3, W - 3 - w), y = hz + f.y - f.up - d.offsetHeight / u - [0, -5, 3, 1, 0][min(4, f.on)]; d.style.transform = `translate3d(${(R(px) - ox) * u}px,${(R(y) - oy) * u}px,0)` } }
  }

  /* ---------- wind: dust and leaves off the pad ---------- */
  const DUST = ['#e3c27a', '#fffaf0', '#a4d47c', '#ef6a2d', '#c3d67a', '#68ab6e'];
  function puff(n, power) { for (let i = 0; i < n; i++) { const side = Math.random() < .5 ? -1 : 1, leaf = Math.random() < .5, z = 1 + (Math.random() * 2.6 | 0); bits.push({ life: 1, x: PADX + side * (16 + Math.random() * 24), y: hill + 22 + Math.random() * 12, floor: hill + 40, vx: side * (50 + Math.random() * 100) * power, vy: -(6 + Math.random() * 52) * power, rate: .8 + Math.random() * .8, w: leaf ? 3 : z, h: leaf ? 2 : z, c: DUST[Math.random() * DUST.length | 0] }) } }
  function drift(dt) {
    for (let i = bits.length; i--;) { const d = bits[i]; d.life -= dt * d.rate; d.vx *= 1 - 1.3 * dt; d.vy += 44 * dt; d.x += d.vx * dt; d.y = min(d.floor, d.y + d.vy * dt); if (d.life <= 0) bits.splice(i, 1) }
    for (let i = birds.length; i--;) { const d = birds[i]; if ((d.wait -= dt) > 0) continue; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y < -4) birds.splice(i, 1) }
  }

  /* ---------- flight ---------- */
  function step(dt) {
    time += dt; idle += dt;
    if (mode === 'spin') { power = min(1, power + dt / (holding ? .85 : 1.15)); squash.to = power > .55 ? .9 : .25; if (power >= 1) { mode = 'fly'; climb = 0; squash.to = 0; squash.kick(-7); puff(26, 1.1); flush(PADX + 50, 4); flush(PADX - 66, 2) } }
    if (mode === 'pad') power = max(0, power - dt / 1.6);
    if (mode === 'fly' || mode === 'land') {
      if (plan) { const s = plan.find(s => time < s[0]) || plan.at(-1); aim.x = s[1] * 4; aim.y = s[2] * 4 }
      if (keys.size) { const k = wide ? 1.5 : 1; look(aim.x + (keys.has('ArrowRight') - keys.has('ArrowLeft')) * 420 * k * dt, aim.y + (keys.has('ArrowDown') - keys.has('ArrowUp')) * 260 * k * dt, true) }
      if (mode === 'fly' && found && touched && !over && idle > 4 && !keys.size) { aim.x = HOT.x * 4; aim.y = HOT.y * 4 } // left alone, it goes back to what it found
      climb = min(1, climb + dt / .9); const rising = p.y > padY - 142, home = mode === 'land', px = PADX * 4, near = Math.abs(p.x - px) < 26 && Math.abs(p.vx) < 60, top = max(45, hz * .45) * 4;
      const [lo, hi] = wide ? [boxR + 60 - cx, W - 58 - cx] : narrow ? [-60, 60] : [-78, 78];
      const gx = home || (rising && mode === 'fly') ? px : clamp(aim.x + 40, lo * 4, hi * 4), gy = home ? (near ? padY : padY - 240) : lerp(top, (hill - 78) * 4, clamp((aim.y / 4 - 5) / (deep - 5)));
      const pull = wide ? 1.35 : 1, fx = clamp(15 * pull * (gx - p.x) - 6.6 * pull * p.vx, -1250 * pull * 1.3, 1250 * pull * 1.3), up = home ? (p.y > padY - 102 ? 90 : 230 * pull) : 420 * pull * climb * climb + 30, fy = clamp(11 * (clamp(gy - p.y, -up / 2.2, up / 2.2)) - 6 * p.vy, -900, 900);
      p.vx += fx * dt; p.vy += fy * dt; p.x += p.vx * dt; p.y += p.vy * dt; bank.to = clamp(fx * .0125, -15, 15) * clamp((padY - p.y) / 60);
      if (home && p.y >= padY - 1.5) { squash.kick(p.vy * .09 + 3); Object.assign(p, { x: px, y: padY, vx: 0, vy: 0 }); mode = 'pad'; bank.to = 0; squash.to = 0; puff(16, .7); tell('land') }
      if (mode === 'fly' && p.y < padY - 212 && beam.to === 0) { beam.to = 1; foot.x.x = p.x; foot.x.v = 0; if (touched) tell('fly') }
      if (mode === 'fly' && beam.x > .7) {
        const z = wide ? 1.12 : 1, d = f => Math.hypot((foot.x.x / 4 - f.x) / 19.5 / z, (foot.y.x / 4 - f.y) / 14 / z), on = FINDS.find(f => d(f) < 1); dwell = on ? dwell + dt : Math.min(0, dwell + dt);
        if (on === HOT && dwell > .28) { if (!found) { found = true; pop.to = 1; pop.kick(4); burst = 0; HOT.want = 1; tell('hot'); bank.kick(26) } else if (touched) tell('hot') }
        for (const f of [FOX, DEER]) { if (on === f && dwell > .22 && !f.want) { f.want = 1; if (f === FOX) { hop.to = 1; hop.kick(6) } tell(f.id) } if (f.want && d(f) > 1.4) { f.want = 0; if (f === FOX) hop.to = 0 } }
        for (const r of roosts) if (time - r.t > 14 && d(r) < .9) { r.t = time; flush(r.x, r.y - 14) }
      }
      if (mode !== 'fly') { FOX.want = DEER.want = 0; hop.to = 0 }
    }
    foot.x.to = aim.x; foot.y.to = aim.y; for (const s of [bank, squash, beam, pop, hop, foot.x, foot.y]) s.step(dt); drift(dt);
    if ((acc += dt) >= 1 / 12) { acc %= 1 / 12; q++; burst++; // propellers, trees, water and labels move twelve times a second
      for (const f of FINDS) f.on = f.want ? f.on + 1 : 0;
      const n = wind(); if (n > .25 && bits.length < 60) puff(n > .7 ? 3 : 1, n) }
  }

  /* ---------- hands ---------- */
  v = world(root, st, () => { lay(); pose() }); const refit = () => { fit(); pose() }; wideView.addEventListener('change', refit);
  const ro = new ResizeObserver(refit); ro.observe(el.parentElement); ro.observe(root); ro.observe(box); document.fonts?.ready.then(refit); refit(); if (mode === 'pad') p.y = padY; tell('pad');
  const spot = e => { if (wide ? box.contains(e.target) || e.target.closest?.('a,button') : !el.contains(e.target)) return null; const r = (wide ? v.cv : cv).getBoundingClientRect(), u = st.u; return [(e.clientX - r.left) / u + vx * 4, (e.clientY - r.top) / u - hz * 4] };
  if (reduced) { // the finished picture straight away; the button and the pointer move the light in one step
    let i = 0; mode = 'fly'; power = 1; time = 0; beam.x = pop.x = 1; HOT.on = 9;
    const go = (x, y, f) => { look(x, y, true); foot.x.x = aim.x; foot.y.x = aim.y; const [lo, hi] = wide ? [boxR + 60 - cx, W - 58 - cx] : narrow ? [-60, 60] : [-78, 78]; p.x = clamp(aim.x + 40, lo * 4, hi * 4); p.y = lerp(max(45, hz * .45) * 4, (hill - 78) * 4, clamp((aim.y / 4 - 5) / (deep - 5))); f ??= FINDS.find(f => Math.hypot((aim.x / 4 - f.x) / 24, (aim.y / 4 - f.y) / 17) < 1); FOX.on = f === FOX ? 9 : 0; DEER.on = f === DEER ? 9 : 0; hop.x = f === FOX ? 1 : 0; pose(); tell(f ? f.id : 'press') };
    const show = () => { const f = FINDS[i]; go(f.x * 4, f.y * 4, f); btn.textContent = ['Look at something else warm', 'Look at the next warm thing', 'Look at the hot spot'][i] };
    show(); btn.addEventListener('click', () => { i = (i + 1) % 3; show() }); root.addEventListener('pointerdown', e => { const s = !e.button && spot(e); if (s) go(...s) });
    root.addEventListener('keydown', e => { const d = { ArrowLeft: [-48, 0], ArrowRight: [48, 0], ArrowUp: [0, -32], ArrowDown: [0, 32] }[e.key]; if (d) { e.preventDefault(); go(aim.x + d[0], aim.y + d[1]) } });
    new ResizeObserver(() => go(aim.x, aim.y)).observe(root); return;
  }
  const mine = () => { touched = true; plan = null; if (demo) { demo = false; if (mode === 'fly' || mode === 'spin') btn.textContent = 'Land it' } };
  let touch0 = null; const steer = (e, s) => { mine(); holding = true; look(...s); if (mode !== 'fly') takeoff() };
  root.addEventListener('pointerdown', e => { const s = !e.button && spot(e); if (!s) return; if (e.pointerType !== 'mouse') return void (touch0 = [e.clientX, e.clientY]); e.preventDefault(); btn.focus({ preventScroll: true, focusVisible: false }); steer(e, s) });
  root.addEventListener('click', e => { if (!touch0) return; touch0 = null; const s = spot(e); if (s) { steer(e, s); holding = false } }); // a finger steers by tapping, or by moving sideways
  addEventListener('pointerup', () => holding = false); addEventListener('pointercancel', () => holding = false);
  root.addEventListener('pointermove', e => { const s = spot(e); if (e.pointerType === 'mouse') { over = !!s; if (s && (mode === 'fly' || mode === 'spin')) { mine(); look(...s) } } else if (s && holding) look(...s); else if (s && touch0) { const dx = Math.abs(e.clientX - touch0[0]); if (dx > 8 && dx > Math.abs(e.clientY - touch0[1])) steer(e, s) } });
  root.addEventListener('pointerleave', () => { over = false; idle = 0 });
  btn.addEventListener('click', () => { if (demo) { mine(); found = false; dwell = -1.5; HOT.want = 0; pop.to = 0; look(0, 32 * 4); return void tell('fly') } mine(); if (mode === 'fly' || mode === 'spin') { if (mode === 'spin' || p.y > padY - 4) { mode = 'pad'; squash.to = 0; btn.textContent = 'Take off'; tell('pad') } else land() } else { takeoff(); if (!found) look(0, 32 * 4) } });
  root.addEventListener('keydown', e => { if (!e.key.startsWith('Arrow') || mode !== 'fly') return; e.preventDefault(); mine(); keys.add(e.key); idle = 0 });
  root.addEventListener('keyup', e => keys.delete(e.key)); root.addEventListener('focusout', () => keys.clear());
  clock.add(root, (t, dt) => { step(dt); pose() });
  onArrive(el, () => setTimeout(() => { if (touched) return; demo = true; takeoff(); const t = time; plan = [[t + 3.6, 20, 30], [t + 4.7, -40, 56], [1e9, HOT.x, HOT.y]] }, 3600), .6);
}
