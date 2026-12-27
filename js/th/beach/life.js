// Who lies on the loungers, bathes, swims and plays football on a beach (lay.js says where). Told to js/th/folk when somebody comes near:
// it shows them within some forty metres and dresses them. All hours and courses follow from the shared clock.
import { O } from '../../land/frame.js';
import { cutLand } from '../../cut.js';
import { clock } from '../../play/online/clock.js';
import { G } from '../../engine.js';
import * as crowd from './crowd.js';
const { sin, cos, hypot, PI, round } = Math;
const NEAR = 70, // of the eye, before anybody is put there
  DEEP = 0.2, // a swimmer lies so far under the height of the water: the back awash, the head out
  LAZY = { hat: 0, gear: 0, foot: 'bare', wear: 0 };
// for these the crowd of js/mod/people.js has no figure (LIES in js/th/folk/index.js): they are drawn here until the finer body is there
const LOW = new Set(['swim', 'sun', 'perch', 'lounge']);
const sets = new Map(); // square -> [{ ...of lay.js, key, put }]
let folk = null,
  asked = false,
  due = 0,
  seen = '';
export function set(key, list) {
  drop(key);
  if (list?.length) sets.set(key, list.map((q, i) => ({ ...q, key: `@beach ${key} ${i}`, put: null }))); // prettier-ignore
}
const go = (q) => {
  q.put?.remove();
  q.put = null;
};
export function drop(key) {
  sets.get(key)?.forEach(go);
  sets.delete(key);
}
function call() {
  if (asked) return;
  asked = true;
  Promise.all([import('../folk/index.js'), import('./acts.js')])
    .then(([m]) => (folk = m.folk))
    .catch((e) => console.error('beach', e.stack || e));
}
const HOURS = {
  lounge: [8.5, 18.2],
  sun: [9, 17.4],
  perch: [8.5, 18.3],
  stand: [7, 18.6],
  talk: [7, 18.6],
  wade: [7.5, 18.4],
  swim: [6.5, 18.2],
  ball: [16, 18.6],
};
const TURN = 2.2; // radians a minute of whoever swims a round of nine metres
const course = (q, t) => {
  const a = q.E * 7 + (t * TURN) / 60 / 1.2;
  return [q.E + 9 * sin(a), q.N + 9 * cos(a), a + PI / 2];
};
function come(q) {
  const { E, N, y, a: yaw } = q,
    seed = round(E * 3 + N);
  if (q.as === 'ball') return folk.scene('sandball', { E, N, yaw: yaw + PI / 2, seed, key: q.key });
  if (q.as === 'swim') {
    const [e, n, a] = course(q, clock.time());
    return folk.put({ id: q.key, E: e, N: n, y: y - DEEP, yaw: a, role: 'beach', act: 'swim', wear: LAZY, mute: true });
  }
  if (q.as === 'wade') return folk.put({ id: q.key, E, N, y, yaw, role: 'beach', act: 'wade', wear: LAZY });
  // on the towel, 2 cm over the sand
  if (q.as === 'sun' || q.as === 'perch')
    return folk.put({ id: q.key, E, N, y: cutLand(E - O.x, -N - O.z) + 0.02, yaw, role: 'beach', act: q.as, wear: LAZY });
  if (q.as === 'stand' || q.as === 'talk')
    return folk.put({
      id: q.key,
      E,
      N,
      y: cutLand(E - O.x, -N - O.z),
      yaw,
      role: 'beach',
      act: q.as === 'talk' ? 'talk' : null,
      wear: LAZY,
    });
  // a lounger looks along yaw; the body lies 0.62 to one side of its middle
  const X = E + cos(yaw) * 0.62 * q.side,
    Z = N - sin(yaw) * 0.62 * q.side;
  // the height of the sand, not of the lounger that stands on it
  return folk.put({ id: q.key, E: X, N: Z, y: cutLand(E - O.x, -N - O.z), yaw, role: 'beach', act: 'lounge', wear: LAZY });
}
// whether a guest is there at this hour: they come and go one by one, not all with the stroke of the clock
const out = (q, hour) => {
  const [a, b] = HOURS[q.as];
  if (q.as === 'ball') return hour >= a && hour < b;
  const h = (((q.E * 0.37 + q.N * 0.61) % 1) + 1) % 1;
  return hour >= a + 1.6 * h && hour < b - 1.2 * ((h * 7) % 1);
};
export function update(eye, hour) {
  const E = eye.x + O.x,
    N = -(eye.z + O.z),
    look = (due = (due + 1) % 20) === 0,
    wet = G.uRain.value > 0.15,
    far = look ? [] : null;
  for (const list of sets.values())
    for (const q of list) {
      if (look) {
        const d = hypot(q.E - E, q.N - N),
          here = !wet && out(q, hour),
          want = here && d < NEAR + (q.put ? 12 : 0);
        if (want) call();
        if (want && !q.put && folk?.minds) q.put = come(q);
        else if (!want && q.put) go(q);
        if (here && d < 420)
          far.push({
            q,
            off: q.as === 'ball' ? !!q.put && d < 48 : LOW.has(q.as) ? q.put?.person?.shown > 0.5 : !!q.put?.person,
          });
      }
      if (q.put && q.as === 'swim') {
        const [e, n, a] = course(q, clock.time());
        q.put.move(e, n, q.y - DEEP, a);
      }
    }
  if (far) {
    // told anew only when somebody has come, gone or been taken over
    const is = O.x + ' ' + O.z + far.map((f) => f.q.key + (f.off ? '-' : '+')).join();
    if (is !== seen) ((seen = is), crowd.show(far, G.uSun));
  }
  const t = clock.time();
  crowd.tick(t, (t * TURN) / 60 / 1.2);
}
