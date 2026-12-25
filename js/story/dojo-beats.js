import { clock, onArrive, reduced, clamp, ease } from '../paper.js';
const H = 168, FEET = 134, R = Math.round, load = async n => { const im = new Image(); im.src = new URL(`../../art/dojo/${n}.webp`, import.meta.url); const [at] = await Promise.all([fetch(new URL(`../../art/dojo/${n}.json`, import.meta.url)).then(r => r.json()), im.decode()]); return { im, at } };
export async function mount(root) {
  const [a, w] = await Promise.all([load('atlas'), load('wide')]), { at, off } = a.at, cv = root.querySelector('canvas'), g = cv.getContext('2d'), btns = [...root.querySelectorAll('[data-beat]')];
  let W = 0, cx = 0, time = 0, beat = -1, t = 0, chain = false;
  const spr = (n, x, y, mirror) => { const [sx, sy, sw, sh] = at[n]; g.save(); g.translate(R(x) + (mirror ? sw : 0), R(y)); if (mirror) g.scale(-1, 1); g.drawImage(a.im, sx + 2, sy + 2, sw, sh, 0, 0, sw, sh); g.restore() };
  const back = (n, y) => { const [sx, sy, sw, sh] = w.at[n], x0 = cx - 320; for (let k = Math.floor(-x0 / sw); x0 + k * sw < W; k++) { g.save(); g.translate(x0 + k * sw + (k & 1 ? sw : 0), y); if (k & 1) g.scale(-1, 1); g.drawImage(w.im, sx + 2, sy + 2, sw, sh, 0, 0, sw, sh); g.restore() } };
  const UP = [[0, 'Idle0'], [.15, 'Attack0'], [.3, 'Attack1'], [.5, 'Attack2'], [1.05, 'Attack3'], [1.13, 'Attack4'], [1.21, 'Attack5'], [1.6, 'Attack4'], [1.75, 'Attack2'], [1.9, 'Attack0'], [2.05, 'Idle0']], HIT = [[0, 'Idle0'], [1.12, 'HitRecieve2'], [1.3, 'HitRecieve4'], [1.5, 'HitRecieve1'], [1.75, 'Idle0']];
  const pose = () => beat < 0 ? 'Idle0' : (beat ? HIT : UP).reduce((p, [s, n]) => t >= s ? n : p, 'Idle0');
  function draw() {
    const q = Math.floor(time * 12), hit = beat === 0 ? t > 1.18 && t < 1.42 : beat === 1 && t > 1.12 && t < 1.3, sh = hit && !reduced ? (Math.floor(t * 30) % 2 ? 2 : -2) : 0, dy = -22;
    g.setTransform(1, 0, 0, 1, sh, 0); g.fillStyle = '#1c0d2b'; g.fillRect(-4, 0, W + 8, H); back('sky', dy - 4); back('sea', 102 + dy); for (let i = 0; i < 13; i++) { const n = (i * 7 + Math.floor(q / 3) * (i % 3 + 1)) % 11, l = 5 + n * 2.2 * (1 - i / 26); g.fillStyle = i < 5 ? '#fff6cf' : '#ffc768'; g.fillRect(R(cx - l / 2 + (n - 5) * 1.6), 104 + dy + i * 2, R(l), 1) }
    spr('ship', cx - 88 + Math.sin(time * .12) * 5, 73 + dy + (Math.floor(time * 2) % 2)); back('cave', dy - 80); back('floor', 117 + dy); spr('rockR', cx + 100, 98 + dy); spr('jar', cx + 66, 102 + dy); spr('fire' + [0, 1, 2, 3, 1, 0, 3, 2][Math.floor(q / 1.5) % 8], cx - 112, 108 + dy); spr('sheep0', cx - 72, 121 + dy); spr('sheep0', cx + 178, 126 + dy, true); spr('jar', cx - 188, 100 + dy); spr('sheep0', cx - 236, 124 + dy);
    const n = 'cy' + pose(), [ox, oy] = off[n]; g.fillStyle = '#2a1440'; for (const [k, j, h] of [[.75, -3, 1], [1, -2, 3], [.75, 1, 1]]) g.fillRect(R(cx - 38 * k), FEET + j, R(76 * k), h); spr(n, cx + ox, FEET + oy);
    if (beat === 1 && t > .15 && t < 1.12) { const r = 30 - Math.min(12, R(t * 16)), x = cx, y = FEET - 88; for (const [c, o] of [['#1f130c', 1], [Math.floor(t * 8) % 2 ? '#fffaf0' : '#ffd65c', 0]]) { g.fillStyle = c; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + (u < 0 ? -r : r - 8) - o, y + (v < 0 ? -r : r - 2) - o, 9 + o * 2, 3 + o * 2); g.fillRect(x + (u < 0 ? -r : r - 2) - o, y + (v < 0 ? -r : r - 8) - o, 3 + o * 2, 9 + o * 2) } } }
    const up = beat === 0 ? ease.out(clamp((t - .55) / .18)) * (1 - ease.inOut(clamp((t - 1.6) / .3))) : 0, bob = Math.floor(time * 2.4) % 2, gy = H - 40 - up * 34 + bob * (1 - up) + (hit && beat === 0 ? 8 : 0), gx = 33 - up * 25; spr('gGuard', cx - gx - 62, gy, true);
    if (beat === 1 && t > .92 && t < 1.5) t < 1 ? spr('gBack', cx + 42, H - 34) : t < 1.12 ? spr('gGo', cx + 10, FEET - 70) : t < 1.28 ? spr('gHit', cx - 10, FEET - 92) : spr('gHit', cx + 16, FEET - 52); else spr('gGuard', cx + gx, gy);
    if (hit) { const k = beat ? [cx + 4, FEET - 84, 1.12] : [cx, H - 78, 1.18], s = t - k[2] < .05 ? 'star1' : t - k[2] < .11 ? 'star2' : 'star3', [, , sw, shh] = at[s]; spr(s, k[0] - sw / 2, k[1] - shh / 2) }
  }
  const play = i => { beat = i; t = reduced ? [.9, .9][i] : 0; btns.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (reduced) draw() };
  btns.forEach((b, i) => b.addEventListener('click', () => { chain = false; play(i) }));
  const fit = () => { const d = devicePixelRatio || 1, vw = root.clientWidth, p = Math.max(1, R((vw >= 1500 ? 5 : vw >= 1000 ? 4 : vw >= 700 ? 3 : 2) * d)) / d; W = Math.ceil(vw / p); cx = W >> 1; cv.width = W; cv.height = H; g.imageSmoothingEnabled = false; cv.style.width = W * p + 'px'; cv.style.height = H * p + 'px'; draw() }; new ResizeObserver(fit).observe(root); fit();
  if (reduced) return play(0);
  clock.add(root, (_, dt) => { time += dt; if (beat >= 0) { t += dt; if (t > 2.3) { if (chain) { chain = false; play(1) } else { beat = -1; btns.forEach(b => b.setAttribute('aria-pressed', false)) } } } draw() }, { fps: 30 });
  onArrive(cv, () => { if (beat < 0) { chain = true; play(0) } }, .6);
}
