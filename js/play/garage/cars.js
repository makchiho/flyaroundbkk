// A car of the street traffic taken apart: the same body, but its wheels, front doors and wipers are parts of their own, its panes are real
// glass, and behind them is a cabin with seats, a dashboard whose needles move, a steering wheel, lining and carpets.
// Measurements come from CARS in js/traffic/cars.js (or shapes.js); everything inside is hung on them, so that every car gets its own.
import { K } from '../../traffic/kinds.js';
import { mix, ss, curve } from '../../traffic/mesh.js';
import { shape, car } from '../../traffic/cars.js';
import { Parts, PART } from './parts.js';
// what things inside are made of, see TRIM_FS in skin.js
export const M = { plastic: 0, cloth: 1, liner: 2, carpet: 3, dial: 4, map: 5, metal: 6, keys: 7, leather: 8, mirror: 9, free: 10, flowers: 11, card: 12, needle: 13, dash: 14 }; // prettier-ignore
const s2 = [1, -1],
  BLACK = [0.016, 0.016, 0.017],
  DARK = [0.03, 0.03, 0.032],
  GREY = [0.2, 0.195, 0.185],
  STEEL = [0.55, 0.55, 0.56];
// how each cabin is furnished: upholstery, its colour, colour of lining and of the lower dashboard
const TRIMS = {
  taxi: { seat: M.leather, tone: [0.16, 0.14, 0.12], lining: [0.3, 0.29, 0.26], dash: [0.06, 0.056, 0.052], beads: 1 },
  sedan: { seat: M.cloth, tone: [0.045, 0.045, 0.05], lining: [0.33, 0.32, 0.3], dash: [0.042, 0.04, 0.039] },
  hatch: { seat: M.cloth, tone: [0.05, 0.052, 0.06], lining: [0.32, 0.31, 0.29], dash: [0.045, 0.045, 0.047] },
  suv: { seat: M.leather, tone: [0.05, 0.045, 0.042], lining: [0.33, 0.32, 0.3], dash: [0.048, 0.042, 0.037] },
  pickup: { seat: M.cloth, tone: [0.06, 0.058, 0.056], lining: [0.28, 0.275, 0.26], dash: [0.052, 0.049, 0.046] },
  van: { seat: M.leather, tone: [0.22, 0.17, 0.12], lining: [0.34, 0.33, 0.3], dash: [0.075, 0.066, 0.056] },
  sports: { seat: M.leather, tone: [0.13, 0.035, 0.018], lining: [0.02, 0.02, 0.021], dash: [0.014, 0.014, 0.015] },
  offroad: { seat: M.leather, tone: [0.1, 0.062, 0.035], lining: [0.24, 0.235, 0.22], dash: [0.024, 0.024, 0.024] },
};
// Marigold and jasmine on a thread, as it hangs in every cab, with ribbons under it. k: its size; what the flowers and the cloth
// are made of depends on the shader that draws them
export function garland(b, at, k, bud, cloth) {
  b.put(at, null, k, () => string(b, 0, 0, 0, bud, cloth));
}
function string(b, x, y, z, bud, cloth) {
  const flower = (px, py, pz, r, col) => b.ink(col, bud).ball(px, py, pz, r, r * 0.82, r, 8, 5);
  const H = 0.105,
    W = 0.05,
    n = 46;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI,
      big = i % 5 === 0 || i % 23 === 0,
      c = Math.cos(a);
    flower(x + 0.006 * Math.sin(i * 2.4), y - H + H * c, z + W * Math.sin(a) * (1 - 0.25 * c), big ? 0.0135 : 0.0088, big ? [0.86, 0.3, 0.015] : [0.8, 0.78, 0.68]); // prettier-ignore
  }
  flower(x, y - 2 * H - 0.014, z, 0.021, [0.88, 0.36, 0.02]);
  for (const s of [-1, 0, 1]) {
    // three strings of buds, each with a rose at its end
    for (let i = 0; i < 6; i++) flower(x + 0.004 * s, y - 2 * H - 0.035 - i * 0.014, z + s * (0.006 + i * 0.0035), 0.0062, [0.82, 0.8, 0.7]); // prettier-ignore
    flower(x + 0.004 * s, y - 2 * H - 0.125, z + s * 0.029, 0.0105, [0.55, 0.012, 0.03]);
  }
  for (const [k, col] of [
    [-1, [0.7, 0.05, 0.22]],
    [0, [0.75, 0.5, 0.03]],
    [1, [0.05, 0.38, 0.12]],
  ])
    // prettier-ignore
    for (const f of [0, 0.0012])
      b.ink(col, cloth).sheet(
        Array.from({ length: 9 }, (_, i) => [-1, 1].map((q) => [x - 0.012 + f + 0.006 * Math.sin(i * 0.9 + k), y - 2 * H - 0.02 - i * 0.02, z + k * (0.012 + i * 0.0032) + q * 0.0085])),
        { out: f ? -1 : 1 },
      );
}
// A seat: cushion and backrest with raised sides, a head restraint on two bars. x, y: back of the cushion at its top
export function seat(b, x, y, z, w, T, { back = 0.58, lean = 0.3, deep = 0.5, rest = true, near = true } = {}) {
  const h = w / 2,
    across = near ? [-1, -0.94, -0.8, -0.62, -0.4, 0, 0.4, 0.62, 0.8, 0.94, 1] : [-1, -0.7, 0, 0.7, 1],
    // height over the middle of the cushion at u across: flat middle, bolsters, rounded edge
    pad = (u, big) => big * ss(0.5, 0.82, Math.abs(u)) - 0.09 * ss(0.86, 1, Math.abs(u)),
    uv = (i, j) => [across[j], 0];
  b.ink(T.tone, T.seat);
  const run = [[0.0, -0.13], [0.0, -0.03], [0.05, 0], [0.18, -0.012], [0.32, 0], [deep - 0.07, 0.012], [deep - 0.015, -0.012], [deep, -0.06], [deep - 0.02, -0.15]]; // prettier-ignore
  b.sheet(
    run.map(([dx, dy], i) => across.map((u) => [x + dx, y + dy + (i > 0 && i < 8 ? pad(u, 0.03) : 0), z + u * h])),
    { uv, out: [x + deep / 2, y - 0.2, z] },
  );
  const sl = Math.sin(lean),
    cl = Math.cos(lean),
    at = (up, fwd) => [x + 0.05 - sl * up + cl * fwd, y + cl * up + sl * fwd], // on the backrest: so far up it, so far in front of it
    tall = [[-0.05, 0.02], [0.04, 0.035], [0.16, 0.05], [0.3, 0.035], [0.44, 0.018], [back - 0.06, 0.01], [back - 0.01, -0.012], [back, -0.05], [back - 0.05, -0.1], [0.25, -0.11], [-0.05, -0.1]]; // prettier-ignore
  b.sheet(
    tall.map(([up, f], i) => {
      const slim = 1 - 0.12 * ss(back * 0.55, back, up);
      const [px, py] = at(up, f);
      return across.map((u) => {
        const o = i > 0 && i < 6 ? pad(u, 0.045) : i < 8 ? -0.05 * ss(0.8, 1, Math.abs(u)) : 0;
        return [px + cl * o, py + sl * o, z + u * h * slim];
      });
    }),
    { uv, out: [...at(back / 2, -0.03), z] },
  );
  if (!rest) return;
  b.ink(STEEL, M.metal);
  for (const s of s2) b.tube([[...at(back - 0.04, -0.045), z + s * 0.07], [...at(back + 0.09, -0.04), z + s * 0.07]], 0.006, 6); // prettier-ignore
  b.ink(T.tone, T.seat);
  const [hx, hy] = at(back + 0.12, -0.035);
  b.put([hx, hy, z], [0, lean * 0.7, 0], null, (m) => m.soft(0, 0, 0, 0.085, 0.17, 0.25, 0.035));
}
// Two dials under a hood, in front of the driver; the needles are parts of their own and turn about them
export function dials(b, x, y, z, tilt, r = 0.054, gap = 0.068) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt),
    at = (u, v, w) => [x - w * c - v * s, y + v * c - w * s, z + u], // u right, v up, w towards the driver
    n = [-c, -s, 0],
    out = {};
  // a dial's figures run clockwise as the driver sees them: right of the driver is +z
  [
    [-gap, 0, PART.speed],
    [gap, 1, PART.revs],
  ].forEach(([u0, kind, part]) => {
    // prettier-ignore
    b.ink([kind, 0, 0], M.dial).quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(u0 + u * r, v * r, 0)), [[-1, -1], [1, -1], [1, 1], [-1, 1]], n); // prettier-ignore
    b.of(part, () => {
      const q = [[-0.0022, -0.012], [0.0022, -0.012], [0.0009, r * 0.86], [-0.0009, r * 0.86]]; // prettier-ignore
      b.ink([1, 0.1, 0.02], M.needle).quad(...q.map(([u, v]) => at(u0 + u, v, 0.004)), null, n);
    });
    out[part] = { at: at(u0, 0, 0), axis: n };
  });
  return out;
}
// steering wheel in its own plane, turned about its hub by the part's matrix
export function helm(b, { at, tilt, r }, T, near = true) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt),
    p = (u, v, w) => [at[0] - w * c + v * s, at[1] + v * c + w * s, at[2] + u]; // as the driver sees it; w towards the driver, top leans away
  b.of(PART.rim, () => {
    const n = near ? 40 : 18;
    b.ink(BLACK, M.leather).tube(Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * 2.01 * Math.PI; return p(Math.sin(a) * r, Math.cos(a) * r, 0); }), 0.0155, near ? 9 : 5); // prettier-ignore
    b.ink(DARK, M.plastic);
    const spoke = (a, w0, w1) => {
      const u = Math.sin(a), v = Math.cos(a), row = (k, w, d) => [-1, 1].map((q) => p(u * k * r + v * w * q, v * k * r - u * w * q, d)); // prettier-ignore
      b.sheet([row(0.2, w0, -0.03), row(0.6, mix(w0, w1, 0.6), -0.022), row(0.96, w1, 0.004)], { out: p(0, 0, -1) });
      b.sheet([row(0.2, w0, -0.045), row(0.6, mix(w0, w1, 0.6), -0.034), row(0.96, w1, -0.008)], { out: p(0, 0, 1) });
    };
    spoke(Math.PI / 2 + 0.12, 0.03, 0.017);
    spoke(-Math.PI / 2 - 0.12, 0.03, 0.017);
    spoke(Math.PI, 0.034, 0.02);
    const dome = [0, 0.4, 0.8, 1, 1].map((k, i) => Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * 2 * Math.PI; return p(Math.sin(a) * k * 0.068, Math.cos(a) * k * 0.056, [0, -0.002, -0.01, -0.022, -0.06][i]); })); // prettier-ignore
    b.ink(T.dash, M.plastic).sheet(dome, { loop: true, out: p(0, 0, -0.3) });
  });
  // column and its two stalks
  b.ink(DARK, M.plastic);
  b.tube([p(0, 0, -0.05), p(0, -0.02, -0.2)], [0.045, 0.06], near ? 12 : 6);
  if (near) for (const q of s2) b.tube([p(q * 0.04, 0.005, -0.075), p(q * (r - 0.055), 0.03, -0.07), p(q * (r - 0.012), 0.036, -0.062)], [0.006, 0.0075, 0.0095], 6, { cap: true }); // prettier-ignore
}
export function motorcar(id, C, spec, { extra, variant = 0, free = false, rows = null } = {}) {
  const o = shape(C),
    { cab } = C,
    W = C.size[1],
    T = TRIMS[id] || TRIMS.sedan,
    [d0, d1] = C.door,
    b = new Parts(30000),
    side = (p) => Math.abs(p[2]) > W * 0.32,
    sill = (x) => o.low(x) + 0.085,
    Y = curve([...C.roof].reverse()),
    lid = curve([...C.edge].reverse());
  car(b, C, 2, extra);
  // only what this one has on top; the numbers of the variants go
  const N = 12;
  b.sift((t) => {
    const part = Math.floor(b.v[t[0] * N + 9] / 32 + 0.001);
    return !part || part === variant;
  });
  for (let i = 0; i < b.nv; i++) b.v[i * N + 9] %= 32;
  // the block under the car reaches up through the floor in there: whoever sits in it sees feet, not that
  for (let i = 0; i < b.nv; i++) {
    const a = i * N;
    if (Math.abs(b.v[a + 1] - o.low(0) - 0.3) < 1e-4 && Math.abs(b.v[a + 2]) < W / 2 - 0.35) b.v[a + 1] = o.low(0) + 0.07;
  }
  // wipers come back as parts of their own
  b.sift((t, m) => {
    const p = b.mid(t);
    return !(m === K.dark && p[0] < cab.front[0] + 0.08 && p[0] > cab.front[2] && Math.abs(p[2]) < W * 0.4 && p[1] > o.over(p[0], p[2], 0.8) - 0.005 && p[1] < lid(cab.front[2])); // prettier-ignore
  });
  // front doors: cut out of the shell along the lines the paint shows
  const shell = (t, m) => m === K.paint && side(b.mid(t)) && b.mid(t)[0] < d0 + 0.7 && b.mid(t)[0] > d1 - 0.7;
  b.cut((p) => p[0] - d0, shell);
  b.cut((p) => p[0] - d1, shell);
  b.cut((p) => p[1] - sill(p[0]), shell);
  const inDoor = (p) => p[0] < d0 && p[0] > d1 && p[1] > sill(p[0]) && side(p),
    mx = C.side[1][0] - 0.06;
  for (const [part, s] of [
    [PART.doorR, 1],
    [PART.doorL, -1],
  ])
    // prettier-ignore
    b.assign(part, (t, m) => {
      const p = b.mid(t);
      if (p[2] * s < 0) return false;
      if (m === K.paint) return inDoor(p);
      if (m === K.glass) return Math.abs(b.v[t[0] * N + 8] - 1) < 0.1;
      // its mirror and handle
      return (m === K.flat || m === K.dark || m === K.mirror || m === K.chrome) && p[1] > sill(p[0]) + 0.25 && p[1] < o.top(mx) + 0.24 && Math.abs(p[2]) > o.wall(mx, o.top(mx)) - 0.03 - (Math.abs(p[0] - mx) < 0.14 ? 0.05 : 0) && p[0] < Math.max(d0, mx + 0.16) && p[0] > d1; // prettier-ignore
    });
  // wheels in the order of the physics: front left, front right, rear left, rear right
  C.ax.forEach((x, a) => s2.forEach((s) => b.assign(PART.w0 + a * 2 + (s > 0 ? 1 : 0), (t, m) => { // prettier-ignore
    const p = b.mid(t);
    return (m === K.tyre || m === K.rim) && p[2] * s > 0 && Math.hypot(p[0] - x, p[1] - C.r) < C.r * 1.05;
  }))); // prettier-ignore
  // glass
  const glass = new Parts(3000);
  b.sift((t, m) => m !== K.glass, glass);
  // edges of the doors and of their openings, dark: seen only while they stand open
  b.ink([0.02, 0.02, 0.021], K.dark);
  const h = [0, 0.3, 0.62, 1],
    lip = (x, dz) => h.map((k) => { const y = mix(sill(x) + 0.003, o.top(x), k); return [x, y, o.wall(x, y) - dz]; }), // prettier-ignore
    edgeOf = (x, off, far, part) => s2.forEach((s) => b.of(part(s), () => b.sheet([lip(x + off, 0.004), lip(x + off, far)].map((r) => r.map((p) => [p[0], p[1], p[2] * s])), { out: [x + off * 60, 0.6, s * 0.7] }))); // prettier-ignore
  const own = (s) => (s > 0 ? PART.doorR : PART.doorL),
    body = () => PART.body;
  edgeOf(d0, -0.004, 0.07, own);
  edgeOf(d1, 0.004, 0.07, own);
  edgeOf(d0, 0.003, 0.2, body);
  edgeOf(d1, -0.003, 0.12, body);
  // the sill; in a van one sits over the wheel, and it begins behind the arch
  const s0 = d0 > C.ax[0] - o.Ra ? C.ax[0] - o.Ra : d0;
  s2.forEach((s) => b.sheet([0, 0.5, 1].map((k) => { const x = mix(s0, d1, k), y = sill(x), z = o.wall(x, y); return [[x, y - 0.002, s * (z - 0.002)], [x, y + 0.012, s * (z - 0.05)], [x, y + 0.012, s * (z - 0.16)]]; }), { out: [mix(d0, d1, 0.5), 0, s * 0.6] })); // prettier-ignore
  // ---- wipers ----
  const zF = o.edge(cab.front[1])[2] - 0.012,
    w = zF * 2,
    onGlass = (z, v, off = 0.02) => {
      const f = Math.abs(z) / zF,
        x0 = mix(cab.front[0], cab.front[1], f * f),
        y0 = o.over(x0, z, zF),
        xt = cab.front[3] + (cab.front[2] - cab.front[3]) * (1 - (z / cab.zt) ** 2),
        k = 4 * v * (1 - v) * cab.bulge;
      return [mix(x0, xt, v) + k + off * 0.8, mix(y0, lid(cab.front[3]), v) + k * 0.6 + off * 0.6, z * mix(1, cab.zt / zF, v)];
    },
    hh = Math.hypot(cab.front[0] - cab.front[2], lid(cab.front[2]) - o.over(cab.front[0], 0, 1)),
    slope = Math.atan2(cab.front[0] - cab.front[2], lid(cab.front[2]) - o.over(cab.front[0], 0, 1)), // leans back
    wipers = [];
  [0.62, -0.06].forEach((k, i) => {
    const z = k * w * 0.72,
      p = onGlass(z, 0.0, 0.03);
    b.of(PART.wipe0 + i, () => {
      b.ink(BLACK, K.dark);
      const q = (r, v, off) => onGlass(z - r, v, off);
      b.tube([p, q(w * 0.2, 0.03, 0.03), q(w * 0.22, 0.03, 0.028)], [0.009, 0.006, 0.005], 5);
      b.tube([q(w * 0.045, 0.045, 0.012), q(w * 0.22, 0.03, 0.016), q(w * 0.39, 0.02, 0.012)], [0.004, 0.007, 0.004], 4);
    });
    wipers.push({ at: p, axis: [Math.cos(slope), Math.sin(slope), 0] });
  });
  // the bonnet ends where the windscreen stands: what runs on behind it would come up through the dashboard
  const behind = (p) => p[0] - onGlass(p[2], 0, 0)[0] + 0.012,
    lidOf = (t, m) => {
      const p = b.mid(t);
      return (
        m === K.paint &&
        Math.abs(p[2]) < zF - 0.03 &&
        p[0] > cab.front[2] &&
        p[1] > o.top(p[0]) - 0.03 &&
        p[1] < onGlass(p[2], 0, 0)[1] + 0.06
      );
    };
  b.cut(behind, lidOf);
  b.sift((t, m) => !(lidOf(t, m) && behind(b.mid(t)) < 0));
  // ---- inside ----
  const t = new Parts(16000),
    [sx, rx, sy, dx] = C.seats,
    belt = o.top(0),
    floor = o.low(0) + 0.09,
    zd = Math.abs(spec.seats[0].hip[2]),
    van = !!rows;
  // lining: whatever of pillars and roof lies round the cabin, once more from within
  const within = (p) =>
    p[1] > o.top(p[0]) + 0.005 && p[1] < Y(p[0]) + 0.003 && p[0] < cab.front[1] + 0.02 && p[0] > cab.rear[1] - 0.02;
  b.ink(T.lining, M.liner);
  const lined = new Map();
  for (let k = 0, n = b.ni; k < n; k += 3) {
    const f = [b.i[k], b.i[k + 1], b.i[k + 2]],
      m = b.mat_(f[0]);
    if (m !== K.flat && m !== K.dark && m !== K.paint) continue;
    const p = b.mid(f),
      low = m === K.paint;
    if (low ? !(side(p) && p[0] < dx + 0.32 && p[0] > (C.bed ? cab.rear[0] + 0.02 : rx - 0.55) && p[1] > floor - 0.08) : !within(p) || b.g[f[0]] !== 0) continue; // prettier-ignore
    const id_ = f.map((i) => {
      const key = i + (low ? 1e7 : 0);
      if (!lined.has(key)) {
        const j = t.take(b, i),
          v = t.v,
          a = j * N,
          d = low ? 0.055 : 0.022;
        if (low) v[a + 2] -= Math.sign(v[a + 2]) * d;
        else for (const e of [0, 1, 2]) v[a + e] -= v[a + 3 + e] * d;
        for (const e of [3, 4, 5]) v[a + e] = -v[a + e];
        const c = low ? T.lining.map((q, e) => mix(q * 0.55, T.dash[e], 0.5)) : T.lining;
        for (const e of [0, 1, 2]) v[a + 6 + e] = c[e];
        v[a + 9] = low ? M.card : M.liner;
        lined.set(key, j);
      }
      return lined.get(key);
    });
    t.face(id_[0], id_[2], id_[1]);
  }
  // window sills, joining the door cards to the glass
  const xs = [dx + 0.3, d0, mix(d0, d1, 0.33), mix(d0, d1, 0.66), d1, ...(C.bed ? [cab.rear[0] + 0.03] : [mix(d1, rx - 0.5, 0.4), mix(d1, rx - 0.5, 0.75), rx - 0.5])]; // prettier-ignore
  for (let i = 0; i < xs.length - 1; i++)
    for (const s of s2)
      t.of(i > 0 && i < 4 ? own(s) : PART.body, () =>
        t.ink(T.dash, M.plastic).sheet(
          [xs[i], xs[i + 1]].map((x) => {
            const e = o.edge(x);
            return [[x, e[1] - 0.012, s * (e[2] - 0.01)], [x, e[1] + 0.004, s * (e[2] - 0.035)], [x, e[1] - 0.012, s * (e[2] - 0.062)], [x, e[1] - 0.05, s * (e[2] - 0.057)]]; // prettier-ignore
          }),
          { out: [xs[i], belt - 0.4, s * (W / 2 - 0.05)] },
        ),
      );
  // pulls and armrests on the doors
  for (const s of s2)
    t.of(own(s), () => {
      const x = mix(d0, d1, 0.55),
        y = belt - 0.2,
        z = o.wall(x, y) - 0.075;
      t.ink(T.dash, M.plastic).soft(x, y, s * z, 0.46, 0.05, 0.075, 0.018);
      t.ink(STEEL, M.metal).tube([[d0 - 0.24, belt - 0.12, s * (z + 0.005)], [d0 - 0.31, belt - 0.115, s * (z - 0.012)], [d0 - 0.36, belt - 0.12, s * (z + 0.005)]], 0.007, 6); // prettier-ignore
    });
  // floor, tunnel, bulkheads
  const back = C.bed ? cab.rear[0] + 0.03 : van ? cab.rear[0] + 0.1 : rx - 0.42,
    zi = W / 2 - 0.12;
  t.ink([0.075, 0.07, 0.066], M.carpet);
  t.quad(
    [dx + 0.3, floor, zi + 0.07],
    [back, floor, zi + 0.07],
    [back, floor, -zi - 0.07],
    [dx + 0.3, floor, -zi - 0.07],
    null,
    [0, 1, 0],
  );
  t.quad(
    [dx + 0.3, floor, zi],
    [dx + 0.3, floor, -zi],
    [dx + 0.12, belt - 0.2, -zi],
    [dx + 0.12, belt - 0.2, zi],
    null,
    [-1, 0.2, 0],
  );
  if (C.bed) t.ink(GREY, M.liner).quad([back, floor, -zi], [back, floor, zi], [back - 0.02, belt, zi - 0.03], [back - 0.02, belt, -zi + 0.03], null, [1, 0, 0]); // prettier-ignore
  // dashboard: one skin from the foot of the windscreen over the edge and down, with a hood over the dials
  const zs = Array.from({ length: 25 }, (_, i) => mix(-1, 1, i / 24)),
    zw = o.edge(dx + 0.1)[2] - 0.045,
    hood = (z) => 0.052 * ss(0.235, 0.15, Math.abs(z - zd)),
    top = belt + 0.012,
    section = (u) => {
      const z = u * zw,
        bend = 0.05 * u * u,
        H = hood(z),
        fx = Math.min(cab.front[0], onGlass(z, 0, 0)[0]) - 0.015;
      return [
        [Math.max(fx, dx + 0.12), onGlass(z, 0, 0)[1] - 0.012, z],
        [dx + 0.14 + bend, Math.max(top + H * 0.6, mix(top + H, onGlass(z, 0, 0)[1] - 0.012, 0.3)), z],
        [dx + 0.03 + bend - H * 0.7, top + H, z],
        [dx - 0.004 + bend - H * 0.9, top - 0.016 + H, z],
        [dx + 0.01 + bend + H * 0.7, top - 0.04 + H * 0.4, z],
        [dx + 0.02 + bend + H * 0.7, top - 0.13, z],
        [dx - 0.012 + bend, top - 0.165, z],
        [dx + 0.0 + bend, top - 0.25, z],
        [dx + 0.1 + bend, top - 0.33, z],
        [dx + 0.26, top - 0.34, z],
      ];
    };
  t.ink(T.dash, M.dash).sheet(zs.map(section), { hardJ: [3, 4], out: [dx + 0.3, belt - 0.15, 0] });
  // a bright line across it, vents, the middle with its screen and keys
  t.ink(STEEL, M.metal);
  for (const [z0, z1] of [[-0.94, -0.2], [0.2, 0.3]]) t.tube([z0, mix(z0, z1, 0.5), z1].map((u) => [dx - 0.012 + 0.05 * u * u, top - 0.152, u * zw]), 0.004, 5); // prettier-ignore
  const vent = (z) => {
    t.ink(BLACK, M.plastic).box(dx + 0.012 + 0.05 * (z / zw) ** 2, top - 0.115, z, 0.03, 0.06, 0.11);
    t.ink(DARK, M.plastic);
    for (let i = 0; i < 4; i++) t.box(dx - 0.004 + 0.05 * (z / zw) ** 2, top - 0.109 + i * 0.015, z, 0.012, 0.004, 0.102);
  };
  vent(-zw + 0.1);
  vent(zw - 0.075);
  vent(-0.17);
  const flat4 = [[0, 0], [1, 0], [1, 1], [0, 1]]; // prettier-ignore
  t.ink(BLACK, M.plastic).soft(dx + 0.006, top - 0.03, -0.0, 0.03, 0.15, 0.25, 0.01);
  t.ink([1, 1, 1], M.map).quad([dx - 0.0105, top - 0.095, -0.115], [dx - 0.0105, top - 0.095, 0.115], [dx - 0.0105, top + 0.035, 0.115], [dx - 0.0105, top + 0.035, -0.115], flat4, [-1, 0, 0]); // prettier-ignore
  t.ink([1, 1, 1], M.keys).quad([dx - 0.013, top - 0.235, -0.1], [dx - 0.013, top - 0.235, 0.1], [dx - 0.016, top - 0.17, 0.1], [dx - 0.016, top - 0.17, -0.1], flat4, [-1, 0, 0]); // prettier-ignore
  // three knobs for the air, the switch of the hazard lights
  for (const z of [-0.072, 0, 0.072]) {
    const y = top - 0.258;
    t.ink(STEEL, M.metal).tube([[dx + 0.02, y, z], [dx - 0.004, y, z]], 0.0245, 18, { cap: true }); // prettier-ignore
    t.ink(DARK, M.plastic).tube([[dx + 0.02, y, z], [dx - 0.024, y, z]], [0.0215, 0.0195], 18, { cap: true }); // prettier-ignore
    const a = z * 14,
      q = (u, v) => [dx - 0.0248, y + u * Math.sin(a) + v * Math.cos(a), z + u * Math.cos(a) - v * Math.sin(a)];
    t.ink([0.8, 0.82, 0.85], M.needle).quad(
      q(-0.0012, 0.006),
      q(0.0012, 0.006),
      q(0.0012, 0.017),
      q(-0.0012, 0.017),
      null,
      [-1, 0, 0],
    );
  }
  t.ink([0.45, 0.02, 0.015], M.plastic).soft(dx - 0.012, top - 0.153, 0, 0.012, 0.016, 0.026, 0.003);
  // what lies about: the slip from the car park under the windscreen, and for those who live by driving a telephone in its holder
  {
    const lie = (u, v, h) => {
      const z = -zw * 0.62 + u,
        x = dx + 0.155 + v;
      return [x, top + 0.004 + h, z];
    };
    t.ink([0.72, 0.7, 0.64], M.liner).quad(
      lie(-0.05, -0.028, 0),
      lie(0.045, -0.036, 0),
      lie(0.052, 0.03, 0.004),
      lie(-0.043, 0.038, 0.004),
      null,
      [0, 1, 0],
    );
    t.ink([0.12, 0.12, 0.2], M.liner);
    for (const v of [-0.018, -0.006, 0.006])
      t.quad(
        lie(-0.036, v, 0.003),
        lie(0.03, v - 0.005, 0.003),
        lie(0.03, v - 0.002, 0.003),
        lie(-0.036, v + 0.003, 0.003),
        null,
        [0, 1, 0],
      );
  }
  if (['taxi', 'pickup', 'van', 'songthaew'].includes(id))
    t.put([dx - 0.03, top + 0.012, -0.185], [0.3, 0.12, 0], null, (m) => {
      m.ink(BLACK, M.plastic).tube([[0.0, -0.03, 0], [0.05, -0.1, 0]], 0.008, 7); // prettier-ignore
      m.soft(0, 0, 0, 0.011, 0.155, 0.078, 0.005);
      m.soft(0.004, -0.02, 0, 0.014, 0.03, 0.094, 0.005);
      m.ink([1, 1, 1], M.map).quad([-0.0062, -0.071, -0.035], [-0.0062, -0.071, 0.035], [-0.0062, 0.071, 0.035], [-0.0062, 0.071, -0.035], [[0.1, 0], [0.45, 0], [0.45, 1], [0.1, 1]], [-1, 0, 0]); // prettier-ignore
    });
  // console with lever and hand brake
  const yc = sy + 0.03;
  t.ink(T.dash, M.plastic).soft((dx + sx) / 2 + 0.02, (floor + yc) / 2 - 0.02, 0, dx - sx + 0.2, yc - floor - 0.04, 0.2, 0.03);
  t.ink(T.tone, T.seat).soft(sx + 0.06, yc + 0.02, 0, 0.32, 0.09, 0.19, 0.03);
  t.ink(STEEL, M.metal).tube([[dx - 0.16, yc - 0.03, 0], [dx - 0.175, yc + 0.1, 0]], 0.007, 7); // prettier-ignore
  t.ink(BLACK, M.leather).ball(dx - 0.178, yc + 0.125, 0, 0.026, 0.034, 0.026, 12, 7);
  t.lathe(
    [dx - 0.16, yc - 0.03, 0],
    1,
    [
      [0.07, 0],
      [0.045, 0.03],
      [0.012, 0.06],
    ],
    12,
  );
  t.ink(BLACK, M.leather).tube([[sx + 0.4, yc - 0.01, 0.06], [sx + 0.22, yc + 0.045, 0.06]], 0.013, 8, { cap: true }); // prettier-ignore
  helm(t, spec.bars, T);
  const D = dials(t, dx - 0.006, top - 0.022, zd, 0.24);
  // seats
  const wide = van ? 0.5 : W * 0.285;
  for (const s of s2) seat(t, sx - 0.03, sy, s * zd, wide, T, { lean: Math.max(0.16, spec.seats[0].lean * 0.8), back: van ? 0.62 : 0.58 }); // prettier-ignore
  if (rows)
    for (const x of rows) for (const z of [-0.52, 0, 0.52]) seat(t, x, sy - 0.02, z, 0.46, T, { lean: 0.22, back: 0.62, near: false }); // prettier-ignore
  else if (id !== 'sports' && id !== 'songthaew') {
    const y = sy + 0.04,
      x = rx - 0.02;
    seat(t, x, y, 0, W * 0.72, T, { lean: C.bed ? 0.14 : 0.36, back: C.bed ? 0.52 : 0.56, rest: false });
    for (const s of s2) t.soft(x - (C.bed ? 0.06 : 0.17), y + 0.6, s * 0.36, 0.08, 0.13, 0.24, 0.035);
  }
  if (!C.bed && !van) {
    // shelf behind the rear seat
    const y = o.top(rx - 0.4) + 0.005;
    t.ink([0.04, 0.04, 0.042], M.carpet).quad([rx - 0.18, y - 0.03, zi - 0.06], [rx - 0.18, y - 0.03, -zi + 0.06], [cab.rear[0] + 0.02, y + 0.01, -zi + 0.16], [cab.rear[0] + 0.02, y + 0.01, zi - 0.16], null, [0, 1, 0]); // prettier-ignore
    t.quad([rx - 0.18, floor, -zi], [rx - 0.18, floor, zi], [rx - 0.18, y - 0.03, zi - 0.05], [rx - 0.18, y - 0.03, -zi + 0.05], null, [1, 0, 0]); // prettier-ignore
  }
  // mirror, sun visors, handles over the doors
  const mirrorAt = [cab.front[2] + 0.02, lid(cab.front[2]) - 0.075, 0];
  t.ink(BLACK, M.plastic).tube([[mirrorAt[0] + 0.05, mirrorAt[1] + 0.09, 0], mirrorAt], 0.008, 6); // prettier-ignore
  t.put(mirrorAt, [0.28, 0.04, 0], null, (m) => {
    m.ink(BLACK, M.plastic).soft(0, 0, 0, 0.03, 0.062, 0.235, 0.014);
    m.ink([1, 1, 1], M.mirror).quad([-0.0155, -0.025, -0.108], [-0.0155, -0.025, 0.108], [-0.0155, 0.025, 0.108], [-0.0155, 0.025, -0.108], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  });
  t.ink(T.lining.map((q) => q * 0.92), M.liner); // prettier-ignore
  for (const s of s2) t.put([cab.front[2] - 0.13, lid(cab.front[2] - 0.13) + 0.012, s * cab.zt * 0.56], [0, 0.1, 0], null, (m) => m.soft(0, 0, 0, 0.17, 0.016, 0.36, 0.007)); // prettier-ignore
  t.ink(BLACK, M.plastic);
  if (id === 'taxi') {
    // flowers under the mirror, the meter, the lamp that says the cab is free, a card with the driver's number
    const [mx_, my, ] = mirrorAt; // prettier-ignore
    garland(t, [mx_ - 0.005, my - 0.035, 0], 0.55, M.flowers, M.flowers);
    const P = [dx + 0.03, top + 0.04, -0.33];
    t.ink(BLACK, M.plastic).soft(P[0], P[1], P[2], 0.06, 0.08, 0.2, 0.01);
    t.ink([free ? 1 : 0, 0, 0], M.free).quad([P[0] + 0.031, P[1] - 0.032, P[2] + 0.09], [P[0] + 0.031, P[1] - 0.032, P[2] - 0.09], [P[0] + 0.031, P[1] + 0.032, P[2] - 0.09], [P[0] + 0.031, P[1] + 0.032, P[2] + 0.09], flat4, [1, 0, 0]); // prettier-ignore
  }
  if (d0 > C.ax[0] - o.Ra) {
    // a door over the wheel: its card and edges stop at the arch, or they would shave the tyre
    const off = (p) => Math.hypot(p[0] - C.ax[0], p[1] - C.r) - o.Ra + 0.008,
      beside = (m, z) => (k, kind) => (!m || kind === m) && Math.abs(m ? b.mid(k)[2] : t.mid(k)[2]) > W / 2 - z;
    // the floor is one piece across, larger than the wheel: straight cuts before the round one
    const flat = (k) => k.every((i) => t.pos(i)[1] < C.r * 2);
    for (const q of [-1, 0, 1]) t.cut((p) => p[0] - C.ax[0] - q * o.Ra * 0.98, flat);
    for (const s of s2) t.cut((p) => s * p[2] - W / 2 + 0.38, flat);
    for (const [part, f] of [[t, beside(0, 0.38)], [b, beside(K.dark, 0.3)]]) { part.cut(off, f); part.sift((k, m) => !(f(k, m) && off(part.mid(k)) < 0)); } // prettier-ignore
  }
  const roofIn = Math.max(...C.roof.map((q) => q[1])) - 0.05;
  return {
    body: b,
    glass,
    inside: t,
    // what the interior's light needs: where the glass begins and ends
    cab: [
      [cab.front[0], cab.front[2], cab.rear[2], cab.rear[0]],
      [o.edge(0)[2] - 0.05, cab.zt - 0.03, belt, roofIn],
    ],
    hinge: s2.map((s) => ({ at: [d0, sill(d0), s * (o.wall(d0, belt - 0.3) - 0.03)], swing: s, len: d0 - d1 })), // right, left
    wipers,
    dials: D,
    lamps: { w, h: hh },
  };
}
