import { h, s, scope, reduced, clamp } from './util.js';

/* ---------- SHA-256: the browser's own, or this one where crypto.subtle is missing (plain http) ---------- */
function sha256js(bytes) {
  const K = [], H = [], prime = (n) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }, frac = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0;
  for (let n = 2; K.length < 64; n++) if (prime(n)) { if (H.length < 8) H.push(frac(n ** 0.5)); K.push(frac(Math.cbrt(n))); }
  const len = bytes.length, buf = new Uint8Array(((len + 72) >> 6) << 6); buf.set(bytes); buf[len] = 128;
  const v = new DataView(buf.buffer); v.setUint32(buf.length - 4, len * 8); v.setUint32(buf.length - 8, Math.floor(len / 2 ** 29));
  const r = (x, n) => (x >>> n) | (x << (32 - n)), w = new Int32Array(64);
  for (let o = 0; o < buf.length; o += 64) {
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? v.getInt32(o + i * 4) : (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
    let [a, b, c, d, e, f, g, q] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (q + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      q = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, q].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  try { if (globalThis.crypto?.subtle) return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch { /* use the one above */ }
  return sha256js(bytes);
}
export { sha256js };

/* ---------- The record chain ---------- */
const START = '0'.repeat(64);
const sealOf = (r) => sha256(`${r.prev}\n${JSON.stringify([r.event, r.part, r.data])}`);
async function seal(event, part, data, prev) { const r = { event, part, data, prev }; r.hash = await sealOf(r); return r; }
async function verify(chain) {
  let before = START, broken = false; const out = [];
  for (const r of chain) { const now = await sealOf(r), self = now === r.hash, link = r.prev === before; out.push({ now, self, link, after: broken }); if (!self || !link) broken = true; before = now; }
  return { out, ok: !broken };
}

/* ---------- The simulated drive ---------- */
const DRIVE = 6.5, BRAKE = 1.1, SLOW = 28, CRASH = 0.25;              // seconds; the crash is shown 28 times slower
const P1 = [0.012, 0.1], P2 = [0.13, 0.25];                           // when each record is being written, seconds after impact
const EARLY = 0.2;                                                    // a press before the crash cuts the power here, partway through the full record
const cruise = (t, k) => 86 + k * 3 + 5 * Math.sin(t * 0.55 + k * 2) + 2.2 * Math.sin(t * 1.4 + k);
const pulse = (t) => (t <= 0 ? 0 : t < 0.11 ? -38 * Math.sin((t / 0.11) * (Math.PI / 2)) ** 2 : -38 + 1.4 * clamp((t - 0.11) / 0.06));
function speed(t, k) {                                                  // t = 0 is the impact
  if (t <= -BRAKE) return cruise(t, k);
  const v0 = cruise(-BRAKE, k), hit = v0 - 31;
  return t < 0 ? v0 + ((hit - v0) * (t + BRAKE)) / BRAKE : hit + pulse(t);
}
const before = (k) => ({ speed: Math.round(speed(0, k)), brake: 'on', trace: Array.from({ length: 200 }, (_, i) => +speed(-19.9 + i * 0.1, k).toFixed(1)) });
const during = () => Array.from({ length: 26 }, (_, i) => +pulse(i * 0.01).toFixed(1));

const short = (x) => `${x.slice(0, 4)} ${x.slice(4, 8)}`;
const title = (r) => `Crash ${r.event}, ${r.part === 'first' ? 'first record' : 'full record'}`;

export function mount(el) {
  const c = scope();
  let mode = 'idle', t = -DRIVE, hold = 0, chain = [], base = [], next = [], job = 0, touched = false, cutAt = null, dead = false, armed = false, fresh = true;

  const plot = s('svg', { class: 'kit-recorder-plot', role: 'img', 'aria-label': 'Speed of a simulated car over the last 20 seconds' });
  const brake = s('rect', { class: 'kit-recorder-brake', y: 0 }), grid = s('g'), line = s('path', { class: 'kit-recorder-line' }), hitLine = s('line', { class: 'kit-recorder-hit' }), dot = s('rect', { width: 12, height: 12, class: 'kit-recorder-dot' }), words = s('g');
  plot.append(brake, grid, line, hitLine, dot, words);
  const status = h('h3', {}, ''), detail = h('p', { class: 'kit-recorder-detail' }, '');
  const bar = (name, sub) => { const fill = h('i'), state = h('span', { class: 'kit-recorder-state' }, 'Waiting'); return { fill, state, el: h('li', {}, h('div', { class: 'kit-recorder-track' }, fill), h('strong', {}, name), h('span', {}, sub), state) }; };
  const b1 = bar('First record', 'The 20 seconds before'), b2 = bar('Full record', 'Adds the crash itself');
  const main = h('button', { type: 'button', class: 'kit-recorder-main' }, 'Cut the power');
  const live = h('div', { class: 'kit-recorder-say' }, status, detail);
  const verdict = h('p', { class: 'kit-recorder-verdict' }), rows = h('ol', { class: 'kit-recorder-chain' });
  const undo = h('button', { type: 'button', class: 'kit-recorder-undo', hidden: true }, 'Put the real value back');
  const screen = h('div', { class: 'kit-recorder-screen' }, plot);
  const root = h('div', { class: 'kit-recorder' },
    h('div', { class: 'kit-recorder-car' }, live, screen, h('ul', { class: 'kit-recorder-writes' }, b1.el, b2.el), main),
    h('div', { class: 'kit-recorder-disk' }, h('h3', {}, 'What is saved on disk'), verdict, h('p', { class: 'kit-recorder-head', 'aria-hidden': 'true' }, 'Speed at impact'), rows, undo),
    h('p', { class: 'kit-recorder-fine' }, 'A small simulation of the idea, not the QNX recorder. The seals are real SHA-256, checked in your browser. Amber also signs every record.'));
  el.append(root);

  /* ---- plot ---- */
  let W = 0, HT = 210; const top = 26, bot = 26;
  const Y = (v) => HT - bot - (v / 110) * (HT - top - bot);
  function frame() {
    W = Math.round(plot.clientWidth) || 320; HT = Math.round(plot.clientHeight) || 210; plot.setAttribute('viewBox', `0 0 ${W} ${HT}`);
    grid.replaceChildren(...[0, 50, 100].flatMap((v) => [s('line', { x1: 0, x2: W, y1: Y(v), y2: Y(v) }), s('text', { x: 0, y: Y(v) - 5 }, v === 100 ? '100 km/h' : String(v))]));
    words.replaceChildren(s('text', { x: 0, y: HT - 6 }, '20 s ago'), s('text', { x: W, y: HT - 6, 'text-anchor': 'end' }, 'Now'));
    paint();
  }
  const event = 2;
  function paint() {
    const now = Math.min(t, CRASH), right = W - 6, X = (q) => right - ((now - q) / 20) * right;
    let d = ''; for (let i = 0; i <= 200; i++) { const q = now - 20 + i * 0.1; if (q > 0) break; d += `${d ? 'L' : 'M'}${X(q).toFixed(1)} ${Y(speed(q, event)).toFixed(1)}`; }
    if (now > 0) for (let i = 0; i <= 12; i++) d += `L${X((now * i) / 12).toFixed(1)} ${Y(speed((now * i) / 12, event)).toFixed(1)}`; else d += `L${X(now)} ${Y(speed(now, event)).toFixed(1)}`;
    line.setAttribute('d', d); dot.setAttribute('x', Math.round(X(now)) - 6); dot.setAttribute('y', Math.round(Y(speed(now, event))) - 6);
    const from = X(-BRAKE), on = now > -BRAKE;
    brake.setAttribute('x', on ? from : 0); brake.setAttribute('width', on ? Math.max(0, X(Math.min(now, 0)) - from) : 0); brake.setAttribute('height', HT - bot);
    hitLine.setAttribute('visibility', now >= 0 ? 'visible' : 'hidden'); for (const [k, v] of [['x1', X(0)], ['x2', X(0)], ['y1', top - 14], ['y2', HT - bot]]) hitLine.setAttribute(k, v);
  }
  const put = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  function bars() {
    const at = t < 0 ? -1 : t;
    for (const [b, [a, z]] of [[b1, P1], [b2, P2]]) {
      const p = clamp((at - a) / (z - a)), lost = cutAt != null && p > 0 && p < 1, none = cutAt != null && p === 0;
      b.fill.style.transform = `scaleX(${lost && mode === 'after' ? 0 : p})`;
      b.el.dataset.state = p === 1 ? 'sealed' : lost ? 'lost' : p > 0 ? 'writing' : 'waiting';
      put(b.state, p === 1 ? 'Sealed' : lost ? (mode === 'after' ? 'Thrown away' : 'Unfinished') : p > 0 ? 'Writing' : none ? 'Never started' : 'Waiting');
    }
  }
  const tell = (a, b) => { put(status, a); put(detail, b); };

  /* ---- records ---- */
  async function show() {
    const id = ++job, { out, ok } = await verify(chain); if (id !== job || dead) return;
    const bad = out.findIndex((o) => !o.self);
    root.classList.toggle('is-broken', !ok);
    put(verdict, ok ? `Checked just now: ${chain.length === 2 ? 'both' : `all ${chain.length}`} records are intact. Try changing one.` : `${title(chain[bad])} was changed. Its seal no longer matches, so the chain breaks there.`);
    undo.hidden = ok;
    rows.querySelectorAll('.is-empty').forEach((n) => n.remove());
    const have = new Map([...rows.children].map((n) => [n.dataset.key, n]));
    chain.forEach((r, i) => {
      const key = `${r.event}${r.part}`, o = out[i];
      let li = have.get(key); have.delete(key);
      if (!li) {
        const step = (d, name, sign) => h('button', { type: 'button', 'aria-label': `${name} the saved speed in ${title(r)}`, onclick: () => edit(key, d) }, sign);
        li = h('li', { 'data-key': key }, h('b', {}, title(r)), h('div', { class: 'kit-recorder-value' }, h('span', {}, 'Speed at impact'), h('span', { class: 'kit-recorder-step' }, step(-1, 'Lower', '−'), h('output', {}), step(1, 'Raise', '+'))), h('p', { class: 'kit-recorder-seal' }));
        rows.append(li);
        if (!reduced.matches && r.fresh) li.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      }
      li.dataset.state = !o.self ? 'changed' : o.after ? 'after' : 'ok';
      put(li.querySelector('output'), `${r.data.speed} km/h`);
      li.querySelector('.kit-recorder-seal').textContent = !o.self ? `Seal says ${short(r.hash)}, the data now gives ${short(o.now)}` : o.after ? (o.link ? `Seal ${short(r.hash)}, but a record before it was changed` : 'Linked to a seal that no longer matches') : `Seal ${short(r.hash)}`;
    });
    have.forEach((n) => n.remove());
    for (const part of ['first', 'full']) if (!chain.some((r) => r.event === event && r.part === part)) rows.append(h('li', { class: 'is-empty' }, h('b', {}, title({ event, part })), h('p', { class: 'kit-recorder-seal' }, 'Not on the disk')));
  }
  function edit(key, d) {
    touched = true; if (mode === 'drive' || mode === 'crash') { rest(); }
    const r = chain.find((q) => `${q.event}${q.part}` === key); r.real ??= r.data.speed;
    r.data = { ...r.data, speed: clamp(r.data.speed + d, 0, 199) }; show();
  }
  c.on(undo, 'click', () => { for (const r of chain) if (r.real != null) r.data = { ...r.data, speed: r.real }; show(); rows.querySelector('button')?.focus({ preventScroll: true }); });

  /* ---- the loop ---- */
  function start() {
    mode = 'drive'; t = -DRIVE; cutAt = null; armed = false; main.removeAttribute('aria-disabled'); hold = 0; touched = false; chain = base.map((r) => ({ ...r, data: { ...r.data, speed: r.real ?? r.data.speed }, real: undefined }));
    root.classList.remove('is-dark'); put(main, 'Cut the power');
    tell('Driving', 'The last 20 seconds stay in memory. A crash is coming.'); bars(); paint(); show();
  }
  function rest() { if (mode === 'crash') { land(); } mode = 'after'; armed = false; main.removeAttribute('aria-disabled'); put(main, 'Drive again'); tell('Drive paused', 'You changed a saved record. Look at what the check says.'); }
  function land() { const have = (t >= P1[1]) + (t >= P2[1]); chain = [...chain.filter((r) => r.event !== event), ...next.slice(0, have).map((r) => ({ ...r, fresh: true }))]; }
  function arm() {
    live.setAttribute('aria-live', 'polite'); armed = true; fresh = false; main.setAttribute('aria-disabled', 'true');
    if (mode === 'drive') tell('Here comes the crash', 'The power will go while it is being saved.'); else tell('Crash, slowed down', 'The power is about to go.');
  }
  function cut() {
    armed = fresh = false;
    live.setAttribute('aria-live', 'polite'); cutAt = t; mode = 'dark'; hold = 0; root.classList.add('is-dark'); main.setAttribute('aria-disabled', 'true');
    tell('Power cut', 'Nothing more can be written.'); bars();
  }
  function reboot() {
    mode = 'after'; root.classList.remove('is-dark'); main.removeAttribute('aria-disabled'); put(main, 'Drive again'); bars();
    if (cutAt < P1[1]) tell('No half-written record', 'The power died before the first record was sealed, so the unfinished file was thrown away. The older records still check out.');
    else if (cutAt <= P2[0]) tell('The first record survived', 'The power died before the full one was started. The 20 seconds before the crash are safe.');
    else if (cutAt < P2[1]) tell('The first record survived', 'The power died before the full one was finished. The unfinished file was thrown away, and the 20 seconds before the crash are safe.');
    else tell('Everything was already saved', 'Both records were sealed before the power went.');
    show();
  }
  c.on(main, 'click', () => {
    if (mode === 'after' || mode === 'done' || mode === 'idle') { live.setAttribute('aria-live', 'polite'); start(); } else if (mode === 'drive' || (fresh && t < P1[1])) { if (!armed) arm(); } else if (mode === 'crash' && !armed) cut();
  });

  let saved = 0;
  c.loop(root, (dt) => {
    if (mode === 'drive') { t += dt * (armed ? 5 : 1); if (t > -BRAKE && !armed) tell('Braking hard', 'The last 20 seconds stay in memory. A crash is coming.'); if (t >= 0) { t = 0; mode = 'crash'; saved = 0; tell('Crash, slowed down', armed ? 'The power is about to go.' : 'Cut the power at any moment.'); } paint(); }
    else if (mode === 'crash') {
      t = Math.min(CRASH + 0.02, t + (dt / SLOW) * (armed ? 2 : 1)); paint(); bars();
      const have = (t >= P1[1]) + (t >= P2[1]); if (have !== saved) { saved = have; land(); show(); }
      if (armed && t >= EARLY) { cut(); return; }
      if (t >= CRASH + 0.02) { mode = 'done'; hold = 0; put(main, 'Drive again'); tell('Both records sealed', 'Next time, cut the power partway through and see what survives.'); }
    } else if (mode === 'dark') { hold += dt; if (hold > 1.1) reboot(); }
    else if (mode === 'done' && !touched && !reduced.matches) { hold += dt; if (hold > 6 && !root.contains(document.activeElement)) start(); }
  });
  c.size(plot, () => { if (Math.round(plot.clientWidth) !== W) frame(); });

  (async () => {
    const one = await seal(1, 'first', before(1), START), two = await seal(1, 'full', { ...before(1), crash: during() }, one.hash);
    base = [one, two];
    const three = await seal(2, 'first', before(2), two.hash), four = await seal(2, 'full', { ...before(2), crash: during() }, three.hash);
    next = [three, four]; if (dead) return;
    start();
    if (reduced.matches) { mode = 'idle'; put(main, 'Start the drive'); tell('A car, about to crash', 'Start the drive, then cut the power during the crash and see what survives.'); }
  })();
  frame(); bars();
  c.add(() => { dead = true; root.remove(); });
  return { destroy: c.destroy };
}
