// The hall of the man who made the park, and the gate. Guessed throughout but for three storeys, the white walls and the domes.
const { sin, cos, PI } = Math;
const W = 0xe6e1d3, TRIM = 0xb98a56, W2 = 0xd8d1bf; // prettier-ignore
const S = 8.4,
  F = 5; // half as wide as it is; a storey
/** an arched opening for a plate: x its middle, w wide, from y to y + h */
const arch = (x, y, w, h, n = 8) => {
  const r = w / 2, P = [[x - r, y], [x + r, y]]; // prettier-ignore
  for (let i = 0; i <= n; i++) { const a = (i / n) * PI; P.push([x + cos(a) * r, y + h - r * 1.25 + sin(a) * r * 1.25]); } // prettier-ignore
  return P;
};
const dome = (g, r, k = 1) => {
  g.ink('wash', W2, { age: 0.6 }).round(
    [
      [r, 0],
      [r, r * 0.55],
      [r * 1.08, r * 0.6],
      [r * 1.08, r * 0.7],
    ],
    g.sides(20, 8),
  );
  g.ink('wash', TRIM, { age: 0.5 }).round([[1.0, 0.7], [1.1, 0.98], [1.06, 1.28], [0.84, 1.62], [0.5, 1.9], [0.2, 2.1], [0.08, 2.3]].map(([a, b]) => [a * r, b * r]), g.sides(20, 8)); // prettier-ignore
  g.ink('gold').round([[0.1, 2.25], [0.17, 2.36], [0.06, 2.48], [0.1, 2.58], [0.03, 2.72], [0, 3.1]].map(([a, b]) => [a * r * k, b * r]), g.sides(8, 4)); // prettier-ignore
};
export function hall(P, x, z, turn) {
  const y = P.ground(x, z) + 0.9;
  P.part('hall', { near: 220, close: 30 }, (g) => {
    g.push().move(x, y, z).turn(turn);
    g.ink('wash', W2, { age: 0.5 }).box(0, -1.9, 0, 2 * S + 3, 1.9, 2 * S + 3);
    g.ink('tiles', 0xa9694c).box(0, 0, 0, 2 * S + 2.6, 0.03, 2 * S + 2.6);
    // steps on the side of the park
    for (let i = 0; i < 5; i++) g.ink('concrete', 0xa8a294).box(0, -1.1, S + 1.7 + i * 0.32, 5, 1.1 - i * 0.18, 0.34);
    for (let f = 0; f < 3; f++) {
      const s = S - f * 1.5, h = f === 2 ? 4.2 : F, y0 = f * F; // prettier-ignore
      for (let i = 0; i < 4; i++) {
        g.push()
          .move(0, y0, 0)
          .turn(i * 90);
        const holes = f === 0 ? [-5.2, 0, 5.2] : [-4.2, -1.4, 1.4, 4.2].map((q) => q * (f === 1 ? 1 : 0.85)); // prettier-ignore
        const w = f === 0 ? 2.6 : 1.5, up = f === 0 ? 0 : 0.05; // prettier-ignore
        g.ink('wash', W, { age: 0.35 });
        if (g.level)
          g.plate([[-s, 0], [s, 0], [s, h], [-s, h]], s, 0.35, { holes: holes.map((q) => arch(q, up, w, 3.6)) }); // prettier-ignore
        else g.box(0, 0, s - 0.17, 2 * s, h, 0.35);
        if (g.level)
          for (const q of holes) {
            // what is behind an arch: a dark room, folding doors that stand open, a frame round it
            const A = arch(q, up, w, 3.6, g.fine ? 10 : 5).slice(1); // prettier-ignore
            g.ink('wash', TRIM, { age: 0.5 }).tube(
              A.map(([a, b]) => [a, b, s + 0.02, 0.09]),
              4,
            );
            if (f) g.ink('teak', 0x6a4224).both((g) => void g).box(q - w * 0.43, 0.05, s - 0.75, 0.05, 2.5, 0.6).box(q + w * 0.43, 0.05, s - 0.75, 0.05, 2.5, 0.6); // prettier-ignore
          }
        // cornice, and the railing of the terrace over it
        g.ink('wash', TRIM, { age: 0.4 })
          .box(0, h - 0.3, s + 0.14, 2 * s + 0.6, 0.28, 0.5)
          .box(0, h - 0.75, s + 0.04, 2 * s + 0.2, 0.14, 0.2);
        const m = Math.round((2 * s) / 0.45);
        g.ink('wash', W, { age: 0.35 }).box(0, h + 0.82, s - 0.05, 2 * s + 0.1, 0.13, 0.24);
        if (g.fine)
          for (let k = 0; k <= m; k++) g.at(-s + (k * 2 * s) / m, h, s - 0.05, 0, 1, (g) => g.round([[0.06, 0], [0.1, 0.26], [0.045, 0.55], [0.08, 0.82]], 6)); // prettier-ignore
        else g.box(0, h, s - 0.05, 2 * s, 0.5, 0.05);
        g.pop();
      }
      g.ink('tiles', 0xa9694c, { age: 0.5 }).box(0, y0 + h - 0.05, 0, 2 * s - 0.3, 0.1, 2 * s - 0.3);
      g.ink('plain', 0x3a3128).box(0, y0 + 0.1, 0, 2 * s - 4.6, h - 0.3, 2 * s - 4.6);
      // small domes on the corners of each terrace
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.at(a * (s - 0.75), y0 + h, b * (s - 0.75), 0, 1, (g) => dome(g, f === 2 ? 0.8 : 0.72)); // prettier-ignore
    }
    g.at(0, 2 * F + 4.2, 0, 0, 1, (g) => dome(g, 3.1));
    g.pop();
  });
}
/** a gate of three arches in a wall */
export function gate(P, x, z, turn) {
  const y = P.ground(x, z);
  P.part('gate', { near: 160, close: 24 }, (g) => {
    g.push().move(x, y, z).turn(turn).ink('wash', W, { age: 0.7 });
    if (g.level)
      g.plate([[-7, -0.6], [7, -0.6], [7, 4.4], [4.2, 4.6], [3, 5.4], [0, 6.4], [-3, 5.4], [-4.2, 4.6], [-7, 4.4]], 0.4, 0.8, { holes: [arch(0, 0, 4.2, 4.6), arch(-4.7, 0, 1.6, 3), arch(4.7, 0, 1.6, 3)] }); // prettier-ignore
    else g.both((g) => g.box(4.6, 0, 0, 4.6, 4.4, 0.8)).box(0, 4.4, 0, 6, 1.4, 0.8);
    g.both((g) =>
      g
        .box(16, -0.8, 0, 18, 2.7, 0.25)
        .ink('wash', TRIM, { age: 0.4 })
        .box(16, 1.9, 0, 18.2, 0.14, 0.4)
        .ink('wash', W, { age: 0.7 }),
    );
    g.both((g) => g.at(6.4, 4.4, 0, 0, 1, (g) => dome(g, 0.55))).at(0, 6.2, 0, 0, 1, (g) => dome(g, 0.7));
    P.sign(g.move(0, 5.05, 0.46), ['ศาลาแก้วกู่', 'SALA KAEO KU'], 3.4, 0.75);
    g.pop();
  });
}
