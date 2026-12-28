// The stops of the city's buses: a few people wait by the shelter, get in where the front door opens, and others come out at the middle door and go
// their way along the pavement. People are those of js/th/folk (put, walk), the buses and their doors those of sim.js (calls).
//   tick(sim, folk, eye, slim)   every frame; eye { E, N }: only what is near is played
// No three.js and no page, so that tools/test/boarding.mjs can play it.
import { STYLES } from './big.js';
const { hypot, cos, sin, atan2, floor, min } = Math,
  NEAR = 85, // so near a stop somebody waits there, and beyond FAR they are gone
  FAR = 115,
  STEP = 0.5; // from the side of the bus to where one gets in and out
const at = new Map(), // stop -> { wait: [people], bus, next, n }
  gone = []; // those who go their way: { who, E, N }
let count = 0;
/** where people wait under the roof: metres along the road from the middle of the shelter, metres towards the road, what they do */
const SPOTS = [
  [-1.9, 0.5, 'phone'],
  [0.5, 0.75, null],
  [-0.6, 0.6, 'look'],
  [1.8, 0.4, 'phone'],
];
const ROLES = ['office', 'walker', 'campus', 'walker', 'office', 'school'];
/** the frame of a stop: along the road, off it to the kerb side; from one to the other it is a left turn */
const frame = (h) => ({ fx: cos(h.a), fy: sin(h.a), lx: -sin(h.a), ly: cos(h.a) });
function person(folk, E, N, yaw, act) {
  const n = count++;
  // next: what they do when they are there
  const arrived = (who) => {
    const f = who.next;
    who.next = null;
    f?.();
  };
  return folk.put({ id: 'bus stop ' + n, E, N, yaw, act, role: ROLES[(n * 7) % 6], arrived });
}
// one more by the shelter; from: where they come from, or they are simply there
function wait(S, h, folk, from = null) {
  const free = SPOTS.findIndex((_, i) => !S.wait.some((q) => q.i === i));
  if (free < 0) return;
  const { fx, fy, lx, ly } = frame(h),
    [u, v, act] = SPOTS[free],
    // v: towards the road
    E = h.E + fx * u - lx * v,
    N = h.N + fy * u - ly * v,
    yaw = atan2(-lx, -ly); // looks out on the road
  const who = from ? from.walk([[E, N]], 1.25) : person(folk, E, N, yaw, act);
  if (from) who.next = () => who.act(act).face(E - lx, N - ly);
  S.wait.push({ i: free, who, E, N });
}
/** the doors of a bus as places on the street: [E, N] just outside, front one first; to: metres outwards */
export function doors(v, to = STEP, O = { x: 0, z: 0 }) {
  const D = STYLES.bus[(v.vr < 1 ? 3 : min(v.vr, 4) - 1) * 9 + 2],
    x = (v.x + v.rx) / 2 + O.x,
    y = (v.y + v.ry) / 2 - O.z,
    c = cos(v.an),
    s = sin(v.an),
    off = (v.W || 2.5) / 2 + to;
  return [D[0], D[3] > 0 ? D[2] : D[0]].map((u) => [x + c * u - s * off, y + s * u + c * off]);
}
export function tick(sim, folk, eye, slim, O) {
  if (!folk?.put) return;
  for (const h of sim.halts()) {
    const d = hypot(h.E - eye.E, h.N - eye.N);
    let S = at.get(h.key);
    if (!S && d < NEAR) {
      at.set(h.key, (S = { wait: [], h }));
      for (let i = slim ? 1 : 3; i; i--) wait(S, h, folk);
    }
  }
  for (const [key, S] of at) {
    if (hypot(S.h.E - eye.E, S.h.N - eye.N) < FAR) continue;
    for (const q of S.wait) q.who.remove();
    at.delete(key);
  }
  // now and then one more comes along the pavement, from the side where one is not
  for (const S of at.values()) {
    if (!(sim.clock > (S.more ??= sim.clock + 5))) continue;
    S.more = sim.clock + 5 + (count % 4) * 2;
    if (S.wait.length >= (slim ? 1 : 3)) continue;
    const { h } = S,
      { fx, fy, lx, ly } = frame(h),
      to = (eye.E - h.E) * fx + (eye.N - h.N) * fy > 0 ? -20 : 20;
    wait(S, h, folk, person(folk, h.E + fx * to + lx * 1.3, h.N + fy * to + ly * 1.3, 0, null));
  }
  for (const v of sim.cars) {
    if (!v.doors || !(v.ajar > 0.95) || v.served || !v.stop) continue;
    const S = at.get(v.stop.key);
    if (!S) continue;
    v.served = true;
    serve(S, v, folk, slim, O);
  }
  for (let i = gone.length; i--;) {
    const g = gone[i];
    // whoever has arrived leaves when nobody is near, or when there are too many of them
    if (!g.there || (gone.length < 9 && hypot(g.E - eye.E, g.N - eye.N) < 30)) continue;
    g.who.remove();
    gone.splice(i, 1);
  }
}
function serve(S, v, folk, slim, O) {
  const { h } = S,
    { fx, fy, lx, ly } = frame(h),
    [front, back] = doors(v, STEP, O),
    [step, rear] = doors(v, -0.1, O),
    yaw = atan2(lx, ly);
  // most of those who wait get in, one after the other
  const on = S.wait.filter((_, i) => i < 2 || (v.sd * 57) % 1 < 0.4);
  S.wait = S.wait.filter((q) => !on.includes(q));
  on.sort((a, b) => hypot(a.E - front[0], a.N - front[1]) - hypot(b.E - front[0], b.N - front[1])).forEach((q, i) => {
    const line = [front[0] - fx * 0.75 * i + lx * 0.3, front[1] - fy * 0.75 * i + ly * 0.3]; // the queue at the door
    q.who.act(null);
    q.who.walk(i ? [line, front, step] : [front, step], 1.15 - i * 0.12);
    q.who.next = () => q.who.remove();
  });
  // as many get out, the last one stays for another bus
  const out = 1 + (slim ? 0 : floor(((v.sd * 23.7) % 1) * 3));
  for (let i = 0; i < out; i++) {
    const way = (v.sd * 91 + i * 0.37) % 1 < 0.5 ? 1 : -1,
      side = 1.7 + ((v.sd * 13 + i * 0.41) % 1) * 1.2,
      far = 14 + ((v.sd * 31 + i * 0.63) % 1) * 12,
      who = person(folk, rear[0], rear[1], yaw, null),
      clear = [back[0] + lx * 0.5, back[1] + ly * 0.5];
    who.walk([rear, back], 0.16 + 0.5 / (i + 1)); // one at a time down the steps
    if (i === out - 1 && out > 1 && S.wait.length < 3) {
      who.next = () => wait(S, h, folk, who);
      continue;
    }
    const g = { who, E: back[0] + fx * far * way + lx * side, N: back[1] + fy * far * way + ly * side, there: false };
    who.next = () => {
      who.walk(
        [clear, [clear[0] + fx * 2 * way + lx * side * 0.6, clear[1] + fy * 2 * way + ly * side * 0.6], [g.E, g.N]],
        1.05 + i * 0.13,
      );
      who.next = () => (who.act('phone'), (g.there = true));
    };
    gone.push(g);
  }
}
export const all = at;
