// Off the page: reads the lines, works out their timetables and builds the shapes. Asked by index.js: { id, what, ... } -> { id, ... }
import { readLines } from './lines.js';
import { CARS } from './cars.js';
import { bus } from './bus.js';
import { BOATS, pier, slip } from './boats.js';
import { LIFT } from './elevator.js';
import { Voyage } from './water.js';
import { AIRCRAFT } from './planes.js';
import { readAir } from './air.js';
import { pieces } from './field.js';
import { stretch, tie } from './way.js';
import { GATES, crossing } from './gates.js';
import { SNACKS } from './snacks.js';
import { CABIN } from './cabin.js';
import { partings } from './points.js';
import { COACH } from './coach.js';
import { COOL } from './cool.js';
import { ready, knot } from './grade.js';
import { asked } from '../../land/hire.js';
import { STATIC } from './places.js';
import { hall } from './halls.js';
import { iron } from './iron.js';
const files = new URL('./data/', import.meta.url);
const read = (name) =>
  fetch(new URL(name, files)).then((r) => {
    if (!r.ok) throw new Error(name + ' ' + r.status);
    return r.arrayBuffer();
  });
const MODELS = { bus: { make: bus }, ...CARS, ...BOATS, ...AIRCRAFT, ...GATES, ...SNACKS, ...CABIN, ...COACH, ...COOL, ...LIFT },
  PLACES = { ...STATIC, pier, slip, crossing, hall, iron };
let all = null;
const lines = () => (all ??= readLines(read).then((L) => new Map(L.map((l) => [l.id, l]))));
let fields = null;
const field = (id) =>
  (fields ??= read('air.json').then((b) => readAir(JSON.parse(new TextDecoder().decode(b))))).then((F) =>
    F.find((f) => f.id === id),
  );
const pack = (S) => {
  const a = S.arrays();
  return [
    { ...a, at: S.at, seats: S.seats, beds: S.beds, half: S.half, extra: S.extra, solid: S.solid, lamps: S.lamps },
    [a.position, a.normal, a.aC, a.aK, a.aS, a.index].map((q) => q.buffer),
  ];
};
const letters = (table) => (words, style) =>
  table[style + '|' + words] ?? (console.warn('transit: not on the sheet:', words), [0, 0, 0.01, 0.01, 1]);
// heights along a stretch, from the page: rails every STEP metres from `from`, the land at three places across
const along = (q, k, n) => (s) => {
  const x = Math.max(0, Math.min(n - 1.001, (s - q.from) / q.step)),
    i = Math.floor(x);
  return k[i] + (k[i + 1] - k[i]) * (x - i);
};
const does = {
  async line({ line }) {
    const l = await (await lines()).get(line).load(read),
      { E, N, s, h } = l.course,
      plan = { ...l.plan, meets: l.plan.meets.map((m) => ({ ...m, station: m.station ? m.station.i : null })) };
    plan.tables = plan.tables.map((t) => ({
      ...t,
      stops: t.stops.map((q) => ({ ...q, station: q.station ? q.station.i : null })),
    }));
    return [{ E, N, s, h, plan, grid: l.course.grid || l.course.index() }, []];
  },
  // is there a road where a hollow would be dug? A map that does not come counts as one: then the ground stays as it is
  async roads({ at }) {
    const m = await import('../../land/mapfiles.js'),
      { besetBy } = await import('./roads.js');
    await m.mapIndex(new URL('../../../th/map/', import.meta.url).href);
    return [await Promise.all(at.map((q) => besetBy(...q).catch(() => true))), []];
  },
  // heights of the land under a line at its knots, see grade.js
  async grade({ line, from, to }) {
    const l = await (await lines()).get(line).load(read),
      knots = Array.from({ length: to - from }, (_, i) => from + i),
      at = async (i, H) => (await ready(l, i, H), knot(l, i, H)),
      out = Float32Array.from(await asked(knots, at, () => import('../../land/height.js')));
    return [out, [out.buffer]];
  },
  async water() {
    const { routes } = JSON.parse(new TextDecoder().decode(await read('water.json')));
    return [routes.map((d) => [d, new Voyage(d).pack()]), []];
  },
  async airways({ field: id }) {
    return [(await field(id)).pack(), []];
  },
  // piece number n of what lies on the ground there; h: heights of the field, if the page had to find them
  async ground({ field: id, n, h }) {
    const f = await field(id);
    f.h = h;
    f.pieces ??= pieces(f);
    return pack(f.pieces[n].make());
  },
  async car({ name, lod, table }) {
    if (!MODELS[name]) throw new Error('no model ' + name);
    return pack(MODELS[name].make(lod, letters(table)));
  },
  async tie() {
    return pack(tie());
  },
  async way({ line, a, b, heights: q, streams }) {
    const l = await (await lines()).get(line).load(read);
    // the lines it parts from
    for (const [s0, s1, o] of partings(l)) if (s1 > a && s0 < b) await o.load(read);
    const n = q.top.length,
      top = along(q, q.top, n),
      land = q.land.map((k) => along(q, k, n)),
      w = stretch(l, a, b, top, (s, left) => land[left > 20 ? 4 : left < -20 ? 3 : left > 2 ? 2 : left < -2 ? 0 : 1](s), streams),
      ties = new Float64Array(w.ties),
      [m, t] = pack(w.shape);
    return [{ ...m, E: w.E, N: w.N, h: w.h, ties }, [...t, ties.buffer]];
  },
  async place({ name, how, table }) {
    return pack(PLACES[name](how, letters(table)));
  },
};
onmessage = async ({ data }) => {
  try {
    const [m, t] = await does[data.what](data);
    postMessage({ id: data.id, ok: m }, t);
  } catch (e) {
    postMessage({ id: data.id, error: String(e.stack || e) });
  }
};
