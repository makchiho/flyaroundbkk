// The places modelled by hand, the elevated railway and the walkways as something to stand on: every drawn shape passes by here before its
// corners go to the graphics card (hooks.shape in js/engine.js) and is read by soup.js, a slice at a time.
import { hooks, jobs, later } from '../hooks.js';
import { O } from '../land/frame.js';
import * as solid from './solid.js';
import { Soup, blocks } from './soup.js';
import { M } from '../build.js';
import { K } from '../rail/shade.js';
import { H } from '../hero/solid.js';
import * as hero from '../hero/ground.js';
const set = (...a) => new Set(a),
  // by the attribute that names the material of a corner: how to read it, and what is soft
  READ = {
    aM: {
      soft: set(M.leaf, M.lamp, H.water, H.leaves, H.cloth, H.neon, H.led, H.wire, H.fan),
      metal: set(H.steel, H.sheet, H.grille),
      wood: set(H.deck),
      grass: set(H.bed),
    },
    aK: { soft: set(K.lamp, K.sheet), metal: set(K.steel, K.step, K.comb, K.roof) },
  },
  // names of shapes that are only light, water or air
  AIR = /sunbeam|ripple|fountain|names|glow|water|crowd|sky|rain|dust|smoke|turf|far$/;
export const stat = { shapes: 0, tris: 0, walls: 0, floors: 0, waiting: 0, list: [] };
let number = 0;
// g: the geometry; flat: ground, only its level faces count
function shape(g, name = '', { flat = false } = {}) {
  const P = g.attributes.position;
  if (g.isInstancedBufferGeometry || !P?.array?.length || P.isInterleavedBufferAttribute || P.itemSize !== 3 || AIR.test(name))
    return;
  if (!(P.array instanceof Float32Array) || P.count < 3) return;
  const id = 'shape ' + ++number,
    { aM, aK } = g.attributes;
  let kinds = null,
    names = {};
  if (aM?.array && aM.itemSize === 1) ((kinds = aM.array.slice()), (names = READ.aM));
  else if (aK?.array && aK.itemSize === 4 && aK.array instanceof Uint8Array) {
    kinds = new Uint8Array(P.count);
    // the third says what moves: doors, steps, trains
    for (let i = 0; i < kinds.length; i++) kinds[i] = aK.array[i * 4 + 2] ? K.lamp : aK.array[i * 4];
    names = READ.aK;
  }
  // the shape hands its corners over when it is uploaded, which can be before its turn comes
  const soup = new Soup(P.array.slice(), g.index?.array?.slice() ?? null, kinds, names, flat);
  let gone = false;
  g.addEventListener('dispose', () => {
    gone = true;
    solid.remove(id);
  });
  stat.waiting++;
  const work = () => {
    if (gone) return void stat.waiting--;
    if (!soup.run(3000)) return void jobs.unshift({ f: work, of });
    const s = soup.done();
    stat.waiting--;
    stat.shapes++;
    stat.tris += soup.n;
    if (!s) return;
    stat.walls += s.walls.length / 6;
    stat.floors += s.floors.length / 9;
    stat.list.push([name || '?', soup.n, s.walls.length / 6, s.floors.length / 9, s.box.map(Math.round).join(' ')]);
    solid.add(id, { ...s, x: -O.x, z: -O.z }); // in Bangkok's metres, wherever the scene is measured from
  };
  // it belongs to the place that is being built, so that far ones wait
  later(work);
  const { of } = jobs.at(-1);
}
hooks.shape.push(shape);
// Copies of one model in a place made by hand: columns, statues, stalls, small chedis
let sets = 0;
hooks.copies.push((g, rows) => {
  const { position: p, aM } = g.attributes;
  if (!(p?.array instanceof Float32Array) || p.itemSize !== 3 || p.count > 40000) return;
  const id = 'copies ' + ++sets,
    // the corners may be gone when the turn comes
    P = p.array.slice(),
    I = g.index?.array?.slice(),
    m = aM?.itemSize === 1 ? aM.array.slice() : null;
  later(() => {
    const b = blocks(P, I, m, READ.aM.soft);
    stat.list.push(['copies', p.count, b.length, rows.length / 12]);
    solid.many(id, rows, b, [0, 0]);
  });
});
// street furniture and what stands on roofs
const numbers = new WeakMap();
let kinds = 0;
hooks.props.push((props, key, rows, frame) => {
  if (!props.stands) return;
  let n = numbers.get(props);
  if (!n) numbers.set(props, (n = { id: 'props ' + ++kinds + ' ', blocks: null }));
  if (!rows) return solid.remove(n.id + key);
  if (!n.blocks) {
    const { position: P, aM } = props.g.attributes;
    if (!P.array?.length || P.count > 20000) return;
    n.blocks = blocks(P.array, props.g.index?.array, aM?.array, READ.aM.soft);
    stat.list.push(['prop', P.count, n.blocks.length, rows.length / 12, props.range]);
  }
  solid.many(n.id + key, rows, n.blocks, frame);
});
// the measured ground of the district round Siam: kerbs, squares, the humps of its canal bridges
solid.layers.push((x, z) => {
  if (!hooks.groundY || !hero.inArea(x, -z)) return null;
  const up = hero.isRaised(x, z);
  return { y: hero.groundY(x, z), kind: up ? 'concrete' : 'asphalt' };
});
