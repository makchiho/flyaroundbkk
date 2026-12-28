// Along the rails of the pier people fish from first light until late, under its lamps at night. The rods nod with the swell; every few minutes
// one bends, the line comes in, and something silver goes over the rail into the bucket. When and whose follows from the clock: the same for all.
import { country, guests } from '../andaman-life.js';
const { sin, cos, PI, min, max, floor } = Math;
let G; // the weather of the page
const HOURS = [5.4, 23.2];
// metres along the pier, which side (1: to the left of those who walk out), who, the colour of the rod
const PLACES = [
  [20.5, -1, 'fisher', 0x8a2a24],
  [29, 1, 'elder', 0x2a2a2c],
  [44, -1, 'local', 0x1e4a78],
  [47.5, -1, 'local', 0x2a2a2c],
  [96, 1, 'fisher', 0x2a2a2c],
  [121, 1, 'elder', 0x8a2a24],
  [150, -1, 'local', 0x1e4a78],
  [203, 1, 'fisher', 0x2a2a2c],
  [262, 1, 'local', 0x2a2a2c],
];
const RAIL = 2.2; // metres from the middle of the pier to its rail
// when it rains those go home, and two fish on under the roof half way along: metres from the middle of that roof, whose rail is further out
const SHELTER = [
  [2.95, 1, 'fisher', 0x8a2a24, 4.38],
  [2.95, -1, 'elder', 0x1e4a78, 4.38],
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
  const ALL = [...PLACES, ...SHELTER.map(([s, ...q]) => [roof + s, ...q])];
  const clock = (f) => Object.create(P, { tick: { value: (g) => P.tick((dt, eye, time, h) => g(dt, eye, time, f(h))) } });
  const wet = () => G?.uRain.value > 0.12, Dry = clock((h) => (wet() ? -1 : h)), Wet = clock((h) => (wet() ? h : -1)); // prettier-ignore
  P.here?.(() => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    import('./acts.js');
    import('../../engine.js').then((m) => (G = m.G));
  });
  const here = new Set();
  const put = (o, x, y, z, a, b) => { o.position.set(x, y, z); o.rotation.set(a, (b * PI) / 180, 0, 'YXZ'); }; // prettier-ignore
  ALL.forEach(([s, e, , colour, rail = RAIL], i) => {
    const pull = (t) => haul(t, i, rail > RAIL ? 37 : 90), [x, , z] = on(s, e * (rail - 0.28)), face = ang + 90 * e, f = [sin((face * PI) / 180), cos((face * PI) / 180)], y = deck + HAND; // prettier-ignore
    const some = { at: [x, y, z], far: 85, cast: false }, away = (o) => o.position.set(x, -60, z); // prettier-ignore
    // the hand that carries it is the middle of the rod's turning
    P.moves('rod ' + (i + 1), { ...some, cast: true }, (g) => {
      g.solid(false).ink('bark', 0xb89868).beam([0, 0, -0.5], [0, 0, 0.12], 0.032, 0.032);
      g.ink('steel', 0x5a6068).round([[0.045, -0.13], [0.05, -0.11], [0.05, -0.05], [0, -0.05]], 8); // prettier-ignore
      g.ink('paint', colour, { q: 0.6 }).tube([[0, 0, 0.1, 0.013], [0, 0.0, 1.2, 0.009], [0, -0.02, 2.1, 0.006], [0, -0.07, LONG, 0.003]], 5); // prettier-ignore
    }, (o, t) => {
      if (!here.has(i)) return away(o);
      put(o, x, y, z, (-pull(t).up * PI) / 180, face);
    }); // prettier-ignore
    const tip = (h) => { const a = (h.up * PI) / 180, r = LONG * cos(a) + 0.07 * sin(a); return [x + f[0] * r, y + LONG * sin(a) - 0.07 * cos(a), z + f[1] * r]; }; // prettier-ignore
    P.moves('line ' + (i + 1), { ...some, far: 40 }, (g) => g.solid(false).ink('plain', 0xe4ecf0).beam([0, 0, 0], [0, -1, 0], 0.006, 0.006), (o, t) => {
      if (!here.has(i)) return away(o);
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
      if (!here.has(i) || !h.fish) return away(o);
      const [a, b, c] = tip(h);
      o.position.set(a, b - h.line, c);
      o.rotation.set(0.35 * sin(t * 17), t * 2.4, 0.3 * sin(t * 13));
      o.scale.setScalar(1.6);
    }); // prettier-ignore
  });
  // what stands beside them: a bucket with water, a box of hooks, a folded stool
  P.part('buckets of the anglers', { near: 45, close: 7 }, (g) => {
    ALL.forEach(([s, e, , , rail = RAIL], i) => g.at(...on(s + 0.75, e * (rail - 0.5)), ang, 1, (g) => {
      g.ink('paint', [0x2f7fc8, 0xe8e4d8, 0xd8482c][i % 3], { q: 0.5 }).round([[0.12, 0], [0.155, 0.3], [0.14, 0.3], [0.13, 0.22]], g.sides(14, 8)); // prettier-ignore
      g.ink('glaze', 0x6a8a90).round([[0.132, 0.22], [0, 0.22]], g.sides(14, 8)); // prettier-ignore
      g.ink('plain', [0x3a6a4a, 0x8a3a2a, 0x3a4a5a][floor(i * 1.7) % 3], { q: 0.4 }).box(0.02, 0, 0.42, 0.24, 0.17, 0.36).ink('plain', 0xd8d0b8).box(0.02, 0.17, 0.42, 0.25, 0.02, 0.37); // prettier-ignore
    }));
  }); // prettier-ignore
  // after school a child counts the fish of the first of them
  const spot = on(20.5, 0);
  guests(Dry, [spot[0], spot[2]], [14.8, 19.6], (folk, say) => say({ id: 'rawai counts the fish', ...country(P, ...stand(on, deck, 21.9, -1), ang - 118), role: 'school', act: 'watch' })); // prettier-ignore
  // a company for each stretch of the pier: only who is near comes
  for (const [a, b] of [
    [0, 70],
    [70, 170],
    [170, 400],
    [0, 0], // under the roof
  ]) {
    // prettier-ignore
    const mine = ALL.map((q, i) => [q, i]).filter(([[s, , , , rail]]) => (b ? !rail && s >= a && s < b : rail)), m = on(mine.reduce((n, [[s]]) => n + s, 0) / mine.length, 0); // prettier-ignore
    guests(b ? Dry : Wet, [m[0], m[2]], HOURS, (folk, say, keep) => {
      for (const [[s, e, role, , rail], i] of mine) {
        say({
          id: 'rawai angler ' + i,
          ...country(P, ...stand(on, deck, s, e, rail), ang + 90 * e),
          role,
          act: 'angle',
          wear: { gear: 0 },
          dry: !b,
        });
        here.add(i);
      }
      keep({ remove: () => mine.forEach(([, i]) => here.delete(i)) });
    });
  }
}
/** they stand behind the hand that holds the rod */
const stand = (on, deck, s, e, rail = RAIL) => { const [x, , z] = on(s, e * (rail - 0.62)); return [x, deck, z]; }; // prettier-ignore
