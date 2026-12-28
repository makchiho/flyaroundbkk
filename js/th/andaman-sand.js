// What lies on a beach: the prints of feet, what the last tide and the trees have left, and a fire in the evening with people round it.
const { sin, cos, atan2, PI, hypot, floor } = Math;
const any = (i, k = 0) => (((sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;

/** points along a line [[a, b], ...], every so many metres, not quite even: [a, b, and the direction there] */
export const trail = (L, every, loose = 0, seed = 0) => {
  const out = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
    for (let t = every / 2, k = 0; t < l; t += every, k++) { const o = loose * (any(k + i * 31, seed) - 0.5); out.push([a[0] + u * t - v * o, a[1] + v * t + u * o, u, v]); } // prettier-ignore
  }
  return out;
};
/** the prints of bare feet along lines of points [x, z]; y(x, z): the sand; colour: of the hollow */
export function prints(P, name, lines, { y = P.ground, colour = 0x8f7f64 } = {}) {
  const print = (g) => {
    const oval = (z, a, b, n) => { for (let i = 0; i < n; i++) { const p = (j) => [a * cos((j / n) * 2 * PI), 0, z + b * sin((j / n) * 2 * PI)]; g.tri([0, 0, z], p(i + 1), p(i)); } }; // prettier-ignore
    g.solid(false).ink('sand', colour);
    oval(0.05, 0.04, 0.075, g.fine ? 9 : 5);
    g.tri([-0.026, 0, 0], [0.026, 0, 0], [0.022, 0, -0.08]).tri([-0.026, 0, 0], [0.022, 0, -0.08], [-0.022, 0, -0.08]);
    oval(-0.08, 0.029, 0.037, g.fine ? 7 : 4);
  };
  const rows = lines.flatMap((L, k) =>
    trail(L, 0.36 + 0.02 * (k % 6), 0.1, k).map(([a, b, u, v], i) => {
      const e = i % 2 ? 0.09 : -0.09, x = a - v * e, z = b + u * e; // prettier-ignore
      return [x, y(x, z) + 0.02, z, (atan2(u, v) * 180) / PI + 14 * (any(i, 4) - 0.5) + (i % 2 ? 8 : -8), 0.9 + 0.25 * any(i, 7)]; // prettier-ignore
    }),
  );
  P.copies(name, { near: 14, far: 45 }, print, rows);
}
/** dried leaves, bits of coral, shells and sticks along a line where the water has turned or the trees end: n a metre, within w metres of it */
export function litter(P, name, line, { y = P.ground, n = 2, w = 2, seed = 1, leaves = 0.6 } = {}) {
  const L = [[], [], [], []];
  trail(line, 1 / n, 0, seed).forEach(([a, b, u, v], i) => {
    // it lies in heaps, not evenly
    const o = (any(i, seed) + any(i, seed + 5) - 1) * w, x = a - v * o + any(i, 3) - 0.5, z = b + u * o + any(i, 6) - 0.5, r = any(i, seed + 2); // prettier-ignore
    if (any(floor(i / (4 * n)), seed + 9) < 0.25) return;
    const k = r < leaves ? 0 : r < leaves + (1 - leaves) * 0.5 ? 1 : r < leaves + (1 - leaves) * 0.8 ? 2 : 3;
    L[k].push([x, y(x, z), z, any(i, 8) * 360, 0.5 + 0.6 * any(i, 9)]);
  });
  // a leaf of the sea almond, curled up as it dried
  const leaf = (g) => {
    g.solid(false).ink('plain', 0x7a4a26, { age: 0.5 });
    const m = g.fine ? 5 : 2, p = (t, s) => [s * 0.055 * sin(PI * (0.12 + 0.86 * t)), 0.012 + 0.03 * s * s + 0.045 * (2 * t - 1) ** 2, (t - 0.5) * 0.2]; // prettier-ignore
    for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const q = [p(i / m, 0), p((i + 1) / m, 0), p((i + 1) / m, s), p(i / m, s)]; g.quad(...q).quad(q[1], q[0], q[3], q[2]); } // prettier-ignore
  };
  const coral = (g) => { g.solid(false).ink('plain', 0xe6ddca, { age: 0.3 }); for (const [a, l] of [[0.2, 0.05], [2.4, 0.035], [4.4, 0.028]]) g.tube([[0, 0.012, 0, 0.012], [sin(a) * l, 0.02, cos(a) * l, 0.008]], g.fine ? 6 : 3); }; // prettier-ignore
  const shell = (g) =>
    g
      .solid(false)
      .ink('glaze', 0xd8b494)
      .ball(0, 0.012, 0, 0.026, 0.017, 0.036, g.fine ? 8 : 4);
  const stick = (g) => g.solid(false).ink('bark', 0x8a7a66, { age: 0.8 }).tube([[-0.28, 0.015, 0, 0.014], [0.02, 0.03, 0.05, 0.012], [0.3, 0.015, 0.02, 0.007]], g.fine ? 6 : 3); // prettier-ignore
  [leaf, coral, shell, stick].forEach((model, k) => L[k].length && P.copies(`${name} ${k}`, { near: 9, far: 40 }, model, L[k]));
}
/** a bowl of iron with a fire, logs round it and who sits on them; burns between the hours, by day there is ash in it */
export function firebowl(P, name, x, z, { y = P.ground, hours = [18, 23.5], who = 'beach' } = {}) {
  const h = y(x, z), SEATS = [20, 110, 205, 290].map((a) => (a * PI) / 180); // prettier-ignore
  P.part(name, { near: 60, close: 10 }, (g) =>
    g.at(x, h, z, 0, 1, (g) => {
      g.ink('metal', 0x3a2f2a, { age: 0.8 });
      for (const a of [0, 2.1, 4.2]) g.tube([[0.42 * cos(a), -0.1, 0.42 * sin(a), 0.02], [0.28 * cos(a), 0.26, 0.28 * sin(a), 0.02]], 6); // prettier-ignore
      g.round([[0, 0.2], [0.24, 0.23], [0.42, 0.36], [0.45, 0.42], [0.41, 0.41], [0.26, 0.29], [0, 0.28]], 16); // prettier-ignore
      if (g.fine) for (let i = 0; i < 6; i++) g.ink('bark', 0x2f2620).tube([[0.3 * cos(i * 1.05), 0.37, 0.3 * sin(i * 1.05), 0.04], [0.05 * cos(i * 1.05 + 1), 0.6, 0.05 * sin(i * 1.05 + 1), 0.03]], 6); // prettier-ignore
      for (const a of SEATS) g.at(1.75 * sin(a), 0, 1.75 * cos(a), (a * 180) / PI, 1, (g) => g.ink('bark', 0x7a6548, { age: 0.6 }).tube([[-0.8, 0.2, 0, 0.21], [0.8, 0.2, 0.03, 0.19]], 10, { caps: true })); // prettier-ignore
    }),
  );
  let on = false;
  P.tick((dt, eye, time, hour) => void (on = hour >= hours[0] && hour < hours[1]));
  const tongue = (c, r, l) => (g) => g.solid(false).ink('lamp', c, { glow: 1 }).round([[0, 0], [r, l * 0.18], [r * 0.8, l * 0.42], [r * 0.32, l * 0.78], [0, l]], g.fine ? 8 : 5); // prettier-ignore
  [
    [0xff6a18, 0.15, 0.62],
    [0xff8a28, 0.12, 0.5],
    [0xffc060, 0.08, 0.36],
    [0xff7a20, 0.1, 0.44],
  ].forEach(([c, r, l], i) => {
    const X = x + (i ? 0.12 * cos(i * 2.1) : 0), Z = z + (i ? 0.12 * sin(i * 2.1) : 0); // prettier-ignore
    P.moves(`${name} ${i}`, { at: [X, h + 0.36, Z], far: 160, cast: false }, tongue(c, r, l), (o, t) => {
      const f = 0.5 + 0.5 * sin(t * (7.3 + i * 1.7) + i * 2) * sin(t * 4.1 + i);
      o.position.set(X, on ? h + 0.36 : -60, Z);
      o.scale.set(0.8 + 0.4 * (1 - f), 0.65 + 0.6 * f, 0.8 + 0.4 * (1 - f));
      o.rotation.set(0.16 * sin(t * 3.1 + i), t * 0.7 + i, 0.16 * sin(t * 2.7 + i * 2));
    });
  });
  P.lamp(x, h + 0.9, z, 0.22, 0xffa860, { r: 7, spark: false });
  P.seat(SEATS.flatMap((a, i) => (i === 3 ? [0.3] : [-0.38, 0.38]).map((s) => [x + 1.75 * sin(a) + s * cos(a), h + 0.4, z + 1.75 * cos(a) - s * sin(a), (a * 180) / PI + 180])), { who, hours }); // prettier-ignore
  P.sound('fire', x, h + 0.5, z, { r: 12 });
}
