// The red rice mill on the lake (Hap Ho Hin): three long halls side by side, their gables to the street, dark red boards and iron, a chimney of brick, and
// behind it a quay with a pier. Outline from the open map; that there were steam, a brick chimney and rusting machines inside is told by those who describe it.
// Heights, the division into halls and all machines are worked out, not measured.
const { min, max, sin, cos, PI, round, abs } = Math;
export const X0 = -39.5,
  X1 = -5.4; // lake side, street side
// z from, z to, eave, ridge
export const HALLS = [[-64, -47, 5.4, 9.6], [-47, -30, 7.6, 12.6], [-30, -12.8, 5.4, 9.8]]; // prettier-ignore
const TIN = 0x54201a, RED = 0x7c241c, DARK = 0x4a1814, CREAM = 0xe6dcc0; // prettier-ignore
export const QUAY = [-47.5, -66, 0]; // edge of the quay over the water, from z, to z

// a wall in the plane z = 0 seen from +z with its middle at x = 0: gable, a door cut out from below, windows [x, y, w, h]
function gable(g, w, e, r, door, holes) {
  const [dw, dh, dx = 0] = door, a = w / 2; // prettier-ignore
  g.plate([[-a, 0], [dx - dw / 2, 0], [dx - dw / 2, dh], [dx + dw / 2, dh], [dx + dw / 2, 0], [a, 0], [a, e], [0, r], [-a, e]], -0.14, 0.14, { holes: g.fine ? holes.map(([x, y, w, h]) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]) : [] }); // prettier-ignore
}
/** a shutter of slats, hinge at x = 0, opening towards s */
function shutter(g, s, w, h, colour) {
  g.ink('teak', colour, { q: 1, age: 0.6 }).box((s * w) / 2, 0, 0, w - 0.02, h, 0.045);
  if (g.close)
    for (let i = 0; i < 12; i++) g.box((s * w) / 2, 0.08 + (i * (h - 0.16)) / 12, 0.028, w - 0.14, 0.05, 0.02, { top: [1, 0.3] });
}
function windowAt(g, x, y, w, h, open = 65) {
  g.at(x, y, 0.02, 0, 1, (g) => {
    g.ink('teak', DARK, { age: 0.5 })
      .box(0, -0.12, 0, w + 0.3, 0.12, 0.16, { under: true })
      .box(0, h, 0, w + 0.3, 0.14, 0.12, { under: true });
    for (const s of [-1, 1]) g.box((s * (w + 0.12)) / 2, 0, 0, 0.12, h, 0.1);
    if (!g.fine)
      return void g.ink('room', 0x241410).quad([-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03]);
    for (const s of [-1, 1]) g.at((s * w) / 2, 0, 0.07, s * open, 1, (g) => shutter(g, -s, w / 2, h, 0x9a3a2a));
    for (let i = 1; i < 5; i++) g.ink('metal', 0x2a2420, { age: 0.8 }).box(-w / 2 + (i * w) / 5, 0, -0.06, 0.025, h, 0.025);
  });
}
// one slope of a roof, seen from both sides
const slope = (g, a, b, c, d) => (g.quad(a, b, c, d), g.fine && g.quad(b, a, d, c, { ao: 0.6 }));

export function mill(P) {
  // ---- street front, one part to a hall ----
  HALLS.forEach(([z0, z1, e, r], i) => {
    const w = z1 - z0, zc = (z0 + z1) / 2, mid = i === 1; // prettier-ignore
    P.part(`mill front ${i}`, { near: 130, close: 14 }, (g) =>
      g.at(X1, 0, zc, 90, 1, (g) => {
        const door = mid ? [5, 4.4] : [3.2, 3.3, i ? -3.4 : 3.4], low = mid ? [-6, 6] : i ? [1.2, 5.6] : [-5.6, -1.2]; // prettier-ignore
        const holes = [
          ...low.map((x) => [x, 1.2, 1.5, 1.9]),
          ...(mid ? [-5.4, -1.8, 1.8, 5.4] : [-3, 3]).map((x) => [x, mid ? 5.4 : 4.6, 1.3, mid ? 1.8 : 1.3]),
        ];
        g.ink('teak', RED, { q: 0.4, age: 0.55, glow: 0.7 });
        gable(g, w, e, r, door, holes);
        g.ink('wash', 0xd8cbb0, { age: 0.8, glow: 0.4 }); // a base of lime-washed brick
        for (const [a, b] of [
          [-w / 2, door[2] ? door[2] - door[0] / 2 : -door[0] / 2],
          [(door[2] ?? 0) + door[0] / 2, w / 2],
        ])
          g.box((a + b) / 2, 0, 0.03, b - a, 0.75, 0.16);
        for (const [x, y, w, h] of holes) windowAt(g, x, y, w, h, 40 + ((x * 37) & 63));
        // edges of the gable, ties, corner boards
        g.ink('teak', DARK, { age: 0.6, glow: 0.5 });
        for (const s of [-1, 1]) g.beam([(s * w) / 2, e - 0.05, 0.1], [0, r - 0.02, 0.1], 0.1, 0.34);
        g.box(0, e - 0.6, 0.02, w, 0.26, 0.1, { under: true });
        if (mid) g.box(0, 4.75, 0.02, w, 0.24, 0.12, { under: true });
        for (const s of [-1, 1]) g.box(s * (w / 2 - 0.1), 0.7, 0.02, 0.22, e - 0.7, 0.1);
        g.ink('teak', DARK, { age: 0.5 }).box(door[2] ?? 0, door[1], 0.03, door[0] + 0.6, 0.3, 0.2, { under: true });
        for (const s of [-1, 1]) g.box((door[2] ?? 0) + s * (door[0] / 2 + 0.14), 0, 0.03, 0.26, door[1], 0.18);
        // sliding doors, pushed aside
        g.ink('teak', 0x8a3022, { q: 1, age: 0.65 });
        for (const s of [-1, 1])
          if (mid || s < 0) g.box((door[2] ?? 0) + s * (door[0] * 0.75 + 0.25), 0.05, 0.14, door[0] / 2, door[1] - 0.1, 0.07);
        if (mid) {
          g.at(0, 7.55, 0.12, 0, 1, (g) =>
            P.sign(g, ['หับ โห้ หิ้น', '合 和 興'], 5.6, 1.5, { back: 0x5a1612, ink: CREAM, night: 0.35, thick: 0.08 }),
          );
          g.ink('lamp', 0xffd8a0);
          for (const x of [-3.1, 3.1]) g.ball(x, 3.9, 0.5, 0.17, 0.2, 0.17, g.fine ? 12 : 5);
          if (g.fine)
            for (const x of [-3.1, 3.1])
              g.ink('metal', 0x201c18).tube(
                [
                  [x, 4.3, 0.05, 0.02],
                  [x, 4.4, 0.35, 0.02],
                  [x, 4.1, 0.5, 0.02],
                ],
                5,
              );
        } else if (g.fine)
          g.at(i ? 3.4 : -3.4, 3.35, 0.06, 0, 1, (g) =>
            P.sign(g, i ? ['โรงสีแดง', 'THE RED RICE MILL'] : ['ท่าน้ำ เดินทะลุได้', 'WAY THROUGH TO THE PIER'], 3, 0.7, {
              back: CREAM,
              ink: 0x5a1612,
              thick: 0.05,
            }),
          );
      }),
    );
    // ---- the hall itself: roof, posts, trusses, lake side ----
    P.part(`mill hall ${i}`, { near: 110, close: 0 }, (g) => {
      const L = X1 - X0, over = 0.7, k = (r - e) / (w / 2); // prettier-ignore
      g.ink('iron', 0x8a5a48, { age: 0.75 });
      const E = (s) => zc + s * (w / 2 + (i === 1 ? 0.5 : (s < 0) === (i === 0) ? over : 0)), y = (z) => r + 0.12 - k * abs(z - zc); // prettier-ignore
      slope(g, [X0 - over, y(E(1)), E(1)], [X1 + over, y(E(1)), E(1)], [X1 + over, r + 0.12, zc], [X0 - over, r + 0.12, zc]);
      slope(g, [X1 + over, y(E(-1)), E(-1)], [X0 - over, y(E(-1)), E(-1)], [X0 - over, r + 0.12, zc], [X1 + over, r + 0.12, zc]);
      g.ink('iron', 0x6a4236, { age: 0.9 }).beam([X0 - over, r + 0.2, zc], [X1 + over, r + 0.2, zc], 0.5, 0.12);
      if (i === 1) {
        // the lantern along the ridge that let out steam and dust
        g.ink('teak', DARK, { age: 0.7 }).box((X0 + X1) / 2, r - 0.3, zc, 18, 1.5, 2.6);
        g.ink('iron', 0x8a5a48, { age: 0.7 });
        for (const s of [-1, 1])
          slope(
            g,
            ...(s > 0
              ? [
                  [-32, r + 1.1, zc + 1.8],
                  [-13, r + 1.1, zc + 1.8],
                  [-13, r + 1.9, zc],
                  [-32, r + 1.9, zc],
                ]
              : [
                  [-13, r + 1.1, zc - 1.8],
                  [-32, r + 1.1, zc - 1.8],
                  [-32, r + 1.9, zc],
                  [-13, r + 1.9, zc],
                ]),
          );
        // walls of the middle hall above the lower roofs
        g.ink('iron', 0x7a3426, { p: 1, age: 0.6 });
        for (const z of [z0, z1]) g.box((X0 + X1) / 2, 5.3, z, L, 2.3, 0.1, { under: true });
      }
      // outer flank
      if (i !== 1) {
        const z = i ? z1 : z0, s = i ? 1 : -1; // prettier-ignore
        g.ink('iron', TIN, { p: 1, age: 0.4, glow: 0.4 }).box((X0 + X1) / 2, 0.8, z, L, e - 0.8, 0.12);
        g.ink('wash', 0xd8cbb0, { age: 0.85, glow: 0.3 }).box((X0 + X1) / 2, 0, z, L, 0.85, 0.2);
        for (let q = 0; q < 6; q++)
          g.at(X0 + 3.4 + q * 5.5, 0, z + s * 0.07, s > 0 ? 0 : 180, 1, (g) =>
            windowAt(g, 0, 1.5, 1.4, 1.7, 30 + ((q * 29) % 60)),
          );
      }
      // the wall to the lake, wide open in the middle
      g.at(X0, 0, zc, -90, 1, (g) => {
        g.ink('iron', TIN, { p: 1, age: 0.45, glow: 0.4 });
        gable(
          g,
          w,
          e,
          r,
          i === 1 ? [7, 4.6] : [3.6, 3.4],
          i === 1
            ? [
                [-6, 5.2, 1.4, 1.6],
                [6, 5.2, 1.4, 1.6],
              ]
            : [],
        );
        g.ink('teak', DARK, { age: 0.6 }).box(0, i === 1 ? 4.6 : 3.4, 0.02, i === 1 ? 7.6 : 4.2, 0.3, 0.2, { under: true });
      });
      if (!g.fine) return;
      g.ink('concrete', 0x8a8074, { age: 0.6 }).box((X0 + X1) / 2, 0, zc, L - 0.2, 0.06, w - (i === 1 ? 0 : 0.2));
      const n = 7;
      for (let q = 0; q < n; q++) {
        const x = X0 + ((q + 0.5) * L) / n;
        g.ink('teak', 0x5a3c28, { age: 0.6 });
        for (const z of i === 1 ? [z0, z1, zc - 4.2, zc + 4.2] : [zc])
          g.box(x, 0, z, 0.3, i === 1 && abs(z - zc) < 5 ? r - k * 4.2 : z === zc ? r - 0.2 : e, 0.3);
        g.solid(false)
          .beam([x, e, z0], [x, e, z1], 0.18, 0.3)
          .beam([x, e, z0], [x, r, zc], 0.16, 0.24)
          .beam([x, r, zc], [x, e, z1], 0.16, 0.24);
        for (const s of [-1, 1]) g.beam([x, e + 0.2, zc + s * 0.3], [x, e + (r - e) * 0.5, zc + (s * w) / 4], 0.12, 0.16);
        g.solid(true);
      }
      g.solid(false).ink('teak', 0x6a4a34, { age: 0.7 });
      for (const s of [-1, 1]) for (let q = 1; q < 5; q++) { const z = zc + (s * w * q) / 10; g.beam([X0 + 0.2, r - k * abs(z - zc) - 0.08, z], [X1 - 0.2, r - k * abs(z - zc) - 0.08, z], 0.1, 0.12); } // prettier-ignore
      g.solid(true);
    });
  });
  machines(P);
  // ---- chimney ----
  P.part('chimney', { near: 150, close: 0 }, (g) =>
    g.at(-43.6, 0, -55, 0, 1, (g) => {
      g.ink('brick', 0x9a5a42, { p: 0.25, age: 0.6, glow: 0.6 })
        .box(0, 0, 0, 3.4, 3.6, 3.4)
        .box(0, 3.6, 0, 3.7, 0.3, 3.7, { under: true });
      g.round(
        [
          [1.35, 3.9],
          [1.25, 8],
          [0.95, 23],
          [1.15, 23.1],
          [1.2, 23.7],
          [0.98, 23.8],
          [0.98, 24.4],
          [0.7, 24.4],
          [0.66, 23],
        ],
        18,
      );
      g.ink('metal', 0x2a2420, { age: 0.9 });
      for (const y of [7, 11, 15, 19])
        g.round(
          [
            [1.3 - (y - 4) * 0.021, y],
            [1.34 - (y - 4) * 0.021, y + 0.02],
            [1.34 - (y - 4) * 0.021, y + 0.12],
            [1.28 - (y - 4) * 0.021, y + 0.14],
          ],
          18,
        );
      g.ink('plain', 0x1c1412).box(0, 0, 1.68, 1.2, 1.5, 0.1);
    }),
  );
}

// what is left of the works in the middle hall: hopper, sieves, husker, one long shaft with its wheels and belts
function machines(P) {
  const Z = -38.5;
  const wheel = (g, x, y, z, r, t = 0.16) => g.at(x, y, z, 0, 1, (g) => { g.push().tilt(90).ink('metal', 0x3a302a, { age: 0.8 }).round([[r - 0.09, -t / 2], [r, -t / 2], [r, t / 2], [r - 0.09, t / 2]], 28).round([[0, -t * 0.7], [0.12, -t * 0.7], [0.12, t * 0.7], [0, t * 0.7]], 10).pop(); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; g.beam([0.08 * cos(a), 0.08 * sin(a), 0], [(r - 0.06) * cos(a), (r - 0.06) * sin(a), 0], 0.07, 0.05); } }); // prettier-ignore
  const belt = (g, x, y0, r0, y1, r1, z) => { g.ink('cloth', 0x4a3626, { age: 0.7 }); for (const s of [-1, 1]) for (const f of [1, -1]) { const q = [[x + s * r0, y0, z - 0.06 * f], [x + s * r0, y0, z + 0.06 * f], [x + s * r1, y1, z + 0.06 * f], [x + s * r1, y1, z - 0.06 * f]]; g.quad(...q); } }; // prettier-ignore
  P.part('works', { near: 34, close: 12 }, (g) => {
    if (!g.fine) return;
    // the shaft under the tie beams
    g.solid(false)
      .ink('metal', 0x4a4038, { age: 0.7 })
      .tube(
        [
          [-36, 5.4, Z - 2.6, 0.05],
          [-10, 5.4, Z - 2.6, 0.05],
        ],
        8,
      );
    g.solid(true);
    for (const [x, kind] of [
      [-32, 0],
      [-26, 1],
      [-20, 0],
      [-14, 2],
    ]) {
      const z = Z - 2.6, red = [0x7a3a2a, 0x3a5a50, 0x6a5a3a][kind]; // prettier-ignore
      g.at(x, 0, z, 90, 1, (g) => {
        g.ink('teak', 0x6a4a30, { q: 1, age: 0.6 });
        for (const a of [-0.8, 0.8]) for (const b of [-0.7, 0.7]) g.box(a, 0.06, b, 0.16, kind === 2 ? 2.7 : 2.0, 0.16);
        if (kind === 2) {
          g.ink('teak', red, { q: 0.4, age: 0.6 })
            .push()
            .move(0, 2.6, 0)
            .loft(
              [
                [0.35, -1.1],
                [1, 0],
                [1, 0.9],
              ],
              [
                [1.1, 0.95],
                [1.1, -0.95],
                [-1.1, -0.95],
                [-1.1, 0.95],
              ],
            )
            .pop();
          g.ink('teak', 0x6a4a30, { age: 0.6 }).box(0, 0.9, 0, 0.5, 0.7, 0.5);
        } else {
          g.ink('teak', red, { q: 0.4, age: 0.6 }).box(0, 0.8, 0, 1.7, 1.1, 1.5);
          g.ink('metal', 0x5a4a40, { age: 0.85 }).round(
            [
              [0.55, 1.9],
              [0.62, 2.0],
              [0.62, 2.35],
              [0.3, 2.6],
              [0.3, 2.9],
              [0, 2.9],
            ],
            18,
          );
          if (g.close)
            for (const s of [-0.5, 0, 0.5])
              g.ink('teak', 0x3a2a1e).box(s, 1.0, 0.76, 0.4, 0.6, 0.04).ink('steel').ball(s, 1.25, 0.8, 0.03);
        }
      });
      wheel(g, x, 5.4, z, 0.55), wheel(g, x, 1.5, z + 1.1, 0.42); // prettier-ignore
      g.solid(false), belt(g, x, 1.5, 0.42, 5.4, 0.55, z + 0.55), g.solid(true); // prettier-ignore
    }
    // the great wheel of the engine, half sunk in its pit
    g.ink('brick', 0x9a5a42, { p: 0.3, age: 0.6 }).box(-35, 0, Z + 3.4, 3.6, 0.7, 1.3);
    wheel(g, -35, 1.5, Z + 3.4, 1.9, 0.3);
  });
  // sacks of rice, stacked as they were carried in
  const S = [];
  for (const [x, z, a, b, h] of [
    [-10, -17, 4, 2, 5],
    [-17, -17, 5, 2, 3],
    [-28, -16.6, 5, 2, 4],
    [-12, -60.5, 4, 2, 4],
    [-30, -60, 5, 2, 5],
    [-20.5, -61, 4, 2, 3],
    [-13, -50, 3, 2, 4],
    [-26, -50.2, 4, 2, 2],
  ])
    for (let y = 0; y < h; y++)
      for (let i = 0; i < a; i++)
        for (let j = 0; j < b; j++)
          if (y < h - 1 || (i * 3 + j) % 4)
            S.push([
              x + i * 0.92 + (y & 1) * 0.2,
              0.06 + y * 0.25,
              z + j * 0.62,
              (((i * 7 + j * 5 + y * 3) % 9) - 4) * 2,
              1,
              [0xd8c8a0, 0xcdb98c, 0xe0d4b4][(i + y + j) % 3],
            ]);
  P.copies('sacks', { near: 26, close: 6, far: 60, solid: true }, (g) => {
    if (!g.close) return void g.ink('cloth', 0xd8c8a0, { age: 0.4 }).box(0, 0, 0, 0.88, 0.25, 0.56, { top: 0.88 });
    g.ink('cloth', 0xd8c8a0, { age: 0.4 }).push().move(0, 0.125, 0).ball(0, 0, 0, 0.47, 0.145, 0.31, 14).pop(); // prettier-ignore
    g.both((g) => g.box(0.45, 0.09, 0, 0.09, 0.06, 0.2, { under: true }));
  }, S); // prettier-ignore
  // old photographs of the port on easels: harbours made up from a few strokes
  P.part('pictures', { near: 24, close: 5 }, (g) => {
    if (!g.fine) return;
    for (let i = 0; i < 6; i++)
      g.at(-34 + i * 4.6, 0.06, -26.2, 0, 1, (g) => {
        g.ink('teak', 0x3a2a1e, { q: 1 })
          .beam([-0.55, 0, 0.1], [-0.35, 1.9, -0.15], 0.05, 0.05)
          .beam([0.55, 0, 0.1], [0.35, 1.9, -0.15], 0.05, 0.05)
          .beam([0, 0, -0.7], [0, 1.8, -0.15], 0.05, 0.05);
        g.at(0, 0.85, 0, 0, 1, (g) => {
          g.tilt(-7).box(0, 0, 0, 1.5, 1.05, 0.04, { under: true });
          const q = (x0, y0, x1, y1, c, z = 0.026) => g.ink('plain', c).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
          (q(-0.68, 0.07, 0.68, 0.98, 0xd8c8a4), q(-0.68, 0.07, 0.68, 0.4, 0x9a8a6a, 0.028));
          if (!g.close) return;
          for (let k = 0; k < 4; k++) { const x = -0.5 + k * 0.32 + ((i * 7 + k * 3) % 5) * 0.03, s = 0.6 + ((i + k) % 3) * 0.25; g.ink('plain', 0x4a3a2a).quad([x - 0.1 * s, 0.32, 0.03], [x + 0.1 * s, 0.32, 0.03], [x + 0.14 * s, 0.38, 0.03], [x - 0.14 * s, 0.38, 0.03]).ink('plain', 0x6a5a44).tri([x, 0.38, 0.031], [x + 0.13 * s, 0.4, 0.031], [x, 0.38 + 0.36 * s, 0.031]); } // prettier-ignore
        });
      });
  });
}
