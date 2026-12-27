// The loudspeakers of the villages: at six in the morning and at six in the evening a short tune, and the headman murmurs the news. All masts
// say the same at the same time, but the sound needs its three seconds a kilometre: so each word comes again from further away, and again.
//   programme(turn) -> [[seconds, name, k], ...]   what is said in that turn of TURN seconds: alike for all players
//   on(hour)                                       whether it is the time for it
//   new Masts(desk, toScene)   .look(ear, E, N, t, hour, masts)   twice a second; masts: Map(cell -> [{ E, N, y }]) of js/th/roadside
import { dice } from '../play/online/clock.js';
const { hypot, abs, floor, cos, sin, PI } = Math;
const AHEAD = 0.6,
  FAR = 2000, // metres
  AIR = 343;
export const TURN = 80;
export const on = (hour) => [6, 18].some((h) => hour >= h - 0.005 && hour < h + 0.2);
export function programme(turn) {
  const out = [[2, 'mast.tune', floor(dice(turn, 1) * 3)]];
  let at = 8;
  for (let i = 0; i < 4; i++) {
    out.push([at, 'mast.murmur', floor(dice(turn, 2, i) * 6)]);
    at += 9.6 + 3 * dice(turn, 3, i);
  }
  return out;
}
export class Masts {
  constructor(desk, toScene) {
    Object.assign(this, { desk, toScene, from: null });
  }
  // the nearest three. A village whose neighbours are too far away to be there yet still hears one behind the trees
  near(E, N, all) {
    const L = [];
    for (const list of all.values()) for (const m of list) L.push({ ...m, d: hypot(m.E - E, m.N - N) });
    L.sort((a, b) => a.d - b.d);
    const out = L.filter((m) => m.d < FAR).slice(0, 3);
    for (let i = 0; out.length && out.length < 3 && i < 2; i++) {
      const q = out[0],
        a = 2 * PI * dice(floor(q.E), floor(q.N), i),
        r = 520 + 420 * i + 200 * dice(floor(q.N), i),
        m = { E: q.E + r * cos(a), N: q.N + r * sin(a), y: q.y };
      out.push({ ...m, d: hypot(m.E - E, m.N - N) });
    }
    return out;
  }
  look(ear, E, N, t, hour, all) {
    const from = this.from ?? t;
    this.from = t + AHEAD;
    if (!all?.size || !on(hour) || abs(t + AHEAD - from) > 4) return;
    const turn = floor(t / TURN);
    let L = null;
    for (const k of [turn, turn + 1])
      for (const [at, name, which] of programme(k)) {
        const when = k * TURN + at;
        if (when < from || when >= t + AHEAD) continue;
        for (const m of (L ??= this.near(E, N, all))) {
          const [x, z] = this.toScene(m.E, m.N);
          this.desk.shot(name, { x, y: m.y, z, k: which, delay: when - t + m.d / AIR, patience: 4, vary: 0 });
        }
      }
  }
}
