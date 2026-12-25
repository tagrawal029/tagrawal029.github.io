import { reduced, onArrive } from './paper.js';
import { ink, inkPath } from './scenes/myta-ink.js';
import * as A from './scenes/myta-art.js';
import { monkey, canvas, box, outline, INK, TAILS } from './scenes/myta-art.js';
export function talker(el) {
  const [c, g] = canvas(74, 74); c.setAttribute('aria-hidden', 'true'); let q = 0; const draw = () => { g.clearRect(0, 0, 74, 74); g.drawImage(monkey('idle', { flip: true, bob: q % 12 < 6 ? 0 : 1, blink: q % 37 < 2 }), 0, 0) }; draw(); el.append(c);
  const [t, tg] = canvas(7, 7); TAILS.down.forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && box(tg, x, y, 1, 1, ch === 'W' ? '#fffaf0' : INK))); el.querySelector('p').append(t); if (reduced) return;
  let on = false; new IntersectionObserver(e => { on = e.at(-1).isIntersecting }).observe(el); setInterval(() => { if (on && !document.hidden) { q++; draw() } }, 1000 / 12); el.classList.add('down'); onArrive(el, () => el.classList.replace('down', 'up'), .3);
}
export function ticks(el) {
  const top = ink('y = sin(3x²)').px, { px } = ink('dy/dx = cos(3x²)'), n = px.length, at = (l, y) => inkPath(l.map(([a, b]) => [a + 8, b + y])); let last = 0;
  el.innerHTML = [[.3, 'changed'], [.64, 'changed'], [1, 'changed'], [1, 'still'], [1, 'still'], [1, 'read it']].map(([f, t], i) => { const k = Math.round(n * f), old = px.slice(0, last), fresh = px.slice(last, k); last = k; return `<div${i === 5 ? ' class="now"' : ''}><svg viewBox="0 0 120 58" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h120v58h-120z" fill="#d5d5d8"/><path d="M0 28h120v1h-120zM0 52h120v1h-120z" fill="#b4b4ba"/><path d="${at(top, 23)}${at(old, 47)}" fill="#3c3c42"/><path d="${at(fresh, 47)}" fill="#c8241d"/></svg><span aria-hidden="true">${t}</span></div>` }).join('');
}
const OWL = ['..PP......', '..PPP.....', '..PPPPPPPP', '.PPPPPPPPP', '.PPWWWWPPP', '.PWWWWWWPP', '.PWWKKWWPP', '.PWWKKWWPO', '.PWWWWWWPO', '.PPWWWWPPO', '.DPPPPPPPP', 'DDPPPLLLLL', 'DDPPLLDLLD', 'DDPPLLLLLL', 'DDPPLDLLDL', 'DDPPLLLLLL', '.DDPPLLDLL', '..DPPPLLLL', '...DPPPPPP', '...OOO....'], COL = { P: '#7a4fc0', D: '#54318f', L: '#c4a6f0', W: '#fffaf0', K: '#1f130c', O: '#f59b23' };
export function owl(el) {
  const [c, g] = canvas(22, 22); OWL.forEach((r, y) => [...r].forEach((ch, x) => { if (COL[ch]) { box(g, 1 + x, 1 + y, 1, 1, COL[ch]); box(g, 20 - x, 1 + y, 1, 1, COL[ch]) } })); outline(c); c.className = 'myta-owl'; c.setAttribute('aria-hidden', 'true');
  const view = el.querySelector('.myta-web'), btn = el.querySelector('button'), out = el.querySelector('[data-out]'); view.append(c); let shown = false;
  const set = b => { shown = b; view.classList.toggle('found', b); out.textContent = b ? 'There it is, stuck on the first frame.' : 'Status: the owl has been shown.'; btn.textContent = b ? 'Hide it again' : 'Take a screenshot' };
  btn.addEventListener('click', () => { if (!shown && !reduced) { view.classList.remove('flash'); void view.offsetWidth; view.classList.add('flash') } set(!shown) }); set(false);
}
const SAY = ['Draft 1 has 6x in it. The code stops it.', 'Draft 2 says the answer in words. The second AI stops it.', 'Draft 3 only asks a question. It passes both, so you see it.'];
export function gates(el) {
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), tags = [...el.querySelectorAll('[data-gate]')], line = el.querySelector('[data-line]'), btn = el.querySelector('button'), H = 150, D = 106, far = A.far(80), mid = A.mid(110), near = A.near(120), back = A.back(), sun = [A.sun(20, 0), A.sun(20, 1)], clouds = [0, 1, 2].map(A.cloud), ball = A.ball(), mug = A.mug(), books = A.books(), apple = A.apple(), six = ink('6x');
  let W = 0, sky, table, X = [], q = 0, n = 0, x = 0, held = 0, balls = [], mood = 'idle', done = false, on = false, lamps = ['', ''];
  const fit = () => { const w = el.querySelector('.myta-gates').clientWidth, p = w < 700 ? 2 : w < 1700 ? 3 : 4; W = Math.ceil(w / p); cv.width = W; cv.height = H; cv.style.width = W * p + 'px'; cv.style.height = H * p + 'px'; g.imageSmoothingEnabled = false; sky = A.sky(W, H, A.HIGH.slice(2), 90); table = A.desk(W, H - D);
    const s = Math.min(W, 420), l = (W - s) / 2; X = [l + s * .2, l + s * .5, Math.min(l + s * .83, W - 40)].map(Math.round); tags.forEach((t, i) => { t.style.left = X[i] * p + 'px'; t.style.top = 36 * p + 'px' }); draw() };
  const strip = (pic, y) => { for (let a = 0; a < W; a += pic.width) g.drawImage(pic, a, y) };
  function slip(a, y, kind) { a = Math.round(a) - 14; box(g, a - 1, y - 1, 30, 24, INK); box(g, a, y, 28, 22, '#fffaf0'); box(g, a, y, 28, 3, '#ffe9a8');
    if (kind === 0) { g.fillStyle = '#22307c'; for (const [u, v] of six.px) g.fillRect(a + 6 + u, y + 18 + v, 1, 1) } else if (kind === 1) for (const [v, w] of [[7, 20], [11, 16], [15, 19]]) for (let i = 0; i < w; i += 6) box(g, a + 4 + i, y + v, Math.min(5, w - i), 2, '#22307c'); else ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..', '..##..'].forEach((r, v) => [...r].forEach((c, u) => c === '#' && box(g, a + 8 + u * 2, y + 5 + v * 2, 2, 2, '#22307c'))) }
  const post = (a, front) => { const y = D - 40; if (front) { box(g, a + 15, y + 4, 8, 49, INK); box(g, a + 16, y + 5, 6, 47, '#7a53a0'); box(g, a + 16, y + 5, 2, 47, '#a17bd0') } else { box(g, a - 23, y + 4, 8, 44, INK); box(g, a - 22, y + 5, 6, 42, '#5a3a70') } };
  const beam = (a, s) => { const y = D - 42; box(g, a - 25, y - 4, 50, 12, INK); box(g, a - 24, y - 3, 48, 10, '#7a53a0'); box(g, a - 24, y - 3, 48, 2, '#a17bd0'); box(g, a - 5, y - 8, 10, 13, INK); box(g, a - 4, y - 7, 8, 11, s === 'no' ? '#ff4a35' : s === 'yes' ? '#58d68a' : '#c9b9d8'); box(g, a - 3, y - 6, 2, 2, '#fffaf0'); if (s === 'no' && q % 4 < 2) for (const [u, v, w, h] of [[-12, -5, 5, 2], [7, -5, 5, 2], [-1, -14, 2, 4]]) box(g, a + u, y + v, w, h, '#ff4a35') };
  function draw() {
    if (!W) return; g.drawImage(sky, 0, 0); g.drawImage(sun[Math.floor(q / 6) % 2], Math.round((X[0] + X[1]) / 2) - 29, 6); strip(back, -30); for (let i = 0; i < W / 110; i++) g.drawImage(clouds[i % 3], Math.round((i * 117 + 30 - q * .1) % (W + 80) + W + 80) % (W + 80) - 66, 6 + i * 7 % 16);
    strip(far, 26); strip(mid, 48); strip(near, 76); g.drawImage(table, 0, D);
    if (W > 440) { g.drawImage(apple, X[0] - 74, D - 12); g.drawImage(books, Math.min(X[2] + 48, W - 68), D - 22); if (X[0] > 130) g.drawImage(mug, X[0] - 124, D - 38) }
    X.slice(0, 2).forEach(a => post(a, false)); g.drawImage(monkey(mood, { flip: true, bob: q % 14 < 7 ? 0 : 1, blink: q % 41 < 2 && mood === 'idle' }), X[2] - 37, D - 62);
    for (const b of balls) g.drawImage(ball, Math.round(b.x) - 8, Math.round(b.y) - 13); if (x > -20) slip(x, D - 12, n); X.slice(0, 2).forEach((a, i) => { post(a, true); beam(a, lamps[i]) });
  }
  const stop = () => n < 2 ? X[n] : X[2] - 42, tell = i => { line.textContent = SAY[i] };
  const start = () => { n = 0; x = -19; held = 0; balls = []; mood = 'idle'; lamps = ['', '']; done = false; line.textContent = 'Here comes draft 1.'; btn.setAttribute('aria-disabled', 'true') };
  const end = () => { n = 2; x = stop(); lamps = ['yes', 'yes']; mood = 'happy'; done = true; tell(2); btn.setAttribute('aria-disabled', 'false'); balls = [0, 1].map(i => ({ x: X[i] + 5, y: D + 32, vy: 0, vx: 0 })) };
  function step() {
    q++; for (const b of balls) if (b.y < D + 32) { b.vy += 1.4; b.y = Math.min(D + 32, b.y + b.vy); b.x += .8 }
    if (!done && on) { if (held) { if (--held === 14 && n < 2) { balls.push({ x, y: D, vy: -7 }); x = -40 } if (!held) { if (n < 2) { n++; x = -19; lamps = ['', '']; mood = 'idle'; line.textContent = `Here comes draft ${n + 1}.` } } }
      else { x += Math.max(3, W / 90); if (n > 0 && x > X[0]) lamps[0] = 'yes'; if (n > 1 && x > X[1]) lamps[1] = 'yes'; if (x >= stop()) { x = stop(); if (n < 2) { lamps[n] = 'no'; mood = 'alert'; held = 34; tell(n) } else end0() } } }
    draw();
  }
  const end0 = () => { done = true; mood = 'cheer'; tell(2); btn.setAttribute('aria-disabled', 'false'); setTimeout(() => { if (done) mood = 'happy' }, 1600) };
  start(); fit(); new ResizeObserver(() => { const a = X[2]; fit(); if (done && X[2] !== a) { x = stop(); draw() } }).observe(el);
  if (reduced) { end(); btn.hidden = true; return draw() }
  btn.addEventListener('click', () => { if (btn.getAttribute('aria-disabled') === 'true') return; line.setAttribute('aria-live', 'polite'); start(); on = true });
  let near2 = false; new IntersectionObserver(e => { near2 = e.at(-1).isIntersecting }).observe(el); onArrive(cv, () => { on = true }, .6); setInterval(() => { if (near2 && !document.hidden) step() }, 1000 / 12);
}
