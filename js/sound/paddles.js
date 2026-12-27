// Paddles that dip where somebody paddles: a place says P.strokes = () => [{ x, z, rate, from }], in its own metres, for boats whose paddle is lowest
// where sin(time * rate + from) goes through its middle on the way down, as the boats of the floating market draw it.
//   new Paddles(desk)   .look(ear, places, t)   twice a second; places: standing of js/th/index.js
const { hypot, PI, ceil } = Math,
  TAU = 2 * PI;
const FAR = 32, // metres
  MOST = 3,
  AHEAD = 0.7; // seconds; more than lies between two looks
export class Paddles {
  constructor(desk) {
    Object.assign(this, { desk, till: 0 });
  }
  look(ear, places, t) {
    // what lies before `till` is already on its way
    const from = this.till > t && this.till < t + 2 ? this.till : t,
      to = t + AHEAD;
    this.till = to;
    const near = [];
    for (const p of places.values())
      if (p.at && p.strokes && hypot(p.at[0] - ear.x, p.at[1] - ear.z) < (p.reach ?? 500) + FAR)
        p.strokes().forEach((b, i) => {
          const [x, z] = p.toScene(b.x, b.z),
            d = hypot(x - ear.x, z - ear.z);
          if (d < FAR) near.push({ ...b, i, x, z, y: p.y0, d });
        });
    for (const b of near.sort((a, b) => a.d - b.d).slice(0, MOST))
      for (const at of dips(b, from, to)) this.desk.shot('water.stroke', { x: b.x, y: b.y, z: b.z, delay: at - t, vary: 0.08 });
  }
}
/** the moments from t0 to t1 at which the paddle is lowest */
export function dips({ rate, from }, t0, t1) {
  const L = [];
  for (let n = ceil((t0 * rate + from - PI) / TAU); ; n++) {
    const at = (PI + n * TAU - from) / rate;
    if (at >= t1) return L;
    if (at >= t0) L.push(at);
  }
}
