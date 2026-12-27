// The ground behind and beside a country house, where the lane does not reach: what a household keeps there. The side towards the road belongs
// to js/th/houses/yard.js and to life.js.
import { dice, from } from './lines.js';
import { BLOOM, PAINT } from './colours.js';
import { fence } from './country.js';
// length along the wall, depth away from it, how far its middle stands from the wall at least
const ROOM = {
    carport: [5.8, 3.3, 2.3],
    washLine: [4.9, 1, 1.7],
    bananas: [2.2, 2, 2.6],
    hens: [2.2, 2, 1.8],
    firewood: [2.4, 0.9, 0.65],
    jars: [1.7, 0.8, 0.6],
    laundry: [2, 0.9, 0.9],
    potsHerbs: [1.6, 0.6, 0.5],
    jugs: [1.8, 0.7, 0.6],
    spirit: [1.4, 1.4, 3.2],
    scooter: [2, 0.8, 0.8],
    rainJars: [5, 1.7, 1.05],
    tractor: [4.8, 1.5, 1.6],
    straw: [3.4, 2.1, 2],
    riceDry: [6.4, 2.3, 1.9],
  },
  // what goes together
  HABITS = [
    ['carport', 'jars', 'bananas', 'hens', 'washLine'],
    ['firewood', 'hens', 'jars', 'bananas', 'bananas'],
    ['washLine', 'potsHerbs', 'jars', 'spirit', 'bananas'],
    ['carport', 'laundry', 'potsHerbs', 'spirit'],
    ['bananas', 'firewood', 'washLine', 'hens'],
    ['jars', 'jugs', 'scooter', 'laundry'],
  ];
// what farmers have besides, and how often; the north and the plain keep less rain in jars than Isan
const FARM = { isan: [0.6, 0.26, 0.24, 0.22], north: [0.16, 0.2, 0.12, 0.16], centre: [0.2, 0.16, 0.1, 0.14] },
  GEAR = ['rainJars', 'tractor', 'straw', 'riceDry'],
  HARVEST = [11, 12, 1, 4, 5],
  ENGINES = [0xc8321e, 0xc8321e, 0xe07a1c, 0x2f6ea8, 0xd8a01c];
// the order of the walls in the map: along the length and back, then across
const FACE = [0, 3, 1, 2];
export function yards(C, boxes, fronts) {
  const share = !C.town ? 1 : C.houses < 2200 ? 0.45 : 0; // of the houses that farm
  const { ground: g, put } = C;
  // empty, level with nothing in the way: the plan is in whole metres, so its corners and middle are asked
  const room = (x, y, a, l, w) => {
    for (const u of [-l / 2, -l / 4, 0, l / 4, l / 2])
      for (const v of [-w / 2, 0, w / 2]) {
        const [px, py] = from(x, y, a, u, v),
          k = g.look(px, py);
        if (k < 0 || k & 3 || g.trunk(px, py) || g.wet(px, py) || g.shut?.(px, py) || !g.alone(px, py, 0.3)) return false;
      }
    return true;
  };
  for (let b = 0; b < boxes.length; b += 7) {
    const [x, y, L, W, t, , kind] = boxes.subarray ? boxes.subarray(b, b + 7) : boxes.slice(b, b + 7);
    if (kind !== 1 || L * W < 24 || L * W > 420) continue;
    const D = dice(C.ME + x, C.MN + y, 83);
    if (D.is(0.12)) continue; // swept bare
    // the four walls, and the one people come in by, as js/th/houses/plot.js finds it: a front, the nearest to its street; without one the wall
    // with the most room before it
    const sides = [0, 1, 2, 3].map((i) => {
      const n = t + (i * Math.PI) / 2,
        out = (i % 2 ? W : L) / 2,
        c = Math.cos(n),
        s = Math.sin(n);
      let road = 60,
        free = 30;
      const long = i % 2 ? L : W;
      for (let d = 1; d < 30; d++) {
        if (road === 60 && g.look(x + c * (out + d), y + s * (out + d)) & 1) road = d;
        for (const u of [-0.35, 0, 0.35])
          if (d < free && g.look(x + c * (out + d) - s * u * long, y + s * (out + d) + c * u * long) & 2) free = d;
      }
      const front = fronts[b / 7] >= 0 ? (fronts[b / 7] >> FACE[i]) & 1 : 1;
      return { c, s, out, long, a: Math.atan2(c, -s), good: (front ? 100 - road : free) + Math.min(long, 20) * 0.02 };
    });
    const door = sides.reduce((m, q) => (q.long > 2.2 && q.good > m.good ? q : m), { good: -1 }),
      back = sides.filter((q) => q !== door),
      habit = HABITS[Math.floor(D() * HABITS.length)];
    if (!back.length) continue;
    const gear = GEAR.filter((k, i) => D.is(share * (FARM[C.where]?.[i] || 0)) && (k !== 'riceDry' || HARVEST.includes(C.month)));
    if (!C.town && door.good > 0) {
      const kerb = 100 - Math.floor(door.good);
      fence(C, x + door.c * door.out, y + door.s * door.out, door.a, door.long, kerb, D);
    }
    for (const name of [...gear, ...habit]) {
      if (!gear.includes(name) && !D.is(gear.length ? 0.6 : 0.8)) continue;
      const [l, w, off] = ROOM[name],
        first = Math.floor(D() * back.length),
        slide = D.in(-0.5, 0.5),
        more = D.in(0, 0.8);
      for (let k = 0; k < back.length; k++) {
        const q = back[(first + k) % back.length],
          d = q.out + off + (off > 1 ? more : 0),
          u = slide * Math.max(0, q.long - l * 0.6),
          px = x + q.c * d - q.s * u,
          py = y + q.s * d + q.c * u;
        if (!room(px, py, q.a, l, w)) continue;
        const n = Math.max(1, Math.round(l / 1.6));
        for (let i = 0; i < n; i++) g.take(...from(px, py, q.a, ((i + 0.5) / n - 0.5) * l, 0), w / 2);
        put(name, px, py, q.a + (off > 1 ? D.in(-0.12, 0.12) : 0), {
          size: name === 'bananas' ? D.in(0.85, 1.25) : D.in(0.94, 1.05),
          col: name === 'tractor' ? D.pick(ENGINES) : name === 'scooter' ? D.pick(PAINT) : D.pick(BLOOM),
        });
        if (name === 'carport' && D.is(0.72))
          put('pickup', px, py, q.a + (D.is(0.5) ? Math.PI : 0), { col: D.pick(PAINT), size: 0.98 });
        break;
      }
    }
  }
}
