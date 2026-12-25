import { h, s, scope, reduced } from './util.js';
import { ink as letters, inkPath } from '../js/scenes/myta-ink.js';
import { monkey as picture } from '../js/scenes/myta-art.js';

const TITLE = { hmm: 'Hmm, take another look', fix: 'Nice fix!', good: 'So far, so good', got: 'You got it!' };
const GOOD = 'What you have so far looks reasonable, but it isn’t finished yet. What would you do next?';
const HINTS = ['What two functions are stacked inside each other in sin(3x²)?', 'This is a job for the chain rule: what do you multiply the outer derivative by?'];
function write(text) {
  const { px, at, w } = letters(text), path = s('path', {}), show = (n) => path.setAttribute('d', inkPath(px.slice(0, n))); show(px.length);
  const svg = s('svg', { viewBox: `-4 -18 ${w + 8} 25`, class: 'kit-homework-ink', role: 'img', 'aria-label': text, 'shape-rendering': 'crispEdges', style: `--w:${w + 8}` }, path);
  return { svg, at, w, n: px.length, show };
}
const wrapped = (label) => h('span', { class: 'kit-homework-parts' }, ...label.split(/ (?=·)/).map((t) => { const { svg } = write(t); svg.setAttribute('aria-hidden', 'true'); svg.removeAttribute('role'); svg.removeAttribute('aria-label'); return svg; }));

export function mount(el) {
  const c = scope(); let slipped = false, hints = 0, timers = [], step = 0;
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const page = h('div', { class: 'kit-homework-lines', 'aria-live': 'polite' });
  const monkey = h('canvas', { class: 'kit-homework-monkey', width: 74, height: 74, role: 'img', 'aria-label': 'The myTA monkey' });
  const title = h('strong'), text = h('p'), more = h('div', { class: 'kit-homework-more' }), work = h('p', { class: 'kit-homework-work' });
  const card = h('div', { class: 'kit-homework-card', 'aria-live': 'polite' }, title, work, text, more);
  const ask = h('p', { class: 'kit-homework-ask' }), picks = h('div', { class: 'kit-homework-picks' });
  const root = h('div', { class: 'kit-homework' },
    h('div', { class: 'kit-homework-page' }, h('p', { class: 'kit-homework-problem' }, 'Problem 2a. Find dy/dx for ', h('span', { style: 'white-space:nowrap' }, 'y = sin(3x²)')), page),
    h('div', { class: 'kit-homework-helper' }, monkey, card),
    h('div', { class: 'kit-homework-next' }, ask, picks),
    h('p', { class: 'kit-homework-fine' }, 'A short recreation of one problem. The feedback, the hints, and the monkey are the app’s own. Nothing is checked live.'));
  el.append(root);

  let mood = '';
  function face(m) { if (m === mood) return; mood = m; const g = monkey.getContext('2d'); g.clearRect(0, 0, 74, 74); g.drawImage(picture(m, { flip: true }), 0, 0); if (!reduced.matches && m !== 'idle') monkey.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-12px)' }, { transform: 'translateY(0)' }], { duration: 330, easing: 'steps(5)' }); }
  function say(kind, t, body, quote) { card.dataset.kind = kind; title.textContent = t; text.textContent = body; work.textContent = quote ? `Your work: ${quote}` : ''; work.hidden = !quote; more.replaceChildren(); }
  const button = (label, fn, ink) => h('button', { type: 'button', onclick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') !== 'true') fn(); }, 'aria-label': ink ? label : null }, ink ? wrapped(label) : label);
  function offer(q, list) { const had = picks.contains(document.activeElement); ask.textContent = q; picks.replaceChildren(...list.map(([label, fn, ink]) => button(label, fn, ink))); if (had) focusFirst(); }
  const focusFirst = () => picks.querySelector('button').focus({ preventScroll: true });
  function add(line, done, quick) {
    const w = write(line), row = h('div', { class: 'kit-homework-line' }, w.svg); page.append(row);
    if (quick || reduced.matches) { done?.(w, row); return; }
    picks.querySelectorAll('button').forEach((b) => { b.setAttribute('aria-disabled', 'true'); });
    let n = 0; const more = () => { n = Math.min(w.n, n + 14); w.show(n); later(n < w.n ? more : () => done?.(w, row), n < w.n ? 33 : 220); }; w.show(0); more();
  }
  function box(w, row, from, to) {
    const x = w.at[from] - 3, wd = w.at[to] - w.at[from] + 5, r = (cls, X, Y, W, H) => s('rect', { x: X, y: Y, width: W, height: H, class: cls });
    w.svg.prepend(r('kit-homework-box', x, -17, wd, 23), r('kit-homework-boxfill', x + 2, -15, wd - 4, 19));
    row.append(h('span', { class: 'kit-homework-tag', style: `left:calc(var(--s) * ${x + 4})` }, 'Check this part'));
  }

  function begin(quick) {
    timers.forEach(clearTimeout); timers = []; page.replaceChildren(); slipped = false; hints = 0; step = 0; face('idle');
    say('idle', 'Watching your notes', 'I read each line as you write it, and I won’t give you the answer.'); add('y = sin(3x²)', null, quick);
    choose();
  }
  const choose = () => offer('Write the next line', [['dy/dx = cos(3x²)', wrong, true], ['dy/dx = cos(3x²) · 6x', right, true]]);
  function wrong() {
    face('think'); say('idle', 'Reading', 'One second.');
    add('dy/dx = cos(3x²)', (w, row) => {
      slipped = true; box(w, row, 8, 16); face('alert'); say('hmm', TITLE.hmm, 'Look at your second line. You took the derivative of the outside, but what happens to the 3x² inside it?', 'cos(3x²)');
      const hint = h('button', { type: 'button' }, 'Hint');
      hint.addEventListener('click', () => { face('happy'); say('hint', `Hint ${hints + 1}`, HINTS[hints]); hints++; if (hints < HINTS.length) { hint.textContent = 'Another hint'; more.append(hint); hint.focus({ preventScroll: true }); } else focusFirst(); });
      more.append(hint);
      offer('Your turn', [['Erase that line and try again', () => { page.lastChild.remove(); face('idle'); say('idle', 'Watching your notes', 'Try the line again.'); choose(); }]]);
    });
  }
  function right() {
    face('think'); say('idle', 'Reading', 'One second.');
    add('dy/dx = cos(3x²) · 6x', () => {
      face('happy'); if (slipped) say('good', TITLE.fix, 'That part looks right now. Keep going!'); else say('good', TITLE.good, GOOD);
      offer('Finish it', [['= 6x cos(3x²)', finish, true]]);
    });
  }
  function finish() {
    add('= 6x cos(3x²)', () => { face('cheer'); say('got', TITLE.got, 'Yes! You remembered to multiply by the inside’s derivative.'); offer('', [['Start over', () => begin(true)]]); });
  }
  begin(true);
  c.add(() => { timers.forEach(clearTimeout); root.remove(); });
  return { destroy: c.destroy };
}
