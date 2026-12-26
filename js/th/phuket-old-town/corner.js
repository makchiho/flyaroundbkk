// The two buildings at the crossing of Phang Nga Road and Phuket Road: the old bank with its rounded corner, and across the road the old
// police station whose clock tower wears a roof like a police helmet. Plans from the open map; storeys, bays and mouldings worked out from them.
import { dial } from '../kit/town.js';
import { swell, area } from '../kit/mesh.js';
import { polygon, square } from '../kit/outline.js';
const { hypot, atan2, PI, round, max, min, cos, sin } = Math;
const centre = (P) => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
/** calls f(g, length, i) for every side of a plan, standing in its middle and looking out */
export function sides(g, plan, f) {
  const n = plan.length,
    s = area(plan) > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [plan[i], plan[(i + 1) % n]], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (s * (b[1] - a[1])) / l, nz = (-s * (b[0] - a[0])) / l; // prettier-ignore
    g.push()
      .move((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)
      .turn((atan2(nx, nz) * 180) / PI);
    f(g, l, i);
    g.pop();
  }
}
/** a hipped roof over any plan, up to a ridge from A to B */
export function hip(g, plan, y, h, A, B) {
  const d = [B[0] - A[0], B[1] - A[1]], l2 = d[0] ** 2 + d[1] ** 2 || 1, n = plan.length, up = (p) => { const t = max(0, min(1, ((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1]) / l2)); return [A[0] + d[0] * t, y + h, A[1] + d[1] * t]; }; // prettier-ignore
  const P = area(plan) > 0 ? [...plan].reverse() : plan;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], c = up(b), e = up(a), p = [a[0], y, a[1]], q = [b[0], y, b[1]]; // prettier-ignore
    if (hypot(c[0] - e[0], c[2] - e[2]) < 0.05) g.tri(p, q, c);
    else g.quad(p, q, c, e);
  }
}
const arc = (x, y, a, r, n) => Array.from({ length: n + 1 }, (_, i) => [x - a * cos((i / n) * PI), y + r * sin((i / n) * PI)]); // prettier-ignore
// one storey of a street front: n arches in a wall l long and h high; low: they stand open to the ground, else windows with louvres over balusters
function bays(g, l, h, n, { low, colour, trim, shutter, t = 0.45 }) {
  const b = l / n, a = b * (low ? 0.36 : 0.27), spring = low ? h - a - 0.75 : h - a - 0.95, foot = low ? 0 : 0.95; // prettier-ignore
  const wall = () => g.ink('paint', colour, { age: 0.3, glow: 0.8 }), white = () => g.ink('paint', trim, { age: 0.2, glow: 0.9 }); // prettier-ignore
  if (!g.fine) {
    wall().quad([-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [-l / 2, h, 0]);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * b - l / 2;
      g.ink(low ? 'room' : 'teak', low ? 0x4a3a2c : shutter, { seed: i * 0.17 }).plate([[x - a, foot], [x + a, foot], ...arc(x, spring, a, a, 4).reverse()], 0.03, 0); // prettier-ignore
    }
    white().box(0, h - 0.12, 0, l, 0.24, 0.5, { no: 'zxX' });
    return;
  }
  const holes = [], out = [[-l / 2, 0]], k = g.sides(12, 5); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * b - l / 2, A = arc(x, spring, a, a, k); // prettier-ignore
    if (low) out.push([x - a, 0], ...A, [x + a, 0]);
    else holes.push([[x + a, foot], [x - a, foot], ...A]);
  }
  out.push([l / 2, 0], [l / 2, h], [-l / 2, h]);
  wall().plate(out, -t / 2, t, { holes });
  g.solid(false);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * b - l / 2;
    white();
    const A = arc(x, spring, a, a, k),
      B = arc(x, spring, a + 0.17, a + 0.17, k);
    for (let j = 0; j < k; j++) g.quad([...A[j], 0.06], [...A[j + 1], 0.06], [...B[j + 1], 0.06], [...B[j], 0.06], { E: false }).quad([...B[j], 0.06], [...B[j + 1], 0.06], [...B[j + 1], 0], [...B[j], 0], { E: false }); // prettier-ignore
    g.box(x, spring + a - 0.05, 0, 0.22, 0.4, 0.22, { no: 'z', under: true, top: [1.4, 1] });
    g.both((g) => g.box((x * 1 + a + 0.09) * 1, spring - 0.14, 0, 0.3, 0.14, 0.16, { no: 'z', under: true })).box(x - a - 0.09, spring - 0.14, 0, 0.3, 0.14, 0.16, { no: 'z', under: true }).box(x + a + 0.09, spring - 0.14, 0, 0.3, 0.14, 0.16, { no: 'z', under: true }); // prettier-ignore
    if (!low) {
      // leaves with louvres, a pane like a fan over them, a rail of balusters before them
      g.ink('teak', shutter, { age: 0.3, q: 1, glow: 0.6 }).both((g) => g).box(x - a / 2, foot, -0.2, a - 0.02, spring - foot, 0.05, { no: 'z' }).box(x + a / 2, foot, -0.2, a - 0.02, spring - foot, 0.05, { no: 'z' }); // prettier-ignore
      g.ink('glass', 0x5a7078, { p: 0.9, seed: (i * 0.23) % 1 }).plate(
        [[x - a, spring], [x + a, spring], ...[...A].reverse()],
        -0.2,
        0,
      );
      white().box(x, foot - 0.12, 0, a * 2 + 0.36, 0.12, 0.24, { no: 'z', under: true });
      g.ink('room', 0x3a4a40).quad([x - a, 0.26, 0.012], [x + a, 0.26, 0.012], [x + a, 0.82, 0.012], [x - a, 0.82, 0.012]);
      g.ink('glaze', 0x2f7a5a, { age: 0.2, glow: 0.6 });
      const m = round((a * 2) / 0.2);
      for (let j = 0; j < m; j++) { const X = x + ((j + 0.5) / m - 0.5) * a * 2; g.close ? g.at(X, 0.27, 0.03, 0, 1, (g) => g.round([[0.05, 0], [0.035, 0.07], [0.07, 0.2], [0.03, 0.42], [0.055, 0.54]], 8)) : g.quad([X - 0.05, 0.27, 0.04], [X + 0.05, 0.27, 0.04], [X + 0.04, 0.8, 0.04], [X - 0.04, 0.8, 0.04], { E: false }); } // prettier-ignore
    }
  }
  // pilasters between the bays
  white();
  for (let i = 0; i <= n; i++) {
    const x = min(l / 2 - 0.18, max(-l / 2 + 0.18, i * b - l / 2));
    g.box(x, 0, 0, 0.36, h - 0.3, 0.16, { no: 'z' }).box(x, 0, 0, 0.46, 0.4, 0.26, { no: 'z' }).box(x, h - 0.62, 0, 0.5, 0.32, 0.28, { no: 'z', under: true, top: [1.15, 1.2] }); // prettier-ignore
  }
  g.solid(true);
}
const CORNICE = [[0, 0], [0.08, 0.04], [0.08, 0.16], [0.24, 0.26], [0.24, 0.34], [0.5, 0.44], [0.5, 0.58], [0, 0.62]]; // prettier-ignore
// a storeyed block over a plan: street(i): is side i a street front; way: depth of the covered way behind the arches
function block(
  g,
  plan,
  { h1 = 5, h2 = 4.6, bay = 3.1, street, colour, trim, shutter, way = 2.6, roof = 0xa8553a, ridge, rise = 4.2 },
) {
  const o = { colour, trim, shutter }, ring = area(plan) > 0 ? [...plan].reverse() : plan; // prettier-ignore
  sides(g, plan, (g, l, i) => {
    const n = max(1, round(l / bay));
    if (street(i)) {
      bays(g, l, h1, n, { ...o, low: true });
      g.push().move(0, h1, 0), bays(g, l, h2, n, o), g.pop(); // prettier-ignore
    } else {
      g.ink('paint', colour, { age: 0.45, glow: 0.3 }).quad(
        [-l / 2, 0, 0],
        [l / 2, 0, 0],
        [l / 2, h1 + h2, 0],
        [-l / 2, h1 + h2, 0],
      );
      for (let k = 0; k < n; k++) for (const y of [1.2, h1 + 1]) g.ink('teak', shutter, { q: 1, age: 0.3 }).box((k + 0.5) * (l / n) - l / 2, y, 0, 1.2, 2.1, 0.1, { no: 'z' }); // prettier-ignore
    }
  });
  // the inner wall of the covered way, floor and ceiling
  const inner = swell(plan, -way);
  if (g.fine) {
    g.ink('tiles', 0xa8543c, { age: 0.3 }).flat(plan, 0.12);
    g.ink('paint', 0xe8e0cc, { age: 0.3, glow: 0.4 }).flat(swell(plan, -0.4), h1 - 0.3, { down: true, ao: 0.5 });
    sides(g, inner, (g, l) => {
      g.ink('paint', colour, { age: 0.2, glow: 0.6 }).quad([-l / 2, 0.12, 0], [l / 2, 0.12, 0], [l / 2, h1 - 0.3, 0], [-l / 2, h1 - 0.3, 0], { ao: 0.7 }); // prettier-ignore
      const n = round(l / 3.6);
      for (let k = 0; k < n; k++) {
        const x = (k + 0.5) * (l / n) - l / 2;
        g.ink('teak', shutter, { age: 0.3 }).box(x, 0.12, 0, 1.5, 2.9, 0.1, { no: 'z' }).ink('paint', trim).box(x, 3.02, 0, 1.8, 0.16, 0.2, { no: 'z', under: true }); // prettier-ignore
      }
    });
  } else g.ink('room', 0x4a3a2c).flat(plan, 0.1);
  g.solid(false).ink('paint', trim, { age: 0.25, glow: 0.8 });
  // the way round is taken so that the mouldings stand out
  const L = [...ring].reverse().map(([x, z]) => [x, 0, z]);
  for (const [y, k] of [[h1 - 0.12, 0.6], [h1 + h2 - 0.3, 1]]) g.sweep(CORNICE.map(([a, b]) => [a * k, b * k]), L.map(([x, , z]) => [x, y, z]), { closed: true }); // prettier-ignore
  g.solid(true).ink('pantile', roof, { age: 0.4 });
  const e = swell(plan, 0.75), [A, B] = ridge; // prettier-ignore
  hip(g, e, h1 + h2 + 0.22, rise, A, B);
  g.ink('teak', 0x6a4a34).flat(e, h1 + h2 + 0.21, { down: true, ao: 0.5 });
  if (g.fine) for (const p of e) { const d = [B[0] - A[0], B[1] - A[1]], t = max(0, min(1, ((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); g.ink('pantile', roof, { age: 0.7 }).beam([p[0], h1 + h2 + 0.27, p[1]], [A[0] + d[0] * t, h1 + h2 + 0.27 + rise, A[1] + d[1] * t], 0.26, 0.16); } // prettier-ignore
}
// ---- the bank ----
export const BANK = [[175.3, 128.6], [153.8, 128.4], [153.0, 148.7], [168.6, 149.3], [172.5, 148.3], [174.8, 146.3]]; // prettier-ignore
export function bank(g) {
  // fronts on both roads and round the corner; its back and the side to the neighbour are plain
  block(g, BANK, { street: (i) => i >= 2, colour: 0xf0dfae, trim: 0xfaf6ea, shutter: 0x4a6a5a, ridge: [[161, 136], [168, 139]], bay: 3.0, h1: 5.2, h2: 4.7 }); // prettier-ignore
}
// ---- the police station ----
export const STATION = [[164.0, 161.1], [164.2, 175.3], [177.1, 175.2], [177.1, 168.2], [169.5, 161.1]]; // prettier-ignore
export function station(g) {
  const Y = 0xeccf86, T = 0xfbf7ec, S = 0x5a3a28; // prettier-ignore
  block(g, STATION, { street: (i) => i !== 0 && i !== 1, colour: Y, trim: T, shutter: S, ridge: [[168.5, 169], [170.5, 171]], bay: 2.8, h1: 4.9, h2: 4.4, rise: 3.4 }); // prettier-ignore
}
/** the clock tower on the cut corner of the station, looking to the crossing */
export function tower(g) {
  const Y = 0xeccf86, T = 0xfbf7ec, S = 0x5a3a28, w = 5.0; // prettier-ignore
  g.push().move(173.2, 0, 164.75).turn(133);
  const o = { colour: Y, trim: T, shutter: S },
    stage = (y, w, h, f) => {
      g.push().move(0, y, 0);
      f ? sides(g, square(w), f) : 0;
      g.solid(false).ink('paint', T, { age: 0.25, glow: 0.9 }).push().move(0, h - 0.2, 0); // prettier-ignore
      g.courses(square(w), [[0, 0], [0.1, 0.06], [0.1, 0.16], [0.34, 0.3], [0.34, 0.42], [-0.1, 0.44]]).pop().solid(true).pop(); // prettier-ignore
    };
  stage(0, w, 5.1, (g, l) => bays(g, l, 5.1, 1, { ...o, low: true, t: 0.5 }));
  if (g.fine) g.ink('tiles', 0xa8543c, { age: 0.3 }).flat(square(w - 0.6), 0.14).ink('paint', 0xe8e0cc).flat(square(w - 0.6), 4.8, { down: true }); // prettier-ignore
  stage(5.1, w, 4.6, (g, l) => bays(g, l, 4.6, 2, o));
  stage(9.7, w - 0.5, 3.7, (g, l) => bays(g, l, 3.7, 2, o));
  // the clock storey: a dial to each side under a hood
  const h = 3.3, W = w - 0.9; // prettier-ignore
  stage(13.4, W, h, (g, l) => {
    g.ink('paint', Y, { age: 0.3, glow: 0.9 }).quad([-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [-l / 2, h, 0]);
    g.at(0, h * 0.5, 0.06, 0, 1, (g) => dial(g, 2.1, { hour: 10.1, back: 0xf8f4e8 }));
    if (!g.fine) return;
    g.ink('paint', T, { age: 0.2, glow: 0.9 });
    g.both((g) => g.box(l / 2 - 0.2, 0, 0, 0.4, h - 0.2, 0.14, { no: 'z' }));
    const k = g.sides(14, 6), A = arc(0, h * 0.5, 1.28, 1.28, k), B = arc(0, h * 0.5, 1.45, 1.45, k); // prettier-ignore
    for (let j = 0; j < k; j++) g.quad([...A[j], 0.16], [...A[j + 1], 0.16], [...B[j + 1], 0.16], [...B[j], 0.16], { E: false }).quad([...B[j], 0.16], [...B[j + 1], 0.16], [...B[j + 1], 0], [...B[j], 0], { E: false }); // prettier-ignore
  });
  // the helmet: a brim that comes down a little, a high crown with ribs, a button and a spike
  const y = 13.4 + h + 0.25;
  g.ink('paint', 0x8a8f8c, { age: 0.35, glow: 0.6 }).push().move(0, y, 0);
  g.round([[3.05, -0.12], [3.1, 0.0], [2.75, 0.22], [2.3, 0.5], [2.22, 0.72], [2.18, 0.76], [2.05, 1.35], [1.72, 1.95], [1.2, 2.42], [0.6, 2.68], [0.24, 2.74], [0.22, 2.9], [0.1, 3.0], [0.05, 3.5], [0, 4.1]], 24); // prettier-ignore
  g.ink('paint', T, { age: 0.3, glow: 0.8 }).round(
    [
      [2.3, 0.5],
      [2.34, 0.52],
      [2.3, 0.74],
      [2.2, 0.76],
    ],
    24,
  );
  if (g.fine) for (let i = 0; i < 8; i++) g.at(0, 0, 0, i * 45, 1, (g) => g.ink('paint', 0x7a7f7c, { age: 0.3, glow: 0.6 }).tube([[0, 0.76, 2.2, 0.05], [0, 1.35, 2.07, 0.05], [0, 1.95, 1.74, 0.045], [0, 2.42, 1.22, 0.04], [0, 2.7, 0.5, 0.03]], 5, { smooth: 2 })); // prettier-ignore
  g.pop().pop();
}
void [centre, polygon, sin];
