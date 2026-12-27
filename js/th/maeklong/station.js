// The end of the line: a small station of painted wood, a long platform under tin roofs, the buffer. Its looks are my own; where it stands is right.
import { bench, bell, pot } from '../kit/parts.js';
import { roof } from '../kit/roof.js';
import { wall, frame } from '../kit/halls.js';
import { clock } from '../../play/online/clock.js';
import { beside, byRail, END, track } from './track.js';
import { show } from './train.js';
const CREAM = 0xe8dcb4,
  BROWN = 0x6a3a22,
  TOP = 0.92; // of the platform over the rails' foot // prettier-ignore
/** what lies between and beside the rails; the rails themselves too where js/th/transit has none */
export function tracks(P, ground) {
  const rails = (g, a, b) => {
    for (const e of [-0.53, 0.53]) {
      const N = Math.max(1, Math.round((b - a) / 5)), line = Array.from({ length: N + 1 }, (_, i) => { const [x, , z] = beside(a + ((b - a) * i) / N, -1, 0, 0, e); return [x, z]; }); // prettier-ignore
      for (let i = 0; i < N; i++) g.ink('steel', 0x9a948c, { age: 0.35 }).beam([line[i][0], 0.05, line[i][1]], [line[i + 1][0], 0.05, line[i + 1][1]], 0.065, 0.1); // prettier-ignore
    }
  };
  P.part('track', { near: 90, close: 0, solid: 'floor' }, (g) => {
    ground(g);
    if (P.flat) rails(g, END, 180);
    else rails(g, END, S_LAST);
    // gravel trodden hard: between the rails nearly as high as the sleepers, outside them in a low bank that hides most of their ends
    const N = 80, any = (i, k) => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); }; // prettier-ignore
    const at = (i, lz, y) => { const [x, , z] = beside(END - 2 + (i * 240) / N, -1, 0, 0, lz); return [x, y, z]; }; // prettier-ignore
    g.ink('gravel', 0x8a8070, { age: 0.8 });
    for (let i = 0; i < N; i++) {
      const wide = (k) => { const u = END - 2 + (k * 240) / N; return (u < -72 || u > 86 ? 1.5 : 1.12) + 0.2 * any(k, 1); }; // prettier-ignore
      const top = (k, s) => 0.052 + 0.016 * any(k, 2 + s);
      g.quad(at(i, 0.5, 0.036), at(i + 1, 0.5, 0.036), at(i + 1, -0.5, 0.036), at(i, -0.5, 0.036), { E: false });
      for (const s of [1, -1]) {
        const q = [at(i, s * 0.5, 0.036), at(i + 1, s * 0.5, 0.036), at(i + 1, s * 0.84, top(i + 1, s)), at(i, s * 0.84, top(i, s)), at(i + 1, s * wide(i + 1), 0.012), at(i, s * wide(i), 0.012)]; // prettier-ignore
        s < 0 ? g.quad(q[0], q[1], q[2], q[3], { E: false }).quad(q[3], q[2], q[4], q[5], { E: false }) : g.quad(q[1], q[0], q[3], q[2], { E: false }).quad(q[2], q[3], q[5], q[4], { E: false }); // prettier-ignore
      }
    }
    if (g.fine)
      for (let u = END + 0.6; u < 130; u += 0.66) {
        const [x, , z] = beside(u, -1);
        g.ink('teak', (u * 3.7) % 1 < 0.4 ? 0x5c5248 : 0x4c4035, { age: 0.9 }).at(x, -0.05, z, track(u)[2] + ((u * 7.3) % 1) * 3 - 1.5, 1, (g) => g.box(0, 0, 0, 0.22, 0.094 + 0.008 * any(u, 5), 1.9)); // prettier-ignore
      }
    // the buffer: two bent rails and a beam in red and white
    byRail(g, END + 1.2, -1, (g) => {
      g.turn(90);
      g.ink('metal', 0x4a4440, { age: 0.6 }).both((g) => g.beam([0.53, 0, -1.6], [0.53, 1.0, 0], 0.09, 0.12).box(0.53, 0, 0, 0.12, 1.1, 0.12)); // prettier-ignore
      for (let i = 0; i < 5; i++) g.ink('paint', i & 1 ? 0xe8e4d8 : 0xb8281c, { age: 0.4 }).box((i - 2) * 0.42, 0.78, 0.12, 0.42, 0.34, 0.16, { under: true }); // prettier-ignore
    });
  });
}
const S_LAST = -110; // u where the rails of js/th/transit end
export function station(P) {
  const deck = (g, a, b, side, wide) => {
    const n = Math.max(1, Math.round((b - a) / 11));
    for (let i = 0; i < n; i++) {
      const u = a + ((i + 0.5) * (b - a)) / n, l = (b - a) / n + 0.06; // prettier-ignore
      byRail(g, u, side, (g) => {
        g.ink('concrete', 0xb4ac9c, { age: 0.45 }).box(0, 0, -1.56 - wide / 2, l, TOP, wide);
        g.ink('paint', 0xe0b428, { age: 0.4 }).quad([-l / 2, TOP + 0.006, -1.98], [l / 2, TOP + 0.006, -1.98], [l / 2, TOP + 0.006, -2.1], [-l / 2, TOP + 0.006, -2.1], { E: false }); // prettier-ignore
      });
    }
  };
  P.part('platforms', { near: 160, close: 10 }, (g) => {
    canopy(g, -131, -78, -1, 6.4, -5.2);
    canopy(g, -98, -77, 1, 4.6, -3.7);
    deck(g, -139, -76, -1, 7.6);
    deck(g, -119, -76, 1, 4.2);
    // a ramp at the town's end of each
    for (const [side, w] of [[-1, 7.6], [1, 4.2]]) // prettier-ignore
      byRail(g, -76, side, (g) => g.ink('concrete', 0xb4ac9c, { age: 0.5 }).at(0, 0, -1.56 - w / 2, 0, 1, (g) => { const e = side < 0 ? 5 : -5, y = TOP; g.quad([0, y, w / 2], [e, 0, w / 2], [e, 0, -w / 2], [0, y, -w / 2].map((v) => v), { E: false }); if (side < 0) g.tri([0, 0, w / 2], [e, 0, w / 2], [0, y, w / 2]).tri([e, 0, -w / 2], [0, 0, -w / 2], [0, y, -w / 2]); else g.tri([e, 0, w / 2], [0, 0, w / 2], [0, y, w / 2]).tri([0, 0, -w / 2], [e, 0, -w / 2], [0, y, -w / 2]); })); // prettier-ignore
  });
  // roofs over the platforms, on posts with braces
  const canopy = (g, a, b, side, wide, mid) => {
    const n = Math.round((b - a) / 5.2);
    byRail(g, (a + b) / 2, side, (g) => {
      const l = b - a;
      g.push().move(0, TOP, mid);
      for (let i = 0; i <= n; i++) {
        const x = -l / 2 + 0.5 + ((l - 1) * i) / n;
        g.ink('paint', BROWN, { age: 0.4 }).box(x, 0, 0, 0.17, 3.5, 0.17);
        if (g.fine) for (const e of [-1, 1]) g.beam([x, 2.6, 0], [x, 3.45, e * wide * 0.3], 0.09, 0.09).beam([x, 3.5, 0], [x, 3.42, e * wide * 0.48], 0.09, 0.12); // prettier-ignore
      }
      g.turn(90);
      roof(g, {
        style: 'plain',
        mat: 'iron',
        field: 0x9a4a32,
        gable: null,
        w: wide,
        l: l + 0.6,
        y: 3.45,
        h: wide * 0.2,
        laps: 1,
      });
      g.pop();
    });
  };
  for (const [a, b, side, wide, mid] of [
    [-131, -78, -1, 6.4, -5.2],
    [-98, -77, 1, 4.6, -3.7],
  ]) {
    // prettier-ignore
    const [x, , z, turn] = beside((a + b) / 2, side, 0, 0, mid);
    P.roof(x, z, turn + 90, wide, b - a, TOP + 3.45);
  }
  // the house: a hall to wait in, open to the platform, and the office with its two windows
  P.part('station', { near: 150, close: 10 }, function* (g) {
    things(g);
    yield;
    byRail(g, -115, -1, (g) => {
      const W = 24, D = 7.2, H = 3.5; // prettier-ignore
      g.push().move(0, 0, -13.2);
      g.ink('concrete', 0xa8a090, { age: 0.4 }).box(0, 0, 0, W + 1.6, TOP, D + 1.4);
      g.move(0, TOP, 0);
      const T = { mat: 'paint', colour: CREAM, o: { age: 0.35 }, inside: ['paint', 0xdce4d0, { age: 0.2 }] },
        door = (x, w = 1.5) => ({ x, y: 0, w, h: 2.5 }), win = (x, w = 1.3) => ({ x, y: 1, w, h: 1.5 }), t = 0.16; // prettier-ignore
      const face = (z, turn, l, holes) => g.at(turn % 180 ? z : 0, 0, turn % 180 ? 0 : z, turn, 1, (g) => { wall(g, l, H, t, holes, T); for (const h of holes) if (h.w < 3) g.at(h.x, h.y, 0, 0, 1, (g) => frame(g, h.w, h.h, { crown: 'plain', leaves: h.y ? 'ajar' : 'open', t })); }); // prettier-ignore
      face(D / 2, 0, W, [{ x: -7, y: 0, w: 6.4, h: 2.7 }, win(-0.9, 1), win(1.2, 1), door(3.6), win(6.2), win(8.2), door(10.4, 1.3)]); // prettier-ignore
      face(-D / 2, 180, W, [{ x: 7, y: 0, w: 6.4, h: 2.7 }, win(-3.6), win(-6), win(-8.4)]); // prettier-ignore
      face(W / 2, 90, D, [win(-1.6), win(1.6)]); // prettier-ignore
      face(-W / 2, -90, D, [win(-1.6), win(1.6)]); // prettier-ignore
      // brown boards at the foot, a rail along the middle
      if (g.fine) for (const [z, a, l] of [[D / 2, 0, W], [-D / 2, 180, W]]) g.at(0, 0, z, a, 1, (g) => g.ink('paint', BROWN, { age: 0.4 }).box(0, H - 0.3, 0.02, l, 0.12, 0.06, { under: true })); // prettier-ignore
      g.ink('paint', CREAM, { age: 0.3 }).box(-2.2, 0, 0, 0.14, H, D - 0.3); // between hall and office
      g.push().turn(90);
      roof(g, { style: 'plain', mat: 'tile', field: 0x9a4a30, gable: 'teak', w: D + 2.6, l: W + 1.8, y: H - 0.35, h: 2.5, laps: 1, age: 0.45 }); // prettier-ignore
      g.pop();
      // the hall: benches, a clock, a board of fares
      if (g.fine) {
        g.ink('terrazzo', 0xb8a890, { age: 0.3 }).box(-7, 0, 0, 9.3, 0.02, D - 0.35);
        for (const x of [-10, -7.6, -5]) for (const z of [-1.4, 0.6]) g.at(x, 0, z, 0, 1, (g) => bench(g, 1.9, 'teak', 0x7a4a2a)); // prettier-ignore
        g.at(-2.28, 1.4, 0.6, -90, 1, (g) => { P.sign(g, ['แม่กลอง — บ้านแหลม', 'ออกทุก ๒๐ นาที'], 1.7, 1, { back: 0x1f3a2e, ink: 0xf0ecd8 }); }); // prettier-ignore
        g.at(-2.28, 2.75, -1.6, -90, 1, (g) => g.ink('paint', 0x3a2418).push().tilt(90).round([[0.3, 0], [0.3, 0.08], [0.26, 0.09]], 20).ink('plain', 0xf4f0e4).round([[0.26, 0.07], [0, 0.072]], 18).pop()); // prettier-ignore
      }
      g.pop();
    });
    yield;
  });
  function things(g) {
    if (!g.fine) return;
    // the name of the place, twice, as all along the line: white boards, black letters
    for (const [u, side, z] of [
      [-134, -1, -6.6],
      [-84, -1, -7.6],
      [-101, 1, -5],
    ])
      // prettier-ignore
      byRail(g, u, side, (g) =>
        g.at(0, TOP, z, 0, 1, (g) => {
          g.ink('concrete', 0xe8e4d8, { age: 0.3 }).both((g) => g.box(1.35, 0, 0, 0.16, 1.9, 0.16));
          P.sign(g.move(0, 0.95, 0), ['แม่กลอง', 'MAE KLONG'], 2.6, 0.95, { back: 0xf6f4ec, ink: 0x14120e });
        }),
      );
    byRail(g, -108, -1, (g) => {
      g.at(6.4, TOP + 2.7, -9.3, 0, 1, (g) => { g.ink('metal', 0x3a3a38).beam([0, 0.02, -0.3], [0, 0.02, 0.16], 0.04, 0.05); bell(g, 0.42); }); // prettier-ignore
      for (const x of [-16, -8, 0, 8, 16, 24]) g.at(x, TOP, -5.2 + 1.05, 0, 1, (g) => bench(g, 1.8, 'teak', 0x7a4a2a)).at(x, TOP, -5.2 - 1.05, 180, 1, (g) => bench(g, 1.8, 'teak', 0x7a4a2a)); // prettier-ignore
      for (const x of [-21, -12.6, 12.4, 28]) g.at(x, TOP, -8.2, 0, 1, (g) => pot(g, 0.6));
    });
    // stops before the road, and what they say
    for (const [u, side] of [
      [-60.5, -1],
      [-73.5, 1],
    ])
      // prettier-ignore
      byRail(g, u, side, (g) =>
        g.at(0, 0, -3.1, side < 0 ? 90 : 90, 1, (g) => {
          g.ink('metal', 0xe8e4d8, { age: 0.3 }).tube([[0, 0, 0, 0.05], [0, 3.1, 0, 0.05]], 8); // prettier-ignore
          for (const a of [45, -45]) g.ink('paint', 0xf0ece0, { age: 0.2 }).at(0, 2.7, 0.06, 0, 1, (g) => g.roll(a).box(0, -0.62, 0, 0.17, 1.24, 0.02, { under: true })); // prettier-ignore
          P.sign(g.move(0, 1.75, 0.06), ['ระวังรถไฟ'], 0.95, 0.32, { back: 0xf0c828, ink: 0x14120e, thick: 0.02 });
        }),
      );
  }
  for (const u of [-128, -114, -100, -86]) { const [x, y, z] = beside(u, -1, 0, 3.6, -5); P.lamp(x, y, z, 0.35, 0xffe2b8, { spark: false }); } // prettier-ignore
  { const [x, y, z] = beside(-88, 1, 0, 3.6, -3.7); P.lamp(x, y, z, 0.3, 0xffe2b8, { spark: false }); const q = beside(-122, -1, 0, 3.4, -13); P.lamp(q[0], q[1], q[2], 0.35, 0xffe2b8, { spark: false }); } // prettier-ignore
  const sit = (u, lz, t) => { const [x, , z, a] = beside(u, -1, 0, 0, lz); return [x, TOP + 0.46, z, a + t]; }; // prettier-ignore
  P.seat([sit(-124, -4.1, 0), sit(-123.6, -6.3, 180), sit(-116.2, -4.1, 0), sit(-108, -6.3, 180), sit(-107.6, -4.1, 0), sit(-100.3, -4.1, 0), sit(-92, -6.2, 180)]); // prettier-ignore
  for (const [u, side, lz, n] of [[-120, -1, -3.4, 3], [-104, -1, -3.6, 4], [-90, -1, -4.2, 4], [-88, 1, -3.2, 3]]) { const [x, , z] = beside(u, side, 0, 0, lz); P.crowd(x, z, n, 1.6, { y: TOP }); } // prettier-ignore
  { const p = (u, lz) => { const [x, , z] = beside(u, -1, 0, 0, lz); return [x, u > -75 ? 0.05 : TOP, z]; }; P.walk([p(-68, -3), p(-74, -3.4), p(-90, -3.2), p(-110, -3.2), p(-130, -3.4)], { width: 1, perMetre: 0.08 }); } // prettier-ignore
  P.point({ id: 'station', name: 'Mae Klong station', local: 'สถานีรถไฟแม่กลอง', x: -106, z: -6, r: 6, kind: 'station', about: 'The end of a line of 34 kilometres that comes from Ban Laem, on the far bank of the Tha Chin river.' }); // prettier-ignore
}
/** for the viewer only: a plain train where the real one would be */
export function dummy(P) {
  P.moves('train', { at: [0, 0, 0], far: 600 }, (g) => { for (const x of [-21, 0, 21]) { g.ink('paint', 0xc8842a).box(x, 0.5, 0, 20.4, 1.1, 2.8, { under: true }).ink('paint', 0xe8dcb4).box(x, 1.6, 0, 20.4, 1.0, 2.8).ink('paint', 0xc8842a).box(x, 2.6, 0, 20.4, 0.5, 2.8).ink('metal', 0x8a8c88).box(x, 3.1, 0, 20.4, 0.5, 2.6, { top: [1, 0.6] }); g.ink('glass', 0x2a3a40); for (let i = -4; i <= 4; i++) for (const e of [-1, 1]) g.box(x + i * 2.1, 1.65, e * 1.4, 1.4, 0.85, 0.04); } }, (o) => { const [p, q] = show(clock.time()), u = (p + q) / 2, [x, z, r] = track(u); o.position.set(x, 0, z); o.rotation.y = (r * Math.PI) / 180; }); // prettier-ignore
}
