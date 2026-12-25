import { cutEdge } from './paper.js';
import { guide } from './guide.js';
document.querySelectorAll('.sheet,.scene').forEach((s, i) => cutEdge(s, i + 3));
document.querySelectorAll('.scene').forEach(guide);
document.querySelectorAll('.scene').forEach(s => { for (const n of ['pointerdown', 'keydown', 'input']) s.addEventListener(n, e => e.target.closest('.frame, .hint, input') && s.classList.add('did')) });
const sections = [...document.querySelectorAll('[data-scene]')], load = async sec => { if (sec.loading) return; sec.loading = true; io.unobserve(sec); try { (await import(`./scenes/${sec.dataset.scene}.js`)).mount(sec) } catch (err) { console.error(err); sec.classList.add('plain') } };
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load(e.target)), { rootMargin: '1800px' }); sections.forEach(s => io.observe(s));
let land = 0; const settle = to => { if (!to) return; const me = ++land, i = sections.indexOf(to); if (i >= 0) load(to); if (sections[i - 1]) load(sections[i - 1]); let y = -1, still = 0; const t0 = performance.now(), look = now => { if (me !== land || now - t0 > 4000) return; still = Math.abs(scrollY - y) < 1 ? still + 1 : 0; y = scrollY; if (still > 6 && now - t0 > 250 && Math.abs(to.getBoundingClientRect().top) > 1) { to.scrollIntoView({ behavior: 'instant' }); still = 0 } requestAnimationFrame(look) }; requestAnimationFrame(look) };
let tapped = ''; // Safari sends popstate for our own link taps too: those must not cancel settle()
addEventListener('popstate', () => { if (tapped && tapped === location.hash) { tapped = ''; return } land++; const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (to) requestAnimationFrame(() => Math.abs(to.getBoundingClientRect().top) < 300 && settle(to)) });
for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, () => land++, { passive: true, capture: true });
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (a && a.hash.length > 1) { tapped = a.hash; setTimeout(() => { tapped = '' }, 600); settle(document.querySelector(a.hash)) } }); if (location.hash.length > 1) settle(document.getElementById(location.hash.slice(1)));
