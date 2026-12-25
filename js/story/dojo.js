import { cutEdge, onArrive, reduced } from '../paper.js';
import { me } from '../guide.js';
cutEdge(document.querySelector('.foot'), 9);
for (const g of document.querySelectorAll('[data-guide]')) { g.prepend(me(g.dataset.guide)); if (!reduced) onArrive(g, () => g.classList.add('hop'), .5) }
const GLOVE = ['..####...', '.#aabb#..', '#aabbbb#.', '#abbbbb##', '#bbbbb#b#', '#bbbcc#b#', '.#cccc##.', '.#rrrr#..', '.######..'], WON = { '#': '#1f130c', a: '#fff0a8', b: '#f7b92f', c: '#b96a17', r: '#cf3a31' }, LOST = { '#': '#2b1132', a: '#5d3566', b: '#5d3566', c: '#4f2b58', r: '#4f2b58' };
(async () => {
  const sheet = new Image(); sheet.src = new URL('../../art/dojo/atlas.webp', import.meta.url); const [{ at }] = await Promise.all([fetch(new URL('../../art/dojo/atlas.json', import.meta.url)).then(r => r.json()), sheet.decode()]);
  document.querySelectorAll('[data-won]').forEach(el => {
    const won = +el.dataset.won, c = document.createElement('canvas'), W = 122, TOP = 66, H = TOP + 112; c.width = W; c.height = H; const g = c.getContext('2d'), [x, y, w, h] = at[el.dataset.giant]; el.append(c);
    g.drawImage(sheet, x + 2, y + 2, w, h, Math.round((W - w) / 2), el.dataset.giant === 'cyDeath7' ? TOP - 60 : 2, w, h);
    g.fillStyle = '#1f130c'; g.fillRect(0, TOP, W, 112); g.fillStyle = '#38183d'; g.fillRect(1, TOP + 1, W - 2, 110); g.fillStyle = '#6b3d74'; g.fillRect(1, TOP + 1, W - 2, 1);
    let n = 0; const one = i => { const k = i < won ? WON : LOST, X = 2 + i % 10 * 12, Y = TOP + 2 + Math.floor(i / 10) * 11; GLOVE.forEach((r, j) => [...r].forEach((q, m) => { if (k[q]) { g.fillStyle = k[q]; g.fillRect(X + m, Y + 1 + j, 1, 1) } })) };
    if (reduced) while (n < 100) one(n++); else onArrive(el, () => { const t = setInterval(() => { for (let i = 0; i < 4 && n < 100; i++) one(n++); if (n > 99) clearInterval(t) }, 1000 / 24) }, .3);
    const fit = () => { const d = devicePixelRatio || 1; const w = W * Math.max(1, Math.floor(Math.min(el.clientWidth, 366) / W * d)) / d + 'px'; c.style.width = w; el.parentElement.style.setProperty('--cw', w) }; new ResizeObserver(fit).observe(el); fit();
  });
})().catch(console.error);
const jab = document.querySelector('.jab'); import('./dojo-jab.js').then(m => m.mount(jab)).catch(e => { console.error(e); jab.classList.add('plain') });
const beats = document.querySelector('.beats'); import('./dojo-beats.js').then(m => m.mount(beats)).catch(e => { console.error(e); beats.hidden = true });
