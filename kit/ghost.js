import { h, s, scope, clamp } from './util.js';
const CASES = [
  { n: 2, tab: 'Wall crack', title: 'Crack in wall next to meeting room 3.02 door', note: 'Crack filled and painted.', pass: false, box: [260, 255, 700, 480], start: 50,
    why: 'The crack running from the door frame is still there at full length; only the end at the frame was filled.' },
  { n: 1, tab: 'Ceiling stain', title: 'Water stain on ceiling above reception sofa', note: 'Sealed the roof flashing and replaced the stained tile.', pass: true, start: 55, why: 'The stain is gone and the tag on the tile matches.' },
  { n: 6, tab: 'Pipe leak', title: 'Chilled water pipe leaking again, plant room', note: 'Replaced the joint and gasket with a new coupling.', pass: true, start: 40, why: 'The new coupling is dry. The same joint was fixed once before, so the ticket is also flagged as one that came back.' },
];

export function mount(el, { assets = 'assets/' } = {}) {
  const c = scope(); let now = CASES[0], mode = 'wipe', value = 50, tried = {};
  const before = h('img', { alt: '', draggable: 'false', class: 'kit-ghost-before' }), after = h('img', { alt: '', draggable: 'false' });
  const edge = h('i', { class: 'kit-ghost-edge', 'aria-hidden': 'true' }), mark = s('svg', { viewBox: '0 0 1024 768', class: 'kit-ghost-mark', 'shape-rendering': 'crispEdges', 'aria-hidden': 'true' });
  const tagB = h('span', { class: 'kit-ghost-tag is-b' }, 'Before'), tagA = h('span', { class: 'kit-ghost-tag is-a' }, 'After');
  const view = h('div', { class: 'kit-ghost-view' }, after, before, mark, edge, tagB, tagA);
  const range = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': 'How much of the before photo to show' });
  const modes = [['wipe', 'Wipe'], ['ghost', 'See-through']].map(([id, t]) => h('button', { type: 'button', 'aria-pressed': 'false', 'data-mode': id, onclick: () => { mode = id; paint(); } }, t));
  const tabs = CASES.map((k) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => pick(k) }, k.tab));
  const title = h('h3'), note = h('p', { class: 'kit-ghost-note' }), state = h('span', { class: 'kit-ghost-state' });
  const go = h('button', { type: 'button', class: 'kit-ghost-go' }, 'Move to Done');
  const out = h('div', { class: 'kit-ghost-out', 'aria-live': 'polite' });
  const root = h('div', { class: 'kit-ghost' },
    h('div', { class: 'kit-ghost-photo' }, view, h('div', { class: 'kit-ghost-ctl' }, h('div', { class: 'kit-ghost-modes', role: 'group', 'aria-label': 'How to compare' }, modes), range)),
    h('div', { class: 'kit-ghost-ticket' }, h('div', { class: 'kit-ghost-tabs', role: 'group', 'aria-label': 'Sample tickets' }, tabs), title, h('p', { class: 'kit-ghost-status' }, 'Status ', state), h('p', { class: 'kit-ghost-by' }, 'The repair note says'), note, go, out),
    h('p', { class: 'kit-ghost-fine' }, 'Computer-generated sample photos from the app’s demo data. The verdicts are saved, not live.'));
  el.append(root);

  function paint() {
    range.value = value; range.style.setProperty('--p', `${value}%`);
    before.style.clipPath = mode === 'wipe' ? `inset(0 ${100 - value}% 0 0)` : 'none'; before.style.opacity = mode === 'wipe' ? 1 : value / 100;
    edge.style.left = `${value}%`; root.dataset.mode = mode; view.dataset.edge = value < 16 ? 'left' : value > 84 ? 'right' : '';
    tagB.style.opacity = mode === 'wipe' ? +(value > 15) : clamp(value / 40, 0, 1); tagA.style.opacity = mode === 'wipe' ? +(value < 85) : clamp((100 - value) / 40, 0, 1);
    range.setAttribute('aria-valuetext', mode === 'wipe' ? `Before photo covers ${value}%` : `Before photo ${value}% visible`);
    modes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  }
  function result() {
    const t = tried[now.n];
    root.dataset.result = t ? (now.pass ? 'pass' : 'fail') : ''; state.textContent = t && now.pass ? 'Done' : 'In progress';
    go.hidden = !!t; mark.replaceChildren();
    if (!t) { out.replaceChildren(); return; }
    if (!now.pass) {
      const [x0, y0, x1, y1] = now.box, r = 46, d = `M${x0} ${y0 + r}V${y0}H${x0 + r}M${x1 - r} ${y0}H${x1}V${y0 + r}M${x1} ${y1 - r}V${y1}H${x1 - r}M${x0 + r} ${y1}H${x0}V${y1 - r}`;
      mark.append(s('path', { d, class: 'is-halo' }), s('path', { d }));
    }
    out.replaceChildren(h('strong', {}, now.pass ? 'Verified' : 'Not fixed'), h('p', {}, now.why), h('p', { class: 'kit-ghost-gate' }, now.pass ? 'Done is allowed.' : 'Done is blocked until an after photo shows the fix.'),
      h('button', { type: 'button', class: 'kit-ghost-again', onclick: () => { if (now === CASES.at(-1)) { tried = {}; pick(CASES[0]); } else pick(CASES[CASES.indexOf(now) + 1]); tabs[CASES.indexOf(now)].focus({ preventScroll: true }); } }, now === CASES.at(-1) ? 'Start over' : 'Try the next ticket'));
  }
  function pick(k) {
    now = k; value = k.start; tabs.forEach((b, i) => b.setAttribute('aria-pressed', CASES[i] === k));
    before.src = `${assets}ghost-${k.n}-before.webp`; after.src = `${assets}ghost-${k.n}-after.webp`; before.alt = `Before the repair: ${k.title}`; after.alt = `After the repair: ${k.title}`;
    title.textContent = k.title; note.textContent = `“${k.note}”`; result(); paint();
  }
  c.on(go, 'click', () => { tried[now.n] = true; if (!now.pass) { value = 0; mode = 'wipe'; } result(); paint(); out.querySelector('button').focus({ preventScroll: true }); });
  c.on(range, 'input', () => { value = +range.value; paint(); });
  let on = false, from; const move = (e) => { const r = view.getBoundingClientRect(); value = Math.round(clamp((e.clientX - r.left) / r.width) * 100); paint(); };
  c.on(view, 'pointerdown', (e) => { if (e.button) return; on = true; from = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; if (e.pointerType === 'mouse') { view.setPointerCapture(e.pointerId); move(e); } });
  c.on(view, 'pointermove', (e) => { if (!on) return; if (from) { const dx = Math.abs(e.clientX - from[0]); if (dx < 8 || dx <= Math.abs(e.clientY - from[1])) return; from = null; } move(e); });
  c.on(view, 'click', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c.on(view, t, () => { on = false; });
  pick(CASES[0]);
  c.add(() => root.remove());
  return { destroy: c.destroy };
}
