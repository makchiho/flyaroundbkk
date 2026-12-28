// Gathers what the rules (rules.js) want to know about a cell from what the page has: roads, houses and walls. How the land lies there terrain.js adds.
import { S, GX, GY } from '../../engine.js';
import { boxes } from '../../props.js';
import { read, S1, S2 } from '../houses/rules.js';
import { O } from '../../land/frame.js';
import { clock } from '../../play/online/clock.js';
// rest(): waits for the next frame if this one has had its share; false when the cell is gone
// around: the cells of the page, key -> D. Bangkok's old tiles keep a street in one cell however far it runs into the next
const BESIDE = 30;
function reaching(cell, around) {
  const out = [];
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const D = (i || j) && around.get(cell.cx + i + '_' + (cell.cy + j));
      for (const L of (D && D.cars) || []) {
        if (L.h) continue; // overhead
        const x = L.x.map((v) => v + i * S),
          y = L.y.map((v) => v + j * S),
          far = S / 2 + BESIDE;
        if (Math.min(...x) < far && Math.max(...x) > -far && Math.min(...y) < far && Math.max(...y) > -far)
          out.push({ x, y, w: L.w, c: L.c, f: L.f, g: null, h: null, name: null });
      }
    }
  return out;
}
export async function collect(cell, D, rest, around) {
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
    roads.push({ x: L.x, y: L.y, w: L.w, c: L.c, f: L.f, g: L.g || null, h: L.h || null, name: L.name || null });
  }
  // where the trees of the map stand: four numbers a tree, the first two are x and y from the south-west corner
  const trees = new Float32Array(D.t ? D.t.length / 2 : 0);
  for (let i = 0; i < trees.length; i += 2) {
    trees[i] = (D.t[i * 2] / 65535 - 0.5) * S;
    trees[i + 1] = (D.t[i * 2 + 1] / 65535 - 0.5) * S;
  }
  return {
    cell: {
      mid: [Math.round(cx + O.x), Math.round(cy - O.z)],
      half: S / 2,
      old: !cell.wild,
      month: clock.date().month,
      roads,
      next: cell.wild ? D.beside || [] : reaching(cell, around),
      boxes: keep(Float32Array.from(B)),
      floors: D.ag ? Y : null,
      fronts: F,
      homes: (D.b?.length || 0) / 4, // (an empty shore has none)
      schools: T,
      bars,
      walls: keep(Float32Array.from(W)),
      cover: null,
      sea: null,
      trees: keep(trees),
      points: D.points || [],
    },
    move,
  };
}
