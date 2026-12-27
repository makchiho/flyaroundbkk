// A temple fair in the yard at the foot of the Golden Mount, set up for three nights: a likay stage with a painted palace, plastic chairs, stalls, a small
// wheel, and bulbs over everything. The company, its name and its palace are made up.
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const FLOOR = 1.2, // of the stage
  W = 11.4, // its width, and how deep it is
  D = 7,
  Z = -24, // its middle
  WHEEL = [-23, -20.5], // x and z of the wheel, in the lane beside the hall
  GATE = 10.2, // z of the arch, where the street is
  EDGE = Z + D / 2,
  TOP = 5.4; // the beam over it, above the ground
const BULB = [0xffd48a, 0xff5a4a, 0x7ae08a, 0x6ab8ff, 0xffa030];
const CHAIR = [0xc8322c, 0x2f62a8, 0xc8322c, 0x2f8a5a];
const HOURS = [17.6, 23.8];
// the rows: [x, z], an aisle in the middle for whoever comes late
const ROWS = Array.from({ length: 8 }, (_, r) => EDGE + 4.6 + r * 1.35),
  SEATS = ROWS.flatMap((z, r) => [-5.2, -4.5, -3.8, -3.1, -2.4, -1.7, 1.7, 2.4, 3.1, 3.8, 4.5, 5.2].map((x, k) => [x + 0.05 * sin(r * 7 + k * 3), z + 0.05 * sin(k * 5 + r), 180 + 8 * sin(r * 3 + k * 11), r * 12 + k])); // prettier-ignore

export function build(P) {
  // the wheel turns by the clock everybody shares: a turn in forty seconds
  P.moves(
    'wheel',
    { at: [WHEEL[0], 6.4, WHEEL[1]], far: 900 },
    (g) => {
      const N = 10,
        R = 5.1;
      for (const s of [-0.7, 0.7]) {
        g.ink('steel', 0xe8e4da);
        g.tube(Array.from({ length: 41 }, (_, i) => [R * sin((i * PI) / 20), R * cos((i * PI) / 20), s, 0.045]), 6, { caps: false }); // prettier-ignore
        for (let i = 0; i < N; i++) {
          const a = (i * 2 * PI) / N;
          g.tube([[0, 0, s * 0.6, 0.035], [R * sin(a), R * cos(a), s, 0.03]], 5); // prettier-ignore
        }
        for (let i = 0; i < 40; i++) {
          const a = ((i + 0.5) * PI) / 20;
          g.ink('lamp', BULB[i % 5]).ball(R * sin(a), R * cos(a), s * 1.12, 0.07, 0.07, 0.07, 5);
        }
      }
      // round tubs, so that nobody sees them stand on their heads
      for (let i = 0; i < N; i++) {
        const a = (i * 2 * PI) / N;
        g.ink('metal', [0xc8322c, 0xf0b828, 0x2f8a5a, 0x2f62a8, 0xe07aa0][i % 5]).ball(
          R * sin(a),
          R * cos(a),
          0,
          0.62,
          0.62,
          0.5,
          12,
        );
        g.ink('metal', 0xf4efe2).ball(R * sin(a), R * cos(a), 0, 0.64, 0.1, 0.52, 12);
      }
      g.ink('metal', 0xc8322c).push().tilt(90).move(0, -0.8, 0).round([[0.34, 0], [0.34, 1.6], [0, 1.6]], 14).pop(); // prettier-ignore
    },
    (o, t) => {
      o.rotation.z = -((t % 40) / 40) * 2 * PI;
    },
  );
  P.part('wheel frame', { near: 160, far: 900 }, (g) => {
    const [X, V] = WHEEL;
    g.ink('steel', 0x2f62a8);
    for (const s of [-1.05, 1.05]) for (const k of [-1, 1]) g.beam([X + k * 2.6, 0, V + s], [X, 6.4, V + s], 0.14);
    g.beam([X, 6.4, V - 1.1], [X, 6.4, V + 1.1], 0.16);
    g.ink('teak', 0x8a6a48, { age: 0.6 }).box(X, 0, V, 4.4, 0.5, 2.6);
    g.at(X, 0.5, V + 1.3, 0, 1, (g) => P.sign(g, ['ชิงช้าสวรรค์ ๒๐ บาท', 'WHEEL · 20 BAHT'], 2.4, 0.6, { back: 0xf0b828, ink: 0x8a1f1a, night: true })); // prettier-ignore
  });

  P.part('stage', { near: 220, close: 34 }, (g) => {
    // boards on trestles, a skirt of cloth round it
    g.ink('teak', 0x8a6240, { age: 0.5 }).box(0, FLOOR - 0.1, Z, W, 0.1, D);
    g.ink('cloth', 0x9a2230).box(0, 0, EDGE - 0.05, W, FLOOR - 0.1, 0.04);
    for (const s of [-1, 1]) g.box(s * (W / 2 - 0.05), 0, Z, 0.04, FLOOR - 0.1, D - 0.1);
    for (let i = 0; i < 12; i++) g.ink('cloth', 0xe8b84a).at(-W / 2 + (i + 0.5) * (W / 12), FLOOR - 0.12, EDGE, 0, 1, (g) => g.tri([-0.46, 0, 0], [0, -0.42, 0], [0.46, 0, 0])); // prettier-ignore
    for (const k of [0, 1, 2])
      g.ink('teak', 0x7a5636, { age: 0.6 }).box(W / 2 - 1, 0, EDGE + 1.05 - k * 0.35, 1.4, 0.3 + k * 0.3, 0.35);
    // the frame of it: posts, a beam, a tin roof
    g.ink('steel', 0x9aa0a4);
    for (const s of [-1, 1]) for (const z of [EDGE - 0.15, Z - D / 2 + 0.1]) g.box((s * W) / 2, 0, z, 0.12, TOP + 0.3, 0.12);
    g.ink('iron', 0xa8aca8, { age: 0.6 }).quad([-W / 2 - 0.5, TOP + 0.75, EDGE + 0.7], [W / 2 + 0.5, TOP + 0.75, EDGE + 0.7], [W / 2 + 0.5, TOP + 0.05, Z - D / 2 - 0.4], [-W / 2 - 0.5, TOP + 0.05, Z - D / 2 - 0.4]); // prettier-ignore
    // the front: a painted arch with the name of the company
    const F = EDGE + 0.05;
    for (const s of [-1, 1]) {
      g.ink('plain', 0x7a1f4a).box(s * (W / 2 + 0.1), 0.1, F, 1.1, TOP + 0.3, 0.06);
      g.ink('plain', 0xe8b84a).box(s * (W / 2 + 0.1), 0.1, F + 0.03, 0.9, TOP + 0.1, 0.03);
      g.ink('plain', 0x2f62a8).box(s * (W / 2 + 0.1), 0.2, F + 0.05, 0.74, TOP - 0.1, 0.03);
      for (let i = 0; i < 6; i++)
        g.ink('plain', i % 2 ? 0xf0b828 : 0xe0506a).ball(s * (W / 2 + 0.1), 0.9 + i * 0.8, F + 0.08, 0.2, 0.28, 0.03, 9);
    }
    g.ink('plain', 0x7a1f4a).box(0, TOP - 0.55, F, W + 1.3, 1.5, 0.06);
    g.at(0, TOP - 0.4, F + 0.05, 0, 1, (g) => P.sign(g, ['ลิเกคณะโตดาวลอย', 'LIKAY · TOH AND THE DRIFTING STARS'], W - 0.6, 1.15, { back: 0xb8264a, ink: 0xffe08a, night: true })); // prettier-ignore
    // cloth at the sides, so that no street looks in behind the players
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) g.ink('cloth', i % 2 ? 0x5a2a6a : 0x6a3480).box(s * (W / 2 + 0.03 * (i % 2)), FLOOR, Z - D / 2 + 0.6 + i * 1.02, 0.03, TOP - FLOOR + 0.1, 1.04); // prettier-ignore
    // curtains, gathered at the sides
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) g.ink('cloth', i % 2 ? 0xa8203a : 0xc02c48).at(s * (W / 2 - 0.5 - i * 0.2), FLOOR, EDGE - 0.5, 0, 1, (g) => g.round([[0.13, 0], [0.1, 1.5], [0.15, TOP - FLOOR - 0.5]], 8)); // prettier-ignore
    palace(g);
  });
  // the band sits at the side: a ring of gongs, two drums, a xylophone
  P.part('band', { near: 70, far: 140 }, (g) => {
    g.push().move(-3.9, FLOOR, Z - 1);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 5.2 + 0.55;
      g.ink('bronze', 0xc09a4a).at(0.72 * sin(a), 0.34, 0.72 * cos(a), 0, 1, (g) => g.round([[0.1, 0], [0.1, 0.05], [0.03, 0.07], [0, 0.09]], 10)); // prettier-ignore
    }
    g.ink('teak', 0x6a3a22).tube(Array.from({ length: 21 }, (_, i) => [0.86 * sin(0.4 + i * 0.27), 0.3, 0.86 * cos(0.4 + i * 0.27), 0.03]), 6); // prettier-ignore
    g.pop();
    for (const [x, z, r] of [[-4.6, Z + 1.2, 0.34], [-3.8, Z + 1.3, 0.3]]) g.ink('lacquer', 0x7a2a1c).at(x, FLOOR, z, 0, 1, (g) => g.round([[r * 0.8, 0], [r, 0.35], [r * 0.8, 0.7]], 16).ink('plain', 0xe8dcc0).round([[r * 0.8, 0.7], [0, 0.71]], 16)); // prettier-ignore
  });
  // two towers of loudspeakers: a fair one cannot hear at the other end of the district is none
  P.copies('speakers', { near: 90, far: 260, solid: true }, (g) => {
    for (let i = 0; i < 3; i++) {
      g.ink('plain', 0x1c1c20).box(0, i * 0.95, 0, 1.1, 0.92, 0.8);
      g.ink('plain', 0x3a3a40).ball(0, i * 0.95 + 0.42, 0.4, 0.32, 0.32, 0.03, 14);
      g.ink('metal', 0x8a8a90).ball(0, i * 0.95 + 0.42, 0.42, 0.11, 0.11, 0.03, 9);
    }
  }, [[-7.4, 0, EDGE + 0.6, 12], [7.4, 0, EDGE + 0.6, -12]]); // prettier-ignore

  P.copies('chairs', { near: 45, far: 170 }, (g) => {
    g.ink('plain', COPY).box(0, 0.42, 0, 0.42, 0.04, 0.42, { under: true });
    g.push().move(0, 0.44, -0.2).tilt(-9).box(0, 0, 0, 0.4, 0.42, 0.03).pop(); // prettier-ignore
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.18, 0, b * 0.18, 0.035, 0.42, 0.035);
  }, SEATS.map(([x, z, a, i]) => [x, 0, z, a, 1, CHAIR[(i * 7) % 4]])); // prettier-ignore
  // it fills from the front, where the aunts sit who come every year
  ROWS.forEach((_, r) => P.seat(SEATS.filter(([, , , i]) => ((i / 12) | 0) === r && (i * 5 + r) % 7 !== 0).map(([x, z, a]) => [x, 0.46, z, a]), { hours: [HOURS[0] + r * 0.2, HOURS[1] - 0.1 * r], snap: { share: 0.15, hours: HOURS } })); // prettier-ignore
  P.crowd(0, 1.5, 14, 6, { hours: HOURS });
  P.crowd(-15, -16, 9, 4, { hours: HOURS });

  // stalls along both sides
  const S = [['food', 0xd84a3a], ['fruit', 0x2f8a5a], ['cloth', 0xf0b828], ['food', 0x2f62a8], ['flowers', 0xe07aa0]]; // prettier-ignore
  for (const s of [-1, 1])
    S.forEach(([goods, colour], i) => {
      const x = s * 9.4,
        z = -3 + i * 4.6 + (s > 0 ? 0 : 1.4);
      if (z > 7.8) return; // there the street begins
      P.part(`stall ${s} ${i}`, { near: 80, far: 240 }, (g) => {
        g.at(x, 0, z, s * -90, 1, (g) => stall(g, 2.6, { goods, cover: 'awning', colour, seed: i * 3 + s }));
        g.solid(false)
          .ink('lamp', 0xfff0d0)
          .box(x - s * 0.1, 2.02, z, 0.06, 0.06, 1.3, { under: true });
      });
      P.lamp(x - s * 0.7, 2.1, z, 0.34, 0xffe2b0, { spark: false });
    });

  // bulbs on strings, from post to post and across
  const POLES = [[-7.2, -13], [-7.2, -1.5], [-3.4, GATE], [7.2, -13], [7.2, -1.5], [3.4, GATE], [-15, -13.6], [-15.5, -27], [-30, -13.6], [-30, -27.5]], // prettier-ignore
    H = 4.7,
    LINES = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5], [0, 6], [6, 8], [6, 7], [7, 9]], // prettier-ignore
    bulbs = [];
  LINES.forEach(([a, b], l) => {
    const [A, B] = [POLES[a], POLES[b]],
      n = Math.round(Math.hypot(A[0] - B[0], A[1] - B[1]) / 0.75);
    for (let i = 1; i < n; i++) {
      const u = i / n;
      bulbs.push([A[0] + (B[0] - A[0]) * u, H - 0.75 * 4 * u * (1 - u), A[1] + (B[1] - A[1]) * u, 0, 1, BULB[(i + l) % 5]]);
    }
  });
  for (let i = 0; i < 26; i++) bulbs.push([-W / 2 - 0.5 + (i * (W + 1)) / 25, TOP + 1.02, EDGE + 0.14, 0, 1.3, BULB[i % 5]]);
  P.copies('bulbs', { near: 40, far: 700 }, (g) => g.ink('lamp', COPY).ball(0, 0, 0, 0.055, 0.075, 0.055, g.fine ? 8 : 4), bulbs);
  P.part('strings', { near: 60, far: 160, solid: false }, (g) => {
    g.ink('plain', 0x181818);
    for (const [a, b] of LINES) {
      const [A, B] = [POLES[a], POLES[b]];
      g.tube(Array.from({ length: 13 }, (_, i) => [A[0] + ((B[0] - A[0]) * i) / 12, H + 0.07 - 3 * (i / 12) * (1 - i / 12), A[1] + ((B[1] - A[1]) * i) / 12, 0.008]), 3); // prettier-ignore
    }
  });
  P.copies('poles', { near: 60, far: 200 }, (g) => g.ink('bamboo').tube([[0, 0, 0, 0.05], [0, H + 0.2, 0, 0.035]], 7), POLES.map(([x, z]) => [x, 0, z])); // prettier-ignore
  P.part('arch', { near: 160, far: 500 }, (g) => {
    g.ink('bamboo');
    for (const s of [-1, 1]) for (const d of [0, 0.5]) g.tube([[s * (3.4 + d), 0, GATE, 0.06], [s * (3.4 + d), 4.4, GATE, 0.05]], 7); // prettier-ignore
    g.box(0, 4.25, GATE, 8, 0.08, 0.08);
    g.at(0, 3.3, GATE + 0.1, 0, 1, (g) => P.sign(g, ['งานวัดประจำปี ๓ วัน ๓ คืน', 'TEMPLE FAIR · 3 DAYS 3 NIGHTS'], 6.6, 0.95, { back: 0xf0b828, ink: 0x8a1f1a, night: true })); // prettier-ignore
    for (let i = 0; i < 9; i++) g.ink('cloth', [0xe8b84a, 0xc8322c, 0xf4efe2][i % 3]).at(-3 + i * 0.75, 4.95, GATE, 0, 1, (g) => g.tri([-0.28, 0, 0], [0.28, 0, 0], [0, 0.5, 0])); // prettier-ignore
  });
  for (const [x, y, z, s, c] of [[-3, 4.6, Z + 2.2, 0.9, 0xffc890], [3, 4.6, Z + 2.2, 0.9, 0xffb0c8], [0, 4.6, Z, 0.9, 0xffe0b0], [0, 4, -10, 0.4, 0xffd090], [0, 4, 0, 0.45, 0xffd090], [0, 3, 9.4, 0.5, 0xffd890], [-15, 4, -20, 0.45, 0xffd090], [WHEEL[0], 4, WHEEL[1], 0.7, 0xff9a80]]) P.lamp(x, y, z, s, c, { spark: false }); // prettier-ignore
  P.smoke([
    [-9.4, 1.1, -1.6, 0.5, 'steam'],
    [9.4, 1.1, -3, 0.5, 'steam'],
  ]);
  P.point({ id: 'stage', name: 'The likay stage', local: 'เวทีลิเก', x: 0, y: FLOOR, z: Z + 0.9, r: 9, kind: 'view', about: 'Sequins, sudden rhymes and a hero who always wins, though sometimes late.' }); // prettier-ignore
}

// the cloth behind them: evening over a palace that never was, painted flat in five colours, one sheet before the other
function palace(g) {
  const z = Z - D / 2 + 0.25,
    y = FLOOR,
    H = TOP - FLOOR - 0.2;
  const bands = [0x3a3a7a, 0x6a4a8a, 0xb8607a, 0xe89060, 0xf4c070];
  bands.forEach((c, i) => g.ink('plain', c).box(0, y + H - ((i + 1) * H) / 5, z, W - 0.3, H / 5 + 0.002, 0.03));
  g.ink('plain', 0xffe6a0).ball(-2.6, y + 1.7, z + 0.03, 0.62, 0.62, 0.02, 22);
  const hills = (c, h, k, d) => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24 - 0.5) * (W - 0.3),
        b = ((i + 1) / 24 - 0.5) * (W - 0.3),
        f = (x) => y + h + 0.32 * h * sin(x * k) + 0.2 * h * sin(x * k * 2.3 + 1);
      g.ink('plain', c).quad([a, y, z + d], [b, y, z + d], [b, f(b), z + d], [a, f(a), z + d]);
    }
  };
  hills(0x5a4a7a, 1.15, 0.9, 0.05);
  // a middle hall and two wings, roofs in three steps, a spire
  const hall = (x, s, d) => {
    const tri = (w, h, at, c) => g.ink('plain', c).tri([x - w * s, y + at * s, z + d], [x + w * s, y + at * s, z + d], [x, y + (at + h) * s, z + d + 0.002]); // prettier-ignore
    g.ink('plain', 0xf4efe2).box(x, y, z + d - 0.01, 1.9 * s, 1.1 * s, 0.02);
    for (let i = 0; i < 4; i++)
      g.ink('plain', 0xb8264a).box(x + (i - 1.5) * 0.45 * s, y + 0.1 * s, z + d + 0.004, 0.2 * s, 0.72 * s, 0.01);
    tri(1.35, 0.85, 1.05, 0xc8502c);
    tri(1.05, 0.8, 1.42, 0x2f7a4a);
    tri(0.72, 0.8, 1.8, 0xe8a030);
    tri(0.13, 1.1, 2.4, 0xffe08a);
  };
  hall(-3.7, 0.62, 0.08);
  hall(3.9, 0.62, 0.08);
  hall(1.1, 1.02, 0.1);
  hills(0x2f6a4a, 0.42, 1.7, 0.14);
}
