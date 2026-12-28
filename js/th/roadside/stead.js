// The street furniture that Bangkok's hand-made districts have placed, drawn with the models of this folder, which hold at arm's length.
// js/hero/furniture.js and whoever else puts rows into its kinds need not know: instead(name) answers set() and drop() as they expect.
import { Color } from 'three';
import * as pile from './pile.js';
import * as solid from '../../play/solid.js';
import * as stalls from './stalls.js';
import { shapes, lift } from './solids.js';
import { KINDS } from './catalog.js';
import { STANDS, boardFor } from './stands.js';
import { CLOTH, BLOOM } from './colours.js';
import { rnd } from './form.js';
const { ROW } = pile,
  NAMES = KINDS.map((k) => k.name),
  // what the eight sorts of cart sell there -> ours
  CARTS = ['cartBalls', 'cartFruit', 'cartGrill', 'cartGrill', 'cartNoodle', 'cartRoti', 'cartDrinks', 'cartDrinks'],
  cart = (put, r) => put(CARTS[r[7] % 8], 0, 0, 0, { col: CLOTH, stand: true });
// Left as they were, since next to pictures of the old ones they were the poorer: tables (theirs have parasols), benches, scooters (theirs
// carry boxes and helmets), taxi ranks.
// name there -> what to put: put(kind, x, z, turn, more), in the metres of the thing that was meant
const TURN = {
  lamp: (put) => put('lamp', 0, 0, 0),
  pole: (put, r) => put('pole', 0, 0, 0, { lean: 0.012, size: 1, v: r[7] }),
  poleKit: null,
  trafo: (put) => put('trafo', 0, 0, 0),
  tubeLight: (put) => put('tubeLight', 0, 0, 0),
  bin: (put) => put('bin', 0, 0, 0, { col: [0x2f8f5c, 0x2f8f5c, 0xf2c21c, 0x2f6ea8] }),
  planter: (put, r) => put('planter', 0, 0, 0, { col: BLOOM, size: r[4] }),
  crates: (put) => put('crates', 0, 0, 0, { col: CLOTH }),
  cart,
  cartN: cart,
  cartF: cart,
  cartKit: null,
  cartNKit: null,
  cartFKit: null,
  aboard: (put, r) => put('aboard', 0, 0, 0, { v: r[7] * 3 + Math.floor(r[11] * 3) }),
  hydrant: (put) => put('hydrant', 0, 0, 0),
};
/** js/hero/furniture.js tells what it draws itself: kinds: name -> Props (js/props.js), for sets.js */
export const theirs = { kinds: null, field: null, with: [] };
const paint = new Color();
export function instead(name) {
  if (!(name in TURN)) return null;
  const make = TURN[name],
    cells = new Map(),
    drop = (key) => {
      const id = '@' + name + ' ' + key;
      cells.delete(key);
      pile.drop(id);
      stalls.drop(id);
      solid.remove(id);
    };
  return {
    cells,
    drop,
    // rows as in js/props.js: x, y, z, yaw, three sizes, sort, colour, seed
    set(key, rows) {
      const id = '@' + name + ' ' + key,
        K = [],
        R = [],
        stands = [];
      cells.set(key, rows);
      if (!make) return;
      for (let i = 0; i + 11 < rows.length; i += 12) {
        const r = rows.subarray(i, i + 12),
          D = rnd(r[0] * 1.7 + r[2] * 3.1 + 9000),
          c = Math.cos(r[3]),
          s = Math.sin(r[3]);
        make((kind, x, z, turn, { col = null, size = 1, v = 0, lean = 0, stand = false } = {}) => {
          paint.set(col ? D.pick(col) : 0xffffff);
          if (stand && STANDS[kind]) {
            v = boardFor(kind, D);
            stands.push({ row: K.length, kind, seed: Math.floor(D() * 1e6) });
          }
          K.push(NAMES.indexOf(kind));
          R.push(r[0] + x * c + z * s, r[1], r[2] - x * s + z * c, r[3] + turn, size, lean ? -size : size, size, v);
          R.push(paint.r, paint.g, paint.b, r[11], lean ? D.in(-lean, lean) : 0, lean ? D.in(-lean, lean) : 0, 0, 0);
        }, r);
      }
      lay(id, K, R, stands);
    },
  };
}
/** things of the catalogue at places of their own: K their numbers there, R rows as in pile.js, stands as stalls.js takes them */
export function lay(id, K, R, stands) {
  const kinds = Uint16Array.from(K),
    o = Float32Array.from(R);
  pile.set(id, { kinds, rows: o });
  const flat = Float32Array.from(kinds, (_, i) => o[i * ROW + 1]);
  solid.add(id, lift(shapes(NAMES, kinds, o, ROW), 0, 0, flat));
  if (stands.length) stalls.set(id, stands, o);
}
