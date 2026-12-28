// The two printed sheets of the roadside. The first holds what is the same everywhere: traffic signs, boards of the stalls, menus, adverts,
// price tags. The second is painted as you go: direction signs, village names and kilometre stones with the real names of the places round you.
import * as THREE from 'three';
import { renderer } from '../../engine.js';
import { word } from '../../words.js';
import { spent, sheets } from '../../hooks.js';
import { SIZE, BLOCKS, cellOf } from './blocks.js';
import { BOARDS } from './goods.js';
import { PLATES, MENUS, BILLS, POSTERS, TAGS, TOURS, NUMBERS } from './prints.js';
const FONT = 'Kanit, "Noto Sans Thai", Loma, sans-serif';
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// a pen with the few things all prints are made of
export function pen(c) {
  const o = {
    c,
    text(t, x, y, px, w = 1e4, { font = 600, align = 'center', fill = null } = {}) {
      t = word(String(t));
      c.font = `${font} ${px}px ${FONT}`;
      c.textAlign = align;
      c.textBaseline = 'middle';
      if (fill) c.fillStyle = fill;
      const k = Math.min(1, w / (c.measureText(t).width || 1));
      c.save();
      c.translate(x, y);
      c.scale(k, 1);
      c.fillText(t, 0, 0);
      c.restore();
      return o;
    },
    fill(f, x = 0, y = 0, w = 4096, h = 4096) {
      c.fillStyle = f;
      c.fillRect(x, y, w, h);
      return o;
    },
    round(x, y, w, h, r, fill, line, wide = 3) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      if (fill) ((c.fillStyle = fill), c.fill());
      if (line) ((c.strokeStyle = line), (c.lineWidth = wide), c.stroke());
      return o;
    },
    disc(x, y, r, fill, line, wide = 3) {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      if (fill) ((c.fillStyle = fill), c.fill());
      if (line) ((c.strokeStyle = line), (c.lineWidth = wide), c.stroke());
      return o;
    },
    shape(pts, fill, line, wide = 3) {
      c.beginPath();
      pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
      c.closePath();
      if (fill) ((c.fillStyle = fill), c.fill());
      if (line) ((c.strokeStyle = line), (c.lineWidth = wide), (c.lineJoin = 'round'), c.stroke());
      return o;
    },
    path(d, line, wide, cap = 'butt') {
      c.strokeStyle = line;
      c.lineWidth = wide;
      c.lineCap = cap;
      c.lineJoin = 'round';
      c.stroke(new Path2D(d));
      return o;
    },
    blob: (d, fill) => ((c.fillStyle = fill), c.fill(new Path2D(d)), o),
    fade(x0, y0, x1, y1, ...s) {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q));
      return g;
    },
    ball(x, y, r, a, b) {
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      return o.disc(x, y, r, g);
    },
    // an arrow as on road signs: shaft and head, pointing up, turned by a
    arrow(x, y, s, a = 0, col = '#fff') {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      o.fill(col, -s * 0.11, -s * 0.2, s * 0.22, s * 0.7);
      o.shape([[0, -s * 0.58], [s * 0.38, -s * 0.05], [-s * 0.38, -s * 0.05]], col); // prettier-ignore
      c.restore();
      return o;
    },
    turned(x, y, a, f) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      f();
      c.restore();
      return o;
    },
  };
  return o;
}
function into(c, block, i, f) {
  const [x, y, w, h] = cellOf(block, i);
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  f(pen(c), w, h);
  c.restore();
}
// all the pictures of the first sheet, as jobs
function* pictures(c) {
  c.fillStyle = '#777';
  c.fillRect(0, 0, ...SIZE);
  for (const [i, f] of PLATES.entries()) yield () => f && into(c, 'plate', i, f);
  for (const [i, [t, bg, fg]] of BOARDS.entries())
    yield () =>
      into(c, 'stall', i, (p, w, h) => {
        p.fill(bg);
        if (i % 3 === 0) p.fill(fg, 0, h - 8, w, 8);
        if (i % 3 === 1) p.round(5, 5, w - 10, h - 10, 8, null, fg, 3);
        p.text(t, w / 2, h / 2 + (i % 3 ? 2 : -2), 50, w - 24, { font: 700, fill: fg });
      });
  for (const [k, l] of Object.entries({ menu: MENUS, bill: BILLS, poster: POSTERS, tag: TAGS, tour: TOURS, number: NUMBERS }))
    for (const [i, f] of l.entries()) yield () => into(c, k, i, f);
}
export const ink = { value: null },
  names = { value: null };
let small = 1;
export const ready = () => (document.fonts?.load('600 40px Kanit', 'กA') ?? Promise.resolve([])).catch(() => []);
/** later: the queue of js/hooks.js, which gets one small job a picture; without it everything is painted at once */
export async function init(later = (f) => f()) {
  await ready();
  await new Promise((go) => later(go)); // no canvas before its first stroke is due
  // phones: half as wide and high from the first stroke on, the full one would take 20 MB while everything else is loading
  small = sheets.small ? 0.5 : 1;
  const cv = canvas(SIZE[0] * small, SIZE[1] * small),
    c = cv.getContext('2d', { willReadFrequently: true }),
    t = new THREE.CanvasTexture(cv);
  c.scale(small, small);
  t.anisotropy = 8;
  await new Promise((end) => {
    const it = pictures(c),
      go = () => {
        const t0 = performance.now();
        for (let q; performance.now() - t0 < 2;)
          if ((q = it.next()).done) return end();
          else q.value();
        later(go);
      };
    later(go);
  });
  // to the card at once, not when the first stall is drawn: until then the canvas would stand beside everything else that is loading
  renderer.initTexture((ink.value = spent(t)));
  // room for the words of the signs near by; the card alone has it
  const n = (names.value = new THREE.DataTexture(null, SIZE[0] * small, SIZE[1] * small));
  n.colorSpace = THREE.NoColorSpace;
  n.minFilter = THREE.LinearMipmapLinearFilter;
  n.magFilter = THREE.LinearFilter;
  n.generateMipmaps = true;
  n.anisotropy = 8;
  n.source.dataReady = false; // there is nothing to send yet
  n.needsUpdate = true;
}
// Paints one cell of the second sheet; f(pen, w, h)
let pad = null;
export function paint(block, i, f) {
  const [x, y, w, h] = cellOf(block, i),
    [, , W, H] = BLOCKS[block];
  pad ??= {};
  const c = (pad[block] ??= canvas(W * small, H * small)).getContext('2d', { willReadFrequently: true });
  // painted head down: the copy asks the sheet, not the canvas, whether to turn the picture over, and the sheet says no
  c.setTransform(small, 0, 0, -small, 0, H * small);
  f(pen(c), W, H);
  const t = new THREE.CanvasTexture(pad[block]);
  t.flipY = false;
  t.needsUpdate = true;
  renderer.copyTextureToTexture(t, names.value, null, new THREE.Vector2(x * small, (SIZE[1] - y - h) * small));
  t.dispose();
}
