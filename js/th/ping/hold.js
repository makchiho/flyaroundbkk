// People round a lantern of paper: they hold it by its hoop until the air in it is hot, lift it over their heads, let it go and look after it.
//   begin(P, rings)    the people of the rings [[x, z, y], ...] while the evening of Yi Peng is on (js/th/lanna/yipeng.js, which says in
//                      P.rows.festival.state how many seconds ago the lantern of each ring was taken up, -1: there is none)
import { ACTS } from '../folk/acts.js';
import { AT, mix, ss } from '../folk/pose.js';
import { country, guests } from '../andaman-life.js';
import { ACT } from '../../traffic/wardrobe-acts.js';
import { tonight } from '../sukhothai-mahathat/candles.js';
const { sin, cos, max, floor, PI } = Math;
const HELD = 16, // seconds, as in yipeng.js
  AWAY = 0.8; // metres from the middle of the lantern
const lift = new Map(); // who (by seed) -> how high the hoop is, metres over the floor
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
function hand(P, s, k, at, dir, palm, grip) {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = max(P[AT['want' + s]], k);
  to(P, 'hand' + s, k, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, k, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, k, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, k, 0.35);
  to(P, 'grip' + s, k, ...grip);
}
ACTS['hold lantern'] = (P, k, t, w) => {
  const y = lift.get(w.own) ?? 0.95,
    up = ss(0.95, 1.5, y);
  for (const s of ['L', 'R']) hand(P, s, k, [mix(0.13, 0.15, up), y - 1.36, 0.45], [-0.1, 0.35, 0.9], [-0.45, 0.6, -0.1], [0.55, 0.6, 0.6, 0.65, 0.4]); // prettier-ignore
  to(P, 'head', k, mix(0.12, -0.25, up), null, 0.12 * sin(t * 0.7 + w.seed * 9));
  to(P, 'chest', k, 0.04, 0, 0);
  to(P, 'face', k, 0.55, 0.05, 0.15, 0, null, null);
};
// the hands stay open where it left them, and sink while the eyes follow it
ACTS['after lantern'] = (P, k, t, w) => {
  const up = 1 - ss(1.2, 3.6 + w.seed, t);
  for (const s of ['L', 'R']) hand(P, s, k * up, [0.2, 0.24, 0.36], [0.05, 0.85, 0.5], [-0.3, 0.3, 0.9], [0.1, 0.05, 0.05, 0.08, 0.05]); // prettier-ignore
  to(P, 'head', k, -0.5, null, 0.1 * sin(t * 0.5 + w.seed * 9));
  to(P, 'chest', k, -0.08, 0, 0);
  to(P, 'face', k, 0.7, 0.2, 0.3, 0, null, null);
};
// Further off stands the simple figure, which knows no poses by name but has arms of its own: both hands before it, and one held up after it
const own = new WeakMap(); // person -> what their arms did before
function far(p, act) {
  if (!p) return;
  if (!own.has(p)) own.set(p, floor(p.look[2] / 64) % 16);
  const is = floor(p.look[2] / 64) % 16;
  p.look[2] += 64 * ((act ?? own.get(p)) - is);
}
export function begin(P, rings) {
  let crew = [];
  // the hours of guests() are the festival's here
  const evening = { tick: (f) => P.tick((dt, eye, time) => f(dt, eye, time, tonight() > 0.25 ? 12 : 0)) };
  guests(
    evening,
    [12, 4],
    [6, 18],
    (folk, say) => {
      crew = rings.flatMap(([x, z, y], k) => {
        const n = 3; // js/th/folk/company.js has room for forty in all
        return Array.from({ length: n }, (_, i) => {
          const a = ((i + (k * 0.37) % 1) / n) * 2 * PI; // prettier-ignore
          return { k, act: null, q: say({ ...country(P, x + sin(a) * AWAY, y, z + cos(a) * AWAY, (a * 180) / PI + 180), id: `ping lantern ${k} ${i}`, role: (k * 3 + i) % 5 ? 'walker' : 'tourist', act: null, mute: true, star: 3, wear: { gear: 0, hat: 0 } }) }; // prettier-ignore
        });
      });
    },
    () => {
      const state = P.rows.festival?.state;
      for (const c of crew) {
        const a = state?.[c.k] ?? -1,
          act = a < 0 ? null : a < HELD + 0.2 ? 'hold lantern' : a < HELD + 11 ? 'after lantern' : null;
        if (c.q.person) lift.set(c.q.person.seed, mix(0.95, 1.5, ss(HELD * 0.6, HELD, a)));
        if (act !== c.act) c.q.act((c.act = act));
        far(c.q.person, act === 'hold lantern' ? ACT.bowl : act && a < HELD + 5 ? ACT.strap : null);
      }
    },
  );
}
