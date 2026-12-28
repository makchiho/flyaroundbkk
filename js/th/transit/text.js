// All lettering of trains, stations and piers on one sheet: numbers and notices near the top, below them name boards that come and go with
// the places round the eye. The card alone has the sheet, and only while somebody is near enough to read (needed()): each piece is painted by itself and copied onto it before the next picture. text(words, style) -> [u0, v0, u1, v1, width / height] (v upwards).
import * as THREE from 'three';
import * as E from '../../engine.js';
import { renderer } from '../../engine.js';
import { hooks, later } from '../../hooks.js';
import { shared } from './skin.js';
const W = 2048,
  H = 2048,
  TOP = 768, // rows above this line stay for good
  FACE = "Kanit, Loma, 'Leelawadee UI', Thonburi, sans-serif";
const STYLES = {
  number: { px: 56, w: 400, ink: '#ffffff', gap: 4 },
  class: { px: 96, w: 500, ink: '#ffffff', gap: 4 },
  box: { px: 72, w: 600, ink: '#ffffff', gap: 10 },
  livery: { px: 76, w: 700, ink: '#ffffff', gap: 4 },
  notice: { px: 34, w: 400, ink: '#a02020', paper: '#f1ece0', pad: 14 },
  stop: { px: 80, w: 600, ink: '#ffffff', gap: 4 },
  led: { px: 60, w: 600, ink: '#ff9d2e', gap: 6 }, // lamps on a black board
  sign: { px: 44, w: 500, ink: '#ffffff', paper: '#1c4b8c', pad: 16 },
};
let c,
  tex = null, // the sheet, while somebody can read it
  scale = 1; // phones have it in half the size
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); // in its place at other times
blank.needsUpdate = true;
shared.tText.value = blank;
const known = new Map();
let x = 4,
  y = 4,
  row = 0,
  boards = [], // rows of the lower part: { y, h, x }
  bottom = TOP;
const pen = () => (c ??= document.createElement('canvas').getContext('2d'));
function open() {
  scale = E.Q.slim ? 0.5 : 1;
  tex = new THREE.DataTexture(null, W * scale, H * scale);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.source.dataReady = false; // there is nothing to send yet
  tex.needsUpdate = true;
  tex.anisotropy = 8;
  shared.tText.value = tex;
  // name boards first: they are what one looks for
  fresh.clear();
  for (const k of [...known.values()].sort((a, b) => (b.slot ? 1 : 0) - (a.slot ? 1 : 0))) fresh.add(k);
}
function close() {
  shared.tText.value = blank;
  tex.dispose();
  tex = null;
}
let need = () => true,
  last = 0, // when somebody could read it
  looked = 0;
/** f(eye): can anybody read anything of it now? */
export const needed = (f) => (need = f);
/** bytes on the card */
export const held = () => (tex ? (W * H * scale * scale * 16) / 3 : 0);
// the face of the page arrives late: whatever was written before is written again
document.fonts?.ready.then(() => {
  if (!known.size) return;
  for (const k of known.values()) fresh.add(k);
});
const fresh = new Set(); // to be painted: { box: [x, y, w, h] on the sheet, draw }
hooks.draw.push(() => {
  const now = performance.now();
  if (now - looked > 300) {
    looked = now;
    if (known.size && need(E.camera.position)) last = now;
    else if (tex && now - last > (E.Q.slim ? 12000 : 60000)) close();
    if (!tex && last === now) open();
  }
  if (!tex || !fresh.size) return;
  renderer.initTexture(tex);
  // a few at a time: the whole sheet at once would be seen as a jerk
  let left = Math.min(fresh.size, 12);
  for (const k of fresh) {
    if (!left) break;
    const [px, py, w, h] = k.box,
      x0 = Math.floor(px * scale),
      y0 = Math.floor(py * scale),
      y1 = Math.ceil((py + h) * scale),
      cv = c.canvas;
    cv.width = Math.ceil((px + w) * scale) - x0; // this empties it as well
    cv.height = y1 - y0;
    // painted head down: the copy asks the sheet, not the canvas, whether to turn the picture over, and the sheet says no
    c.setTransform(scale, 0, 0, -scale, -x0, y1);
    k.draw();
    const t = new THREE.CanvasTexture(cv);
    t.flipY = false;
    tex.generateMipmaps = !--left; // the smaller sizes once, after the last piece
    renderer.copyTextureToTexture(t, tex, null, new THREE.Vector2(x0, H * scale - y1));
    t.dispose();
    fresh.delete(k);
  }
  c.canvas.width = c.canvas.height = 1;
});
const place = (px, py, w, h) => [px / W, 1 - (py + h) / H, (px + w) / W, 1 - py / H, w / h];
export function text(words, style) {
  pen();
  const key = style + '|' + words;
  let k = known.get(key);
  if (k) return k.at;
  const s = STYLES[style],
    lines = words.split('\n'),
    pad = s.pad ?? 3,
    font = `${s.w} ${s.px}px ${FACE}`;
  c.font = font;
  const w = Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width))) + pad * 2,
    h = Math.ceil(lines.length * s.px * 1.3) + pad * 2;
  if (x + w > W) {
    x = 4;
    y += row + 6;
    row = 0;
  }
  const [px, py] = [x, y];
  x += w + 8;
  row = Math.max(row, h);
  if (py + h > TOP) console.warn('transit: no room left for', words);
  k = {
    at: place(px, py, w, h),
    box: [px, py, w, h],
    draw() {
      if (s.paper) ((c.fillStyle = s.paper), c.fillRect(px, py, w, h));
      c.font = font;
      c.fillStyle = s.ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      lines.forEach((l, i) => c.fillText(l, px + w / 2, py + pad + (i + 0.54) * s.px * 1.3));
    },
  };
  known.set(key, k);
  fresh.add(k);
  return k.at;
}
// The name board of a station or pier: Thai large, the Latin letters below. look: 'old' (black on white), 'new' (dark on white with a
// coloured band), 'pier' (white on dark green). Boards not asked for in a while make room for others.
export function board(th, en, look = 'old') {
  pen();
  const key = 'board|' + look + '|' + th;
  let k = known.get(key);
  if (!k) {
    const w = 504,
      h = 152;
    let slot = boards.find((b) => !b.used);
    if (!slot) {
      const n = boards.length,
        px = 4 + (n % 4) * 511,
        py = bottom + Math.floor(n / 4) * 160;
      if (py + h > H) {
        slot = boards.reduce((a, b) => (a.last < b.last ? a : b));
        fresh.delete(known.get(slot.used));
        known.delete(slot.used);
      } else boards.push((slot = { px, py }));
    }
    const { px, py } = slot,
      [paper, ink, line] = { old: ['#f3f0e6', '#1b1a18', '#1b1a18'], new: ['#f4f3ee', '#1d2430', '#8d2331'], pier: ['#20523f', '#ffffff', '#e8c65a'], city: ['#22333d', '#ffffff', '#22333d'] }[look]; // prettier-ignore
    k = {
      slot,
      at: place(px, py, w, h),
      box: [px, py, w, h],
      draw() {
        c.save();
        c.beginPath();
        c.rect(px, py, w, h);
        c.clip();
        c.fillStyle = paper;
        c.fillRect(px, py, w, h);
        c.strokeStyle = line;
        c.lineWidth = 5;
        if (look === 'new') ((c.fillStyle = line), c.fillRect(px, py + h - 14, w, 14));
        else c.strokeRect(px + 9, py + 9, w - 18, h - 18);
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const fit = (t, size, weight, yy) => {
          c.font = `${weight} ${size}px ${FACE}`;
          const l = c.measureText(t).width;
          if (l > w - 44) c.font = `${weight} ${Math.floor((size * (w - 44)) / l)}px ${FACE}`;
          c.fillText(t, px + w / 2, py + yy);
        };
        const big = look === 'city' ? 1.24 : 1; // read from a car below
        fit(th, 66 * big, 500, 58);
        fit(en, 34 * big, 400, 116);
        c.restore();
      },
    };
    known.set(key, k);
    slot.used = key;
    fresh.add(k);
  }
  k.slot.last = performance.now();
  return k.at;
}

// All that the shapes of the worker say, written once: 'style|words' -> place
const WORDS = [
  ['บชส. ๑๑๓๖', 'number'],
  ['บชส. ๑๐๒๔', 'number'],
  ['บนท.ป. ๑๐๔๘', 'number'],
  ['กซข.ป. ๒๕๑๑', 'number'],
  ['กซม.ป. ๒๑๐๖', 'number'],
  ['พสต. ๓๐๗', 'number'],
  ['4128', 'number'],
  ['5217', 'number'],
  ['3', 'class'],
  ['2', 'class'],
  ['ห้ามยื่นส่วนใดของร่างกาย\nออกนอกหน้าต่าง', 'notice'],
  ['ระวังช่องว่างระหว่างรถกับชานชาลา\nMind the gap', 'notice'],
  ['SIAM NUEA', 'box'],
  ['KHONG', 'box'],
  ['CHAO TALE', 'box'],
  ['KHLUEN KHAO', 'box'],
  ['เรือด่วน', 'box'],
  ['น้ำมันไฮดีเซล', 'box'],
  ['จำหน่ายตั๋ว  Tickets', 'sign'],
  ['หยุด', 'stop'],
  ['47  คลองเตย', 'sign'],
  ['47  คลองเตย', 'led'],
  ['กรุงเทพฯ - เชียงใหม่', 'sign'],
  ['LOM TAI AIR', 'livery'],
  ['MEKHALA', 'livery'],
  ['KAEW ISLANDS', 'livery'],
];
let sheet = null;
/** a promise of it. Each word is a job of its own between the pictures: measuring them all at once held the page for 30 to 70 ms when the first signal
 *  came near. All are queued together, so that they wait in line only once */
export const table = () =>
  (sheet ??= new Promise((yes, no) => {
    const T = {};
    WORDS.forEach(([w, s], i) =>
      later(() => {
        try {
          T[s + '|' + w] = text(w, s);
          if (i + 1 === WORDS.length) yes(T);
        } catch (e) {
          no(e);
        }
      }),
    );
  }));
