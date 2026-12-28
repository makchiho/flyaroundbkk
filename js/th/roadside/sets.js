// The furniture of Bangkok's hand-made districts comes in sets (js/hero/streetmodels.js): five scooters in one piece, two tables with their stools and
// a parasol. When a car runs into one it is taken away and the same things stand there one by one, as copies of this folder's models: those that are
// hit fly off (loose.js), the others stay where they are. When all of them are back, and nobody looks, the set is one again.
//
//   near(x, z, r, f)       f({ name, props, key, a, i, x, y, z, yaw, box }) for every set within r metres
//   apart(set)             -> { id, K, R } the single things as pile.js knows them, or null: their models are not here yet
//   together(id)
import * as pile from './pile.js';
import * as solid from '../../play/solid.js';
import { blocksOf } from '../../play/places.js';
import { GX, GY, S } from '../../engine.js';
import { O } from '../../land/frame.js';
import { lay, theirs } from './stead.js';
import { KINDS } from './catalog.js';
import { Color } from 'three';
const { ROW } = pile,
  NAMES = KINDS.map((k) => k.name),
  AWAY = 1000,
  tint = (hex) => new Color(hex).toArray(),
  RED = tint(0xc8281e),
  BLUE = tint(0x1f5fae),
  GOLD = tint(0xd8a21a),
  GREEN = tint(0x1c8a50),
  WHITE = [1, 1, 1],
  COATS = [0xb81c1c, 0x1d2022, 0, 0x2257a6, 0x2f8f5c].map((c) => c && tint(c)),
  RANK = [0x1d2022, 0xb81c1c, 0x2257a6, 0x1d2022].map(tint);
const STOOLS = [[-1.62, 0.1, RED], [-1.6, -0.17, RED], [-0.27, 0.12, BLUE], [-0.3, -0.18, RED], [0.18, 0.14, GOLD], [0.2, -0.16, BLUE], [1.52, 0.12, RED], [1.5, -0.18, GREEN]]; // prettier-ignore
// name -> box: [middle x, z, half length, half width] in its own metres, close: the small fittings drawn apart, put(p, row): p(kind, x, z, turn, colour, v)
const SETS = {
  scooters: {
    box: [-0.04, 0, 1.95, 0.95],
    close: 'scootersKit',
    heavy: true,
    put(p, r) {
      for (let i = 0; i < 5; i++)
        p(i === 3 ? 'scooterBox' : i === 1 ? 'scooterBasket' : 'scooter', -1.6 + i * 0.78, 0, Math.PI / 2 + 0.12 * Math.sin(i * 9), COATS[i] || r.subarray(8, 11)); // prettier-ignore
    },
  },
  rank: {
    box: [0.35, 0.15, 2.8, 1.1],
    high: [2.4, 0.3, 1.5, 1.5],
    close: 'rankKit',
    heavy: true,
    put(p) {
      for (let i = 0; i < 4; i++)
        p(i === 2 ? 'scooterBasket' : 'scooter', -2 + i * 0.85, 0.35, Math.PI / 2 + 0.1 * Math.sin(i * 5), RANK[i]);
      p('bench', 2.4, -0.2, 0, WHITE);
      p('umbrella', 2.4, 0.3, 0, tint(0xd8641a));
    },
  },
  stools: {
    box: [0, 0.45, 2.1, 0.6],
    high: [-0.05, 0.45, 1.6, 1.6], // the parasol, for whoever is taller than 1.7 m
    close: 'stoolsKit',
    put(p, r) {
      p('tableBare', -0.95, 0.45, 0, WHITE);
      p('tableBare', 0.85, 0.45, 0, WHITE);
      for (const [x, z, c] of STOOLS) p('stool', x, z + 0.45, 0, c);
      p('umbrella', -0.05, 0.45, 0, r.subarray(8, 11));
      p('stools', 1.95, 0.35, 0, RED);
    },
  },
  shrub: { box: [0, 0, 0.5, 0.5], put: (p) => p('planter', 0, 0, 0, tint(0xd86a8a)) },
  cone: { box: [1.3, 0, 1.5, 0.2], put: (p) => [0, 1.3, 2.6].forEach((x) => p('cone', x, 0, 0, WHITE)) },
  bench: { box: [0, 0, 0.9, 0.25], put: (p) => p('bench', 0, 0, 0, WHITE) },
  bollard: { box: [0, 0, 0.07, 0.07], put: (p) => p('bollard', 0, 0, 0, WHITE) },
  sign: { box: [0, 0, 0.06, 0.06], put: (p, r) => p('signRound', 0, 0, -Math.PI / 2, WHITE, r[7]) },
};
/** those that have come apart: id -> { list: the rows that are hidden, x, z: in the country, turned as the scene is } */
export const broken = new Map();
export function near(x, z, r, f) {
  if (!theirs.kinds) return;
  for (const name in SETS) {
    const props = theirs.kinds[name];
    if (!props?.frame) continue; // drawn by stead.js already
    for (const [key, a] of props.cells) {
      const [cx, cy] = key.split('_').map(Number);
      if (Math.abs(GX + (cx + 0.5) * S - x) > S / 2 + 60 + r || Math.abs(GY + (cy + 0.5) * S + z) > S / 2 + 60 + r) continue;
      const frame = props.frame.get(key),
        dx = frame[0] - O.x,
        dz = frame[1] - O.z;
      for (let i = 0; i < a.length; i += 12)
        if (Math.abs(a[i] + dx - x) < r && Math.abs(a[i + 2] + dz - z) < r && a[i + 1] > -AWAY / 2) {
          const yaw = a[i + 3],
            c = Math.cos(yaw),
            s = Math.sin(yaw),
            X = a[i] + dx,
            Z = a[i + 2] + dz,
            { box, high, heavy = false } = SETS[name],
            turned = ([u, w, hl, hw]) => [X + u * c + w * s, Z - u * s + w * c, c, s, hl, hw];
          f({ name, props, key, a, i, x: X, y: a[i + 1], z: Z, r: Math.hypot(box[0], box[1]) + Math.hypot(box[2], box[3]) + 0.5, heavy, box: turned(box), high: high && turned(high) }); // prettier-ignore
        }
    }
  }
}
/** Are the models here that it falls apart into? They are asked for if not */
const parts = {};
export function ready(name) {
  if (!parts[name]) {
    const all = new Set();
    SETS[name].put((kind) => all.add(kind), new Float32Array(12));
    parts[name] = [...all];
  }
  return parts[name].map((k) => pile.ready(k)).every(Boolean);
}
const hide = ({ props, a, i }, off) => {
  a[i + 1] += off ? -AWAY : AWAY;
  props.at = null;
};
export function apart(set) {
  if (!ready(set.name)) return null;
  const { name, props, key, a, i } = set,
    id = '@set ' + name + ' ' + key + ' ' + i,
    r = a.subarray(i, i + 12),
    c = Math.cos(r[3]),
    s = Math.sin(r[3]),
    K = [],
    R = [];
  SETS[name].put((kind, x, z, turn, col, v = 0) => {
    K.push(NAMES.indexOf(kind));
    R.push(set.x + x * r[4] * c + z * r[6] * s, r[1], set.z - x * r[4] * s + z * r[6] * c, r[3] + turn, r[4], r[5], r[6], v, ...col, (r[11] + K.length * 0.37) % 1, 0, 0, 0, 0); // prettier-ignore
  }, r);
  // what one ran into goes with it
  const mid = (blocksOf(props) || []).map(([u, w]) => [set.x + u * r[4] * c + w * r[6] * s, set.z - u * r[4] * s + w * r[6] * c]);
  solid.gone(id, mid);
  const kit = theirs.kinds[SETS[name].close],
    b = kit?.cells.get(key),
    fits = b && b[i] === a[i] && b[i + 2] === a[i + 2] && b[i + 1] > -AWAY / 2;
  const it = { list: [{ props, a, i }, ...(fits ? [{ props: kit, a: b, i }] : [])], x: set.x + O.x, z: set.z + O.z };
  for (const q of it.list) hide(q, true);
  broken.set(id, it);
  lay(id, K, R, []);
  return { id, K, R: Float32Array.from(R) };
}
export function together(id) {
  const it = broken.get(id);
  if (!it) return;
  broken.delete(id);
  pile.drop(id);
  solid.remove(id);
  solid.gone(id, null);
  for (const q of it.list) hide(q, false);
}
