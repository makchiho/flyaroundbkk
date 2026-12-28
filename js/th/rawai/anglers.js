// Along the rails of the pier people fish from first light until late, under its lamps at night. The rods nod with the swell; every few minutes
// one bends, the line comes in, and something silver goes over the rail into the bucket. When and whose follows from the clock: the same for all.
import { country } from '../andaman-life.js';
const { sin, cos, abs, hypot, PI, min, max, floor } = Math;
let G, folk; // the weather of the page, its people
const HOURS = [5.4, 23.2];
const RAIL = 2.2; // metres from the middle of the pier to its rail
const WIDE = 4.38; // and under the roof half way along
// metres along the pier, which side (1: to the left of those who walk out), who, the colour of the rod; then where they go when it rains, metres
// from the middle of that roof and to the side: two fish on there, the others wait and talk
const PLACES = [
  [20.5, -1, 'fisher', 0x8a2a24, [-3.2, 1.7]],
  [29, 1, 'elder', 0x2a2a2c, [-3.1, 0.7]],
  [44, -1, 'local', 0x1e4a78, [0.6, 2.2]],
  [47.5, -1, 'local', 0x2a2a2c, [1.6, 2.1]],
  [96, 1, 'fisher', 0x2a2a2c, [-1.2, -2.2]],
  [121, 1, 'elder', 0x8a2a24, [-0.2, -2.1]],
  [150, -1, 'local', 0x1e4a78, [3.6, -1.5]],
  [203, 1, 'fisher', 0x2a2a2c, [2.95, -1, 'fishes']],
  [262, 1, 'local', 0x2a2a2c, [2.95, 1, 'fishes']],
  // after school a child counts the fish of the first of them
  [21.9, -1, 'school', null, [-2.2, 1.6], [14.8, 19.6]],
];
const LONG = 2.8,
  HAND = 1.05,
  ROUND = 170; // the rod, how high it is held, seconds between two catches of the same rod
const ease = (a, b, t) => { const k = min(1, max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }; // prettier-ignore
/** what a rod does at second t: its slope in degrees, how much it bends, metres of line, and whether a fish hangs on it */
export function haul(t, i, most = 90) {
  const q = (((t + i * 61.8) % ROUND) + ROUND) % ROUND, idle = 27 + 1.6 * sin(t * 0.8 + i * 2) + 0.7 * sin(t * 1.9 + i); // prettier-ignore
  const far = 5.35; // from the tip down into the sea
  // most: how high it may go, under a roof
  if (q > 15) return { up: idle, line: far, fish: 0 };
  const bite = ease(0, 0.6, q) - ease(1.4, 2.2, q), raise = ease(1.4, 6.5, q), over = ease(9, 10.5, q), back = ease(11.5, 14.5, q); // prettier-ignore
  return {
    up: min(
      most,
      idle - bite * (9 + 4 * sin(t * 19)) + (raise * 32 + over * 26) * (1 - back) + (q < 9 ? raise * 1.5 * sin(t * 11) : 0),
    ),
    line: far + 1.6 * raise * (1 - back) - (raise * 4.9 + over * 0.1) * (1 - back),
    fish: q > 1.6 && q < 10.6 ? 1 : 0,
  };
}
/** on(s, e): a spot of the pier, e metres to the side; ang: its turn; deck: how high it lies; roof: where the middle of the roof lies */
export function anglers(P, on, ang, deck, roof) {
  // all rods: one for each of them, and two that stand ready under the roof: [metres along, side, colour, how far out the rail is]
  const RODS = [
    ...PLACES.filter((q) => q[3] !== null).map(([s, e, , c]) => [s, e, c, RAIL]),
    [roof + 2.95, -1, 0x1e4a78, WIDE],
    [roof + 2.95, 1, 0x8a2a24, WIDE],
  ];
  const own = PLACES.filter((q) => q[3] !== null).length;
  P.here?.(() => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    import('./acts.js');
    import('../../engine.js').then((m) => (G = m.G));
    import('../folk/index.js').then((m) => m.folk.up.then(() => (folk = m.folk)));
  });
  const here = new Set(),
    held = new Float32Array(RODS.length); // the rods in somebody's hands; how far each is taken up, 0 to 1
  let open = false;
  const put = (o, x, y, z, a, b) => { o.position.set(x, y, z); o.rotation.set(a, (b * PI) / 180, 0, 'YXZ'); }; // prettier-ignore
  RODS.forEach(([s, e, colour, rail], i) => {
    const pull = (t) => haul(t, i, rail > RAIL ? 37 : 90), [x, , z] = on(s, e * (rail - 0.28)), face = ang + 90 * e, f = [sin((face * PI) / 180), cos((face * PI) / 180)], y = deck + HAND; // prettier-ignore
    const some = { at: [x, y, z], far: 85, cast: false }, away = (o) => o.position.set(x, -60, z); // prettier-ignore
    // the hand that carries it is the middle of the rod's turning
    P.moves('rod ' + (i + 1), { ...some, cast: true }, (g) => {
      g.solid(false).ink('bark', 0xb89868).beam([0, 0, -0.5], [0, 0, 0.12], 0.032, 0.032);
      g.ink('steel', 0x5a6068).round([[0.045, -0.13], [0.05, -0.11], [0.05, -0.05], [0, -0.05]], 8); // prettier-ignore
      g.ink('paint', colour, { q: 0.6 }).tube([[0, 0, 0.1, 0.013], [0, 0.0, 1.2, 0.009], [0, -0.02, 2.1, 0.006], [0, -0.07, LONG, 0.003]], 5); // prettier-ignore
    }, (o, t) => {
      if (!open) return away(o);
      // nobody has it: it leans on the rail, its foot on the boards
      const k = held[i];
      put(o, x, y - 0.61 * (1 - k), z, (-(62 + (pull(t).up - 62) * k) * PI) / 180, face);
    }); // prettier-ignore
    const tip = (h) => { const a = (h.up * PI) / 180, r = LONG * cos(a) + 0.07 * sin(a); return [x + f[0] * r, y + LONG * sin(a) - 0.07 * cos(a), z + f[1] * r]; }; // prettier-ignore
    P.moves('line ' + (i + 1), { ...some, far: 40 }, (g) => g.solid(false).ink('plain', 0xe4ecf0).beam([0, 0, 0], [0, -1, 0], 0.006, 0.006), (o, t) => {
      if (held[i] < 1) return away(o);
      const h = pull(t);
      o.position.set(...tip(h));
      o.scale.set(1, h.line, 1);
    }); // prettier-ignore
    P.moves('fish ' + (i + 1), some, (g) => {
      // it hangs by the mouth
      g.solid(false).ink('glaze', 0xb4c4cc, { q: 0.8 }).loft([[0.2, 0], [0.75, -0.06], [1, -0.14], [0.8, -0.24], [0.3, -0.34], [0.2, -0.36]], [[0.028, 0], [0, 0.07], [-0.028, 0], [0, -0.07]].reverse()); // prettier-ignore
      g.ink('glaze', 0xd8b45a).tri([0, -0.35, 0], [0, -0.46, 0.09], [0, -0.42, 0]).tri([0, -0.35, 0], [0, -0.42, 0], [0, -0.46, -0.09]).tri([0, -0.35, 0], [0, -0.42, 0], [0, -0.46, 0.09]).tri([0, -0.35, 0], [0, -0.46, -0.09], [0, -0.42, 0]); // prettier-ignore
    }, (o, t) => {
      const h = pull(t);
      if (held[i] < 1 || !h.fish) return away(o);
      const [a, b, c] = tip(h);
      o.position.set(a, b - h.line, c);
      o.rotation.set(0.35 * sin(t * 17), t * 2.4, 0.3 * sin(t * 13));
      o.scale.setScalar(1.6);
    }); // prettier-ignore
  });
  // what stands beside them: a bucket with water, a box of hooks, a folded stool
  P.part('buckets of the anglers', { near: 45, close: 7 }, (g) => {
    RODS.forEach(([s, e, , rail], i) => g.at(...on(s + 0.75, e * (rail - 0.5)), ang, 1, (g) => {
      g.ink('paint', [0x2f7fc8, 0xe8e4d8, 0xd8482c][i % 3], { q: 0.5 }).round([[0.12, 0], [0.155, 0.3], [0.14, 0.3], [0.13, 0.22]], g.sides(14, 8)); // prettier-ignore
      g.ink('glaze', 0x6a8a90).round([[0.132, 0.22], [0, 0.22]], g.sides(14, 8)); // prettier-ignore
      g.ink('plain', [0x3a6a4a, 0x8a3a2a, 0x3a4a5a][floor(i * 1.7) % 3], { q: 0.4 }).box(0.02, 0, 0.42, 0.24, 0.17, 0.36).ink('plain', 0xd8d0b8).box(0.02, 0.17, 0.42, 0.25, 0.02, 0.37); // prettier-ignore
    }));
  }); // prettier-ignore
  // ---- who holds them ----
  // when the first drops fall they lean the rod on the rail and walk to the roof, when it is dry again they come back; nobody appears or goes in sight
  const crew = PLACES.map(([s, e, role, colour, [ds, de, fishes], hours = HOURS], i) => ({
    i, role, hours, there: null, walks: false,
    // where: metres along and aside, the way they look, what they do, whose rod
    dry: { s, e: e * (RAIL - 0.62), turn: colour === null ? ang - 118 : ang + 90 * e, act: colour === null ? 'watch' : 'angle', rod: colour === null ? -1 : i },
    wet: fishes
      ? { s: roof + ds, e: de * (WIDE - 0.62), turn: ang + 90 * de, act: 'angle', rod: own + (de > 0 ? 1 : 0) }
      : { s: roof + ds, e: de, turn: ang + (de > 0 ? -90 : 90) + 25 * sin(i * 5), act: 'talk', rod: -1 },
  })); // prettier-ignore
  const spot = (s, e, turn) => { const [x, , z] = on(s, e); return country(P, x, deck, z, turn); }; // prettier-ignore
  let wet = false;
  P.tick?.((dt, eye, time, hour) => {
    open = hour >= HOURS[0] && hour < HOURS[1];
    for (let i = 0; i < held.length; i++) held[i] = min(1, max(0, held[i] + (here.has(i) ? dt : -dt) / 0.8));
    if (!G) return;
    wet = G.uRain.value > (wet ? 0.05 : 0.12);
    for (const q of crew) {
      const to = wet ? q.wet : q.dry;
      if (!q.at) Object.assign(q, { at: to, s: to.s }); // when one arrives all are where they belong
      if (q.at !== to) {
        here.delete(q.at.rod);
        Object.assign(q, { at: to, walks: true, sent: false });
      }
      // how far they have come, also when nobody is near enough to see them
      const pace = wet ? 1.9 : 1.25;
      if (q.walks) q.s += min(pace * dt, abs(to.s - q.s)) * (to.s > q.s ? 1 : -1);
      const [x, , z] = on(q.s, 0), d = hypot(eye.x - x, eye.z - z), want = d < (q.there ? 95 : 75) && hour >= q.hours[0] && hour < q.hours[1]; // prettier-ignore
      if (!want) {
        q.there?.remove();
        q.there = null;
        here.delete(to.rod);
        if (q.walks && q.s === to.s) q.walks = false;
        continue;
      }
      const stay = () => {
        const { E, N, y, yaw } = spot(to.s, to.e, to.turn);
        q.walks = false;
        q.s = to.s;
        q.there.goes(E, N, y, yaw);
        q.there.act(to.act);
        if (q.there.person) q.there.person.home = yaw;
        if (to.rod >= 0) here.add(to.rod);
      };
      if (!q.there) {
        if (!folk?.put) continue;
        q.sent = false;
        q.there = folk.put({ id: 'rawai angler ' + q.i, ...(q.walks ? spot(q.s, 0.9, ang) : spot(to.s, to.e, to.turn)), role: q.role, wear: { gear: 0 }, arrived: () => q.end?.() }); // prettier-ignore
        if (!q.walks) stay();
      }
      if (q.walks && !q.sent) {
        q.sent = true;
        q.end = stay;
        const lane = to.e < 0 ? -0.9 : 0.9, way = to.s > q.s ? 1 : -1; // prettier-ignore
        const points = abs(to.s - q.s) > 3 ? [[q.s + way * 1.5, lane], [to.s, lane], [to.s, to.e]] : [[to.s, to.e]]; // prettier-ignore
        q.there.act(null).walk(points.map(([s, e]) => { const p = spot(s, e, 0); return [p.E, p.N]; }), pace); // prettier-ignore
      }
      // no umbrella under the roof
      const p = q.there.person;
      if (p) {
        p.under = abs(q.s - roof) < 4.6;
        if (!p.under) p.dry = false;
      }
    }
  });
}
