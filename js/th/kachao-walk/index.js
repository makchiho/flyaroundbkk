// A path one bicycle wide over the garden ditches, and at the end of it a house on stilts with ducks.
import { stilt } from '../kit/houses.js';
import { bench, pot } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { beside, DITCH, heading, LONG, rise, strip, STEP, WATER, WAY, YARD } from './way.js';
export { place } from './place.js';
const { sin, cos, PI, min, max, floor, round, sqrt, abs } = Math;
const spread = (i) => sqrt(i / 11) * 1.4; // how far out the i-th egg lies
const HALF = 0.78, // half its width: five feet and a bit
  THICK = 0.16;
// where it is wide enough for two, with something to sit on
const BAYS = [0.22, 0.5, 0.76].map((k) => round((LONG * k) / STEP) * STEP);
const noise = (i) => ((sin(i * 127.1 + 11.7) * 43758.5453) % 1) * 0.5 + 0.5;
/** right (1) or left (-1) edge at s */
const edge = (s, k) => {
  const wide = k > 0 ? max(0, ...BAYS.map((b) => min(1, max(0, 3.4 - abs(s - b)) / 0.8))) * 1.25 : 0;
  return beside(s, k * (HALF + wide));
};

export function build(P) {
  const piece = 28; // metres of path in one part
  for (let a = 0; a < LONG; a += piece)
    P.part(`path ${a}`, { near: 110, close: 14, far: 420 }, (g) => {
      const b = min(LONG, a + piece),
        d = g.level ? STEP / 2 : STEP * 2;
      for (let s = a; s < b - 0.01; s += d) {
        const e = min(b, s + d),
          [l0, l1, r0, r1] = [edge(s, -1), edge(e, -1), edge(s, 1), edge(e, 1)],
          [y0, y1] = [rise(s), rise(e)],
          at = ([x, z], y) => [x, y, z];
        // slabs cast three metres long; age and damp from one to the next
        const n = floor(s / 3);
        g.ink('concrete', [0x9d988a, 0x949083, 0xa39d8e][floor(noise(n) * 2.99)], { age: 0.55 + 0.35 * noise(n + 9), seed: n });
        g.quad(at(l0, y0), at(r0, y0), at(r1, y1), at(l1, y1));
        g.quad(at(r0, y0 - THICK), at(r1, y1 - THICK), at(r1, y1), at(r0, y0));
        g.quad(at(l1, y1 - THICK), at(l0, y0 - THICK), at(l0, y0), at(l1, y1));
      }
    });
  // posts two by two, with a beam
  const posts = [];
  for (let s = 6; s < LONG - 5; s += 3) posts.push([...((p) => [p[0], rise(s) - THICK, p[1]])(beside(s)), heading(s)]);
  P.copies('posts', { near: 50, far: 150 }, (g) => {
    g.ink('concrete', 0x8b8678, { age: 0.85 }).box(0, -0.16, 0, 1.5, 0.16, 0.16, { under: true });
    for (const x of [-0.55, 0.55]) g.box(x, -2.5, 0, 0.15, 2.36, 0.15);
  }, posts); // prettier-ignore
  // the ditches
  P.part('ditches', { near: 300, solid: false, cast: false }, (g) => {
    g.ink('water', 0x3f4630);
    for (const [a, b] of DITCH) for (let s = a; s < b; s += 8) g.flat(strip(s, min(b, s + 8), -1.6, -4.5, 4), WATER);
    g.at(YARD[0] + 9, WATER, YARD[1] + 9, 0, 1, (g) => g.round([[4.4, 0], [0, 0]], 24)); // prettier-ignore
  });
  // earth thrown out of them, round every piece
  P.part('banks', { near: 140, far: 420, solid: false }, (g) => {
    g.ink('mud', 0x5a4630, { age: 0.8 });
    for (const [a, b] of DITCH) {
      const L = strip(a, b, -1.55, -4.55, 4),
        ring = L.reduce((n, [x, z], i) => ((q) => n + x * q[1] - q[0] * z)(L[(i + 1) % L.length]), 0) > 0 ? L : L.reverse();
      g.sweep([[0.62, -0.06], [0.24, 0.2], [-0.12, 0.23], [-0.5, -0.06]], ring.map(([x, z]) => [x, 0, z]), { closed: true }); // prettier-ignore
    }
  });
  // nipa palms stand in the water, all leaf and no trunk: oil palms sunk to their heads
  DITCH.forEach(([a, b], i) => {
    for (let k = 0, s = a + 2.5; s < b - 1; k++, s += 4.4 + 4 * noise(i * 9 + k)) {
      const q = i * 17 + k,
        h = 6.2 + 3.4 * noise(q + 61),
        [x, z] = beside(s, -4.9 - 1.9 * noise(q + 60));
      if (noise(q + 62) > 0.24) P.tree('oilpalm', x, z, h, { y: -0.76 * h, wide: 3 });
    }
  });
  // old trees beside the path; ferns sit on their trunks where the rain runs down
  const nests = [];
  for (let s = 21, i = 0; s < LONG - 16; s += 23, i++) {
    const kind = ['rain', 'fig', 'jungle2', 'tamarind'][i % 4],
      h = 13 + 6 * noise(i + 210),
      thick = { rain: 0.031, fig: 0.041, jungle2: 0.0145, tamarind: 0.031 }[kind] * h,
      off = 2.7 + thick + noise(i + 220),
      [x, z] = beside(s, i % 3 === 2 ? -6.4 - noise(i) : off);
    P.tree(kind, x, z, h, { wide: 5 });
    for (let k = 0; k < 4; k++) {
      const turn = 360 * noise(i * 5 + k + 230),
        t = (turn * PI) / 180,
        y = 1.7 + 0.62 * k + 0.4 * noise(i * 7 + k);
      nests.push([x + sin(t) * thick * 0.93, y, z + cos(t) * thick * 0.93, turn, 0.55 + 0.6 * noise(i * 3 + k + 240)]);
    }
  }
  // bird's nest fern: a funnel of long straps, those outside hang
  P.copies('nest ferns', { near: 26, far: 80, solid: false }, (g) => {
    const n = [6, 11, 17][g.level + (g.fine ? 1 : 0)] ?? 17,
      m = g.level ? 5 : 2;
    g.ink('mud', 0x4a3522, { age: 0.9 }).ball(0, -0.06, 0.02, 0.13, 0.12, 0.11, 7);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        up = 1.25 - 0.95 * (i / n),
        l = 0.72 + 0.3 * noise(i + 5),
        w = 0.055 + 0.02 * noise(i + 8),
        c = [0x5f9a35, 0x4f8a30, 0x79ab44, 0x3f7628][i % 4],
        // straight up at first, bending over to the tip; what would grow into the trunk turns outwards
        at = (t, e) => {
          const r = l * (cos(up) * t + 0.34 * t * t),
            x = sin(a) * r + cos(a) * e,
            z = max(cos(a) * r - sin(a) * e, -0.02) + 0.1 * t;
          return [x, l * (sin(up) * t - 0.62 * (1.2 - 0.5 * up) * t * t), z];
        },
        wide = (t) => w * sqrt(max(0, sin(PI * min(1, 0.12 + t * 0.88)))) + 0.004;
      for (let j = 0; j < m; j++) {
        const [t, u] = [j / m, (j + 1) / m],
          Q = [at(t, -wide(t)), at(t, wide(t)), at(u, wide(u)), at(u, -wide(u))];
        g.ink('plain', c, { age: 0.2 }).quad(...Q, { E: false });
        g.quad(Q[1], Q[0], Q[3], Q[2], { E: false });
      }
    }
  }, nests); // prettier-ignore
  // lotus leaves on the water, and on its banks what gardeners plant
  const pads_ = [],
    flowers = [];
  DITCH.forEach(([a, b], i) => {
    for (let k = 0; k < 26; k++) {
      const q = i * 40 + k;
      if (noise(i + 3) < 0.3) continue;
      const [x, z] = beside(a + 1.5 + noise(q) * (b - a - 3), -2.2 - 1.7 * noise(q + 500));
      pads_.push([x, WATER + 0.012 + 0.004 * noise(q + 7), z, 360 * noise(q + 90), 0.5 + 0.8 * noise(q + 33)]);
      if (noise(q + 71) > 0.88) flowers.push([x + 0.1, WATER, z, 360 * noise(q), 0.8 + 0.4 * noise(q + 5)]);
    }
  });
  P.copies('lily pads', { near: 30, far: 90, solid: false }, (g) => {
    const n = g.fine ? 14 : 7;
    g.ink('glaze', 0x4a7a38, { age: 0.3 }).flat(Array.from({ length: n + 1 }, (_, i) => ((a) => [0.24 * sin(a), 0.24 * cos(a)])(0.25 + (i / n) * (2 * PI - 0.5))).concat([[0, 0.02]]), 0); // prettier-ignore
  }, pads_); // prettier-ignore
  P.copies('lilies', { near: 30, far: 90, solid: false }, (g) => {
    g.ink('leaf', 0x4a6a34).tube([[0, -0.1, 0, 0.008], [0, 0.16, 0, 0.008]], 4);
    for (const [n, r, t] of [[8, 0.1, 40], [6, 0.08, 18]]) g.ring(n, (g) => g.at(0, 0.16, 0, 0, 1, (g) => { g.push().tilt(t); g.ink('plain', 0xe88ab8).tri([-0.03, 0, 0.01], [0.03, 0, 0.01], [0, r, 0.02]).tri([0.03, 0, 0.01], [-0.03, 0, 0.01], [0, r, 0.02]); g.pop(); })); // prettier-ignore
    g.ink('plain', 0xf0c030).ball(0, 0.18, 0, 0.02, 0.015, 0.02, 6);
  }, flowers); // prettier-ignore
  // palms and bananas close to the path, so that one rides under them
  for (let s = 16, i = 0; s < LONG - 14; s += 9.5, i++) {
    const k = i % 5,
      [x, z] = beside(s, k === 3 ? -5.9 - noise(i) : 2.7 + 1.6 * noise(i + 40));
    P.tree(['banana', 'coconut', 'banana', 'coconut', 'bamboo'][k], x, z, [3.6, 9, 3, 11, 7][k] + 1.4 * noise(i + 8), k === 1 || k === 3 ? { lean: heading(s) + (k === 1 ? -90 : 90) } : {}); // prettier-ignore
  }
  // seats at the wide places
  P.copies('benches', { near: 40, far: 120 }, (g) => bench(g, 1.7, 'teak', 0x7a5a3c), BAYS.map((s) => { const [x, z] = beside(s, HALF + 0.85); return [x, rise(s), z, heading(s) - 90]; })); // prettier-ignore
  // small lamps on posts, low, one every eighteen metres
  const lamps = [];
  for (let s = 12; s < LONG - 6; s += 18) lamps.push([...((p) => [p[0], 0, p[1]])(beside(s, HALF + 0.32)), heading(s)]);
  P.copies('lamps', { near: 40, far: 220 }, (g) => {
    g.ink('metal', 0x2e4a3a, { age: 0.5 }).tube([[0, 0, 0, 0.035], [0, 2.15, 0, 0.028]], 6);
    g.ink('lamp', 0xffd9a0).ball(0, 2.2, 0, 0.085, 0.1, 0.085, 9);
    g.ink('metal', 0x2e4a3a).round([[0.16, 2.28], [0.03, 2.38], [0, 2.38]], 10);
  }, lamps); // prettier-ignore
  for (const [x, , z] of lamps) P.lamp(x, 2.1, z, 0.3, 0xffcf8a);

  // the board at the street, and the one about the lizard
  const board = (s, off, w, text, back, ink) => {
    const [x, z] = beside(s, off);
    P.part(`board ${s}`, { near: 60, far: 200 }, (g) =>
      g.at(x, 0, z, heading(s) + 180, 1, (g) => {
        g.ink('teak', 0x6a4a30, { age: 0.6 });
        for (const k of [-1, 1]) g.box(k * (w / 2 - 0.12), 0, -0.05, 0.1, 2.5, 0.08);
        g.at(0, 1.55, 0.02, 0, 1, (g) => P.sign(g, text, w, 0.85, { back, ink, frame: ink }));
      }),
    );
  };
  board(3, 2.1, 2.5, ['ทางแคบ ขี่ช้า ๆ', 'NARROW WAY · RIDE SLOWLY'], 0x2f5a3a, 0xf6efd8);
  board(BAYS[1] - 14, 2.0, 2.2, ['ระวังตะกวด เขาไม่ระวังเรา', 'MIND THE LIZARD. HE WON’T MIND YOU'], 0xf0c030, 0x2a2018);

  // the yard: a house on stilts, jars, a table under it, ducks
  const [X, Z] = YARD;
  P.part('house', { near: 160, close: 22, far: 500 }, (g) => g.at(X - 5, 0, Z - 3, 55, 1, (g) => stilt(g, { style: 'central', w: 6, l: 7.4, h: 2.2, veranda: 3, colour: 0x7e5232, seed: 5 }))); // prettier-ignore
  P.part('kitchen', { near: 60, close: 12, far: 160 }, (g) => {
    g.at(X + 2.4, 0, Z - 8, 20, 1, (g) => {
      for (const x of [-1.7, 1.7])
        for (const z of [-1.2, 1.2]) g.ink('teak', 0x6a4a30, { age: 0.6 }).box(x, 0, z, 0.11, z < 0 ? 2.5 : 2.2, 0.11);
      g.ink('iron', 0xa8a49c, { age: 0.7 }).quad([-2, 2.15, 1.6], [2, 2.15, 1.6], [2, 2.58, -1.6], [-2, 2.58, -1.6]);
      // a clay stove with a pan on it, eggs in a basket
      g.ink('teak', 0x8a6444, { age: 0.5 }).box(0, 0.6, -0.5, 3, 0.07, 0.9, { under: true });
      for (const x of [-1.3, 1.3]) g.box(x, 0, -0.5, 0.08, 0.6, 0.7);
      g.at(-0.7, 0.67, -0.5, 0, 1, (g) => { g.ink('laterite', 0xa85a3a).round([[0.17, 0], [0.22, 0.25], [0.19, 0.27], [0.14, 0.2]], 14); g.ink('metal', 0x26262a, { age: 0.3 }).round([[0.08, 0.27], [0.27, 0.36], [0.26, 0.365], [0.07, 0.285], [0, 0.285]], 18).box(0.42, 0.34, 0, 0.34, 0.025, 0.04); g.ink('lamp', 0xff6a20, { p: 1 }).ball(0, 0.12, 0, 0.1, 0.05, 0.1, 7); }); // prettier-ignore
      g.at(0.6, 0.67, -0.5, 0, 1, (g) => { g.ink('bamboo').round([[0.16, 0], [0.24, 0.14], [0.225, 0.14], [0.15, 0.03]], 14); if (g.fine) for (let i = 0; i < 11; i++) g.ink('china', 0xe8f0ea).ball(0.12 * spread(i) * sin(i * 2.4), 0.11 + 0.05 * (i < 4 ? 1 : 0), 0.12 * spread(i) * cos(i * 2.4), 0.032, 0.026, 0.026, 7); }); // prettier-ignore
    });
  });
  P.copies('jars', { near: 40, far: 140 }, (g) => g.ink('glaze', 0x5a2f1c).round([[0.24, 0], [0.42, 0.35], [0.4, 0.62], [0.28, 0.76], [0.31, 0.82], [0.25, 0.82]], 16), [[X - 8.6, 0, Z + 1.4], [X - 8.9, 0, Z + 2.5], [X - 8.2, 0, Z + 3.4, 0, 0.8]]); // prettier-ignore
  P.copies('pots', { near: 40, far: 120 }, (g) => pot(g, 0.6, COPY), [[X + 6.5, 0, Z - 2, 0, 1, 0x3f7a30], [X + 7.4, 0, Z - 1.2, 0, 0.8, 0x5a8a34], [X + 6.9, 0, Z - 3.1, 0, 1.1, 0x2f6a34]]); // prettier-ignore
  P.lamp(X + 2.2, 2, Z - 7.4, 0.6, 0xffc070);
  P.tree('mango', X + 8.5, Z - 8.5, 7);
  P.tree('coconut', X - 10.5, Z + 8, 10);
  P.tree('coconut', X + 2, Z + 11.5, 12);
  P.tree('banana', X - 10.8, Z - 9.5, 3.8);
  // six ducks on the pond, each on a round of its own
  for (let i = 0; i < 6; i++)
    P.moves(
      `duck ${i}`,
      { at: [X + 9, WATER - 0.02, Z + 9], far: 70 },
      (g) => {
        const c = i % 3 ? 0xf2ede0 : 0x8a7a5e;
        g.ink('plain', c).ball(0, 0.09, 0, 0.1, 0.085, 0.17, 10);
        g.push().move(0, 0.12, -0.15).tilt(-35).ball(0, 0, 0, 0.05, 0.03, 0.08, 7).pop();
        g.tube(
          [
            [0, 0.12, 0.11, 0.045],
            [0, 0.23, 0.15, 0.034],
            [0, 0.28, 0.16, 0.03],
          ],
          7,
        ).ball(0, 0.3, 0.17, 0.045, 0.043, 0.052, 9);
        g.ink('plain', 0xe89a28).box(0, 0.282, 0.235, 0.04, 0.016, 0.06, { under: true });
        g.ink('plain', 0x16120e);
        for (const s of [-1, 1]) g.ball(s * 0.037, 0.312, 0.19, 0.008, 0.008, 0.008, 5);
      },
      (o, t) => {
        const w = (0.09 + 0.02 * (i % 3)) * (i % 2 ? 1 : -1),
          a = (t * w + i * 1.05) % (2 * PI),
          r = 1 + 0.36 * i + 0.25 * sin((t * 0.21 + i) % (2 * PI));
        o.position.set(X + 9 + r * sin(a), WATER - 0.02 + 0.008 * sin((t * 2.1 + i) % (2 * PI)), Z + 9 + r * cos(a));
        o.rotation.y = a + (w > 0 ? PI / 2 : -PI / 2);
      },
    );
  P.sound('water', X + 9, 0, Z + 9, { r: 14, gain: 0.3 });
  P.sound('birds', ...((p) => [p[0], 4, p[1]])(beside(BAYS[1])), { r: 90, gain: 0.6 });
  const [mx, mz] = beside(BAYS[1] - 5),
    [sx, sz] = beside(1);
  P.point({ id: 'street', name: 'Where the path begins', local: 'ปากทาง', x: sx, z: sz, r: 4, kind: 'view', about: 'Five feet of concrete, and no rail.' }); // prettier-ignore
  P.point({ id: 'middle', name: 'A wide place', local: 'ที่หลบ', x: mx, y: 1.15, z: mz, r: 4, kind: 'view', about: 'Here two bicycles can pass, or one bicycle and one lizard.' }); // prettier-ignore
  P.point({ id: 'yard', name: 'The house with the ducks', local: 'บ้านยายไข่เป็ด', x: X + 3, z: Z - 2.6, r: 6, kind: 'view', about: 'Thirty eggs a day, on a good day.' }); // prettier-ignore
}
