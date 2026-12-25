import { clock, reduced } from './paper.js';
import { sprite } from './sprites.js';
const INK = '#1f130c', D = .4, WAVE = 40, SCOPE = 54, UP = 98, GND = 146, H = 158;
export async function strip(el) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A long strip of the circuit board with the voltage drawn above it: a steady high line at the input, a square wave after the two switches, and a steady lower line after the coil.'); el.prepend(cv);
  const art = Object.fromEntries(['Q1', 'Q2', 'L1', 'C2', 'R1'].map(id => [id, sprite('buck', id)])); await Promise.all(Object.values(art).map(c => c.decode()));
  let W = 0, xq = 0, xl = 0, xc = 0, beat = 0; const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), h) }, put = (id, x, bottom) => { const c = art[id]; g.drawImage(c, Math.round(x - c.width / 2), bottom - c.height + 2) };
  const fit = () => { const w = el.clientWidth, p = w < 700 ? 2 : 3; W = Math.ceil(w / p); cv.width = W; cv.height = H; cv.style.width = W * p + 'px'; cv.style.height = H * p + 'px'; xq = Math.round(W * .3); xl = Math.round(W * .62); xc = Math.min(W - 14, xl + 38); el.style.setProperty('--a', xq * p + 'px'); el.style.setProperty('--b', (xl - xq) * p + 'px'); draw() };
  const isOn = t => ((t % WAVE) + WAVE) % WAVE < D * WAVE, sw = () => xq + 13; // where the switch node trace starts
  function draw() {
    const now = beat * 2, on = isOn(now), hi = 12, lo = 42, mid = Math.round(lo - D * (lo - hi));
    box(0, 0, W, SCOPE, '#0f3532'); for (let x = W % 24 >> 1; x < W; x += 24) box(x, 0, 1, SCOPE, '#1f5751'); for (const y of [15, 27, 39]) box(0, y, W, 1, '#1f5751'); box(0, 0, W, 3, '#3a3842'); box(0, 3, W, 1, INK); box(0, SCOPE - 4, W, 1, INK); box(0, SCOPE - 3, W, 3, '#3a3842');
    box(0, hi, xq, 2, '#ffd23a'); let py = hi; for (let x = xq; x < xl; x++) { const y = isOn(now - (x - xq)) ? hi : lo; box(x, Math.min(y, py), 1, Math.abs(y - py) + 2, '#ffd23a'); py = y } box(xl, Math.min(py, mid), 1, Math.abs(mid - py) + 2, '#ff8a4c'); box(xl, mid, W - xl, 3, '#ff8a4c');
    box(0, SCOPE, W, H, '#1c7a50'); box(0, SCOPE, W, 1, INK); box(0, SCOPE + 1, W, 1, '#58c08c'); box(0, H - 6, W, 6, '#0d4a31'); box(0, H - 6, W, 1, '#5fb98a');
    const lit = c => c ? ['#7a3a06', '#ffb917', '#fff0a0'] : ['#7a3a06', '#c78443', '#e3a45c'], run = (x, y, w, h, c) => { const [a, b, d] = lit(c); box(x - 1, y - 1, w + 2, h + 2, a); box(x, y, w, h, b); w > h ? box(x, y + 1, w, h - 2, d) : box(x + 1, y, w - 2, h, d) };
    run(-2, UP - 2, xq + 4, 5, on); run(xq + 9, UP - 2, xl - xq, 5, true); run(xl + 10, UP - 2, W, 5, true); run(-2, GND - 2, W + 4, 5, true); run(xq + 22, UP + 3, 3, GND - UP - 5, !on); run(xc - 5, UP + 3, 3, 26, true); run(xc + 5, UP + 26, 3, GND - UP - 28, true);
    if (!reduced) { const dots = (a, b, y, off) => { for (let x = a + ((off % 16) + 16) % 16; x < b; x += 16) box(x, y - 1, 3, 3, '#e2432f') }; if (on) dots(0, xq - 1, UP, now); dots(sw(), xl - 12, UP, now); dots(xl + 16, W, UP, now); dots(xl + 20, W, GND, -now); dots(on ? 0 : xq + 24, xl - 18, GND, -now); if (!on) for (let y = GND - 6 - now % 16; y > UP + 4; y -= 16) box(xq + 22, y, 3, 3, '#e2432f') }
    put('Q1', xq, UP + 1); put('Q2', xq + 24, GND - 3); put('L1', xl, UP + 22); put('C2', xc + 1, UP + 34); put('R1', xl, GND + 7);
  }
  new ResizeObserver(fit).observe(el); fit(); if (!reduced) clock.add(el, () => { beat++; draw() }, { fps: 12 });
}
