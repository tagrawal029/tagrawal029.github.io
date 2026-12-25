import { stage, world, wideView, clock, spring, onArrive, reduced, clamp, ease } from '../paper.js';
const W = 250, H = 175, M = 4, LINES = ['Punch the bag until it breaks.', 'The seam split. Something moved in there.', 'It’s looking at you. One more.', 'Polyphemus, the first monster. Punch him.', 'Down he goes. He always gets back up.', 'Polyphemus, the first monster in the game.'];
const SAID = { bag: 'A punching bag hangs in a dojo with a brick wall.', cave: 'Polyphemus, a one-eyed giant, stands in his cave at sunset with a fire, a tall jar, a sheep, and a ship out at sea.' };
const WX = 195, WY = 80; // where the small picture's 0,0 sits in the wide pictures (WIDE in parts/dojo.mjs)
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return g };
const rnd = (a, b) => a + Math.random() * (b - a), R = Math.round, step12 = t => Math.floor(t * 12);

export async function mount(root) {
  const el = root.querySelector('.dojo-stage'), say = root.querySelector('[data-say]'), btn = root.querySelector('[data-punch]'), url = f => new URL('../../art/dojo/' + f, import.meta.url);
  const sheet = new Image(); sheet.src = url('atlas.webp');
  const size = () => { if (wideView.matches) return { w: 720, h: 624 }; const d = devicePixelRatio || 1, room = el.parentElement.clientWidth; let best = [0, W]; for (let w = W; w >= 214; w -= 2) { const px = Math.floor(room / w * d + .14) / d * w; if (px > best[0] + 1) best = [px, w] } return { w: best[1] * 4, h: 700 } };
  const [st, { at, off }] = await Promise.all([stage(el, 'dojo', size()), fetch(url('atlas.json')).then(r => r.json()), sheet.decode()]);
  st.part = .66; st.least = () => root.clientWidth / 640; st.fit(); // the wide pictures are 640 art pixels across
  const small = mk(W, H); small.canvas.className = 'dojo-cv'; el.append(small.canvas); let g = small;
  const FRAME = { wide: false, w: W, h: H, x: 0, y: 0, l: 0, t: 0, r: W, b: H, drop: 0 }; let view = FRAME; let wat = null, box = null; const big = new Image();
  const loadWide = async () => { if (wat) return; const get = fetch(url('wide.json')).then(r => r.json()); big.src = url('wide.webp'); await big.decode(); wat = await get };
  const wspr = (n, x, y) => { const [a, b, w, h] = wat[n]; for (let k = Math.floor((view.l - x) / w), X; (X = x + k * w) < view.r; k++) { if (k % 2 === 0) g.drawImage(big, a + 2, b + 2, w, h, R(X), R(y), w, h); else { g.save(); g.translate(R(X) + w, R(y)); g.scale(-1, 1); g.drawImage(big, a + 2, b + 2, w, h, 0, 0, w, h); g.restore() } } };
  const spr = (n, x, y, c = g) => { const [a, b, w, h] = at[n]; c.drawImage(sheet, a + 2, b + 2, w, h, R(x), R(y), w, h) };
  const flip = (n, x, y, c = g) => { const [a, b, w, h] = at[n]; c.save(); c.translate(R(x) + w, R(y)); c.scale(-1, 1); c.drawImage(sheet, a + 2, b + 2, w, h, 0, 0, w, h); c.restore() };
  const mid = (n, x, y, c = g) => spr(n, x - at[n][2] / 2, y - at[n][3] / 2, c);
  const white = {}; const flash = n => white[n] ??= (() => { const [, , w, h] = at[n], c = mk(w, h); spr(n, 0, 0, c); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); return c.canvas })();
  let hits = 0, open = false, hand = 0, touched = false, queued = null, freeze = 0, time = 0, combo = 0, comboT = 0, comboPop = 0, burstT = -1, hp = 5, hpShown = 5, ko = -1, bagFlash = 0, cyFlash = 0, sheepT = 9, cheer = 0, bigT = -1, hover = false, blink = 0;
  const swing = spring(0, { k: 30, c: 1.9 }), push = spring(0, { k: 210, c: 11 }), squash = spring(0, { k: 330, c: 13 }), cyX = spring(0, { k: 190, c: 13 }), cyY = spring(150, { k: 120, c: 11.5 }), hud = spring(-44, { k: 150, c: 13 }), chainUp = spring(0, { k: 22, c: 9 });
  const look = { x: 0, y: 0 }, aim = { x: 0, y: 0 }; let shake = 0, dent = null;
  const bits = [], fx = [], gloves = [0, 1].map(() => ({ t: 9, tx: 0, ty: 0, state: 'guard', y: 40 }));
  const PIV = -14, BX = 125, BY = 36; // where the chain hangs from, and the bag sprite's middle and top
  const toss = (x, y, n, cols, v = 90, up = 50, size = 2) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), p = rnd(.3, 1) * v; bits.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - up, s: 1 + (Math.random() * size | 0), c: cols[Math.random() * cols.length | 0], g: 260, life: rnd(.7, 1.3) }) } };
  const LEATHER = ['#cf3a31', '#a8262a', '#e8574a', '#7d1a24'], STUFF = ['#fffaf0', '#ead3ab', '#cba884'], STONE = ['#c25f3a', '#e08450', '#7d302b', '#ffc93f'], LIGHT = ['#fff6d8', '#ffd65c', '#f7b92f'];
  const bg = mk(62, 100), eg = mk(62, 100);
  function drawBag(empty) {
    bg.clearRect(0, 0, 62, 100); spr('bag', 0, 0, bg);
    if (hits === 1) spr('rip1', 0, 0, bg);
    if (hits >= 2) { eg.globalCompositeOperation = 'source-over'; eg.clearRect(0, 0, 62, 100); spr('hole', 0, 0, eg); eg.globalCompositeOperation = 'source-atop'; const ex = 14 + look.x * 3, ey = 38 + look.y * 2; if (empty) { } else if (blink < .1) spr('lid', ex, ey, eg); else if (blink < .18) spr('half', ex, ey, eg); else { spr('eye', ex, ey, eg); eg.fillStyle = '#1f130c'; const px = R(ex + 17 + look.x * 5), py = R(ey + 16 + look.y * 4); eg.fillRect(px - 4, py - 3, 8, 7); eg.fillRect(px - 3, py - 4, 6, 9); eg.fillStyle = '#ffffff'; eg.fillRect(px - 6, py - 6, 3, 3) } bg.drawImage(eg.canvas, 0, 0); spr('rip2', 0, 0, bg) }
    if (dent && dent.t < .13) mid('dent', dent.x, dent.y, bg);
    if (bagFlash > 0) { bg.globalCompositeOperation = 'source-atop'; bg.fillStyle = '#fffaf0'; bg.fillRect(0, 0, 62, 100); bg.globalCompositeOperation = 'source-over' }
  }
  function bag(ox, oy) {
    drawBag(); const a = swing.x, sq = squash.x, lift = push.x * -5; const s = Math.sin(a), c = Math.cos(a), topY = BY + lift, sy = 1 - sq * .05, hh = R(100 * sy);
    if (view.wide) for (let y = PIV; y > view.t - 9; y -= 6) spr(R(y / 6) % 2 ? 'link2' : 'link', BX - 3 + ox, y - 4 + oy);
    for (let y = PIV + 2, i = 0; y < topY + 6; y += 6, i++) { const d = y - PIV; spr(i % 2 ? 'link2' : 'link', BX - 3 + s * d + ox, PIV + d * c + oy) }
    for (let j = 0; j < hh; j++) { const row = Math.min(99, Math.floor(j / sy)), d = topY + j - PIV, x = BX + s * d, bulge = dent ? sq * 7 * Math.exp(-(((row - dent.y) / 20) ** 2)) : 0, w = R(62 + (row > 15 ? bulge : 0)); g.drawImage(bg.canvas, 0, row, 62, 1, R(x - w / 2 + ox), R(topY + j * (.3 + .7 * c) + oy - Math.abs(s) * 4), w, 1) }
  }
  let cracks = null; const crackT = [9, 9];
  function makeCracks() {
    const far = Math.max(BX - view.l, view.r - BX) + 10; cracks = [];
    const run = (x, y, a, d0, len, lvl, thick) => { let d = 0; const q = []; while (d < len) { const step = rnd(5, 13), b = a + rnd(-.75, .75); for (let i = 0; i < step; i++) { x += Math.cos(b); y += Math.sin(b) * .8; q.push([R(x), R(y), d0 + d + i, thick && d < len * .55 ? 2 : 1]) } d += step; if (Math.random() < .2 && thick) run(x, y, a + (Math.random() < .5 ? -.8 : .8), d0 + d, rnd(14, 40), lvl, 0) } cracks.push({ q, lvl }) };
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd(-.2, .2); run(BX + Math.cos(a) * 20, 86 + Math.sin(a) * 34, a, 0, rnd(26, 48), 0, 1) }
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + rnd(-.2, .2); run(BX + Math.cos(a) * 22, 86 + Math.sin(a) * 36, a, 0, far * rnd(.7, 1.05), 1, 1) }
  }
  function drawCracks(ox, oy) {
    if (!hits) return; if (!cracks) makeCracks(); const glow = Math.floor(time * 6) % 3;
    for (const pass of [0, 1]) for (const { q, lvl } of cracks) { if (lvl >= hits) continue; const open = crackT[lvl] * 520; for (const [x, y, d, w] of q) { if (d > open) break; if (y > 132 || y < 27) continue; if (!pass) { g.fillStyle = '#0c1a24'; g.fillRect(x - 1 + ox, y - 1 + oy, w + 1, w + 1) } else { g.fillStyle = w > 1 || (d + glow) % 3 > 1 ? hits > 1 ? '#ffd65c' : '#e2971f' : '#ef6a2d'; g.fillRect(x + ox, y + oy, 1, 1); if (w > 1 && hits > 1) { g.fillStyle = '#fff6d8'; g.fillRect(x + ox, y + 1 + oy, 1, 1) } } } }
  }
  const motes = Array.from({ length: 26 }, () => [Math.random(), Math.random(), rnd(.5, 1.4), rnd(0, 6)]);
  function dustMotes(cols) { const w = view.r - view.l, h = 104; motes.forEach(([a, b, s, p], i) => { if (Math.sin(time * s + p) < -.3) return; g.fillStyle = cols[i % cols.length]; g.fillRect(R(view.l + ((a * w + time * s * 2.4) % w)), R(28 + ((b * h + time * s * 1.6) % h)), 1, 1) }) }
  const owl = { y: 0, v: 0, t: 9 }; function drawOwl() { if (!view.wide || !box) return; spr(owl.y < -1 ? (Math.floor(time * 12) % 2 ? 'owlUp' : 'owl') : time % 4.3 < .13 ? 'owlBlink' : 'owl', box.x, box.y - 22 + owl.y) }
  function gym(ox, oy) {
    if (view.wide) { wspr('gym', -WX - R(look.x) + ox, -WY + oy); drawCracks(ox, oy); wspr('things', -WX - R(look.x * 1.5) + ox, -WY + oy); spr('jar', 192 + R(look.x * -2) + ox, 116 + oy); spr('jar', 296 + R(look.x * -3) + ox, 122 + oy); dustMotes(['#cba884', '#8fb9bd', '#ead3ab']) } else { spr('gym', -M + R(look.x * -1) + ox, -M + oy); drawCracks(ox, oy); spr('jar', 206 + R(look.x * -2) + ox, 116 + oy) } const w = 27 - Math.abs(swing.x) * 8, x = BX + Math.sin(swing.x) * 150 + ox; g.fillStyle = '#4b2418'; for (const [k, y, h] of [[.8, 0, 1], [1, 1, 3], [.8, 4, 1]]) g.fillRect(R(x - w * k), 154 + y + oy, R(w * 2 * k), h) }
  const clips = { idle: ['Idle0', 'Idle0', 'Idle0', 'Idle2', 'Idle2', 'Idle4', 'Idle4', 'Idle4', 'Idle6', 'Idle6'], hit: ['HitRecieve2', 'HitRecieve2', 'HitRecieve4', 'HitRecieve1'], roar: ['Attack0', 'Attack1', 'Attack1', 'Attack2', 'Attack3', 'Attack4', 'Attack3', 'Attack4', 'Attack3', 'Attack4', 'Attack2', 'Attack1', 'Attack0'], fall: ['Death1', 'Death2', 'Death2', 'Death3', 'Death4', 'Death5', 'Death6', ...Array(17).fill('Death7'), 'Death6', 'Death5', 'Death4', 'Death3', 'Death2', 'Death1'] };
  let clip = 'idle', ci = 0, cacc = 0; const play = c => { clip = c; ci = 0; cacc = 0 };
  const FEET = 156, fires = [0, 1, 2, 3, 1, 0, 3, 2];
  const bar = (x, y, w, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), 1) };
  function clouds(p, ox, oy) { const L = view.r - view.l + 90; [[10, 40, 40], [66, 58, 30], [150, 34, 52], [214, 50, 38], [262, 70, 30], [310, 28, 46], [356, 62, 34]].forEach(([x, y, w], i) => { const X = view.l - 60 + ((x + time * (1.2 + i % 3 * .6)) % L) - p * 1.2 + ox; bar(X + 7, y - 1 + oy, w - 16, '#ffd9a0'); bar(X, y + oy, w, '#ffb27a'); bar(X, y + 1 + oy, w, '#ffb27a'); bar(X + 5, y + 2 + oy, w - 12, '#f58a5a') }) }
  function glints(q, p, ox, oy) { for (let i = 0; i < 30; i++) { const s = (i * 53 + Math.floor((q + i * 5) / 14) * 31) % 97 / 97, y = 105 + (i * 17 % 22), a = (q + i * 5) % 14; if (a > 9) continue; bar(view.l + s * (view.r - view.l) - p * 1.5 + ox, y + oy, 2 + (a < 5 ? a : 9 - a) + (y - 104) / 5, y < 112 ? '#ffc08a' : '#d9708a') } }
  function gulls(p, ox, oy) { const L = view.r - view.l + 60; for (let i = 0; i < 5; i++) { const x = view.r + 30 - ((time * (7 + i) + i * 71) % L) - p * 1.6 + ox, y = 46 + i * 9 % 27 + Math.sin(time * .8 + i) * 3 + oy, f = Math.floor(time * 5 + i * 1.7) % 4; g.fillStyle = '#4a1f3d'; g.fillRect(R(x), R(y), 1, 1); for (let k = 1; k < 5; k++) { const h = [[-1, -2, -3, -3], [-1, -1, -1, 0], [0, 1, 1, 2], [-1, -1, -1, 0]][f][k - 1]; g.fillRect(R(x) - k, R(y + h), 1, 1); g.fillRect(R(x) + k, R(y + h), 1, 1) } } }
  function flock(p, ox, oy) { const jump = i => cheer > 0 ? Math.abs(Math.sin(cheer * 9 + i)) * 7 : sheepT < .5 ? Math.max(0, Math.sin((sheepT * 2 - i * .12) * 3.14)) * 5 : 0; [[252, 126, 0], [286, 134, 1], [330, 128, 0]].forEach(([x, y, f], i) => { const w = Math.sin(time * .16 + i * 2) * 9, h = jump(i); (f ? flip : spr)('sheep' + (h > 1 ? 1 : 0), x + w - p * 3.5 + ox, y - h + oy) }); spr('rockL', 296 - p * 5 + ox, view.b - 25 + oy); spr('rockR', 322 - p * 5 + ox, view.b - 42 + oy) }
  function cave(ox, oy) {
    const p = look.x, q = step12(time); const wide = view.wide; if (wide) { wspr('sky', -WX - p + ox, -M + oy); clouds(p, ox, oy); wspr('sea', -WX - p * 1.5 + ox, 102 + oy); glints(q, p, ox, oy) } else { spr('sky', -M - p + ox, -M + oy); spr('sea', -M - p * 1.5 + ox, 102 + oy) }
    spr('ship', 37 + Math.sin(time * .12) * 5 - p * 2 + ox, 73 + (Math.floor(time * 2) % 2) + oy);
    for (let i = 0; i < 13; i++) { const n = (i * 7 + Math.floor(q / 3) * (i % 3 + 1)) % 11, w = 5 + n * 2.2 * (1 - i / 26); g.fillStyle = i < 5 ? '#fff6cf' : '#ffc768'; g.fillRect(R(BX - p - w / 2 + (n - 5) * 1.6 + ox), 104 + i * 2 + oy, R(w), 1) }
    if (wide) { gulls(p, ox, oy); wspr('cave', -WX - p * 2 + ox, -WY + oy); wspr('floor', -WX - p * 3 + ox, 117 + oy) } else { spr('cave', -M - p * 2 + ox, -M + oy); spr('floor', -M - p * 3 + ox, 121 + oy) } spr('rockR', 212 - p * 4 + ox, 98 + oy);
    if (wide) flock(p, ox, oy); spr('jar', (wide ? 186 : 192) - p * 4 + ox, 102 + oy); // glow of the fire on the ground
    g.fillStyle = '#7a4186'; g.fillRect(R(8 - p * 4 + ox), 149 + oy, 50 + q % 2 * 2, 3); g.fillStyle = '#b8505f'; g.fillRect(R(14 - p * 4 + ox), 150 + oy, 38 + (q + 1) % 2 * 2, 4); spr('fire' + fires[Math.floor(q / 1.5) % 8], 15 - p * 4 + ox, 108 + oy);
    const n = 'cy' + clips[clip][ci], [, , w, h] = at[n], [dx, dy] = off[n], x = BX + cyX.x - p * 3 + ox, down = clip === 'fall' && ci > 3, y = FEET + (clip === 'fall' ? (ci > 5 && ci < 24 ? 5 : 0) : cyY.x) + oy;
    if (cyY.x < 70) { const s = down ? 46 : clamp(38 - cyY.x * .3, 12, 38); g.fillStyle = '#2a1440'; for (const [k, j, t] of [[.75, -3, 1], [1, -2, 3], [.75, 1, 1]]) g.fillRect(R(x - s * k), FEET + j + oy, R(s * 2 * k), t) }
    const st = cyY.v < -60 ? 1.06 : 1 - clamp(cyY.x * -.012, 0, .1), hh = R(h * st), im = cyFlash > 0 ? flash(n) : null; if (y - hh < view.b) im ? g.drawImage(im, R(x + dx), R(y + dy + h - hh), w, hh) : g.drawImage(sheet, at[n][0] + 2, at[n][1] + 2, w, h, R(x + dx), R(y + dy + h - hh), w, hh);
    const hop = sheepT < .55 ? Math.sin(sheepT / .55 * Math.PI) * 11 : cheer > 0 ? Math.abs(Math.sin(cheer * 9)) * 8 : 0; spr('sheep' + (hop > 1 ? 1 : 0), 57 - p * 3.5 + ox, 121 - hop + oy);
    for (let i = 0; i < 6; i++) { const t = (time * .5 + i / 6) % 1; g.fillStyle = t < .5 ? '#ffd65c' : '#ef6a2d'; g.fillRect(R(33 - p * 4 + Math.sin(t * 7 + i * 2) * 7), R(118 - t * 70), 1, 1) }
  }
  function drawHud() {
    const y = R(hud.x); if (y < -40) return; mid('name', BX, y + 14); const x = R(BX - 83); spr('bar', x, y + 26); const w = f => R(158 * f / 5);
    g.fillStyle = '#fffaf0'; g.fillRect(x + 4, y + 30, w(hpShown), 5); const a = w(hp); g.fillStyle = '#ef6a2d'; g.fillRect(x + 4, y + 30, a, 5); g.fillStyle = '#ffc93f'; g.fillRect(x + 4, y + 30, a, 2); g.fillStyle = '#a8262a'; g.fillRect(x + 4, y + 34, a, 1); g.fillStyle = '#1f130c'; for (let i = 1; i < 5; i++) g.fillRect(x + 4 + w(i) - 1, y + 30, 1, 5);
  }
  function glove(i) {
    const o = gloves[i], d = i ? 1 : -1, put = (n, x, y) => { const [, , w] = at[n]; if (i) spr(n, x, y); else flip(n, W - x - w, y) }; // everything is laid out for the right hand
    const mx = x => i ? x : W - x; let n, x, y;
    if (o.state === 'guard') { const bob = Math.floor(time * 2.4 + i * .9) % 2; n = 'gGuard'; x = 158 + aim.x * 5 * d; y = 141 + view.drop + o.y + bob - (hover ? 4 : 0) + aim.y * 3; put(n, x, y); return }
    const tx = mx(o.tx); // knuckles land here
    if (o.state === 'back') { const t = ease.out(clamp(o.t / .07)); put('gBack', 158 + t * 10, 141 + view.drop + o.y + t * 6) }
    else if (o.state === 'go') { const t = clamp(o.t / .05), sx = 176, sy = 128 + view.drop; const X = sx + (tx + 14 - sx) * t, Y = sy + (o.ty + 12 - sy) * t; g.fillStyle = '#fff6d8'; for (let k = 0; k < 3; k++) { const l = 14 + k * 5; for (let j = 0; j < l; j += 2) { const qx = X + 4 + k * 9 + j * .55, qy = Y + 34 + j; g.fillRect(R(i ? qx : W - qx), R(qy), k === 1 ? 2 : 1, 2) } } put('gGo', X - 20, Y - 14) }
    else if (o.state === 'hit') put('gHit', tx - 14, o.ty - 8);
    else { const t = ease.inOut(clamp(o.t / .16)); put(t < .4 ? 'gHit' : 'gGuard', tx - 14 + (158 - tx + 14) * t, o.ty - 8 + (141 + view.drop - o.ty + 8) * t + Math.sin(t * 3.14) * 14) }
  }
  function punch(x, y) {
    const o = gloves[hand]; if (freeze > 0 || o.state !== 'guard' || gloves[1 - hand].state === 'back' || gloves[1 - hand].state === 'go' || (burstT >= 0 && burstT < 1.15) || ko >= 0) { if (ko < 0) queued = [x, y]; return }
    const d = hand ? 1 : -1; if (open) { x = clamp(x ?? BX + d * 12, BX - 30, BX + 30); y = clamp(y ?? (hits % 2 ? 72 : 92), 58, 118) } else { x = clamp(x ?? BX + d * 9, BX - 19, BX + 19); y = clamp(y ?? 88, 66, 116) }
    Object.assign(o, { state: 'back', t: 0, tx: x, ty: y }); hand ^= 1;
  }
  function land(o, i) {
    const d = i ? -1 : 1, { tx: x, ty: y } = o; hits++; combo = comboT > 0 ? combo + 1 : 1; comboT = 2.6; comboPop = 0; fx.push({ k: 'star', x, y, t: 0 });
    if (!open) {
      const off = clamp((x - BX) / 20, -1, 1); dent = { x: clamp(31 + x - BX - Math.sin(swing.x) * 90, 16, 46), y: clamp(y - BY, 34, 76), t: 0 }; squash.x = 1; squash.v = 0; push.kick(16); swing.v *= .4; swing.kick(d * 1.45 - off * 1); bagFlash = .045;
      freeze = [.075, .1, .19][Math.min(hits, 3) - 1]; shake = [2, 3, 4][Math.min(hits, 3) - 1]; toss(x, y, 7, STUFF, 80); dust();
      if (hits === 1) toss(BX + 16, 88, 12, LIGHT, 70); else if (hits === 2) { toss(BX, 88, 16, [...LEATHER, ...STUFF], 110); toss(BX, 86, 12, LIGHT, 90); blink = -.25 } else burst();
      if (hits < 3) { crackT[hits - 1] = 0; if (hits === 2) { owl.v = -70; for (let i = 0; i < 14; i++) chip(rnd(view.l, view.r), rnd(30, 60)) } say.textContent = LINES[hits] }
    } else {
      const last = --hp <= 0; cyFlash = .05; freeze = last ? .24 : .085; shake = last ? 4 : 3; toss(x, y, last ? 26 : 10, STONE, last ? 150 : 100); cyX.kick(d * (last ? 120 : 190)); sheepT = 0;
      if (last) { ko = 0; play('fall'); say.textContent = LINES[4] } else { play('hit'); cyY.kick(-60) }
    }
  }
  const TEAL = ['#31666c', '#254f5a', '#427f7e', '#1c3d4a'], chip = (x, y) => bits.push({ x, y, vx: rnd(-14, 14), vy: rnd(0, 30), s: 1 + (Math.random() * 3 | 0), c: TEAL[Math.random() * 4 | 0], g: 320, life: rnd(.7, 1.2) });
  const dust = () => { for (let i = 0; i < 9; i++) bits.push({ x: rnd(95, 155), y: rnd(24, 30), vx: rnd(-6, 6), vy: rnd(5, 25), s: 1, c: ['#ead3ab', '#a07a5c', '#cba884'][i % 3], g: 60, life: rnd(.6, 1.1) }) };
  let snap = null, reach = null, far = 1, pieces = [], walls = [], og = mk(W, H);
  function makeReach() { const w = view.w, h = view.h; reach = new Float32Array(w * h); far = 0; const n = 22, sp = Array.from({ length: n }, (_, i) => (i % 2 ? .72 : 1.12) + rnd(-.1, .1)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x - view.x - BX, Y = y - view.y - 88, a = (Math.atan2(Y, X) / 6.2832 + 1) % 1 * n, i = Math.floor(a), f = a - i, v = Math.hypot(X, Y) / (sp[i % n] * (1 - f) + sp[(i + 1) % n] * f); reach[y * w + x] = v; if (v > far) far = v } }
  function burst() {
    burstT = 0; open = true; combo = 3; hud.x = -44;
    makeReach(); snap = null; owl.v = -150; owl.t = 0;
    if (view.wide) walls = Array.from({ length: 46 }, () => { const x = rnd(view.l, view.r), y = rnd(26, 136), a = Math.atan2(y - 80, x - BX), d = Math.hypot(x - BX, y - 88), p = rnd(60, 190); return { x, y, w: Math.random() < .5 ? 17 : 9, c: Math.random() * 3 | 0, vx: Math.cos(a) * p, vy: Math.sin(a) * p - rnd(30, 120), wait: .15 + d / far * .4, t: 0, k: rnd(.4, 1.5), r: rnd(0, 6), vr: rnd(-7, 7) } });
    bagFlash = 0; dent = null; drawBag(true); bagFlash = .06; // scraps of the bag, torn along rough edges
    const cuts = [[14, 28, 17], [46, 26, 17], [10, 54, 14], [52, 55, 15], [16, 82, 17], [46, 82, 18], [31, 14, 13]];
    pieces = cuts.map(([cx, cy, r], i) => { const c = mk(r * 2, r * 2); c.drawImage(bg.canvas, R(r - cx), R(r - cy)); const im = c.getImageData(0, 0, r * 2, r * 2), src = im.data.slice(), solid = (x, y) => src[(y * r * 2 + x) * 4 + 3] > 0, k = Array.from({ length: 9 }, () => rnd(.62, 1)), D = im.data, on = (x, y) => { const a = (Math.atan2(y - r + .5, x - r + .5) / 6.2832 + 1) % 1 * 9, j = Math.floor(a), f = a - j; return Math.hypot(x - r + .5, y - r + .5) < (r - 1) * (k[j % 9] * (1 - f) + k[(j + 1) % 9] * f) }; for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const o = (y * r * 2 + x) * 4; if (!on(x, y)) { D[o + 3] = 0; if (solid(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) D.set([31, 19, 12, 255], o) } } c.putImageData(im, 0, 0); const a = Math.atan2(cy - 52, cx - 31 + .1), p = rnd(170, 290); return { c: c.canvas, x: BX - 31 + cx, y: BY + cy, vx: Math.cos(a) * p, vy: Math.sin(a) * p - 80, r: 0, vr: rnd(-9, 9), t: 0 } });
  }
  function opening() {
    const r = 6 + (far + 14) * (burstT < .1 ? burstT * .5 : .05 + .95 * ease.inOut(clamp((burstT - .1) / .5))); if (burstT > .75) return;
    const w = view.w, h = view.h; if (!reach) makeReach(); if (!snap) { gym(0, 0); snap = g.getImageData(0, 0, w, h) } if (og.canvas.width !== w || og.canvas.height !== h) og = mk(w, h);
    cave(0, 0); const im = og.createImageData(w, h), a = new Uint32Array(im.data.buffer), b = new Uint32Array(snap.data.buffer); const c = v => 0xff000000 | (v & 255) << 16 | (v & 0xff00) | v >> 16, ink = c(0x1f130c), gold = c(0xffd65c), hot = c(0xfffaf0), org = c(0xef6a2d);
    for (let i = 0; i < a.length; i++) { const e = reach[i] - r; if (e > 5) a[i] = b[i]; else if (e > 3.4) a[i] = ink; else if (e > 1) a[i] = org; else if (e > -4) a[i] = gold; else if (e > -11) a[i] = hot }
    og.putImageData(im, 0, 0); g.drawImage(og.canvas, -view.x, -view.y);
  }
  function update(dt) {
    time += dt; const e = 1 - Math.exp(-dt * 9); look.x += (aim.x - look.x) * e; look.y += (aim.y - look.y) * e;
    if (freeze > 0) { freeze -= dt; for (const f of fx) f.t += dt * .55; bagFlash -= dt; cyFlash -= dt; return }
    const slow = ko >= 0 && ko < .5 ? .45 : 1; dt *= slow;
    for (const s of [swing, push, squash, cyX, cyY, hud, chainUp]) s.step(dt); shake = Math.max(0, shake - dt * 13); bagFlash -= dt; cyFlash -= dt; sheepT += dt; if (dent) dent.t += dt; cheer -= dt; blink += dt; crackT[0] += dt; crackT[1] += dt; owl.t += dt; owl.v += (owl.t < .7 ? 170 : 420) * dt; owl.y = Math.min(0, owl.y + owl.v * dt); if (!owl.y) owl.v = Math.min(0, owl.v); if (blink > 2.6) blink = 0;
    if (comboT > 0) comboT -= dt; comboPop += dt; if (bigT >= 0) bigT += dt; hpShown += clamp(hp - hpShown, -dt * 3, dt * 9);
    gloves.forEach((o, i) => { o.t += dt; if (o.state === 'guard') o.y += (0 - o.y) * Math.min(1, dt * 12); else if (o.state === 'back' && o.t > .07) { o.state = 'go'; o.t = 0; o.y = 0 } else if (o.state === 'go' && o.t > .05) { o.state = 'hit'; o.t = 0; land(o, i) } else if (o.state === 'hit' && o.t > .05) { o.state = 'home'; o.t = 0 } else if (o.state === 'home' && o.t > .16) { o.state = 'guard'; o.t = 0; o.y = 0 } });
    if (queued && freeze <= 0) { const q = queued; queued = null; punch(...q) }
    if ((cacc += dt) >= 1 / 12) { cacc = 0; if (++ci >= clips[clip].length) { play('idle') } if (clip === 'fall' && ci === 6) { shake = 4; bigT = 0; for (let i = -4; i < 5; i++) fx.push({ k: 'puff', x: BX + i * 17, y: FEET - 2 - (i * i % 3) * 2, vx: i * 11, t: -.02 * Math.abs(i) }); cheer = 1.4 } if (clip === 'roar' && ci === 4) shake = 2.5 }
    if (ko >= 0) { ko += dt; if (ko > 2.15 && hp <= 0) { hp = 5; say.textContent = LINES[3] } if (ko > 2.6) ko = -1 }
    if (burstT >= 0) { const was = burstT; burstT += dt; if (was < .02 && burstT >= .02) { toss(BX, 88, 50, [...STUFF, ...LEATHER, ...LIGHT], 260, 60, 3) }
      if (was < .3 && burstT >= .3) root.classList.add('burst'); if (was < .42 && burstT >= .42) { cyY.x = 130; cyY.v = -90; cyY.to = 0 } if (was < .72 && burstT >= .72) { shake = 3; for (let i = -3; i < 4; i++) i && fx.push({ k: 'puff', x: BX + i * 15, y: FEET - 1 - (i * i % 3) * 2, vx: i * 14, t: -.03 * (i * i % 4) }); sheepT = 0 } if (was < .9 && burstT >= .9) { hud.to = 0; say.textContent = LINES[3]; btn.textContent = 'Punch the giant'; el.setAttribute('aria-label', SAID.cave) } if (was < 1.15 && burstT >= 1.15) play('roar') }
    for (const b of bits) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt } for (let i = bits.length; i--;) if (bits[i].life <= 0 || bits[i].y > view.b + 6) bits.splice(i, 1);
    for (const p of pieces) { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.t += dt } if (pieces.length && pieces[0].t > 1.6) pieces = [];
    for (const b of walls) { if ((b.wait -= dt) > 0) continue; b.t += dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt } if (walls.length && burstT > 2.2) walls = [];
    for (const f of fx) { f.t += dt; if (f.vx) f.x += f.vx * dt } for (let i = fx.length; i--;) if (fx[i].t > (fx[i].k === 'star' ? .2 : .42)) fx.splice(i, 1);
  }
  const BRICK = [['#5b9c92', '#427f7e', '#254f5a'], ['#427f7e', '#31666c', '#1c3d4a'], ['#31666c', '#254f5a', '#16303d']], bricks = {};
  const brick = (w, c) => bricks[w + '/' + c] ??= (() => { const q = mk(w + 2, 11), [a, b, d] = BRICK[c]; for (const [col, x, y, bw, h] of [['#1f130c', 0, 0, w + 2, 11], [b, 1, 1, w, 9], [a, 1, 1, w, 2], [d, 1, 8, w, 2]]) { q.fillStyle = col; q.fillRect(x, y, bw, h) } return q.canvas })();
  function draw() {
    g.setTransform(1, 0, 0, 1, view.x, view.y); g.imageSmoothingEnabled = false;
    const j = Math.ceil(shake), q = Math.floor(time * 30), ox = j ? (q % 2 ? j : -j) : 0, oy = j > 1 ? (q % 3 - 1) * (j >> 1) : 0;
    if (!open || (burstT === 0 && freeze > 0)) { gym(ox, oy); bag(ox, oy) } else if (burstT >= 0 && burstT < .75) opening(); else cave(ox, oy);
    for (const b of walls) if (b.wait <= 0) { const c = brick(b.w, b.c), k = 1 + Math.min(4, Math.floor(b.t * 5)) * .25 * b.k; g.save(); g.translate(R(b.x), R(b.y)); g.rotate(R(b.r / .26) * .26); g.scale(k, k); g.drawImage(c, -c.width >> 1, -5); g.restore() }
    drawOwl();
    if (burstT > 0) for (const p of pieces) { g.save(); g.translate(R(p.x), R(p.y)); g.rotate(R(p.r / .26) * .26); const k = 1 + Math.min(1, R(p.t * 4) / 4) * .5; g.scale(k, k); g.drawImage(p.c, R(-p.c.width / 2), R(-p.c.height / 2)); g.restore() }
    if (open) drawHud();
    for (const f of fx) if (f.k === 'puff' && f.t >= 0) mid(f.t < .2 ? 'puff0' : 'puff1', f.x, f.y - f.t * 14);
    glove(0); glove(1);
    for (const f of fx) if (f.k === 'star') { const n = f.t < .018 ? 'star0' : f.t < .075 ? 'star1' : f.t < .13 ? 'star2' : 'star3'; mid(n, f.x, f.y) }
    for (const b of bits) { g.fillStyle = b.c; g.fillRect(R(b.x), R(b.y), b.s, b.s) }
    if (comboT > 0 && combo > 0 && !(burstT >= 0 && burstT < .5) && ko < 0) { const s = String(combo), up = comboPop < .05 ? -3 : comboPop < .1 ? 2 : 0; let x = view.wide ? Math.max(view.l + 6, BX - 100) : view.l + 7; const y = open ? 44 : view.wide ? -4 : 0; for (const c of s) { spr('n' + c, x, y + up); x += at['n' + c][2] - 1 } spr(combo > 1 ? 'hits' : 'hit', x + 3, y + 7) }
    if (bigT >= 0) { if (bigT > 1.35) bigT = -1; else { const y = bigT < .08 ? -10 : bigT < .16 ? 5 : bigT < .24 ? -2 : 0; mid('ko', BX, 68 + y) } }
  }
  const words = root.querySelector('.in > div:not(.frame)'), inside = e => view.wide ? !words.contains(e.target) : el.contains(e.target);
  const pt = e => { const r = g.canvas.getBoundingClientRect(), k = r.width / view.w; return [(e.clientX - r.left) / k - view.x, (e.clientY - r.top) / k - view.y] };
  const hitAt = e => { if (e.button || !inside(e) || reduced) return; touched = true; punch(...pt(e)) }; let finger = false; // a mouse punches on the way down; a finger only when it taps, so scrolling past never lands a hit
  root.addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; if (!finger) hitAt(e) }); root.addEventListener('click', e => { if (finger && e.detail && !e.target.closest('a,button')) hitAt(e) });
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || reduced) return; const [x, y] = pt(e); hover = inside(e); if (!view.wide && !hover) { aim.x = aim.y = 0; return } aim.x = clamp((x - BX) / 110, -1, 1); aim.y = clamp((y - 80) / 70, -1, 1) }); root.addEventListener('pointerleave', () => { hover = false; aim.x = aim.y = 0 });
  btn.addEventListener('click', () => { touched = true; reduced ? next() : punch() });
  const stills = [
    { b: 'Punch the giant', line: LINES[5], see: SAID.cave, hits: 3, open: true, hp: 5 }, { b: 'Start over', line: 'Down he goes.', see: 'Polyphemus lies flat on his back in his cave.', hits: 3, open: true, hp: 0 },
    { b: 'Punch the bag', line: 'Now he’s hiding in this bag.', see: SAID.bag, hits: 0 }, { b: 'Punch it again', line: 'The seam split, and so did the wall.', see: 'The bag has split along its seam, and light shines out of cracks in the wall.', hits: 1 }, { b: 'One more punch', line: 'It’s looking at you.', see: 'A big yellow eye looks out through a hole in the bag. Cracks of light run across the whole wall.', hits: 2 }];
  let still = -1; const next = () => { still = (still + 1) % stills.length; const p = stills[still]; hits = p.hits; open = !!p.open; hp = hpShown = p.hp ?? 5; play(hp ? 'idle' : 'fall'); ci = hp ? 0 : 7; burstT = open ? 9 : -1; cyY.x = cyY.to = 0; hud.x = hud.to = 0; blink = 1; btn.textContent = p.b; say.textContent = p.line; el.setAttribute('aria-label', p.see); root.classList.toggle('burst', open); draw() };
  let v = null;
  const place = () => { if (!view.wide) return; const r = g.canvas.getBoundingClientRect(), k = r.width / view.w, b = words.getBoundingClientRect(); box = { x: (b.right - r.left) / k - view.x - 40, y: Math.ceil((b.top - r.top - 4) / k) - view.y }; if (reduced) draw() }; // where the owl stands
  const lay = () => {
    snap = reach = cracks = null; walls = [];
    if (wideView.matches && v?.W && wat) { g = v.g; const x = v.ox + R(st.w / 8) - BX, y = R((v.H - H) * .45); view = { wide: true, w: v.W, h: v.H, x, y, l: -x, t: -y, r: v.W - x, b: v.H - y, drop: v.H - y - H }; place() } else { g = small; const w = st.w / 4, l = (W - w) / 2; if (g.canvas.width !== w) g.canvas.width = w; view = { ...FRAME, w, x: -l, l, r: W - l } }
    root.classList.toggle('played', view.wide); draw() };
  const widen = async () => { Object.assign(st, size()); el.style.setProperty('--ar', `${st.w}/${st.h}`); if (wideView.matches) await loadWide().catch(console.error); st.fit(); lay() };
  wideView.addEventListener('change', widen); let room = el.parentElement.clientWidth; new ResizeObserver(() => { const r = el.parentElement.clientWidth; if (r !== room && !wideView.matches) { room = r; widen() } }).observe(el.parentElement); if (wideView.matches) await loadWide().catch(console.error);
  if (reduced) { time = 1; gloves.forEach(o => o.y = 0); next() } world(root, st, (_, w) => { v = w; lay() }); lay(); new ResizeObserver(place).observe(words); new ResizeObserver(place).observe(root);
  if (reduced) return { punch() { } };
  say.textContent = LINES[0]; clock.add(root, (t, dt) => { update(dt); draw() });
  const wait = ms => new Promise(r => setTimeout(r, ms)); onArrive(el, async () => { await wait(3600); for (let i = 0; i < 3; i++) { if (touched) return; punch(); await wait(1050) } }, .6);
  return { punch };
}
