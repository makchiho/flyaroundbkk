// The Sanctuary of Truth at Naklua: my own reading of its outline in wood. The plan, a cross 89 by 74 m, is that of the open map; its height of 105 m and the
// year 1981 are as commonly given (Wikipedia). Storeys, carving and figures are made up here; no sculpture of the real house is copied.
import { indented, polygon } from '../kit/outline.js';
import { wall } from '../kit/halls.js';
import { elephant, naga } from '../kit/figures.js';
import { bench } from '../kit/parts.js';
import { shed } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { lagoon, scaffold, weather, workshops } from './shore.js';
import { being, carved, coffers, gabled, plain, storey, tip, trunk, wing, DARK, PALE, TEAK } from './wood.js';
export { place } from './place.js';
const { sin, cos, PI, floor, round } = Math;
const F = 2.4; // metres from the court to the floor within
const C = 11; // half the width of the middle
// the four arms: turn (0 looks to +z, the side of the hill), length from the middle, width
const ARMS = [[0, 36, 17], [90, 44, 20], [180, 36, 17], [270, 44, 20]]; // prettier-ignore
const spin = (t, x, z) => { const a = (t * PI) / 180; return [x * cos(a) + z * sin(a), -x * sin(a) + z * cos(a)]; }; // prettier-ignore

export function build(P) {
  P.skin(weather(P));
  P.flood(0xffcf8c, 3.6, 95); // dark teak swallows light: it takes much of it to stand out against the evening sea
  const figures = [[], [], [], []], columns = [], // prettier-ignore
    put = (pose, t, x, y, z, turn = 0, size = 2) => { const [a, b] = spin(t, x, z); figures[pose].push([a, y, b, t + turn, size]); }; // prettier-ignore

  // ---- the plinth and the way up on all four sides ----
  P.part('plinth', { near: 260, close: 8 }, (g) => {
    const plan = []; // the outline of the cross
    for (const [t, L, W] of ARMS) { const w = W / 2 + 1.6; plan.push(spin(t, -w, L + 1), spin(t, w, L + 1)); const n = ARMS[(ARMS.findIndex((a) => a[0] === t) + 1) % 4]; plan.push(spin(t, w, n[2] / 2 + 1.6)); } // prettier-ignore
    carved(g, DARK, { age: 0.5 }).courses(plan, [[0.5, 0], [0.5, 0.35], [0.25, 0.5], [0.25, 0.9], [0.05, 1.1], [0.05, 1.7], [0.35, 1.95], [0.45, 2.15], [0.45, F]], { lid: false }); // prettier-ignore
    g.ink('teak', 0x8a6242, { age: 0.3, q: 1 }).flat(plan, F);
  });
  // the stairs between their nagas; elephants of wood beside the long axis
  ARMS.forEach(([t, L, W], i) =>
    P.part('stair ' + (i + 1), { near: 200, close: 8 }, (g) => {
      g.push().turn(t).at(0, 0, L + 1.4, 0, 1, (g) => stair(g, W * 0.42)).pop(); // prettier-ignore
      if (t % 180) for (const s of [-1, 1]) g.push().turn(t).at(s * 7.6, 0, 50, 0, 1, (g) => { carved(g, DARK).box(0, 0, 0, 2.6, 0.9, 4.4); if (!g.fine) return carved(g, PALE).box(0, 1.6, 0, 1.6, 2.0, 3); g.at(0, 0.9, 0, 0, 1, (g) => elephant(g, 2.7, { skin: 'carving', colour: PALE, trunk: 'up', o: { age: 0.35 } })); }).pop(); // prettier-ignore
    }),
  );

  // ---- the arms: a high nave between two rows of trunks, lower sides, walls of carved boards with tall windows ----
  for (const [i, [t, L, W]] of ARMS.entries()) {
    const l = L - C - 5, n = round(l / 5.2), bay = l / n, mid = C + l / 2, nave = W * 0.3; // prettier-ignore
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { const [x, z] = spin(t, s * nave, C + k * bay); columns.push([x, F, z, t, [1, (k === n ? 14 : 19) / 19, 1]]); } // prettier-ignore
    P.part('arm ' + (i + 1), { near: 260, close: 8 }, function* (g) {
      g.push().turn(t).move(0, F, 0);
      for (const s of [-1, 1])
        for (let k = 0; k < n; k++) {
          g.at(s * (W / 2 - 0.3), 0, C + (k + 0.5) * bay, s * 90, 1, (g) => {
            const w = bay * 0.46;
            wall(g, bay, 12.4, 0.3, [{ x: 0, y: 1.5, w, h: 7.4, arch: 1 }], { mat: 'carving', colour: TEAK, o: { age: 0.42, glow: 0.6 }, inside: ['carving', 0x6a462e, { age: 0.2 }] }); // prettier-ignore
            if (!g.fine) return;
            plain(g, PALE).both((g) => g.box(bay / 2, 0, 0.12, 0.34, 12.4, 0.36));
            // frame, sill and a lattice in the lower half
            carved(g, PALE).both((g) => g.box(w / 2 + 0.16, 1.5, 0.08, 0.3, 6.4, 0.28)).box(0, 1.15, 0.2, w + 1, 0.35, 0.6, { under: true }); // prettier-ignore
            g.ink('lattice', DARK, { age: 0.3 }).quad([-w / 2, 1.5, -0.15], [w / 2, 1.5, -0.15], [w / 2, 3.9, -0.15], [-w / 2, 3.9, -0.15]).quad([w / 2, 1.5, -0.17], [-w / 2, 1.5, -0.17], [-w / 2, 3.9, -0.17], [w / 2, 3.9, -0.17]); // prettier-ignore
            carved(g, PALE).plate([[-w / 2 - 0.5, 8.9], [w / 2 + 0.5, 8.9], [w * 0.36, 10], [w * 0.12, 10.9], [0, 12.2], [-w * 0.12, 10.9], [-w * 0.36, 10]], 0.22, 0.16); // prettier-ignore
          });
          put((k + (s > 0 ? 1 : 0)) % 3, t, s * (W / 2 + 0.75), F + 9.2, C + k * bay, s * 90, 2.7);
        }
      yield;
      // nave: beams over the trunks, the ceiling
      g.at(0, 0, mid, 0, 1, (g) => {
        if (g.fine) carved(g, PALE).both((g) => g.box(nave, 18.4, 0, 0.7, 1.0, l, { under: true }));
        coffers(g, nave * 2, l, 19.4);
        if (g.fine) carved(g, DARK).both((g) => g.quad([nave + 0.35, 19.4, l / 2], [nave + 0.35, 19.4, -l / 2], [W / 2, 12.4, -l / 2], [W / 2, 12.4, l / 2], { ao: 0.5 })); // prettier-ignore
      });
      // the end wall with its high door
      g.at(0, 0, C + l + 0.2, 0, 1, (g) => {
        wall(g, W, 13.4, 0.4, [{ x: 0, y: 0, w: W * 0.24, h: 8.2, arch: 1 }, { x: -W * 0.33, y: 1.6, w: 1.7, h: 5.6, arch: 1 }, { x: W * 0.33, y: 1.6, w: 1.7, h: 5.6, arch: 1 }], { mat: 'carving', colour: TEAK, o: { age: 0.42, glow: 0.7 }, inside: ['carving', 0x6a462e, { age: 0.2 }] }); // prettier-ignore
        if (g.fine) carved(g, PALE).both((g) => g.box(W * 0.12 + 0.35, 0, 0.2, 0.6, 7.2, 0.5)).plate([[-W * 0.2, 7.9], [W * 0.2, 7.9], [W * 0.15, 9.4], [W * 0.05, 10.8], [0, 13], [-W * 0.05, 10.8], [-W * 0.15, 9.4]], 0.4, 0.24); // prettier-ignore
      });
      yield;
      // roofs: the long one that steps down towards the end, and a porch before it
      g.push().move(0, 0, C + l / 2 + 1.45);
      wing(g, { w: W * 1.2, l: l + 2.1, y: 12.2, h: W * 1.12, laps: g.fine ? 4 : 2, front: 3, back: 0, runs: [3.1, 0], drop: 0.08, chofaHeight: 4.6, boardHeight: 0.62, comb: g.fine ? 1 : 0 }, 19.3); // prettier-ignore
      g.pop();
      yield;
      g.push().move(0, 0, L - 2.2);
      gabled(g, { w: W * 0.66, l: 8.4, y: 8.6, h: W * 0.74, laps: g.fine ? 3 : 2, front: g.fine ? 2 : 1, back: 0, runs: [1.7, 0], chofaHeight: 3, boardHeight: 0.42, comb: g.fine ? 1 : 0 }); // prettier-ignore
      g.pop();
      for (const s of [-1, 1]) for (const z of [L - 0.6, L - 3.6]) g.at(s * W * 0.24, 0, z, 0, 1, (g) => trunk(g, 0.36, 9)); // prettier-ignore
      g.pop();
    });
    // a lower spire over each arm
    P.part('spire ' + (i + 1), { near: 260, close: 8 }, function* (g) {
      const w = W * 0.52, z = C + l * 0.42; // prettier-ignore
      g.push().turn(t).move(0, F, z);
      carved(g).courses(
        indented(w * 1.1, 2, 0.07),
        [
          [0, 17],
          [0, 27],
        ],
        { lid: false },
      );
      let y = 24.6 + W * 0.18, q = w; // prettier-ignore
      for (const h of [7, 5.6, 4.4]) {
        g.push().move(0, y, 0), storey(g, q, h), g.pop(); // prettier-ignore
        y += h * 0.94;
        q *= 0.76;
        yield;
      }
      g.push().move(0, y, 0), tip(g, q * 0.56, 13 + W * 0.2), g.pop(); // prettier-ignore
      g.pop();
      for (let k = 0; k < 4; k++) put(k & 1, t, sin((k * PI) / 2) * w * 0.86, F + 24.8 + W * 0.18, z + cos((k * PI) / 2) * w * 0.86, k * 90, 2.6); // prettier-ignore
    });
    // guardians beside the doors, kneeling ones up the stair
    for (const s of [-1, 1]) {
      put(1, t, s * W * 0.36, F, L - 1.2, 0, 3.4);
      put(3, t, s * (W * 0.21 + 1.5), F, L + 0.2, 0, 2.6);
      put(2, t, s * (W * 0.45), F + 12.6, L - 5.6, 0, 3.2);
    }
  }

  // ---- the middle: four walls of trunks, open high up into the great spire ----
  P.part('middle', { near: 260, close: 8 }, function* (g) {
    g.push().move(0, F, 0);
    // the corners between the arms
    for (let i = 0; i < 4; i++) {
      g.push().turn(45 + i * 90);
      g.at(0, 0, C * 1.24, 0, 1, (g) => {
        wall(g, 7.4, 26, 0.4, [{ x: 0, y: 2, w: 2.6, h: 8, arch: 1 }], { mat: 'carving', colour: TEAK, o: { age: 0.42, glow: 0.6 }, inside: ['carving', 0x6a462e, { age: 0.2 }] }); // prettier-ignore
        if (g.fine) carved(g, PALE).box(0, 1.6, 0.2, 4, 0.4, 0.7, { under: true }).plate([[-2.3, 10], [2.3, 10], [1.4, 11.6], [0.5, 13], [0, 15.4], [-0.5, 13], [-1.4, 11.6]], 0.24, 0.2); // prettier-ignore
      });
      g.pop();
    }
    // four great arches into the wings
    for (let i = 0; i < 4; i++) {
      const w = ARMS[i][2] * 0.3 + 0.2;
      g.push().turn(i * 90);
      if (g.fine) carved(g, 0x6a462e, { age: 0.2 }).plate([[-C + 1, 0], [-w, 0], [-w, 12], [-w * 0.86, 14.6], [-w * 0.5, 16.8], [0, 18.6], [w * 0.5, 16.8], [w * 0.86, 14.6], [w, 12], [w, 0], [C - 1, 0], [C - 1, 20], [1 - C, 20]], C - 0.2, 0.5); // prettier-ignore
      g.pop();
    }
    yield;
    // the drum over the crossing
    carved(g).courses(
      indented(2 * C, 3, 0.07),
      [
        [0, 19],
        [0, 33],
        [0.6, 34],
        [1.1, 35],
      ],
      { lid: false },
    );
    if (g.fine) carved(g, 0x6a462e, { age: 0.2 }).courses([...indented(2 * C - 1, 3, 0.07)].reverse(), [[0, 19], [0, 30]], { lid: false }); // prettier-ignore
    yield;
    // the ceiling: rings of petals that rise to a lotus
    g.at(0, 30, 0, 0, 1, (g) => {
      const R = [10.6, 8.6, 6.6, 4.4, 2.4], n = 16; // prettier-ignore
      carved(g, DARK).flat(polygon(15, 16), 0, { down: true, holes: [polygon(R[0], n)] });
      R.forEach((r, k) => {
        const y = k * 1.1;
        carved(g, k % 2 ? TEAK : PALE).ring(n, (g) => g.quad([-r * 0.2, y, r * 0.98], [r * 0.2, y, r * 0.98], [r * 0.2, y + 1.1, r * 0.98], [-r * 0.2, y + 1.1, r * 0.98].map((v) => v), { E: false }).quad([r * 0.2, y, r * 0.98], [-r * 0.2, y, r * 0.98], [-r * 0.2, y + 1.1, r * 0.98], [r * 0.2, y + 1.1, r * 0.98], { E: false })); // prettier-ignore
        const b = R[k + 1] ?? 0;
        carved(g, DARK).flat(polygon(r, n), y + 1.1, b ? { down: true, holes: [polygon(b, n)] } : { down: true });
      });
      carved(g, PALE).push().move(0, 5.4, 0).tilt(180).round([[1.6, 0], [1.2, 0.3], [0.8, 1.0], [0.3, 1.9], [0, 2.4]], 14).pop(); // prettier-ignore
    });
    yield;
    // under it an open shrine of wood: four posts, a roof of three storeys, a lotus within
    g.push();
    // smooth boards one stands before, and one band of carving round them
    plain(g, 0x7a5638).courses(indented(6, 2, 0.08), [[0.3, 0], [0.3, 0.3], [0, 0.5], [0, 0.9], [0.25, 1.2]]); // prettier-ignore
    if (g.fine) carved(g, PALE, { u: 0.4, v: 0.4 }).courses(indented(6.02, 2, 0.08), [[0, 0.5], [0, 0.9]], { lid: false }); // prettier-ignore
    for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) g.at(x, 1.2, z, 0, 1, (g) => trunk(g, 0.2, 4)); // prettier-ignore
    carved(g, PALE).at(0, 1.2, 0, 0, 1, (g) => { g.round([[1, 0], [0.8, 0.3], [0.9, 0.6]], 14); g.ring(12, (g) => g.quad([-0.2, 0.55, 0.85], [0.2, 0.55, 0.85], [0.06, 1.1, 1.15], [-0.06, 1.1, 1.15], { E: false }).quad([0.2, 0.55, 0.84], [-0.2, 0.55, 0.84], [-0.06, 1.1, 1.14], [0.06, 1.1, 1.14], { E: false })); g.round([[0.45, 0.6], [0.55, 1.0], [0.3, 1.6], [0, 1.9]], 12); }); // prettier-ignore
    g.move(0, 5.2, 0);
    storey(g, 4.2, 2.2, { doors: false });
    g.move(0, 2.05, 0), storey(g, 3.1, 1.7, { doors: false }), g.move(0, 1.6, 0), tip(g, 1.1, 4.4), g.pop(); // prettier-ignore
    g.pop();
  });
  for (const x of [-7.4, 7.4]) for (const z of [-7.4, 7.4]) columns.push([x, F, z, 0, [2.1, 30 / 19, 2.1]]); // prettier-ignore

  // ---- the great spire: seven storeys, each narrower than the one below, and the tip at 105 m ----
  const H = [9.6, 8.4, 7.4, 6.4, 5.6, 4.8, 4]; // prettier-ignore
  const TIERS = []; // prettier-ignore
  { let y = F + 34.4, w = 17.4; for (const h of H) { TIERS.push([y, w, h]); y += h * 0.93; w *= 0.795; } TIERS.push([y, w, 105 - y]); } // prettier-ignore
  [
    [0, 3],
    [3, 8],
  ].forEach(([a, b], i) =>
    P.part('great spire ' + (i + 1), { near: 320, close: 8 }, function* (g) {
      for (const [y, w, h] of TIERS.slice(a, b)) {
        g.push().move(0, y, 0), y === TIERS[7][0] ? tip(g, w * 0.55, h) : storey(g, w, h), g.pop(); // prettier-ignore
        yield;
      }
    }),
  );
  // the arms' roofs run against high gables on the four sides of the middle
  P.part('high gables', { near: 260, close: 8 }, function* (g) {
    for (let i = 0; i < 4; i++) {
      g.push()
        .turn(i * 90)
        .move(0, F, C + 1);
      gabled(g, {
        w: 17,
        l: 8,
        y: 25.4,
        h: 15.4,
        laps: g.fine ? 3 : 2,
        front: g.fine ? 2 : 0,
        back: 0,
        runs: [1.9, 0],
        chofaHeight: 4.4,
        boardHeight: 0.6,
        comb: g.fine ? 1 : 0,
      });
      g.pop();
      yield;
    }
  });
  TIERS.slice(0, 4).forEach(([y, w, h], k) => { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) put((i + k + (s > 0 ? 1 : 0)) % 3, i * 90, s * w * 0.4, y + h * 0.05, w * 0.6, 0, h * 0.4); }); // prettier-ignore
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) put(0, 45 + i * 90, s * 2.9, F + 16, C * 1.24 + 0.5, 0, 3.4); // prettier-ignore

  P.copies('trunk', { near: 70, close: 8, far: 500, solid: true }, (g) => trunk(g, 0.55, 19), columns);
  figures.forEach((rows, pose) => P.copies('figure ' + pose, { near: 46, close: 6, far: 420, solid: false }, (g) => being(g.solid(false), pose), rows)); // prettier-ignore
  grounds(P);
}

// fifteen steps down to +z between two nagas of wood, w wide
function stair(g, w) {
  if (!g.fine) return plain(g, 0x7a5638).quad([-w / 2, 0, 4.8], [w / 2, 0, 4.8], [w / 2, F, 0], [-w / 2, F, 0]).both((g) => g.box(w / 2 + 0.45, 0, 5.2, 0.7, 3.4, 0.7, { top: 0.4 }).box(w / 2 + 0.45, 0, 2.4, 0.7, 1.6, 4.8)); // prettier-ignore
  for (let i = 0; i < 15; i++) plain(g, 0x7a5638, { q: 1 }).box(0, 0, 0.16 + i * 0.32, w, F - 0.16 * (i + 1), 0.33, { no: 'z' });
  g.both((g) => {
    carved(g, DARK).box(w / 2 + 0.45, 0, 5.4, 1.2, 0.8, 1.5);
    plain(g).quad([w / 2 + 0.06, 0, 5], [w / 2 + 0.06, 0, 0], [w / 2 + 0.06, F + 0.1, 0], [w / 2 + 0.06, 0.5, 5]).quad([w / 2 + 0.84, 0, 0], [w / 2 + 0.84, 0, 5], [w / 2 + 0.84, 0.5, 5], [w / 2 + 0.84, F + 0.1, 0]).quad([w / 2 + 0.06, 0.5, 5], [w / 2 + 0.84, 0.5, 5], [w / 2 + 0.84, F + 0.1, 0], [w / 2 + 0.06, F + 0.1, 0]); // prettier-ignore
  });
  for (const s of [-1, 1]) { const x = s * (w / 2 + 0.45); naga(g, [[x, F + 0.35, -1.2], [x, F + 0.4, 0], [x, 1.5, 2.8], [x, 0.95, 4.6], [x, 1.0, 5.5]], 0.34, 3, { heads: 5, skin: 'carving', colour: PALE, belly: 0xa87a4c, trim: 'carving' }); } // prettier-ignore
}
function grounds(P) {
  P.part('court', { near: 200, close: 0, solid: false }, (g) => {
    P.paving(g, [[-58, -20], [-20, -44], [20, -44], [58, -22], [58, 20], [30, 48], [14, 54], [-28, 54], [-58, 50]], { mat: 'slabs', colour: 0xa89a86, ink: { age: 0.6 }, lift: 0.04 }); // prettier-ignore
  });
  // where the carvers work: a long roof, trunks, beams, figures half done
  P.roof(-42, 42, 66, 7, 34, 3.6);
  P.part('workshop', { near: 120, close: 11 }, (g) => {
    g.at(-42, 0, 42, 66, 1, (g) => {
      shed(g, 7, 34, { h: 3.6, posts: 4.8, age: 0.6 });
      const r = dice(4);
      for (let i = 0; i < 7; i++) {
        const z = -14 + i * 4.7;
        g.at(i % 2 ? 1.4 : -1.3, 0, z, 90 + 8 * r(), 1, (g) => {
          plain(g, 0xa87848, { age: 0.1 }).both((g) => g.box(1.2, 0, 0, 0.14, 0.62, 0.9));
          if (i % 3) carved(g, 0xb08050, { age: 0.05 }).box(0, 0.62, 0, 3, 0.34 + 0.2 * r(), 0.6);
          else g.at(-1.6, 0.8, 0, 0, 1, (g) => g.push().roll(-90).size(3.1).at(0, 0, 0, 0, 1, (g) => being(g, 1)).pop()); // prettier-ignore
        });
      }
      // planks and trunks in a heap, shavings on the floor
      for (let i = 0; i < 9; i++) plain(g, 0x9a6e48, { age: 0.3 }).at(4.6 + (i % 3) * 0.62 + 0.3 * (floor(i / 3) % 2), 0.3 + floor(i / 3) * 0.52, -8, 0, 1, (g) => g.push().tilt(90).round([[0.3, -3], [0.28, 3], [0, 3]], 9).pop()); // prettier-ignore
      g.solid(false)
        .ink('sand', 0xc8a070)
        .flat(
          [
            [-3, -15],
            [3, -15],
            [3, 15],
            [-3, 15],
          ],
          0.05,
        )
        .solid(true);
      g.ink('lamp', 0xfff0d8).box(0, 3.4, 0, 0.12, 0.06, 28, { under: true });
    });
  });
  scaffold(P);
  workshops(P);
  lagoon(P);
  P.part('benches', { near: 60, close: 11 }, (g) => {
    for (const [x, z, t] of [[-16, 50, 180], [16, 50, 180], [46, 30, 225], [52, -16, 270], [-50, -16, 90], [18, -42, 0], [-18, -42, 0]]) g.at(x, 0.05, z, t, 1, (g) => bench(g, 2)); // prettier-ignore
  });
  for (const [k, x, z, h] of [['fig', -60, 24, 13], ['frangipani', -22, 29, 5], ['frangipani', 24, 30, 5], ['tamarind', 38, 44, 11], ['coconut', -50, -30, 12], ['coconut', -46, -36, 10], ['coconut', 48, -34, 12], ['mango', 46, 44, 9], ['frangipani', -25, -28, 5], ['frangipani', 26, -28, 5], ['coconut', 56, 34, 13], ['rain', 26, 66, 14], ['fig', 10, 90, 12], ['coconut', -8, 88, 12], ['coconut', -100, 100, 11], ['coconut', -112, 90, 13], ['coconut', -122, 50, 12], ['frangipani', -70, 100, 5], ['frangipani', -20, 94, 5], ['tamarind', -122, 30, 10], ['rain', -104, 4, 13]]) P.tree(k, x, z, h, { turn: x * 7 }); // prettier-ignore
  for (const [t, L] of ARMS) {
    const [x, z] = spin(t, 0, L + 8);
    P.lamp(x, 3.4, z, 0.7, 0xffd8a0);
    P.lamp(...((p) => [p[0], F + 7, p[1]])(spin(t, 0, C + 8)), 1, 0xffc888, { spark: false, r: 18 });
    P.crowd(x, z, 4, 3);
    P.walk([spin(t, -10, L + 9), spin(t, 0, L + 10), spin(t, 10, L + 9)], { width: 3, perMetre: 0.12 }); // prettier-ignore
  }
  P.lamp(0, F + 9, 0, 1.2, 0xffc888, { spark: false, r: 22 });
  P.crowd(0, 6.4, 5, 2, { y: F, turn: 180 });
  P.crowd(-24, 0, 4, 2.4, { y: F });
  P.crowd(26, 1, 4, 2.4, { y: F });
  P.crowd(-42, 42, 4, 3);
  P.walk([[-34, F, 1.5], [-12, F, 1.5], [-6, F, 5.5], [6, F, 5.5], [12, F, -1.5], [34, F, -1.5]], { width: 2, perMetre: 0.12 }); // prettier-ignore
  P.sound('surf', -30, -5, -66, { r: 80 });
  P.sound('surf', 60, -5, -40, { r: 70 });
  P.sound('far sea', 10, -5, -90, { r: 130 }); // up to the deck from which one sees it first
  P.sound('birds', -30, 12, 44, { r: 50 });
  P.point({ id: 'temple', name: 'Sanctuary of Truth', local: 'ปราสาทสัจธรรม', x: 0, y: F, z: 9, r: 9, kind: 'view', about: 'All of it is wood, joined with pegs, dovetails and wedges. Its four wings look to the four sides and its carvings draw on the old stories of Siam, India, China and the Khmer.' }); // prettier-ignore
  P.point({ id: 'carvers', name: 'The carvers', local: 'ช่างแกะสลักไม้', x: -39, z: 39, r: 7, kind: 'view', about: 'Wood by the sea does not last for ever: what the salt and the rain have eaten is carved anew, year after year.' }); // prettier-ignore
}
