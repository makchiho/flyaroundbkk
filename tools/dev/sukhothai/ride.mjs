// Rides along the way that the interface shows, in the whole game (tools/play.js), whatever one sits on. Every step is the game's own.
//   js=return (await import('/NAME/tools/dev/sukhothai/ride.mjs')).ride(400)    so many metres; tells where one stood still
import { toCountry } from '../../../js/land/frame.js';
import { way, follow } from '../../../js/play/hud/way.js';
import { me as seen } from '../../../js/play/hud/index.js';
const { hypot, atan2, PI, max, min, round } = Math;
export async function ride(metres, kmh = 16) {
  const { T, play } = window,
    { me } = play,
    stuck = [];
  // the interface looks where one is only when a picture is drawn, and here few are
  const look = () => {
    [seen.E, seen.N] = toCountry(me.x, me.z);
    Object.assign(seen, { yaw: me.yaw, speed: hypot(me.vx, me.vz) });
    follow(seen, play.mode === 'drive' ? 'cycle' : 'foot', 1 / 30, performance.now());
  };
  const [E0, N0] = toCountry(me.x, me.z);
  if (way.goal && hypot(seen.E - E0, seen.N - N0) > 60) (look(), (way.route = null), (way.goal.by = ''));
  for (let i = 0; i < 100 && !way.route; i++) {
    look();
    T.step(1 / 30);
    await new Promise((r) => setTimeout(r, 50));
  }
  let gone = 0, still = 0, t = 0, since = 0, goal = way.goal?.name?.en, was = [me.x, me.z], stops = []; // prettier-ignore
  while (gone < metres && t < metres && play.mode === 'drive') {
    const [E, N] = toCountry(me.x, me.z),
      L = way.route?.line;
    look();
    if (way.goal?.name?.en !== goal) (stops.push([goal, round(gone)]), (goal = way.goal?.name?.en));
    if (!goal) break;
    if (!L) {
      T.hand.gas = 0;
      T.step(1 / 30);
      await new Promise((r) => setTimeout(r, 30));
      if ((t += 1 / 30) > metres) break;
      continue;
    }
    // a point of the line seven metres ahead of the nearest one
    let best = 0, far = 1e9; // prettier-ignore
    for (let i = 0; i < L.length - 2; i += 2) {
      const a = L[i], b = L[i + 1], u = L[i + 2] - a, v = L[i + 3] - b, l = u * u + v * v || 1, k = max(0, min(1, ((E - a) * u + (N - b) * v) / l)), d = hypot(a + u * k - E, b + v * k - N); // prettier-ignore
      if (d < far) ((far = d), (best = i / 2 + k));
    }
    let i = Math.floor(best), left = 7, P = [L[i * 2] + (L[i * 2 + 2] - L[i * 2]) * (best - i), L[i * 2 + 1] + (L[i * 2 + 3] - L[i * 2 + 1]) * (best - i)]; // prettier-ignore
    for (; i * 2 + 3 < L.length; i++) {
      const Q = [L[i * 2 + 2], L[i * 2 + 3]], l = hypot(Q[0] - P[0], Q[1] - P[1]); // prettier-ignore
      if (l > left) {
        P = [P[0] + ((Q[0] - P[0]) * left) / l, P[1] + ((Q[1] - P[1]) * left) / l];
        break;
      }
      left -= l;
      P = Q;
    }
    let off = atan2(P[0] - E, P[1] - N) - me.yaw;
    off -= 2 * PI * round(off / (2 * PI));
    const v = hypot(me.vx, me.vz) * 3.6;
    Object.assign(T.hand, { steer: max(-1, min(1, off * 1.6)), gas: v < (Math.abs(off) > 0.5 ? 8 : kmh) ? 1 : 0, brake: v > kmh + 4, move: [0, 0] }); // prettier-ignore
    T.step(1 / 30);
    t += 1 / 30;
    since += 1 / 30;
    gone += hypot(me.x - was[0], me.z - was[1]);
    was = [me.x, me.z];
    still = v < 1 ? still + 1 / 30 : 0;
    if (still > 6) {
      stuck.push({ E: round(E), N: round(N), off: +far.toFixed(1), y: +me.y.toFixed(1) });
      if (stuck.length > 2) break;
      // back a little, as anybody would
      for (let k = 0; k < 60; k++) (Object.assign(T.hand, { gas: 0, back: 1, steer: 0 }), T.step(1 / 30));
      T.hand.back = 0;
      still = 0;
    }
    if (since > 6) (await T.settle(120), (since = 0));
  }
  Object.assign(T.hand, { gas: 0, steer: 0, back: 0 });
  return { gone: round(gone), t: round(t), mode: play.mode, goal, stops, stuck, none: way.none };
}
