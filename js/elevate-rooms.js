import { stage, clock, spring, onArrive, reduced } from './paper.js';
const ROOMS = {
  teach: { bg: 'roomA', items: [
    ['plan', 'Lesson plan', 27, 34, 'The lessons do not plan themselves. Tanush does that.'],
    ['laptop', 'Math and code', 80, 50, 'Math and computer science, both of them.'],
    ['steps', 'Progress', 134, 48, 'Up a step! Tanush tracks the progress of every student.']] },
  run: { bg: 'roomB', items: [
    ['cal', 'Scheduling', 27, 44, 'Who, when, where. Tanush keeps the calendar.'],
    ['invoice', 'Invoicing', 80, 48, 'Somebody has to send the invoices. Also Tanush.'],
    ['horn', 'Marketing', 130, 46, 'Marketing is Tanush too. I only offered to hold the megaphone.']] } };
const DESK = 88, COLORS = ['#fffaf0', '#f2a71b', '#e0607e', '#4f9fd0', '#4aa86f'];
export function rooms(root) {
  const say = root.querySelector('[data-say]'), monkey = say.closest('.guide'), home = monkey?.parentElement, small = matchMedia('(max-width:700px)');
  const speak = (box, line) => { const to = small.matches ? box : home; if (monkey && monkey.parentElement !== to) to.append(monkey); requestAnimationFrame(() => { say.textContent = line }) };
  small.addEventListener('change', () => monkey && home.append(monkey));
  root.querySelectorAll('[data-room]').forEach(async (box, n) => {
    const el = box.querySelector('.stage'), R = ROOMS[box.dataset.room], st = await stage(el, 'elevate', { w: 640, h: 480 });
    st.sprite(R.bg); const items = R.items.map(([id, label, cx, w, line], i) => {
      const a = st.sprite(id), b = st.sprite(id + 'On'); return { a, b, on: false, y: spring(reduced ? 0 : 84, { k: 210, c: 15 }), label, line, cx, w, i };
    });
    st.sprite('desk', { y: DESK * 4 });
    const draw = () => items.forEach(o => [o.a, o.b].forEach((s, k) => s.show(!!k === o.on).set({ x: (o.cx - (o.w >> 1)) * 4, y: (DESK + 1) * 4 - (s.m.h - 16) + Math.max(-20, o.y.x) * 4 })));
    items.forEach(o => {
      const btn = document.createElement('button'); btn.className = 'elevate-drawer'; btn.type = 'button'; btn.textContent = o.label; btn.style.left = `${[.625, 34.375, 68.125][o.i]}%`; el.append(btn);
      btn.addEventListener('click', () => { speak(box, o.line); if (reduced) { o.on = true; return draw() } o.y.to = 84; o.swap = true; btn.classList.add('open'); setTimeout(() => btn.classList.remove('open'), 420) });
    });
    const place = () => { items.forEach(o => { o.a.draw(true); o.b.draw(true) }); draw() }; st.onfit = place; place();
    if (reduced) return;
    clock.add(el, (t, dt) => { let busy = false; for (const o of items) { if (o.y.still) continue; busy = true; o.y.step(dt); if (o.swap && o.y.x > 70) { o.swap = false; o.on = !o.on; o.y.to = 0; if (o.on) st.scraps(o.cx * 4, (DESK - 14) * 4, COLORS, 12, .6) } } if (busy) draw() });
    onArrive(el, () => items.forEach(o => setTimeout(() => { if (!o.swap) o.y.to = 0 }, 250 + n * 420 + o.i * 170)), .4); items.forEach(o => { o.y.to = 84 });
  });
}
