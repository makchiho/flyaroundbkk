// The lost things themselves, for the pictures that show what is in somebody's hands. Drawn with the clay of js/th/kit in TENTHS OF A METRE
// (so that wood, cloth and leather get a grain fit for a close look); y 0 is what they lie on, +z looks at the camera.
// name: { r: how far it reaches from its middle, mid: height of the middle, item: its line in the ledger, for the tag, draw(g, board) }
// See them all on a shelf: node tools/sketch.mjs ../../tools/dev/missions/shelf out.png --level 2 "look(0,1,0,9,10,12,40)"
import { dragonJar } from '../../th/jar-landing/jar.js';
const { sin, cos, PI, abs, min, max, hypot, exp } = Math,
  ss = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  circle = (r, n = 28, sx = 1, x = 0, y = 0) =>
    Array.from({ length: n }, (_, i) => [x + r * sx * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]),
  // a rectangle with round corners, about its middle
  soft = (w, h, r, n = 5) =>
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], k) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = ((k + i / n) * PI) / 2;
        return [x * (w / 2 - r) + r * cos(t), y * (h / 2 - r) + r * sin(t)];
      }),
    ), // prettier-ignore
  // lying: what is drawn upright, as if on a wall, is laid on its back
  laid = (g, y, f) => {
    g.push().move(0, y, 0).tilt(-90);
    f(g);
    return g.pop();
  },
  dice = (n) => {
    const s = sin(n * 127.1 + 31.7) * 43758.5453;
    return s - Math.floor(s);
  };

const stool = {
  r: 2.9,
  mid: 2.2,
  draw(g) {
    const red = 0xd3211c;
    g.old(0.25).ink('glaze', red);
    laid(g, 4.45, (g) => g.plate(soft(2.8, 2.8, 0.55, 8), 0, 0.09, { holes: [circle(0.34, 24)] }));
    // the lip round the seat, and round the hole one puts a finger through
    const lip = soft(2.8, 2.8, 0.55, 8).map(([x, z]) => [x, 4.43, z, 0.075]);
    g.tube([...lip, lip[0]], 8, { caps: false });
    g.tube(circle(0.34, 24).concat([[0.34, 0]]).map(([x, z]) => [x, 4.49, z, 0.035]), 6, { caps: false }); // prettier-ignore
    // four sides with an arch cut out of each, spreading towards the floor
    const arch = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * PI;
      arch.push([-0.98 * cos(t) * (1 - 0.12 * sin(t)), 2.35 + 0.95 * sin(t)]);
    }
    const side = [[1.24, 4.42], [-1.24, 4.42], [-1.6, 0], [-1.2, 0], ...arch, [1.2, 0], [1.6, 0]]; // prettier-ignore
    g.ring(4, (g) => {
      g.push().move(0, 0, 1.62).tilt(-4.6);
      g.plate(side, 0, 0.07);
      g.tube([[-1.2, 0.02, 0.03, 0.05], ...arch.map(([x, y]) => [x, y, 0.03, 0.05]), [1.2, 0.02, 0.03, 0.05]], 6);
      for (const x of [-0.5, 0, 0.5]) g.tube([[x, 3.42, 0.03, 0.03], [x, 4.3, 0.03, 0.03]], 5); // prettier-ignore
      g.pop();
      // the corner between two sides
      g.tube([[1.24, 4.38, 1.27, 0.09], [1.6, 0, 1.63, 0.075]], 8); // prettier-ignore
    });
    // the left leg at the back never was quite right: sticking plaster, twenty-seven years old
    g.ink('cloth', 0xd9b48c, { age: 0.6 });
    g.at(-1.52, 1.0, 1.55, 0, 1, (g) => g.round([[0.14, 0], [0.145, 0.1], [0.145, 0.5], [0.14, 0.6]], 14)); // prettier-ignore
  },
};

const ledger = {
  r: 1.75,
  mid: 0.35,
  draw(g, board) {
    g.push().turn(-14);
    g.old(0.5).ink('cloth', 0x24433a);
    laid(g, 0.05, (g) => g.plate(soft(3.1, 2.3, 0.08), 0, 0.09));
    laid(g, 0.63, (g) => g.plate(soft(3.1, 2.3, 0.08), 0, 0.09));
    // the pages: seventy-seven years of them, not quite even
    for (let i = 0; i < 15; i++) {
      const o = 0.035 * (dice(i) - 0.5);
      g.ink('plain', [0xe9dcbc, 0xdccba2, 0xf0e6cc][i % 3], { age: 0.5 }).box(
        0.05 + o,
        0.1 + i * 0.0325,
        o * 0.7,
        2.86,
        0.03,
        2.14,
      );
    }
    // back of red leather, and corners
    g.ink('lacquer', 0x6d1e18).push().move(-1.5, 0.34, -1.15).tilt(90);
    g.round([[0.34, 0], [0.34, 2.3]], 16, { arc: [90, 270], sx: 0.55 }).pop(); // prettier-ignore
    g.box(-1.33, 0.665, 0, 0.42, 0.022, 2.3);
    for (const s of [1, -1]) laid(g, 0.685, (g) => g.plate([[1.55, s * 1.15], [0.95, s * 1.15], [1.55, s * 0.55]], 0, 0.02)); // prettier-ignore
    g.push().move(0.28, 0.69, 0.42).tilt(-90);
    board(g, ['สมุดของหาย', 'LOST PROPERTY'], 1.7, 0.85, { back: 0xefe3c4, ink: 0x2b2118, thick: 0.006 });
    g.pop();
    // a ribbon that marks the page, and the pencil on its string
    g.ink('cloth', 0xb3281e).sheet((u, v) => [0.7 + (u - 0.5) * 0.12 + 0.1 * v * v, 0.36 - 0.34 * v * v, 1.05 + 0.55 * v], 2, 8, { thick: 0.01 }); // prettier-ignore
    g.ink('lacquer', 0xd9a21c).push().move(-0.5, 0.75, -0.62).turn(8).roll(-90);
    g.round([[0, 0], [0.012, 0.02], [0.045, 0.16], [0.046, 1.45]], 8).ink('cloth', 0xd98c86).round([[0.046, 1.45], [0.046, 1.56], [0, 1.58]], 8); // prettier-ignore
    g.pop().pop();
  },
};

const tape = {
  r: 0.72,
  mid: 0.33,
  item: 'nakhonnayok',
  draw(g, board) {
    g.push().move(0, 0.04, 0).tilt(-24);
    const reel = (x) => circle(0.062, 16, 1, x, 0.35);
    g.old(0.3).ink('lacquer', 0x26262a);
    g.plate(
      soft(1.0, 0.64, 0.03, 3).map(([x, y]) => [x, y + 0.32]),
      0,
      0.085,
      { holes: [reel(-0.21), reel(0.21)] },
    );
    g.plate([[-0.36, 0], [0.36, 0], [0.31, 0.15], [-0.31, 0.15]], 0, 0.12); // prettier-ignore
    g.push().move(0, 0.2, 0.043);
    board(g, ['ชะนี · แม่ทองคำ', 'GIBBONS, DAWN 1998'], 0.88, 0.38, { back: 0xf3ead2, ink: 0x22407c, thick: 0.002, frame: false });
    g.pop();
    // window and reels, over the label
    g.ink('lacquer', 0x151517)
      .push()
      .move(0, 0.35, 0.05)
      .plate(soft(0.66, 0.15, 0.06), 0, 0.006)
      .pop();
    for (const s of [-1, 1]) {
      g.push()
        .move(s * 0.21, 0.35, 0.054)
        .ink('plain', 0x4a2c1c)
        .plate(circle(s < 0 ? 0.074 : 0.068, 22), 0, 0.004);
      g.ink('plain', 0xf4f1e8).plate(circle(0.058, 20), 0.003, 0.006, { holes: [circle(0.034, 14)] });
      for (let i = 0; i < 6; i++) g.push().roll(i * 60 + s * 11).box(0.034, -0.006, 0.004, 0.018, 0.012, 0.008).pop(); // prettier-ignore
      g.pop();
    }
    g.ink('steel');
    for (const [x, y] of [[-0.46, 0.04], [0.46, 0.04], [-0.46, 0.6], [0.46, 0.6]]) g.push().move(x, y, 0.045).plate(circle(0.016, 10), 0, 0.006).pop(); // prettier-ignore
    g.pop();
  },
};

const scarf = {
  r: 1.9,
  mid: 0.75,
  item: 'nan',
  draw(g) {
    // flowing water, as they weave it in Nan: steps that run down in both directions, thread by thread
    const W = 96,
      H = 60,
      C = { r: 0x8e1f2b, d: 0x2a1630, o: 0xd97a22, y: 0xe9c463, w: 0xf1e6cf, g: 0x2f6b57, p: 0xb8447a }, // prettier-ignore
      ink = (i, j) => {
        if (j < 3 || j > H - 4) return C.d;
        if (j === 4 || j === H - 6) return C.y;
        if (j < 9 || j > H - 10) return (i >> 1) % 2 ? C.r : C.o;
        const step = abs(((i + 6) % 24) - 12), // stairs
          k = (j - 9 + (step >> 1) * 3) % 21;
        return k < 3 ? C.w : k < 6 ? C.o : k < 9 ? C.r : k < 11 ? C.y : k < 14 ? C.g : k < 16 ? C.p : C.d;
      },
      at = (u, v) => {
        // hangs over an edge that is not there: falls in folds, wider below
        const x = (u - 0.5) * 3.0,
          fold = 0.15 * sin(u * 15 + 0.7) * (0.35 + 0.65 * (1 - v)) + 0.05 * sin(u * 34 + v * 2);
        return [x * (0.86 + 0.14 * (1 - v)), 0.03 + 1.62 * v - 0.06 * sin(u * PI) * v, fold - 0.5 * (v - 0.3)];
      };
    g.old(0.25);
    const nw = g.close ? W : 32, nh = g.close ? H : 20; // prettier-ignore
    for (let j = 0; j < nh; j++)
      for (let i = 0; i < nw; i++) {
        const c = ink(((i * W) / nw) | 0, ((j * H) / nh) | 0),
          // torn, not cut: the right edge gives way thread by thread
          e = 1 - 0.05 * dice(j * 3.3) * (i === nw - 1 ? 1 : 0),
          [u0, u1, v0, v1] = [i / nw, ((i + 1) / nw) * e, j / nh, (j + 1) / nh];
        g.ink('cloth', c).quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1));
      }
    for (let j = 0; j < 46; j++) {
      const v = (j + dice(j)) / 46, a = at(1, v), l = 0.08 + 0.2 * dice(j + 50); // prettier-ignore
      g.ink('cloth', [C.r, C.o, C.d, C.w][j % 4]).tube([[a[0] - 0.03, a[1], a[2], 0.007], [a[0] + l * 0.6, a[1] - l * 0.2, a[2] + 0.02, 0.006], [a[0] + l, a[1] - l * (0.6 + 0.5 * dice(j + 9)), a[2] + 0.03, 0.004]], 4, { smooth: 3 }); // prettier-ignore
    }
    // the fringe of the end that was finished
    for (let i = 0; i < 40; i++) {
      const a = at((i + 0.5) / 40, 0);
      g.ink('cloth', i % 3 ? C.w : C.r).tube([[a[0], a[1] + 0.02, a[2], 0.012], [a[0] + 0.02 * sin(i), a[1] - 0.03, a[2] + 0.12, 0.012], [a[0] + 0.05 * sin(i * 2), 0.012, a[2] + 0.3, 0.006]], 4, { smooth: 2 }); // prettier-ignore
    }
  },
};

const scale = {
  r: 1.05,
  mid: 0.85,
  item: 'nongkhai',
  draw(g) {
    // as large as a hand, thin as a shell, green until it is tilted
    const n = 26,
      m = 34,
      R = (t) => 0.78 * (1 + 0.24 * max(0, sin(t)) ** 5 - 0.12 * max(0, -sin(t))), // prettier-ignore
      ink = (r) =>
        r < 0.28 ? 0x0d4a43 : r < 0.5 ? 0x137058 : r < 0.68 ? 0x2c9a63 : r < 0.82 ? 0x86b84a : r < 0.93 ? 0xd9b23c : 0xf0d98a;
    g.push().move(0, 0.8, 0).tilt(-16);
    const P = (r, t) => {
      const ridge = 0.012 * cos(t * 22) * ss(0.25, 0.9, r);
      return [R(t) * r * cos(t), R(t) * r * sin(t), 0.3 * (1 - r * r) + ridge + 0.012 * sin(r * 46)];
    };
    for (let j = 0; j < n; j++) {
      const r0 = j / n, r1 = (j + 1) / n; // prettier-ignore
      g.ink(r1 > 0.86 ? 'gilt' : 'glaze', ink((r0 + r1) / 2), { p: 1 });
      g.sheet((u, v) => P(r0 + (r1 - r0) * v, -u * 2 * PI), m * 2, 1, { E: false });
    }
    g.ink('glaze', 0x0c2f33).sheet((u, v) => { const p = P(v, u * 2 * PI); return [p[0], p[1], p[2] - 0.03]; }, m, 10, { E: false }); // prettier-ignore
    g.pop();
  },
};

const key = {
  r: 0.72,
  mid: 0.3,
  item: 'phuket',
  draw(g) {
    g.push().move(0, 0.07, 0).tilt(-62).roll(-28).old(0.55).ink('bronze', 0x9a7434);
    // a Chinese key: a flat hook with teeth in two rows, a bow like a cloud
    g.tube(
      [
        [-0.5, 0, 0, 0.036],
        [0.3, 0, 0, 0.03],
        [0.42, 0, 0, 0.03],
      ],
      10,
    );
    g.plate([[0.2, 0], [0.42, 0], [0.42, -0.24], [0.35, -0.24], [0.35, -0.1], [0.31, -0.1], [0.31, -0.24], [0.24, -0.24], [0.24, -0.1], [0.2, -0.1]], 0, 0.05); // prettier-ignore
    g.plate([[0.0, 0], [0.13, 0], [0.13, -0.17], [0.09, -0.17], [0.09, -0.09], [0.04, -0.09], [0.04, -0.17], [0, -0.17]], 0, 0.05); // prettier-ignore
    g.round(
      [
        [0.055, 0],
        [0.055, 0],
      ],
      8,
    );
    for (const x of [-0.5, -0.44, -0.14]) g.push().move(x, 0, 0).roll(-90).round([[0.03, -0.02], [0.056, -0.012], [0.056, 0.012], [0.03, 0.02]], 14).pop(); // prettier-ignore
    const bow = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * 2 * PI, r = 0.15 + 0.035 * abs(cos(t * 1.5)); // prettier-ignore
      bow.push([-0.68 + r * cos(t), r * 1.12 * sin(t), 0, 0.03]);
    }
    g.tube(bow, 9, { caps: false });
    // red string, knotted, with a tassel
    g.old(0.3).ink('cloth', 0xb7201c);
    g.tube([[-0.82, 0, 0.02, 0.018], [-0.93, 0.05, 0.03, 0.018], [-1.02, 0.02, 0.0, 0.018], [-1.06, -0.05, 0, 0.018]], 6, { smooth: 4 }); // prettier-ignore
    g.ball(-1.06, -0.07, 0, 0.045);
    for (let i = 0; i < 16; i++) { const a = i * 2.4; g.tube([[-1.06, -0.1, 0, 0.01], [-1.06 + 0.035 * cos(a), -0.2, 0.03 * sin(a), 0.01], [-1.06 + 0.06 * cos(a), -0.38 - 0.03 * dice(i), 0.04 * sin(a), 0.008]], 4, { smooth: 2 }); } // prettier-ignore
    g.pop();
  },
};

const camera = {
  r: 1.05,
  mid: 0.5,
  draw(g, board) {
    g.push().turn(-22).old(0.35);
    // body: black leather between two plates of bright metal
    g.ink('cloth', 0x1c1a1a).push().move(0, 0.12, 0).size(1, 1, 0.42);
    g.loft([[1, 0], [1, 0.52]], soft(1.42, 1.1, 0.42, 6)).pop(); // prettier-ignore
    g.ink('steel', 0xc9cbc9);
    g.push().size(1, 1, 0.42);
    g.loft([[0.98, 0], [1.01, 0.02], [1.01, 0.12], [0.99, 0.13]], soft(1.42, 1.1, 0.42, 6)); // prettier-ignore
    g.loft([[0.99, 0.63], [1.01, 0.64], [1.01, 0.76], [0.97, 0.8]], soft(1.42, 1.1, 0.42, 6), { lid: true }).pop(); // prettier-ignore
    // the hump over the lens
    g.push().move(0, 0, 0.02).plate([[-0.27, 0.64], [0.27, 0.64], [0.25, 0.84], [0.14, 0.98], [-0.14, 0.98], [-0.25, 0.84]], 0, 0.4).pop(); // prettier-ignore
    g.push().move(0, 0.7, 0.223);
    board(g, ['สยาม 35'], 0.34, 0.1, { back: 0x1d1d1f, ink: 0xe9e9e4, thick: 0.004, frame: false });
    g.pop();
    // dials, lever, button
    g.push().move(-0.5, 0.8, 0).round([[0.13, 0], [0.13, 0.1], [0.11, 0.115], [0, 0.118]], 24).pop(); // prettier-ignore
    g.push().move(0.38, 0.8, 0).round([[0.105, 0], [0.105, 0.07], [0.09, 0.085], [0, 0.088]], 24).pop(); // prettier-ignore
    g.push().move(0.57, 0.8, 0.06).round([[0.05, 0], [0.05, 0.03], [0.032, 0.035], [0.032, 0.07], [0, 0.075]], 14).pop(); // prettier-ignore
    g.tube([[0.52, 0.84, -0.08, 0.025], [0.68, 0.85, -0.05, 0.02], [0.75, 0.85, 0.04, 0.016]], 6, { smooth: 3 }); // prettier-ignore
    // lens, looking at you: rings, grip, glass
    g.push().move(0.0, 0.41, 0.22).tilt(90);
    g.ink('steel').round(
      [
        [0.34, 0],
        [0.34, 0.05],
        [0.31, 0.06],
      ],
      36,
    );
    g.ink('lacquer', 0x17171a).round([[0.3, 0.05], [0.3, 0.12], [0.32, 0.13], [0.32, 0.27], [0.3, 0.28], [0.3, 0.42], [0.265, 0.43], [0.25, 0.36], [0.2, 0.3]], 40); // prettier-ignore
    for (let i = 0; i < 40; i++)
      g.push()
        .turn(i * 9)
        .box(0.322, 0.135, 0, 0.016, 0.125, 0.026)
        .pop();
    g.ink('steel').round(
      [
        [0.302, 0.29],
        [0.306, 0.3],
        [0.302, 0.31],
      ],
      40,
    );
    g.ink('glaze', 0x1a1440).round(
      [
        [0.21, 0.3],
        [0.16, 0.335],
        [0.08, 0.35],
        [0, 0.355],
      ],
      28,
    );
    g.pop();
    // self-timer, little window, strap
    g.push().move(-0.44, 0.42, 0.24).ink('steel').box(0, -0.16, 0, 0.05, 0.2, 0.03).push().tilt(90).round([[0.05, -0.02], [0.05, 0.035], [0, 0.04]], 14).pop().pop(); // prettier-ignore
    g.ink('leaf', 0x4a2e1c);
    g.old(0.5).ink('lacquer', 0x54321d);
    for (const s of [-1, 1]) {
      const p = s < 0 ? [[-0.72, 0.62, 0], [-0.86, 0.42, 0.1], [-0.98, 0.06, 0.32], [-0.8, 0.03, 0.62], [-0.3, 0.03, 0.78], [0.2, 0.03, 0.8]] : [[0.72, 0.62, 0], [0.88, 0.4, 0.05], [1.0, 0.05, 0.26], [0.82, 0.03, 0.56], [0.5, 0.035, 0.74], [0.2, 0.035, 0.8]]; // prettier-ignore
      g.tube(
        p.map((q) => [...q, 0.045]),
        6,
        { smooth: 6, flat: 0.3, up: [0, 1, 0] },
      );
    }
    g.pop();
  },
};

const lump = (a, b, c, rough, seed) => (u, v) => {
  // a box with worn edges and broken corners
  const t = -u * 2 * PI, f = (v - 0.5) * PI, k = 0.22, q = (x) => Math.sign(x) * abs(x) ** k, // prettier-ignore
    x = q(cos(t)) * q(cos(f)), y = q(sin(f)), z = q(sin(t)) * q(cos(f)), // prettier-ignore
    d = 1 - rough * (0.5 + 0.5 * sin(x * 5 + seed + 3 * sin(z * 4 + y * 3))) ** 3 - 0.35 * rough * dice(((u * 60) | 0) + 97 * ((v * 40) | 0) + seed); // prettier-ignore
  return [a * x * d, b * y * d, c * z * d];
};
const brick = {
  r: 1.75,
  mid: 0.42,
  item: 'ayutthaya',
  draw(g) {
    g.push().turn(24).move(0, 0.33, 0).old(0.65);
    g.ink('mud', 0xa8583a).sheet(lump(1.45, 0.32, 0.72, 0.09, 2), 60, 26, { wrap: false, E: false });
    // the old mortar still on its back, and a little moss
    g.ink('wash', 0xd8ccb0).push().move(0.35, 0.285, -0.1);
    g.sheet((u, v) => { const t = -u * 2 * PI, r = v * (0.42 + 0.12 * sin(t * 3 + 1) + 0.05 * sin(t * 7)); return [r * 1.6 * cos(t), 0.05 * (1 - v * v) + 0.012 * sin(t * 9 + v * 11), r * sin(t)]; }, 40, 6, { E: false }).pop(); // prettier-ignore
    g.ink('leaf', 0x5d7a34);
    for (let i = 0; i < 26; i++)
      g.ball(
        -1.2 + 0.5 * dice(i),
        0.27 + 0.02 * dice(i + 3),
        -0.55 + 0.5 * dice(i + 7),
        0.05 + 0.04 * dice(i + 11),
        0.03,
        0.05,
        7,
      );
    g.pop();
    // “I am sorry. I took it on a school trip in 1993.”
    g.ink('plain', 0xeef0ea, { age: 0.3 }).push().move(-0.25, 0.015, 1.18).turn(-9);
    g.sheet((u, v) => [(u - 0.5) * 1.5, 0.05 * abs(((v * 3) % 2) - 1) + 0.012, (0.5 - v) * 1.0], 4, 12, { thick: 0.008 });
    g.ink('plain', 0x2c4590);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) if (dice(j * 9 + i) > 0.14 && !(j === 6 && i > 4)) { const v = 1 - (j + 1) / 8.4; g.box(-0.62 + i * 0.145, 0.05 * abs(((v * 3) % 2) - 1) + 0.016, (0.5 - v) * 1.0, 0.07 + 0.06 * dice(i + j * 5), 0.006, 0.022); } // prettier-ignore
    g.pop();
  },
};

// the same one where it belongs: in a wall of its own kind, without the letter, a finger's breadth out of line
const homebrick = {
  r: 1.5,
  mid: 0.33,
  draw(g) {
    g.push().move(0, 0.33, 0).old(0.65);
    g.ink('mud', 0xb4633f).sheet(lump(1.45, 0.32, 0.72, 0.09, 2), 60, 26, { wrap: false, E: false });
    g.ink('leaf', 0x5d7a34);
    for (let i = 0; i < 22; i++) g.ball(-1.2 + 0.7 * dice(i), 0.1 + 0.2 * dice(i + 3), 0.6 + 0.08 * dice(i + 7), 0.05 + 0.04 * dice(i + 11), 0.03, 0.03, 7); // prettier-ignore
    g.pop();
  },
};

const bell = {
  r: 1.6,
  mid: 1.35,
  item: 'suratthani',
  draw(g) {
    // thirty years under water: green where it was wet, bright where the clapper struck
    g.old(0.5).ink('bronze', 0x8f6c33);
    g.round([[0.98, 0.32], [1.02, 0.36], [1.0, 0.46], [0.9, 0.6], [0.78, 0.95], [0.7, 1.4], [0.62, 1.75], [0.45, 1.98], [0.2, 2.08], [0, 2.1]], 48); // prettier-ignore
    g.round(
      [
        [0.7, 1.0],
        [0.88, 0.5],
        [0.95, 0.32],
        [0.98, 0.32],
      ],
      48,
    );
    g.ink('gilt', 0xd8b060).round(
      [
        [1.0, 0.31],
        [1.03, 0.35],
        [1.025, 0.4],
      ],
      48,
    );
    g.ink('bronze', 0x5f8a6c);
    for (const [r, y] of [[0.885, 0.66], [0.72, 1.36], [0.665, 1.62]]) g.round([[r - 0.01, y - 0.03], [r + 0.028, y], [r - 0.012, y + 0.03]], 48); // prettier-ignore
    for (let i = 0; i < 34; i++) { const t = dice(i) * 2 * PI, y = 0.5 + 0.9 * dice(i + 40) ** 1.6, r = y < 0.95 ? 0.9 - (y - 0.6) * 0.34 : 0.78 - (y - 0.95) * 0.18, s = 0.03 + 0.07 * dice(i + 80); g.ball(r * cos(t), y, r * sin(t), s, s * 1.3, s * 0.3 + 0.01, 7); } // prettier-ignore
    g.ink('bronze', 0x8f6c33).tube(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * PI; return [0.22 * cos(t), 2.05 + 0.32 * sin(t), 0, 0.055]; }), 8); // prettier-ignore
    // clapper and the rope everybody pulled
    g.ink('metal', 0x3a3532).tube([[0, 1.6, 0, 0.03], [0.05, 0.45, 0.02, 0.03]], 6).ball(0.055, 0.34, 0.02, 0.15, 0.17); // prettier-ignore
    g.ink('rope').tube([[0.055, 0.2, 0.02, 0.045], [0.1, 0.06, 0.3, 0.045], [0.4, 0.045, 0.95, 0.045], [1.1, 0.045, 1.1, 0.045], [1.5, 0.045, 0.7, 0.045], [1.15, 0.045, 0.45, 0.045]], 8, { smooth: 7 }); // prettier-ignore
    g.ball(1.15, 0.07, 0.45, 0.08);
  },
};

const watch = {
  r: 0.55,
  mid: 0.33,
  item: 'buriram',
  draw(g) {
    g.push().move(0, 0.34, 0).tilt(-20).old(0.3);
    // strap in a hoop behind the case
    g.ink('lacquer', 0x5b3a22);
    g.sheet((u, v) => { const t = 2 * PI * (0.1 + 0.8 * u), R = 0.33; return [(v - 0.5) * 0.19, R * 0.92 * sin(t), -0.3 + R * cos(t)]; }, 40, 2, { thick: 0.028 }); // prettier-ignore
    g.push().move(0, 0, -0.02).tilt(90);
    g.ink('steel').round(
      [
        [0.17, -0.03],
        [0.2, 0],
        [0.205, 0.05],
        [0.19, 0.075],
        [0.178, 0.08],
        [0.17, 0.062],
      ],
      44,
    );
    g.pop();
    for (const s of [-1, 1]) for (const x of [-0.11, 0.11]) g.box(x, s > 0 ? 0.15 : -0.23, -0.03, 0.035, 0.08, 0.05); // prettier-ignore
    g.push().move(0.2, 0, 0).roll(-90).round([[0.022, 0], [0.026, 0.01], [0.026, 0.035], [0, 0.04]], 12).pop(); // prettier-ignore
    g.ink('plain', 0xf4efdf).push().move(0, 0, 0.042).plate(circle(0.176, 44), 0, 0.004).pop();
    g.ink('plain', 0x1e1c1a);
    for (let i = 0; i < 60; i++) g.push().roll(i * 6).box(0, i % 5 ? 0.158 : 0.132, 0.046, i % 5 ? 0.003 : 0.0095, i % 5 ? 0.012 : 0.034, 0.003).pop(); // prettier-ignore
    // seven minutes ahead of everybody
    const hand = (deg, l, w, z) =>
      g
        .push()
        .move(0, 0, z)
        .roll(-deg)
        .box(0, -0.02, 0, w, l, 0.004, { top: [0.4, 1] })
        .pop();
    hand(303.5, 0.1, 0.014, 0.05);
    hand(42, 0.145, 0.01, 0.055);
    g.ink('plain', 0xc3241c);
    hand(205, 0.165, 0.004, 0.06);
    g.ball(0, 0, 0.062, 0.01);
    g.pop();
  },
  glass: [['disc', [0, 0.34, 0], 0.172, -20, 0.055]],
};

const shoe = {
  r: 1.5,
  mid: 0.5,
  item: 'chiangmai',
  draw(g) {
    g.push().turn(28).old(0.55);
    // half as wide at u along the foot, heel -1.2 to toe 1.25
    const wide = (u) => 0.31 + 0.15 * ss(0.3, 0.78, u) - 0.03 * sin(u * PI),
      end = (u) =>
        Math.sqrt(max(0, 1 - max(0, (0.13 - u) / 0.13) ** 2.2)) * Math.sqrt(max(0, 1 - max(0, (u - 0.8) / 0.2) ** 2.4)),
      W = (u) => max(0.004, wide(u) * end(u)),
      X = (u) => -1.2 + 2.45 * u,
      foot = [];
    for (let i = 0; i <= 26; i++) foot.push([X(i / 26), W(i / 26)]);
    for (let i = 25; i > 0; i--) foot.push([X(i / 26), -W(i / 26)]);
    const sole = (k) => foot.map(([x, z]) => [x * (1 + 0.02 * k), z * (1 + 0.07 * k)]);
    g.ink('plain', 0x9a4b2a).loft([[1, 0], [1, 0.06]], sole(1)); // prettier-ignore
    g.ink('plain', 0xe9e2cc).loft([[1, 0.06], [1.005, 0.1], [1.0, 0.22], [0.985, 0.235]], sole(1), { lid: true }); // prettier-ignore
    g.ink('plain', 0x2f4f86).loft([[1.007, 0.135], [1.007, 0.155]], sole(1)); // prettier-ignore
    // canvas: the front closed like half an egg, behind it two walls round the opening
    const H = (u) => 0.2 + (u > 0.55 ? 0.62 - 0.40 * ss(0.55, 1, u) : 0.62 + 0.1 * ss(0.3, 0, u)) * Math.sqrt(max(0, end(u))) , // prettier-ignore
      skin = (u, a) => { const w = W(u) * 1.0, s = sin(a), c = cos(a); return [X(u), 0.2 + (H(u) - 0.2) * abs(s) ** 0.8, -w * Math.sign(c) * abs(c) ** 0.72]; }; // prettier-ignore
    g.ink('cloth', 0xe4dcc6);
    g.sheet((u, v) => skin(1 - 0.38 * v, u * PI), 26, 14, { thick: 0.025, E: false });
    for (const s of [0, 1]) g.sheet((u, v) => skin(s ? 0.63 * u : 0.63 * (1 - u), s ? PI - v * (1.02 - 0.12 * sin(u * PI)) : v * (1.02 - 0.12 * sin(u * PI))), 24, 8, { thick: 0.03, E: false }); // prettier-ignore
    g.ink('plain', 0x3b2f28).push().move(0, 0.24, 0).size(0.96, 1, 0.9).loft([[1, 0], [0, 0.003]], foot).pop(); // prettier-ignore
    // rubber cap over the toes
    g.ink('plain', 0xe9e2cc).sheet((u, v) => { const p = skin(1 - 0.16 * v, u * PI); return [p[0] + 0.012, p[1] * 1.03, p[2] * 1.03]; }, 22, 6, { E: false }); // prettier-ignore
    // tongue, eyelets, laces: one of them has come undone
    g.ink('cloth', 0xd8cfb6).sheet((u, v) => { const x = 0.42 - 0.62 * v; return [x, 0.62 + 0.42 * v - 0.1 * v * v + 0.03 * cos((u - 0.5) * 3), (0.5 - u) * (0.36 + 0.06 * v)]; }, 8, 10, { thick: 0.03 }); // prettier-ignore
    const eye = (i, s) => { const u = 0.62 - i * 0.052, p = skin(u, s > 0 ? PI - 1.02 : 1.02); return [p[0], p[1] + 0.03, p[2]]; }; // prettier-ignore
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.ink('steel').ball(...eye(i, s), 0.03, 0.02, 0.03, 8); // prettier-ignore
    g.ink('cloth', 0xf6f2e6);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = eye(i, s), b = eye(i + 1, -s); g.tube([[...a, 0.024], [(a[0] + b[0]) / 2, max(a[1], b[1]) + 0.1, 0, 0.024], [...b, 0.024]], 5, { smooth: 4 }); } // prettier-ignore
    for (const s of [-1, 1]) { const a = eye(4, s); g.tube([[...a, 0.024], [a[0] + 0.05, a[1] + 0.06, s * 0.45, 0.024], [a[0] + 0.12 * s, 0.4, s * 0.62, 0.024], [a[0] + 0.3, 0.03, s * 0.75, 0.024], [a[0] + 0.62, 0.03, s * (0.72 + 0.1), 0.02]], 5, { smooth: 5 }); } // prettier-ignore
    g.pop();
  },
};

// number nine: battens, boards with gaps, two loops of rope
const crate = {
  r: 3.4,
  mid: 1.7,
  draw(g, board) {
    g.old(0.5);
    const [w, h, d] = [6.2, 3.3, 3.3],
      tone = (i) => [0xb08a56, 0xa57e4c, 0xbb965f, 0x9c7747][i % 4];
    g.ink('plain', 0x2a2018).box(0, 0.12, 0, w - 0.35, h - 0.24, d - 0.35);
    for (let i = 0; i < 4; i++) {
      const y = 0.06 + i * 0.81;
      for (const s of [-1, 1]) {
        g.ink('teak', tone(i + s + 1)).box(0, y, (s * d) / 2, w, 0.73, 0.12);
        g.ink('teak', tone(i + s + 2)).box((s * w) / 2, y, 0, 0.12, 0.73, d);
      }
      g.ink('teak', tone(i + 1)).box(0, h - 0.06, -d / 2 + 0.45 + i * 0.8, w + 0.12, 0.12, 0.72);
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) g.ink('teak', 0x8c683c).box((x * (w - 0.42)) / 2, 0, z * (d / 2 + 0.1), 0.42, h - 0.06, 0.12);
    for (const s of [-1, 1]) g.ink('rope').tube([[s * (w / 2 + 0.06), 2.3, -0.7, 0.09], [s * (w / 2 + 0.3), 1.85, -0.45, 0.09], [s * (w / 2 + 0.34), 1.75, 0, 0.09], [s * (w / 2 + 0.3), 1.85, 0.45, 0.09], [s * (w / 2 + 0.06), 2.3, 0.7, 0.09]], 7, { smooth: 5 }); // prettier-ignore
    for (const s of [0, 180]) {
      g.push()
        .turn(s)
        .move(0, 0.95, d / 2 + 0.07);
      board(g, ['๙', 'No. 9'], 1.9, 1.3, { back: 0xe4d6b2, ink: 0x9a2a20, thick: 0.03 });
      g.pop();
    }
  },
};

const satchel = {
  r: 2.3,
  mid: 1.25,
  item: 'nakhonratchasima',
  draw(g, board) {
    g.push().turn(-16).old(0.55);
    const c = 0x6e4224;
    g.ink('lacquer', c).push().size(1, 1, 0.42);
    g.loft([[0.97, 0], [1.02, 0.1], [1.03, 1.0], [0.97, 1.95], [0.9, 2.02]], soft(3.2, 2.4, 0.5, 6), { lid: true }).pop(); // prettier-ignore
    // the flap, over the front
    const flap = (u, v) => { const x = (u - 0.5) * 3.3 * (1 - 0.03 * v); if (v < 0.35) { const k = v / 0.35; return [x, 2.05 + 0.07 * sin(k * PI) - 0.02 * k, 0.55 - 1.1 * (1 - k)]; } const k = (v - 0.35) / 0.65, y = 2.03 - (1.18 + 0.12 * sin(u * PI)) * k; return [x, y, 0.565 + 0.05 * sin(k * 2.6) ]; }; // prettier-ignore
    g.ink('lacquer', 0x7c4b29).sheet((u, v) => flap(1 - u, v), 20, 26, { thick: 0.05 });
    g.ink('cloth', 0xd9c08c);
    for (let i = 0; i < 44; i++) { const a = flap((i + 0.5) / 44, 0.975); g.box(a[0], a[1], a[2] + 0.012, 0.045, 0.014, 0.012); } // prettier-ignore
    // two straps with buckles
    for (const x of [-0.95, 0.95]) {
      g.ink('lacquer', 0x4f2d18).sheet((u, v) => { const q = flap(0.5 + (x + (u - 0.5) * 0.24) / 3.3, 0.36 + 0.64 * min(1, v * 1.25)); return [q[0], q[1] - max(0, v - 0.8) * 1.5, q[2] + 0.04]; }, 3, 18, { thick: 0.03 }); // prettier-ignore
      const b = flap(0.5 + x / 3.3, 0.8);
      g.ink('bronze', 0xc09a4a).push().move(x, b[1], b[2] + 0.07).plate(soft(0.38, 0.3, 0.05), 0, 0.03, { holes: [soft(0.26, 0.18, 0.03)] }).box(0, -0.012, 0.02, 0.024, 0.16, 0.02).pop(); // prettier-ignore
    }
    g.push().move(0, 1.2, 0.625);
    board(g, ['ครบ', 'KHROP'], 0.62, 0.34, { back: 0xb99548, ink: 0x3a2610, thick: 0.012 });
    g.pop();
    g.ink('lacquer', 0x5d371e).tube([[-1.6, 1.7, 0, 0.09], [-1.75, 2.2, -0.1, 0.09], [-1.1, 2.75, -0.2, 0.09], [0.1, 2.9, -0.25, 0.09], [1.2, 2.7, -0.2, 0.09], [1.78, 2.15, -0.1, 0.09], [1.6, 1.7, 0, 0.09]], 8, { smooth: 7, flat: 0.28, up: [0, 0, 1] }); // prettier-ignore
    g.pop();
  },
};

const ring = {
  r: 0.3,
  mid: 0.13,
  item: 'udon',
  draw(g) {
    // on a square of red cloth
    g.ink('cloth', 0x8a1420).sheet((u, v) => { const x = (u - 0.5) * 0.95, z = (0.5 - v) * 0.8, d = hypot(x, z); return [x, 0.012 + 0.016 * sin(x * 13 + z * 6) * ss(0.12, 0.4, d) + 0.02 * exp(-d * d * 60), z]; }, 30, 30, { thick: 0.006 }); // prettier-ignore
    g.push().move(0, 0.135, 0).turn(38).tilt(-14).ink('gilt', 0xffffff, { age: 0.15 });
    const R = 0.098;
    g.sheet((u, v) => { const t = -u * 2 * PI, a = v * 2 * PI, r = R + 0.011 * cos(a) , z = 0.024 * sin(a); return [r * cos(t), r * sin(t), z]; }, 64, 14, { E: false }); // prettier-ignore
    g.pop();
  },
};

const puppet = {
  r: 2.5,
  mid: 2.3,
  item: 'phatthalung',
  draw(g) {
    // cut from hide and pierced with a hundred small holes. Where the face should be there is nothing yet
    g.push().move(0, 0.2, 0).tilt(-6).old(0.4);
    const holes = (L) => L.map(([x, y, r]) => circle(r, 8, 1, x, y));
    g.ink('lacquer', 0x23150e);
    // the sticks it is moved by
    g.push().ink('bamboo', 0xb08a4c).tube([[0.02, -0.2, -0.05, 0.05], [0.05, 4.3, -0.05, 0.03]], 8).tube([[1.25, -0.1, 0.09, 0.03], [1.42, 1.9, 0.09, 0.022]], 6).pop(); // prettier-ignore
    const body = [[-0.55, 0.6], [-0.75, 0.55], [-0.72, 0.42], [-0.2, 0.44], [0.0, 1.15], [0.18, 0.44], [0.78, 0.4], [0.86, 0.54], [0.55, 0.62], [0.6, 1.2], [0.72, 1.65], [0.5, 1.95], [0.62, 2.35], [0.42, 2.85], [0.2, 3.0], [-0.22, 3.0], [-0.42, 2.8], [-0.4, 2.3], [-0.62, 1.85], [-0.62, 1.4], [-0.5, 1.0]], row = []; // prettier-ignore
    for (let i = 0; i < 7; i++)
      row.push([-0.36 + i * 0.12, 1.75 + 0.03 * sin(i), 0.03], [-0.3 + i * 0.1, 2.72, 0.022], [-0.4 + i * 0.14, 1.52, 0.022]);
    for (let i = 0; i < 5; i++) row.push([-0.32, 0.75 + i * 0.14, 0.025], [0.36, 0.75 + i * 0.14, 0.025]);
    g.ink('lacquer', 0x7a2418).plate(body, 0, 0.03, { holes: holes(row) });
    g.ink('lacquer', 0xd0962c).push().move(0, 0, 0.02).plate([[-0.6, 1.62], [0.7, 1.62], [0.56, 1.86], [-0.52, 1.86]], 0, 0.012, { holes: holes(row.filter((h) => abs(h[1] - 1.75) < 0.05)) }).pop(); // prettier-ignore
    // head: a blank oval, and a hat that is far too fine for it
    g.ink('lacquer', 0xc9a06a)
      .push()
      .move(0.05, 3.42, 0.004)
      .plate(circle(0.46, 36, 0.84), 0, 0.03)
      .pop();
    g.ink('lacquer', 0x23150e).push().move(0, 0, 0.012);
    const hat = [[-0.44, 3.62], [-0.3, 3.74], [0.42, 3.74], [0.54, 3.6], [0.62, 3.72], [0.46, 3.98], [0.3, 4.02], [0.2, 4.32], [0.06, 4.7], [-0.06, 4.3], [-0.18, 4.04], [-0.38, 3.98], [-0.54, 3.76]]; // prettier-ignore
    g.plate(hat, 0, 0.03, { holes: holes([-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].map((x) => [x, 3.85, 0.032]).concat([[0.04, 4.1, 0.04], [0.05, 4.28, 0.03], [0.05, 4.44, 0.02]])) }).pop(); // prettier-ignore
    // the arm that moves: two pieces and a hand, on knots of string
    g.ink('lacquer', 0x7a2418)
      .push()
      .move(0, 0, 0.035)
      .plate(
        [
          [0.3, 2.75],
          [0.48, 2.8],
          [1.1, 2.1],
          [1.02, 1.95],
          [0.86, 2.0],
        ],
        0,
        0.025,
      )
      .pop();
    g.ink('lacquer', 0xc9a06a).push().move(0, 0, 0.06).plate([[0.94, 2.1], [1.08, 2.12], [1.5, 2.05], [1.72, 2.25], [1.78, 2.2], [1.7, 2.02], [1.86, 2.0], [1.84, 1.93], [1.66, 1.9], [1.5, 1.86], [1.0, 1.94]], 0, 0.025).pop(); // prettier-ignore
    g.ink('cloth', 0xe9dfc6);
    for (const [x, y] of [[0.4, 2.72], [1.02, 2.03]]) g.ball(x, y, 0.085, 0.04, 0.04, 0.025, 8); // prettier-ignore
    g.pop();
  },
};

const prow = {
  r: 5.5,
  mid: 5,
  draw(g) {
    // the high bow of a kolae boat, every hand's breadth of it painted
    const at = (t) => [-4.4 + 7.2 * t - 1.2 * t * t, 1.1 + 1.2 * t + 7.4 * t ** 3.2, 0],
      inks = [0x1f4fa8, 0xf1ead8, 0xc92f22, 0xe9b52c, 0x1c7a5a, 0xf1ead8, 0xd9622a, 0x1f4fa8, 0xe9b52c, 0xc92f22],
      n = 30;
    for (let i = 0; i < n; i++) {
      const c = inks[i % inks.length];
      g.ink(i % 5 === 2 ? 'enamel' : 'glaze', c, { p: 0.3 }).sheet((u, v) => {
        const t = (i + v) / n, p = at(t), w = 1.5 * (1 - t) ** 0.9 + 0.16, h = 1.5 - 1.02 * t, a = PI * (0.5 - u) , k = cos(a); // prettier-ignore
        return [p[0] + 0.0 * k, p[1] - h * k ** 1.4 + 0.02, w * sin(a)];
      }, 14, 2, { thick: 0.08, E: false }); // prettier-ignore
    }
    for (const s of [-1, 1]) g.ink('glaze', 0xe9b52c).tube(Array.from({ length: 24 }, (_, i) => { const t = i / 23, p = at(t); return [p[0], p[1] + 0.03, s * (1.5 * (1 - t) ** 0.9 + 0.16), 0.09]; }), 7); // prettier-ignore
    const e = at(1);
    g.ink('glaze', 0xc92f22).ball(e[0], e[1] + 0.1, 0, 0.34, 0.42, 0.3, 14);
    // flowers down both sides
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const t = 0.08 + i * 0.085, p = at(t), w = 1.5 * (1 - t) ** 0.9 + 0.17, y = p[1] - 0.42 * (1 - t * 0.4); for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; g.ink('glaze', i % 2 ? 0xf6efe0 : 0xf0bd33).ball(p[0] + 0.17 * cos(a), y + 0.17 * sin(a), s * w * 0.97, 0.1, 0.1, 0.05, 8); } g.ink('glaze', 0xc92f22).ball(p[0], y, s * w, 0.09, 0.09, 0.07, 8); } // prettier-ignore
    // a sheaf of cloth for luck, and the stocks it stands on
    ['#', 0xd5362c, 0xf2c02e, 0x2f8f5b].forEach((c, i) => i && g.ink('cloth', c, { p: 0.02 * i }).tube([[at(0.93)[0], at(0.93)[1] - 0.5 - 0.1 * i, 0.12, 0.3], [at(0.93)[0] + 0.2, at(0.93)[1] - 0.9 - 0.1 * i, 0.36, 0.13], [at(0.93)[0] + 0.12 + 0.14 * i, at(0.93)[1] - 2.3, 0.42 + 0.05 * i, 0.1]], 7, { smooth: 3, flat: 0.4 })); // prettier-ignore
    g.ink('teak').box(-3.6, 0, 0, 0.35, 0.4, 3.4).box(-1.6, 0, 0, 0.35, 0.55, 3);
  },
};

const postbox = {
  r: 7,
  mid: 7.6,
  draw(g, board) {
    const red = 0xc4161c;
    g.old(0.4).ink('metal', red);
    g.box(0, 0, 0, 1.5, 6.2, 1.5).box(0, 0, 0, 2.6, 0.3, 2.6);
    g.push().move(0, 6.2, 0);
    g.loft([[1, 0], [1, 5]], soft(4.2, 3.4, 0.35, 5), { lid: true }); // prettier-ignore
    g.push().move(0, 5, 0).tilt(90).move(0, 0, 0);
    g.pop();
    // rounded roof with a lip
    g.sheet((u, v) => { const a = PI * v; return [(u - 0.5) * 4.5, 5 + 1.05 * sin(a) ** 0.8, 1.85 * cos(a)]; }, 3, 18, { thick: 0.08 }); // prettier-ignore
    for (const s of [-1, 1]) g.push().move(s * 2.05, 5, 0).turn(90).plate(Array.from({ length: 16 }, (_, i) => { const a = (i / 15) * PI; return [1.75 * cos(a), 1.0 * sin(a) ** 0.8]; }), 0, 0.1).pop(); // prettier-ignore
    g.ink('plain', 0x120c0a).box(0, 3.95, 1.68, 2.7, 0.3, 0.08);
    g.ink('metal', red).push().move(0, 4.35, 1.95).tilt(35).box(0, 0, 0, 3.0, 0.08, 0.6).pop();
    g.push().move(0, 2.35, 1.7);
    board(g, ['ไปรษณีย์', 'POST'], 3.0, 1.3, { back: 0xf7f2e6, ink: 0xa3141a, thick: 0.03 });
    g.pop();
    g.push().move(0, 0.5, 1.7);
    board(g, ['เก็บทุกวัน เมื่อมาถึง', 'Collected when we get here'], 2.6, 0.9, { back: 0xf7f2e6, ink: 0x2b2118, thick: 0.02 });
    g.pop().pop();
  },
};

const phone = {
  r: 0.95,
  mid: 0.62,
  draw(g, board) {
    // the kind with buttons one can find in the dark
    g.push().move(0, 0.05, 0).tilt(-22).turn(-10).old(0.35).ink('lacquer', 0x23303f);
    g.push()
      .move(0, 0.62, 0)
      .plate(soft(0.5, 1.22, 0.14, 8), 0, 0.17)
      .pop();
    g.ink('lacquer', 0x3a4d63)
      .push()
      .move(0, 0.62, 0.09)
      .plate(soft(0.45, 1.16, 0.12, 8), 0, 0.02)
      .pop();
    g.push().move(0, 0.74, 0.102);
    board(g, ['ป้าแจ่ม', '18:00'], 0.37, 0.3, { back: 0x9db86a, ink: 0x1d2a14, thick: 0.002, night: 1, frame: false });
    g.pop();
    g.ink('lamp', 0xe9ead8);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) g.push().move(-0.13 + i * 0.13, 0.17 + j * 0.105, 0.105).ink('plain', 0xe2e2d8).plate(soft(0.1, 0.07, 0.03, 4), 0, 0.02).ink('plain', 0x2a2a2a).box(0, -0.014, 0.011, 0.022, 0.028, 0.003).pop(); // prettier-ignore
    g.ink('steel')
      .push()
      .move(0, 0.63, 0.105)
      .plate(soft(0.17, 0.075, 0.035, 5), 0, 0.02)
      .pop();
    for (let i = -2; i < 3; i++) g.ink('plain', 0x0c0c0e).box(i * 0.03, 1.1, 0.1, 0.012, 0.05, 0.006);
    g.ink('lacquer', 0x23303f).push().move(-0.17, 1.2, -0.02).round([[0.05, 0], [0.045, 0.22], [0, 0.25]], 12).pop(); // prettier-ignore
    g.pop();
  },
};

// what they are caught on: a wide enamel plate, white with a blue rim, on both forearms
const plate = {
  r: 3,
  mid: 1.3,
  draw(g) {
    g.old(0.3).ink('glaze', 0xf1eee4).push().move(0, 1.15, 0);
    g.round([[0, 0], [1.9, 0.02], [2.75, 0.3], [2.9, 0.36], [2.75, 0.38], [1.9, 0.12], [0, 0.1]], 40); // prettier-ignore
    g.ink('glaze', 0x27508c).round([[2.7, 0.34], [2.93, 0.34], [2.93, 0.4], [2.7, 0.4]], 40); // prettier-ignore
    g.pop();
  },
};
// a bowl of seven hundred years in two halves that meet again: grey-green glaze, bare clay at the foot, a fish drawn on the bottom whose tail is
// on the other half, and in the middle of the seam a small chip that nobody has found
const bowl = {
  r: 1.5,
  mid: 0.75,
  draw(g) {
    const inside = [[0, 0.17], [0.55, 0.18], [0.85, 0.27], [1.1, 0.5], [1.27, 0.86], [1.34, 1.02]],
      outside = [[1.38, 1.0], [1.32, 0.84], [1.16, 0.46], [0.92, 0.2], [0.62, 0.08]]; // prettier-ignore
    g.push().move(0, 0.42, 0).tilt(38).turn(62);
    for (const s of [0, 1]) {
      const arc = s ? [181, 359] : [1, 179],
        cut = s ? 0 : 0.17; // the chip
      g.push()
        .move(0, 0, s ? 0.012 : -0.012)
        .turn(s ? 1.2 : 0);
      g.old(0.35).ink('glaze', s ? 0x93a78a : 0x9cae92);
      g.round([[cut, 0.17], ...inside.slice(1), [1.37, 1.03], ...outside], 40, { arc }); // prettier-ignore
      g.ink('mud', 0x9a6a4a).round([[0.62, 0.08], [0.6, 0], [0.5, 0], [0.48, 0.05], [cut, 0.05]], 40, { arc }); // prettier-ignore
      g.pop();
    }
    // the drawing, in iron brown under the glaze: rings, the fish on this side and its tail beyond the seam
    const lie = (x, z) => { const r = hypot(x, z), i = max(1, inside.findIndex((q) => q[0] > r)), [a, b] = [inside[i - 1], inside[i]]; return a[1] + ((b[1] - a[1]) * (r - a[0])) / (b[0] - a[0]); }, // prettier-ignore
      line = (P, r = 0.014, k = 1.45) => g.ink('plain', 0x3b2f22).tube(P.map(([x, z]) => [x * k, lie(x * k, z * k) + 0.006, z * k, r * k]), 5); // prettier-ignore
    for (const R of [0.95, 1.02]) for (const s of [0, 1]) line(Array.from({ length: 17 }, (_, i) => { const a = (s ? PI : 0) + 0.04 + (i / 16) * (PI - 0.08); return [R * cos(a), R * sin(a)]; }), 0.012, 1); // prettier-ignore
    const body = (z, k) => 0.004 + 0.19 * k * Math.sin(PI * min(1, max(0, (0.47 - z) / 0.6))) ** 0.8;
    for (const s of [-1, 1]) line(Array.from({ length: 12 }, (_, i) => { const z = 0.46 - (i / 11) * 0.43; return [s * body(z, 1), z]; }), 0.016); // prettier-ignore
    for (const z of [0.3, 0.22, 0.14])
      line(
        [
          [-body(z, 0.8), z],
          [0, z - 0.035],
          [body(z, 0.8), z],
        ],
        0.008,
      );
    line(
      [
        [-0.12, 0.37],
        [0, 0.33],
        [0.12, 0.37],
      ],
      0.01,
    );
    g.ink('plain', 0x3b2f22).ball(0.05, 0.2, 0.6, 0.03, 0.014, 0.03, 8);
    for (const s of [-1, 1])
      line(
        [
          [s * 0.05, -0.05],
          [s * 0.05, -0.16],
          [s * 0.2, -0.38],
          [s * 0.02, -0.3],
        ],
        0.016,
      );
    g.pop();
  },
};
// a pan of morning glory on its way across the street: hollow stems and long leaves in a loose knot, garlic and red chillies along with it
const flyinggreens = {
  r: 3.4,
  mid: 0,
  draw(g) {
    g.size(1.5);
    for (let i = 0; i < 34; i++) {
      const a = dice(i) * 2 * PI,
        up = (dice(i + 40) - 0.5) * 1.5,
        l = 0.9 + 1.3 * dice(i + 80),
        r = 0.7 * dice(i + 120),
        bend = 0.7 * (dice(i + 160) - 0.5);
      g.push().move(r * cos(a), up, r * sin(a)).turn(dice(i + 200) * 360).tilt((dice(i + 240) - 0.5) * 110); // prettier-ignore
      if (i % 5 < 2)
        g.ink('plain', i % 2 ? 0x8fb04a : 0x6f9a3c).tube([[-l / 2, 0, 0, 0.06], [0, bend, 0.1, 0.07], [l / 2, 0, 0.2, 0.05]], 6); // prettier-ignore
      else g.ink('plain', [0x2f6a26, 0x3f7f2c, 0x24551f][i % 3]).ball(0, 0, 0, l / 2, 0.03, 0.16 + 0.08 * dice(i + 280), 9);
      g.pop();
    }
    for (let i = 0; i < 7; i++) {
      const at = [(dice(i + 300) - 0.5) * 2.2, (dice(i + 320) - 0.5) * 1.6, (dice(i + 340) - 0.5) * 2.2];
      if (i < 4)
        g.ink('plain', 0xc3221a).tube([[at[0] - 0.22, at[1], at[2], 0.02], [at[0], at[1] + 0.06, at[2], 0.065], [at[0] + 0.24, at[1], at[2], 0.015]], 6); // prettier-ignore
      else g.ink('plain', 0xeee2bc).ball(...at, 0.09, 0.07, 0.06, 7);
    }
  },
};
const football = {
  r: 1.1,
  mid: 1.1,
  draw(g) {
    // sewn in 1998 and long in the sea: twelve black patches, twenty of old white, and what is left of the signatures
    const R = 1.1,
      f = (1 + Math.sqrt(5)) / 2,
      at = (v, k = 1) => { const l = hypot(...v) / (R * k); return [v[0] / l, v[1] / l, v[2] / l]; }, // prettier-ignore
      mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t),
      V = [];
    for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
    const near = (v) => V.filter((q) => q !== v && hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 2.01);
    g.push().move(0, R, 0).tilt(14).turn(20);
    g.old(0.35).ink('plain', 0xe9e4d6).ball(0, 0, 0, R, R, R, 40);
    for (const v of V) {
      // the five corners in order round the middle
      const n = near(v),
        ring = [n[0]];
      while (ring.length < 5) ring.push(n.find((q) => !ring.includes(q) && hypot(...q.map((x, i) => x - ring.at(-1)[i])) < 2.01));
      const C = ring.map((q) => mix(v, q, 1 / 3)),
        out = (p) => at(p, 1.016);
      g.ink('plain', 0x23211f);
      for (let i = 0; i < 5; i++) {
        const a = C[i],
          b = C[(i + 1) % 5],
          m = mix(a, b, 0.5),
          c = mix(v, m, 0.55);
        for (const Q of [
          [v, mix(v, a, 0.5), c, mix(v, b, 0.5)],
          [mix(v, a, 0.5), a, m, c],
          [c, m, b, mix(v, b, 0.5)],
        ]) {
          const [p, q, r, s] = Q.map(out),
            up = (q[0] - p[0]) * ((r[1] - p[1]) * p[2] - (r[2] - p[2]) * p[1]) - (q[1] - p[1]) * ((r[0] - p[0]) * p[2] - (r[2] - p[2]) * p[0]) + (q[2] - p[2]) * ((r[0] - p[0]) * p[1] - (r[1] - p[1]) * p[0]); // prettier-ignore
          up > 0 ? g.quad(p, q, r, s) : g.quad(s, r, q, p);
        }
      }
      // seams between the white ones: from each corner to the one of the neighbour
      g.ink('plain', 0x8a8272);
      for (const q of n) if (V.indexOf(q) > V.indexOf(v)) g.tube([0.333, 0.42, 0.5, 0.58, 0.667].map((t) => [...at(mix(v, q, t), 1.006), 0.014]), 5); // prettier-ignore
    }
    // names, in felt pen
    g.ink('plain', 0x2b3f8c);
    for (let k = 0; k < 11; k++) {
      const t = dice(k + 3) * 2 * PI,
        h = (dice(k + 30) - 0.5) * 1.3,
        L = [];
      for (let i = 0; i <= 14; i++) L.push([...at([cos(t + i * 0.022), h + 0.05 * sin(i * (1.3 + dice(k))) - 0.004 * i, sin(t + i * 0.022)], 1.008), 0.009]); // prettier-ignore
      g.tube(L, 4);
    }
    g.pop();
  },
};
const pebble = {
  r: 0.62,
  mid: 0.2,
  item: 'chanthaburi',
  draw(g, board) {
    // a sweets tin, open; in the cotton wool lies something blue
    g.push().turn(-12).old(0.4).ink('steel', 0xb9b4a6);
    const o = soft(0.95, 0.66, 0.14, 6);
    g.loft([[1, 0], [1, 0.2], [1.03, 0.215], [0.97, 0.215], [0.96, 0.02]], o); // prettier-ignore
    g.ink('glaze', 0xb3261e).loft([[1.012, 0.03], [1.012, 0.17]], o); // prettier-ignore
    g.ink('cloth', 0xf6f3ea);
    for (let i = 0; i < 60; i++) { const x = (dice(i) - 0.5) * 0.76, z = (dice(i + 70) - 0.5) * 0.5; g.ball(x, 0.1 + 0.02 * dice(i + 9) - 0.06 * exp(-(x * x + z * z) * 40), z, 0.075, 0.055, 0.075, 7); } // prettier-ignore
    g.push()
      .move(0, 0.4, -0.52)
      .tilt(-20)
      .ink('steel', 0xb9b4a6)
      .plate(soft(0.99, 0.7, 0.15, 6), 0, 0.03);
    g.push().move(0, -0.27, 0.017);
    board(g, ['ลูกอมมะขาม', 'TAMARIND SWEETS'], 0.8, 0.52, { back: 0xb3261e, ink: 0xf6e3a8, thick: 0.004 });
    g.pop().pop();
    // the stone: rough outside, and one side already polished
    const F = (u, v) => { const t = -u * 2 * PI, f = (v - 0.5) * PI, c = cos(f), k = 1 - 0.14 * Math.round(2 * sin(t * 2 + f * 3)) / 2 - 0.06 * dice(((u * 9) | 0) + 13 * ((v * 6) | 0)); return [0.15 * c * cos(t) * k, 0.1 * sin(f) * k, 0.115 * c * sin(t) * k]; }; // prettier-ignore
    g.push().move(0.0, 0.19, 0.03).turn(20);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { const c = [0x1538b0, 0x0f2a86, 0x2a55d6, 0x1a3fc0][(i * 3 + j * 5) % 4]; g.ink('glaze', c, { p: 1 }).quad(F(i / 9 + 1e-3, j / 6), F((i + 0.999) / 9, j / 6), F((i + 0.999) / 9, (j + 1) / 6 - 1e-3), F(i / 9 + 1e-3, (j + 1) / 6 - 1e-3)); } // prettier-ignore
    g.pop().pop();
  },
};

const mic = {
  r: 1.0,
  mid: 0.35,
  item: 'roiet',
  draw(g) {
    g.push().move(-0.82, 0.24, 0.1).turn(-18).roll(-80).old(0.4);
    // the grip, wound with tape by somebody's mother
    g.ink('lacquer', 0x19191c).round([[0.1, 0], [0.125, 0.02], [0.13, 0.1], [0.155, 0.85], [0.2, 1.1], [0.2, 1.16]], 28); // prettier-ignore
    const T = [0xd23a6a, 0xf0c23c, 0x2c9c8a];
    for (let i = 0; i < 9; i++) { const y = 0.3 + i * 0.055, r = 0.134 + 0.034 * (y - 0.1); g.ink('cloth', T[i % 3]).round([[r, y], [r + 0.012, y + 0.008], [r + 0.012, y + 0.046], [r, y + 0.055]], 24); } // prettier-ignore
    g.ink('gilt').round(
      [
        [0.2, 1.16],
        [0.225, 1.17],
        [0.225, 1.22],
        [0.2, 1.23],
      ],
      28,
    );
    // the head: a mesh of wire
    g.ink('lacquer', 0x222326).push().move(0, 1.42, 0).ball(0, 0, 0, 0.2, 0.22, 0.2, 18).pop();
    g.ink('steel');
    const S = (t, f) => [0.222 * cos(f) * cos(t), 1.42 + 0.245 * sin(f), 0.222 * cos(f) * sin(t), 0.0075];
    for (let k = 0; k < 22; k++) for (const s of [-1, 1]) g.tube(Array.from({ length: 13 }, (_, i) => { const f = -0.95 + (i / 12) * 2.4; return S((k / 22) * 2 * PI + s * f * 0.9, f); }), 3, { caps: false }); // prettier-ignore
    g.round(
      [
        [0.222, 1.4],
        [0.236, 1.405],
        [0.236, 1.44],
        [0.222, 1.445],
      ],
      32,
    );
    g.pop();
    g.ink('lacquer', 0x141416).tube([[-0.8, 0.24, 0.1, 0.035], [-1.05, 0.14, 0.15, 0.035], [-1.1, 0.04, 0.5, 0.035], [-0.6, 0.035, 0.72, 0.035], [-0.1, 0.035, 0.55, 0.035], [0.4, 0.035, 0.7, 0.035], [0.9, 0.035, 0.5, 0.035]], 7, { smooth: 7 }); // prettier-ignore
  },
};

const letter = {
  r: 1.45,
  mid: 0.6,
  item: 'maehongson',
  draw(g, board) {
    const env = (seed, lines, back) => {
      const P = [[-1.1, 0], [1.1, 0], [1.1, 1.3], [-1.1, 1.3]]; // prettier-ignore
      g.ink('plain', back, { age: 0.45 }).plate(P, 0, 0.03);
      // red and blue round the edge
      for (let i = 0; i < 22; i++) for (const y of [0, 1.24]) g.ink('plain', [0xb7342c, 0xf0e8d4, 0x2c4a90][i % 3]).push().move(-1.05 + i * 0.1, y, 0.017).plate([[-0.05, 0], [0.02, 0], [0.05, 0.06], [-0.02, 0.06]], 0, 0.002).pop(); // prettier-ignore
      g.push().move(-0.12, 0.22, 0.017);
      board(g, lines, 1.35, 0.6, { back, ink: 0x2a3560, thick: 0.002, frame: false, weight: 400 });
      g.pop();
      // a stamp with an elephant's colour and nobody's face, and the ring of the postmark
      g.ink('plain', 0x4f8a72).push().move(0.8, 0.98, 0.018).plate(soft(0.36, 0.42, 0.01, 1), 0, 0.004).ink('plain', 0xf4eee0).plate(soft(0.28, 0.34, 0.01, 1), 0.002, 0.004).ink('plain', 0x4f8a72).ball(0, -0.02, 0.004, 0.09, 0.07, 0.004).ball(0.09, 0.03, 0.004, 0.05, 0.05, 0.004).box(-0.05, -0.12, 0.004, 0.03, 0.08, 0.004).box(0.04, -0.12, 0.004, 0.03, 0.08, 0.004).pop(); // prettier-ignore
      g.ink('plain', 0x2b2b30).push().move(0.52, 0.96, 0.026);
      for (const r of [0.2, 0.13]) g.plate(circle(r, 32), 0, 0.002, { holes: [circle(r - 0.012, 32)] });
      g.pop();
    };
    const L = [[-0.25, -0.34, 11, 0xe2d6b6, ['บ้านห้วยเสือเฒ่า', 'แม่ฮ่องสอน']], [0.2, -0.17, -8, 0xefe6cf, ['ครูโรงเรียนบนดอย', 'แม่ฮ่องสอน']], [0, 0, 2, 0xf5eedb, ['ถึง ครูอ๊อด', 'โรงเรียนบ้านบนดอย แม่ฮ่องสอน', '๒๕๔๐']]]; // prettier-ignore
    L.forEach(([x, z, a, c, l], i) => {
      g.push().move(x, 0.02, z).tilt(-26).roll(a);
      env(i, l, c);
      g.pop();
    });
    g.ink('rope').tube([[-1.3, 0.03, 0.2, 0.025], [-0.6, 0.03, 0.42, 0.025], [0.2, 0.03, 0.3, 0.025], [1.2, 0.03, 0.45, 0.025]], 6, { smooth: 6 }); // prettier-ignore
  },
};

const glasses = {
  r: 0.85,
  mid: 0.24,
  item: 'lopburi',
  draw(g) {
    g.push().turn(20).old(0.3).ink('lacquer', 0x5a2f18);
    const eye = (s) => circle(0.27, 34, 1.08).map(([x, y]) => [x * (1 + 0.05 * y) + s * 0.37, y * 0.94 + 0.29]);
    for (const s of [-1, 1]) {
      const p = eye(s).map(([x, y]) => [x, y, 0.3, 0.032]);
      g.tube([...p, p[0]], 8, { caps: false });
      g.tube([[s * 0.66, 0.38, 0.3, 0.032], [s * 0.72, 0.39, 0.24, 0.03], [s * 0.7, 0.37, -0.35, 0.026], [s * 0.67, 0.3, -0.78, 0.028], [s * 0.64, 0.1, -0.98, 0.034]], 7, { smooth: 6 }); // prettier-ignore
      g.ink('steel')
        .ball(s * 0.7, 0.39, 0.31, 0.022)
        .ink('lacquer', 0x5a2f18);
    }
    g.tube([[-0.11, 0.35, 0.3, 0.028], [0, 0.4, 0.31, 0.028], [0.11, 0.35, 0.3, 0.028]], 7, { smooth: 5 }); // prettier-ignore
    // mended at the bridge with a bit of cotton
    g.ink('cloth', 0xeee6d2).push().move(-0.03, 0.392, 0.31).roll(-90).round([[0.036, 0], [0.042, 0.01], [0.042, 0.07], [0.036, 0.08]], 12).pop(); // prettier-ignore
    g.pop();
  },
  glass: [['disc', [-0.24, 0.29, 0.41], 0.265, 0, 0, 20], ['disc', [0.45, 0.29, 0.156], 0.265, 0, 0, 20]], // prettier-ignore
};

// a farmer's hat of split palm leaf, its string long gone
const hat = {
  r: 1.9,
  mid: 0.5,
  draw(g) {
    g.old(0.3).ink('cloth', 0xd9bd7c);
    g.round([[1.85, 0], [1.88, 0.05], [1.5, 0.16], [0.98, 0.3], [0.9, 0.42], [0.84, 0.85], [0.7, 1.06], [0.35, 1.16], [0, 1.18]], 40); // prettier-ignore
    g.round(
      [
        [0, 1.13],
        [0.66, 1.02],
        [0.8, 0.82],
        [0.86, 0.4],
        [0.94, 0.26],
        [1.5, 0.11],
        [1.85, 0],
      ],
      40,
    );
    g.ink('cloth', 0xb48f4e);
    for (const [r, y] of [[1.86, 0.03], [1.62, 0.13], [1.35, 0.21], [1.12, 0.28]]) g.tube(circle(r, 40).concat([[r, 0]]).map(([x, z]) => [x, y, z, 0.022]), 5, { caps: false }); // prettier-ignore
    // a red ribbon round the crown
    g.ink('cloth', 0xb5272d).round(
      [
        [0.915, 0.36],
        [0.93, 0.38],
        [0.9, 0.62],
        [0.885, 0.62],
      ],
      40,
    );
  },
};

const cup = {
  r: 1.75,
  mid: 1.6,
  item: 'chonburi',
  draw(g, board) {
    g.old(0.3).ink('teak', 0x3a2114).box(0, 0, 0, 1.3, 0.42, 1.3, { top: 0.94 });
    g.push().move(0, 0.07, 0.645).tilt(-3);
    board(g, ['ชนะเลิศ เจ็ตสกีหญิง', 'พัทยา ๒๕๓๑'], 1.0, 0.28, { back: 0xd5b45c, ink: 0x3a2610, thick: 0.01 });
    g.pop();
    g.ink('gilt').push().move(0, 0.42, 0);
    g.round([[0.46, 0], [0.48, 0.05], [0.3, 0.13], [0.12, 0.3], [0.09, 0.5], [0.16, 0.58], [0.16, 0.64], [0.1, 0.7], [0.2, 0.84], [0.5, 1.08], [0.68, 1.45], [0.74, 1.95], [0.82, 2.2], [0.85, 2.22], [0.81, 2.23], [0.72, 1.95], [0.64, 1.45], [0.4, 1.1], [0, 1.0]], 48); // prettier-ignore
    for (const s of [-1, 1]) g.tube([[s * 0.72, 1.9, 0, 0.05], [s * 1.05, 2.12, 0, 0.055], [s * 1.28, 1.85, 0, 0.055], [s * 1.12, 1.42, 0, 0.05], [s * 0.72, 1.2, 0, 0.045], [s * 0.52, 1.14, 0, 0.04]], 10, { smooth: 7 }); // prettier-ignore
    for (const y of [1.42, 1.9])
      g.round(
        [
          [y > 1.6 ? 0.73 : 0.665, y],
          [y > 1.6 ? 0.76 : 0.7, y + 0.03],
          [y > 1.6 ? 0.745 : 0.68, y + 0.06],
        ],
        48,
      );
    g.pop();
    // ribbons, faded by forty summers in a kiosk window
    [0xd83a5a, 0x2f7fc4].forEach((c, i) => g.ink('cloth', c, { age: 0.6 }).sheet((u, v) => [(i ? 1 : -1) * (0.98 + 0.1 * v + 0.06 * sin(v * 7)) + (u - 0.5) * 0.16, 2.1 - 1.55 * v, 0.1 + 0.25 * v + 0.06 * sin(v * 9 + i)], 2, 16, { thick: 0.008 })); // prettier-ignore
  },
};

const bottle = {
  r: 1.35,
  mid: 0.42,
  item: 'krabi',
  draw(g) {
    // what is inside: the letter in a roll, tied, and a little sand
    g.push().move(-0.15, 0.4, 0).turn(-16).roll(-90).old(0.4);
    g.ink('plain', 0xf0e4c4).sheet((u, v) => { const t = -u * 2 * PI * 2.4, r = 0.13 + 0.02 * u * 2.4; return [r * cos(t), -0.62 + 1.12 * v, r * sin(t)]; }, 60, 2, { thick: 0.006 }); // prettier-ignore
    g.ink('cloth', 0xb7201c).round([[0.182, -0.1], [0.198, -0.085], [0.198, -0.055], [0.182, -0.04]], 24); // prettier-ignore
    g.ink('rope', 0xa9855a).round([[0.115, 1.16], [0.125, 1.3], [0.14, 1.42], [0.13, 1.46], [0, 1.46]], 20); // prettier-ignore
    g.pop();
    g.ink('sand').push().move(0, 0, 0).sheet((u, v) => { const t = -u * 2 * PI; return [1.5 * v * cos(t), 0.07 * (1 - v * v) + 0.015 * sin(t * 5 + v * 9), 0.9 * v * sin(t)]; }, 36, 8, { E: false }).pop(); // prettier-ignore
  },
  glass: [['lathe', [-0.15, 0.4, 0], [[0, -0.95], [0.33, -0.95], [0.36, -0.9], [0.36, 0.42], [0.3, 0.7], [0.15, 0.95], [0.13, 1.3], [0.165, 1.32], [0.165, 1.38], [0.13, 1.4]], -16]], // prettier-ignore
};

// the pot of Ko Kret: on a level board it leans, on the sloping floor its maker had it stands straight
const jar = (g) => {
  g.old(0.25).ink('plain', 0xb5603c);
  g.round([[0.55, 0], [0.62, 0.08], [1.05, 0.62], [1.22, 1.2], [1.05, 1.75], [0.6, 2.12], [0.52, 2.4], [0.7, 2.66], [0.62, 2.7], [0.42, 2.45], [0, 2.4]], 40); // prettier-ignore
  g.ink('plain', 0x8a4429);
  for (const [y, r] of [[1.55, 1.13], [1.82, 0.99], [0.75, 1.1]]) g.round([[r, y - 0.05], [r + 0.045, y - 0.02], [r + 0.045, y + 0.03], [r - 0.02, y + 0.06]], 40); // prettier-ignore
  // a row of petals pressed in with a stick
  g.ring(18, (g) => g.at(0, 1.2, 1.2, 0, 1, (g) => g.ball(0, 0, 0, 0.1, 0.17, 0.045, 8)));
  g.ink('plain', 0xa4512f).round([[0.74, 2.7], [0.78, 2.8], [0.5, 2.98], [0.24, 3.1], [0.2, 3.26], [0.27, 3.4], [0.12, 3.7], [0, 3.8]], 32); // prettier-ignore
};
const leaner = {
  r: 2.1,
  mid: 1.9,
  item: 'nonthaburi',
  draw(g) {
    g.old(0.5).ink('teak', 0x6a4a30).box(0, -0.02, 0, 4.4, 0.14, 2.6);
    g.push().move(0.1, 0.2, 0).roll(-10);
    jar(g);
    g.pop();
  },
};
const upright = {
  r: 2.2,
  mid: 1.9,
  draw(g) {
    g.old(0.6).push().move(0, 0.1, 0).roll(10).ink('concrete', 0x99917f).box(0, -0.75, 0, 5.4, 0.8, 2.8).pop();
    g.push().move(0, 0.02, 0);
    jar(g);
    g.pop();
  },
};
// a garland for a wedding: two loops of jasmine joined by a ribbon, roses where they meet, on a tray
const garland = {
  r: 2.2,
  mid: 0.5,
  draw(g) {
    g.old(0.2).ink('gold').round([[1.2, 0], [1.3, 0.1], [2.15, 0.28], [2.2, 0.36], [2.05, 0.34], [1.2, 0.18], [0, 0.18]], 48); // prettier-ignore
    const bead = (x, y, z, r, c) => g.ink('plain', c).ball(x, y, z, r, r * 0.82, r, 9);
    for (const s of [-1, 1])
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * 2 * PI,
          x = s * (0.82 + 0.72 * cos(a)),
          z = 0.1 + 0.95 * sin(a),
          rose = i % 23 === 11;
        // round the string five buds stand side by side
        for (let k = 0; k < 5; k++) { const b = k * 1.257 + i * 0.6; bead(x + 0.1 * cos(b) * cos(a), 0.46 + 0.1 * sin(b), z + 0.1 * cos(b) * sin(a), rose ? 0.1 : 0.072, rose ? 0xb8203a : (i >> 1) % 6 === 0 ? 0xf0a01c : 0xf7f4ea); } // prettier-ignore
      }
    g.ink('cloth', 0xe89ab0).sheet((u, v) => [-0.42 + 0.84 * u, 0.62 + 0.13 * sin(u * PI * 2) ** 2, -0.12 + 0.24 * v], 18, 3, {
      thick: 0.012,
    });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++)
        bead(s * (0.7 - 0.035 * i), 0.44, 1.12 + 0.085 * i, 0.07 + 0.004 * i, i > 6 ? 0xb8203a : 0xf7f4ea);
      for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.17 * Math.sqrt(i / 12); bead(s * 0.12 + r * cos(a), 0.6 + 0.08 * (1 - r / 0.17), r * sin(a), 0.075, 0xb8203a); } // prettier-ignore
    }
  },
};
// the fifth foot of the dragon, a jar as high as a hand here
const dragonjar = {
  r: 2.6,
  mid: 2,
  item: 'ratchaburi',
  draw(g) {
    g.old(0.4).ink('teak', 0x6a4a30).box(0, -0.12, 0, 4.6, 0.14, 3.4);
    g.push().move(0, 0.02, 0).turn(-24);
    dragonJar(g, 3.9);
    g.pop();
  },
};
const survivor = {
  r: 1.5,
  mid: 1.25,
  draw(g, board) {
    // the fifth cabbage: leaf over leaf with pale ribs, the outermost ones stand off a little, one is torn; and a name on a strip of tape
    const R = 1.16,
      leaf = (turn, wide, from, to, off, hue, k) => {
        const on = (u, v, out = 0) => {
          const w = wide * sin(PI * min(1, 0.22 + 0.74 * v)) ** 0.8,
            a = turn + u * w,
            e = from + (to - from) * v,
            r =
              R *
              (1 + off + out + (0.05 + off) * abs(u) ** 3 + 1.6 * off * v ** 5 + 0.018 * sin(13 * v + 5 * u + k) * abs(u) ** 2);
          return [r * cos(e) * sin(a), 0.93 * r * sin(e), r * cos(e) * cos(a)];
        };
        const N = 10, K = 14; // prettier-ignore
        g.ink('plain', hue);
        for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const u = (q) => (q / N) * 2 - 1, v = (q) => q / K; g.quad(on(u(i), v(j)), on(u(i + 1), v(j)), on(u(i + 1), v(j + 1)), on(u(i), v(j + 1)), { two: true }); } // prettier-ignore
        g.ink('plain', 0xdfe8c0);
        g.tube(
          Array.from({ length: 9 }, (_, i) => [...on(0, i / 9, 0.004), 0.055 * (1 - i / 9) + 0.008]),
          6,
        );
        for (const s of [-1, 1]) for (let q = 1; q < 6; q++) g.tube(Array.from({ length: 5 }, (_, i) => [...on(s * i * 0.2, q * 0.13 + i * 0.045, 0.002), 0.016 - 0.003 * i]), 4); // prettier-ignore
      };
    g.push().move(0, 1.18, 0).turn(20);
    g.ink('plain', 0xc3d99a).ball(0, 0, 0, R * 0.99, R * 0.92, R * 0.99, 24);
    for (let i = 0; i < 5; i++)
      leaf(i * 1.26 + 0.5, 0.95, -1.15, 1.45, 0.012 + 0.006 * i, [0xb4d088, 0xa9c97a, 0xbdd694][i % 3], i);
    for (let i = 0; i < 4; i++) leaf(i * 1.65 + 1.1, 0.9, -1.3, i === 1 ? 0.35 : 0.8, 0.06 + 0.012 * i, [0x86ac5c, 0x7a9f50, 0x92b566][i % 3], i + 7); // prettier-ignore
    g.pop();
    g.push().move(0.05, 0.86, 1.5).tilt(-6);
    board(g, ['บุญรอด', 'Survivor'], 1.15, 0.5, { back: 0xf0e6c8, ink: 0x24406a, thick: 0.01, frame: false });
    g.pop();
  },
};
// worn by somebody of five, once: red canvas with a strap, the left one a little trodden down at the heel
const shoes = {
  r: 1.35,
  mid: 0.35,
  item: 'kanchanaburi',
  draw(g) {
    const N = 36, K = 7; // prettier-ignore
    for (const s of [-1, 1]) {
      g.push().move(s * 0.62, 0, s * 0.1).turn(-s * 9); // prettier-ignore
      // seen from above, the toe towards +z, the big toe towards the other shoe
      const sole = (a) => { const c = cos(a), z = sin(a), w = 0.41 + 0.075 * z; return [w * c - s * 0.07 * max(0, z), z * 0.92]; }, // prettier-ignore
        rim = (a) => [0.29 * cos(a) - s * 0.01, -0.2 + 0.46 * sin(a)],
        hue = s < 0 ? 0xa84038 : 0xb0463c,
        at = (i, k) => { const a = (i / N) * 2 * PI, [x, z] = sole(a), [p, q] = rim(a), t = k / K, h = 0.36 + (s < 0 ? 0.08 : 0.16) * ss(0.1, -0.95, sin(a)); return [x + (p - x) * t ** 1.5, 0.12 + h * (1 - (1 - t) ** 2.4), z + (q - z) * t ** 1.5]; }; // prettier-ignore
      g.old(0.45).ink('plain', 0xe4dcc8);
      g.tube(Array.from({ length: N + 1 }, (_, i) => { const [x, z] = sole((i / N) * 2 * PI); return [x, 0.075, z, 0.075]; }), 8, { caps: false }); // prettier-ignore
      laid(g, 0.02, (g) => g.plate(Array.from({ length: N }, (_, i) => { const [x, z] = sole((i / N) * 2 * PI); return [x, -z]; }), 0, 0.09)); // prettier-ignore
      g.ink('cloth', hue, { age: 0.5 });
      for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) g.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), { two: true }); // prettier-ignore
      // the hem round the opening, the strap over the foot and its button
      g.ink('cloth', 0xe8dfcc, { age: 0.5 }).tube(Array.from({ length: N + 1 }, (_, i) => { const [x, y, z] = at(i, K); return [x, y, z, 0.028]; }), 6, { caps: false }); // prettier-ignore
      g.ink('cloth', hue, { age: 0.5 });
      const strap = Array.from({ length: 13 }, (_, i) => { const u = -1 + i / 6; return [0.33 * u, 0.44 + 0.2 * (1 - u * u), 0.02]; }); // prettier-ignore
      for (let i = 0; i < 12; i++) { const [a, b] = [strap[i], strap[i + 1]]; g.quad([a[0], a[1], 0.09], [b[0], b[1], 0.09], [b[0], b[1], -0.07], [a[0], a[1], -0.07], { two: true }); } // prettier-ignore
      g.ink('glaze', 0xf0e8d8).ball(s * 0.33, 0.46, 0.01, 0.055, 0.055, 0.055, 12);
      g.pop();
    }
  },
};
export const MODELS = { bowl, shoes, homebrick, flyinggreens, plate, survivor, dragonjar, garland, leaner, upright, stool, ledger, tape, scarf, scale, key, camera, brick, bell, watch, shoe, satchel, crate, ring, puppet, prow, postbox, phone, football, pebble, mic, letter, glasses, hat, cup, bottle }; // prettier-ignore

/** the tag from the hatch: string round something at 0, 0, 0 and a slip of buff paper with a brass eye; lies in front, to the right */
export function tag(g, board, no, town) {
  g.push();
  g.ink('rope', 0xb59c6c).tube([[-0.5, 0.05, -0.35, 0.012], [-0.32, 0.02, -0.06, 0.012], [-0.15, 0.016, 0.02, 0.012], [0.0, 0.02, 0.03, 0.012]], 5, { smooth: 5 }); // prettier-ignore
  g.move(0.32, 0.012, 0.06).turn(-9).tilt(-86);
  g.ink('plain', 0xd9bf8a, { age: 0.35 }).plate([[-0.4, -0.1], [-0.3, -0.2], [0.42, -0.2], [0.42, 0.2], [-0.3, 0.2], [-0.4, 0.1]], 0, 0.012, { holes: [circle(0.022, 10, 1, -0.31, 0)] }); // prettier-ignore
  g.ink('bronze', 0xc49a48).push().move(-0.31, 0, 0.008).plate(circle(0.045, 16), 0, 0.006, { holes: [circle(0.022, 10)] }).pop(); // prettier-ignore
  g.push().move(0.08, -0.17, 0.007);
  board(g, ['No. ' + no, town], 0.62, 0.34, { back: 0xd9bf8a, ink: 0x8e1f1b, thick: 0.001, frame: false });
  g.pop().pop();
}
