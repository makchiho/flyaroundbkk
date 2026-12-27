// Houses: on stilts as in the four regions, rows of shophouses, market sheds, stalls. Fronts look towards +z, 0 is the ground.
import { column, frame, wall } from './halls.js';
import { roof } from './roof.js';
const { max, min, round, sin, cos, PI, abs } = Math;
/** A wooden house on stilts. style: 'central' (steep roof, curved boards), 'lanna' (crossed kalae on the gable), 'isan' (plain, broad veranda), 'south' (posts on stone feet, hipped), 'plain'.
 *  w, l: the room; h: height of the floor; roofMat: see STYLE.mat; veranda: metres in front; stairs: true */
export function stilt(
  g,
  {
    style = 'central',
    w = 5,
    l = 7,
    h = 2.1,
    wallH = 2.4,
    veranda = 2.4,
    mat = 'teak',
    colour,
    age = 0.5,
    roofMat,
    roofColour,
    stairs = true,
    seed = 0,
  } = {},
) {
  const post = style === 'south' ? 0.12 : 0.11, L = l + veranda, z0 = -l / 2 - veranda / 2, C = colour ?? { central: 0x7a4a2a, lanna: 0x6b4226, isan: 0x7e5836, south: 0x8a5f3c, plain: 0x8a6a48 }[style]; // prettier-ignore
  const nx = max(2, round(w / 2.4)),
    nz = max(2, round(L / 2.4));
  for (let i = 0; i <= nx; i++)
    for (let k = 0; k <= nz; k++) {
      const x = -w / 2 + 0.15 + ((w - 0.3) * i) / nx, z = z0 + 0.15 + ((L - 0.3) * k) / nz; // prettier-ignore
      if (!g.fine && (i % nx || k % nz)) continue;
      g.ink(style === 'south' || seed % 3 === 1 ? 'concrete' : mat, style === 'south' || seed % 3 === 1 ? undefined : C, { age });
      g.box(x, 0, z, post * 2, h, post * 2, { no: 'Y' });
      if (style === 'south') g.ink('concrete').box(x, 0, z, 0.5, 0.35, 0.5, { top: 0.7 });
    }
  g.ink(mat, C, { age: age * 0.9, q: 1 }).box(0, h, z0 + L / 2, w + 0.15, 0.16, L + 0.15, { under: true });
  const F = h + 0.16, zb = z0, zf = z0 + l; // prettier-ignore
  g.push().move(0, F, 0);
  const win = [{ w: 0.95, h: 1.05, y: 0.85 }], inside = [mat, C, { age: 0.2 }], nw = max(1, round(l / 2.6)); // prettier-ignore
  const face = (len, holes) => { wall(g, len, wallH, 0.1, holes, { mat, colour: C, o: { age }, inside }); for (const q of holes) if (q.y > 0.1) g.at(q.x, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'plain', leaves: (seed + round(q.x * 7)) % 3 ? 'open' : 'ajar', t: 0.1, skin: mat, colour: C, door: mat, doorColour: C })); if (g.fine) { g.ink(mat, C, { age }); for (const x of [-len / 2 + 0.06, len / 2 - 0.06]) g.box(x, 0, 0.03, 0.12, wallH, 0.08); g.box(0, 0, 0.03, len, 0.14, 0.07).box(0, 0.68, 0.03, len, 0.09, 0.06, { under: true }).box(0, wallH - 0.14, 0.03, len, 0.14, 0.07, { under: true }); } }; // prettier-ignore
  g.at(0, 0, zf, 0, 1, (g) => face.call(null, w, [{ x: -w * 0.18, y: 0, w: 0.95, h: 1.95 }, { x: w * 0.27, ...win[0] }], g)); // prettier-ignore
  g.at(0, 0, zb, 180, 1, () => face(w, [{ x: 0, ...win[0] }]));
  for (const s of [1, -1])
    g.at((s * w) / 2, 0, (zb + zf) / 2, s * 90, 1, () =>
      face(
        l,
        Array.from({ length: nw }, (_, i) => ({ x: ((i + 0.5) / nw - 0.5) * l, ...win[0] })),
      ),
    );
  // the veranda with its rail
  if (veranda > 0.8) {
    g.ink(mat, C, { age });
    g.both((g) => g.box(w / 2 - 0.12, 0, zf + veranda - 0.12, 0.14, wallH - 0.25, 0.14));
    if (g.fine) {
      const rail = (a, b) => { g.beam([a[0], 0.8, a[1]], [b[0], 0.8, b[1]], 0.07, 0.07); const n = round(max(abs(a[0] - b[0]), abs(a[1] - b[1])) / 0.16); for (let i = 1; i < n; i++) g.box(a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, 0.035, 0.8, 0.035, { no: 'Y' }); }; // prettier-ignore
      rail([w / 2 - 0.1, zf], [w / 2 - 0.1, zf + veranda - 0.1]);
      rail([-w / 2 + 0.1, zf], [-w / 2 + 0.1, zf + veranda - 0.1]);
      rail([-w / 2 + 1.3, zf + veranda - 0.1], [w / 2, zf + veranda - 0.1]);
    }
  }
  g.pop();
  if (stairs) {
    const n = max(3, round(F / 0.21)), t = 0.26; // prettier-ignore
    g.at(-w / 2 + 0.7, 0, zf + veranda + 0.05, 0, 1, (g) => {
      g.ink(mat, C, { age, q: 1 });
      if (g.fine)
        for (let i = 0; i < n; i++) g.box(0, (F * (i + 1)) / n - 0.05, (n - i - 0.5) * t, 0.95, 0.05, t + 0.03, { under: true });
      g.both((g) => g.beam([0.5, 0.02, n * t], [0.5, F, 0], 0.06, 0.2));
      if (!g.fine) g.quad([-0.5, 0, n * t], [0.5, 0, n * t], [0.5, F, 0], [-0.5, F, 0]);
    });
  }
  const S = {
    central: { mat: 'tile', field: 0x9a4a2a, laps: 2, h: w * 0.78, comb: 0, board: 'teak', gable: 'teak', chofa: null, border: 'none', bw: 0 },
    lanna: { mat: 'shingle', field: 0x6e5a48, laps: 2, h: w * 0.58, comb: 0, board: 'teak', gable: 'teak', chofa: null },
    isan: { mat: 'iron', field: 0xb4b2ac, laps: 1, h: w * 0.42, comb: 0, board: 'teak', gable: 'teak', chofa: null },
    south: { mat: 'pantile', field: 0xa8553a, laps: 1, h: w * 0.42, comb: 0, board: 'stucco', gable: 'teak', chofa: null, border: 'none', bw: 0 },
    plain: { mat: 'iron', field: 0xb4b2ac, laps: 1, h: w * 0.36, comb: 0, board: 'teak', gable: 'iron', chofa: null },
  }[style]; // prettier-ignore
  const y = F + wallH - 0.35, top = roof(g.push().move(0, 0, veranda * 0.0), { style: 'plain', w: w + 1.5, l: L + 1.3, y, front: 0, back: 0, age, ground: C, boardColour: C, frame: null, ...S, ...(roofMat && { mat: roofMat }), ...(roofColour && { field: roofColour }), soffitColour: C }); // prettier-ignore
  if (style === 'lanna') for (const [z, , e] of top.peaks) g.at(0, top.ridge, z + e * 0.05, 0, 1, (g) => kalae(g, 1.25, C)); // prettier-ignore
  g.pop();
  return { floor: F, ridge: top.ridge };
}
/** the crossed horns on the gable of a house of the north */
export function kalae(g, h = 1.2, colour = 0x6b4226) {
  g.ink('carving', colour, { age: 0.4 });
  for (const s of [1, -1]) g.push().move(0, -h * 0.15, s * 0.03).roll(s * -32).plate([[-0.08, 0], [0.08, 0], [0.09, h * 0.5], [0.16, h * 0.72], [0.12, h * 0.9], [0.2, h * 1.05], [0.02, h * 0.92], [-0.05, h * 0.7], [-0.07, h * 0.45]].map(([x, y]) => [x * s, y]), 0, 0.05).pop(); // prettier-ignore
  return g;
}
/** One shophouse, w wide (4 to 6 m), d deep. style: 'sino' (Sino-Portuguese: arcade, arches, stucco, louvred shutters), 'wood' (old wooden row), 'modern' (concrete, folding doors)
 *  back: true draws a rear side, for rows one can walk behind. floors, colour, shutter: colours; sign: f(g, w) draws over the arcade; seed varies the details. Rows: put them side by side at w */
export function shophouse(
  g,
  {
    w = 5,
    d = 12,
    floors = 2,
    style = 'sino',
    colour = 0xe8c98a,
    shutter = 0x3a6a58,
    trim = 0xf4efe2,
    arcade = 2.6,
    seed = 0,
    sign,
    age = 0.35,
    roofColour = 0xa8553a,
    goods = true,
    plain = false,
    back = false,
  } = {},
) {
  const h0 = style === 'modern' ? 3.6 : 4.0, h1 = style === 'wood' ? 2.9 : 3.5, H = h0 + h1 * (floors - 1), pick = (n) => (seed * 7 + n * 13) % 5; // prettier-ignore
  const W = style === 'wood' ? ['teak', colour, { age: 0.6 }] : ['paint', colour, { age }], T = (o) => g.ink(style === 'wood' ? 'teak' : 'paint', style === 'wood' ? colour : trim, { age, ...o }); // prettier-ignore
  g.ink(...W);
  // sides and back
  if (!plain) g.box(0, 0, -d / 2, w, H, d, { no: 'ZY' });
  else g.box(0, 0, -d / 2, w, H, d, { no: 'ZYxX' });
  if (back) g.at(0, 0, -d, 180, 1, (g) => rear(g, w, h0, h1, floors, style === 'wood', W, shutter, seed));
  g.ink('slabs', 0x9a9284, { age: 0.5 }).box(0, 0, arcade / 2, w, 0.16, arcade, { no: 'z' });
  // ground floor: set back behind the arcade
  const a = arcade;
  g.at(0, 0.16, 0, 0, 1, (g) => {
    const open = pick(1) < 3;
    if (open) {
      wall(g, w, h0 - 0.16, 0.2, [{ x: 0, y: 0, w: w * 0.78, h: 2.7 }], {
        mat: W[0],
        colour: W[1],
        o: W[2],
        inside: ['paint', 0xe4dcc8, { age: 0.3 }],
      });
      if (g.fine) shopInside(g, w, min(d - 1, 7), h0 - 0.3, seed, goods);
    } else {
      wall(g, w, h0 - 0.16, 0.2, [{ x: 0, y: 0, w: w * 0.7, h: 2.7 }], { mat: W[0], colour: W[1], o: W[2] }); // prettier-ignore
      g.ink(style === 'modern' ? 'iron' : 'teak', style === 'modern' ? 0x9aa0a2 : shutter, { p: 1, age: 0.4 }).quad([-w * 0.35, 0, -0.1], [w * 0.35, 0, -0.1], [w * 0.35, 2.7, -0.1], [-w * 0.35, 2.7, -0.1]); // prettier-ignore
    }
  });
  // pillars of the arcade and the arches over it
  const pw = style === 'wood' ? 0.2 : 0.55;
  if (style === 'sino') {
    const aw = w - pw, rise = 0.95, y = h0 - 1.25; // prettier-ignore
    const n = g.sides(12, 5), A = Array.from({ length: n + 1 }, (_, i) => [(aw / 2) * cos((i / n) * PI), y + rise * sin((i / n) * PI)]); // prettier-ignore
    const out = [[w / 2, 0], [w / 2, h0], [-w / 2, h0], [-w / 2, 0], [-aw / 2, 0], ...[...A].reverse(), [aw / 2, 0]]; // prettier-ignore
    g.ink(...W).plate(out, a - 0.2, 0.4);
    // arcade seen along the row: the pillars are arched through as well
    T();
    if (g.fine) {
      g.tube(A.map(([x, q]) => [x * 0.98, q, a + 0.02, 0.07]), 6); // prettier-ignore
      g.box(0, y + rise - 0.1, a + 0.05, 0.3, 0.42, 0.14, { under: true, top: [1.2, 1] });
      g.both((g) =>
        g
          .box(w / 2 - pw / 4, 0, a + 0.02, pw / 2, 0.5, 0.08)
          .box(w / 2 - pw / 4, y - 0.12, a + 0.02, pw / 2, 0.16, 0.12, { under: true }),
      );
    }
    g.box(0, h0 - 0.1, a - 0.1, w, 0.25, 0.5, { under: true, no: 'xX' });
  } else {
    g.ink(...W).both((g) => g.box(w / 2 - pw / 2, 0, a - pw / 2, pw, h0, pw, { no: 'Y' })).box(0, h0 - 0.45, a - 0.12, w, 0.45, 0.24, { under: true, no: 'xX' }); // prettier-ignore
  }
  g.ink(...W).box(0, h0 - 0.06, a / 2, w, 0.16, a, { under: true, no: 'xXZz' });
  // the upper floors, flush with the street
  for (let f = 1; f < floors; f++) {
    const y = h0 + 0.1 + (f - 1) * h1;
    g.at(0, y, a, 0, 1, (g) => {
      const n = style === 'sino' ? 3 : style === 'wood' ? 4 : 2, q = w / n, arch = style === 'sino' && pick(2) % 2 ? 1 : 0, wh = h1 * (style === 'modern' ? 0.45 : 0.62), wy = style === 'modern' ? 1.0 : 0.55; // prettier-ignore
      const holes = Array.from({ length: n }, (_, i) => ({
        x: (i + 0.5 - n / 2) * q,
        y: wy,
        w: q * (style === 'modern' ? 0.8 : 0.62),
        h: wh,
        arch,
      }));
      if (g.fine) wall(g, w, h1, 0.22, holes, { mat: W[0], colour: W[1], o: W[2] });
      else g.ink(...W).quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h1, 0], [-w / 2, h1, 0]);
      g.ink(...W).box(0, 0, -a / 2, w, h1, a, { no: 'ZzY' });
      holes.forEach((o, i) => {
        const shut = (seed * 5 + i * 3 + f) % 4;
        if (style === 'modern') {
          g.ink('glass', undefined, { p: 1, seed: ((seed * 31 + i * 17 + f * 7) % 97) / 97 }).quad([o.x - o.w / 2, o.y, -0.1], [o.x + o.w / 2, o.y, -0.1], [o.x + o.w / 2, o.y + o.h, -0.1], [o.x - o.w / 2, o.y + o.h, -0.1]); // prettier-ignore
          if (g.fine)
            g.ink('steel')
              .box(o.x, o.y, -0.08, 0.05, o.h, 0.05)
              .box(o.x, o.y - 0.04, 0.02, o.w + 0.1, 0.06, 0.2, { under: true });
        } else {
          if (shut === 0) g.ink('glass', undefined, { p: 1, seed: ((seed * 31 + i * 17) % 97) / 97 }).quad([o.x - o.w / 2, o.y, -0.18], [o.x + o.w / 2, o.y, -0.18], [o.x + o.w / 2, o.y + o.h, -0.18], [o.x - o.w / 2, o.y + o.h, -0.18]); // prettier-ignore
          for (const s of [-1, 1]) g.push().move(o.x + (s * o.w) / 2, o.y, -0.02).turn(shut === 0 ? s * 165 : 0), louvre(g, -s, o.w / 2, o.h * (arch ? 0.8 : 1), shutter), g.pop(); // prettier-ignore
          if (arch) g.ink('glass', 0x6a8a90, { p: 1, seed: 0.3 }).quad([o.x - o.w / 2, o.y + o.h * 0.8, -0.1], [o.x + o.w / 2, o.y + o.h * 0.8, -0.1], [o.x + o.w / 2, o.y + o.h, -0.1], [o.x - o.w / 2, o.y + o.h, -0.1]); // prettier-ignore
          T();
          if (g.fine && style === 'sino') {
            g.box(o.x, o.y - 0.12, 0.06, o.w + 0.24, 0.1, 0.16, { under: true });
            if (!arch) g.box(o.x, o.y + o.h + 0.04, 0.05, o.w + 0.24, 0.1, 0.14, { under: true });
            else g.tube(Array.from({ length: 9 }, (_, k) => [o.x + (o.w / 2 + 0.05) * cos((k / 8) * PI), o.y + o.h - o.w / 2 + (o.w / 2 + 0.05) * sin((k / 8) * PI), 0.03, 0.05]), 5); // prettier-ignore
            // garlands of stucco under the sills
            g.ink('stucco', trim, { age: 0.3 }).quad([o.x - o.w * 0.4, o.y - 0.46, 0.02], [o.x + o.w * 0.4, o.y - 0.46, 0.02], [o.x + o.w * 0.4, o.y - 0.16, 0.02], [o.x - o.w * 0.4, o.y - 0.16, 0.02]); // prettier-ignore
          }
        }
      });
      if (style === 'sino') {
        T();
        // pilasters and cornice
        g.both((g) =>
          g.box(w / 2 - 0.13, 0, 0.04, 0.26, h1 - 0.1, 0.1).box(w / 2 - 0.13, h1 - 0.35, 0.05, 0.36, 0.14, 0.16, { under: true }),
        );
        g.box(0, h1 - 0.16, 0.1, w, 0.18, 0.3, { under: true, no: 'xX' }).box(0, h1 - 0.26, 0.05, w, 0.1, 0.16, {
          under: true,
          no: 'xX',
        });
      }
    });
  }
  // the roof: over it a parapet, or eaves to the street
  const z1 = a + 0.5, y = H + 0.1, m = (z1 - d) / 2; // prettier-ignore
  if (style === 'modern') {
    g.ink('concrete', undefined, { age: 0.6 })
      .box(0, y, (a - d) / 2, w, 0.12, d + a)
      .ink(...W)
      .box(0, y, a - 0.1, w, 0.9, 0.2);
  } else {
    if (style === 'sino' && pick(3) < 2) {
      T();
      g.plate([[-w / 2, y], [w / 2, y], [w / 2, y + 0.9], [w * 0.3, y + 0.95], [w * 0.2, y + 1.45], [0, y + 1.7], [-w * 0.2, y + 1.45], [-w * 0.3, y + 0.95], [-w / 2, y + 0.9]], a - 0.1, 0.25); // prettier-ignore
    }
    const rh = (d + a) * 0.2;
    g.ink(style === 'wood' ? 'iron' : 'pantile', style === 'wood' ? 0xa8a49c : roofColour, { age: 0.6 });
    g.quad([-w / 2, y - 0.08, z1], [w / 2, y - 0.08, z1], [w / 2, y + rh, m], [-w / 2, y + rh, m]).quad([w / 2, y - 0.08, -d - 0.4], [-w / 2, y - 0.08, -d - 0.4], [-w / 2, y + rh, m], [w / 2, y + rh, m]); // prettier-ignore
    g.ink(...W).both((g) => g.tri([w / 2, y - 0.1, a], [w / 2, y - 0.1, -d], [w / 2, y + rh - 0.12, m]));
  }
  if (sign) g.at(0, h0 - 0.1, a + 0.12, 0, 1, (g) => sign(g, w));
  return { h: H, front: a };
}
// the side a shophouse turns to the yard: windows with bars, a door under a lean-to of iron, what comes down in pipes
function rear(g, w, h0, h1, floors, wood, W, shutter, seed) {
  const r = (n) => ((seed * 37 + n * 61) % 97) / 97,
    side = seed % 2 ? 1 : -1;
  const hole = (X, y, ww, hh, n) => {
    g.push().move(X, 0, 0);
    const lit = r(n) < 0.35;
    if (wood) g.ink('teak', shutter, { p: 1, age: 0.6 });
    else g.ink('glass', undefined, { p: 1, seed: r(n + 5) });
    g.quad([-ww / 2, y, 0.03], [ww / 2, y, 0.03], [ww / 2, y + hh, 0.03], [-ww / 2, y + hh, 0.03]);
    g.ink(wood ? 'teak' : 'concrete', wood ? W[1] : undefined, { age: 0.6 });
    g.box(0, y - 0.08, 0.06, ww + 0.2, 0.08, 0.14, { under: true, no: 'z' }).box(0, y + hh, 0.06, ww + 0.2, 0.08, wood ? 0.12 : 0.4, { under: true, no: 'z' });
    if (!g.fine) return g.pop();
    g.both((g) => g.box(ww / 2 + 0.04, y, 0.05, 0.08, hh, 0.09, { no: 'zyY' })).box(0, y, 0.05, 0.05, hh, 0.06, { no: 'zyY' });
    if (!wood && lit) for (let i = 1; i < 6; i++) g.ink('steel').box(-ww / 2 + (ww * i) / 6, y, 0.12, 0.018, hh, 0.018, { no: 'zyY' });
    g.pop();
  };
  // the frame of posts and floors shows through the thin walls between
  if (!wood) {
    g.ink('concrete', undefined, { age: 0.7 }).both((g) => g.box(w / 2 - 0.1, 0, 0.03, 0.2, h0 + h1 * (floors - 1), 0.08, { no: 'zy' }));
    for (let f = 1; f <= floors; f++) g.box(0, h0 + h1 * (f - 1) - 0.3, 0.03, w, 0.28, 0.07, { under: true, no: 'zxX' });
  }
  for (let f = 1; f < floors; f++) {
    const y = h0 + h1 * (f - 1) + 0.95,
      two = r(f) < 0.6;
    if (two) for (const x of [-1, 1]) hole((x * w) / 4, y, 1.1, 1.2, f * 3 + x);
    else hole((side * w) / 7, y, 1.9, 1.2, f * 3);
  }
  // below: a door, a small high window, the kitchen's lean-to
  g.ink(wood ? 'teak' : 'metal', wood ? shutter : 0x6f7f86, { p: 1, age: 0.6 }).quad([side * 1.1 - 0.45, 0, 0.035], [side * 1.1 + 0.45, 0, 0.035], [side * 1.1 + 0.45, 2.05, 0.035], [side * 1.1 - 0.45, 2.05, 0.035]); // prettier-ignore
  hole(-side * 0.95, 1.5, 1, 0.7, 11);
  if (r(12) < 0.7) {
    g.ink('iron', 0xa8a49c, { age: 0.5 + 0.4 * r(13) }).quad([-w / 2 + 0.1, 2.5, 1.7], [w / 2 - 0.1, 2.5, 1.7], [w / 2 - 0.1, 2.95, 0], [-w / 2 + 0.1, 2.95, 0]).quad([w / 2 - 0.1, 2.48, 1.7], [-w / 2 + 0.1, 2.48, 1.7], [-w / 2 + 0.1, 2.93, 0], [w / 2 - 0.1, 2.93, 0]); // prettier-ignore
    g.ink('teak', 0x6a5444, { age: 0.6 }).both((g) => g.box(w / 2 - 0.2, 0, 1.6, 0.09, 2.5, 0.09, { no: 'yY' }));
  }
  if (!g.fine) return;
  g.ink('plain', 0x8fa0a8).box(-side * (w / 2 - 0.35), 0, 0.12, 0.1, h0 + h1 * (floors - 1), 0.1, { no: 'zy' });
  if (floors > 1 && r(14) < 0.6) g.ink('plain', 0xd8d6cc).box(side * (w / 2 - 0.8), h0 + 0.15, 0.24, 0.8, 0.55, 0.32, { under: true }).ink('plain', 0x2a2c2e).box(side * (w / 2 - 0.9), h0 + 0.2, 0.41, 0.44, 0.44, 0.02); // prettier-ignore
}
function louvre(g, s, w, h, colour) {
  g.ink('teak', colour, { age: 0.35, q: 1 });
  if (!g.close) return g.box((s * w) / 2, 0, 0, w - 0.02, h, 0.045);
  g.box(s * 0.04, 0, 0, 0.08, h, 0.05).box(s * (w - 0.05), 0, 0, 0.08, h, 0.05).box((s * w) / 2, 0, 0, w, 0.09, 0.05).box((s * w) / 2, h - 0.09, 0, w, 0.09, 0.05); // prettier-ignore
  const n = round((h - 0.2) / 0.085);
  for (let i = 0; i < n; i++) { const y = 0.1 + ((h - 0.2) * i) / n; g.quad([s > 0 ? 0.08 : -w + 0.08, y, 0.022], [s > 0 ? w - 0.08 : -0.08, y, 0.022], [s > 0 ? w - 0.08 : -0.08, y + 0.08, -0.018], [s > 0 ? 0.08 : -w + 0.08, y + 0.08, -0.018], { E: false }); } // prettier-ignore
  return g;
}
// behind an open front: floor, lit back wall, shelves with goods
function shopInside(g, w, d, h, seed, goods) {
  g.push().lit(1); // the lamps are on in the evening
  g.ink('tiles', [0xc8b89a, 0x9a4a3a, 0xb8c4c0][seed % 3], { age: 0.3 }).quad(
    [-w / 2, 0.01, 0],
    [w / 2, 0.01, 0],
    [w / 2, 0.01, -d],
    [-w / 2, 0.01, -d],
    { ao: 0.5 },
  );
  g.ink('paint', [0xd8e0d0, 0xe8dcc0, 0xd4dce4][seed % 3], { age: 0.3 });
  g.quad([-w / 2 + 0.15, 0, -d], [w / 2 - 0.15, 0, -d], [w / 2 - 0.15, h, -d], [-w / 2 + 0.15, h, -d], { ao: 0.35 });
  g.both((g) =>
    g.quad([w / 2 - 0.15, 0, -d], [w / 2 - 0.15, 0, 0], [w / 2 - 0.15, h, 0], [w / 2 - 0.15, h, -d], {
      ao: [0.35, 0.6, 0.6, 0.35],
    }),
  );
  g.quad([-w / 2, h, -d], [w / 2, h, -d], [w / 2, h, 0], [-w / 2, h, 0], { ao: 0.35 });
  g.ink('lamp', 0xfff2dc).box(0, h - 0.12, -d * 0.4, 1.3, 0.05, 0.12, { under: true });
  if (goods && g.close)
    g.both((g, s) => {
      for (const y of [0.4, 0.95, 1.5, 2.05]) {
        g.ink('teak', 0x8a6a48, { q: 1 }).box(w / 2 - 0.4, y, -d * 0.5, 0.45, 0.04, d * 0.7, { under: true });
        for (let i = 0; i < 9; i++) { const q = (seed * 3 + i * 7 + round(y * 10) + (s > 0 ? 3 : 0)) % 6; g.ink('plain', [0xc84a3a, 0x3a6aa0, 0xe0b040, 0x4a8a5a, 0xe8e0d0, 0x8a5a9a][q], { age: 0.2 }).box(w / 2 - 0.4, y + 0.04, -d * 0.5 + (i - 4) * d * 0.075, 0.3, 0.14 + 0.05 * (q % 4), d * 0.055); } // prettier-ignore
      }
    });
  g.pop();
}
/** a market shed: iron roof on posts, w across, l long; open at all sides */
export function shed(g, w = 8, l = 20, { h = 3.2, colour, age = 0.7, posts = 4, mat = 'iron' } = {}) {
  const n = max(1, round(l / posts));
  g.ink('metal', 0x5a6266, { age });
  for (let i = 0; i <= n; i++) {
    const z = -l / 2 + 0.2 + ((l - 0.4) * i) / n;
    g.both((g) => g.box(w / 2 - 0.3, 0, z, 0.1, h, 0.1, { no: 'Y' }));
    if (g.fine) g.beam([-w / 2, h, z], [w / 2, h, z], 0.06, 0.12).beam([-w / 2 + 0.2, h, z], [0, h + w * 0.17, z], 0.05, 0.08).beam([w / 2 - 0.2, h, z], [0, h + w * 0.17, z], 0.05, 0.08); // prettier-ignore
  }
  g.push().ink(mat, colour, { age, p: colour ? 1 : 0 });
  g.both((g) =>
    g.quad(
      [w / 2 + 0.4, h - 0.12, l / 2 + 0.3],
      [w / 2 + 0.4, h - 0.12, -l / 2 - 0.3],
      [0, h + w * 0.18, -l / 2 - 0.3],
      [0, h + w * 0.18, l / 2 + 0.3],
    ),
  );
  return g.pop();
}
/** a stall: table with goods under a parasol or an awning. goods: 'fruit' 'veg' 'food' 'cloth' 'flowers' */
export function stall(g, w = 2, { goods = 'fruit', cover = 'parasol', colour = 0xd84a3a, seed = 0 } = {}) {
  g.ink('teak', 0x8a6a48, { q: 1, age: 0.5 }).box(0, 0.68, 0, w, 0.05, 1.0, { under: true });
  g.each([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (w / 2 - 0.08), 0, b * 0.42]), (g) => g.box(0, 0, 0, 0.06, 0.68, 0.06, { no: 'Y' })); // prettier-ignore
  g.solid(false);
  const K = { fruit: [0xe0902a, 0xc83a2a, 0x8ab040, 0xe8c840, 0x7a3a5a, 0x4a7a30], veg: [0x4a7a30, 0x6a9a40, 0xc83a2a, 0xe8e0d0, 0x5a3a6a, 0x8ab040], flowers: [0xe8a020, 0xf0ece0, 0xd84a7a, 0xe06a20, 0xa03a8a, 0xf0c040], food: [0xc88a4a, 0xe0b060, 0x9a4a2a, 0x6a8a40, 0xe8d8b0, 0xb85a2a], cloth: [0x9a2a4a, 0x2a4a8a, 0x3a7a5a, 0xd8a030, 0x6a3a7a, 0xc85a2a] }[goods]; // prettier-ignore
  if (g.fine)
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++) {
        const x = (i - 1.5) * (w / 4.3), z = (k - 0.5) * 0.46, c = K[(seed + i * 2 + k) % 6]; // prettier-ignore
        if (goods === 'cloth') g.ink('cloth', c).box(x, 0.73, z, w / 5, 0.08 + 0.05 * ((i + k + seed) % 3), 0.38);
        else {
          g.ink('bamboo').round([[0.17, 0.73], [0.21, 0.82], [0.19, 0.82]].map(([r, y]) => [r, y]), 9, {}) && 0; // prettier-ignore
          g.ink(goods === 'veg' ? 'leaf' : 'plain', c, { age: 0.2 });
          if (g.close)
            for (let m = 0; m < 9; m++) g.ball(x + 0.11 * sin(m * 2.4) * (m > 5 ? 0.4 : 1), 0.78 + (m > 5 ? 0.09 : 0.02), z + 0.11 * cos(m * 2.4) * (m > 5 ? 0.4 : 1), 0.06, 0.055, 0.06, 6); // prettier-ignore
          else g.ball(x, 0.78, z, 0.2, 0.1, 0.18, 7);
        }
      }
  if (cover === 'parasol') {
    g.ink('steel').tube([[0, 0, -0.55, 0.02], [0, 2.3, -0.55, 0.02]], 5); // prettier-ignore
    const n = 8;
    for (let i = 0; i < n; i++) g.ink('cloth', i & 1 ? 0xf0ece0 : colour).at(0, 2.35, -0.55, (i * 360) / n, 1, (g) => g.tri([-0.52, -0.42, 1.25], [0.52, -0.42, 1.25], [0, 0, 0], { p: [0.03, 0.03, 0] })); // prettier-ignore
  } else if (cover === 'awning') {
    g.ink('steel').both((g) => g.box(w / 2, 0, -0.5, 0.04, 2.3, 0.04).box(w / 2, 0, 0.7, 0.04, 2.0, 0.04));
    g.ink('cloth', colour).quad(
      [-w / 2 - 0.15, 1.98, 0.85],
      [w / 2 + 0.15, 1.98, 0.85],
      [w / 2 + 0.15, 2.32, -0.6],
      [-w / 2 - 0.15, 2.32, -0.6],
      { p: 0.04 },
    );
  }
  return g.solid(true);
}
/** a well, a rice barn, a cart: things of a village */
export function barn(g, { w = 2.6, l = 3.4, colour = 0x7a5636 } = {}) {
  stilt(g, {
    style: 'plain',
    w,
    l,
    h: 1.2,
    wallH: 1.7,
    veranda: 0.6,
    stairs: false,
    colour,
    roofMat: 'shingle',
    roofColour: 0x70604e,
  });
  return g;
}
void column;
