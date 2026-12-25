import { sprite } from '../sprites.js';
import { reduced, onArrive } from '../paper.js';
import { paintHall, shade, ROAD } from '../scenes/amber-hall.js';
const P = 2; // screen pixels per art pixel, the same as the blocks on the shelf
export async function shelf(el) {
  const cv = document.createElement('canvas'), out = cv.getContext('2d'), room = document.createElement('canvas'), g = room.getContext('2d', { willReadFrequently: true }); cv.className = 'amber-hall'; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
  const all = {}, pic = id => all[id] ??= sprite('amber', id), blocks = [...el.querySelectorAll('.amber-wall i')], wreck = [['barrier', 502, -107], ['comb', 475, 19], ['inside', 0, 0], ['dummy', 176, 14], ['box', -6, -14], ['nose2', 0, 0], ['body', 0, 0], ['wheel0', 48, 112]];
  await Promise.all(['wall', 'rail', 'track', 'lampOff', 'cone', 'camera', ...wreck.map(w => w[0])].map(id => pic(id).decode()));
  let W = 0, H = 0, lit = reduced ? 1 : 0;
  const paint = () => {
    const w = Math.ceil(el.clientWidth / P), h = Math.ceil(el.clientHeight / P); if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h; cv.width = room.width = W; cv.height = room.height = H; cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px' }
    const oy = H - ROAD - 80, ox = Math.round(W / 2) - 125, v = { W, H, ox, oy }; paintHall(g, v, pic, { lit: false, cones: W > 600 ? [24, 74] : [], cams: false });
    const boxes = [...el.children].filter(n => n !== cv), left = el.getBoundingClientRect().left, end = (boxes.at(-1).getBoundingClientRect().right - left) / P, mid = Math.round(((boxes[0].getBoundingClientRect().left - left) / P + end) / 2);
    shade(g, v, { x: mid, y: oy + 50, r: 30 + lit * Math.max(110, W * .24) });
    if (W >= 650) { const x = end + 8, y = oy + 94; for (const [id, dx, dy] of wreck) { const im = pic(id), at = [Math.round(x + dx / 4) - 2, Math.round(y + dy / 4) - 2]; g.drawImage(im, ...at, id === 'comb' ? 9 : im.width, im.height) } }
    out.clearRect(0, 0, W, H); out.drawImage(room, 0, 0);
  };
  new ResizeObserver(paint).observe(el); paint(); if (reduced) return;
  blocks.forEach(b => b.classList.add('off'));
  onArrive(el, () => { const t0 = performance.now(); let n = 0, step = 0; const id = setInterval(() => { const k = Math.min(blocks.length, Math.floor((performance.now() - t0) / 28)); while (n < k) blocks[n++].classList.remove('off'); const s = Math.floor(k / blocks.length * 8); if (s !== step) { step = s; lit = s / 8; paint() } if (n === blocks.length) clearInterval(id) }, 83) }, .4);
}
