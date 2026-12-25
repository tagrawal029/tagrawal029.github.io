import { clock, onArrive, reduced, clamp } from './paper.js';
import { sprite } from './sprites.js';
import { bricks, rail, order, bench, things, pen } from './ghostline-wall.js';
const N = 21, TONES = ['#f2a71b', '#e0607e', '#49ad7c', '#8cc7e8'];
export async function strip(fig) {
  const cv = fig.querySelector('canvas'), g = cv.getContext('2d'), bg = document.createElement('canvas'), ghost = sprite('ghostline', 'ghost'), cheer = sprite('ghostline', 'gCheer');
  let p = 3, W = 0, H = 0, spots = [], rows = 1, done = reduced ? N : 0, t = 0, run = false, aim = null, x = -40, y = 0; await Promise.all([ghost.decode(), cheer.decode()]);
  const lay = () => {
    const w = document.documentElement.clientWidth; p = w >= 1500 ? 3 : 2; const cols = [21, 11, 7].find(c => c * 23 + 8 <= w / p) || 7; W = Math.ceil(w / p); rows = Math.ceil(N / cols); const gap = Math.min(34, Math.floor((W - 12) / cols)), x0 = Math.round((W - gap * cols + gap - 17) / 2); H = 26 + rows * 50 + 40;
    spots = Array.from({ length: N }, (_, i) => { const r = Math.floor(i / cols), c = i % cols; return [x0 + (r & 1 ? cols - 1 - c : c) * gap, 34 + r * 50] }); if (rows * cols > N) { const last = N - (rows - 1) * cols, shift = Math.round((cols - last) * gap / 2) * ((rows - 1) & 1 ? -1 : 1); spots.forEach((s, i) => { if (i >= (rows - 1) * cols) s[0] += shift }) }
    for (const c of [cv, bg]) { c.width = W; c.height = H } cv.style.width = W * p + 'px'; cv.style.height = H * p + 'px'; const b = bg.getContext('2d'), R = pen(b), by = H - 18; bricks(b, 0, 0, W, by, 0, 2, [W / 2, 10, 200]); for (let r = 0; r < rows; r++) rail(b, 0, W, 26 + r * 50); bench(b, 0, W, by); R(0, by + 7, W, 11, '#7c4d2c');
    things.toolbox(R, 10, by); things.can(R, 46, by); things.mug(R, W - 24, by); things.jar(R, W - 44, by); if (W > 400) { things.carton(R, W - 74, by); things.tape(R, 66, by); things.bucket(R, Math.round(W / 2) - 8, by) } if (reduced || done === N) { [x, y] = home() } else y = spots[0][1] - 20; draw() };
  const home = () => { const s = spots[N - 1]; return [clamp(s[0] + (rows & 1 ? 14 : -30), 0, W - 42), s[1] + 8] };
  function draw() { g.drawImage(bg, 0, 0); const q = Math.floor(t * 12); spots.forEach(([a, b], i) => { const n = Math.max(0, 1 - Math.hypot(a + 8 - x - 20, b + 12 - y - 22) / 44); order(g, a, b, reduced ? 0 : Math.sin(q * .9 + i) * n * 4, i < done ? 1 : 0, TONES[i % 4]) }); g.drawImage(done === N && !aim ? cheer : ghost, Math.round(x), Math.round(y + Math.sin(t * 4) * 2)) }
  let old = 0; lay(); new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w !== old) { old = w; lay() } }).observe(document.body); if (reduced) return;
  clock.add(cv, (_, dt) => { t += dt; if (!run) return draw();
    const to = done < N ? [spots[done][0] - 12, spots[done][1] + 2] : aim || home(), dx = to[0] - x, dy = to[1] - y, d = Math.hypot(dx, dy), v = done < N ? Math.min(d, 190 * dt) : d * Math.min(1, dt * 5); if (d > .5) { x += dx / d * v; y += dy / d * v } if (done < N && d < 8) done++; draw() }, { fps: 24 });
  onArrive(cv, () => run = true, .6);
  const point = e => { const r = cv.getBoundingClientRect(); aim = [clamp((e.clientX - r.left) / p - 20, 0, W - 42), clamp((e.clientY - r.top) / p - 22, 0, H - 50)] }; cv.addEventListener('pointermove', point); cv.addEventListener('pointerdown', point); cv.addEventListener('pointerleave', () => aim = null);
}
