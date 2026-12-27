// A painting on the bare flank of the first house, seen from the lane: a cat as large as a boat watches a fish. Our own drawing, in the flat colours of house paint.
const { sin, cos, PI } = Math;
export function painting(P, h) {
  P.part('painting', { near: 90, close: 0, solid: false, cast: false }, (g) =>
    // the flank looks to -z; x runs from the street (0) to the lake
    g.at(h.x, 0, h.z - h.w / 2 - 0.06, 180, 1, (g) => {
      const n = g.fine ? 40 : 14;
      let Z = 0;
      const fill = (c, pts) => { Z += 0.0045; g.ink('paint', c, { age: 0.45, glow: 0.8 }).plate(pts, Z, 0, { back: false, rim: false }); }; // prettier-ignore
      const oval = (x, y, a, b, turn = 0, k = n) => Array.from({ length: k }, (_, i) => { const t = (i / k) * 2 * PI, u = a * cos(t), v = b * sin(t), c = cos((turn * PI) / 180), s = sin((turn * PI) / 180); return [x + u * c - v * s, y + u * s + v * c]; }); // prettier-ignore
      const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
      const wave = (y, a, l, x0 = 0.5, x1 = 8.4) => Array.from({ length: n }, (_, i) => { const x = x0 + ((x1 - x0) * i) / (n - 1); return [x, y + a * sin((x * 2 * PI) / l)]; }); // prettier-ignore
      fill(0xe8a45c, box(0.5, 0.35, 8.4, 5.6)); // evening
      fill(0xf4d08a, oval(6.6, 3.3, 1.15, 1.15));
      fill(0x3a6a78, [[0.5, 0.35], [8.4, 0.35], ...wave(2.75, 0.06, 1.7).reverse()]);
      fill(0x2c5260, [[0.5, 0.35], [8.4, 0.35], ...wave(1.7, 0.09, 1.3).reverse()]);
      // the cat: haunch, chest, head, ears, tail
      const F = 0x2c2622, L = 0xe4d4b8; // prettier-ignore
      fill(F, oval(2.35, 1.9, 1.25, 1.35));
      fill(F, oval(3.05, 2.35, 0.8, 1.35, -12));
      fill(F, oval(3.35, 3.85, 0.82, 0.7));
      fill(F, [[2.62, 4.15], [2.75, 5.0], [3.25, 4.45]]), fill(F, [[3.5, 4.48], [4.0, 5.0], [4.08, 4.1]]); // prettier-ignore
      fill(0xb86a5a, [[2.74, 4.3], [2.82, 4.78], [3.1, 4.46]]), fill(0xb86a5a, [[3.64, 4.46], [3.92, 4.78], [3.98, 4.28]]); // prettier-ignore
      const tail = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [1.35 - 0.55 * sin(t * 2.6), 0.95 + 2.6 * t, 0.17 * (1 - 0.35 * t)]; }); // prettier-ignore
      fill(F, [...tail.map(([x, y, r]) => [x + r, y]), ...tail.slice().reverse().map(([x, y, r]) => [x - r, y])]); // prettier-ignore
      fill(L, oval(3.2, 2.35, 0.34, 0.85, -10)), fill(L, oval(3.45, 3.62, 0.4, 0.27)); // prettier-ignore
      for (const x of [2.7, 3.35]) fill(L, oval(x, 0.72, 0.4, 0.2));
      for (const x of [3.08, 3.72]) (fill(0xe0c040, oval(x, 3.98, 0.2, 0.17)), fill(0x14100c, oval(x + 0.07, 3.94, 0.07, 0.14)));
      fill(0xb86a5a, [
        [3.42, 3.76],
        [3.58, 3.76],
        [3.5, 3.66],
      ]);
      if (g.fine) for (const s of [-1, 1]) for (const d of [-0.12, 0, 0.12]) { const a = [3.5 + s * 0.28, 3.62 + d * 0.4], b = [3.5 + s * 1.05, 3.62 + d * 2.2]; fill(L, s > 0 ? [[a[0], a[1] - 0.012], [b[0], b[1]], [a[0], a[1] + 0.012]] : [[b[0], b[1]], [a[0], a[1] - 0.012], [a[0], a[1] + 0.012]]); } // prettier-ignore
      // the fish, not worried
      fill(0xd8543a, oval(6.3, 1.45, 0.95, 0.42, 6)), fill(0xd8543a, [[7.1, 1.5], [7.8, 2.0], [7.7, 1.1]]), fill(0xe88a4a, [[6.0, 1.8], [6.7, 1.88], [6.55, 2.2]]); // prettier-ignore
      for (let i = 0; i < 4; i++) fill(0xf0c890, oval(6.1 + i * 0.3, 1.45 + 0.02 * i, 0.05, 0.26, 6, 14));
      fill(0xf4ecd8, oval(5.65, 1.5, 0.11, 0.11)), fill(0x14100c, oval(5.63, 1.5, 0.05, 0.05)); // prettier-ignore
      for (let i = 0; i < 4; i++)
        fill(0xbcd4d4, oval(5.2 - 0.12 * (i & 1), 1.75 + i * 0.32, 0.06 + 0.02 * i, 0.06 + 0.02 * i, 0, 12));
    }),
  );
}
