import { sprite } from './sprites.js';
import { clock, onArrive, reduced, clamp } from './paper.js';
import { town } from './elevate-town.js';
const f = x => x * x - 6 * x + 5, X0 = -.05, STAGE = { x: 160, y: 83, u: 13 }, WIDE = 250;
export async function moment(box) {
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), ids = ['school', 'rail', 'chimney', 'mast', 'wheel0', 'platform', 'line0', 'line1', 'line2', 'line3', 'line4', 'books', 'cable', 'tail', 'body', 'head', 'headYay', 'arm', 'pigeon', 'tree', 'pin1', 'pin5', 'vertex', 'tag', 'plane'];
  const art = Object.fromEntries(ids.map(id => [id, sprite('elevate', id)])); await Promise.all(Object.values(art).map(a => a.decode().catch(() => { })));
  const place = await town(); let W = 0, H = 0, ox = 0, oy = 0, route = [], done = reduced ? 1e9 : 0, going = false, now = 0;
  const put = (id, x, y, px = 0, py = 0) => g.drawImage(art[id], ox + Math.round(x) - px - 2, oy + Math.round(y) - py - 2);
  function size() {
    const dpr = devicePixelRatio || 1, cw = box.clientWidth, p = Math.max(1, Math.min(4, Math.floor(cw / (cw < 700 ? WIDE : 330) * dpr) / dpr)); W = Math.ceil(cw / p); H = cw < 700 ? 215 : 205; ox = W < 330 ? (W - WIDE) >> 1 : Math.round((W - WIDE) / 2); oy = H - 180;
    cv.width = W; cv.height = H; cv.style.width = W * p + 'px'; cv.style.height = box.style.height = H * p + 'px'; g.imageSmoothingEnabled = false; place.build({ W, H, ox, oy });
    route = []; let d = 0, last; const end = 3 + Math.sqrt(4 + (STAGE.y + oy) / STAGE.u); for (let x = X0; x <= end; x += .008) { const q = [STAGE.x + x * STAGE.u, STAGE.y - f(x) * STAGE.u]; if (last) d += Math.hypot(q[0] - last[0], q[1] - last[1]); route.push([...q, d, x]); last = q } draw();
  }
  function draw() {
    if (!W) return; place.draw(g, { q: reduced ? 0 : now, sun: 7, sunX: 173, lit: 4 });
    [[163, 162], [186, 160], [212, 164], [238, 160]].forEach(([x, y]) => put('tree', x, y, 8, 28)); put('school', 10, 57); put('rail', 15, 57); put('rail', 127, 57);
    put('chimney', 16, 34); put('mast', 120, 24); put('wheel0', 130, 23); put('wheel0', 143, 23); g.fillStyle = '#1f130c'; g.fillRect(ox + 149, oy + 29, 1, 88); put('books', 149, 117, 12, 0);
    for (let i = 0; i < 5; i++) { g.drawImage(art['line' + i], 2, 2, 110, 20, ox + 18, oy + 60 + i * 20, 110, 20) } put('platform', 11, 56); put('pigeon', 24, 34, 7, 12);
    const kx = 54, feet = 56; put('tail', kx - 4, feet - 36, 13, 5); put('body', kx, feet + 1, 14, 28); put(done > 1e8 ? 'headYay' : 'head', kx, feet - 26, 13, 22); put('arm', kx + 1, feet - 22, 4, 3);
    const seen = route.filter(r => r[2] <= done && r[2] % 12 < 9); g.fillStyle = '#1f130c'; for (const [x, y] of seen) { const X = ox + Math.round(x), Y = oy + Math.round(y); g.fillRect(X - 2, Y - 1, 5, 3); g.fillRect(X - 1, Y - 2, 3, 5) } g.fillStyle = '#fffaf0'; for (const [x, y] of seen) g.fillRect(ox + Math.round(x) - 1, oy + Math.round(y) - 1, 3, 3);
    const at = x => route.find(r => r[3] >= x)[2] < done; if (at(1)) put('pin1', 173, 83, 1, 26); if (at(5)) put('pin5', 225, 83, 15, 26); if (at(3)) { put('tag', 199 - 23, 140); put('vertex', 199, 135, 6, 6) }
    const tip = going && route.find(r => r[2] >= done); if (tip) { const a = Math.atan(-(2 * tip[3] - 6)); g.save(); g.translate(ox + Math.round(tip[0]), oy + Math.round(tip[1])); g.rotate(a); g.drawImage(art.plane, -13, -8); g.restore() }
  }
  new ResizeObserver(size).observe(box); size(); if (reduced) return;
  clock.add(box, (t, dt) => { now = t; if (going) { done += dt * 95; if (done > route.at(-1)[2]) { done = 1e9; going = false } } draw() }, { fps: 12 });
  onArrive(box, () => setTimeout(() => { done = 0; going = true }, 500), .5);
}
