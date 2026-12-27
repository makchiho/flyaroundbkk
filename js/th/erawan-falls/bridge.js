// The footbridges of the trail: boards on two beams, on trestles that stand on the ground, however deep it lies, with a wide span over the
// brook. Where the deck would lie too low over the water for somebody who wades, it goes up and over in steps.
const { hypot, atan2, max, min, round, abs, PI } = Math;
const W = 1.9, // width of the deck
  OVER = 1, // the deck reaches this far onto the rock: the land is drawn too coarsely to meet it at a line
  RAIL = 1,
  WOOD = 0x7a6248;
/** the deck in pieces [from, to, height]: level, or over a hump: { from, to, rise, run }, level between from and to, with steps outside */
export function deck(l, hump) {
  if (!hump) return [[-OVER, l + OVER, 0]];
  const n = Math.ceil(hump.rise / 0.33), r = hump.rise / n, w = hump.run / (n - 1 || 1), D = []; // prettier-ignore
  D.push([-OVER, hump.from - hump.run, 0]);
  for (let i = 1; i < n; i++) D.push([hump.from - hump.run + (i - 1) * w, hump.from - hump.run + i * w, i * r]);
  D.push([hump.from, hump.to, hump.rise]);
  for (let i = n - 1; i > 0; i--) D.push([hump.to + (n - 1 - i) * w, hump.to + (n - i) * w, i * r]);
  D.push([hump.to + hump.run, l + OVER, 0]);
  return D;
}
/** a, b: its ends [x, z]; y: height of the ground there; posts: metres from a at which a trestle stands */
export function footbridge(P, g, [a, b, y, posts, hump]) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, turn = (atan2(u, v) * 180) / PI, Y = y + 0.12, D = deck(l, hump); // prettier-ignore
  const low = (x, z) => P.ground(a[0] + u * z + v * x, a[1] + v * z - u * x) - Y, high = (z) => (D.find(([p, q]) => z >= p && z <= q) ?? D.at(-1))[2]; // prettier-ignore
  g.at(a[0], Y, a[1], turn, 1, (g) => {
    for (const [p, q, h] of D) {
      const flat = q - p > 1;
      if (g.close && flat) {
        // board by board, each a little different
        const n = round((q - p) / 0.17), w = (q - p) / n; // prettier-ignore
        g.ink('teak', WOOD, { age: 0.75, q: 1 });
        for (let i = 0; i < n; i++) g.box(0.02 * (((i * 7) % 5) - 2), h - 0.05, p + (i + 0.5) * w, W, 0.05, w - 0.014);
      } else
        g.ink('teak', WOOD, { age: 0.75, q: 1 }).box(0, h - 0.05, (p + q) / 2, W, 0.05, q - p + (flat ? 0 : 0.05), {
          under: true,
        });
      if (flat) g.ink('teak', 0x5e4a36, { age: 0.75 }).both((g) => g.box(W / 2 - 0.24, h - 0.24, (p + q) / 2, 0.13, 0.19, q - p, { under: true })); // prettier-ignore
    }
    // the stringers of the steps, and the rails along everything
    const line = hump
      ? [[-OVER, 0], [hump.from - hump.run, 0], [hump.from, hump.rise], [hump.to, hump.rise], [hump.to + hump.run, 0], [l + OVER, 0]] // prettier-ignore
      : [
          [-OVER, 0],
          [l + OVER, 0],
        ];
    for (let i = 1; i < line.length; i++) {
      const [[p, h], [q, k]] = [line[i - 1], line[i]], n = max(1, round((q - p) / 2.4)); // prettier-ignore
      g.ink('teak', WOOD, { age: 0.75 });
      if (h !== k) g.both((g) => g.beam([W / 2 - 0.08, h - 0.16, p], [W / 2 - 0.08, k - 0.16, q], 0.07, 0.3));
      g.both((g) => {
        g.beam([W / 2 - 0.05, h + RAIL, p], [W / 2 - 0.05, k + RAIL, q], 0.1, 0.07).beam([W / 2 - 0.05, h + RAIL * 0.52, p], [W / 2 - 0.05, k + RAIL * 0.52, q], 0.05, 0.08); // prettier-ignore
        // no post on a slope, nor on the edge of a step: what one bumps into (kit/solids.js) would take both together for a wall
        if (h !== k) return;
        for (let j = 0; j <= n; j++) {
          const z = p + 0.25 + ((q - p - 0.5) * j) / n;
          g.box(W / 2 - 0.05, h - 0.2, z, 0.1, RAIL + 0.2, 0.1);
        }
      });
    }
    // the trestles: two legs that lean out, a cap, and a cross for every three metres
    for (const z of posts) {
      const top = high(z) - 0.24, foot = (s) => { let x = s * (W / 2 - 0.2), d = 0; for (let i = 0; i < 3; i++) { d = min(-0.2, low(x, z) - top); x = s * (W / 2 - 0.2 - d * 0.075); } return [x, top + d - 0.5, z]; }, L = foot(-1), R = foot(1); // prettier-ignore
      const on = (s, y) => { const f = s < 0 ? L : R, t = (top - y) / (top - f[1]), x = s * (W / 2 - 0.2); return [x + (f[0] - x) * t, y, z]; }; // prettier-ignore
      g.ink('bark', 0x6a5a46, { age: 0.7 });
      for (const s of [-1, 1]) {
        const f = s < 0 ? L : R;
        g.tube([[...f, 0.13], [...on(s, top), 0.105]], g.fine ? 7 : 4); // prettier-ignore
      }
      g.ink('teak', 0x5e4a36, { age: 0.8 }).box(0, top - 0.16, z, W + 0.1, 0.16, 0.2, { under: true });
      const deep = top - max(L[1], R[1]) - 0.9, n = round(deep / 3); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const p = top - 0.35 - (deep * i) / n, q = top - 0.35 - (deep * (i + 1)) / n + 0.15; // prettier-ignore
        g.beam(on(-1, p), on(1, q), 0.05, 0.13).beam(on(1, p), on(-1, q), 0.05, 0.13).beam(on(-1, q), on(1, q), 0.08, 0.13); // prettier-ignore
      }
      // struts from the legs to the beams make the wide spans bear
      if (deep > 3)
        for (const s of [-1, 1])
          for (const d of [-1, 1]) if (z + d * 2 > 0.5 && z + d * 2 < l - 0.5 && abs(low(0, z + d * 2) - top) > 2) g.beam(on(s, top - 1.9), [s * (W / 2 - 0.24), top, z + d * 1.9], 0.09, 0.13); // prettier-ignore
    }
  });
}
