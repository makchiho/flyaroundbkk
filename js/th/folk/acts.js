// What people do with their hands, faces and backs, over and above standing and walking (pose.js). Each act changes a pose P that gait() has
// filled in; `k` 0..1 is how far it has come in, so that everything blends. All lengths belong to a body 1.70 m tall, hands are given in the
// space of the chest: 0, 0, 0 lies between the shoulders, x to the own left, y up, z forward. Runs in Node too.
//
//   ACTS[name](P, k, t, w)     t: seconds since it began; w: the same as for gait(), with w.seed
//   LAST[name]                 how many seconds it goes on for; nothing: until it is stopped
//   PROP[name]                 what is in the hand: [thing, 'L' | 'R', ...]
import { AT, clamp, mix, slow, ss, h1 } from './pose.js';

const { sin, cos, abs, max, floor, PI } = Math,
  TAU = 2 * PI;
// moves the numbers of one slot towards v by k; null leaves one alone
const to = (P, name, k, ...v) => {
  const i = AT[name];
  for (let j = 0; j < v.length; j++) if (v[j] !== null) P[i + j] = mix(P[i + j], v[j], k);
};
const plus = (P, name, k, ...v) => {
  const i = AT[name];
  for (let j = 0; j < v.length; j++) P[i + j] += v[j] * k;
};
const GRIP = { open: [0.1, 0.05, 0.05, 0.08, 0.1], easy: [0.2, 0.25, 0.32, 0.38, 0.42], fist: [0.8, 0.95, 1, 1, 1], stick: [0.75, 0.7, 0.78, 0.82, 0.85], point: [0.6, 0, 0.9, 0.95, 1], pinch: [0.55, 0.42, 0.5, 0.35, 0.3], phone: [0.35, 0.45, 0.5, 0.52, 0.5], cup: [0.45, 0.5, 0.52, 0.55, 0.55] }; // prettier-ignore
/** a hand: where the wrist goes, where the fingers point, where the palm looks, how it is closed, how far out the elbow. x to the own side */
function hand(P, s, k, at, dir, palm, grip = 'easy', out = 0.3) {
  const m = s === 'L' ? 1 : -1;
  const was = P[AT['want' + s]],
    i = AT['hand' + s],
    n = was + k * (1 - was);
  // a hand that was free starts from where it is wanted, one that was busy moves over
  const u = was > 0.001 ? k : 1;
  P[AT['want' + s]] = n;
  for (const [o, v, f] of [[i, at, m], [AT['dir' + s], dir, m], [AT['palm' + s], palm, m]])
    for (let j = 0; j < 3; j++) P[o + j] = mix(P[o + j], v[j] * (j ? 1 : f), u); // prettier-ignore
  P[AT['out' + s]] = mix(P[AT['out' + s]], out, u);
  to(P, 'grip' + s, k, ...(Array.isArray(grip) ? grip : GRIP[grip]));
}
const face = (P, k, smile = null, open = null, brow = null, shut = null, aside = null, down = null) =>
  to(P, 'face', k, smile, open, brow, shut, aside, down);
// sitting: hips at height h, seat behind the feet; feet flat, a little apart
function seat(P, k, h, { apart = 0.13, ahead = 0.36, lean = 0.08, knee = 0.1 } = {}) {
  to(P, 'hip', k, 0, h, 0);
  to(P, 'pel', k, -0.12, 0, 0);
  to(P, 'chest', k, lean, 0, null);
  to(P, 'footL', k, apart, 0.08, ahead, 0, 0.15);
  to(P, 'footR', k, -apart, 0.08, ahead - 0.03, 0, 0.15);
  to(P, 'knee', k, knee, knee);
}
// w.seat: how high the thing is they sit on (units of a body 1.70 m tall); h: the hips when nobody says
const on = (w, h) => (w.seat ? w.seat + 0.085 : h);
// on the heels, the way people rest and work all over the country
function squat(P, k, lean = 0.55) {
  to(P, 'hip', k, 0, 0.27, -0.16);
  to(P, 'pel', k, 0.15, 0, 0);
  to(P, 'chest', k, lean, 0, null);
  to(P, 'footL', k, 0.16, 0.08, 0.05, 0, 0.35);
  to(P, 'footR', k, -0.16, 0.08, 0.02, 0, 0.35);
  to(P, 'knee', k, 0.35, 0.35);
}
// on the knees, sitting on the heels
function kneel(P, k, lean = 0.05) {
  to(P, 'hip', k, 0, 0.285, -0.2); // shins flat on the ground, knees just above it
  to(P, 'pel', k, 0.02, 0, 0);
  to(P, 'chest', k, lean, 0, null);
  to(P, 'footL', k, 0.07, 0.07, -0.225, -1.35, -0.1);
  to(P, 'footR', k, -0.07, 0.07, -0.225, -1.35, -0.1);
  to(P, 'knee', k, 0.12, 0.12);
}
// cross-legged on a mat
function tailor(P, k, lean = 0.12) {
  to(P, 'hip', k, 0, 0.13, -0.1);
  to(P, 'pel', k, -0.1, 0, 0);
  to(P, 'chest', k, lean, 0, null);
  to(P, 'footL', k, -0.1, 0.07, 0.2, -0.5, 0.9);
  to(P, 'footR', k, 0.1, 0.07, 0.3, -0.5, 0.9);
  to(P, 'knee', k, 0.95, 0.95);
}
/** how far a mouth is open that says something, t seconds from the first word: some four syllables a second, no two alike; between words the lips meet */
export const syllables = (t) => (0.12 + (0.5 + 0.25 * sin(t * 9.1)) * (0.5 + 0.5 * sin(t * 25 - 1.2 + 1.6 * sin(t * 7.3)))) * ss(-0.95, -0.7, sin(t * 3.4 + 0.3)); // prettier-ignore
// somebody who talks: hands that say it too, in phrases with rests between them
function speak(P, k, t, sd) {
  const p = t * 0.42 + sd * 31,
    n = Math.floor(p),
    f = p - n,
    on = ss(0, 0.18, f) * (1 - ss(0.68, 0.95, f)),
    kind = h1(n * 0.37 + sd * 100),
    beat = sin(t * 7.3 + sd * 9) * 0.02;
  const s = h1(n * 1.7 + sd * 10) < 0.6 ? 'R' : 'L',
    o = s === 'R' ? 'L' : 'R';
  if (kind < 0.35) hand(P, s, on * k, [0.17, -0.2 + beat, 0.3], [0.15, 0.25, 0.95], [-0.25, 0.95, -0.1], 'open', 0.35);
  else if (kind < 0.6)
    for (const q of [s, o]) hand(P, q, on * k, [0.2, -0.24 + beat, 0.28], [0.1, 0.2, 0.97], [-0.9, 0.35, 0], 'open', 0.4);
  else if (kind < 0.78) hand(P, s, on * k, [0.1, -0.1 + beat * 1.5, 0.27], [-0.2, 0.8, 0.5], [-0.6, -0.2, 0.75], 'pinch', 0.35);
  else if (kind < 0.88) hand(P, s, on * k, [0.05, -0.17, 0.16], [-0.75, 0.3, -0.35], [0, 0, -1], 'open', 0.35); // "me?"
  // half of the time it is the other one's turn
  face(P, k, null, syllables(t + sd * 60) * ss(-0.35, -0.1, slow(t * 0.35 + sd * 20)), 0.25 * slow(t * 0.9 + sd));
  plus(P, 'head', k, 0.05 * sin(t * 2.6 + sd * 7), 0.04 * slow(t * 0.8), 0.06 * slow(t * 1.1));
}
/** the wok at time t: how the left hand moves (y, z, tip), whether the ladle keeps off, how high the food is, 0..1, for the bit that leaves `late` */
export const TOSS = 4.6; // seconds from one round of tosses to the next
export function toss(t, late = 0) {
  // three in a row, then it is stirred again
  const c = (t % TOSS) - 1.9,
    n = floor(c / 0.72),
    on = c > 0 && n < 3 ? 1 : 0,
    u = on ? c / 0.72 - n : 0,
    back = on * ss(0, 0.2, u) * (1 - ss(0.2, 0.36, u)),
    up = on * ss(0.2, 0.36, u) * (1 - ss(0.4, 0.66, u)),
    dip = on * ss(0.76, 0.86, u) * (1 - ss(0.86, 1, u)),
    fly = on * clamp((u - 0.3 - late) / 0.5);
  return { y: 0.085 * up - 0.03 * back - 0.045 * dip, z: 0.07 * back - 0.06 * up, tip: -0.2 * back + 0.42 * up, up, off: ss(1.55, 1.9, t % TOSS) * (1 - ss(4.1, 4.5, t % TOSS)), high: 4 * fly * (1 - fly), fly }; // prettier-ignore
}
export const ACTS = {
  talk(P, k, t, w) {
    speak(P, k, t, w.seed);
  },
  listen(P, k, t, w) {
    plus(P, 'head', k, 0.07 * max(0, sin(t * 3.4)) * ss(0.4, 0.8, slow(t * 0.35 + w.seed * 9)), 0.05, 0);
    face(P, k, 0.3);
  },
  wai(P, k, t) {
    const u = k * ss(0, 0.45, t) * (1 - ss(1.5, 2.1, t)),
      bow = u * ss(0.3, 0.75, t) * (1 - ss(1.15, 1.7, t));
    for (const s of ['L', 'R'])
      hand(P, s, u, [0.013, -0.02 + 0.07 * bow, 0.2], [0, 0.93, 0.32], [-1, 0, 0], [0.12, 0, 0, 0, 0], 0.28);
    plus(P, 'chest', bow, 0.2);
    to(P, 'head', u, 0.12 + 0.5 * bow, 0, 0);
    face(P, u, 0.55, 0, 0.1, 0.55 * bow, 0, 0.3);
  },
  wave(P, k, t) {
    const u = k * ss(0, 0.35, t) * (1 - ss(2.2, 2.8, t)),
      a = sin(t * 9.5) * 0.35;
    hand(P, 'R', u, [0.3 + a * 0.06, 0.17, 0.2], [a, 0.95, 0.05], [0, 0.05, 1], 'open', 0.55);
    face(P, u, 0.85, 0.25, 0.4);
  },
  point(P, k, t, w) {
    // towards w.aim: [x, z] in the space of the body
    const u = k * ss(0, 0.4, t) * (1 - ss(3, 3.6, t)),
      [x, z] = w.aim || [0, 1],
      s = x > 0 ? 'L' : 'R',
      a = clamp(Math.atan2(abs(x), z), 0, 1.9);
    hand(P, s, u, [0.17 + sin(a) * 0.38, -0.02, cos(a) * 0.42 + 0.02], [sin(a), 0.06, cos(a)], [0, -0.95, 0.1], 'point', 0.35);
    plus(P, 'chest', u, 0, 0, (s === 'L' ? 1 : -1) * a * 0.3);
    to(P, 'head', u * (0.5 + 0.5 * sin(t * 1.9)), 0, 0, (s === 'L' ? 1 : -1) * Math.min(a, 1.1));
  },
  fist(P, k, t) {
    const u = k * ss(0, 0.25, t) * (1 - ss(2, 2.5, t));
    hand(P, 'R', u, [0.24, 0.13 + 0.05 * sin(t * 15), 0.24 + 0.04 * sin(t * 15)], [0.05, 0.9, 0.35], [-0.5, 0, 0.6], 'fist', 0.5);
    plus(P, 'chest', u, 0.12);
    face(P, u, -0.7, 0.35 + 0.3 * sin(t * 12), -0.9);
  },
  laugh(P, k, t) {
    const u = k * ss(0, 0.3, t) * (1 - ss(2.4, 3, t)),
      b = abs(sin(t * 8.5)) * (1 - ss(1.6, 2.8, t));
    plus(P, 'chest', u, 0.16 + 0.03 * b);
    plus(P, 'shrug', u, 0.12 * b, 0.12 * b);
    plus(P, 'head', u, -0.12 + 0.05 * b);
    hand(P, 'L', u * 0.9, [0.02, -0.33, 0.17], [-0.9, 0, 0.1], [0, 0, -1], 'easy', 0.45);
    face(P, u, 1, 0.55 + 0.25 * b, 0.4, 0.5);
  },
  startle(P, k, t) {
    // both hands up, weight back
    const u = k * ss(0, 0.12, t) * (1 - ss(0.8, 1.6, t));
    for (const s of ['L', 'R']) hand(P, s, u, [0.24, -0.02, 0.27], [0.15, 0.9, 0.3], [0, 0.1, 1], 'open', 0.5);
    plus(P, 'chest', u, -0.2);
    plus(P, 'shrug', u, 0.3, 0.3);
    face(P, u, -0.2, 0.7, 1, -0.4);
  },
  bumped(P, k, t, w) {
    // a shoulder gives way, a hand comes up between the two, and they look who it was. aim: where the other one is, in the space of the body
    const u = k * ss(0, 0.1, t) * (1 - ss(0.7, 1.5, t)),
      s = (w.aim?.[0] ?? 0) > 0 ? 1 : -1, // 1: hit on the left
      jolt = k * ss(0, 0.08, t) * (1 - ss(0.12, 0.6, t));
    plus(P, 'chest', jolt, -0.06, -0.16 * s, -0.4 * s);
    plus(P, 'shrug', u, s > 0 ? 0.3 : 0.1, s > 0 ? 0.1 : 0.3);
    hand(P, s > 0 ? 'L' : 'R', u, [0.16, -0.14, 0.27], [-0.35, 0.85, 0.3], [0.1, 0.1, 1], 'open', 0.5);
    face(P, u, -0.15, 0.45 * (1 - ss(0.3, 0.8, t)), 0.7, -0.3);
  },
  halt(P, k, t, w) {
    // sees children over the road: the red paddle high in the right hand, the left keeps the cars where they are
    const b = 0.02 * sin(t * 2.1 + w.seed * 9);
    hand(P, 'R', k, [0.2, 0.2 + b, 0.22], [-0.5, 0.25, 0.8], [-0.8, 0.1, -0.5], 'fist', 0.55);
    hand(P, 'L', k, [0.42, 0 + b, 0.3], [0.3, 0.93, 0.15], [0.35, 0, 0.95], 'open', 0.5);
    to(P, 'head', k * 0.7, 0.02, 0, 0.7 * slow(t * 0.55 + w.seed * 5));
    face(P, k, 0.2, 0, 0.1);
  },
  phone(P, k, t, w) {
    hand(P, 'R', k, [0.09, -0.2, 0.27], [-0.12, 0.72, 0.5], [-0.25, 0.45, -0.85], 'phone', 0.2);
    if (h1(w.seed * 71) < 0.5)
      hand(P, 'L', k * 0.95, [0.045 + 0.01 * sin(t * 6), -0.24, 0.27], [-0.35, 0.6, 0.6], [-0.4, 0.5, -0.7], 'pinch', 0.2);
    const up = ss(0.55, 0.75, slow(t * 0.21 + w.seed * 40)); // now and then a look at the way
    to(P, 'head', k * (1 - up), 0.48, 0, 0.02);
    face(P, k * (1 - up), 0.1, 0, 0, 0.2, 0, 0.45);
  },
  call(P, k, t, w) {
    hand(P, 'R', k, [0.125, 0.075, 0.045], [-0.2, 0.97, -0.1], [-0.9, 0, -0.2], 'phone', 0.45);
    to(P, 'head', k, 0.03, -0.09, null);
    speak(P, k * 0.6 * ss(-0.3, 0.3, slow(t * 0.3 + w.seed * 20)), t, w.seed);
    hand(P, 'R', k, [0.125, 0.075, 0.045], [-0.2, 0.97, -0.1], [-0.9, 0, -0.2], 'phone', 0.45);
  },
  sweat(P, k, t) {
    const u = k * ss(0, 0.4, t) * (1 - ss(1.7, 2.2, t)),
      x = mix(0.02, -0.12, ss(0.5, 1.5, t));
    hand(P, 'R', u, [0.12 - x * 0.5, 0.2, 0.17], [-0.92, 0.3, -0.1], [-0.1, 0.1, 0.95], 'easy', 0.7);
    to(P, 'head', u, 0.12, 0, null);
    face(P, u, -0.1, 0.15, 0.2, 0.8);
  },
  brolly(P, k, t, w) {
    const b = 0.012 * sin((w.phase || 0) * 2 * TAU);
    hand(P, 'R', k, [0.12, -0.12 + b, 0.2], [-0.45, 0.35, 0.8], [-0.85, 0.1, -0.4], 'stick', 0.22);
  },
  shield(P, k, t) {
    // caught by the rain: bag or hands over the head, shoulders up
    hand(P, 'L', k, [0.1, 0.29, 0.13], [-0.75, 0.25, -0.2], [0, -1, 0], 'open', 0.85);
    hand(P, 'R', k, [0.1, 0.28, 0.15], [-0.75, 0.25, -0.2], [0, -1, 0], 'open', 0.85);
    plus(P, 'shrug', k, 0.25, 0.25);
    plus(P, 'chest', k, 0.16);
    to(P, 'head', k, 0.25, 0, null);
    face(P, k, 0.2, 0.1, 0.3, 0.45);
    void t;
  },
  bag(P, k, t, w) {
    // a carrier bag that pulls the arm straight
    to(P, 'armR', k, null, 0.09, null, 0.08);
    to(P, 'gripR', k, ...GRIP.fist);
    plus(P, 'chest', k, 0, 0.04, 0);
    (void t, w);
  },
  tray(P, k) {
    for (const s of ['L', 'R']) hand(P, s, k, [0.19, -0.27, 0.32], [-0.2, 0.1, 0.95], [-0.2, 0.95, 0], 'cup', 0.25);
  },
  bowl(P, k) {
    // a monk with his alms bowl, eyes on the road
    for (const s of ['L', 'R']) hand(P, s, k, [0.12, -0.36, 0.23], [-0.55, 0.1, 0.8], [-0.6, 0.7, -0.2], 'cup', 0.25);
    to(P, 'head', k, 0.3, 0, 0);
    face(P, k, 0.05, 0, 0, 0.35, 0, 0.6);
  },
  lap(P, k, t, w) {
    // a monk who receives people: on his heels, one hand in the other in his lap, the eyes lowered. Legs crossed would tear the one cloth he wears
    kneel(P, k, 0.02 + 0.01 * slow(t * 0.5 + w.seed));
    hand(P, 'L', k, [0.075, -0.4, 0.17], [-0.9, -0.05, 0.35], [0, 0.95, 0.25], 'easy', 0.3);
    hand(P, 'R', k, [0.075, -0.375, 0.185], [-0.9, -0.05, 0.35], [0, 0.95, 0.25], 'easy', 0.3);
    to(P, 'head', k, 0.12, 0, 0);
    face(P, k, 0.1, 0, 0, 0.35, 0, 0.5);
  },
  pray(P, k, t, w) {
    // before them: on the knees, palms together, and now and then a bow
    const u = ss(0.86, 0.9, (t * 0.05 + w.seed) % 1) * (1 - ss(0.94, 0.99, (t * 0.05 + w.seed) % 1));
    kneel(P, k, 0.1 + 0.3 * u);
    for (const s of ['L', 'R'])
      hand(P, s, k, [0.013, -0.09 + 0.09 * u, 0.2], [0, 0.93, 0.32], [-1, 0, 0], [0.12, 0, 0, 0, 0], 0.28);
    to(P, 'head', k, 0.15 + 0.3 * u, 0, 0);
    face(P, k, 0.15, 0, 0, 0.3 + 0.5 * u, 0, 0.35);
  },
  give(P, k, t, w) {
    kneel(P, k, 0.16);
    // the bowl is raised to the forehead with a wish, and then held out
    const u = ss(-0.2, 0.3, slow(t * 0.3 + w.seed * 4));
    hand(
      P,
      'L',
      k,
      [mix(0.07, 0.09, u), mix(0.07, -0.08, u), mix(0.21, 0.36, u)],
      [-0.5, 0.15, 0.85],
      [-0.15, 0.95, 0.1],
      'cup',
      0.35,
    );
    hand(
      P,
      'R',
      k,
      [mix(0.07, 0.07, u), mix(0.07, -0.08, u), mix(0.23, 0.4, u)],
      [-0.5, 0.15, 0.85],
      [-0.15, 0.95, 0.1],
      'cup',
      0.35,
    );
    to(P, 'head', k, mix(0.42, -0.08, u), 0, 0);
    face(P, k, 0.4);
  },
  sit(P, k, t, w) {
    seat(P, k, on(w, 0.45), w.seat && w.seat < 0.2 ? { ahead: 0.44, apart: 0.16, lean: -0.12, knee: 0.18 } : {});
    for (const s of ['L', 'R'])
      hand(
        P,
        s,
        k * 0.9,
        [0.15, -0.415 + (w.lap ?? 0) + 0.45 * max(0, 0.45 - (w.seat || 0.45)), 0.24],
        [-0.25, -0.12, 0.96],
        [-0.1, -0.98, -0.12],
        'open',
        0.35,
      );
    (void t, w);
  },
  eat(P, k, t, w) {
    // on a low stool with a bowl of noodles: down for some, up to the mouth, chew, look at the others
    seat(P, k, on(w, 0.36), { ahead: 0.33, apart: 0.17, knee: 0.22, lean: 0.24 });
    const f = (t * 0.17 + w.seed * 7) % 1,
      up = ss(0.05, 0.16, f) * (1 - ss(0.3, 0.42, f)) + ss(0.52, 0.6, f) * (1 - ss(0.7, 0.78, f));
    hand(P, 'L', k, [0.13, -0.32, 0.33], [-0.5, 0, 0.85], [-0.3, 0.9, 0], 'cup', 0.3);
    hand(P, 'R', k, [mix(0.07, 0.07, up), mix(-0.22, 0.06, up), mix(0.35, 0.24, up)], [-0.35, mix(-0.4, 0.15, up), mix(0.8, 0.35, up)], [-0.5, -0.5, -0.5], 'pinch', mix(0.35, 0.5, up)); // prettier-ignore
    const look = ss(0.8, 0.9, f);
    to(P, 'head', k * (1 - look), mix(0.45, 0.22, up), 0, 0);
    face(
      P,
      k,
      0.15 + 0.4 * look,
      0.5 * ss(0.12, 0.2, f) * (1 - ss(0.26, 0.32, f)) + 0.08 * max(0, sin(t * 9)) * (1 - up),
      0,
      0,
      null,
      0.3 * (1 - look),
    );
    if (look > 0.5 && h1(w.seed * 7) < 0.6) speak(P, k * 0.4, t, w.seed);
  },
  drink(P, k, t) {
    const u = k * ss(0, 0.5, t) * (1 - ss(2.4, 3, t));
    hand(P, 'R', u, [0.07, 0.03, 0.22], [-0.6, 0.35, 0.3], [-0.5, 0, -0.5], 'cup', 0.55);
    to(P, 'head', u * ss(0.4, 0.8, t), -0.18, 0, 0);
    face(P, u, 0, 0.3, 0.1, 0.4);
  },
  cook(P, k, t, w) {
    // the wok in the left hand: stirred, drawn back, flicked up, and what is in it caught again; the ladle in the right goes round
    const f = toss(t),
      a = t * 5.2,
      off = f.off;
    plus(P, 'chest', k, 0.16 - 0.05 * f.up);
    hand(P, 'L', k, [0.24, -0.27 + f.y, 0.33 + f.z], [-0.62, 0.12 + f.tip * 0.8, 0.75], [0, 1, -0.3 * f.tip], 'stick', 0.6);
    hand(
      P,
      'R',
      k,
      [
        0.03 + 0.03 * cos(a) * (1 - off) + 0.05 * off,
        -0.17 + 0.012 * sin(a * 2) + 0.05 * off,
        0.4 + 0.03 * sin(a) * (1 - off) - 0.04 * off,
      ],
      [-0.4, -0.45, 0.8],
      [-0.6, -0.4, -0.3],
      'stick',
      0.5,
    );
    to(P, 'head', k, 0.42 - 0.3 * f.high, 0, 0.1 * slow(t * 0.4));
    face(P, k, 0.1 + 0.3 * off, 0, 0.3 * f.high, 0.15, 0, 0.35 - 0.3 * f.high);
    void w;
  },
  chop(P, k, t) {
    const c = abs(sin(t * 7)) * ss(-0.1, 0.2, slow(t * 0.5));
    plus(P, 'chest', k, 0.2);
    hand(P, 'R', k, [0.09, -0.36 + 0.07 * c, 0.33], [-0.15, -0.15, 0.95], [-0.9, -0.1, 0], 'stick', 0.4);
    hand(P, 'L', k, [0.07, -0.38, 0.33], [-0.6, -0.3, 0.75], [-0.1, -0.95, 0], 'pinch', 0.35);
    to(P, 'head', k, 0.5, 0, 0);
  },
  sweep(P, k, t) {
    const a = sin(t * 2.6);
    plus(P, 'chest', k, 0.26, 0, 0.22 * a);
    plus(P, 'pel', k, 0, 0, 0.1 * a);
    hand(P, 'R', k, [0.02 - 0.1 * a, -0.2, 0.3], [-0.2, -0.75, 0.4], [-0.6, 0, -0.6], 'stick', 0.5);
    hand(P, 'L', k, [0.06 + 0.16 * a, -0.42, 0.34], [-0.1, -0.8, 0.4], [-0.6, 0.1, -0.6], 'stick', 0.3);
    to(P, 'head', k, 0.4, 0, 0.1 * a);
  },
  mend(P, k, t, w) {
    // a net over the knees, the needle goes through and pulls tight
    tailor(P, k, 0.26);
    const f = (t * 0.55 + w.seed) % 1,
      u = ss(0.1, 0.5, f) * (1 - ss(0.75, 0.98, f));
    hand(P, 'L', k, [0.1, -0.27, 0.28], [-0.55, 0.1, 0.75], [-0.4, 0.75, -0.2], 'pinch', 0.3);
    hand(
      P,
      'R',
      k,
      [mix(0.02, 0.24, u), mix(-0.25, -0.1, u), mix(0.29, 0.33, u)],
      [-0.6, mix(-0.1, 0.4, u), 0.6],
      [-0.4, -0.7, -0.2],
      'pinch',
      0.4,
    );
    to(P, 'head', k, 0.5, 0, mix(0.05, -0.08, u));
    face(P, k, 0.05, 0, 0, 0.2, 0, 0.4);
  },
  weave(P, k, t, w) {
    // at the loom: the shuttle goes through from one hand to the other, then both beat the weft home
    const f = (t * 0.42 + w.seed) % 1,
      side = floor(t * 0.42 + w.seed) % 2 ? 1 : -1,
      out = ss(0.02, 0.22, f) * (1 - ss(0.3, 0.5, f)),
      beat = ss(0.55, 0.66, f) * (1 - ss(0.72, 0.9, f));
    seat(P, k, on(w, 0.48), { lean: 0.26 + 0.05 * beat, ahead: 0.42 });
    for (const [s, m] of [['L', 1], ['R', -1]]) hand(P, s, k, [0.17 + 0.16 * out * (m === side ? 1 : 0.3), -0.18 - 0.03 * beat, 0.44 - 0.1 * beat], [-0.2, -0.05, 0.95], [-0.3, -0.9, 0], m === side && out > 0.2 ? 'pinch' : 'stick', 0.5); // prettier-ignore
    to(P, 'head', k, 0.38, 0, -0.12 * side * out);
    face(P, k, 0.08, 0, 0, 0.1, side * out * 0.4, 0.35);
  },
  plant(P, k, t, w) {
    // bent double, backwards through the mud: a pinch of seedlings from the left hand, pressed in with the right
    const f = (t * 0.62 + w.seed * 3) % 1,
      dn = ss(0.2, 0.45, f) * (1 - ss(0.6, 0.85, f));
    to(P, 'hip', k, 0, 0.8, -0.24);
    to(P, 'pel', k, 0.62, 0, 0);
    to(P, 'chest', k, 1.25, 0, 0.06 * sin(t * 0.62 * TAU));
    to(P, 'footL', k, 0.17, 0.08, 0.03, 0, 0.2);
    to(P, 'footR', k, -0.17, 0.08, -0.06, 0, 0.2);
    hand(P, 'L', k, [0.16, -0.1, 0.33], [-0.4, 0.3, 0.7], [-0.4, 0.4, -0.6], 'stick', 0.45);
    hand(
      P,
      'R',
      k,
      [mix(0.02, 0.14, dn), mix(-0.03, 0.12, dn), mix(0.36, 0.52, dn)],
      [0, 0.35, 0.93],
      [-0.7, 0, 0],
      'pinch',
      0.3,
    );
    to(P, 'head', k, 0.95, 0, 0);
  },
  reap(P, k, t, w) {
    // the sickle: gather a bunch with the left, one pull with the right, lay it down behind
    const f = (t * 0.45 + w.seed * 5) % 1,
      pull = ss(0.25, 0.42, f) * (1 - ss(0.5, 0.65, f)),
      lay = ss(0.55, 0.72, f) * (1 - ss(0.85, 1, f));
    to(P, 'hip', k, 0, 0.8, -0.18);
    to(P, 'pel', k, 0.45, 0, 0);
    to(P, 'chest', k, 0.95 - 0.25 * lay, 0, 0.45 * lay);
    to(P, 'footL', k, 0.17, 0.08, 0.14, 0, 0.2);
    to(P, 'footR', k, -0.17, 0.08, -0.12, 0, 0.3);
    hand(P, 'L', k, [mix(0.05, 0.34, lay), mix(-0.12, -0.2, lay), 0.4], [-0.35, 0, 0.9], [-0.6, 0.2, -0.3], 'stick', 0.35);
    hand(P, 'R', k, [mix(0.02, 0.24, pull), -0.15, mix(0.45, 0.24, pull)], [-0.5, 0.1, 0.8], [-0.2, -0.9, 0], 'stick', 0.55);
    to(P, 'head', k, 0.75 - 0.3 * lay, 0, 0.2 * lay);
  },
  chess(P, k, t, w) {
    seat(P, k, on(w, 0.4), { lean: 0.34, ahead: 0.3, apart: 0.18, knee: 0.3 });
    const f = (t * 0.045 + w.seed * 11) % 1,
      go = ss(0.8, 0.85, f) * (1 - ss(0.93, 0.98, f));
    hand(P, 'L', k, [0.1, -0.38, 0.27], [-0.6, 0, 0.6], [0, -0.9, 0], 'easy', 0.45);
    hand(
      P,
      'R',
      k,
      [mix(0.06, 0.03, go), mix(-0.1, -0.27, go), mix(0.24, 0.47, go)],
      [mix(-0.35, -0.1, go), mix(0.9, -0.35, go), mix(0.05, 0.9, go)],
      [-0.3, mix(0, -0.9, go), mix(-0.9, 0, go)],
      go > 0.5 ? 'pinch' : 'easy',
      0.5,
    ); // chin in hand
    to(P, 'head', k, 0.42, 0.04, 0.05 * slow(t * 0.3));
    face(P, k, 0.05, 0, -0.25 + 0.4 * go, 0.1, 0, 0.4);
  },
  watch(P, k, t, w) {
    // looking on with the arms behind the back
    for (const s of ['L', 'R']) {
      to(P, 'arm' + s, k, -0.42, 0.1, -0.5, 0.75, 0.4);
    }
    plus(P, 'chest', k, 0.06);
    to(P, 'head', k, 0.25, null, null);
    (void t, w);
  },
  // rate: strokes a second, for who plays to a song
  drum(P, k, t, w) {
    // a long drum hung in front, both hands on the skin
    const b = t * 2 * PI * (w.rate ?? 1.9),
      l = max(0, sin(b)) ** 2,
      r = max(0, sin(b + PI + 0.7 * sin(b / 4))) ** 2;
    hand(P, 'L', k, [0.17, -0.27 + 0.09 * l, 0.27], [-0.35, -0.2, 0.85], [-0.1, -0.95, 0], 'open', 0.5);
    hand(P, 'R', k, [0.1, -0.24 + 0.1 * r, 0.32], [-0.35, -0.2, 0.85], [-0.1, -0.95, 0], 'open', 0.5);
    plus(P, 'chest', k, 0.05 + 0.04 * sin(b / 2), 0.05 * sin(b / 2), 0);
    plus(P, 'hip', k, 0.02 * sin(b / 2), -0.02 * abs(sin(b / 2)), 0);
    plus(P, 'head', k, 0.06 * sin(b), 0, 0);
    face(P, k, 0.75, 0.2);
  },
  dance(P, k, t, w) {
    // slow hands with the fingers bent back, knees soft, the weight from one leg to the other: everybody in the row does the same
    const f = t / 4.8,
      a = sin(f * TAU),
      c = cos(f * TAU),
      up = ss(-0.3, 0.3, a);
    to(P, 'hip', k, 0.035 * a, 0.84 - 0.02 * abs(c), 0);
    to(P, 'pel', k, 0, -0.05 * a, 0.12 * a);
    to(P, 'chest', k, -0.02, 0.05 * a, -0.08 * a);
    const lift = max(0, c) ** 3;
    to(P, 'footL', k, 0.1, 0.08 + 0.05 * lift, 0.05, 0.1 * lift, 0.5);
    to(P, 'footR', k, -0.1, 0.08 + 0.05 * max(0, -c) ** 3, 0.0, 0, 0.5);
    to(P, 'knee', k, 0.35, 0.35);
    for (const [s, u] of [['L', up], ['R', 1 - up]]) // one hand high with the palm out, the other low with the palm up
      hand(P, s, k, [mix(0.3, 0.33, u), mix(-0.27, 0.12, u), mix(0.27, 0.2, u)], [mix(0.45, 0.35, u), mix(-0.45, 0.85, u), mix(0.6, -0.15, u)], [mix(0.2, 0.3, u), mix(0.7, 0.1, u), mix(0.6, 0.9, u)], [0.5, 0.15, -0.12, -0.15, -0.16], 0.6); // prettier-ignore
    to(P, 'head', k, -0.02, 0.1 * a, -0.22 * a);
    face(P, k, 0.45, 0, 0.15, 0);
    void w;
  },
  strum(P, k, t, w) {
    const s = sin(t * 2 * PI * (w.rate ?? 2.1));
    hand(P, 'L', k, [0.36, -0.12 + 0.02 * slow(t * 0.9), 0.24], [-0.35, 0.6, 0.5], [-0.3, 0.4, -0.8], 'stick', 0.35);
    hand(P, 'R', k, [0.07, -0.3 + 0.045 * s, 0.24], [-0.75, -0.4, 0.3], [0, 0, -1], 'pinch', 0.6);
    plus(P, 'chest', k, 0.05, 0.03 * sin(t * PI * 1.05), 0);
    plus(P, 'head', k, 0.05 * abs(sin(t * PI * 1.05)), 0.05 * slow(t * 0.7), 0.15);
    face(P, k, 0.35, 0.25 + 0.3 * max(0, slow(t * 2.2)), 0.2, 0.3 * ss(0, 0.6, slow(t * 0.33)));
  },
  khaen(P, k, t, w) {
    // both hands round the wind chest, the fingers on the holes of the pipes; the whole body goes with the breath, in and out
    const b = slow(t * 1.6 + w.seed),
      f = (i) => 0.12 + 0.34 * ss(-0.2, 0.5, sin(t * (5.1 + i * 1.3) + i * 2.1));
    for (const s of ['L', 'R']) {
      const o = s === 'L' ? 0 : 5;
      hand(P, s, k, [0.075, -0.035, 0.225], [-0.35, 0.72, 0.5], [-0.95, 0, -0.25], [0.35, f(o), f(o + 1), f(o + 2), 0.4], 0.5);
    }
    plus(P, 'pel', k, 0, 0, 0.03 * slow(t * 0.8));
    plus(P, 'chest', k, 0.05 + 0.05 * b, 0.05 * slow(t * 0.8), 0.04 * slow(t * 0.8));
    to(P, 'head', k, 0.06 + 0.05 * b, 0.04 * slow(t * 0.8), 0.05);
    face(P, k, 0, 0.12, 0.25, 0.85);
  },
  clap(P, k, t, w) {
    const c = abs(sin(t * PI * 1.9 + w.seed)) * 0.1;
    for (const s of ['L', 'R']) hand(P, s, k, [0.02 + c, -0.13, 0.27], [-0.05, 0.6, 0.75], [-1, 0, 0.1], 'open', 0.4);
    face(P, k, 0.8, 0.2);
  },
  photo(P, k, t) {
    const u = k * ss(0, 0.4, t) * (1 - ss(3.4, 4, t));
    for (const s of ['L', 'R']) hand(P, s, u, [0.08, 0.05, 0.34], [-0.4, 0.75, 0.4], [-0.5, 0, 0.6], 'phone', 0.4);
    to(P, 'head', u, 0, 0, 0);
  },
  direct(P, k, t, w) {
    // an officer at a junction: one arm stops, the other brings them on
    const f = (t * 0.09 + w.seed) % 1,
      stop = f < 0.5 ? 1 : 0,
      b = max(0, sin(t * 4.2));
    hand(P, 'L', k * stop, [0.36, 0.05, 0.36], [0.1, 0.95, 0.2], [0, 0.1, 1], 'open', 0.5);
    hand(
      P,
      'R',
      k * (1 - stop),
      [mix(0.5, 0.22, b), 0.02, mix(0.12, 0.2, b)],
      [mix(0.95, -0.3, b), mix(0.05, 0.8, b), 0.2],
      [-0.4, 0, -0.6],
      'open',
      0.6,
    );
    face(P, k * ss(0.4, 0.6, slow(t * 0.7)), -0.1, 0.6); // the whistle
  },
  hammer(P, k, t) {
    const a = ss(-0.6, 1, sin(t * 6.5));
    squat(P, k, 0.4);
    hand(P, 'R', k, [0.14, mix(-0.32, 0.0, a), mix(0.36, 0.27, a)], [-0.05, mix(-0.1, 0.8, a), 0.7], [-0.9, 0, 0], 'stick', 0.4);
    hand(P, 'L', k, [0.06, -0.37, 0.36], [-0.5, -0.4, 0.7], [-0.4, -0.7, 0], 'pinch', 0.3);
    to(P, 'head', k, 0.5, 0, 0);
  },
  shovel(P, k, t) {
    const a = sin(t * 2.4);
    plus(P, 'chest', k, 0.42 + 0.14 * a, 0, -0.2 * a);
    to(P, 'hip', k, 0, 0.82, -0.06);
    to(P, 'footL', k, 0.15, 0.08, 0.2, 0, 0.1);
    to(P, 'footR', k, -0.13, 0.08, -0.14, 0, 0.3);
    hand(P, 'R', k, [0.13, -0.2 + 0.05 * a, 0.17], [-0.4, -0.6, 0.6], [-0.4, 0, -0.8], 'stick', 0.5);
    hand(P, 'L', k, [0.1, -0.32 + 0.1 * a, 0.44], [-0.4, -0.5, 0.7], [-0.4, 0.6, -0.4], 'stick', 0.3);
    to(P, 'head', k, 0.4, 0, 0);
  },
  // round and round in a wide pan or a vat, with both hands on a long stick
  stir(P, k, t) {
    const a = sin(t * 2.6),
      b = Math.cos(t * 2.6);
    plus(P, 'chest', k, 0.34 + 0.05 * b, 0, -0.12 * a);
    to(P, 'hip', k, 0.02 * a, 0.89, -0.05);
    to(P, 'footL', k, 0.14, 0.08, 0.14, 0, 0.12);
    to(P, 'footR', k, -0.13, 0.08, -0.1, 0, 0.25);
    hand(P, 'R', k, [0.1 + 0.03 * a, -0.16 + 0.02 * b, 0.2 + 0.05 * b], [-0.4, -0.6, 0.6], [-0.4, 0, -0.8], 'stick', 0.5);
    hand(P, 'L', k, [0.08 - 0.07 * a, -0.3, 0.54 + 0.05 * b], [-0.4, -0.5, 0.7], [-0.4, 0.6, -0.4], 'stick', 0.3);
    to(P, 'head', k, 0.42, 0, 0);
  },
  squat(P, k, t, w) {
    squat(P, k);
    for (const s of ['L', 'R']) hand(P, s, k, [0.13, -0.24, 0.34], [-0.55, -0.4, 0.6], [-0.2, -0.8, -0.2], 'easy', 0.4);
    (void t, w);
  },
  lie(P, k) {
    // on the back on the sand, one arm under the head; whoever places the body tilts it
    for (const s of ['L', 'R']) to(P, 'foot' + s, k, s === 'L' ? 0.1 : -0.1, 0.05, 0.02, -0.5, 0.35);
    hand(P, 'R', k, [0.13, 0.22, -0.1], [-0.9, 0.2, 0], [0, 0, 1], 'easy', 0.95);
    face(P, k, 0.2, 0, 0, 0.95);
  },
  doze(P, k, t, w) {
    // on the back in a hammock (shapes.js): hips lowest, one hand on the belly, one behind the head
    const a = 0.012 * sin(t * 1.3 + w.seed * 9);
    to(P, 'hip', k, 0, 0.55, -0.08);
    to(P, 'pel', k, -0.95, 0, 0);
    to(P, 'chest', k, -0.2 + a, 0, null);
    to(P, 'footL', k, 0.09, 0.8, 0.72, 0.95, 0.2);
    to(P, 'footR', k, -0.07, 0.83, 0.73, 0.95, 0.15);
    to(P, 'knee', k, 0.1, 0.1);
    hand(P, 'L', k, [0.02, -0.33, 0.16 + a], [-0.9, -0.2, 0.1], [0, 0, -1], 'easy', 0.5);
    hand(P, 'R', k, [0.12, 0.2, -0.08], [-0.9, 0.2, 0], [0, 0, 1], 'easy', 0.95);
    to(P, 'head', k, 0.35, 0.25, 0.1);
    face(P, k, 0.1, 0.05, 0, 1);
  },
  recline(P, k, t, w) {
    // back in a deck chair (45 degrees), heels on a stool 0.4 m high, 0.85 m in front of the seat: the feet are being rubbed
    const a = 0.01 * sin(t * 1.2 + w.seed * 9);
    to(P, 'hip', k, 0, on(w, 0.5) + 0.01, -0.1);
    to(P, 'pel', k, -0.8, 0, 0);
    to(P, 'chest', k, -0.06 + a, 0, null);
    to(P, 'footL', k, 0.1, 0.475, 0.8, 0.95, 0.15);
    to(P, 'footR', k, -0.1, 0.475, 0.8, 0.95, 0.15);
    to(P, 'knee', k, 0.08, 0.08);
    hand(P, 'L', k, [0.06, -0.36, 0.17 + a], [-0.9, -0.25, 0.15], [0, -0.2, -1], 'easy', 0.45);
    hand(P, 'R', k, [0.1, -0.31, 0.17 + a], [-0.9, -0.2, 0.15], [0, -0.2, -1], 'easy', 0.45);
    to(P, 'head', k, 0.38, 0.12 * slow(t * 0.12 + w.seed * 5), 0.04);
    face(P, k, 0.25, 0, 0, 0.55 + 0.4 * ss(-0.2, 0.3, slow(t * 0.1 + w.seed * 7)));
  },
  rub(P, k, t, w) {
    // on a low stool before somebody's feet: both thumbs up and down one sole, then the other
    const a = t * 2.1 + w.seed * 5,
      side = 0.09 * clamp(slow(t * 0.16 + w.seed * 3) * 4, -1, 1);
    seat(P, k, on(w, 0.36), { apart: 0.33, ahead: 0.2, lean: 0.4, knee: 0.75 });
    for (const s of ['L', 'R']) {
      const m = s === 'L' ? 1 : -1;
      hand(
        P,
        s,
        k,
        [0.055 + m * side, -0.2 + 0.03 * sin(a + (m > 0 ? 0 : PI)), 0.47],
        [-0.35, 0.35, 0.86],
        [-0.9, 0, 0.3],
        'cup',
        0.35,
      );
    }
    plus(P, 'chest', k, 0.02 * sin(a), 0, 0);
    to(P, 'head', k, 0.35, side, 0);
  },
  // three who play on a mat. The instruments hang in the space of the chest (hold.js), so the hands stay on them however one sways
  salo(P, k, t) {
    // a coconut fiddle stands before the left knee: the left hand on its neck, the right one draws the bow across
    const b = sin(t * 2.6) * 0.8 + sin(t * 5.2 + 0.6) * 0.2;
    tailor(P, k);
    hand(P, 'L', k, [0.1, -0.1 + 0.035 * slow(t * 0.8), 0.27], [-0.8, 0.25, 0.5], [-0.3, 0, -0.95], 'stick', 0.35);
    hand(P, 'R', k, [0.2 + 0.12 * b, -0.37, 0.3], [-0.45, -0.25, 0.85], [-0.6, -0.75, 0], 'pinch', 0.4);
    plus(P, 'chest', k, 0.03, 0.03 * b, 0.02 * b);
    to(P, 'head', k, 0.22, 0.12, 0.08 * slow(t * 0.5));
  },
  sueng(P, k, t) {
    const s = sin(t * TAU * 2.1);
    tailor(P, k);
    hand(P, 'L', k, [0.36, -0.2, 0.255 + 0.006 * slow(t * 0.9)], [-0.3, 0.85, 0.2], [-0.2, 0.2, -0.95], 'stick', 0.35);
    hand(P, 'R', k, [0.07, -0.3 + 0.03 * s, 0.24], [-0.75, -0.4, 0.3], [0, 0, -1], 'pinch', 0.6);
    plus(P, 'chest', k, 0.03, 0.02 * sin(t * PI * 1.05), 0);
    to(P, 'head', k, 0.25, 0.1 * slow(t * 0.4), 0.1);
  },
  taphon(P, k, t) {
    // a barrel drum lies across the lap, a skin at either end
    const b = t * TAU * 1.05,
      l = max(0, sin(b)) ** 2,
      r = max(0, sin(2 * b + PI)) ** 2;
    tailor(P, k);
    hand(P, 'L', k, [0.268 + 0.07 * l, -0.33, 0.15], [-0.2, -0.1, 0.95], [-1, 0, -0.15], 'open', 0.5);
    hand(P, 'R', k, [0.268 + 0.07 * r, -0.33, 0.15], [-0.2, -0.1, 0.95], [-1, 0, -0.15], 'open', 0.5);
    plus(P, 'chest', k, 0.02, 0, 0.02 * sin(b));
    to(P, 'head', k, 0.12 + 0.05 * sin(b), 0.2 * slow(t * 0.3), 0);
    face(P, k, 0.45);
  },
  angle(P, k, t, w) {
    // a long rod in both hands, eyes on the line; now and then it is lifted a little
    const u = 0.05 * ss(0.6, 0.95, slow(t * 0.35 + w.seed * 6));
    hand(P, 'R', k, [0.1, -0.3 + u, 0.24], [-0.5, 0.1, 0.8], [-0.75, -0.2, -0.3], 'stick', 0.4);
    hand(P, 'L', k, [0.06, -0.2 + u * 1.6, 0.4], [-0.5, 0.2, 0.8], [-0.7, -0.2, -0.3], 'stick', 0.3);
    to(P, 'head', k, 0.08, 0.1 * slow(t * 0.2), 0);
  },
  knead(P, k, t, w) {
    // thumbs into the sole of a foot, one after the other
    seat(P, k, on(w, 0.36), { ahead: 0.34, apart: 0.2, knee: 0.3, lean: 0.3 });
    const a = sin(t * 3.1);
    hand(P, 'L', k, [0.07, -0.22 + 0.025 * a, 0.45], [-0.35, 0.2, 0.9], [-0.7, -0.4, 0], 'cup', 0.4);
    hand(P, 'R', k, [0.07, -0.22 - 0.025 * a, 0.45], [-0.35, 0.2, 0.9], [-0.7, -0.4, 0], 'cup', 0.4);
    to(P, 'head', k, 0.32, 0.06 * slow(t * 0.3), 0);
  },
  kick(P, k, t) {
    // takraw: the ball comes down on the inside of the foot
    const f = (t * 0.8) % 1,
      u = ss(0.25, 0.45, f) * (1 - ss(0.55, 0.8, f));
    to(P, 'footR', k * u, -0.02, 0.62, 0.3, 0.1, 1.3);
    to(P, 'knee', k * u, null, 0.8);
    to(P, 'hip', k, 0.05 * u, 0.86 + 0.03 * u, 0);
    plus(P, 'chest', k * u, 0.05, -0.1, 0);
    to(P, 'armL', k, 0, 0.6 + 0.4 * u, 0, 0.6);
    to(P, 'armR', k, 0, 0.6 + 0.5 * u, 0, 0.6);
    to(P, 'head', k, 0.25 - 0.6 * (1 - u), 0, 0);
  },
  taichi(P, k, t) {
    const a = sin(t * 0.5),
      b = cos(t * 0.5);
    to(P, 'hip', k, 0.1 * a, 0.78, 0);
    to(P, 'footL', k, 0.26, 0.08, 0.05, 0, 0.3);
    to(P, 'footR', k, -0.26, 0.08, 0.05, 0, 0.3);
    to(P, 'chest', k, 0, 0, 0.4 * a);
    hand(P, 'L', k, [0.16 - 0.12 * a, -0.12 + 0.1 * b, 0.4], [-0.3, 0.55, 0.7], [0, 0, 1], 'open', 0.45);
    hand(P, 'R', k, [0.16 + 0.12 * a, -0.12 - 0.1 * b, 0.4], [-0.3, 0.55, 0.7], [0, 0, 1], 'open', 0.45);
    to(P, 'head', k, 0.05, 0, 0.3 * a);
  },
  // ---- for people with a story (js/play/missions/bodies.js) ----
  offer(P, k, t, w) {
    // hands something over as one should, with both hands, and a small bow with it
    const u = k * ss(0, 0.6, t) * (1 - ss(2.6, 3.3, t)),
      far = ss(0.3, 1.1, t);
    for (const s of ['L', 'R'])
      hand(P, s, u, [0.09, mix(-0.27, -0.2, far), mix(0.24, 0.42, far)], [-0.2, 0.18, 0.95], [-0.25, 0.95, -0.1], 'cup', 0.2);
    plus(P, 'chest', u, 0.13 * far);
    to(P, 'head', u, 0.16, 0, 0);
    face(P, u, 0.35);
    void w;
  },
  lean(P, k, t, w) {
    // both hands on a counter, the weight on them
    const q = 0.02 * slow(t * 0.3 + w.seed * 9);
    for (const s of ['L', 'R']) hand(P, s, k, [0.21, -0.4 + q, 0.3], [0.12, -0.12, 0.98], [0, -1, 0], 'open', 0.4);
    plus(P, 'chest', k, 0.17);
    plus(P, 'head', k, -0.1, 0.05 * slow(t * 0.17 + w.seed * 5), 0);
    plus(P, 'shrug', k, 0.12, 0.12);
  },
  steer(P, k, t, w) {
    // at the wheel, the bars or the long arm of a boat's engine
    seat(P, k, on(w, 0.45), { ahead: 0.42, apart: 0.14, lean: 0.04, knee: 0.12 });
    const q = 0.02 * slow(t * 0.9 + w.seed * 9);
    hand(P, 'L', k, [0.19, -0.2 + q, 0.4], [-0.15, 0.2, 0.95], [0, -0.9, 0.3], 'stick', 0.35);
    hand(P, 'R', k, [0.19, -0.2 - q, 0.4], [-0.15, 0.2, 0.95], [0, -0.9, 0.3], 'stick', 0.35);
  },
  write(P, k, t, w) {
    // slowly, in a book that lies before one, and looks up at every full stop
    const line = (t * 0.22 + w.seed) % 1,
      up = ss(0.86, 0.92, line) * (1 - ss(0.97, 1, line));
    hand(P, 'L', k, [0.2, -0.38, 0.31], [-0.35, -0.15, 0.9], [0, -1, 0], 'open', 0.35);
    hand(P, 'R', k, [0.16 - 0.14 * line + 0.006 * sin(t * 17), -0.35 + 0.004 * sin(t * 23), 0.31], [-0.35, -0.3, 0.85], [-0.6, -0.7, 0], 'pinch', 0.3); // prettier-ignore
    plus(P, 'chest', k, 0.15);
    to(P, 'head', k * (1 - up), 0.5, 0, -0.08);
    face(P, k * (1 - up), 0, 0, 0, 0.15, 0, 0.6);
  },
  peruse(P, k, t, w) {
    // reads a paper held in both hands
    for (const s of ['L', 'R']) hand(P, s, k, [0.1, -0.17, 0.33], [-0.3, 0.75, 0.55], [-0.75, 0.25, -0.5], 'pinch', 0.25);
    to(P, 'head', k, 0.36 + 0.03 * slow(t * 0.4), 0, 0.09 * sin(t * 1.1 + w.seed * 6));
    face(P, k, null, 0, 0.1, 0.1, 0, 0.5);
  },
  tinker(P, k, t, w) {
    // both hands in the works of something at the height of the belt
    const a = sin(t * 5.2 + w.seed * 9) * ss(-0.1, 0.4, slow(t * 0.45 + w.seed * 3));
    hand(P, 'L', k, [0.15, -0.3, 0.34], [-0.4, -0.1, 0.9], [-0.7, 0.3, 0], 'cup', 0.35);
    hand(P, 'R', k, [0.1, -0.26 + 0.02 * a, 0.37], [-0.35 + 0.3 * a, -0.2, 0.9], [-0.6, -0.5 * a, 0], 'pinch', 0.4);
    plus(P, 'chest', k, 0.24);
    to(P, 'head', k, 0.42, 0.05 * a, 0.05);
    face(P, k, 0, 0, -0.25, 0.1, 0, 0.5);
  },
};
export const LAST = {
  offer: 3.3,
  wai: 2.1,
  wave: 2.8,
  point: 3.6,
  fist: 2.5,
  laugh: 3,
  startle: 1.6,
  bumped: 1.5,
  sweat: 2.2,
  drink: 3,
  photo: 4,
};
export const PROP = {
  phone: ['phone', 'R'], call: ['phone', 'R'], photo: ['phone', 'R'], brolly: ['brolly', 'R'], bag: ['bag', 'R'], tray: ['tray', 'L'],
  bowl: ['almsbowl', 'L'], give: ['rice', 'L'], eat: ['noodles', 'L', 'sticks', 'R'], drink: ['cup', 'R'], cook: ['wok', 'L'], // the ladle: company.js
 
  chop: ['cleaver', 'R'], halt: ['paddle', 'R'], sweep: ['broom', 'R'], mend: ['net', 'L', 'needle', 'R'], plant: ['seedlings', 'L'], reap: ['bunch', 'L', 'sickle', 'R'],
  drum: ['longdrum', ''], strum: ['guitar', ''], khaen: ['khaen', ''], angle: ['rod', 'R'], salo: ['salo', 'chest', 'bow', 'R'], sueng: ['sueng', 'chest'], taphon: ['taphon', 'chest'], hammer: ['hammer', 'R'], shovel: ['shovel', 'R'], stir: ['stirrer', 'R'],
}; // prettier-ignore
/** acts that hold both feet in place: nobody walks while doing them */
export const FIXED = new Set(
  'give lap pray sit steer eat mend weave knead recline rub salo sueng taphon angle plant reap chess hammer shovel stir squat lie doze kick taichi dance cook chop'.split(
    ' ',
  ),
);
