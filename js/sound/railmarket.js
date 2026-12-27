// The market on the rails at Maeklong hears its train: it hoots its way in, the talk dies down before it, awnings and carts are drawn back one
// after the other, for a minute there is only iron on iron; behind the last carriage everything opens again and all talk at once.
// What moves when is js/th/maeklong/train.js; this is only what one hears of it, from the same clock, so the same for everybody.
//   talk(T, u)       how loud people talk at u metres along the rail while the trains T = [[from, to, speed, way]] are about: 0.05 .. 1.25
//   hoots(a, b)      the hoots (besides those before a crossing, js/th/transit/noise.js) of a train whose nose went from u = a to u = b: [[u, seconds], ...]
//   new RailMarket(desk)   .look(ear, p, t)   twice a second; p: the place, js/th/index.js standing.get('maeklong'), or undefined
//                          .cloth             how much cloth is above the ear, for the rain
//                          .level             talk() where the ear is, 1 when it is not there
const { min, max, abs, hypot, sign } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const REACH = 26, // metres within which one hears an awning
  IN = [[150, 2.4], [98, 0.7], [92, 0.7], [46, 0.9]], // prettier-ignore
  OUT = [[-68, 1.8], [-24, 0.7], [28, 0.7], [84, 1.4]]; // prettier-ignore
export function talk(T, u) {
  let k = 1;
  for (const [a, b, v, way] of T) {
    const q = min(1, v / 2), // before a train that stands nobody falls silent
      ahead = way > 0 ? u - b : a - u,
      behind = way > 0 ? a - u : u - b;
    if (ahead <= 0 && behind <= 0) return 0.05;
    if (ahead > 0) k = min(k, 0.05 + 0.95 * ss(8 * q, 75 * q + 0.01, ahead));
    else k = min(k, 0.05 + 0.95 * ss(3, 32, behind)) + 0.25 * ss(15, 40, behind) * (1 - ss(60, 130, behind));
  }
  return k;
}
export const hoots = (a, b) => (b < a ? IN.filter(([u]) => a > u && b <= u) : OUT.filter(([u]) => a < u && b >= u));
// a hand-bell among the stalls: fold up, it is coming; three strokes when the nose is there, inwards and outwards
export const warned = (a, b) => (b < a ? a > 205 && b <= 205 : a < -70.5 && b >= -70.5);
export class RailMarket {
  constructor(desk) {
    Object.assign(this, { desk, level: 1, cloth: 0, m: null, was: null, noses: [], back: new Map() });
  }
  look(ear, p, t) {
    this.level = 1;
    this.cloth = 0;
    const at = p?.at && p.toScene(0, 0);
    if (!at || hypot(at[0] - ear.x, at[1] - ear.z) > 900) return void (this.was = null);
    if (!this.m) {
      this.m ??= {};
      Promise.all(['train', 'track', 'stock'].map((f) => import(`../th/maeklong/${f}.js`))).then((m) =>
        Object.assign(this.m, ...m),
      );
    }
    const { trains, track, beside, drawnBack, STALLS } = this.m;
    if (!STALLS) return;
    const T = trains(p, t).map((q) => [...q]),
      fresh = this.was === null || abs(t - this.was) > 3, // just come, or the clock has leapt: nothing of the past is made up for
      here = (x, y, z) => ((x = p.toScene(x, z)), { x: x[0], y: p.y0 + y, z: x[1] });
    this.was = t;
    // where along the rail the ear is
    let u = 0,
      d = Infinity;
    for (let k = -60; k <= 90; k += 5) {
      const [x, , z] = Object.values(here(...((q) => [q[0], 0, q[1]])(track(k)))),
        e = hypot(x - ear.x, z - ear.z);
      if (e < d) [d, u] = [e, k];
    }
    this.level = 1 + (talk(T, u) - 1) * (1 - ss(40, 110, d));
    // under the awnings, which nearly meet over the rails, unless they are drawn back
    if (d < 3.4) this.cloth = 0.9 * (1 - drawnBack(T, u, 0.5));
    const noses = T.map(([a, b, , way]) => [way > 0 ? b : a, way]);
    if (!fresh)
      for (const [n, way] of noses) {
        const before = this.noses.find(([q, w]) => w === way && abs(q - n) < 20 && sign(n - q) === way);
        if (before && warned(before[0], n)) {
          const [x, z] = track(Math.round(u / 30) * 30); // every thirty metres somebody has one
          for (let k = 0; k < 3; k++)
            this.desk.shot('hand.bell', { ...here(x, 1.6, z + 1.6), k: 1, gain: 1.8, delay: 0.1 + 0.55 * k, patience: 2 });
        }
        for (const [k, last] of before ? hoots(before[0], n) : []) {
          const [x, z] = track(k);
          this.desk.shot('horn.train', { ...here(x, 3.2, z), last, gain: 0.55, k: 0, patience: 2 });
        }
      }
    this.noses = noses;
    STALLS.forEach((s, i) => {
      const [x, y, z] = beside(s.u, s.side, 0, 1.6, -1.5),
        q = here(x, y, z);
      if (hypot(q.x - ear.x, q.z - ear.z) > REACH) return void this.back.delete(i);
      const c = drawnBack(T, s.u, s.late),
        old = this.back.get(i);
      this.back.set(i, c);
      if (fresh || old === undefined || old > 0.4 === c > 0.4) return;
      this.desk.shot(c > 0.4 ? 'awning.fold' : 'awning.open', {
        ...q,
        k: i,
        delay: 0.45 * ((i * 0.618) % 1),
        patience: 1,
        vary: 0.12,
      });
    });
  }
}
