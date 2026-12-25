const base = new URL('../art/', import.meta.url), packs = {};
const pack = scene => packs[scene] ??= (async () => { const im = new Image(); im.src = new URL(scene + '/pack.webp', base); const [at] = await Promise.all([fetch(new URL(scene + '/pack.json', base)).then(r => r.json()), im.decode()]); return { im, at } })();
export function sprite(scene, id) {
  const c = document.createElement('canvas'); c.naturalWidth = c.naturalHeight = 0;
  const ready = pack(scene).then(({ im, at }) => { const b = at[id]; if (!b) throw Error(`no sprite ${scene}/${id}`); [, , c.width, c.height] = b; c.getContext('2d').drawImage(im, -b[0], -b[1]); c.naturalWidth = b[2]; c.naturalHeight = b[3]; c.dispatchEvent(new Event('load')) });
  ready.catch(e => console.error(e)); c.decode = () => ready; return c;
}
