import { me } from './guide.js';
import { reduced, clock, spring, clamp } from './paper.js';
import { sprite } from './sprites.js';
import { paintSky, ridge, FARHILL, MIDHILL, NEARHILL, hash } from './scenes/hallowand.js';
const faces = [...document.querySelectorAll('[data-guide]')].map(d => { const m = me(d.dataset.guide); d.prepend(m); return m });
const box = document.querySelector('#hold'), $ = s => box.querySelector(s), views = [...box.querySelectorAll('[data-hold]')], picks = [...box.querySelectorAll('[data-fix]')], marks = [...box.querySelectorAll('.hallowand-wait u')], mk = faces.at(-1), guide = mk.parentElement;
let hold = 0, zero = 0, fixed = false, run = 0; // hold: 0 = like a wheel, 1 = like a TV remote. zero = the hold the kit measures from
const wait = ms => new Promise(r => setTimeout(r, ms));
const tell = (text, mood) => { $('[data-tell]').textContent = text; mk.mood(mood); if (!reduced) { guide.classList.remove('hop'); void guide.offsetWidth; guide.classList.add('hop') } };
const show = () => { const v = hold - zero, d = $('.hallowand-dial'); d.classList.toggle('bad', v !== 0); $('.hallowand-dial b').style.left = 50 + v * 50 + '%'; $('[data-steer]').textContent = v.toFixed(2) };
const count = n => marks.forEach((m, i) => m.classList.toggle('on', i < n));
async function settle(me) { for (let i = 1; i <= 3; i++) { await wait(reduced ? 60 : 380); if (me !== run) return; count(i) } await wait(reduced ? 0 : 220); if (me !== run) return; zero = hold; show(); tell('Three frames later it takes a new zero. Straight again.', 'cheer') }
$('[data-change]').addEventListener('click', () => {
  const me = ++run; hold = 1 - hold; count(0); views.forEach((v, i) => { v.hidden = i !== hold; v.classList.toggle('in', i === hold) }); show();
  if (fixed) { tell('New hold. It waits before it trusts a reading.', 'think'); settle(me) }
  else if (hold !== zero) tell('Steering all the way to one side, and nobody touched it. It still measures from the old hold.', 'alert'); else tell('Back in the old hold, so the old zero is right again. That is why click order mattered.', 'think');
});
picks.forEach(b => b.addEventListener('click', () => { run++; fixed = b.dataset.fix === '1'; picks.forEach(p => p.setAttribute('aria-pressed', p === b)); zero = hold; count(0); show(); tell(fixed ? 'Now with the fix. Change the hold again.' : 'Without the fix. Change the hold and watch the steering.', 'idle') }));
show();
{ const fig = document.querySelector('#band'), cv = fig.querySelector('canvas'), g = cv.getContext('2d'), tag = fig.querySelector('.hallowand-sent'), art = {}, turn = spring(0, { k: 150, c: 15 }), lean = spring(0, { k: 90, c: 9 }), H = 150, H0 = 96, sent = [];
  const ids = ['moon', 'house', 'scarf0', 'scarf1', 'wheel0', 'wheel1', ...[0, 1, 2, 3, 4].flatMap(i => ['kart' + i, 'back' + i]), ...Array.from({ length: 11 }, (_, i) => 'phone1' + i)]; await Promise.all(ids.map(async id => { art[id] = sprite('hallowand', id); await art[id].decode() }));
  let W = 0, p = 1, back, near, t = 0, q = 0, hand = 0, last = 0; const put = (id, x, y) => g.drawImage(art[id], Math.round(x), Math.round(y));
  function lay() { const w = document.documentElement.clientWidth, d = devicePixelRatio || 1; p = Math.max(1, Math.round((w < 700 ? 2 : w < 1300 ? 3 : 4) * d)) / d; const n = Math.ceil(w / p); if (n === W) return; W = n; cv.width = W; cv.height = H; cv.style.width = W * p + 'px'; cv.style.height = H * p + 'px'; fig.style.overflow = 'clip'; g.imageSmoothingEnabled = false;
    back = document.createElement('canvas'); back.width = W; back.height = H; const b = back.getContext('2d'), mx = Math.round(W * .52); paintSky(b, W, H, H0, mx, 40, 80); for (let i = 0; i < W / 8; i++) { b.fillStyle = i % 3 ? '#ffe9b0' : '#c79bd0'; b.fillRect(hash(i + 3) * W | 0, 3 + hash(i + 60) * 52 | 0, 1, 1) }
    b.drawImage(art.moon, mx - 28, 12); b.drawImage(ridge(W, 1.2, 15, 7, FARHILL), -40, H0 - 70); const hx = Math.round(W * .1); if (W > 230) b.drawImage(art.house, hx - 31, H0 - 82); b.drawImage(ridge(W, 2.6, 9, 4, MIDHILL, { bump: [hx, 9, 46] }), -40, H0 - 70); b.drawImage(ridge(W, 5.1, 4, 3, NEARHILL, { trees: '#33235f' }), -40, H0 - 70);
    ['#38276a', '#2f3f6c', '#26526a', '#1f6156', '#227a5f'].forEach((c, i) => { b.fillStyle = c; b.fillRect(0, H0 + [0, 3, 7, 12, 19][i], W, H) }); b.fillStyle = '#3b9a72'; for (let i = 0; i < W; i++) b.fillRect(hash(i) * W | 0, H0 + 20 + hash(i + 500) * 34 | 0, 2, 1);
    b.fillStyle = '#2a2144'; b.fillRect(0, 117, W, 33); b.fillStyle = '#544c78'; b.fillRect(0, 120, W, 27); for (let x = 0; x < W; x += 24) { b.fillStyle = '#ef6a2d'; b.fillRect(x, 118, 12, 2); b.fillRect(x + 12, 147, 12, 3); b.fillStyle = '#fff3dc'; b.fillRect(x + 12, 118, 12, 2); b.fillRect(x, 147, 12, 3) }
    draw() }
  function draw() { if (!W) return; const T = turn.x, small = W < 300, px = Math.round(W * (small ? .3 : .27)), kx = Math.round(W * (small ? .8 : .76)), ky = 136, L = lean.x, li = clamp(Math.round(L * 1.7) + 2, 0, 4), slide = Math.round(L * (small ? 9 : 26));
    g.drawImage(back, 0, 0); const x = kx + slide; put('wheel' + (q >> 1 & 1), x - 26, ky - 26); put('wheel' + (q >> 1 & 1), x + 16 - 6, ky - 26); put('scarf' + (q >> 1 & 1), x + 9 + Math.round(L * 9), ky - 57); put('back' + li, x - 31 + Math.round(L * 9), ky - 37 - 45); put('kart' + li, x - 42, ky - 65);
    const a = T * 28 / 57.3, x0 = px + 26 * Math.sin(a), y0 = 112 - 28 * Math.cos(a), x1 = x - 26, y1 = ky - 57; for (const s of sent) { const u = s.k, X = Math.round(x0 + (x1 - x0) * u), Y = Math.round(y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 34); g.fillStyle = '#1f130c'; g.fillRect(X - 2, Y - 2, 6, 6); g.fillStyle = Math.abs(s.v) > .08 ? '#7be0bd' : '#fff3dc'; g.fillRect(X - 1, Y - 1, 4, 4) }
    put('phone1' + clamp(Math.round(T * 28 / 6) + 5, 0, 10), px - 132, 112 - 52);
    const v = clamp(T, -1, 1).toFixed(2); tag.textContent = 'tilt ' + (v === '-0.00' ? '0.00' : v); const m = Math.round((x0 + x1) / 2); tag.style.transform = `translate(${Math.round(small ? 14 : m * p - tag.offsetWidth / 2)}px,${Math.round(small ? 14 : (Math.min(y0, y1) - 62) * p)}px)` }
  new ResizeObserver(lay).observe(document.documentElement); 
  if (reduced) { turn.x = turn.to = lean.x = lean.to = .7; for (let i = 0; i < 9; i++) sent.push({ k: i / 9, v: .7 }); lay(); draw() }
  const at = e => { const r = cv.getBoundingClientRect(); hand = 3; turn.to = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); if (reduced) { turn.x = lean.x = turn.to; draw() } }; cv.addEventListener('pointermove', at); cv.addEventListener('pointerdown', at);
  if (!reduced) { clock.add(fig, () => q++, { fps: 12 }); clock.add(fig, (_, dt) => { t += dt; hand -= dt; if (hand <= 0) turn.to = [-.8, -.8, 0, .85, .85, 0][Math.floor(t / .9) % 6]; turn.step(dt); if (t - last > .13) { last = t; sent.push({ k: 0, v: turn.x }) } for (const s of sent) s.k += dt / .9; while (sent[0]?.k >= 1) lean.to = sent.shift().v; lean.step(dt); draw() }) } }
