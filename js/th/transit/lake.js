// The floating train stands on the bridge over the Pa Sak lake, and its passengers get off: they lean on the rail, take pictures of the water, of the
// train and of each other, and get in again when it whistles. Who, where and when is the same for everybody. lakeside() shows them (platform.js).
import { dice } from '../../play/online/clock.js';
import { consist } from './consist.js';
import { CARS } from './cars.js';
import { WALK } from './way.js';
export const NAME = 'Pa Sak Lake';
const ROLES = ['tourist', 'walker', 'campus', 'tourist', 'office', 'walker', 'tourist', 'market'],
  { floor, abs, min, max, atan2 } = Math;
/** who gets off there: [{ id, door, x: metres up the line, m: 1 right of it, z: metres from the middle, off, back: seconds after it came, before it leaves, pace, role }] */
export function visitors(l, no, way, hour, few = 1) {
  const D = [],
    out = [];
  for (const c of consist(l, l.kindOf(no), no, way).cars)
    for (const d of (CARS[c.name].seats || c.name === 'third') && c.name !== 'engine' ? CARS[c.name].doors || [] : [])
      D.push(way * (c.at + (c.turned ? -d : d)));
  const n = Math.round((hour > 6 && hour < 18.5 ? 64 : 18) * few);
  for (let i = 0; i < n; i++) {
    const r = (k) => dice(no, way, 57250, i, k),
      door = D[floor(r(1) * D.length)];
    if (door === undefined || abs(door) > 112) continue;
    const pair = i % 3 === 1 && out.at(-1), // two of three came together
      m = pair ? pair.m : r(2) < 0.62 ? 1 : -1,
      x = pair ? pair.x + 0.8 : max(-114, min(114, door + (r(3) - 0.5) * 40));
    out.push({ id: `lake ${no}:${way} ${i}`, door: pair ? pair.door : door, x, m, z: WALK - 0.5 - (r(4) < 0.75 ? 0 : 0.55), off: 6 + r(5) ** 2 * 150 + i * 0.4, back: 34 + r(6) * 70, pace: 0.9 + 0.35 * r(7), role: ROLES[floor(r(8) * ROLES.length)], turn: r(9) }); // prettier-ignore
  }
  return out;
}
const DOES = ['photo', null, 'photo', 'talk', null, 'phone', 'photo', 'point'];
/** what somebody does there just now, and whether they look at the water (1) or at the train (-1) */
export function doing(p, t) {
  const k = floor(t / 17 + p.turn * 40),
    r = dice(floor(p.turn * 1e6), k, 5);
  return [DOES[floor(r * DOES.length)], dice(floor(p.turn * 1e6), floor(k / 3), 9) < 0.7 ? 1 : -1];
}
const P = [0, 0, 0, 0, 0];
/** a place on that bridge: [E, N, yaw towards the water] */
export function at(l, s, m, z) {
  l.course.at(s, P);
  return [P[0] + P[3] * m * z, P[1] - P[2] * m * z, atan2(P[3] * m, -P[2] * m)];
}
/** makes those who watch it: folk, here: the people of platform.js by their name, gone(id), top(l, s): the rails */
export function lakeside({ folk, here, gone, top }) {
  return (q, t, hour, few) => {
    const l = q.line,
      keep = new Set();
    l.each(t, q.s - 3, q.s + 3, (no, way, kind, s, v) => {
      const S = v === 0 && kind === 0 && l.stay(no, way, t);
      if (!S) return;
      const [since, still] = S;
      for (const p of visitors(l, no, way, hour, few)) {
        let h = here.get(p.id);
        if (since < p.off || still < 3) {
          if (h) keep.add(p.id);
          continue;
        }
        const put = (x, z, more = 0) => {
            const [e, n, yaw] = at(l, q.s + x, p.m, z);
            const b = { q, go: null };
            b.api = folk().put({
              id: p.id,
              E: e,
              N: n,
              y: top(l, q.s + x) - 0.12,
              yaw: yaw + more,
              role: p.role,
              act: null,
              arrived: () => b.go?.(),
            });
            here.set(p.id, b);
            return b;
          },
          way_ = (L) => L.map(([x, z]) => at(l, q.s + x, p.m, z).slice(0, 2));
        if (still < p.back) {
          // the whistle: back in by the door they came from
          if (!h) continue;
          keep.add(p.id);
          if (h.going) continue;
          h.going = true;
          h.go = () => gone(p.id);
          h.api.act(null).walk(way_([[p.door, p.z - 0.8], [p.door, 1.5]]), max(p.pace, abs(p.door - p.x) / max(4, still - 8))); // prettier-ignore
          continue;
        }
        if (!h) {
          const long = 3 + abs(p.x - p.door) / p.pace;
          if (since < p.off + long) {
            h = put(p.door, 1.75);
            h.go = () => ((h.go = null), (h.there = true));
            h.api.walk(way_([[p.door, 2.7], [p.x, p.z]]), p.pace); // prettier-ignore
          } else (h = put(p.x, p.z)).there = true;
        }
        keep.add(p.id);
        if (!h.there) continue;
        const [act, look] = doing(p, t),
          k = act + ' ' + look;
        if (h.k === k) continue;
        h.k = k;
        const [e, n] = at(l, q.s + p.x + (p.turn - 0.5) * 6, p.m, p.z + look * 9);
        h.api.face(e, n).act(act);
      }
    });
    for (const id of [...here.keys()]) if (id.startsWith('lake ') && !keep.has(id)) gone(id);
  };
}
