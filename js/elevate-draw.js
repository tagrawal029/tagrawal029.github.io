import { PX } from './paper.js';
export function makeCurve(parent, { on = 9, off = 3, color = '#fffaf0', edge = '#1f130c' } = {}) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'sp elevate-line'; parent.append(cv); let pts = [], W = 0, H = 0, up = 0;
  return {
    cv, fit(u) { cv.style.cssText = `width:${cv.width * PX * u}px;height:${cv.height * PX * u}px;top:${-up * PX * u}px` },
    path(list, w, h, top = 0) { up = top; W = w / PX; H = h / PX + top; if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H; pts = []; let last = ''; for (const [x, y, d] of list) { const X = Math.round(x / PX), Y = Math.round(y / PX) + top, k = X + ',' + Y; if (k !== last) { pts.push([X, Y, d]); last = k } } },
    draw(max = 1e9) {
      g.clearRect(0, 0, cv.width, cv.height); if (max <= 0) return; const vis = pts.filter(p => p[2] <= max && p[2] / PX % (on + off) < on);
      g.fillStyle = edge; for (const [x, y] of vis) { g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5) }
      g.fillStyle = color; for (const [x, y] of vis) g.fillRect(x - 1, y - 1, 3, 3);
    }
  };
}
export function foldBoard(g, img, x, y, h) {
  if (!img.naturalWidth) return; const open = h / 20;
  for (let r = 0; r < h; r++) { const src = Math.min(19, Math.floor((r + .5) / h * 20)), mid = 1 - Math.abs((r + .5) / h * 2 - 1), inset = Math.round((1 - open) * mid * 5); g.drawImage(img, 2, 2 + src, 110, 1, x + inset, y + r, 110 - inset * 2, 1); if (open < 1) { g.fillStyle = `rgba(58,34,8,${((1 - open) * (src > 9 ? .5 : .14)).toFixed(2)})`; g.fillRect(x + inset, y + r, 110 - inset * 2, 1) } }
}
