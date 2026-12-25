import { h, s, scope, reduced, clamp } from './util.js';
const BOXES = {
  eeg: [225, 434, 325, 485, ['EEG Data'], { kind: 'in' }],
  eye: [240, 525, 337, 560, ['Eye-Tracking', 'data'], { kind: 'in', sys: 'LLM, EEG, & Eye-Tracking' }],
  pre: [352, 444, 439, 474, ['EEG', 'Preprocessing'], { note: [['Filtering, Artifact Removal,', 'Normalization, etc.'], 403, 486] }],
  chunk: [449, 444, 513, 474, ['EEG', 'Chunking'], {}],
  enc: [533, 444, 603, 474, ['EEG', 'Encoder'], {}],
  ssvep: [340, 223, 451, 255, ['SSVEP decoding &', 'symbol selection'], { sys: 'SSVEP + LLM', note: [['Reference signals generated'], 402, 266] }],
  tdca: [621, 223, 779, 255, ['Task-discriminative feature', 'projection (TDCA)'], { sys: 'SSVEP + LLM', note: [['EEG features projected into a task-specific space'], 700, 266, 'middle'] }],
  cca: [885, 220, 1000, 258, ['Cross-Modal', 'Alignment (CCA)'], { sys: 'SSVEP + LLM', note: [['EEG data compared', 'w/ reference signals'], 943, 267] }],
  emo: [518, 275, 588, 307, ['Emotion', 'Recognition'], { sys: 'Emotion Copilot' }],
  prompt: [789, 275, 868, 307, ['Prompt', 'Construction'], { sys: 'Emotion Copilot' }],
  subj: [325, 309, 420, 360, ['Subject-Specific', 'Adaptation', '(Subject Layer)'], { sys: 'Deep-Representation Learning' }],
  tdec: [438, 319, 518, 350, ['Transformer', 'Decoder'], { sys: 'NeuroGPT' }],
  thead: [593, 302, 723, 333, ['Task-Specific Output', '(Task Head)'], { sys: 'NeuroGPT' }],
  spec: [778, 334, 876, 365, ['Spectrogram', 'Reconstruction'], { sys: 'BrainECHO' }],
  lstm: [510, 381, 626, 418, ['Temporal Context', 'Integrator (LSTM)'], { sys: 'R1' }],
  proj: [650, 385, 731, 416, ['Embedding', 'Projector'], { sys: 'Thought2Text', sx: 644 }],
  olc: [750, 385, 831, 418, ['Object Label', 'Classifier'], { sys: 'Thought2Text' }],
  nlc: [685, 439, 786, 479, ['Neuro-Language', 'Connector'], { sys: 'UniMind', sx: 766 }],
  task: [650, 502, 770, 532, ['Task-aware Module'], { sys: 'UniMind' }],
  vq: [503, 506, 585, 536, ['Vector', 'Quantization'], { sys: 'BELT' }],
  pfx: [665, 545, 746, 576, ['Prefix-Tuning', 'Bridge'], { sys: 'BELT-2', note: [['Prefix Vector'], 704, 586, 'middle'] }],
  vis1: [445, 551, 506, 585, ['Visual', 'Stimulus'], { kind: 'in', sys: 'Mind2Matter' }],
  ienc: [540, 555, 610, 585, ['Image', 'Encoder'], { sys: 'Mind2Matter' }],
  stext: [445, 613, 506, 648, ['Stimulus', 'Text'], { kind: 'in', sys: 'SEE' }],
  tenc: [547, 615, 617, 646, ['Text', 'Encoder'], { sys: 'SEE' }],
  align: [643, 606, 761, 656, ['EEG-to-text', 'Alignment'], { sys: 'SEE', note: [['EEG & Text Projection Layer, Quantization'], 690, 668, 'middle'] }],
  self: [821, 530, 915, 577, ['Self-', 'Reconstruction', 'Loss'], { sys: 'DeWave', note: [['Encoder + Decoder', 'self-supervision'], 866, 587, 'middle'] }],
  sem: [780, 617, 890, 667, ['Semantic', 'Matching Module', '(Contrastive loss)'], { sys: 'SEE' }],
  letter: [445, 688, 571, 728, ['Letter Classification &', 'Sequence Refinement'], { sys: 'Neural Spelling + Gen AI' }],
  xmd: [644, 726, 815, 776, ['Cross-Modal Discretization', '(VQ encoder + Codebook Quantizer)'], { sys: 'NeuroLM', small: 1 }],
  feat: [293, 814, 404, 861, ['Feature Reduction', 'to Vector'], { sys: 'LLM, EEG, & Eye-Tracking' }],
  cinf: [667, 814, 778, 861, ['Classifier Inference'], { sys: 'LLM, EEG, & Eye-Tracking' }],
  ctx: [490, 864, 601, 911, ['Context', 'Retrieval'], { sys: 'Human Intention Inference', note: [['Prompt LLM w/ description of environment'], 545, 924, 'middle'] }],
  llm: [870, 436, 1000, 483, ['Language Generation', '(LLM)'], { kind: 'llm' }],
  vism: [985, 321, 1073, 367, ['Visualization', 'Module'], { sys: 'Emotion Copilot' }],
  cls: [974, 570, 1137, 616, ['Classifier Module', '(Sentiment, Diagnosis, etc.)'], { sys: 'ETS', note: [['Positive, negative, etc. output'], 1054, 629, 'middle'] }],
  down: [1035, 402, 1171, 516, ['Downstream Tasks'], { kind: 'group' }],
};
const EDGES = [
  ['eeg', 'pre', 'M325 459 L352 459'],
  ['pre', 'chunk', 'M439 459 L449 459'],
  ['chunk', 'enc', 'M513 459 L533 459'],
  ['pre', 'ssvep', 'P 395 444 395 424 310 424 310 277 395 277 395 255'],
  ['pre', 'emo', 'P 413 444 413 414 320 414 320 289 518 289'],
  ['pre', 'subj', 'P 428 444 428 404 340 404 340 360', { plain: 1 }],
  ['ssvep', 'llm', 'P 395 223 395 205 1020 205 1020 312 962 312 962 436', { label: ['Prompt Engineering - MindChat', 642, 200] }],
  ['ssvep', 'tdca', 'M451 239 L621 239'],
  ['tdca', 'cca', 'M779 239 L885 239'],
  ['cca', 'llm', 'M935 258 L935 436'],
  ['emo', 'prompt', 'M588 289 L789 289'],
  ['prompt', 'llm', 'M868 289 C905 289 929 335 929 436'],
  ['subj', 'tdec', 'M420 334 L438 334'],
  ['tdec', 'thead', 'M518 334 L593 317'],
  ['thead', 'llm', 'M723 317 C860 308 923 330 923 436'],
  ['spec', 'llm', 'M876 350 C900 350 917 375 917 436'],
  ['proj', 'spec', 'M709 385 C693 363 696 343 778 344', { label: ['EEG-to-Audio', 709, 340] }],
  ['proj', 'llm', 'M711 385 C724 368 905 356 911 436', { label: ['Fine-tuning - R1', 703, 368] }],
  ['proj', 'olc', 'M731 401 L750 401'],
  ['olc', 'llm', 'M831 393 C880 391 903 404 905 436'],
  ['enc', 'tdec', 'M550 444 C545 432 523 436 505 434 C482 431 474 392 474 350'],
  ['enc', 'lstm', 'M568 444 L568 418'],
  ['lstm', 'proj', 'M626 401 L650 401'],
  ['enc', 'proj', 'M586 444 C588 422 620 427 676 425 C689 425 690 424 690 416', { label: ['Masking + Decoder|CET-MAE', 645, 439, 'middle'] }],
  ['enc', 'nlc', 'M603 461 L685 461'],
  ['nlc', 'llm', 'M786 461 L870 461'],
  ['nlc', 'proj', 'M735 439 L698 416'],
  ['nlc', 'olc', 'M738 439 L790 418'],
  ['task', 'nlc', 'M711 502 L711 479'],
  ['enc', 'vq', 'M566 474 L546 506'],
  ['enc', 'task', 'M568 474 C600 505 625 520 650 517'],
  ['enc', 'pfx', 'M568 474 L665 559'],
  ['enc', 'align', 'M568 474 L698 606'],
  ['vq', 'align', 'M585 528 L696 606'],
  ['enc', 'letter', 'M552 474 C545 520 440 490 420 540 C395 600 408 708 445 708'],
  ['vis1', 'ienc', 'M506 568 L540 568', { dash: 1 }],
  ['ienc', 'align', 'M610 563 C662 563 618 603 690 606', { dash: 1 }],
  ['stext', 'tenc', 'M506 631 L547 631', { dash: 1 }],
  ['tenc', 'align', 'M617 631 L643 631', { dash: 1 }],
  ['tenc', 'xmd', 'M583 646 L693 726', { dash: 1 }],
  ['align', 'sem', 'M761 634 L780 634', { dash: 1 }],
  ['sem', 'llm', 'M890 634 C905 615 915 545 915 483', { dash: 1 }],
  ['align', 'llm', 'M704 606 L894 483'],
  ['align', 'self', 'M733 606 L821 555'],
  ['self', 'llm', 'M860 530 L902 483'],
  ['pfx', 'llm', 'M746 558 L878 483'],
  ['letter', 'llm', 'M571 711 C730 716 800 716 846 688 C905 645 922 570 922 483'],
  ['pre', 'xmd', 'M396 474 L394 690 C394 750 440 752 500 752 L644 752'],
  ['xmd', 'llm', 'M815 751 C925 751 929 680 929 483', { label: ['Instruction-tuning', 851, 773] }],
  ['pre', 'llm', 'P 376 474 376 794 937 794 937 483', { label: ['Fine-tuning - EEG GPT', 475, 788] }],
  ['eeg', 'ctx', 'P 249 485 249 505 230 505 230 899 490 899'],
  ['eeg', 'feat', 'P 274 485 274 505 348 505 348 814'],
  ['eye', 'feat', 'M289 560 L346 814'],
  ['eye', 'ctx', 'P 264 560 264 899 490 899'],
  ['feat', 'cinf', 'M404 837 L667 837'],
  ['cinf', 'llm', 'P 778 837 962 837 962 483'],
  ['ctx', 'llm', 'P 601 899 969 899 969 483'],
  ['llm', 'down', 'M1000 461 L1035 461'],
  ['llm', 'vism', 'M972 436 L1027 367'],
  ['vism', 'down', 'M1030 367 L1102 402', { label: ['Present text to|user interface', 1103, 375, 'middle'] }],
  ['llm', 'cls', 'M980 483 L1054 570'],
  ['cls', 'down', 'M1057 570 L1102 516'],
  ['down', 'pre', 'M1148 402 C1155 240 1150 154 1060 154 L345 154 C302 154 301 190 301 220 L301 405 C301 442 330 429 345 429 C362 429 372 434 375 444', { loop: 1, label: ['Repeating cycle to continuallly check for emotionnal response - AREL', 1089, 149, 'end'] }],
  ['down', 'ssvep', 'M1137 402 L1137 255 C1137 198 1095 184 1030 184 L345 184 C322 184 320 195 320 210 L320 225 C320 240 325 240 340 240', { loop: 1, label: ['Repeating cycle to improve generated text', 1000, 179, 'end'] }],
];
const STAGES = [
  ['EEG preprocessing', ['pre'], 'Raw EEG is filtered and cleaned first.'],
  ['Vector-quantized encoding', ['chunk', 'enc', 'vq'], 'The signal is cut into chunks, encoded, and turned into a fixed set of codes.'],
  ['EEG-to-text alignment', ['align'], 'Those codes are lined up with text, so the two can be compared.'],
  ['Language model', ['llm'], 'A language model writes the sentence.'],
];
const TRACE = ['pre', 'chunk', 'enc', 'vq', 'align', 'llm'];
const isTrace = (e) => TRACE.includes(e.from) && TRACE.indexOf(e.to) === TRACE.indexOf(e.from) + 1;
const nameOf = (id) => BOXES[id][4].join(' ').replace('- ', '-');
const INK = '#1f130c', KIND = { in: ['#8cc7e8', '#cdeafa', '#4f8fb8'], llm: ['#f2a71b', '#ffd069', '#b56e10'], group: ['#f4a9b8', '#ffd3dc', '#c26a80'], mid: ['#fff3dc', '#ffffff', '#cdbb95'] };
const FACE = ['....hhhhhhh....', '..hhhhhhhhhhh..', '..hhhhsshhhhh..', '..hhssssshhsh..', '..hsgggsgggsh..', '..ssgkgsgkgss..', '...sgggsgggs...', '...sssssssss...', '...sskwwwkss...', '....sssssss....'];
const TONE = { h: '#2e2937', s: '#cd8d5f', g: '#fbf6ee', k: INK, w: '#fffaf0' };

export function mount(el) {
  const c = scope(), wrap = h('div', { class: 'kit-research-map' }), cv = h('canvas', { 'aria-hidden': 'true' }), tag = h('div', { class: 'kit-research-tag', 'aria-hidden': 'true' }), g = cv.getContext('2d');
  const base = document.createElement('canvas'), bg = base.getContext('2d'); wrap.append(cv, tag);
  const names = Object.fromEntries(Object.keys(BOXES).map((id) => [id, wrap.appendChild(h('span', { class: 'kit-research-name', 'aria-hidden': 'true' }, BOXES[id][4].flatMap((t, i) => i ? [h('br'), t] : [t])))]));
  const play = h('button', { type: 'button', class: 'kit-research-play' }, 'Follow the four stages');
  const steps = STAGES.map(([t], i) => h('button', { type: 'button', class: 'kit-research-step', 'aria-pressed': 'false', onclick: () => { stop(); showStage(i); } }, t));
  const jump = h('select', { 'aria-label': 'Go to a block' }, h('option', { value: '' }, 'Go to a block'), Object.keys(BOXES).map((id) => [nameOf(id), id]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, id]) => h('option', { value: id }, n)));
  const panel = h('div', { class: 'kit-research-panel', 'aria-live': 'polite' });
  const all = h('button', { type: 'button', class: 'kit-research-all', 'aria-pressed': 'false' }, 'Show every block');
  const tools = h('div', { class: 'kit-research-tools', role: 'group', 'aria-label': 'Find a block on the map' }, h('div', { class: 'kit-research-jump' }, jump), all);
  const root = h('div', { class: 'kit-research' }, h('div', { class: 'kit-research-bar' }, play), wrap, panel, h('details', { class: 'kit-research-more' }, h('summary', {}, 'More ways to explore the map'), h('div', { class: 'kit-research-steps', role: 'group', 'aria-label': 'The four stages' }, steps), tools));
  el.append(root);

  const edges = EDGES.map(([from, to, route, o = {}]) => ({ from, to, route, dash: o.dash, loop: o.loop, pts: [] })), nodes = {};
  let px = 4, W = 0, H = 0, big = false, at = 'eeg', pos = null, walk = null, lit = null, on = new Set(), self = new Set(), hover = null, full = false, timers = [], q = 0, stage = null;
  const X = (x) => Math.round(((x - 216) / 964) * (W - 8)) + 4, Y = (y) => Math.round((((y < 223 ? 223 - (223 - y) * 0.55 : y) - 178) / 740) * (H - 6)) + 3;
  function trace(route) {
    const n = route.match(/-?\d+(\.\d+)?/g).map(Number), xy = []; for (let i = 0; i < n.length; i += 2) xy.push([X(n[i]), Y(n[i + 1])]);
    let i = 0; const d = route[0] === 'P' ? 'M' + xy.map((p) => p.join(' ')).join(' L') : route.replace(/-?\d+(\.\d+)? -?\d+(\.\d+)?/g, () => xy[i++].join(' '));
    const p = s('path', { d }), len = p.getTotalLength(), out = []; let a, b;
    for (let k = 0; k <= len; k += 0.5) { const t = p.getPointAtLength(k), x = Math.round(t.x), y = Math.round(t.y); if (x !== a || y !== b) out.push([a = x, b = y]); } return out;
  }
  const reach = (n, [x, y]) => { const tx = clamp(x, n.x, n.x + n.w - 1), ty = clamp(y, n.y, n.y + n.h - 1), k = Math.max(Math.abs(tx - x), Math.abs(ty - y)); return Array.from({ length: k }, (_, i) => [Math.round(x + ((tx - x) * (i + 1)) / k), Math.round(y + ((ty - y) * (i + 1)) / k)]); };
  const road = (ctx, pts, col, dash) => { ctx.fillStyle = col; pts.forEach(([x, y], i) => { if (!dash || i % 5 < 3) ctx.fillRect(x, y, 1, 1); }); };
  const wide = (t) => { g.font = `500 15px ${getComputedStyle(root).fontFamily}`; return Math.max(...t.map((x) => g.measureText(x).width)); };
  function layout() {
    const room = wrap.clientWidth; if (!room) return; const d = devicePixelRatio || 1, want = room > 900 ? 4 : room > 560 ? 3 : 2; px = Math.max(1, Math.round(want * d)) / d; W = Math.floor(room / px); big = W * px > 1080; H = big ? Math.round(784 / px) : want === 4 ? 140 : want === 3 ? 132 : 150; root.classList.toggle('is-big', big);
    for (const a of [cv, base]) { a.width = W; a.height = H; } cv.style.width = W * px + 'px'; cv.style.height = H * px + 'px';
    for (const id in BOXES) {
      const [x0, y0, x1, y1, text] = BOXES[id], u = (W - 8) / 964, w = Math.max(big ? Math.ceil((wide(text) + 10) / px) + 2 : 13, Math.round((x1 - x0) * u)), hh = big ? Math.round((Math.max(text.length, id === 'llm' || id === 'eeg' ? 2 : 1) * 17 + 12) / px) + (id === 'down' ? 10 : 0) : id === 'down' ? 19 : id === 'llm' ? 13 : 9, cx = X((x0 + x1) / 2), cy = Y((y0 + y1) / 2), x = clamp(Math.round(cx - w / 2), 1, W - w - 1);
      const n = nodes[id] = { x, y: Math.round(cy - hh / 2), w, h: hh, cx: x + (w >> 1), cy }; names[id].style.cssText = `left:${n.x * px}px;top:${n.y * px}px;width:${n.w * px}px;height:${n.h * px}px`;
    }
    for (const e of edges) { e.pts = trace(e.route); const A = nodes[e.from], B = nodes[e.to]; e.pts.unshift(...reach(A, e.pts[0]).reverse()); e.pts.push(...reach(B, e.pts.at(-1))); e.walk = [[A.cx, A.cy], ...e.pts, [B.cx, B.cy]]; }
    bg.fillStyle = '#171a45'; bg.fillRect(0, 0, W, H); bg.fillStyle = '#23275f'; for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) bg.fillRect(x, y, 1, 1);
    for (const e of edges) road(bg, e.pts, e.loop ? '#363c84' : '#4a51ab', e.dash); if (!walk) pos = seat(at); draw(); label();
  }
  function block(n, k, off, ring) {
    const { x, y, w, h: hh } = n, [a, b, d] = off ? ['#30367c', '#434a9a', '#262b68'] : KIND[k] || KIND.mid, r = ring ? 1 : 0;
    if (ring) { g.fillStyle = '#fffaf0'; g.fillRect(x - 2, y - 2, w + 4, hh + 4); } g.fillStyle = INK; g.fillRect(x - r, y - r, w + 2 * r, hh + 2 * r); g.fillStyle = a; g.fillRect(x + 1, y + 1, w - 2, hh - 2); g.fillStyle = b; g.fillRect(x + 1, y + 1, w - 2, 1); g.fillStyle = d; g.fillRect(x + 1, y + hh - 2, w - 2, 1);
    if (n.icon && !big) { g.fillStyle = off ? '#7c83d6' : '#23265f'; n.icon.forEach((row, j) => [...row].forEach((ch, i) => ch === 'x' && g.fillRect(n.cx - (row.length >> 1) + i, y + ((hh - n.icon.length) >> 1) + j, 1, 1))); }
  }
  const ICON = { eeg: ['..x......', '.x.x..x..', 'x...xx.xx'], pre: ['.xx....', 'x..x..x', '....xx.'], chunk: ['xx.xx.xx', 'xx.xx.xx', 'xx.xx.xx'], enc: ['x.x.x', '.x.x.', 'x.x.x'], vq: ['xxx.xxx', 'x.x.x.x', 'xxx.xxx'], align: ['xxx.xxx.xxx', '...........', 'xxx.xxx.xxx'], llm: ['..xx...xxx.', '.x..x..x..x', '.xxxx..xxx.', '.x..x..x..x', '.x..x..xxx.'], down: ['xxxxxxxxx', '.........', 'xxxxxx...', '.........', 'xxxxxxxx.'] };
  function draw() {
    g.drawImage(base, 0, 0); if (lit) { g.fillStyle = 'rgba(23,26,69,.45)'; g.fillRect(0, 0, W, H); }
    for (const e of edges) if (on.has(e)) { g.fillStyle = INK; for (const [x, y] of e.pts) g.fillRect(x - 1, y - 1, 3, 3); }
    for (const e of edges) if (on.has(e)) { road(g, e.pts, '#ef8a3c'); g.fillStyle = '#fff3dc'; if (!reduced.matches) e.pts.forEach(([x, y], i) => { if ((((i - q) % 12) + 12) % 12 < 3) g.fillRect(x, y, 1, 1); }); }
    for (const id in nodes) { nodes[id].icon = ICON[id]; const off = lit && !lit.has(id); block(nodes[id], BOXES[id][5].kind, off, self.has(id) || id === hover); if (names[id].off !== off) { names[id].off = off; names[id].classList.toggle('off', !!off); } }
    if (pos) { const x = Math.round(pos[0]) - 7, y = Math.round(pos[1]) - 10 - (walk && q % 4 < 2 ? 2 : 0), dots = FACE.flatMap((r, j) => [...r].map((ch, i) => [ch, x + i, y + j])).filter((d) => TONE[d[0]]); g.fillStyle = INK; for (const [, a, b] of dots) g.fillRect(a - 1, b - 1, 3, 3); for (const [ch, a, b] of dots) { g.fillStyle = TONE[ch]; g.fillRect(a, b, 1, 1); } }
  }
  function label() {
    const id = hover || at, n = nodes[id]; if (!n || big || walk && !hover) { tag.hidden = true; return; } tag.hidden = false; tag.textContent = nameOf(id); const w = tag.offsetWidth, th = tag.offsetHeight, face = id === at ? 12 : 0, top = (n.y - face) * px - th - 12;
    tag.style.transform = `translate(${Math.round(clamp(n.cx * px - w / 2, 6, W * px - w - 6))}px,${Math.round(top > 4 ? top : (n.y + n.h) * px + 14)}px)`;
  }
  function way(a, b) {
    const prev = { [a]: null }, line = [a]; while (line.length && !(b in prev)) { const id = line.shift(); for (const e of edges) { if (e.loop) continue; const to = e.from === id ? e.to : e.to === id ? e.from : null; if (to && !(to in prev)) { prev[to] = [id, e]; line.push(to); } } }
    const out = []; let k = b; while (prev[k]) { const [p, e] = prev[k]; out.unshift(...(e.from === p ? e.walk : [...e.walk].reverse())); k = p; } return out;
  }
  function seat(id) { const n = nodes[id], y = n.y; const free = (cx) => !Object.keys(nodes).some((k) => k !== id && cx + 8 > nodes[k].x && cx - 8 < nodes[k].x + nodes[k].w && y > nodes[k].y && y - 11 < nodes[k].y + nodes[k].h); return [big && ![n.cx].some(free) ? [n.x + 7, n.x + n.w - 8, n.x - 4, n.x + n.w + 4].find(free) ?? n.cx : n.cx, y]; }
  function go(id) {
    if (id === at && !walk) { label(); return; } const pts = way(at, id), end = seat(id); at = id; if (reduced.matches || !pts.length) { pos = end; walk = null; label(); draw(); return; }
    if (walk) pts.unshift(pos); walk = { pts: [...pts, end], i: 0, step: Math.max(2, pts.length / 20) }; label();
  }
  const near = (id) => edges.filter((e) => e.from === id || e.to === id);
  const pick = (id) => h('button', { type: 'button', onclick: () => { stop(); show(id); panel.querySelector('h3').focus({ preventScroll: true }); } }, nameOf(id));
  const list = (title, ids) => h('div', { class: 'kit-research-links' }, h('h4', {}, title), ids.length ? h('div', {}, [...new Set(ids)].map(pick)) : h('p', {}, 'Nothing. The map starts here.'));
  function clear() { stage = null; steps.forEach((b) => b.setAttribute('aria-pressed', 'false')); }
  function show(id) {
    clear(); jump.value = id; const ns = near(id), o = BOXES[id][5]; on = new Set(ns); lit = new Set([id, ...ns.flatMap((e) => [e.from, e.to])]); self = new Set([id]); go(id); draw();
    panel.className = 'kit-research-panel is-block'; panel.replaceChildren(list('Receives from', ns.filter((e) => e.to === id).map((e) => e.from)), h('div', { class: 'kit-research-about' }, h('h3', { tabindex: -1 }, nameOf(id)), o.sys ? h('p', {}, `As used in ${o.sys}.`) : null, o.note ? h('p', {}, o.note[0].join(' ')) : null), list('Sends to', ns.filter((e) => e.from === id).map((e) => e.to)));
  }
  function rest() {
    clear(); jump.value = ''; lit = full ? null : new Set(['eeg', ...TRACE]); self = new Set(); on = new Set(edges.filter((e) => isTrace(e) || (e.from === 'eeg' && e.to === 'pre'))); all.setAttribute('aria-pressed', full); all.textContent = full ? 'Show only the path' : 'Show every block'; draw();
    panel.className = 'kit-research-panel'; panel.replaceChildren(h('div', { class: 'kit-research-about' }, h('h3', {}, full ? 'Every block, with the orange path through it.' : 'The orange path is the four stages, from EEG data to a language model.'), h('p', {}, full ? 'Blue blocks are what goes in, the yellow block is the language model, and the pink one is what people use it for. Pick any block to see what feeds it and what it feeds.' : 'Pick any block, faded ones too, to see what feeds it and what it feeds.')));
  }
  function showStage(i) {
    clear(); stage = i; const upto = STAGES.slice(0, i + 1).flatMap((t) => t[1]); lit = new Set(upto); self = new Set(STAGES[i][1]); on = new Set(edges.filter((e) => isTrace(e) && lit.has(e.to))); steps[i].setAttribute('aria-pressed', 'true'); go(STAGES[i][1].at(-1)); draw();
    panel.className = 'kit-research-panel'; panel.replaceChildren(h('div', { class: 'kit-research-about' }, h('h3', {}, STAGES[i][0]), h('p', {}, STAGES[i][2])));
  }
  function stop() { timers.forEach(clearTimeout); timers = []; play.textContent = 'Follow the four stages'; }
  c.on(play, 'click', () => { if (timers.length) { stop(); rest(); return; } const step = (i) => { showStage(i); timers.push(setTimeout(() => { if (i < 3) step(i + 1); else { stop(); play.textContent = 'Follow them again'; } }, 2600)); }; step(0); play.textContent = 'Stop'; });
  c.on(all, 'click', () => { stop(); full = !full; rest(); });
  c.on(jump, 'change', () => { stop(); if (jump.value) show(jump.value); else rest(); });
  const hit = (ev, reach) => { const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / px, y = (ev.clientY - r.top) / px; let best = null, bd = reach / px; for (const id in nodes) { const n = nodes[id], d = Math.hypot(Math.max(n.x - x, 0, x - n.x - n.w), Math.max(n.y - y, 0, y - n.y - n.h)); if (d < bd) { bd = d; best = id; } } return best; };
  c.on(cv, 'pointermove', (e) => { if (e.pointerType !== 'mouse') return; const id = hit(e, 3); cv.style.cursor = id ? 'pointer' : ''; if (id !== hover) { hover = id; label(); draw(); } });
  c.on(cv, 'pointerleave', () => { if (hover) { hover = null; label(); draw(); } });
  c.on(cv, 'click', (e) => { const id = hit(e, 24); stop(); hover = null; if (id) show(id); else rest(); });
  let was = 0; c.size(wrap, () => { if (wrap.clientWidth !== was) { was = wrap.clientWidth; layout(); } });
  let acc = 0; if (!reduced.matches) c.loop(wrap, (dt) => { if ((acc += dt) < 1 / 12) return; acc %= 1 / 12; q++; if (walk) { walk.i += walk.step; const p = walk.pts[Math.min(walk.pts.length - 1, Math.round(walk.i))]; pos = p; if (walk.i >= walk.pts.length - 1) { pos = walk.pts.at(-1); walk = null; label(); } } draw(); });
  c.add(() => { timers.forEach(clearTimeout); root.remove(); });
  rest(); layout(); document.fonts?.ready.then(() => el.isConnected && layout());
  return { destroy: c.destroy, show };
}
