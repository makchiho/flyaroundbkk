// The places modelled by hand, the elevated railway and the walkways as something to stand on: every drawn shape passes by here before its
// corners go to the graphics card (hooks.shape in js/engine.js) and is read by soup.js, a slice at a time.
import { list } from '../th/list.js';
import { site } from '../th/site.js';
import { hooks, jobs, unseen } from '../hooks.js';
import { O, home } from '../land/frame.js';
import * as solid from './solid.js';
import arun from '../lm/arun/clear.js';
import palace from '../lm/palace/clear.js';
import pho from '../lm/pho/clear.js';
import { Soup, pack, blocksSoon } from './soup.js';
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
    aK: { step: set(K.step), soft: set(K.lamp, K.sheet), metal: set(K.steel, K.step, K.comb, K.roof) },
  },
  // names of shapes that are only light, water or air
  // (the lawn and the lane of Lumphini run on over its lakes, which are cut out only where it is drawn: one would walk on the water)
  AIR = /\b(sunbeams?|ripples?|fountains?|names|glow|water|crowds?|sky|rain|dust|smoke|turf|lumphini ground|lumphini lane)\b/;
// what stands in for a place seen from afar only gives its ground: its gates are often closed. The near one follows in time
const FAR = /\bfar\b/;
export const stat = { shapes: 0, tris: 0, walls: 0, floors: 0, waiting: 0, list: [] };
let number = 0;
// Many places are there twice, a plain one for the distance and a fine one, and only show one of them: that is the one that counts
const seen = []; // { id, mesh, put, box, on }
let since = 0;
export function update(x, z) {
  if (++since < 12) return;
  since = 0;
  const X = x + O.x,
    Z = z + O.z;
  for (const s of seen) {
    const [x0, , z0, x1, , z1] = s.box;
    if (Math.max(x0 - X, X - x1, z0 - Z, Z - z1) > 120 || s.mesh.visible === s.on) continue;
    s.on = !s.on;
    if (s.on) s.put();
    else solid.remove(s.id);
  }
}
// g: the geometry; flat: ground, only its level faces count
function shape(g, name = '', { flat = false, mesh = null } = {}) {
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
  const soup = new Soup(P.array.slice(), g.index?.array?.slice() ?? null, kinds, names, flat || FAR.test(name));
  let gone = false;
  const watch = (g) =>
    g.addEventListener('dispose', () => {
      if (g.heir) return watch(g.heir); // only packed better, see thin() in js/engine.js
      gone = true;
      solid.remove(id);
      const i = seen.findIndex((s) => s.id === id);
      if (i >= 0) seen.splice(i, 1);
    });
  watch(g);
  stat.waiting++;
  const work = () => {
    if (gone) return void stat.waiting--;
    // reading it, putting it together and handing it over are jobs of their own: a temple took 16 ms and more in one picture
    const next = (f) => jobs.unshift({ f, of });
    if (!soup.run()) return void next(work);
    next(finish);
  };
  const finish = () => {
    if (gone) return void stat.waiting--;
    const s = soup.done();
    stat.shapes++;
    stat.tris += soup.n;
    if (s) jobs.unshift({ f: () => hand(s), of });
    else stat.waiting--;
  };
  const hand = (s) => {
    stat.waiting--;
    if (gone) return;
    stat.walls += s.walls.length / 6;
    stat.floors += s.floors.length / 9;
    stat.list.push([name || '?', soup.n, s.walls.length / 6, s.floors.length / 9, s.box.map(Math.round).join(' ')]);
    s = pack(s);
    const put = () => solid.add(id, { ...s, x: -O.x, z: -O.z }); // in Bangkok's metres, wherever the scene is measured from
    put();
    if (mesh) seen.push({ id, mesh, put, box: s.box, on: true });
  };
  // it belongs to the place that is being built, so that far ones wait
  const { of } = unseen(work);
}
hooks.shape.push(shape);
// runs a generator a step a job
function soon(steps, then) {
  let of = null;
  const go = () => {
    const { done, value } = steps.next();
    if (done) then(value);
    else jobs.unshift({ f: go, of });
  };
  ({ of } = unseen(go));
}
for (const foot of [arun, palace, pho].flat()) {
  const [X, Y] = [0, 1].map((k) => foot.map((p) => p[k]));
  solid.holy.push([Math.min(...X), -Math.max(...Y), Math.max(...X), -Math.min(...Y)]);
}
// and of the temples of the country, as far as what they level and clear reaches
for (const p of list) {
  if (!/\b(Wat|Phra That|Pathom Chedi|chedis|Buddha|Phanom Rung|Phimai|Prang|Sanctuary)\b/.test(p.name)) continue;
  const at = site(p),
    all = [...(p.pads || []), ...(p.clear || []).map((c) => ({ poly: c.poly || c }))].flatMap(
      ({ poly, x = 0, z = 0, r, w = 2 * r, d = 2 * r }) =>
        poly ? poly : [-1, 1].flatMap((i) => [-1, 1].map((j) => [x + (i * w) / 2, z + (j * d) / 2])),
    ),
    P = all.map(([x, z]) => at.toCountry(x, z)),
    [X, Y] = [0, 1].map((k) => P.map((q) => q[k]));
  if (P.length) solid.holy.push([Math.min(...X), -Math.max(...Y), Math.max(...X), -Math.min(...Y)]);
}
// Copies of one model in a place made by hand: columns, statues, stalls, small chedis
let sets = 0;
const named = new Map(); // of the copies that have a name: their blocks
hooks.copies.push((g, rows, name) => {
  if (name === 'temple')
    for (let k = 0; k < rows.length; k += 12) solid.holy.push([rows[k] - 22, rows[k + 2] - 22, rows[k] + 22, rows[k + 2] + 22]);
  const { position: p, aM } = g.attributes;
  if (!(p?.array instanceof Float32Array) || p.itemSize !== 3 || p.count > 40000) return;
  const id = 'copies ' + ++sets,
    // the corners may be gone when the turn comes
    P = p.array.slice(),
    I = g.index?.array?.slice(),
    m = aM?.itemSize === 1 ? aM.array.slice() : null;
  soon(blocksSoon(P, I, m, READ.aM.soft), (b) => {
    stat.list.push(['copies', p.count, b.length, rows.length / 12]);
    if (name) named.set(name, b);
    solid.many(id, rows, b, [0, 0]);
  });
});
// street furniture and what stands on roofs
const known = new WeakMap(); // props -> { id, blocks, laid: key -> [rows, frame] until the blocks are known }
let kinds = 0;
hooks.props.push((props, key, rows, frame) => {
  if (!props.stands) return;
  let n = known.get(props);
  if (!n) {
    n = { id: 'props ' + ++kinds + ' ', blocks: null, laid: new Map() };
    known.set(props, n);
    const { position: P, aM } = props.g.attributes;
    if (P.array?.length && P.count < 20000)
      soon(blocksSoon(P.array.slice(), props.g.index?.array?.slice(), aM?.array?.slice(), READ.aM.soft), (b) => {
        n.blocks = b;
        stat.list.push(['prop', P.count, b.length, n.laid.size, props.range]);
        for (const [k, [r, f]] of n.laid) solid.many(n.id + k, r, b, f);
        n.laid.clear();
      });
  }
  if (!rows) {
    n.laid.delete(key);
    solid.remove(n.id + key);
  } else if (n.blocks) solid.many(n.id + key, rows, n.blocks, frame);
  else n.laid.set(key, [rows, frame]);
});
/** the boxes that one meets of a kind of street furniture, or of copies with a name, in its own metres (soup.js) */
export const blocksOf = (props) => (typeof props === 'string' ? named.get(props) : known.get(props)?.blocks);
/** Is the ground round Siam there, if x, z lies on it? It answers before its kerbs are drawn, and calls everything asphalt until then */
export const measured = (x, z) => hero.built || !home() || !hero.inArea(x, -z);
// the measured ground of the district round Siam: kerbs, squares, the humps of its canal bridges
const measure = { y: 0, kind: '' }; // the same one every time: nobody keeps it
solid.layers.push((x, z) => {
  if (!hooks.groundY || !home() || !hero.inArea(x, -z)) return null;
  const up = hero.isRaised(x, z);
  measure.y = hero.groundY(x, z);
  measure.kind = up ? 'concrete' : 'asphalt';
  return measure;
});
