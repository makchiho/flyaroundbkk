// The bank of the Yom behind the kilns: steps cut into the earth and held by logs, a landing of planks, two boats, reeds in the mud. The river and the
// slope are those of the map; where steps, landing and boats lie is made up.
import { country, guests } from '../andaman-life.js';
import { punt, skiff } from '../sakae-krang/raft.js';
import { tuft } from '../mae-hong-son/reeds.js';
import { dice } from '../kit/ruins.js';
const { hypot, atan2, PI, sin, max, min } = Math;
const WATER = -9.06, TOP = [91.4, 3.2], FOOT = [104.6, -8.6], DECK = WATER + 0.42; // prettier-ignore
const l = hypot(FOOT[0] - TOP[0], FOOT[1] - TOP[1]), U = [(FOOT[0] - TOP[0]) / l, (FOOT[1] - TOP[1]) / l], TURN = (atan2(U[0], U[1]) * 180) / PI; // prettier-ignore
const at = (s, d = 0) => [TOP[0] + U[0] * s + U[1] * d, TOP[1] + U[1] * s - U[0] * d];
export function bank(P) {
  // the height of the steps: never up again on the way down, and always a hand over the earth on both sides
  const over = (s) => max(...[-0.75, 0, 0.75].map((d) => P.ground(...at(s, d)))) + 0.05;
  const N = 60, run = l / N, H = []; // prettier-ignore
  for (let i = N; i >= 0; i--) H[i] = max(over(i * run), i === N ? DECK - 0.1 : H[i + 1]);
  P.part('steps of the bank', { near: 150, close: 14 }, (g) => {
    for (let i = 0; i < N; i++) {
      const [x, z] = at((i + 0.5) * run), y = H[i]; // prettier-ignore
      g.at(x, y, z, TURN, 1, (g) => {
        g.ink('mud', 0x8a6a4c, { age: 0.5 }).box(0, -0.9, 0, 1.55, 0.9, run + 0.02);
        if (g.fine) g.ink('bark', 0x6a5440, { age: 0.7 }).tube([[-0.85, -0.06, run / 2, 0.07], [0.85, -0.05, run / 2, 0.065]], 7, { cap: true }); // prettier-ignore
      });
    }
    // a rail of bamboo on the side of the river's run
    g.ink('bamboo', 0xa08a4c, { age: 0.6 });
    const post = (i) => { const [x, z] = at(i * run, 0.92); return [x, H[min(N, i)], z]; }; // prettier-ignore
    for (let i = 0; i <= N; i += 6) { const [x, y, z] = post(i); g.beam([x, y - 0.7, z], [x, y + 0.98, z], 0.07); if (i) { const p = post(i - 6); g.beam([p[0], p[1] + 0.9, p[2]], [x, y + 0.9, z], 0.05); } } // prettier-ignore
  });
  P.part('landing', { near: 150, close: 14 }, (g) => {
    g.at(FOOT[0], DECK, FOOT[1], 90, 1, (g) => {
      // planks from the last step out over the water, along + z of this frame
      for (let i = 0; i < 24; i++) g.ink('teak', [0x7a624a, 0x6c5540, 0x85705a][(i * 7) % 3], { age: 0.8 }).box(0.03 * sin(i * 5), -0.05, -0.5 + i * 0.235, 1.9, 0.05, 0.215, { under: true }); // prettier-ignore
      g.ink('bark', 0x5a4836, { age: 0.8 });
      for (const z of [-0.3, 1.5, 3.3, 4.9]) g.both((g) => g.round([[0.09, -3.4], [0.08, z > 4 ? 0.75 : 0]], 7, { at: [0.86, z] })); // prettier-ignore
      for (const x of [-0.7, 0.7]) g.beam([x, -0.12, -0.6], [x, -0.12, 5.1], 0.1, 0.12);
    });
  });
  // one boat afloat at its rope, one drawn up on the mud
  P.copies('boat of the bank', { near: 40, far: 260, rock: 90 }, skiff, [[108.4, WATER + 0.02, -10.9, 82, 1, 0x3f6e58]]);
  const [bx, bz] = [103.2, 1.6], tilt = P.ground(bx + 1.2, bz) - P.ground(bx - 1.2, bz); // prettier-ignore
  P.part('boat on the mud', { near: 120, close: 16 }, (g) => g.at(bx, P.ground(bx, bz) + 0.12, bz, 172, 1, (g) => (g.roll(((-Math.atan2(-tilt, 2.4) * 180) / PI) * -1), punt(g, 0x9a4a34)))); // prettier-ignore
  // reeds along the water, high grass up the slope
  const r = dice(41), wet = [], dry = []; // prettier-ignore
  const free = (x, z) => { const s = (x - TOP[0]) * U[0] + (z - TOP[1]) * U[1], d = Math.abs((x - TOP[0]) * U[1] - (z - TOP[1]) * U[0]); return !(s > -4 && s < l + 1 && d < 1.7) && !(x > 101 && z > -11.6 && z < -7) && !(hypot(x - bx, z - bz) < 4.2); }; // prettier-ignore
  for (let i = 0; i < 5200 && wet.length < 900; i++) {
    const z = -58 + 116 * r(), x = 99 + 11 * r(), y = P.ground(x, z), stand = sin(z * 0.21) + sin(z * 0.083 + 2) + 0.4 * sin(z * 0.9); // prettier-ignore
    if (y > WATER + 0.45 || y < WATER - 0.75 || stand < 0.1 || !free(x, z)) continue;
    wet.push([
      x,
      max(y, WATER - 0.2) - 0.05,
      z,
      r() * 360,
      [1.1 + 0.5 * r(), 1.5 + 0.9 * r(), 1.1 + 0.5 * r()],
      [0x8c9c4a, 0xa2a454, 0x7c9244, 0xc0ac66][(r() * 4) | 0],
    ]);
  }
  for (let i = 0; i < 3600 && dry.length < 620; i++) {
    const z = -40 + 84 * r(), x = 86.5 + 14 * r() ** 0.8, y = P.ground(x, z), stand = sin(z * 0.37 + x * 0.2) + sin(x * 0.8 - z * 0.24) + 0.5 * sin(z * 1.3); // prettier-ignore
    if (stand < 0.35 || !free(x, z) || (x < 90 && Math.abs(z - 3.5) < 5)) continue;
    dry.push([
      x,
      y - 0.05,
      z,
      r() * 360,
      [1.1 + 0.6 * r(), 0.45 + 0.6 * r(), 1.1 + 0.6 * r()],
      [0x7c9244, 0x93984c, 0xb0a45c, 0x6c8a3c][(r() * 4) | 0],
    ]);
  }
  P.copies('reeds of the bank', { near: 18, close: 5, far: 170, cast: false, solid: false }, tuft, [...wet, ...dry]);
  P.sound('water', 107, WATER, -8, { r: 26 });
  // somebody sits at the end of the planks in the cool of the day
  guests(P, [108, -8], [6, 10.4], (folk, say) => say({ id: 'sangkhalok fisher', ...country(P, 108.9, DECK, -8.4, 90), role: 'fisher', act: 'sit' })); // prettier-ignore
}
