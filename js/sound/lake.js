// Cheow Lan lake (js/th/cheow-lan) by ear: water that gurgles and knocks under the planks of the rafts, gibbons that answer each other from wall to
// wall in the first hours, a long-tail that is started behind the island before the visitors are up, and the two boats that take them round the
// rocks (water.js). All by the clock, so the same for everybody.
//   early(t, hour)     the boat behind the island: { x, z, rpm, load, speed } in metres of the place, or null
//   new Lake(desk)     .look(ear, p, t, hour)   twice a second; p: js/th/index.js standing.get('cheow-lan'), or undefined
//                      .shift()                 the scene has a new origin
import { dice } from '../play/online/clock.js';
import { strikes } from './standing.js';
const { floor, hypot, max, min } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const TURN = 210, // seconds from one start behind the island to the next
  GONE = 150, // that long until it is out of hearing
  AWAY = [-112, 236], // where it lies, and which way it leaves
  COURSE = [-0.94, -0.34],
  FAMILIES = [[300, 190, 250], [205, 215, -520]]; // prettier-ignore
export function early(t, hour) {
  const s = t - floor(t / TURN) * TURN;
  if (hour < 5.5 || hour > 6.45 || s > GONE) return null;
  // it coughs and dies, is pulled again and catches; stands and warms, backs out, and goes
  const off = s < 2 || (s > 3.4 && s < 6.5),
    go = ss(26, 48, s),
    way = 8.5 * (max(0, s - 26) - 11 * ss(26, 48, s));
  return {
    x: AWAY[0] + COURSE[0] * max(0, way),
    z: AWAY[1] + COURSE[1] * max(0, way),
    rpm: off ? 0 : s < 6.5 ? 380 : 820 + 700 * ss(6.5, 7.2, s) * (1 - ss(7.6, 9.5, s)) + 1750 * go,
    load: off ? 0 : 0.2 + 0.5 * go,
    speed: 8.5 * go,
    ref: 42, // over still water in cold air one hears it across the lake
    gain: 1 - ss(GONE - 15, GONE, s),
  };
}
export class Lake {
  constructor(desk) {
    Object.assign(this, { desk, boats: new Map(), under: null, was: 0, water: null, rafts: null });
  }
  // waking: somebody has just woken, and the minute has its own order (waking.js)
  look(ear, p, t, hour, waking = false) {
    this.waking = waking && this.under;
    const from = this.was,
      [X, Z] = p?.at ? p.toScene(0, 0) : [1e9, 0];
    this.was = t;
    if (hypot(X - ear.x, Z - ear.z) > 1500 || ear.y > p.y0 + 500) return this.shift();
    if (!this.water) {
      this.water = {};
      import('../th/cheow-lan/water.js').then((m) => (this.water = m)).catch((e) => console.error('lake', e.message));
      import('../th/cheow-lan/place.js').then(
        ({ at }) => (this.rafts = Array.from({ length: 23 }, (_, i) => at(-41 + i * 4, 0))),
      );
    }
    const list = (this.water.touring?.(t, hour) ?? []).map((q, i) => [
        'tour ' + i,
        { ...q, rpm: 900 + 230 * q.speed, load: 0.15 + 0.06 * q.speed },
      ]),
      first = !waking && early(t, hour);
    if (first) list.push(['early', first]);
    this.sail(list, p);
    this.rock(ear, p, t, from);
    // the families sing by turns, and one answers the other
    if (!waking && t - from < 3 && hour > 5.6 && hour < 9.2)
      for (const n of strikes(417, 52, from, t))
        FAMILIES.forEach(([x, y, z], i) => {
          const [a, b] = p.toScene(x, z);
          if (i === n % 2 || dice(417, n, 2) < 0.6)
            this.desk.shot('gibbon', {
              x: a,
              y: p.y0 + y,
              z: b,
              k: n + i,
              gain: 1.3,
              delay: i === n % 2 ? 0 : 7 + 5 * dice(417, n, 3),
              patience: 4,
            });
        });
  }
  sail(list, p) {
    const now = new Set(list.map(([id]) => id));
    for (const [id, m] of this.boats) if (!now.has(id)) (m.stop(1.5), this.boats.delete(id));
    for (const [id, q] of list) {
      const [x, z] = p.toScene(q.x, q.z),
        at = { x, y: p.y0 + 0.6, z };
      if (!this.boats.has(id))
        this.boats.set(id, new this.desk.Motor('longtail', { ...at, ref: q.ref ?? 20, reach: 1200, own: false }));
      this.boats.get(id).set({ ...at, rpm: q.rpm, load: q.load, speed: q.speed, gain: q.gain ?? 1, surface: 'water' });
    }
  }
  // under the planks: the lake works in the drums and the bamboo that carry them
  rock(ear, p, t, from) {
    let best = null;
    const all = (this.rafts ?? []).map(([x, z]) => p.toScene(x, z));
    for (const [x, z] of all) {
      const d = hypot(x - ear.x, z - ear.z);
      if (d < 45 && !(best?.d < d)) best = { d, x, z };
    }
    if (!best) return (this.under = void this.under?.stop(1.5));
    const y = p.y0;
    this.under ??= new this.desk.Loop('raft.under', { x: best.x, y, z: best.z, gain: 1, rise: 1 });
    // right above it one hears it from below, not from a point
    // (for whoever has just woken it steps back when the first call comes over the lake)
    this.under.set({ x: best.x, y, z: best.z, gain: this.waking ? 0.5 : 1 });
    if (t - from < 3)
      for (const n of strikes(733, 5, from, t)) {
        const near = all.filter(([x, z]) => hypot(x - ear.x, z - ear.z) < 22),
          [x, z] = near[floor(dice(733, n, 4) * near.length)] ?? [best.x, best.z];
        this.desk.shot('raft.creak', {
          x: x + 3 * dice(733, n, 5) - 1.5,
          y: y + 0.2,
          z,
          k: n,
          gain: 0.5 + 0.5 * dice(733, n, 6),
          vary: 0.2,
        });
      }
  }
  shift() {
    for (const m of this.boats.values()) m.stop(0.1);
    this.boats.clear();
    this.under = void this.under?.stop(0.1);
  }
}
