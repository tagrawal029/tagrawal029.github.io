import { MOODS } from '../kit/tanush.js';
import { reduced, onArrive } from './paper.js';
const NS = 'http://www.w3.org/2000/svg';
const path = ([f, d]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', f); p.setAttribute('d', d); return p };
export function me(mood = 'idle') {
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 36 36'); svg.setAttribute('shape-rendering', 'crispEdges'); svg.setAttribute('class', 'guide-me'); svg.setAttribute('aria-hidden', 'true');
  const show = m => svg.replaceChildren(...MOODS[m].map(path)); svg.mood = m => show(svg.dataset.mood = MOODS[m] ? m : 'idle'); svg.mood(mood);
  if (!reduced) setInterval(() => { if (svg.dataset.mood !== 'idle' || document.hidden) return; show('blink'); setTimeout(() => svg.dataset.mood === 'idle' && show('idle'), 160) }, 3400);
  return svg;
}
export function guide(root) {
  const say = root.querySelector('[data-say]'); if (!say || say.closest('.guide') || root.id === 'also') return;
  const box = document.createElement('div'); box.className = 'guide'; const m = me(), bub = document.createElement('div'); bub.className = 'bubble'; const col = root.querySelector('.meta')?.parentElement || say.parentElement; const hint = say.closest('.hint'); (hint || col.querySelector('.hint, .meta') || say).after(box); bub.append(say); box.append(m, bub);
  const hop = () => { box.classList.remove('hop'); void box.offsetWidth; box.classList.add('hop') };
  let t; const talk = first => { bub.hidden = !say.textContent.trim(); if (!first && !bub.hidden) { m.mood('alert'); hop(); clearTimeout(t); t = setTimeout(() => m.mood('idle'), 1100) } }; new MutationObserver(() => talk()).observe(say, { childList: true, characterData: true, subtree: true }); talk(true);
  const keep = new ResizeObserver(() => { if (innerWidth < 1000) { const h = box.offsetHeight; if (h > (+box.dataset.h || 0)) { box.dataset.h = h; box.style.minHeight = h + 'px' } } else { box.dataset.h = 0; box.style.minHeight = '' } }); keep.observe(box); // on phones the bubble may grow, never shrink
  if (reduced) return; box.classList.add('down'); onArrive(box, () => { box.classList.remove('down'); hop() }, .2);
}
