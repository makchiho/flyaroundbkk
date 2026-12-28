// Hats and bags of the painted crowd (drawn.js): fitted to each figure's own body, all of them in one draw.
//   const X = new Extras();  X.fit(figure's index, corners, skeleton)  once;  X.begin();  X.wear(k, 'cap', rows, at, place, colour);  X.end();
import { Shape } from './shapes.js';
import { Things } from './things.js';

const { abs, cos, hypot, max, min, sin, PI } = Math,
  ANY = [255, 255, 255, 255], // takes the colour of whoever wears it
  BAND = [92, 62, 38, 0],
  SKULL = [0.1, 0.097, 0.098]; // what the hair is pressed into under a hat, half its size, lower than the lowest crown; drawn.js does it
/** where a hat sits on each figure (model.js): height of its band and how far before the axis, in a body of 1.72 m */
export const HEADS = { shirt: [1.622, -0.022], blossom: [1.622, -0.022], office: [1.63, 0.018], uncle: [1.643, -0.006], blouse: [1.622, -0.006], athlete: [1.618, -0.014], granny: [1.61, -0.026] }; // prettier-ignore
export const PRESS = `const vec3 SKULL = vec3(${SKULL.join(', ')});
vec3 pressed(vec3 p, vec2 at) { vec3 c = vec3(0., at.x, at.y), q = (p - c) / SKULL; float l = length(q); return p.y > at.x && l > 1. ? c + q / l * SKULL : p; }`;
// rows from the crown down: [how wide (1 = the skull), height over the band, brim: metres outward]; peak: how far it stands out in front
const HATS = {
  cap: { rows: [[0.02, 0.107], [0.45, 0.103], [0.76, 0.088], [0.96, 0.056], [1.04, 0.022], [1.05, -0.004], [1.02, -0.008]], peak: 0.088 },
  backcap: { rows: [[0.02, 0.107], [0.45, 0.103], [0.76, 0.088], [0.96, 0.056], [1.04, 0.022], [1.05, -0.004], [1.02, -0.008]], peak: 0.088, back: true },
  kapiyoh: { rows: [[0.02, 0.112], [0.6, 0.11], [0.86, 0.102], [0.97, 0.082], [1.02, 0.03], [1.04, 0.0], [1.02, -0.004]] },
  bucket: { rows: [[0.02, 0.108], [0.68, 0.106], [0.86, 0.096], [1.0, 0.03], [1.04, 0.008], [1.06, -0.02, 0.04], [1.06, -0.024, 0.039], [1.04, 0]] },
  sun: { rows: [[0.02, 0.112], [0.6, 0.11], [0.84, 0.098], [1.0, 0.044], [1.05, 0.016], [1.06, 0.006, 0.05], [1.06, -0.01, 0.1], [1.06, -0.014, 0.099], [1.04, 0.008]], band: 3 },
  ngob: { rows: [[0.02, 0.172], [0.62, 0.168], [0.82, 0.156], [1.1, 0.105], [1.2, 0.075, 0.03], [1.2, 0.045, 0.085], [1.2, 0.022, 0.12], [1.2, 0.016, 0.118], [1.2, 0.07, 0.02]] },
  hardhat: { rows: [[0.02, 0.128], [0.4, 0.124], [0.75, 0.108], [1.0, 0.068], [1.1, 0.018], [1.1, 0.01, 0.014], [1.1, 0.006, 0.013], [1.06, 0.008]], peak: 0.035 },
}; // prettier-ignore
function hat({ rows, peak = 0, band = -1, back = false }) {
  const s = new Shape(),
    n = 20,
    spot = ([wide, y, out = 0], i) => {
      const a = (i / n) * 2 * PI,
        front = max(0, cos(a)) ** 1.5;
      return [sin(a) * (SKULL[0] * wide + out), y, cos(a) * (SKULL[2] * wide + out), front];
    },
    first = s.pos.length / 3;
  rows.forEach((r, k) => {
    for (let i = 0; i <= n; i++) {
      const p = spot(r, i),
        q = spot(rows[max(k - 1, 0)], i),
        o = spot(rows[min(k + 1, rows.length - 1)], i),
        dy = q[1] - o[1],
        dr = hypot(o[0], o[2]) - hypot(q[0], q[2]),
        l = hypot(p[0], p[2]) || 1;
      s.dot(p, [(p[0] / l) * dy, k ? dr : 1, (p[2] / l) * dy], k === band ? BAND : ANY);
    }
  });
  for (let k = 0; k < rows.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = first + k * (n + 1) + i,
        b = a + n + 1;
      s.index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  if (peak) {
    // a tongue in front, bent down at its sides; or over the neck
    const m = 10,
      to = back ? -1 : 1,
      at = s.pos.length / 3;
    for (let j = 0; j <= 3; j++)
      for (let i = 0; i <= m; i++) {
        const a = (i / m - 0.5) * 2 * 1.15,
          out = (j / 3) * peak * cos(a * 1.25) ** 0.7;
        s.dot(
          [to * sin(a) * (0.106 + out * 0.6), 0.012 - (j / 3) * 0.012 - a * a * 0.012, to * (cos(a) * 0.138 + out)],
          [0, 1, 0.25 * to],
          ANY,
        );
      }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < m; i++) {
        const a = at + j * (m + 1) + i;
        s.index.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
      }
  }
  return s;
}

/** the trunk of a body as a bag feels it: how far it reaches at a height, in front (1) or behind (-1) */
function trunk({ position, bones, shares }, B, names) {
  const own = names.map((n) => /^(hips|spine\d|chest|clav)/.test(n)),
    at = [];
  for (let i = 0; i < position.length / 3; i++) {
    let much = 0;
    for (let k = 0; k < 4; k++) if (own[bones[i * 4 + k]]) much += shares[i * 4 + k];
    if (much > 150 || (much > 0.6 && much <= 1.01))
      at.push([position[i * 3] / B.k, position[i * 3 + 1] / B.k, position[i * 3 + 2] / B.k]);
  }
  return (x, y, side) => {
    let z = null;
    for (const r of [0.035, 0.06, 0.1]) {
      for (const p of at) if (abs(p[0] - x) < r && abs(p[1] - y) < r) z = z === null ? p[2] * side : max(z, p[2] * side);
      if (z !== null) break;
    }
    return (z ?? 0.1) * side;
  };
}
/** a flat strap through points, lying with its breadth along `wide` */
function strap(s, line, breadth) {
  const at = s.pos.length / 3;
  line.forEach(([x, y, z], i) => {
    const a = line[max(0, i - 1)],
      b = line[min(line.length - 1, i + 1)],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      n = [x * 0.5, y > 1.38 ? 0.8 : 0, z],
      w = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]],
      l = hypot(...w) || 1;
    for (const e of [-1, 1])
      s.dot([x + (w[0] / l) * breadth * e, y + (w[1] / l) * breadth * e, z + (w[2] / l) * breadth * e], n, ANY);
  });
  for (let i = 0; i < line.length - 1; i++) s.index.push(at + i * 2, at + i * 2 + 1, at + i * 2 + 2, at + i * 2 + 1, at + i * 2 + 3, at + i * 2 + 2); // prettier-ignore
}
/** a cushion: a box with round corners */
function cushion(s, c, half, power = 3.2) {
  const at = s.pos.length / 3,
    [m, n] = [8, 14],
    f = (v) => Math.sign(v) * abs(v) ** (2 / power);
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = (j / m - 0.5) * PI,
        a = (i / n) * 2 * PI,
        q = [f(cos(u)) * f(cos(a)), f(sin(u)), f(cos(u)) * f(sin(a))];
      s.dot(q.map((v, k) => c[k] + v * half[k]), q.map((v, k) => (Math.sign(v) * abs(v) ** (power - 1)) / half[k]), ANY); // prettier-ignore
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = at + j * (n + 1) + i;
      s.index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
}
const OFF = 0.012; // over the cloth
function pack(z) {
  const s = new Shape(),
    back = min(z(0, 1.3, -1), z(0, 1.2, -1), z(0.07, 1.25, -1));
  cushion(s, [0, 1.235, back - 0.068], [0.135, 0.19, 0.07]);
  cushion(s, [0, 1.16, back - 0.135], [0.1, 0.09, 0.03]);
  for (const e of [-1, 1]) {
    const x = 0.088 * e,
      line = [[x * 0.8, 1.37, back - 0.03]];
    for (const y of [1.42, 1.45]) line.push([x, y, z(x, y, -1) * 0.8 - OFF]);
    line.push([x * 1.05, 1.475, (z(x, 1.44, -1) + z(x, 1.44, 1)) / 2]);
    for (const y of [1.44, 1.38, 1.3, 1.22, 1.15]) line.push([x * 1.1, y, z(x * 1.1, y, 1) + OFF]);
    line.push([0.15 * e, 1.1, z(0.13 * e, 1.1, 1) * 0.6 + OFF], [0.165 * e, 1.08, 0], [0.12 * e, 1.07, back - 0.02]);
    strap(s, line, 0.017);
  }
  return s;
}
function cross(z) {
  const s = new Shape(),
    [a, b] = [[-0.09, 1.44], [0.15, 1.0]], // from the shoulder to the hip
    go = (side) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]).map(([x, y]) => [x, y, z(x, y, side) + OFF * side]); // prettier-ignore
  strap(s, [...go(-1).reverse(), [a[0], 1.475, (z(a[0], 1.44, 1) + z(a[0], 1.44, -1)) / 2], ...go(1)], 0.011);
  cushion(s, [0.165, 0.94, 0.06], [0.035, 0.075, 0.095], 4);
  return s;
}

export class Extras {
  constructor(most = 260) {
    this.things = new Things(
      most,
      Object.fromEntries(Object.entries(HATS).map(([k, h]) => [k, () => hat(h)])),
      'folk hats and bags',
      true,
    );
    this.of = [];
  }
  /** made when the figure has come: its own bags */
  fit(m, index, corners, B, names) {
    const z = trunk(corners, B, names),
      made = { pack: pack(z), cross: cross(z) };
    this.of[index] = { sit: HEADS[m.name] };
    this.things.add(Object.entries(made).map(([k, s]) => [k + index, s]), () => {}); // prettier-ignore
  }
  begin() {
    this.things.begin();
  }
  /** rows, at, next, much: the head's or the chest's three rows of four at one moment and the next, and how far between; place: [x, y, z, turn, scale]; build: shape() of model.js */
  wear(index, what, rows, at, next, much, [x, y, z, turn, size], build, colour) {
    const f = this.of[index];
    if (!f) return;
    const worn = what in HATS,
      c = cos(turn) * size,
      s = sin(turn) * size;
    for (let i = 0; i < 12; i++) Q[i] = rows[at + i] + (rows[next + i] - rows[at + i]) * much;
    // told in the body at rest: a hat round its band, wider for a wide face; a bag round a stout trunk
    const [sx, sz, ty, tz] = worn ? [1 + 0.055 * abs(build[1]), 1, f.sit[0], f.sit[1]] : [1 + 0.08 * build[0], 1 + (build[0] > 0 ? 0.24 : 0.08) * build[0], 0, 0]; // prettier-ignore
    for (let r = 0; r < 3; r++) {
      const [a, b, d, t] = [Q[r * 4], Q[r * 4 + 1], Q[r * 4 + 2], Q[r * 4 + 3]];
      R[r * 4] = a * sx;
      R[r * 4 + 1] = b;
      R[r * 4 + 2] = d * sz;
      R[r * 4 + 3] = b * ty + d * tz + t;
    }
    for (let i = 0; i < 4; i++) {
      const [px, py, pz] = [R[i], R[4 + i], R[8 + i]];
      M[i * 4] = c * px + s * pz + (i > 2 ? x : 0);
      M[i * 4 + 1] = py * size + (i > 2 ? y : 0);
      M[i * 4 + 2] = c * pz - s * px + (i > 2 ? z : 0);
      M[i * 4 + 3] = i > 2 ? 1 : 0;
    }
    this.things.set(worn ? what : what + index, M, colour);
  }
  end() {
    this.things.end();
  }
}
const Q = new Float32Array(12),
  R = new Float32Array(12),
  M = new Float32Array(16);
