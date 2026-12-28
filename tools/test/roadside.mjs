// node tools/test/roadside.mjs [folder with map/] [lon,lat ...] : lays out the roadside of real map tiles and checks that nothing stands on
// a road or in a house, that all kinds have models, and that two runs give the same. With DUMP=file it writes what it found, as JSON
import { trodden, WALKED } from '../../js/traffic/isles.js';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { geo } from '../../js/land/frame.js';
import { mapIndex, has, mapTile } from '../../js/land/mapfiles.js';
import { furnish } from '../../js/th/roadside/rules.js';
import { survey } from '../../js/th/roadside/terrain.js';
import * as land from '../../js/land/height.js';
import { KINDS, present, PAVE } from '../../js/th/roadside/catalog.js';
import { MODELS } from '../../js/th/roadside/models/index.js';
import { STANDS, EARLY } from '../../js/th/roadside/stands.js';
import { GOODS } from '../../js/th/roadside/goods.js';
import { shapes } from '../../js/th/roadside/solids.js';
import { Streets } from '../../js/th/houses/rules.js';
import { Ground } from '../../js/th/roadside/ground.js';

const NAMES = KINDS.map((k) => k.name),
  ROW = 16;
for (const k of KINDS) assert(MODELS[k.name], 'no model: ' + k.name);
for (const [k, s] of Object.entries(STANDS)) {
  assert(KINDS.some((q) => q.name === k), 'stand without a model: ' + k); // prettier-ignore
  assert(GOODS[s.goods]?.length, 'nothing to sell: ' + k);
  assert(s.boards.length, 'no board: ' + k);
  // whoever minds it: with their feet on the ground, or on a seat that does not push them off (0.3: half a person, js/th/folk/mind.js)
  const { boxes } = shapes(NAMES, [NAMES.indexOf(k)], Float32Array.from([0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ROW);
  for (let i = 0; i < boxes.length; i += 7) {
    const [x, z, , l, w, low] = boxes.slice(i, i + 6),
      room = s.sit ? 0.3 : 0;
    if (low > 1.9) continue; // a roof
    assert(Math.abs(s.keeper[0] - x) > l + room || Math.abs(s.keeper[1] - z) > w + room, 'the keeper is in the way of: ' + k);
  }
}
// the morning's trade is over before the day's begins at the same spot, whatever minutes each stand makes of its hours (stalls.js), and takes as much room
for (const [day, early] of Object.entries(EARLY)) {
  assert(STANDS[early].open[1] <= STANDS[day].open[0] && STANDS[early].boards.length, early);
  const [a, b] = [day, early].map((k) => shapes(NAMES, [NAMES.indexOf(k)], Float32Array.from([0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ROW));
  assert.deepEqual([...a.boxes], [...b.boxes], early);
}
// nothing at the kerb reaches over the edge of a place made by hand, where its wall may stand
{
  const g = new Ground(40, null, (x) => x > 5);
  assert(!g.free(4.6, 0, 0.6) && g.free(4.2, 0, 0.6), 'over the edge of a plot');
}
// a town: walls or wire round an empty plot between two houses, behind the pavement, with a way in; and nothing that belongs on a highway
{
  const N = 640,
    row = Array.from({ length: 9 }, (_, i) => [-240 + i * 60, 24, 14, 10, 0, 7, 1]),
    boxes = Float32Array.from([...row, ...row.map((b) => [b[0], -24, ...b.slice(2)])].flat()),
    road = { x: [-300, 0, 120, 200], y: [0, 0, 0, 60], w: 8, c: 3, f: 0, g: null, h: null, name: null },
    kinds = {};
  let found = 0;
  for (let i = 0; i < 6; i++) {
    const o = furnish({ mid: [30000 + i * 1250, 90000], half: N / 2, old: false, month: 1, roads: [road], next: [], boxes, cover: new Uint8Array(64).fill(6), points: [], trees: [], floors: null, sea: null, homes: 2000, schools: [], bars: [], walls: [], beach: [], fronts: new Int32Array(18).fill(-1) }); // prettier-ignore
    o.K.forEach((k, q) => {
      const name = KINDS[k].name;
      kinds[name] = (kinds[name] || 0) + 1;
      if (!/^wall(Block|Iron)$/.test(name) || o.rows[q * 16] > 110) return;
      found++;
      assert(Math.abs(o.rows[q * 16 + 2]) > 4 + PAVE[3], 'a wall on the pavement');
    });
  }
  assert(found > 10, 'no walls round empty plots');
  // a bridge that crosses this street without any height is a roadway: no wall on it (one stood across the motorway to Pattaya). High up it may
  const over = (h) => ({ x: [-30, -30], y: [-300, 300], w: 24, c: 0, f: 22, g: [0, 0], h: [h, h], name: null }),
    onIt = [0, 6].map((high) => {
      let n = 0;
      for (let i = 0; i < 6; i++) {
        const o = furnish({ mid: [30000 + i * 1250, 90000], half: N / 2, old: false, month: 1, roads: [road, over(high)], next: [], boxes, cover: new Uint8Array(64).fill(6), points: [], trees: [], floors: null, sea: null, homes: 2000, schools: [], bars: [], walls: [], beach: [], fronts: new Int32Array(18).fill(-1) }); // prettier-ignore;
        o.K.forEach((k, q) => (n += /^(wall(Block|Iron)|fencePost)$/.test(KINDS[k].name) && Math.abs(o.rows[q * 16] + 30) < 11));
      }
      return n;
    });
  assert(onIt[0] === 0, `${onIt[0]} pieces of wall on a roadway`);
  assert(onIt[1] > 0, 'nor below a high bridge: then this test sees nothing');
  assert(!kinds.guide, 'guide posts on a pavement');
  assert(kinds.telBox || kinds.bench, 'nothing on the bare stretches of a pavement');
}
// the yard of a school ends two metres from the street, but before its gate
{
  const g = new Ground(40, null, null);
  g.road(-39, 15, 39, 15, 3);
  g.yard(0, 0, Math.PI / 2, 15, true, new Streets([{ x: [-39, 39], y: [15, 15], w: 6, c: 4 }]));
  assert(!g.free(8, 5, 0.4) && g.free(8, 10.4, 0.2) && !g.free(0, 10.4, 0.2) && g.free(18, 5, 0.4), 'the yard of a school');
}
// hours: from five to eight, and from the evening to the next morning
assert(present([5, 8], 0.5, 6) && !present([5, 8], 0.5, 4.9) && !present([5, 8], 0.5, 8.1));
assert(present([15, 29], 0.5, 23) && present([15, 29], 0.5, 3) && !present([15, 29], 0.5, 10));
assert(present([5, 8], 0, 4.8) && !present([5, 8], 1, 5.2), 'not all at once');
const args = process.argv.slice(2),
  root = args[0] && !args[0].includes(',') ? args.shift() : new URL('../../th', import.meta.url).pathname;
// addresses of tiles are file: URLs here, and as mere text they are no paths
globalThis.fetch = async (url) => new Response(await readFile(String(url).startsWith('file:') ? new URL(url) : url));
await mapIndex(root + '/map/');
const S = 1250,
  places = args.length ? args.map((a) => a.split(',').map(Number)) : [[98.98, 18.79], [98.36, 7.95], [98.9, 18.95], [100.62, 14.1]]; // prettier-ignore
// the cells of a tile as the page hands them to the rules, on level ground
function cells(T, a, b) {
  const out = [];
  let i = 0,
    r = 0,
    v = 0,
    q = 0;
  for (let k = 0; k < 16; k++) {
    const c = T.c[k],
      boxes = [],
      roads = [];
    for (let n = c[0] + c[1] + c[2]; n--; i++)
      boxes.push(
        (T.bx[i] / 65535 - 0.5) * S,
        (T.by[i] / 65535 - 0.5) * S,
        T.bl[i] / 50,
        T.bw[i] / 50,
        (T.ba[i] / 65535) * Math.PI,
        T.bh[i] / 20,
        T.bk[i] & 15,
      );
    const points = [];
    for (let e = q + (c[8] || 0); q < e; q++) points.push([(T.sx[q] / 65535 - 0.5) * S, (T.sy[q] / 65535 - 0.5) * S, T.sk[q]]);
    for (let n = c[5]; n--; r++) {
      const m = T.rn[r],
        x = [],
        y = [];
      for (let j = 0; j < m; j++, v++) (x.push(T.rx[v] / 10), y.push(T.ry[v] / 10));
      if (m > 1)
        roads.push({
          x,
          y,
          w: T.rw[r] / 10,
          c: T.rc[r],
          f: T.rf[r],
          g: null,
          h: T.rf[r] & 4 ? x.map(() => 6) : null,
          name: T.rq[r] ? T.names[T.rq[r] - 1] : null,
        });
    }
    out.push({
      mid: [-25500 + a * 5000 + ((k % 4) + 0.5) * S, -30000 + b * 5000 + ((k >> 2) + 0.5) * S],
      half: S / 2,
      roads,
      points,
      boxes: Float32Array.from(boxes),
      schools: boxes.flatMap((v, i) =>
        i % 7 === 6 && v === 2 && boxes[i - 4] > 2.6 * boxes[i - 3] ? [boxes[i - 6], boxes[i - 5]] : [],
      ),
      cover: null,
    });
  }
  return out;
}
const total = {},
  dump = [];
let most = 0,
  spared = 0,
  shored = false;
for (const [lon, lat] of places) {
  const [a, b] = geo(lon, lat).map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000));
  if (!has(a, b)) {
    console.log(lon, lat, 'no map tile', a, b);
    continue;
  }
  const T = await mapTile(a, b);
  let n = 0,
    stalls = 0,
    signs = 0;
  for (const cell of cells(T, a, b)) {
    const t = performance.now(),
      o = furnish(cell);
    most = Math.max(most, performance.now() - t);
    assert.deepEqual(furnish(cell).rows, o.rows, 'not the same twice');
    assert.equal(o.rows.length, o.K.length * 16);
    assert(o.rows.every(Number.isFinite), 'a number is missing');
    const g = new Ground(cell.half, null);
    for (const l of cell.roads)
      if (!l.h && !(l.f & 32)) for (let k = 1; k < l.x.length; k++) g.road(l.x[k - 1], l.y[k - 1], l.x[k], l.y[k], l.w / 2 - 0.8);
    const may =
      /^(kerb|jersey|drain|manhole|walkway|festoon|festoonOut|pennants|fairArch|gate|bridgeRail|bougain|topiary|hedge|railEnd|tubeLight|lamp|banner|oil|puddle|litter)/;
    let bad = 0;
    for (let i = 0; i < o.K.length; i++) {
      const name = KINDS[o.K[i]].name,
        on = g.look(o.rows[i * 16], -o.rows[i * 16 + 2]);
      total[name] = (total[name] || 0) + 1;
      if (!may.test(name) && on > 0 && on & 1) bad++;
    }
    assert(bad <= o.K.length * 0.002, `${bad} things on the road in ${cell.mid}`);
    for (const s of o.stalls) assert(STANDS[s.kind]);
    if (!cell.old) {
      // the same streets on an island without cars: nothing with a motor or for drivers, and stands and signs still know their things
      const f = furnish({ ...cell, mid: [-190400, -664400] }),
        kind = (r) => KINDS[f.K[r]].name;
      for (const k of f.K) assert(!/^(pickup|fruitTruck|caneTruck|tractor|carport|scooter|winStand|sign[RWSGB]|signal|pump)/.test(KINDS[k].name), 'on an island without cars: ' + KINDS[k].name); // prettier-ignore
      for (const s of f.stalls) assert.equal(kind(s.row), s.kind);
      for (const s of f.signs) assert(s.row < f.K.length);
      assert(f.lampOf.length * 4 === f.lamps.length && f.lampOf.every((i) => i < f.stalls.length));
      spared += o.K.length - f.K.length;
    }
    if (!cell.old && cell.boxes.length > 700 && !shored) {
      // the same village by the sea: nets, traps and squid, and none without it
      const n = 26,
        sea = { n, step: (S + 1100) / n, a: new Uint8Array(n * n).map((_, i) => (i % n < 14 ? 1 : 0)) },
        f = furnish({ ...cell, sea }),
        fish = (o) => [...o.K].filter((k) => /^(net|crab|squidL|squidR|iceB|boatUp)/.test(KINDS[k].name)).length;
      assert.equal(fish(o), 0);
      assert(fish(f) > 5, 'nothing of fishing by the sea');
      assert.deepEqual(furnish({ ...cell, sea }).rows, f.rows, 'not the same twice');
      console.log('by the sea', fish(f), 'things of fishermen');
      // three of its houses are bars on the beach: 1.5 m round their steps nothing of ours stands, and no nets within 30 m
      const about = (o, i) => {
        const [x, y, L, w, a] = cell.boxes.subarray(i * 7, i * 7 + 5),
          c = Math.cos(a),
          s = Math.sin(a);
        return [...o.K].map((k, j) => {
          const u = o.rows[j * 16] - x,
            v = -o.rows[j * 16 + 2] - y;
          return { name: KINDS[k].name, far: Math.hypot(u, v), off: Math.max(Math.abs(u * c + v * s) - L / 2, Math.abs(v * c - u * s) - w / 2) };
        });
      };
      const steps = (q) => /^(crab|net|stools|tables|cart|pots|aboard|bin|scooter)/.test(q.name) && q.off < 1.5,
        nets = (q) => /^(net|crab|squidL|squidR|iceB)/.test(q.name) && q.far < 29,
        bars = [];
      for (let i = 0; i < cell.boxes.length / 7 && bars.length < 3; i++) {
        const l = about(f, i);
        if (l.some(steps) && l.some(nets)) bars.push(i);
      }
      assert.equal(bars.length, 3);
      const b = furnish({ ...cell, sea, bars });
      for (const i of bars) assert.deepEqual(about(b, i).filter((q) => steps(q) || nets(q)), []); // prettier-ignore
      shored = true;
    }
    n += o.K.length;
    stalls += o.stalls.length;
    signs += o.signs.length;
    if (process.env.DUMP)
      dump.push({
        mid: cell.mid,
        roads: cell.roads,
        boxes: [...cell.boxes],
        K: [...o.K].map((k) => KINDS[k].name),
        rows: [...o.rows],
        wires: o.wires,
        signs: o.signs,
      });
  }
  console.log(`${lon}, ${lat}: tile ${a}_${b}: ${n} things, ${stalls} stands, ${signs} signs`);
}
assert(spared > 0, 'nothing was taken out where there are no cars');
console.log('longest cell', most.toFixed(0), 'ms');
if (process.env.LIST) console.log(Object.entries(total).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')); // prettier-ignore
if (process.env.DUMP) await writeFile(process.env.DUMP, JSON.stringify(dump));
{
  // lanes on an island without cars are narrow and flagged; streets on the mainland, bridges and big roads come back untouched
  const lane = (c, f, ox, oy, h = null) => ({ x: [0, 9], y: [0, 0], h, w: 5.6, c, f, ox, oy });
  const a = trodden(lane(5, 0, -190400, -664400)),
    b = trodden(lane(6, 72, -190400, -664400));
  assert(a.w === 3.4 && a.f === WALKED && b.w === 1.8 && b.f === (72 | WALKED));
  for (const l of [lane(5, 0, 0, 0), lane(3, 0, -190400, -664400), lane(5, 4, -190400, -664400, [5, 5])]) assert.equal(trodden(l), l);
}
{
  // what lies in a cell comes from the tiles of the country, not from what a page happens to have loaded: this edge of a village on Ko Lipe was once sea
  const cell = { mid: [-131125, -801875], boxes: new Float32Array([-292.97, -605.47, 9, 9, 0, 4, 1]), roads: [] };
  if (has(...cell.mid.map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000)))) {
    await survey(cell);
    assert(land.keep.far === false, 'the sheet of the whole country in the worker of the roadside');
    assert.equal(cell.cover[8], 6); // a house stands there
    assert(![0, 9].includes(cell.cover[9]) && ![0, 9].includes(cell.cover[40]));
    assert(cell.sea.a.includes(1) && cell.sea.a.includes(0));
    // two bars on the beach: lamps on the sand along the upper edge, never close together, and none where there are no bars
    assert(!cell.beach);
    const beach = { mid: [-132375, -803125], boxes: new Float32Array(0), roads: [], bars: [0, 1] };
    await survey(beach);
    assert(beach.beach.length > 3, 'no lamps on the beach');
    beach.beach.forEach(([x, y], i) => {
      assert.equal(land.kind(beach.mid[0] + x, beach.mid[1] + y), 8);
      for (const [u, v] of beach.beach.slice(0, i)) assert(Math.hypot(u - x, v - y) >= 20);
    });
  } else console.log('no map of Ko Lipe here');
}
console.log('roadside ok');
