// A painting on the bare flank of the first house, seen from the lane: a cat as large as a boat watches a fish. Our own drawing, in the flat colours of house paint.
const { sin, cos, PI } = Math;
export function painting(P, h) {
  P.part('painting', { near: 90, close: 0, solid: true, cast: false }, (g) =>
    // the flank looks to -z; x runs from the street (0) to the lake
    g.at(h.x, 0, h.z - h.w / 2 - 0.06, 180, 1, (g) => {
      const n = g.fine ? 40 : 14;
      // a plinth of old cement under the whole flank: the ground falls away to the lake there
      g.ink('concrete', 0x8e8678, { age: 0.85 }).box(h.d / 2 - 0.1, -3.9, -0.02, h.d + 0.1, 4.2, 0.2);
      let Z = 0;
      const fill = (c, pts) => { Z += 0.0012; g.ink('paint', c, { age: 0.45, glow: 0.8 }).plate(pts, Z, 0, { back: false, rim: false }); }; // prettier-ignore
      const oval = (x, y, a, b, turn = 0, k = n) => Array.from({ length: k }, (_, i) => { const t = (i / k) * 2 * PI, u = a * cos(t), v = b * sin(t), c = cos((turn * PI) / 180), s = sin((turn * PI) / 180); return [x + u * c - v * s, y + u * s + v * c]; }); // prettier-ignore
      const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
      const wave = (y, a, l, x0 = 0.5, x1 = 8.4) => Array.from({ length: n }, (_, i) => { const x = x0 + ((x1 - x0) * i) / (n - 1); return [x, y + a * sin((x * 2 * PI) / l)]; }); // prettier-ignore
      fill(0xe8a45c, box(0.5, 0.35, 8.4, 5.6)); // evening
      fill(0xf4d08a, oval(6.6, 3.3, 1.15, 1.15));
      fill(0x3a6a78, [[0.5, 0.35], [8.4, 0.35], ...wave(2.75, 0.06, 1.7).reverse()]);
      fill(0x2c5260, [[0.5, 0.35], [8.4, 0.35], ...wave(1.7, 0.09, 1.3).reverse()]);
      // strokes of a wide brush in the water, light and dark, none quite level
      const noise = (i) => (((sin(i * 91.7 + 3.1) * 43758.5453) % 1) + 1) % 1;
      if (g.fine)
        for (let i = 0; i < 34; i++) {
          const x = 0.6 + noise(i) * 6.6, y = 0.42 + noise(i + 50) * 2.0, l = 0.35 + noise(i + 90) * 0.8, t = 0.02 + 0.03 * noise(i + 130), b = 0.05 * sin(i * 2.1); // prettier-ignore
          fill(y > 1.62 ? [0x4a7e8a, 0x5c929a, 0x2f5c6a][i % 3] : [0x3a6470, 0x24454f, 0x4c7a84][i % 3], [[x, y], [x + l * 0.5, y + b - t * 0.4], [x + l, y + b], [x + l * 0.55, y + b + t], [x + l * 0.1, y + t * 0.8]]); // prettier-ignore
        }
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
      if (!g.fine) return;
      // what ran down before it was dry, and where the wall has let go of the paint
      for (let i = 0; i < 15; i++) {
        const x = 0.7 + ((i + 0.6 * noise(i + 7)) * 7.5) / 15, y = i % 3 ? 0.42 : 1.6, l = 0.25 + 0.5 * noise(i + 21), w = 0.012 + 0.01 * noise(i + 33); // prettier-ignore
        fill(i % 3 ? 0x24454f : 0x3a6a78, [[x - w, y + 0.12], [x - w * 0.7, y - l * (i % 3 ? 0.55 : 1)], [x, y - 0.03 - l * (i % 3 ? 0.55 : 1)], [x + w * 0.7, y - l * (i % 3 ? 0.55 : 1)], [x + w, y + 0.12]]); // prettier-ignore
      }
      for (let i = 0; i < 17; i++) {
        const low = i < 11, x = low ? 0.6 + (i * 7.6) / 10 + 0.3 * noise(i) : i & 1 ? 0.52 : 8.36, y = low ? 0.37 + 0.12 * noise(i + 5) : 1 + 4 * noise(i + 11), a = 0.1 + 0.24 * noise(i + 60), b = 0.05 + 0.13 * noise(i + 70); // prettier-ignore
        const q = Array.from({ length: 9 }, (_, k) => { const t = (k / 9) * 2 * PI, r = 0.65 + 0.5 * noise(i * 9 + k); return [x + a * r * cos(t), y + b * r * sin(t)]; }); // prettier-ignore
        (fill(
          0xf2e6cc,
          q.map(([u, v]) => [x + (u - x) * 1.12, y + (v - y) * 1.16]),
        ),
          fill(i % 3 ? 0xb8a88c : 0x9a6a4e, q));
      }
    }),
  );
}
