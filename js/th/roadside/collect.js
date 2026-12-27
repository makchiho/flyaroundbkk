// Gathers what the rules (rules.js) want to know about a cell from what the page has: roads, houses, walls, and how the land lies.
import { S, GX, GY } from '../../engine.js';
import { boxes } from '../../props.js';
import { read, S1, S2 } from '../houses/rules.js';
import { land } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { clock } from '../../play/online/clock.js';
const SEA = 26; // squares along the side of the map of the sea
const HIGH = 0.6; // metres of foundation at which nobody drives up to the door any more
const COVER = 32; // squares along the side of a cell
// rest(): waits for the next frame if this one has had its share; false when the cell is gone
export async function collect(cell, D, rest) {
  let cx, cy;
  const centre = () => ((cx = GX + (cell.cx + 0.5) * S), (cy = GY + (cell.cy + 0.5) * S)),
    // the scene may be measured from another point by the time we go on
    on = async () => (await rest()) && (centre(), true);
  centre();
  const move = [],
    keep = (a) => (move.push(a.buffer), a),
    B = [],
    W = [];
  const T = []; // schools
  const bars = []; // those on the sand, open on all sides: numbers of boxes
  const Y = []; // how high its floor lies above the sea
  const F = []; // which of its four sides look on a street, one bit each, and the style of the house << 4; -1: not known
  for (const b of boxes(cell, D))
    if (b.base < 3) {
      const h = read(D.b[b.i * 4 + 3]);
      if (h.k === 2 && h.st === S2.SCHOOL && h.typed) T.push(b.x - cx, -b.z - cy);
      if (h.k === 1 && h.st === S1.BAR) bars.push(B.length / 7);
      B.push(b.x - cx, -b.z - cy, b.L, b.W, b.ang, b.H, b.kind & 15);
      F.push(h.fronts >= 0 ? h.fronts | (h.st << 4) : -1);
      Y.push(b.y);
    }
  // which of the four sides stand on a foundation higher than a step or three, one bit each in the order of forecourt.js
  const G = new Uint8Array(F.length);
  if (cell.wild && D.ag)
    for (let i = 0; i < G.length; i++) {
      if (!(await on())) return null;
      const [x, y, L, W, t, , kind] = B.slice(i * 7, i * 7 + 7);
      if (kind !== 0 && kind !== 2 && kind !== 5) continue;
      for (let k = 0; k < 4; k++) {
        const c = Math.cos(t + (k * Math.PI) / 2),
          s = Math.sin(t + (k * Math.PI) / 2),
          out = (k % 2 ? W : L) / 2 + 1.2,
          half = (k % 2 ? L : W) * 0.4;
        for (const u of [-half, half])
          if (Y[i] - land.at(cx + x + c * out - s * u, -(cy + y + s * out + c * u)) > HIGH) G[i] |= 1 << k;
      }
    }
  // outlines come as walls of four corners each, then the corners of the roof
  if (D.poly) {
    const { n, p } = D.poly;
    for (let v = 0; v < n.length / 3; v++) {
      if (n[v * 3 + 1] > 0.5) continue;
      W.push(p[v * 3], -p[v * 3 + 2], p[(v + 2) * 3], -p[(v + 2) * 3 + 2]);
      v += 3;
    }
  }
  const roads = [];
  for (const L of [...(D.cars || []), ...(D.lanes || [])]) {
    if (!(await on())) return null;
    const o = { x: L.x, y: L.y, w: L.w, c: L.c, f: L.f, g: L.g || null, h: L.h || null, name: L.name || null },
      n = L.x.length;
    roads.push(o);
    if (!L.g || L.h || L.c > 5.5) continue;
    // how high the land lies seven metres beside the asphalt, before the road was cut into it
    o.left = keep(new Float32Array(n));
    o.right = keep(new Float32Array(n));
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1),
        b = Math.min(n - 1, i + 1),
        dx = L.x[b] - L.x[a],
        dy = L.y[b] - L.y[a],
        l = Math.hypot(dx, dy) || 1,
        u = (-dy / l) * (L.w / 2 + 7),
        v = (dx / l) * (L.w / 2 + 7);
      o.left[i] = land.at(cx + L.x[i] + u, -(cy + L.y[i] + v));
      o.right[i] = land.at(cx + L.x[i] - u, -(cy + L.y[i] - v));
    }
  }
  // where the trees of the map stand: four numbers a tree, the first two are x and y from the south-west corner
  const trees = new Float32Array(D.t ? D.t.length / 2 : 0);
  for (let i = 0; i < trees.length; i += 2) {
    trees[i] = (D.t[i * 2] / 65535 - 0.5) * S;
    trees[i + 1] = (D.t[i * 2 + 1] / 65535 - 0.5) * S;
  }
  let cover = null,
    sea = null;
  if (cell.wild) {
    cover = keep(new Uint8Array(COVER * COVER));
    for (let j = 0; j < COVER; j++) {
      if (!(await on())) return null;
      for (let i = 0; i < COVER; i++)
        cover[j * COVER + i] = land.kind(cx + ((i + 0.5) / COVER - 0.5) * S, -(cy + ((j + 0.5) / COVER - 0.5) * S));
    }
    // the open sea, here and half a kilometre round
    sea = { n: SEA, step: (S + 1100) / SEA, a: keep(new Uint8Array(SEA * SEA)) };
    for (let j = 0; j < SEA; j++) {
      if (!(await on())) return null;
      for (let i = 0; i < SEA; i++) {
        const y = land.water(cx + (i + 0.5 - SEA / 2) * sea.step, -(cy + (j + 0.5 - SEA / 2) * sea.step));
        sea.a[j * SEA + i] = y !== null && y < 0.8 ? 1 : 0;
      }
    }
  }
  return {
    cell: {
      mid: [Math.round(cx + O.x), Math.round(cy - O.z)],
      half: S / 2,
      old: !cell.wild,
      month: clock.date().month,
      roads,
      next: cell.wild ? D.beside || [] : [],
      boxes: keep(Float32Array.from(B)),
      floors: D.ag ? Y : null,
      fronts: F,
      high: keep(G),
      homes: (D.b?.length || 0) / 4, // (an empty shore has none)
      schools: T,
      bars,
      walls: keep(Float32Array.from(W)),
      cover,
      sea,
      trees: keep(trees),
      points: D.points || [],
    },
    move,
  };
}
