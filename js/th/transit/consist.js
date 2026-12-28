// What a train is made of: a pure function of its number, so that it looks the same to everybody. Runs in Node.
import { dice } from '../../play/online/clock.js';
import { CARS } from './cars.js';
import { livery as L } from './kinds.js';
const num = (id) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
const cache = new Map();
// how long the goods trains of a line may be: where one waits for the train that comes against it, a main road close to the end of the station stays free
function goods(line) {
  if (line.goods) return line.goods;
  let most = Infinity;
  for (const T of line.plan?.tables ?? [])
    if (T.id === 'freight')
      for (const q of T.stops)
        for (const [s, , w, rank] of line.cross ?? []) {
          const d = Math.abs(s - q.s) - w / 2 - 4;
          if (rank >= 3 && d > 90) most = Math.min(most, 2 * d);
        }
  return line.plan ? (line.goods = most) : most;
}
/** -> { cars: [{ name, livery, turned, seed, at }], len }: at: metres of the car's middle ahead of the middle of the train */
export function consist(line, kind, no, way) {
  // a train that turns back at the end of its line stays the same train
  const back = line.plan?.back;
  if (back) no = ((no % back) + back) % back;
  const key = line.id + no + (way > 0 ? '+' : '-');
  let c = cache.get(key);
  if (c) return c;
  const r = (i) => dice(num(line.id), no, back ? 1 : way + 1, i),
    list = [],
    put = (name, livery, turned = false, n = 1) => {
      for (let i = 0; i < n; i++) list.push({ name, livery, turned: turned === 'any' ? r(40 + list.length) < 0.5 : turned });
    },
    engine = () =>
      r(1) < 0.45
        ? put('oldEngine', r(2) < 0.6 ? L.red : L.yellow)
        : put('engine', [L.red, L.grey, L.green][Math.floor(r(2) * 3)]),
    ordinary = () => (r(50 + list.length) < 0.62 ? L.red : L.cream);
  if (kind === 'special') {
    put('engine', r(2) < 0.5 ? L.purple : L.grey);
    put('van', L.purple);
    put('sleeper', L.purple, 'any', 8);
  } else if (kind === 'rapid') {
    engine();
    for (let i = 0; i < 4; i++) put(r(10 + i) < 0.6 ? 'third' : 'thirdB', ordinary(), 'any');
    put('sleeper', L.purple, 'any', 3);
    put('van', L.cream);
  } else if (kind === 'ordinary') {
    engine();
    const n = 5 + Math.floor(r(3) * 3);
    for (let i = 0; i < n; i++) put(r(10 + i) < 0.75 ? 'third' : 'thirdB', ordinary(), 'any');
    if (r(4) < 0.4) put('van', L.red);
  } else if (kind === 'excursion') {
    // an engine at either end, for it goes back as it came
    const e = r(1) < 0.5 ? L.red : L.grey;
    put('engine', e);
    put('third', L.cream, false, 4);
    put('third', L.cream, true, 4);
    put('engine', e, true);
  } else if (kind === 'railcar' || kind === 'local') {
    const colour = kind === 'local' ? (r(2) < 0.5 ? L.red : L.yellow) : r(2) < 0.6 ? L.steel : L.yellow,
      units = kind === 'railcar' && r(3) < 0.4 ? 2 : 1;
    for (let i = 0; i < units; i++) {
      put('railcar', colour);
      put('trailer', colour);
      if (kind === 'railcar' && units === 1) put('trailer', colour, true);
      put('railcar', colour, true);
    }
  } else if (kind === 'freight') {
    engine();
    const what = r(3),
      n = 14 + Math.floor(r(4) * 6),
      paint = [L.rust, L.jade, L.sky, L.coral, L.steel, L.green, L.yellow, L.night, L.grey];
    for (let i = 0; i < n; i++) {
      if (what < 0.3) put('tank', r(5) < 0.5 ? L.grey : L.steel);
      else if (what < 0.5) put('hopper', L.rust);
      else put(r(60 + i) < 0.6 ? 'long' : 'pair', paint[Math.floor(r(90 + i) * paint.length)]);
    }
  } else {
    // some of the first line's carry one colour, as painted advertisements do
    const paint = { bts: r(1) < 0.68 ? L.metro : [L.metroSea, L.metroSun, L.metroLeaf][Math.floor(r(2) * 3)], mrt: line.id === 'purple' ? L.tubeViolet : L.tube, arl: L.flyer, mono: line.id === 'pink' ? L.rose : L.bee }, // prettier-ignore
      city = paint[line.kind],
      [end, mid] = line.kind === 'mono' ? ['mono', 'monoMid'] : ['metro', 'metroMid'];
    put(end, city);
    put(mid, city, false, line.kind === 'mrt' ? 1 : 2);
    put(end, city, true);
  }
  let len = 0;
  for (const q of list) len += CARS[q.name].pitch;
  if (kind === 'freight') while (len > goods(line)) len -= CARS[list.pop().name].pitch;
  let at = len / 2;
  list.forEach((q, i) => {
    const p = CARS[q.name].pitch / 2;
    q.at = at - p;
    q.seed = r(200 + (back && way < 0 ? list.length - 1 - i : i));
    at -= 2 * p;
  });
  if (cache.size > 400) cache.clear();
  cache.set(key, (c = { cars: list, len }));
  return c;
}
