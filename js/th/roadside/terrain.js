// How the land lies in a cell, for the rules (rules.js): what covers it, where the sea is, how high it lies beside the roads and at the houses.
// Runs in the worker and reads the tiles of the country itself. What the page knows depends on where the viewer came from: fine near the eye,
// rough further off, and where nothing has come yet a village on a flat island passes for sea.
import * as H from '../../land/height.js';
import { hire } from '../../land/hire.js';
import { resort } from './fishing.js';
const S = 1250, // the side of a cell
  SEA = 26, // squares along the side of the map of the sea
  COVER = 32, // squares along the side of a cell
  ROUND = 550, // metres round it where the sea still counts
  STEP = 4.8828125, // nothing finer than this
  HIGH = 0.6; // metres of foundation at which nobody drives up to the door any more
// A tile is some 9 MB. Half the cells need one, most others two, one in sixteen lies at a corner and needs four: those go as soon as it is done
// (the sheet of the whole country, 14 MB, only where there is no tile)
const thrift = () => Object.assign(H.keep, { most: 4, far: false });
const REST = 4000; // ms without work after which all of it goes: another worker mostly has the tile and lends it
let rest = 0,
  atWork = 0;
/** cell: as collect.js sends it, with metres of the country in `mid`; adds cover, sea, high, and left and right of the roads */
export async function survey(cell) {
  if (cell.old) return;
  const { sides, ...seen } = await hire('survey', cell, () => own(cell));
  Object.assign(cell, seen);
  cell.roads.forEach((l, i) => sides[i] && ([l.left, l.right] = sides[i]));
}
async function own(cell) {
  thrift();
  clearTimeout(rest);
  const from = Date.now();
  atWork++;
  try {
    return await look(cell);
  } finally {
    atWork--;
    clearTimeout(rest);
    const reach = S / 2 + ROUND + 1500, // as need() has it
      [E, N] = cell.mid,
      [a, b] = H.tileOf(E - reach, N - reach),
      [c, d] = H.tileOf(E + reach, N + reach);
    H.tidy((c - a + 1) * (d - b + 1) > 2 ? -1 : Date.now() - from);
    rest = setTimeout(() => atWork || H.forget(), REST);
    rest.unref?.(); // (a test ends without waiting for it)
  }
}
// where lamps may stand along the upper edge of the sand: [x, y, direction of the sea], some 20 m apart
const UP = 19, // metres from the water
  APART = 20;
function lamps(ME, MN) {
  const all = [],
    e = S / 2 - APART / 2,
    d = (x, y) => -H.shoreAt(ME + x, MN + y);
  for (let y = -e; y <= e; y += 3)
    for (let x = -e; x <= e; x += 3) {
      const off = d(x, y);
      if (Math.abs(off - UP) > 2 || H.kind(ME + x, MN + y) !== 8 || H.waterKind(ME + x, MN + y) > 1) continue;
      if (H.sample(ME + x, MN + y, STEP) < 3.6) all.push([x, y, Math.abs(off - UP)]);
    }
  // from one to the next that is far enough away
  const out = [];
  let l = all;
  while (l.length) {
    const p = out[out.length - 1] || l[0],
      far = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]) + q[2];
    const [x, y] = l.reduce((a, b) => (far(b) < far(a) ? b : a));
    out.push([x, y, Math.atan2(d(x, y - 2) - d(x, y + 2), d(x - 2, y) - d(x + 2, y))]);
    l = l.filter((q) => Math.hypot(q[0] - x, q[1] - y) >= APART);
  }
  return out;
}
/** The same, wherever the land is held (js/land/hire.js) -> { cover, sea, high, beach, sides: [left, right] of each road or null } */
export async function look(cell) {
  const sides = [];
  const [ME, MN] = cell.mid,
    far = S / 2 + ROUND;
  await H.need(ME - far, MN - far, ME + far, MN + far);
  const at = (x, y) => H.sample(ME + x, MN + y, STEP);
  cell.cover = new Uint8Array(COVER * COVER).map((_, i) =>
    H.kind(ME + (((i % COVER) + 0.5) / COVER - 0.5) * S, MN + ((Math.floor(i / COVER) + 0.5) / COVER - 0.5) * S),
  );
  // round a house it is village, whatever the map of the woods says, as js/land/paint.js has it
  const side = S / COVER,
    { boxes, floors } = cell;
  for (let b = 0; b < boxes.length; b += 7) {
    const [x, y, L, W] = boxes.subarray(b, b + 4),
      r = Math.max(L, W) / 2 + 14,
      from = (v) => Math.max(0, Math.ceil((v - r + S / 2) / side - 0.5)),
      to = (v) => Math.min(COVER - 1, Math.floor((v + r + S / 2) / side - 0.5));
    for (let j = from(y); j <= to(y); j++)
      for (let i = from(x); i <= to(x); i++) if (cell.cover[j * COVER + i] !== 9) cell.cover[j * COVER + i] = 6;
  }
  // the open sea, here and half a kilometre round
  const step = (2 * far) / SEA;
  cell.sea = {
    n: SEA,
    step,
    a: new Uint8Array(SEA * SEA).map((_, i) => {
      const y = H.water(ME + ((i % SEA) + 0.5 - SEA / 2) * step, MN + (Math.floor(i / SEA) + 0.5 - SEA / 2) * step);
      return y !== null && y < 0.8 ? 1 : 0;
    }),
  };
  if (cell.bars?.length > 1 || resort(ME, MN)) cell.beach = lamps(ME, MN);
  // which of the four sides of a house stand on a foundation higher than a step or three, one bit each in the order of forecourt.js
  cell.high = new Uint8Array(boxes.length / 7);
  if (floors)
    for (let i = 0; i < cell.high.length; i++) {
      const [x, y, L, W, t, , kind] = boxes.subarray(i * 7, i * 7 + 7);
      if (kind !== 0 && kind !== 2 && kind !== 5) continue;
      for (let k = 0; k < 4; k++) {
        const c = Math.cos(t + (k * Math.PI) / 2),
          s = Math.sin(t + (k * Math.PI) / 2),
          out = (k % 2 ? W : L) / 2 + 1.2,
          half = (k % 2 ? L : W) * 0.4;
        for (const u of [-half, half])
          if (floors[i] - at(x + c * out - s * u, y + s * out + c * u) > HIGH) cell.high[i] |= 1 << k;
      }
    }
  for (const l of cell.roads) {
    sides.push(null);
    if (!l.g || l.h || l.c > 5.5) continue;
    // how high the land lies seven metres beside the asphalt, before the road was cut into it
    const n = l.x.length;
    const left = new Float32Array(n),
      right = new Float32Array(n);
    sides[sides.length - 1] = [left, right];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1),
        b = Math.min(n - 1, i + 1),
        dx = l.x[b] - l.x[a],
        dy = l.y[b] - l.y[a],
        d = Math.hypot(dx, dy) || 1,
        u = (-dy / d) * (l.w / 2 + 7),
        v = (dx / d) * (l.w / 2 + 7);
      left[i] = at(l.x[i] + u, l.y[i] + v);
      right[i] = at(l.x[i] - u, l.y[i] - v);
    }
  }
  const { cover, sea, high, beach } = cell;
  return { cover, sea, high, ...(beach && { beach }), sides };
}
