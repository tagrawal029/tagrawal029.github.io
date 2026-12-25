import { h, s, scope, reduced } from './util.js';
const NETS = [
  ['Vin+', 'Input', ['Vin+'], 'The higher DC voltage arrives here and waits at the top MOSFET, Q1.'],
  ['SW', 'Switch node', ['SW', 'Net-(Q1-S)'], 'Q1, Q2, and the inductor meet here. It flips between the input voltage and ground.'],
  ['Vout+', 'Output', ['Vout+'], 'After the inductor and capacitor, the square wave has settled into a lower DC voltage.'],
  ['PWM', 'PWM in', ['PWM'], 'The square wave that sets the timing. Its duty cycle decides the output voltage.'],
  ['HIGHDR', 'High gate', ['HIGHDR', 'Net-(Q1-G)'], 'The gate driver turns Q1 on and off through a 100 Ω resistor.'],
  ['LOWDR', 'Low gate', ['LOWDR', 'Net-(Q2-G)'], 'The gate driver turns Q2 on whenever Q1 is off.'],
  ['BOOT', 'Bootstrap', ['BOOT'], 'A small capacitor rides on the switch node so the driver can lift Q1’s gate above the input.'],
  ['Vout-', 'Current sense', ['Vout-'], 'The inductor current returns through a 0.5 Ω resistor, so its voltage shows that current.'],
  ['OPAMP_OUT', 'Op amp', ['OPAMP_OUT', 'Net-(U1A--)'], 'The op amp makes the sense voltage 5 times larger, so it is easier to read.'],
  ['10V', '10 V supply', ['10V', '10VD'], 'Powers the gate driver and the op amp.'],
  ['GND', 'Ground', ['GND'], 'The return path. A poured sheet of ground copper fills the back of the board.'],
];
const FIRST = ['Vin+', 'SW', 'Vout+']; // shown first; the rest wait under "More connections"
NETS.sort((a, b) => (FIRST.indexOf(a[0]) + 99) % 99 - (FIRST.indexOf(b[0]) + 99) % 99 || 0);
const GROUP = Object.fromEntries(NETS.flatMap(([id, , members]) => members.map((m) => [m, id])));
const L = 100e-6, C = 10e-6, VIN = 10;
const LABELS = { L1: [157.5, 140.4], Q1: [145.2, 127.2], Q2: [143.4, 146.6], R1: [148.5, 117.5], U1: [172, 103], IC2: [170.4, 111.6], Vin1: [122.6, 123.2], Vout1: [122.6, 138.7], PWM1: [118.4, 106.9], '10VD1': [121, 91.6] };
const TEXT = { L1: 'Inductor', Q1: 'Q1', Q2: 'Q2', R1: 'Sense resistor', U1: 'Op amp', IC2: 'Driver', Vin1: 'Input', Vout1: 'Output', PWM1: 'PWM', '10VD1': '10 V' };

const C_ = { edge: '#0d4a31', base: '#1c7a50', pour: '#186b48', pourOn: '#3f9fc0', gap: '#1c7a50', front: '#b0773c', frontOn: '#ffd23a', frontPeek: '#eda94a', back: '#2f8a86', backOn: '#7fe3ff', backPeek: '#55b9c4', pad: '#d9b27a', padOn: '#fff6cf', hole: '#0d2b20', silk: '#8fcdb0' };
function targets(data, [x0, y0, w, hh]) {
  const svg = s('svg', { viewBox: [x0, y0, w, hh].join(' '), class: 'kit-board-svg', role: 'img', 'aria-label': 'Two-layer circuit board. Use the list of nets to light each connection.' });
  for (const t of data.tracks) svg.append(s('line', { x1: t[0], y1: t[1], x2: t[2], y2: t[3], 'data-net': GROUP[t[6]], 'data-back': t[5], 'stroke-width': 2.8 }));
  for (const p of data.parts) for (const q of p.pads) if (GROUP[q[7]]) svg.append(s('circle', { cx: q[2], cy: q[3], r: Math.max(q[4], q[5], 2.4) / 2 + 0.5, 'data-net': GROUP[q[7]] }));
  return svg;
}
function paint(cv, data, [x0, y0, w, hh], cells, { net, peek, flipped }) {
  const k = cells / w, W = cells, H = Math.round(hh * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), X = (x) => (x - x0) * k, Y = (y) => (y - y0) * k, box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); };
  const trace = (a, b, width, c, grow = 0) => { const n = Math.max(1, Math.round(width * k)) + grow, ax = Math.round(X(a[0]) - n / 2), ay = Math.round(Y(a[1]) - n / 2), bx = Math.round(X(b[0]) - n / 2), by = Math.round(Y(b[1]) - n / 2), m = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); g.fillStyle = c; for (let i = 0; i <= m; i++) g.fillRect(Math.round(ax + (bx - ax) * (m ? i / m : 0)), Math.round(ay + (by - ay) * (m ? i / m : 0)), n, n); };
  const dot = (x, y, d, c) => { const n = Math.max(2, Math.round(d * k)), a = Math.round(X(x) - n / 2), b = Math.round(Y(y) - n / 2); g.fillStyle = c; if (n < 4) g.fillRect(a, b, n, n); else { g.fillRect(a + 1, b, n - 2, n); g.fillRect(a, b + 1, n, n - 2); } };
  const tone = (id, kind) => C_[kind + (id === net ? 'On' : id === peek && kind !== 'pad' ? 'Peek' : '')];
  box(0, 0, W, H, C_.edge); box(1, 1, W - 2, H - 2, C_.base);
  const smd = (q) => q[1] === 'roundrect' && Math.min(q[4], q[5]) < 1, pads = data.parts.flatMap((p) => p.pads);
  const pour = () => { box(2, 2, W - 4, H - 4, net === 'GND' ? C_.pourOn : C_.pour); const cut = net === 'GND' ? C_.edge : C_.gap; for (const t of data.tracks) if (t[5] && GROUP[t[6]] !== 'GND') trace(t, [t[2], t[3]], t[4], cut, 2); for (const q of pads) if (!smd(q) && GROUP[q[7]] !== 'GND') dot(q[2], q[3], Math.max(q[4], q[5]) + 1, cut); };
  const side = (back) => { for (const on of [false, true]) for (const t of data.tracks) if (!!t[5] === back && (GROUP[t[6]] === net) === on) trace(t, [t[2], t[3]], t[4], tone(GROUP[t[6]], back ? 'back' : 'front')); };
  const chips = () => { for (const q of pads) if (smd(q)) { const r = q[6] % 180 ? [q[5], q[4]] : [q[4], q[5]]; box(X(q[2] - r[0] / 2), Y(q[3] - r[1] / 2), r[0] * k, r[1] * k, tone(GROUP[q[7]], 'front')); } };
  if (flipped) { side(false); pour(); side(true); } else { pour(); side(true); side(false); chips(); }
  for (const q of pads) if (!smd(q)) { const d = Math.max(q[4], q[5]); if (q[1] === 'circle' || q[4] === q[5]) dot(q[2], q[3], d, tone(GROUP[q[7]], 'pad')); else { const r = q[6] % 180 ? [q[5], q[4]] : [q[4], q[5]]; box(X(q[2] - r[0] / 2), Y(q[3] - r[1] / 2), r[0] * k, r[1] * k, tone(GROUP[q[7]], 'pad')); } dot(q[2], q[3], Math.min(q[4], q[5]) * 0.42, C_.hole); }
  for (const v of data.vias) { if (v[3]) dot(v[0], v[1], v[2] + 0.3, tone(GROUP[v[3]], 'pad')); else { dot(v[0], v[1], v[2] + 1.4, C_.pad); dot(v[0], v[1], v[2], C_.hole); } }
  if (flipped) return;
  const frame = (x, y, a, b) => { const l = Math.round(X(x)), t = Math.round(Y(y)), n = Math.round(a * k), m = Math.round(b * k); box(l, t, n, 1, C_.silk); box(l, t + m - 1, n, 1, C_.silk); box(l, t, 1, m, C_.silk); box(l + n - 1, t, 1, m, C_.silk); };
  frame(112.9, 121, 13.4, 12); frame(112.9, 136.5, 13.4, 12); frame(112.9, 82.6, 13.4, 12); frame(112.9, 98.6, 15, 15);
  g.fillStyle = C_.silk; for (let a = 0; a < 720; a++) g.fillRect(Math.round(X(157.5) + Math.cos(a / 114.6) * 6 * k), Math.round(Y(139.5) + Math.sin(a / 114.6) * 6 * k), 1, 1);
}

export function mount(el, { assets = 'assets/' } = {}) {
  const c = scope();
  let net = 'Vin+', flipped = false, dead = false;

  const card = h('div', { class: 'kit-board-card' }), stage = h('div', { class: 'kit-board-stage' }, card);
  const flip = h('button', { type: 'button', class: 'kit-board-flip', 'aria-pressed': 'false' }, 'Flip to the back');
  const legend = h('p', { class: 'kit-board-legend' }, h('span', { class: 'is-f' }, h('i'), 'Front copper'), h('span', { class: 'is-b' }, h('i'), 'Back copper'));
  const chips = NETS.map(([id, name]) => h('button', { type: 'button', role: 'radio', 'data-net': id, onclick: () => choose(id) }, name));
  const list = h('div', { class: 'kit-board-nets', role: 'radiogroup', 'aria-label': 'Nets on the board' }, chips.slice(0, FIRST.length)), rest = h('div', { class: 'kit-board-nets kit-board-rest', role: 'radiogroup', 'aria-label': 'More nets on the board', hidden: true }, chips.slice(FIRST.length));
  const more = h('button', { type: 'button', class: 'kit-board-more', 'aria-expanded': 'false', onclick: () => open(rest.hidden) }, 'More connections');
  const open = (on) => { rest.hidden = !on; more.setAttribute('aria-expanded', on); more.textContent = on ? 'Fewer connections' : 'More connections'; };
  const say = h('p', { class: 'kit-board-say', 'aria-live': 'polite' });

  const plotA = h('canvas', { class: 'kit-board-plot', role: 'img', 'aria-label': 'Ideal switch-node voltage and average output voltage over 40 microseconds' }), plotB = h('canvas', { class: 'kit-board-plot', role: 'img', 'aria-label': 'Ideal inductor current ripple over the same 40 microseconds' }), avg = h('b', {});
  const duty = h('input', { type: 'range', min: 10, max: 90, step: 1, value: 40, 'aria-label': 'Q1 on time, percent' }), dutyOut = h('output', {}, '40%');
  const f50 = h('button', { type: 'button', 'aria-pressed': 'true' }, '50 kHz'), f100 = h('button', { type: 'button', 'aria-pressed': 'false' }, '100 kHz');
  const read = h('p', { class: 'kit-board-read', 'aria-live': 'polite' });
  let freq = 50e3;

  const root = h('div', { class: 'kit-board' },
    h('figure', { class: 'kit-board-fig' }, stage, h('div', { class: 'kit-board-under' }, legend, flip), h('figcaption', {}, 'A saved version of my design file. The connectors moved on the board I soldered.')),
    h('div', { class: 'kit-board-col' },
      h('div', { class: 'kit-board-probe' }, h('h3', {}, 'Follow a connection'), list, more, rest, say),
      h('div', { class: 'kit-board-scope' }, h('h3', {}, 'What the switching does'),
        h('p', { class: 'kit-board-cap' }, h('span', { class: 'is-sq' }, h('i'), 'Switch node'), h('span', { class: 'is-out' }, h('i'), avg)), plotA,
        h('p', { class: 'kit-board-cap' }, h('span', { class: 'is-tri' }, h('i'), 'Inductor current ripple'), h('span', {}, '40 µs across')), plotB,
        h('div', { class: 'kit-board-ctl' }, h('label', {}, h('span', {}, 'Q1 is on ', dutyOut, ' of the time'), duty), h('div', { class: 'kit-board-freq', role: 'group', 'aria-label': 'Switching frequency' }, f50, f100)),
        read, h('p', { class: 'kit-board-fine' }, 'Ideal math for 10 V in, 100 µH and 10 µF, not my measurements.'))));
  el.append(root);

  let data, box, svg, cv, tags, peek = '';
  const cell = (w) => (w < 420 ? 2 : 3); // screen pixels per art pixel
  function redraw() {
    if (!cv) return; const w = stage.clientWidth, p = cell(w), n = Math.floor(w / p); card.style.width = n * p + 'px';
    paint(cv, data, box, n, { net, peek, flipped }); cv.style.width = n * p + 'px'; cv.style.height = cv.height * p + 'px'; card.style.height = cv.height * p + 'px';
    svg.classList.toggle('is-back', flipped); cv.classList.toggle('is-back', flipped); tags.hidden = flipped;
  }
  function choose(id) {
    net = id; peek = ''; if (!FIRST.includes(id)) open(true);
    chips.forEach((b) => { const on = b.dataset.net === id; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); for (const box of [list, rest]) if (!box.querySelector('[tabindex="0"]')) box.firstElementChild.tabIndex = 0;
    say.textContent = NETS.find((n) => n[0] === id)[3]; redraw();
  }
  for (const [box, group] of [[list, chips.slice(0, FIRST.length)], [rest, chips.slice(FIRST.length)]]) c.on(box, 'keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const to = group[(group.indexOf(e.target) + d + group.length) % group.length]; choose(to.dataset.net); to.focus();
  });
  c.on(flip, 'click', () => {
    flipped = !flipped; flip.textContent = flipped ? 'Flip to the front' : 'Flip to the back'; flip.setAttribute('aria-pressed', flipped);
    if (reduced.matches || !card.animate) { redraw(); return; }
    card.getAnimations().forEach((a) => a.cancel());
    card.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.04)' }], { duration: 200, easing: 'steps(5)' }).onfinish = () => { redraw(); card.animate([{ transform: 'scaleX(.04)' }, { transform: 'scaleX(1)' }], { duration: 240, easing: 'steps(6)' }); };
  });

  fetch(`${assets}board.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    if (dead) return;
    const [a, b] = d.edge[0][1].length === 2 ? d.edge[0].slice(1) : [[112.5, 65.5], [200, 164.5]];
    data = d; box = [a[0], a[1], b[0] - a[0], b[1] - a[1]]; svg = targets(d, box); cv = h('canvas', { class: 'kit-board-cv', 'aria-hidden': 'true' });
    tags = h('div', { class: 'kit-board-tags', 'aria-hidden': 'true' }, Object.entries(LABELS).map(([id, [x, y]]) => h('span', { style: `left:${((x - box[0]) / box[2]) * 100}%;top:${((y - box[1]) / box[3]) * 100}%` }, TEXT[id])));
    card.replaceChildren(cv, tags, svg); choose(net);
    c.on(svg, 'click', (e) => { const n = e.target.dataset?.net; if (n) choose(n); });
    c.on(svg, 'pointerover', (e) => { if (e.pointerType !== 'mouse') return; const n = e.target.dataset?.net, to = n && n !== net && n !== 'GND' ? n : ''; if (to !== peek) { peek = to; redraw(); } });
  }).catch(() => { if (!dead) card.replaceChildren(h('img', { src: `${assets}board-render.webp`, alt: 'Render of the two-layer buck converter board', style: 'display:block;width:100%;height:auto' })); });
  function math() {
    const D = duty.value / 100, vout = D * VIN, di = ((VIN - vout) * D) / (L * freq), dv = di / (8 * freq * C), n = 40e-6 * freq;
    dutyOut.textContent = `${duty.value}%`; duty.setAttribute('aria-valuetext', `${duty.value}%, ideal output ${vout.toFixed(1)} volts from 10 volts`); f50.setAttribute('aria-pressed', freq === 50e3); f100.setAttribute('aria-pressed', freq === 100e3);
    duty.style.setProperty('--p', `${((duty.value - 10) / 80) * 100}%`);
    avg.textContent = `Average, ${vout.toFixed(1)} V`;
    const p = 3, W = Math.max(40, Math.floor((plotA.parentElement?.clientWidth || 300) / p)), set = (cv, H) => { cv.width = W; cv.height = H; cv.style.width = W * p + 'px'; cv.style.height = H * p + 'px'; const g = cv.getContext('2d'); g.fillStyle = '#0f3532'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f5751'; for (let i = 1; i < 8; i++) g.fillRect(Math.round((i * W) / 8), 0, 1, H); g.fillRect(0, H >> 1, W, 1); return g; };
    const line = (g, f, color, t) => { let py; g.fillStyle = color; for (let x = 0; x < W; x++) { const y = Math.round(f((x / W) * n)), a = py == null ? y : Math.min(y, py), b = py == null ? y : Math.max(y, py); g.fillRect(x, a, 1, b - a + t); py = y; } };
    const A = set(plotA, 34), B = set(plotB, 26); line(A, (q) => (q % 1 < D ? 4 : 28), '#ffd23a', 2); line(A, () => 28 - (vout / VIN) * 24, '#ff8a4c', 3);
    line(B, (q) => { const u = q % 1, z = u < D ? u / D - 0.5 : 0.5 - (u - D) / (1 - D); return 12 - z * (di / 0.55) * 17; }, '#7fe3ff', 2);
    read.textContent = `Output ${vout.toFixed(1)} V. Current ripple ${(di * 1000).toFixed(0)} mA, output ripple ${(dv * 1000).toFixed(0)} mV.`;
  }
  c.on(duty, 'input', math); c.on(f50, 'click', () => { freq = 50e3; math(); }); c.on(f100, 'click', () => { freq = 100e3; math(); });
  math(); choose(net);
  const ro = new ResizeObserver(() => { redraw(); math(); }); ro.observe(root); c.add(() => ro.disconnect());
  c.add(() => { dead = true; root.remove(); });
  return { destroy: c.destroy };
}
