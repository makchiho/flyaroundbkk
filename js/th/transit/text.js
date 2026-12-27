// All lettering of trains, stations and piers on one sheet: numbers and notices near the top, below them name boards that come and go with
// the places round the eye. The card alone has the sheet: each piece is painted by itself and copied onto it before the next picture. text(words, style) -> [u0, v0, u1, v1, width / height] (v upwards).
import * as THREE from 'three';
import { renderer } from '../../engine.js';
import { hooks } from '../../hooks.js';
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
let c, tex, soft;
const known = new Map();
let x = 4,
  y = 4,
  row = 0,
  boards = [], // rows of the lower part: { y, h, x }
  bottom = TOP;
function open() {
  if (c) return;
  c = document.createElement('canvas').getContext('2d');
  tex = new THREE.DataTexture(null, W, H);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.source.dataReady = false; // there is nothing to send yet
  tex.needsUpdate = true;
  tex.anisotropy = 8;
  shared.tText.value = tex;
}
// the face of the page arrives late: whatever was written before is written again
document.fonts?.ready.then(() => {
  if (!known.size) return;
  for (const k of known.values()) fresh.add(k);
});
const fresh = new Set(); // to be painted: { box: [x, y, w, h] on the sheet, draw }
hooks.draw.push(() => {
  if (!fresh.size) return;
  renderer.initTexture(tex);
  let left = fresh.size;
  for (const k of fresh) {
    const [px, py, w, h] = k.box,
      cv = c.canvas;
    cv.width = w; // this empties it as well
    cv.height = h;
    // painted head down: the copy asks the sheet, not the canvas, whether to turn the picture over, and the sheet says no
    c.setTransform(1, 0, 0, -1, 0, h);
    c.translate(-px, -py);
    k.draw();
    const t = new THREE.CanvasTexture(cv);
    t.flipY = false;
    tex.generateMipmaps = !--left; // the smaller sizes once, after the last piece
    renderer.copyTextureToTexture(t, tex, null, new THREE.Vector2(px, H - py - h));
    t.dispose();
  }
  fresh.clear();
  c.canvas.width = c.canvas.height = 1;
});
const place = (px, py, w, h) => [px / W, 1 - (py + h) / H, (px + w) / W, 1 - py / H, w / h];
export function text(words, style) {
  open();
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
  open();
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
export const table = () => (sheet ??= Object.fromEntries(WORDS.map(([w, s]) => [s + '|' + w, text(w, s)])));
