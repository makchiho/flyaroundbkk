// The ends of the rows: what one sees of a house where no other is built against it. Frame, windows, a strip of tin over the lane, things put down.
const H0 = { wood: 4, modern: 3.6 },
  H1 = { wood: 2.9, modern: 3.5 }; // heights of the floors, as in shophouse() of the kit
const ARCADE = 2.6; // so far the upper floors stand out over the pavement
/** g: at the front of the house, as shophouse() has it. side: -1 or 1, which end; w, d: width and depth; o: { style, floors, colour, shutter, seed } */
export function end(g, side, w, d, { style, floors, colour, shutter, seed }) {
  const wood = style === 'wood',
    h0 = H0[style],
    h1 = H1[style],
    H = h0 + h1 * (floors - 1),
    r = (n) => ((seed * 53 + n * 29 + side * 7 + 97) % 89) / 89,
    front = -side, // towards the street
    frame = () => (wood ? g.ink('teak', colour, { age: 0.75 }) : g.ink('concrete', undefined, { age: 0.65 }));
  g.at((side * w) / 2, 0, -d / 2, side * 90, 1, (g) => {
    const n = Math.max(2, Math.round(d / 2.6)),
      q = d / n;
    // posts and the beams of the floors
    frame();
    for (let i = 0; i <= n; i++) g.box((i - n / 2) * q * 0.985, 0, 0.04, wood ? 0.15 : 0.24, H, 0.09, { no: 'zyY' });
    for (let f = 1; f <= floors; f++) g.box(0, h0 + h1 * (f - 1) - 0.2, 0.05, d, 0.2, 0.1, { under: true, no: 'z' });
    if (floors > 1) g.box((front * (d + ARCADE)) / 2, h0 - 0.1, 0.05, ARCADE, 0.22, 0.1, { under: true, no: 'z' }).box(front * (d / 2 + ARCADE - 0.1), h0, 0.04, 0.16, H - h0, 0.09, { no: 'zyY' }); // prettier-ignore
    const hole = (x, y, ww, hh, k) =>
      g.at(x, y, 0, 0, 1, (g) => {
        g.ink('glass', undefined, { p: 1, seed: r(k) }).quad(
          [-ww / 2, 0, 0.02],
          [ww / 2, 0, 0.02],
          [ww / 2, hh, 0.02],
          [-ww / 2, hh, 0.02],
        );
        frame();
        g.box(0, -0.08, 0.07, ww + 0.24, 0.08, 0.16, { under: true, no: 'z' }).box(
          0,
          hh,
          0.07,
          ww + 0.24,
          0.08,
          wood ? 0.14 : 0.42,
          { under: true, no: 'z' },
        );
        g.both((g) => g.box(ww / 2 + 0.04, 0, 0.05, 0.08, hh, 0.09, { no: 'zyY' })).box(0, 0, 0.05, 0.05, hh, 0.06, {
          no: 'zyY',
        });
        if (!wood) return void (g.fine && r(k + 3) < 0.6 && [1, 2, 3, 4, 5].forEach((i) => g.ink('steel').box(-ww / 2 + (ww * i) / 6, 0, 0.12, 0.018, hh, 0.018, { no: 'zyY' }))); // prettier-ignore
        // leaves of boards, thrown open against the wall or half shut
        g.ink('teak', shutter, { p: 1, age: 0.6 });
        for (const s of [-1, 1]) g.at((s * ww) / 2, 0, 0.09, s * (r(k + s + 5) < 0.7 ? -8 : -70), 1, (g) => g.box((s * ww) / 4 + s * 0.04, 0, 0, ww / 2, hh, 0.035)); // prettier-ignore
      });
    // above: a window to every other field, and one over the pavement
    for (let f = 1; f < floors; f++) {
      const y = h0 + h1 * (f - 1) + 0.8;
      for (let i = 0; i < n; i++)
        if ((i + seed + f) % 2 || n < 3) hole((i + 0.5 - n / 2) * q, y, Math.min(1.1, q * 0.42), 1.25, i * 5 + f);
      if (r(f + 60) < 0.7) hole(front * (d / 2 + ARCADE / 2), y, 1, 1.25, 50 + f);
    }
    // below: a kitchen window high up, a side door
    const door = -front * (n / 2 - 0.5) * q;
    hole(front * (n / 2 - 1.5) * q * (n > 2 ? 1 : -1), 1.3, Math.min(1.2, q * 0.5), 1, 71);
    g.ink(wood ? 'teak' : 'metal', wood ? shutter : 0x6f7f86, { p: 1, age: 0.6 }).box(door, 0, 0.03, 0.88, 2.05, 0.06, {
      no: 'zy',
    });
    frame();
    g.at(door, 0, 0, 0, 1, (g) => g.both((g) => g.box(0.5, 0, 0.05, 0.1, 2.15, 0.1, { no: 'zyY' })).box(0, 2.05, 0.05, 1.1, 0.1, 0.1, { under: true, no: 'z' }).box(0, 0, 0.2, 1.1, 0.14, 0.4, { no: 'zy' })); // prettier-ignore
    // tin over the lane, on struts
    const long = d * (0.45 + 0.4 * r(20)),
      x = -front * (d - long) * 0.5,
      y = 2.55;
    g.ink('iron', [0xa8a49c, 0x8a6a58, 0x7f8f98][seed % 3], { age: 0.5 + 0.4 * r(21) });
    g.quad([x - long / 2, y, 0.95], [x + long / 2, y, 0.95], [x + long / 2, y + 0.32, 0.05], [x - long / 2, y + 0.32, 0.05]);
    g.quad(
      [x + long / 2, y - 0.02, 0.95],
      [x - long / 2, y - 0.02, 0.95],
      [x - long / 2, y + 0.3, 0.05],
      [x + long / 2, y + 0.3, 0.05],
    );
    if (!g.fine) return;
    g.ink('teak', 0x6a5444, { age: 0.6 });
    for (const s of [-1, 0, 1]) g.tube([[x + s * (long / 2 - 0.2), y - 0.75, 0.06, 0.03], [x + s * (long / 2 - 0.2), y, 0.85, 0.03]], 5); // prettier-ignore
    // a pipe from the gutter, the meter, crates and a jar for the rain
    g.ink('plain', 0x8fa0a8).box(front * (d / 2 - 0.35), 0, 0.14, 0.1, H, 0.1, { no: 'zy' });
    g.ink('plain', 0x9aa09c).box(front * (d / 2 - 0.8), 1.5, 0.1, 0.26, 0.34, 0.16, { under: true });
    const at = (front * d) / 2 - front * 1.5;
    for (let i = 0; i < 3; i++) g.ink('plain', [0x5a6f80, 0x86604a, 0x5f7466, 0x8d8468][(seed + i) % 4]).box(at + (i % 2) * 0.52 + (i > 1 ? 0.07 : 0), i > 1 ? 0.27 : 0, 0.4, 0.46, 0.26, 0.32); // prettier-ignore
  });
}
