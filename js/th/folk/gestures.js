// What people do while they talk to somebody: small things, each once, and then the hands are at rest again. They last as long as LAST in acts.js
// says and come and go by themselves. Written like the acts there; heights in the space of the chest: the chin 0.12, the belt -0.35.
import { clamp, mix, slow, ss, h1 } from './pose.js';
import { GRIP, face, glance, hand, plus, to } from './reach.js';

const { sin, abs } = Math;
// there by `a` seconds, gone again by `end`: hands need more than half a second for the way up, or they whip
const once = (k, t, a, end, off = 0.6) => k * ss(0, a, t) * (1 - ss(end - off, end, t));
// 1 for a moment about `at`
const beat = (t, at, w) => ss(at - w, at, t) * (1 - ss(at, at + w, t));

/** how many seconds each goes on for */
export const TIMES = {
  dust: 2.6, stumble: 1.5, smile: 2.6, wink: 2, salute: 2.4, shout: 2.8, whistle: 2.8, beckon: 3, raise: 2.4, cheer: 2.4, count: 3.8, take: 2.8, pick: 2.8, stamp: 2.6,
  open: 3, close: 2.6, touch: 3, press: 2.4, key: 2.8, wear: 2.6, hold: 3.4, pour: 3.4, pull: 3, fan: 3.4, tell: 3, laugh: 3, point: 3, wave: 2.8,
}; // prettier-ignore

/** how far a mouth is open that says something, t seconds from the first word: some four syllables a second, no two alike; between words the lips meet */
export const syllables = (t) => (0.12 + (0.5 + 0.25 * sin(t * 9.1)) * (0.5 + 0.5 * sin(t * 25 - 1.2 + 1.6 * sin(t * 7.3)))) * ss(-0.95, -0.7, sin(t * 3.4 + 0.3)); // prettier-ignore
/** somebody who talks. Most of what is said is said without the hands; now and then one of them says it too, low, before the belly */
export function speak(P, k, t, sd) {
  const p = t * 0.3 + sd * 31,
    n = Math.floor(p),
    f = p - n,
    on = ss(0, 0.24, f) * (1 - ss(0.6, 0.92, f)),
    kind = h1(n * 0.37 + sd * 100),
    b = sin(t * 5.1 + sd * 9) * 0.012,
    s = h1(n * 1.7 + sd * 10) < 0.65 ? 'R' : 'L';
  if (kind < 0.22) hand(P, s, on * k, [0.18, -0.27 + b, 0.27], [-0.1, 0.12, 0.98], [-0.55, 0.8, 0], 'loose', 0.2);
  else if (kind < 0.36)
    for (const q of ['L', 'R']) hand(P, q, on * k, [0.15, -0.29 + b, 0.27], [-0.22, 0.1, 0.96], [-0.85, 0.5, 0], 'loose', 0.2);
  else if (kind < 0.46) hand(P, s, on * k, [0.13, -0.2 + b, 0.26], [-0.25, 0.55, 0.75], [-0.75, 0.1, -0.5], 'pinch', 0.22);
  // half of the time it is the other one's turn
  face(P, k, null, syllables(t + sd * 60) * ss(-0.35, -0.1, slow(t * 0.35 + sd * 20)), 0.25 * slow(t * 0.9 + sd));
  plus(P, 'head', k, 0.035 * sin(t * 2.3 + sd * 7), 0.03 * slow(t * 0.8), 0.04 * slow(t * 1.1));
}

export const GESTURES = {
  // ---- standing about with somebody: what the arms do meanwhile ----
  folded(P, k, t, w) {
    // one hand in the other, low before the body, as one stands here before elders and strangers
    const b = 0.004 * sin(t * 1.5 + w.seed * 9),
      z = 0.03 * (w.belly ?? 0);
    hand(P, 'L', k, [0.045, -0.43 + b, 0.165 + z], [-0.8, -0.45, 0.25], [-0.2, 0.1, -0.95], 'easy', 0.25);
    hand(P, 'R', k, [0.065, -0.415 + b, 0.2 + z], [-0.8, -0.45, 0.2], [-0.2, 0.1, -0.95], 'easy', 0.25);
  },
  behind(P, k) {
    // one hand holds the other behind the back, at the height of the belt
    to(P, 'armL', k, -0.37, 0.22, 1.71, 0.78, -1.53);
    to(P, 'armR', k, -0.4, 0.22, 1.71, 0.86, -1.47);
    to(P, 'gripL', k, ...GRIP.easy);
    to(P, 'gripR', k, ...GRIP.easy);
    plus(P, 'chest', k, 0.02);
  },
  drowse(P, k, t, w) {
    // asleep on a chair: the chin sinks, starts up a little, sinks again
    const f = (t * 0.13 + w.seed) % 1,
      d = ss(0, 0.75, f) * (1 - ss(0.9, 0.96, f));
    plus(P, 'chest', k, 0.08 + 0.05 * d);
    to(P, 'head', k, 0.3 + 0.3 * d, 0.12, 0.1);
    face(P, k, 0.05, 0.1 * d, 0, 1);
  },
  // ---- after a fall ----
  dust(P, k, t) {
    // the dust off the trousers, one side and then the other, still bent over, and a look down at oneself
    const u = once(k, t, 0.2, 2.6, 0.8),
      turn = ss(1.15, 1.5, t),
      rub = 0.09 * sin(t * 12);
    plus(P, 'hip', u, 0, -0.02, -0.07);
    plus(P, 'pel', u, 0.3);
    plus(P, 'chest', u, 0.42, 0.1 - 0.2 * turn, 0.2 - 0.4 * turn);
    for (const s of ['L', 'R']) {
      const mine = s === 'R' ? 1 - turn : turn;
      // the one that brushes goes down the thigh and up again, the other rests above the knee
      hand(P, s, u, [0.17, -0.5 + rub * mine, 0.22 + 0.05 * (1 - mine)], [0, -1, 0.25], [-0.35, -0.1, -1], 'loose', 0.4);
    }
    to(P, 'head', u, 0.85, 0, -0.25 + 0.5 * turn);
    face(P, u, -0.1, 0.05, -0.35);
  },
  stumble(P, k, t) {
    // the arms go out for a moment to keep the balance, the knees give, and then it is over
    const u = k * ss(0, 0.12, t) * (1 - ss(0.75, 1.4, t)),
      a = sin(t * 9);
    plus(P, 'hip', u, 0, -0.06);
    plus(P, 'chest', u, 0.32 - 0.1 * a, 0.1 * a, 0.12 * a);
    to(P, 'armL', u, 0.45 + 0.35 * a, 0.62, 0.2, 0.75, 0);
    to(P, 'armR', u, 0.45 - 0.35 * a, 0.7, 0.2, 0.65, 0);
    face(P, u, -0.1, 0.4, 0.8, -0.2);
  },
  // ---- the face alone ----
  smile(P, k, t) {
    const u = once(k, t, 0.5, 2.6);
    face(P, u, 0.8, 0.02, 0.18, 0.12);
    plus(P, 'head', u, 0.07 * beat(t, 0.8, 0.45), 0.05);
  },
  wink(P, k, t) {
    const u = once(k, t, 0.45, 2);
    face(P, u, 0.75, 0, 0.2);
    plus(P, 'head', u, 0.03, 0.12);
    to(P, 'wink', u, beat(t, 0.85, 0.16));
  },
  laugh(P, k, t) {
    // the shoulders shake, the head goes back a little, and the arms stay where they are
    const u = once(k, t, 0.5, 3, 0.9),
      b = abs(sin(t * 7.5)) * (1 - ss(1.5, 2.6, t));
    plus(P, 'chest', u, 0.07 + 0.025 * b);
    plus(P, 'shrug', u, 0.1 * b, 0.1 * b);
    plus(P, 'head', u, -0.1 + 0.035 * b, 0.05);
    face(P, u, 1, 0.4 + 0.25 * b, 0.3, 0.35);
  },
  // ---- with a hand ----
  tell(P, k, t, w) {
    // an open hand explains
    const u = once(k, t, 0.6, 3),
      s = h1(w.seed * 37) < 0.7 ? 'R' : 'L',
      x = ss(0.7, 1.4, t) * (1 - ss(1.7, 2.3, t));
    hand(P, s, u, [0.17 + 0.05 * x, -0.23, 0.3], [-0.1 + 0.35 * x, 0.12, 0.93], [-0.35, 0.9, 0], 'loose', 0.25);
    plus(P, 'head', u, 0.05 * beat(t, 1.2, 0.5));
  },
  point(P, k, t, w) {
    // at w.aim, [x, z] in the space of the body; when nobody says where, somewhere to the side, and never at whom one speaks to
    const u = once(k, t, 0.65, 3, 0.8),
      own = h1(w.seed * 53) < 0.75 ? -1 : 1,
      [x, z] = w.aim || [own * 0.75, 0.66],
      s = x > 0 ? 'L' : 'R',
      a = clamp(Math.atan2(abs(x), z), 0, 1.7),
      look = once(1, t, 0.8, 2.2, 0.7) * (s === 'L' ? 1 : -1); // a glance that way, and back to the other one
    hand(P, s, u, [0.17 + sin(a) * 0.31, -0.06, Math.cos(a) * 0.36 + 0.04], [sin(a), 0.1, Math.cos(a)], [-0.35 * Math.cos(a), -0.9, 0.35 * sin(a)], 'point', 0.25); // prettier-ignore
    plus(P, 'chest', u, 0, 0, look * a * 0.18);
    glance(P, u * abs(look), Math.sign(look) * Math.min(a, 0.9), 0);
  },
  wave(P, k, t) {
    const u = once(k, t, 0.6, 2.8, 0.7),
      a = sin(t * 8) * 0.28 * ss(0.4, 0.8, t);
    hand(P, 'R', u, [0.27 + a * 0.05, 0.05, 0.22], [a, 0.97, 0.12], [-0.1, -0.1, 1], 'open', 0.35);
    face(P, u, 0.8, 0.15, 0.3);
  },
  beckon(P, k, t) {
    // the hand calls with the palm down, as it is done here: palm up is for dogs
    const u = once(k, t, 0.6, 3),
      a = ss(0.5, 0.8, t) * (0.5 - 0.5 * Math.cos((t - 0.5) * 8.5));
    hand(P, 'R', u, [0.23, -0.05, 0.36], [0, 0.22 - 0.5 * a, 0.95 - 0.1 * a], [0, -0.95, -0.1], [0.15, 0.08 + 0.4 * a, 0.08 + 0.42 * a, 0.1 + 0.44 * a, 0.12 + 0.44 * a], 0.35); // prettier-ignore
    face(P, u, 0.6, 0.15, 0.25);
  },
  salute(P, k, t) {
    const u = once(k, t, 0.6, 2.4);
    hand(P, 'R', u, [0.23, 0.185, 0.13], [-0.66, 0.75, 0.02], [-0.3, -0.5, 0.8], [0.15, 0, 0, 0, 0.02], 0.62);
    plus(P, 'chest', u, -0.05);
    to(P, 'head', u * 0.8, 0, 0, null);
  },
  shout(P, k, t) {
    // one hand beside the mouth
    const u = once(k, t, 0.55, 2.8);
    hand(P, 'R', u, [0.15, 0.01, 0.2], [-0.25, 0.9, 0.1], [-0.55, 0.05, 0.75], 'loose', 0.35);
    plus(P, 'chest', u, 0.07 - 0.04 * ss(0.5, 0.9, t));
    plus(P, 'head', u, -0.08);
    face(P, u, 0.1, 0.75 * ss(0.5, 0.75, t) * (1 - 0.5 * beat(t, 1.3, 0.15)), 0.5);
  },
  whistle(P, k, t) {
    const u = once(k, t, 0.65, 2.8);
    hand(P, 'R', u, [0.1, 0.035, 0.235], [-0.55, 0.62, -0.42], [-0.45, 0.1, -0.85], 'pinch', 0.32);
    plus(P, 'chest', u, -0.06 * beat(t, 0.8, 0.5) + 0.05 * ss(0.9, 1.4, t));
    face(P, u, -0.2, 0.12, 0.35);
  },
  raise(P, k, t) {
    const u = once(k, t, 0.6, 2.4);
    hand(P, 'R', u, [0.17, 0.3 + 0.02 * sin(t * 9), 0.14], [0.02, 0.98, 0.15], [-0.3, 0, 0.95], 'fist', 0.35);
    plus(P, 'chest', u, -0.05);
    plus(P, 'head', u, -0.06);
    face(P, u, 1, 0.6, 0.6);
  },
  cheer(P, k, t) {
    const u = once(k, t, 0.55, 2.4),
      b = 0.04 * sin(t * 10) * ss(0.4, 0.7, t);
    for (const s of ['L', 'R']) hand(P, s, u, [0.24, 0.1 + b, 0.2], [-0.1, 0.96, 0.1], [-0.6, 0, 0.75], 'fist', 0.35);
    plus(P, 'chest', u, -0.04);
    face(P, u, 1, 0.55, 0.5);
  },
  count(P, k, t) {
    // on the fingers of the left hand
    const u = once(k, t, 0.7, 3.8),
      n = clamp((t - 0.8) / 0.55, 0, 3.999),
      f = n % 1,
      up = 0.022 * sin(Math.PI * f);
    hand(P, 'L', u, [0.11, -0.25, 0.25], [-0.55, 0.4, 0.72], [-0.2, 0.75, -0.65], 'open', 0.2);
    hand(P, 'R', u, [0.1 - 0.012 * Math.floor(n), -0.16 + up, 0.29], [-0.72, -0.12, 0.62], [-0.4, -0.6, -0.65], 'point', 0.3);
    const look = 1 - ss(2.7, 3.1, t);
    glance(P, u * look, 0, 0.42);
    face(P, u, null, null, 0.1);
  },
  take(P, k, t) {
    // reaches for it, closes the hand, and has it before the belly
    const u = once(k, t, 0.6, 2.8),
      far = ss(0.2, 0.8, t) * (1 - ss(1.1, 1.8, t)),
      shut = ss(0.8, 1.1, t);
    hand(P, 'R', u, [mix(0.09, 0.12, far), mix(-0.27, -0.2, far), mix(0.23, 0.4, far)], [mix(-0.45, -0.1, far), 0.1, 0.9], [-0.55, 0.82, 0], [0.15 + 0.3 * shut, 0.1 + 0.4 * shut, 0.1 + 0.42 * shut, 0.12 + 0.43 * shut, 0.15 + 0.4 * shut], 0.22); // prettier-ignore
    hand(P, 'L', u * ss(1.1, 1.8, t), [0.07, -0.29, 0.22], [-0.5, 0.05, 0.85], [-0.5, 0.85, 0], 'cup', 0.2);
    plus(P, 'chest', u, 0.09 * far);
    glance(P, u * (1 - ss(1.9, 2.3, t)), 0, 0.3);
    face(P, u, 0.35);
  },
  pick(P, k, t, w) {
    // something from the ground, or down to it
    const u = once(k, t, 0.9, 2.8, 1),
      sat = w.seat ? 0.4 : 1;
    if (!w.seat) {
      plus(P, 'hip', u, 0, -0.17, -0.13);
      plus(P, 'pel', u, 0.3);
      plus(P, 'knee', u, 0.12, 0.12);
    }
    plus(P, 'chest', u * sat, 0.72);
    hand(P, 'R', u, [0.12, -0.3, 0.38], [-0.1, -0.35, 0.92], [-0.9, -0.3, 0], [0.2, 0.3, 0.35, 0.4, 0.42], 0.25);
    to(P, 'head', u * sat, 0.75, 0, 0);
  },
  stamp(P, k, t) {
    // one blow on the page that lies on the left hand's side
    const u = once(k, t, 0.6, 2.6),
      up = ss(0.4, 0.85, t) * (1 - ss(0.95, 1.08, t));
    hand(P, 'L', u, [0.16, -0.33, 0.3], [-0.3, -0.12, 0.93], [0, -1, 0], 'open', 0.3);
    hand(P, 'R', u, [0.09, -0.27 + 0.13 * up, 0.33], [-0.35, -0.12, 0.92], [-0.85, -0.3, 0], 'stick', 0.3);
    plus(P, 'chest', u, 0.12);
    glance(P, u * (1 - ss(1.7, 2.1, t)), 0, 0.45);
  },
  open(P, k, t) {
    // a lid: the left hand holds, the right one lifts
    const u = once(k, t, 0.6, 3),
      up = ss(0.7, 1.5, t);
    hand(P, 'L', u, [0.12, -0.29, 0.26], [-0.45, 0.05, 0.88], [-0.45, 0.85, 0], 'cup', 0.2);
    hand(
      P,
      'R',
      u,
      [0.07 + 0.07 * up, -0.2 + 0.05 * up, 0.31 + 0.02 * up],
      [-0.45, 0.1 * up - 0.1, 0.88],
      [-0.6, -0.75, 0],
      'pinch',
      0.28,
    );
    plus(P, 'chest', u, 0.06);
    glance(P, u * (1 - ss(2.2, 2.6, t)), 0, 0.42);
  },
  close(P, k, t) {
    const u = once(k, t, 0.55, 2.6),
      shut = ss(0.6, 1.2, t);
    hand(P, 'L', u, [0.13, -0.29, 0.26], [-0.4, 0.05, 0.9], [-0.5, 0.85, 0], 'cup', 0.2);
    hand(
      P,
      'R',
      u,
      [mix(0.17, 0.06, shut), mix(-0.17, -0.235, shut), 0.28],
      [mix(0, -0.6, shut), 0, 0.85],
      [-0.55, -0.8, 0],
      'loose',
      0.28,
    );
    glance(P, u * (1 - ss(1.6, 2, t)), 0, 0.42);
  },
  touch(P, k, t) {
    // the flat hand on something, and a little way along it
    const u = once(k, t, 0.7, 3);
    hand(P, 'R', u, [0.17 - 0.05 * ss(0.9, 2, t), -0.24, 0.37], [-0.12, -0.05, 0.99], [0, -1, 0], 'loose', 0.25);
    plus(P, 'chest', u, 0.12);
    glance(P, u * (1 - ss(2, 2.5, t)), -0.1, 0.42);
  },
  press(P, k, t) {
    const u = once(k, t, 0.6, 2.4);
    hand(P, 'R', u, [0.12, -0.17, 0.34 + 0.045 * beat(t, 1.05, 0.2)], [-0.1, 0, 0.99], [-0.3, -0.95, 0], 'point', 0.25);
    glance(P, u * (1 - ss(1.4, 1.8, t)), -0.05, 0.35);
  },
  key(P, k, t) {
    const u = once(k, t, 0.6, 2.8),
      a = 1.3 * ss(0.8, 1.3, t);
    hand(P, 'R', u, [0.11, -0.2, 0.37], [-0.1, 0, 0.99], [-Math.cos(a), -sin(a), 0], 'pinch', 0.25);
    glance(P, u * (1 - ss(1.7, 2.1, t)), -0.05, 0.4);
  },
  wear(P, k, t) {
    // glasses, with both hands
    const u = once(k, t, 0.75, 2.6);
    for (const s of ['L', 'R']) hand(P, s, u, [0.125, 0.045, 0.2], [-0.12, 0.9, -0.28], [-0.95, 0.1, 0], 'pinch', 0.35);
    to(P, 'head', u, 0.08, 0, null);
    face(P, u, 0.3, 0, 0.2 * ss(1, 1.4, t), beat(t, 0.9, 0.2));
  },
  hold(P, k, t) {
    // something dear, with both hands against the breast
    const u = once(k, t, 0.7, 3.4);
    hand(P, 'L', u, [0.075, -0.18, 0.185], [-0.75, 0.55, 0.1], [-0.2, 0, -0.98], 'easy', 0.25);
    hand(P, 'R', u, [0.07, -0.15, 0.215], [-0.75, 0.55, 0.1], [-0.2, 0, -0.98], 'easy', 0.25);
    glance(P, u * beat(t, 1.3, 0.8), 0, 0.4);
    plus(P, 'head', u, 0, 0.08);
    face(P, u, 0.75, 0, 0.3, 0.2);
  },
  pour(P, k, t) {
    const u = once(k, t, 0.65, 3.4),
      a = ss(0.8, 1.3, t) * (1 - ss(2.2, 2.6, t));
    hand(P, 'L', u, [0.08, -0.31, 0.3], [-0.4, 0.05, 0.9], [-0.6, 0.75, 0], 'cup', 0.2);
    hand(P, 'R', u, [0.13, -0.17 + 0.02 * a, 0.3], [-0.35 - 0.3 * a, 0.1 - 0.3 * a, 0.9], [-0.85, 0.3 - 0.6 * a, 0], 'cup', 0.35);
    glance(P, u * (1 - ss(2.6, 3, t)), 0, 0.42);
  },
  pull(P, k, t) {
    // a cord from above: up for it, and down with it
    const u = once(k, t, 0.75, 3, 0.7),
      down = ss(1, 1.6, t);
    hand(
      P,
      'R',
      u,
      [0.12, mix(0.24, -0.08, down), 0.25],
      [-0.1, mix(0.95, 0.6, down), 0.25],
      [-0.85, 0, 0.3],
      [0.7 * ss(0.6, 0.9, t), 0.85, 0.9, 0.9, 0.9],
      0.3,
    );
    glance(P, u * (1 - ss(1.4, 1.9, t)), 0, -0.4);
  },
  fan(P, k, t) {
    // a little air for the face
    const u = once(k, t, 0.6, 3.4),
      a = sin(t * 9) * ss(0.4, 0.8, t);
    hand(P, 'R', u, [0.2, -0.05, 0.3], [-0.25 + 0.3 * a, 0.93, -0.1], [-0.55, 0, -0.83], 'loose', 0.28);
    face(P, u, 0.1, 0.1, 0.1, 0.25);
  },
};
