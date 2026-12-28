// The Big Buddha of Phuket on Nakkerd Hill, his terrace, the stair and the view over both coasts.
// Relied on: outlines and paths of the open map; the published height (45 m) and width at the base (25.45 m); Wikipedia "Phuket Big Buddha".
// Worked out or guessed: how the height is shared between figure (34 m) and lotus base (11 m), the stair on the straight eastern path, all roofs.
import { buddha, throne } from '../kit/figures.js';
import { nagaStair, bells, flag, lampPost, bench, gate, pot, drum } from '../kit/parts.js';
import { column, offerings } from '../kit/halls.js';
import { stall } from '../kit/houses.js';
export { place } from './place.js';
const { PI, sin, cos, hypot, max, min, round, ceil, atan2 } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const CX = 1.2,
  CZ = -3.3; // the middle of the statue
const EAST = 90; // he looks east
const R = 17.6; // the round terrace
const MARBLE = 0xdad6cc;
const around = (r, n, from = 0, to = 360) => Array.from({ length: n + (to - from < 360 ? 1 : 0) }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [CX + r * cos(a), CZ + r * sin(a)]; }); // prettier-ignore

// a petal of marble w wide and h high, its foot at 0, 0, 0, leaning out towards +z; down: it hangs
function petal(g, w, h, out, down) {
  const s = down ? -1 : 1, half = (v) => (w / 2) * min(1, 0.72 + v) * (1 - max(0, (v - 0.35) / 0.65) ** 2.6) ** 0.62; // prettier-ignore
  g.sheet((a, v) => {
    const u = a * 2 - 1, k = half(v); // prettier-ignore
    return [s * u * k, s * h * v, out * (0.18 + 0.95 * sin(v * PI * 0.62)) - u * u * w * 0.2 + (1 - Math.abs(u)) ** 6 * 0.05 * w];
  }, g.sides(8, 2), g.sides(8, 2)); // prettier-ignore
}
// the lotus base: a round hall with doors, hanging petals, a waist, standing petals on which he sits
function base(g) {
  const n = g.sides(48, 16), ring = (rs) => g.round(rs, n); // prettier-ignore
  const skin = (c = MARBLE) => g.ink('marble', c, { age: 0.18, glow: 0.9 });
  skin(0xd2cdc2);
  const doors = 12, r = 11.4, h = 5.6; // prettier-ignore
  if (!g.fine)
    ring([
      [r + 0.6, 0],
      [r + 0.6, 0.5],
      [r, 0.5],
      [r, h],
    ]);
  else {
    // a wall of twelve bays, in each a tall opening
    ring([
      [r + 0.6, 0],
      [r + 0.6, 0.32],
      [r + 0.3, 0.36],
      [r + 0.3, 0.6],
      [r - 0.8, 0.6],
    ]);
    const l = 2 * r * Math.tan(PI / doors);
    g.ring(doors, (g, i) => {
      g.push().move(0, 0.6, r);
      const open = i % 3 === 0, a = open ? 1.25 : 0.8, top = open ? 2.4 : 2.2, foot = open ? 0 : 0.7; // prettier-ignore
      const arch = Array.from({ length: 9 }, (_, k) => [-a * cos((k / 8) * PI), top + a * 0.75 * sin((k / 8) * PI)]);
      skin(0xd2cdc2).plate([[-l / 2, 0], [l / 2, 0], [l / 2, h - 0.6], [-l / 2, h - 0.6]], -0.3, 0.6, { holes: [[[a, foot], [-a, foot], ...arch]] }); // prettier-ignore
      if (!open)
        g.ink('glass', 0x4a5a60, { p: 0.7, seed: i * 0.1 }).plate([[-a, foot], [a, foot], ...[...arch].reverse()], -0.35, 0);
      const B = arch.map(([x, y]) => [x * 1.2, top + (y - top) * 1.25]);
      skin().solid(false);
      for (let k = 0; k < 8; k++) g.quad([...arch[k], 0.36], [...arch[k + 1], 0.36], [...B[k + 1], 0.36], [...B[k], 0.36], { E: false }); // prettier-ignore
      g.both((g) => g.box(a * 1.1, foot, 0.3, a * 0.2, top - foot, 0.13, { no: 'z' }));
      if (!open) g.box(0, foot - 0.16, 0.3, a * 2.7, 0.16, 0.34, { no: 'z', under: true });
      g.solid(true).box(-l / 2, 0, 0, 0.7, h - 0.6, 0.66, { no: 'z' }).box(-l / 2, 0, 0, 0.9, 0.5, 0.86, { no: 'z' }).box(-l / 2, h - 1.1, 0, 0.9, 0.5, 0.86, { no: 'z', under: true }); // prettier-ignore
      g.pop();
    });
    // the hall within: a floor, pillars, a small shrine in the middle
    g.solid(true)
      .ink('marble', 0xd8d2c4)
      .round(
        [
          [r - 0.4, 0.6],
          [0, 0.6],
        ],
        24,
      );
    g.ink('concrete', 0xb8b2a6, { age: 0.3, glow: 0.3 }).round(
      [
        [0, h - 0.05],
        [r, h - 0.05],
      ],
      24,
    );
    g.ring(
      8,
      (g) => g.at(0, 0.6, 6.6, 0, 1, (g) => column(g, 0.42, h - 0.7, { mat: 'marble', kind: 'round', lotus: true })),
      22.5,
    );
  }
  // over the hall: a cornice, the hanging petals, the waist, the standing petals
  skin();
  ring([[r, h], [r + 0.5, h + 0.15], [r + 0.5, h + 0.45], [r + 0.15, h + 0.5], [r - 0.2, h + 1.0], [r - 0.6, h + 2.6], [r - 1.5, h + 3.4], [r - 1.5, h + 3.7], [r - 0.9, h + 4.3], [r + 0.5, h + 5.9], [r + 0.8, h + 6.5], [0, h + 6.6]]); // prettier-ignore
  g.solid(false);
  const N = 24;
  g.ring(N, (g) => g.at(0, h + 3.3, r - 1.35, 0, 1, (g) => petal(g, 2.95, 2.8, 1.9, true)));
  g.ring(N, (g) => g.at(0, h + 3.45, r - 1.65, 0, 1, (g) => petal(g, 3.2, 3.6, 2.9)), 180 / N);
  skin(0xe4e0d6);
  g.ring(N, (g) => g.at(0, h + 3.75, r - 1.75, 0, 1, (g) => petal(g, 3.0, 3.7, 2.3)));
  g.solid(true);
  return h + 6.5;
}
// his skin: marble in small slabs, their joints seen from near
const stone = (g, what) => {
  if (what === 'eye') return g.ink('marble', 0xb8b2a8, { glow: 0.5 }); // in the shadow of the lowered lid
  return g.ink('marble', { robe: 0xd4cfc4, hair: 0xc9c4b8 }[what] ?? 0xdcd8ce, { age: 0.16, glow: 1 });
};
// a balustrade of marble along points [x, z] at height y: posts with lotus buds, turned balusters between
function balustrade(g, line, y, { h = 0.95, gap = 2.4 } = {}) {
  // round balusters only where one leans on them: each stretch comes by itself
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / gap)); // prettier-ignore
    g.push()
      .move(a[0], y, a[1])
      .turn((atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI);
    g.ink('marble', 0xefece4, { age: 0.25, glow: 0.7 }).box(L / 2, h - 0.12, 0, L, 0.12, 0.26, { no: 'xX', under: true });
    g.box(L / 2, 0, 0, L, 0.14, 0.3, { no: 'xX' });
    if (g.fine)
      // three bays at a time, so that only those one leans on have round balusters
      for (let k0 = 0; k0 < n; k0 += 3)
        g.nook(
          (g) => {
            g.ink('marble', 0xefece4, { age: 0.25, glow: 0.7 });
            for (let k = k0; k < min(n, k0 + 3); k++) {
              const s = L / n;
              g.box(k * s, 0, 0, 0.3, h + 0.08, 0.34);
              if (g.close) g.at(k * s, h + 0.08, 0, 0, 1, (g) => g.round([[0.1, 0], [0.16, 0.08], [0.13, 0.2], [0, 0.36]], 8)); // prettier-ignore
              g.solid(false);
              const m = round((s - 0.3) / 0.24);
              for (let j = 0; j < m; j++) { const x = k * s + 0.15 + ((j + 0.5) * (s - 0.3)) / m; g.close ? g.at(x, 0.14, 0, 0, 1, (g) => g.round([[0.06, 0], [0.045, 0.1], [0.08, 0.28], [0.04, 0.56], [0.06, h - 0.26]], 6)) : g.box(x, 0.14, 0, 0.1, h - 0.26, 0.1, { no: 'yY' }); } // prettier-ignore
              g.solid(true);
            }
          },
          g.thrift ? 12 : 26,
        );
    else
      g.solid(false)
        .ink('marble', 0xc8c4ba)
        .box(L / 2, 0.14, 0, L, h - 0.26, 0.06, { no: 'xXyY' })
        .solid(true);
    g.pop();
  }
}
// an open hall under a broad roof of painted iron on trusses, w across and l along z
function shed(g, w, l, { h = 5, rise = 3, roof = 0x8f3a2c, bays = 7, floor = ['marble', 0xd8d4ca, {}] } = {}) {
  g.ink('concrete', 0xa8a296, { age: 0.4 }).box(0, -1.6, 0, w, 1.9, l, { no: 'Y' });
  g.ink(...floor).flat([[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]], 0.3); // prettier-ignore
  const W = w / 2 + 1.6, Z = l / 2 + 1.4, e = h - (rise * 1.6) / (w / 2); // prettier-ignore
  g.solid(false).ink('iron', roof, { p: 1, age: 0.3 });
  g.both((g) => g.quad([W, e, Z], [W, e, -Z], [0, h + rise, -Z], [0, h + rise, Z]).quad([W, e - 0.05, -Z], [W, e - 0.05, Z], [0, h + rise - 0.05, Z], [0, h + rise - 0.05, -Z], { ao: 0.6 })); // prettier-ignore
  g.ink('paint', 0xe8e2d2, { age: 0.3 });
  for (const s of [-1, 1]) g.at(0, 0, s * (Z - 0.5), 0, 1, (g) => g.tri([-w / 2, h, 0], [w / 2, h, 0], [0, h + rise - 0.1, 0]).tri([w / 2, h, -0.04], [-w / 2, h, -0.04], [0, h + rise - 0.1, -0.04])); // prettier-ignore
  g.solid(true);
  for (let i = 0; i <= bays; i++) {
    const z = (i / bays - 0.5) * (l - 0.8);
    g.ink('paint', 0xeae4d6, { age: 0.3 }).both((g) => g.box(w / 2 - 0.4, 0.3, z, 0.42, h - 0.3, 0.42, { no: 'yY' }));
    if (g.fine) {
      g.solid(false).both((g) => g.box(w / 2 - 0.4, 0.3, z, 0.62, 0.7, 0.62, { no: 'y' }));
      g.ink('steel', 0x6a6e6e).box(0, h - 0.3, z, w - 0.6, 0.22, 0.14, { under: true });
      g.both((g) => {
        g.beam([w / 2 - 0.4, h - 0.1, z], [0, h + rise - 0.35, z], 0.12, 0.2);
        for (let k = 1; k < 4; k++) { const x = (w / 2 - 0.4) * (k / 4); g.beam([x, h - 0.2, z], [x, h + rise * (1 - k / 4) - 0.3, z], 0.08).beam([x, h - 0.2, z], [(w / 2 - 0.4) * ((k - 1) / 4), h + rise * (1 - (k - 1) / 4) - 0.35, z], 0.07); } // prettier-ignore
      }).solid(true);
    }
  }
}
export function build(P) {
  const y = (x, z) => P.ground(x, z);
  P.flood(0xfff0dc, 1.1, 46);

  // ---- the statue ----
  let top = 12.1;
  P.part('lotus base', { near: 700, close: P.small ? 7 : 20 }, (g) => g.at(CX, 0, CZ, EAST, 1, (g) => (top = base(g))));
  P.part('shrine within', { near: 50, close: 9 }, (g) => {
    g.at(CX, 0, CZ, EAST, 1, (g) => {
      g.ink('lacquer', 0x7a1f18).round([[2.6, 0.6], [2.6, 0.95], [2.2, 0.95], [2.2, 1.3], [0, 1.3]], 16); // prettier-ignore
      g.ink('gold')
        .solid(false)
        .round(
          [
            [2.63, 0.88],
            [2.63, 0.96],
          ],
          16,
        )
        .round(
          [
            [2.23, 1.22],
            [2.23, 1.31],
          ],
          16,
        )
        .solid(true);
      g.at(0, 1.3, 0, 0, 1, (g) => buddha(g, 1.5, { pose: 'meditation', skin: 'gold', base: 0.3 }));
      g.at(0, 0.95, 2.4, 0, 1, (g) => offerings(g, 2));
    });
  });
  P.part('statue', { near: 1500, close: 60 }, (g) => {
    g.at(CX, top, CZ, EAST, 1, (g) => g.at(0, 0, -2.2, 0, 1, (g) => buddha(g, 26.6, { pose: 'earth', skin: stone, flame: 3, shoulder: 1.12 }))); // prettier-ignore
  });

  // ---- the round terrace with its balustrade, on a wall over the slope ----
  // left open: the stair to the east, the way south (57 to 70 degrees), the way to the gate (222 to 236)
  P.part('terrace', { near: 220, close: P.small ? 9 : 26 }, (g) => {
    g.ink('marble', 0xdedad0, { age: 0.25 }).flat([...around(R, 48)], 0.07);
    g.ink('granite', 0x8a8478).solid(false);
    for (const r of [12.9, 16.9]) g.sweep([[0.18, 0.075], [-0.18, 0.075]], around(r, 48).map(([x, z]) => [x, 0, z]), { closed: true }); // prettier-ignore
    g.solid(true).ink('concrete', 0xb4aea2, { age: 0.5 });
    const W = around(R, 48);
    for (let i = 0; i < 48; i++) { const a = W[i], b = W[(i + 1) % 48]; g.quad([b[0], -2.6, b[1]], [a[0], -2.6, a[1]], [a[0], 0.06, a[1]], [b[0], 0.06, b[1]]); } // prettier-ignore
    const from = [4.4, 70, 236], to = [57, 222, 343.2]; // prettier-ignore
    from.forEach((a, i) => balustrade(g, around(R - 0.3, max(2, round((to[i] - a) / 9)), a, to[i]), 0.06));
  });

  // small bells and leaves of brass with wishes, hung all along the balustrade; the wind plays them
  const hung = [];
  for (const [a, b] of [[9, 55], [72, 220], [238, 341]]) for (const [x, z] of around(R - 0.3, round((b - a) / 1.6), a, b)) hung.push([x, 0.92, z, hung.length * 53, 0.8 + 0.3 * ((hung.length * 7) % 3) * 0.3, 0xffffff]); // prettier-ignore
  P.part('wishing bells', { near: 40, close: 9, solid: false, cast: false }, (g) => {
    if (g.fine) for (const [x, h, z, a, k] of hung) g.at(x, h, z, a, k, (g) => {
      g.ink('bronze', 0xc89a40).round([[0.055, -0.13], [0.045, -0.06], [0.02, -0.03], [0, -0.03]], g.close ? 9 : 5); // prettier-ignore
      g.ink('gold').plate([[0, -0.3], [0.05, -0.23], [0.035, -0.17], [0, -0.16], [-0.035, -0.17], [-0.05, -0.23]], 0, 0); // prettier-ignore
    }); // prettier-ignore
  });

  // ---- the great stair to the east ----
  P.part('stair', { near: 260, close: P.small ? 12 : 26 }, (g) => {
    const o = { rise: 0.165, tread: 0.32, landings: 10, skin: 'scales', colour: 0xe8e4d8, mat: 'granite', body: 'wash', r: 0.34, head: 3.1, heads: 5 }; // prettier-ignore
    // the stair is told from its foot: eighty steps, seven landings
    const l = 80 * 0.32 + 7 * 2.2, h = 80 * 0.165; // prettier-ignore
    g.at(CX + R - 0.1 + l, 0.06 - h, -5.2, EAST, 1, (g) => {
      nagaStair(g, 80, 5, o);
      // what carries it
      g.ink('concrete', 0xb8b2a6, { age: 0.5 }).both((g) =>
        g.quad([3.08, -3, 0], [3.08, h - 6, -l], [3.08, h, -l], [3.08, 0, 0]),
      );
    });
  });

  // ---- the golden image and the marble slabs with names, on the southern terrace ----
  P.part('golden image', { near: 170, close: 12 }, (g) => {
    const Y = y(4, 30);
    P.paving(g, Array.from({ length: 24 }, (_, i) => [4 + 8.6 * cos((i / 24) * 2 * PI), 30 + 8.6 * sin((i / 24) * 2 * PI)]), { mat: 'marble', colour: 0xd8d2c4, lift: 0.1, y: Y }); // prettier-ignore
    g.at(4, Y + 0.08, 32, EAST, 1, (g) => {
      g.ink('marble', 0xe4dfd2, { age: 0.2 }).box(0, 0, 0, 7.6, 0.7, 5.6).box(0, 0.7, 0, 6.8, 0.6, 4.8);
      g.at(0, 1.3, -0.2, 0, 1, (g) => buddha(g, 5.4, { pose: 'earth', skin: 'gold', base: 0.2 }));
      g.at(0, 1.3, 2.15, 0, 1, (g) => offerings(g, 5));
      if (g.fine) g.both((g) => g.at(3.1, 0, 3.4, 0, 1, (g) => pot(g, 0.9)));
    });
  });
  P.part('slabs for wishes', { near: 60, close: 14 }, (g) => {
    // stacks of small marble slabs; people write on them, later they clothe the hill
    for (const [x, z, a] of [
      [-6, 22, 20],
      [-9.5, 19.5, 40],
    ])
      // prettier-ignore
      g.at(x, y(x, z), z, a, 1, (g) => {
        g.ink('teak', 0x6a4a30, { age: 0.3 }).box(0, 0.72, 0, 2.6, 0.06, 0.9, { under: true }).both((g) => g.box(1.15, 0, 0, 0.08, 0.72, 0.8)); // prettier-ignore
        for (let i = 0; i < 14; i++) g.ink('marble', [0xf2f0ea, 0xe8e6e0, 0xf6f4ee][i % 3]).at(-1.05 + (i % 5) * 0.5, 0.78 + ((i / 5) | 0) * 0.035, 0.05 * ((i * 3) % 4) - 0.1, i * 9 - 20, 1, (g) => g.box(0, 0, 0, 0.36, 0.03, 0.36)); // prettier-ignore
        g.ink('metal', 0x5a5e60).both((g) => g.box(1.25, 0, -0.5, 0.05, 2.5, 0.05)).ink('cloth', 0xe8a030).quad([-1.5, 2.3, 0.7], [1.5, 2.3, 0.7], [1.5, 2.6, -0.8], [-1.5, 2.6, -0.8]).quad([-1.5, 2.28, -0.8 + 1.5], [-1.5, 2.58, -0.8], [1.5, 2.58, -0.8], [1.5, 2.28, 0.7]); // prettier-ignore
        g.at(0, 1.5, -0.52, 0, 1, (g) => P.sign(g, ['ร่วมบุญหินอ่อน', 'MARBLE FOR THE HILL'], 1.7, 0.5, { back: 0x7a1f18, ink: 0xf6e2a8 }));
      });
  });

  // ---- halls: the open one to the east, three pavilions to the north, the shop to the west ----
  P.roof(72.5, 25.3, 104.4, 23, 46, y(72, 25) + 6, 'tile');
  P.part('assembly hall', { near: 240, close: 12 }, function* (g) {
    // across the slope as the map draws it
    const a = -14.4, Y = y(72, 25); // prettier-ignore
    g.at(72.5, Y, 25.3, 90 - a, 1, (g) => {
      shed(g, 23, 46, { h: 6, rise: 4.2, bays: 8 });
      // an altar at the western end, drums, rugs
      g.at(0, 0.3, 19, 180, 1, (g) => {
        g.ink('lacquer', 0x7a1f18, { age: 0.2 }).box(0, 0, 0, 9, 0.9, 3.4).box(0, 0.9, -0.5, 6.6, 0.7, 2.2);
        g.at(0, 1.6, -0.6, 0, 1, (g) => buddha(g, 2.3, { skin: 'white', base: 0.26 }));
        g.both((g) => g.at(2.4, 1.6, -0.5, 0, 1, (g) => buddha(g, 1.3, { skin: 'gold', base: 0.28 })));
        g.at(0, 0.9, 1.1, 0, 1, (g) => offerings(g, 5));
      });
      if (g.fine) {
        g.ink('cloth', 0x9a2a20).flat([[-4, -12], [4, -12], [4, 15], [-4, 15]], 0.32); // prettier-ignore
        g.both((g) => g.at(8, 0.3, 14, -90, 1, (g) => drum(g, 1.1)));
        for (let i = 0; i < 4; i++) g.both((g) => g.at(9.6, 0.3, -14 + i * 6, -90, 1, (g) => bench(g, 2.4)));
      }
    });
  });
  const pav = [[14.8, -26.5, 62.5, 11.5, 17], [-1.0, -30.8, 62.5, 10.5, 17], [-14.6, -30.2, 62.5, 10, 15]]; // prettier-ignore
  for (const [x, z, a, w, l] of pav) P.roof(x, z, a - 90, w, l, y(x, z) + 3.8, 'tile');
  P.part('pavilions', { near: 200, close: P.small ? 4 : 12 }, (g) => {
    pav.forEach(([x, z, a, w, l], i) =>
      g.at(x, y(x, z) + 0.2, z, a - 90, 1, (g) => {
        shed(g, w, l, {
          h: 3.6,
          rise: 2.6,
          roof: [0x9a4a30, 0x8f4028, 0xa0523a][i],
          bays: 4,
          floor: ['tiles', 0xb0705a, { age: 0.3 }],
        });
        if (!g.fine) return;
        for (let k = 0; k < 3; k++) g.at(-w / 2 + 1.7, 0.3, -5 + k * 4.6, 90, 1, (g) => stall(g, 2.4, { goods: ['fruit', 'cloth', 'food', 'flowers'][(i + k) % 4], cover: null, colour: 0xb8452f, seed: i * 3 + k })); // prettier-ignore
      }),
    );
  });
  P.roof(-31.9, -6.7, 61.4 - 90, 11.4, 24, y(-31.9, -6.7) + 3.8, 'tile');
  P.part('shop', { near: 200, close: 12 }, (g) => {
    g.at(-31.9, y(-31.9, -6.7), -6.7, 61.4 - 90, 1, (g) => {
      shed(g, 11.4, 24, { h: 3.8, rise: 2.7, roof: 0x7a4a38, bays: 6 });
      g.ink('paint', 0xefe6d0, { age: 0.3 }).box(-3.6, 0.3, 0, 0.2, 3.4, 23).box(0.4, 0.3, -11.6, 8, 3.4, 0.2);
      if (!g.fine) return;
      for (let k = 0; k < 5; k++) g.ink('teak', 0x6a4028, { age: 0.2 }).box(2.6, 0.3, -9 + k * 4.4, 1, 0.9, 3).ink('glass', 0x9ab0b0, { p: 0.4 }).box(2.6, 1.2, -9 + k * 4.4, 0.96, 0.3, 2.9); // prettier-ignore
      for (let k = 0; k < 5; k++) g.at(-1.6, 0.3, -9 + k * 4.4, 90, 0.9, (g) => throne(g, 1.6, 1, 1)).at(-1.6, 1.2, -9 + k * 4.4, 90, 1, (g) => buddha(g, 1.1, { skin: k % 2 ? 'gold' : 'bronze' })); // prettier-ignore
      g.at(5.9, 3.0, 0, 90, 1, (g) => P.sign(g, ['เช่าพระ · ของที่ระลึก', 'AMULETS & SOUVENIRS'], 5, 0.9, { back: 0xf4ecd8, ink: 0x7a2f1c })); // prettier-ignore
    });
  });

  // ---- the round court between terrace, halls and golden image, and beds along the great stair ----
  P.part('court', { near: 260, solid: 'floor', cast: false }, (g) => {
    const o = { mat: 'slabs', colour: 0xb4ab9c, ink: { age: 0.6 }, lift: 0.06, cell: 1 };
    const edge = [[-20, -36], [6, -40], [26, -34], [22, -20], [15, -12], [15, 6], [18, 16], [15, 34], [2, 41], [-9, 34], [-16, 22], [-25, 6], [-26, -18]]; // prettier-ignore
    // a ring round the terrace of marble, whose floor it must not reach under: strips from its rim out to the edge
    const rim = ([x, z]) => { const f = (R - 0.5) / hypot(x - CX, z - CZ); return [CX + (x - CX) * f, CZ + (z - CZ) * f]; }; // prettier-ignore
    const wide = (p) => hypot(p[0] - CX, p[1] - CZ) > R - 0.4;
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % edge.length], n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 3), on = (k) => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]; // prettier-ignore
      for (let k = 0; k < n; k++) if (wide(on(k)) && wide(on(k + 1))) P.paving(g, [on(k), on(k + 1), rim(on(k + 1)), rim(on(k))], o); // prettier-ignore
    });
  });
  for (const s of [-1, 1])
    for (const from of [0, 2, 4])
      P.part(`beds ${s} ${from}`, { near: 110, close: 5, solid: false }, (g) => {
        // low hedges with flowers behind them on both sides of the stair, terraces of stone that hold the slope
        for (let i = from; i < from + 2; i++) {
          const x = 24 + i * 5.6, z = -5.2 + s * 6.1, n = g.fine ? 5 : 1; // prettier-ignore
          g.ink('rock', 0x9a9284, { q: 0.4, age: 0.5 });
          for (let k = 0; k < 3; k++) { const Z = z + s * (-0.6 + k * 3), X = x + 2.8, Y = y(X, Z); g.box(X, Y - 0.6, Z, 0.45, 0.6 + 0.32 + 0.06 * ((i + k) % 3), 3.06); } // prettier-ignore
          for (let k = 0; k < n; k++) for (let j = 0; j < (g.fine ? 3 : 1); j++) { const X = x + (k * 5) / n, Z = z + s * (0.4 + j * 2.2), f = (i * 3 + j) % 4; g.ink('leaf', [0x3f6a2c, 0x4a7434, 0x355a2a, 0x54783a][f], { q: j ? [0.75, 0, 0.9, 0.55][f] : 0 }).ball(X, y(X, Z) + (j ? 0.35 : 0.4), Z, g.fine ? 0.75 : 2.6, j ? 0.55 : 0.5, j ? 0.9 : 0.55, g.sides(9, 5)); } // prettier-ignore
        }
      });

  // ---- ways ----
  P.part('ways', { near: 220, solid: false, cast: false }, (g) => {
    P.path(g, [[-50, -44.5], [-36, -46], [-20, -48], [6, -45], [30, -41], [68, -28], [90, -20]], 4.2, { mat: 'slabs', edge: 0.12, smooth: 2 }); // prettier-ignore
    P.path(
      g,
      [
        [-46, -42],
        [-38, -30],
        [-27, -21],
        [-14, -14],
      ],
      3.2,
      { mat: 'slabs', smooth: 2 },
    );
    P.path(
      g,
      [
        [9, 12.6],
        [8.6, 22],
      ],
      3.4,
      { mat: 'slabs' },
    );
    P.path(
      g,
      [
        [10, 24],
        [31, 33],
        [40, 46],
        [50, 51.5],
        [58, 45],
        [62, 41],
      ],
      2.6,
      { mat: 'slabs', edge: 0.1, smooth: 2 },
    );
    P.path(
      g,
      [
        [8, 38],
        [14, 46],
        [10, 55],
        [5, 60],
      ],
      2.4,
      { mat: 'slabs', smooth: 2 },
    );
  });

  // ---- the terrace over the bay ----
  const view = [[62, -13], [84, -25], [120.5, -19.5], [145.5, 42], [121, 57.5], [114.5, 30], [103.5, 32.6], [97.4, 4.2], [62, 1.5]]; // prettier-ignore
  P.part('view terrace', { near: 260, close: 26 }, (g) => {
    const Y = -19.6;
    P.paving(g, view, { mat: 'slabs', colour: 0xc2bbae, y: Y, lift: 0.08, ink: { age: 0.25 } });
    const edge = view.slice(1, 5);
    g.ink('concrete', 0xa8a296, { age: 0.6 });
    for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]]; g.quad([b[0], Y - 7, b[1]], [a[0], Y - 7, a[1]], [a[0], Y + 0.08, a[1]], [b[0], Y + 0.08, b[1]]); } // prettier-ignore
    balustrade(g, edge.map(([x, z]) => [x - 0.4, z]), Y + 0.08, { gap: 3 }); // prettier-ignore
    // from the foot of the great stair down to the terrace
    g.ink('granite', undefined, { age: 0.35 }).box(61.2, -15, -5.4, 4.8, 1.85, 9.7, { no: 'Y' });
    P.steps(g, { x: 63.5, z: -5.4, turn: EAST, w: 9, y: -13.15, rise: 0.17, tread: 0.34, mat: 'granite', cheekMat: 'wash' });
  });
  P.part('on the terrace', { near: 110, close: 20 }, (g) => {
    const Y = -19.5;
    // glasses to look through, benches, a row of bells to strike, a gong
    for (const [x, z, a] of [[124.5, -6, 112], [131, 10, 112], [138.4, 28, 112]]) g.at(x, Y, z, a, 1, (g) => g.ink('steel', 0x4a5a66).round([[0.24, 0], [0.24, 0.05], [0.06, 0.08], [0.06, 1.05]], 10).box(0, 1.05, 0, 0.36, 0.26, 0.4).ink('glass', 0x203040, { p: 0 }).both((g) => g.box(0.09, 1.13, 0.2, 0.1, 0.1, 0.03))); // prettier-ignore
    for (const [x, z, a] of [[118, -4, 112], [124, 12, 112], [129, 24, 112], [126, 44, 60], [100, -14, 180]]) g.at(x, Y, z, a, 1, (g) => bench(g, 2)); // prettier-ignore
    g.nook((g) => g.at(90, Y, -20, 17, 1, (g) => bells(g, 9, { h: 2.1 })), P.small ? 12 : 20);
    g.at(112, Y, 14, 100, 1, (g) => {
      g.ink('teak', 0x7a2a1c, { age: 0.2 }).both((g) => g.box(1.1, 0, 0, 0.2, 2.6, 0.2).box(1.1, 0, 0, 0.3, 0.16, 1)).box(0, 2.5, 0, 3, 0.2, 0.22, { under: true }); // prettier-ignore
      g.push().move(0, 1.35, 0).tilt(90).ink('bronze', 0xb08a40).round([[0.82, -0.16], [0.85, 0], [0.3, 0.05], [0.24, 0.14], [0, 0.16]], 28).round([[0, -0.02], [0.82, -0.16]], 28).pop(); // prettier-ignore
    });
    for (const [x, z, a, goods] of [[92, -26.6, 17, 'fruit'], [106.5, -21.4, 17, 'food'], [116.6, 53.6, 210, 'food']]) g.nook((g) => g.at(x, y(x, z) + 0.05, z, a, 1, (g) => stall(g, 3, { goods, cover: 'awning', colour: 0x2f6a5a, seed: x | 0 })), P.small ? 12 : 20); // prettier-ignore
  });
  const posts = [[-40, -43], [-20, -45], [2, -43], [28, -38.6], [50, -32], [72, -24.5], [22, 31], [36, 42], [112, -12], [118, 8], [122, 34], [100, -2], [13.6, 24]]; // prettier-ignore
  P.part('flags and lamps', { near: 120, close: 20 }, (g) => {
    for (const [x, z] of posts) g.at(x, y(x, z), z, 0, 1, (g) => lampPost(g, 3.4));
    g.solid(false);
    for (let i = 0; i < 9; i++) { const x = 66 + i * 4.6, z = -11.9 - i * 0.9; g.at(x, -19.5, Math.max(z, -21), i % 2 ? 100 : 80, 1, (g) => flag(g, 5, 1.4, i % 2 ? [[0xf0b020, 1]] : [[0xb8242c, 1], [0xf4f0e8, 1], [0x2a3468, 2], [0xf4f0e8, 1], [0xb8242c, 1]])); } // prettier-ignore
  });
  P.part('gate', { near: 260, close: 24 }, (g) => g.at(-121, y(-121, -80), -80, -120, 1, (g) => gate(g, 8.4, 13, { kind: 'central', doors: false }))); // prettier-ignore

  // ---- lamps and light ----
  for (const [x, z] of posts) P.lamp(x, y(x, z) + 3.4, z, 0.6, 0xffe2b0);
  for (const [x, z] of around(14.6, 8, 22, 382)) P.lamp(x, 1.2, z, 0.8, 0xfff2de, { spark: false, r: 9 });
  P.lamp(CX, 3.6, CZ, 0.9, 0xffd29a, { spark: false, r: 11 });
  for (const x of [58, 72, 86]) P.lamp(x, -5.5, 25.3 - (x - 72) * 0.257, 0.7, 0xffe0b0, { spark: false, r: 12 });
  for (const [x, z] of pav) P.lamp(x, y(x, z) + 3.4, z, 0.6, 0xffd9a0, { spark: false, r: 9 });

  // ---- trees, people, sound ----
  const T = [['frangipani', -3, 24, 4.5], ['frangipani', 12, 33, 4], ['fig', -17, 22, 11], ['fig', 24, 22, 9], ['flame', 36, 34, 7], ['frangipani', 22, -20, 4], ['shrub', 20, 15, 1.4], ['coconut', 104, 38, 9], ['coconut', 111, 26, 8], ['frangipani', 108, 6, 4], ['frangipani', 114, -14, 3.6], ['royal', 78, -17, 8], ['royal', 70, -14.5, 8], ['royal', 70, 4.5, 8], ['royal', 82, 5.2, 8], ['flame', -26, 14, 7], ['shower', -22, -45, 7], ['shower', 44, -40, 7], ['frangipani', 30, 12, 4.5], ['frangipani', 38, -20, 4.2], ['frangipani', 46, -22, 4.8], ['frangipani', 34, 6, 4], ['shrub', 28, -27, 1.6], ['shrub', 36, -30, 1.4], ['shrub', 52, -24, 1.7], ['shower', 58, 8, 6], ['frangipani', 54, -20, 4.4], ['shrub', 44, 8, 1.5], ['flame', 33, -26, 6], ['frangipani', -20, 30, 4.4], ['shrub', -12, 38, 1.5], ['frangipani', -30, -8, 4.6], ['shower', -32, 8, 7]]; // prettier-ignore
  T.forEach(([k, x, z, h], i) => P.tree(k, x, z, h, { turn: i * 47 }));
  // up from the terrace over the bay, and the great stair with its seven landings, at the height of the steps
  const FOOT = CX + R - 0.1 + 41, climb = [[92, -19.52, -6], [76.8, -19.5, -5.4], [63.5, -13.1, -5.2], [FOOT, -13.12, -5.2]]; // prettier-ignore
  for (let k = 0; k < 8; k++) climb.push([FOOT - k * 5.4 - 0.1, -13.06 + k * 1.65, -5.2], [FOOT - k * 5.4 - 3.2, -13.06 + (k + 1) * 1.65, -5.2]); // prettier-ignore
  P.walk([...climb, [16.4, 0.06, -5.2]], { width: 3.4, perMetre: 0.24 });
  P.walk(
    [
      [-46, -44.6],
      [-20, -47.6],
      [30, -40.6],
      [66, -28.4],
    ],
    { width: 2.6, perMetre: 0.09 },
  );
  P.walk(
    [
      [-44, -40],
      [-27, -21],
      [-15, -14],
    ],
    { width: 2, perMetre: 0.12 },
  );
  P.walk(around(14.8, 20), { width: 2.4, perMetre: 0.12 });
  P.walk(
    [
      [9, 13],
      [8.4, 23],
      [4, 25],
    ],
    { width: 2, perMetre: 0.12 },
  );
  P.crowd(CX + 17.5, CZ + 4.5, 5, 1.8, { turn: 270 });
  P.crowd(4 + 5.4, 30, 5, 2, { turn: 270 });
  P.crowd(127, 4, 7, 5, { turn: 110 });
  P.crowd(134, 24, 5, 4, { turn: 110 });
  P.sound('bell', CX, 1, CZ, { r: 40, gain: 0.35 });
  P.sound('birds', 0, 4, 40, { r: 60, gain: 0.4 });
  P.point({ id: 'statue', name: 'The great image', local: 'พระใหญ่', x: CX + 14.8, z: CZ + 1, r: 6, kind: 'shrine', about: 'He sits as at the moment of awakening, his right hand touching the earth to call it as witness. The marble is Burmese and changes colour with the hour: grey at dawn, gold before dusk.' }); // prettier-ignore
  P.point({ id: 'wishes', name: 'Bells and brass leaves', local: 'ระฆังอธิษฐาน', x: CX - 16, z: CZ + 3, r: 5, kind: 'view', about: 'Visitors hang small bells and leaves of brass with their wishes. When the wind comes up the hill they all ring at once.' }); // prettier-ignore
  P.point({ id: 'both-coasts', name: 'View over both coasts', local: 'จุดชมวิว', x: 131, z: 12, r: 9, kind: 'view', about: 'East lies the bay of Chalong with its long pier and the islands beyond, south the capes; from the western side you see Kata and Karon.' }); // prettier-ignore
}
