// Halls: ubosots, viharas, salas, cloisters, and what they are put together from. The front looks towards +z; 0 is the ground.
import { roof, bracket, STYLE, section, under } from './roof.js';
import { indented, lotus, polygon, square, step } from './outline.js';
import { buddha, throne } from './figures.js';
import { stair } from './grounds.js';
import { seedOf, slippers } from './slippers.js';
const { max, min, round, abs, sin, cos, pow, sqrt, PI, ceil } = Math;
/** a column h high. kind: 'round' | 'square' | 'octagon' | 'redent'; lotus: a capital of petals; o for g.ink */
export function column(
  g,
  r,
  h,
  { kind = 'round', mat = 'wash', colour, o = {}, lotus: cap = true, foot = true, taper = 0.9 } = {},
) {
  g.ink(mat, colour, { age: 0.2, glow: 0.4, ...o });
  if (!g.shows(r)) return g.box(0, 0, 0, r * 1.8, h, r * 1.8, { no: 'Y' });
  const c = cap ? r * 1.5 : 0;
  if (kind === 'round') g.round([[r, 0], [r * taper, h - c]], 18); // prettier-ignore
  else g.loft([[r, 0], [r * taper, h - c]], kind === 'octagon' ? polygon(1.08, 8, 22.5) : kind === 'redent' ? indented(1.9, 2, 0.14) : square(1.8)); // prettier-ignore
  if (foot) {
    // a pattern of gold leaf ends above the foot, at a gilded ring: the foot is plain lacquer
    const rich = mat === 'stencil';
    if (rich) g.ink('lacquer', colour ?? 0x5a1410, { age: 0.3, glow: 0.4, ...o });
    if (rich && kind === 'round' && g.close) g.round([[r * 1.32, 0], [r * 1.32, r * 0.3], [r * 1.23, r * 0.42], [r * 1.02, r * 0.56]], 12, { full: true }); // prettier-ignore
    else g.push().courses(kind === 'round' ? polygon(r, 16) : square(r * 1.8), [[r * 0.3, 0], [r * 0.3, r * 0.4], ...(rich ? [] : [[r * 0.12, r * 0.55]]), [0, r * 0.6]], { lid: false }).pop(); // prettier-ignore
    if (rich && kind === 'round' && (g.close || (g.fine && r * g.scale > 0.35))) g.ink('gilt', undefined, { age: 0.2, glow: 0.4 }).round(g.close ? [[r * 0.995, r * 0.57], [r * 1.1, r * 0.68], [r * 0.985, r * 0.79]] : [[r * 1.05, r * 0.57], [r * 1.05, r * 0.79]], 18, { full: true }); // prettier-ignore
  }
  if (cap) {
    g.ink('petal', undefined, { age: 0.15, glow: 0.5 });
    const R = r * taper;
    kind === 'round' ? g.round([[R * 0.98, h - c], [R * 1.12, h - c * 0.75], [R * 1.4, h - c * 0.12], [R * 1.4, h]], 18) : g.loft([[R * 0.98, h - c], [R * 1.12, h - c * 0.75], [R * 1.4, h - c * 0.12], [R * 1.4, h]], square(1.85)); // prettier-ignore
  }
  return g;
}
/** A wall l long and h high, its outer face at z = 0 looking towards +z, t thick, standing on 0. holes: [{ x: middle, y, w, h, arch: 0 | 1 }]. inside: [mat, colour, options] of the inner face */
export function wall(g, l, h, t, holes = [], { mat = 'wash', colour, o = {}, inside, open = true } = {}) {
  const H = holes.map(({ x, y, w, h: k, arch }) => {
    const a = w / 2;
    if (!arch) return [[x - a, y], [x + a, y], [x + a, y + k], [x - a, y + k]]; // prettier-ignore
    const n = g.sides(8, 4), r = min(k * 0.5, a * arch); // prettier-ignore
    return [[x - a, y], [x + a, y], ...Array.from({ length: n + 1 }, (_, i) => [x + a * cos((i / n) * PI), y + k - r + r * sin((i / n) * PI)])]; // prettier-ignore
  });
  const P = [[-l / 2, 0], [l / 2, 0], [l / 2, h], [-l / 2, h]], age = o.age ?? 0.35; // prettier-ignore
  // holes that touch the ground would leave the polygon open: they are cut into the outline instead
  const feet = holes.map((q, i) => [q, H[i]]).filter(([q]) => q.y < 0.02).sort((a, b) => a[0].x - b[0].x), rest = H.filter((_, i) => holes[i].y >= 0.02); // prettier-ignore
  const out = [P[0]];
  for (const [, q] of feet) out.push([q[0][0], 0], ...[...q.slice(2)].reverse(), [q[1][0], 0]);
  out.push(P[1], P[2], P[3]);
  g.push().ink(mat, colour, { ...o, age });
  if (!open || !g.fine) {
    // from afar: a plain face with dark openings on it
    g.quad([-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [-l / 2, h, 0]);
    g.ink('room');
    for (const { x, y, w, h: k } of holes)
      g.quad([x - w / 2, y, 0.02], [x + w / 2, y, 0.02], [x + w / 2, y + k, 0.02], [x - w / 2, y + k, 0.02]);
    return g.pop();
  }
  g.plate(out, 0, 0, { holes: rest, back: false, w: 0 });
  // the reveals of the openings
  for (const q of H)
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length]; // prettier-ignore
      if (a[1] < 0.02 && b[1] < 0.02) continue;
      g.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -t], [a[0], a[1], -t], { E: false, ao: 0.75 });
    }
  g.quad([-l / 2, h, 0], [l / 2, h, 0], [l / 2, h, -t], [-l / 2, h, -t], { E: false });
  if (inside) g.ink(...inside);
  g.at(0, 0, -t, 180, 1, (g) => g.plate(out.map(([x, y]) => [-x, y]), 0, 0, { holes: rest.map((q) => q.map(([x, y]) => [-x, y])), back: false, w: 0, ao: 0.45 })); // prettier-ignore
  return g.pop();
}
/** what goes round a door or window whose opening is w by h with its foot at 0, on a wall face at z = 0. crown: 'spire' | 'flame' | 'plain' | null; leaves: 'open' | 'shut' | 'ajar' | null; t: thickness of the wall */
export function frame(
  g,
  w,
  h,
  { crown = 'flame', leaves = 'shut', t = 0.4, skin = 'gold', colour, sill = true, age = 0.2, door = 'door', doorColour } = {},
) {
  if (!g.fine) return g;
  const f = min(0.22, w * 0.13), gilt = () => g.ink(skin, colour, { glow: 0.9, age }); // prettier-ignore
  gilt();
  g.both((g) => g.box(w / 2 + f / 2, 0, f * 0.3, f, h, f * 0.8).box(w / 2 + f * 1.1, 0, f * 0.2, f * 0.6, h * 0.96, f * 0.4));
  g.box(0, h, f * 0.35, w + f * 2.6, f, f, { under: true });
  if (sill) g.box(0, -f * 0.8, f * 0.45, w + f * 3, f * 0.8, f * 1.3, { under: true });
  if (crown === 'flame' || crown === 'spire') {
    const a = w / 2 + f * 1.4, k = crown === 'spire' ? h * 0.42 : h * 0.3; // prettier-ignore
    g.ink(skin === 'gold' ? 'kanok' : skin, colour, { glow: 0.9, age });
    for (const [s, y, z] of [[1, 0, 0.5], [0.72, 0.34, 0.75]]) g.plate([[-a * s, h + f + k * y], [a * s, h + f + k * y], [a * s * 0.8, h + f + k * (y + 0.16)], [a * s * 0.4, h + f + k * (y + 0.42)], [0, h + f + k * (y + 0.78 * s + 0.1)], [-a * s * 0.4, h + f + k * (y + 0.42)], [-a * s * 0.8, h + f + k * (y + 0.16)]], f * z, f * 0.3); // prettier-ignore
    gilt();
    g.tube([[0, h + f + k * 0.9, f * 0.6, f * 0.3], [0, h + f + k * 1.15, f * 0.6, f * 0.12], [0, h + f + k * (crown === 'spire' ? 1.7 : 1.4), f * 0.6, 0]], 5, { up: [0, 0, 1] }); // prettier-ignore
  }
  if (leaves) {
    const a = { open: 100, ajar: 62, shut: 0 }[leaves];
    for (const s of [-1, 1])
      g.push().move((s * w) / 2, 0, leaves === 'shut' ? -t * 0.45 : -0.02).turn(s * a).ink(door, doorColour, { age, glow: 0.4 }).box((-s * w) / 4, 0.01, 0, w / 2 - 0.01, h - 0.02, 0.05).pop(); // prettier-ignore
  }
  return g;
}
/** A platform with mouldings, w by l and h high, its floor at h. floor: [mat, colour, options] */
export function platform(g, w, l, h, { mat = 'wash', colour, o = {}, moulded = h > 0.5, floor: f = ['tiles'], redent = 0 } = {}) {
  const plan = redent ? indented(w, redent, 0.06, l) : square(w, l);
  g.push().ink(mat, colour, { age: 0.4, ...o });
  g.courses(plan, moulded ? lotus(h, min(0.35, h * 0.28)).map(([d, y, s]) => [d - min(0.35, h * 0.28), y, s]) : step(h, 0), {
    lid: false,
  });
  g.ink(...f).flat(plan, h);
  return g.pop();
}
/** A hall. o:
 *  style: 'central' | 'lanna' | 'isan' | 'south'; w, l: of its floor; floor: height of the platform; wall: height of the walls over the floor
 *  bays: along the length; porch: [bays open in front, behind]; aisles: rows of columns inside (0, 2, 4); open: no walls at all (a sala, or a vihara of the north), or 'half': low walls
 *  colonnade: true: a row of columns all round, outside the walls; windows, doors: false, or { w, h, y } ; front: doors in front (1..3), back: behind
 *  roof: options of roof(); columns: options of column() with r; walls: [mat, colour, options]; inner: the same for inside; floorMat
 *  altar: true, or f(g) that draws what stands before the back wall, at floor height, looking towards +z; steps: width of the flight in front, or 0
 *  P: the place, for lamps and the ground. -> { floor, eaves, ridge, steps: z of the foot of the stair } */
export function hall(g, o) {
  const S = { style: 'central', w: 10, l: 22, floor: 1.2, wall: 4.5, bays: 7, porch: [1, 1], aisles: 2, front: 1, back: 0, steps: 3, sides: true, ...o },
    lan = S.style === 'lanna' || S.style === 'isan', // prettier-ignore
    W = S.walls || ['wash', undefined, { age: 0.3 }], IN = S.inner || (S.style === 'central' ? ['mural', 0x7a6a48, { age: 0.2 }] : lan ? ['wash', 0xe8dcc6, { age: 0.3 }] : ['paint', 0xe6dcc0, { age: 0.2 }]),
    C = { r: max(0.16, S.w * 0.026), mat: S.style === 'central' ? 'wash' : 'stencil', kind: S.style === 'central' ? 'redent' : 'round', ...S.columns },
    bay = S.l / S.bays, walk = S.colonnade ? S.walk ?? S.w * 0.16 : 0, bw = S.w - walk * 2 - 0.6, t = S.thick ?? 0.4, z1 = S.l / 2 - S.porch[0] * bay - (walk ? 0 : 0.3), z0 = -S.l / 2 + S.porch[1] * bay + (walk ? 0 : 0.3), F = S.floor, E = F + S.wall; // prettier-ignore
  // ---- floor and stairs ----
  platform(g, S.w, S.l, F, {
    mat: [S.base || W[0]].flat()[0], // base: a material, or [material, colour]
    colour: S.base ? [S.base].flat()[1] : W[1],
    o: { age: 0.45 },
    floor: S.floorMat || (lan ? ['tiles', 0xa85a40, { age: 0.3 }] : ['marble', 0xd9d2c4, {}]),
  });
  if (S.steps && F > 0.2) {
    const n = max(1, round(F / 0.17)),
      q = 0.3,
      go = (z, a) =>
        g.at(0, 0, z, a, 1, (g) => {
          // prettier-ignore
          g.ink(S.stepMat || 'granite', undefined, { age: 0.4 });
          if (S.cheeks === false || !g.fine) for (let i = 0; i < n; i++) g.box(0, 0, (n - i) * q * 0.5, S.steps - (g.fine ? 0.01 : 0), (F * (i + 1)) / n - (g.fine ? 0.03 : 0), (n - i) * q - (g.fine ? 0.02 : 0), { no: 'z' }); // prettier-ignore
          if (g.fine) for (let i = 0; i < n; i++) stair(g, S.steps, (F * i) / n, F / n, (n - i) * q, q); // prettier-ignore
          if (S.cheeks !== false) (g.ink(W[0], W[1], { age: 0.45 }), g.both((g) => g.push().move(S.steps / 2 + 0.2, 0, 0).turn(-90).plate([[-0.05, 0], [n * q + 0.25, 0], [n * q + 0.25, 0.5], [n * q - 0.1, 0.55], [0.15, F + 0.45], [-0.05, F + 0.45]], 0, 0.36).pop())); // prettier-ignore
        });
    go(S.l / 2, 0);
    if (S.back) go(-S.l / 2, 180);
  }
  // ---- walls ----
  const in1 = z1, in0 = z0, L = in1 - in0; // prettier-ignore
  if (S.open !== true) {
    const H = S.open === 'half' ? min(1.1, S.wall * 0.35) : S.wall, win = S.windows === false || S.open === 'half' ? null : { w: min(1.2, bay * 0.42), h: min(S.wall * 0.5, 2.4), y: S.wall * 0.2, ...S.windows }, // prettier-ignore
      door = { w: min(1.8, bw * 0.24), h: min(S.wall * 0.68, 3.4), ...S.doors }, n = max(1, round(L / bay)), xs = (k) => (k === 1 ? [0] : k === 2 ? [-bw * 0.25, bw * 0.25] : [0, -bw * 0.33, bw * 0.33]); // prettier-ignore
    g.push().move(0, F, 0);
    for (const s of [1, -1])
      g.at((s * bw) / 2, 0, (in0 + in1) / 2, s * 90, 1, (g) => {
        const holes = win ? Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * L, ...win })) : [];
        wall(g, L, H, t, holes, { mat: W[0], colour: W[1], o: W[2], inside: IN });
        for (const q of holes)
          g.at(q.x, q.y, 0, 0, 1, (g) =>
            frame(g, q.w, q.h, { crown: S.style === 'central' ? 'flame' : 'plain', leaves: 'open', t, ...S.frame }),
          );
        if (g.fine && H === S.wall) g.ink(W[0], W[1], { p: W[2]?.p, age: 0.4 }).box(0, 0, 0.06, L, 0.45, 0.12, { top: [1, 0.6] }).box(0, H - 0.35, 0.05, L, 0.2, 0.12, { under: true }); // prettier-ignore
      });
    for (const [z, a, k] of [
      [in1, 0, S.open === 'half' ? 0 : S.front],
      [in0, 180, S.back],
    ])
      // prettier-ignore
      if (S.open !== 'half' || a)
        g.at(0, 0, z, a, 1, (g) => {
          const holes = k ? xs(k).map((x, i) => ({ x, y: 0, w: door.w * (i && k === 3 ? 0.8 : 1), h: door.h * (i && k === 3 ? 0.88 : 1) })) : [];
          wall(g, bw, S.wall, t, holes, { mat: W[0], colour: W[1], o: W[2], inside: IN });
          for (const q of holes) g.at(q.x, 0, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: S.style === 'central' ? 'spire' : 'flame', leaves: 'open', t, sill: false, ...S.frame }));
          // under the porch, beside the middle door, the shoes of those inside
          const room = k > 1 ? bw * (k === 2 ? 0.25 : 0.33) - door.w : bw / 2 - door.w / 2 - 0.5;
          if (k && !a && g.fine && (S.porch[0] || walk) && S.shoes !== false && room > 0.6)
            g.at((k === 2 ? -bw * 0.25 : 0) + door.w / 2 + 0.45, 0, t / 2 + 0.32, 0, 1, (g) => slippers(g, min(7, Math.floor(room / 0.27)), seedOf(S.w, S.l, S.wall)));
        });
    g.pop();
  }
  // ---- roof ----
  const R = { ...S.roof }, over = R.over ?? (lan ? S.w * 0.1 : S.w * 0.08), half = S.w / 2 + over, rise = R.h ?? half * { central: 1.1, lanna: 0.95, isan: 1.05, south: 0.95 }[S.style], eave = R.y ?? E - over * (lan ? 0.45 : 0.3); // prettier-ignore
  // the steps of the ridge stand over the porches, so that the walls end under the main roof; and they drop only so far that you can still walk in
  const out = R.gableOver ?? over, Q = STYLE[S.style], nf = R.front ?? (S.porch[0] ? Q.front : 0), nb = R.back ?? (S.porch[1] ? Q.back : 0), most = max(nf, nb), drop = min(R.drop ?? Q.drop, most ? max(0.02, (eave - F - 1.75) / most / (half * 2)) : 1); // prettier-ignore
  const runs = [
    S.porch[0] ? (S.l / 2 + out - in1 - 0.25) / max(1, nf) : 0.06 * S.l,
    S.porch[1] ? (S.l / 2 + out + in0 - 0.25) / max(1, nb) : 0.06 * S.l,
  ];
  const RO = roof(R.mute ? new g.constructor(0) : g, {
    // mute: only reckoned with; it is drawn in a part of its own
    style: S.style,
    w: half * 2,
    l: S.l + 2 * out,
    y: eave,
    h: rise,
    runs,
    head: F + min(2.5, S.wall * 0.62),
    ...R,
    front: nf,
    back: nb,
    drop,
  });
  // the roof over a column: which of its steps, how much narrower it is there, how high its underside
  const stepAt = (z) => max(0, ...RO.steps.filter(([a, b]) => z > a - C.r * 1.6 && z < b + C.r * 1.6).map((s) => s[2])),
    narrow = (z) => RO.shape(stepAt(z))[0][2] / RO.shape(0)[0][2];
  const under = (x, z = 0) => {
    const T = RO.shape(stepAt(z));
    for (const [a, b, c, d] of T) if (abs(x) <= c + 1e-6) return b + ((d - b) * max(0, abs(x) - a)) / (c - a);
    return T[T.length - 1][3];
  };
  // ---- columns ----
  const rows = [],
    edge = walk ? S.w / 2 - 0.35 : bw / 2 - (S.open === true ? 0.1 : 0);
  for (let i = 0; i <= S.bays; i++) {
    const z = -S.l / 2 + 0.45 + ((S.l - 0.9) * i) / S.bays, porch = z > in1 + 0.2 || z < in0 - 0.2, k = narrow(z), xs = []; // prettier-ignore
    if (walk || porch || S.open) xs.push(edge * k);
    if (S.aisles && (S.open || porch || (z < in1 - 0.6 && z > in0 + 0.6)))
      xs.push(S.w * (S.aisles > 2 ? 0.3 : 0.22) * k, ...(S.aisles > 2 ? [S.w * 0.13] : []));
    rows.push([z, xs, i]);
  }
  const top = (x, z) => under(x + C.r * 1.8, z) - 0.2; // where a column ends: its capital stays under the slope
  for (const [z, xs] of rows)
    for (const x of xs) {
      const r = x > S.w * 0.4 * narrow(z) ? C.r : C.r * 1.15;
      for (const s of [-1, 1]) g.at(s * x, F, z, 0, 1, (g) => column(g, r, top(x, z) - F, C));
    }
  // an open hall: the shoes stand where one steps up, behind the first columns, to the side of the stair
  if (g.fine && S.open && S.steps && F > 0.2 && S.shoes !== false && S.w / 2 - S.steps / 2 > 1) {
    const n = min(9, Math.floor((S.w / 2 - S.steps / 2 - 0.45) / 0.27));
    g.at(S.steps / 2 + 0.25, F, S.l / 2 - 0.45 - C.r * 1.15 - 0.3, 0, 1, (g) => slippers(g, n, seedOf(S.w, S.l, S.wall)));
  }
  if (g.fine) {
    // beams from column to column, and across the nave under each pair
    const [timber, tone] = S.beam || (S.style === 'central' ? ['lacquer', 0x7a1f14] : ['teak', 0x5a3418]);
    g.ink(timber, tone, { age: 0.2, q: 1 });
    for (let i = 1; i < rows.length; i++) {
      const [z0, a] = rows[i - 1], [z1, b] = rows[i]; // prettier-ignore
      if (stepAt(z0) !== stepAt(z1) || a.length !== b.length) continue;
      a.forEach((x, k) =>
        [-1, 1].forEach((s) => g.beam([s * x, top(x, z0) - 0.1, z0], [s * b[k], top(b[k], z1) - 0.1, z1], 0.18, 0.26)),
      );
    }
    if (S.aisles)
      for (const [z, xs] of rows) {
        const x = xs[xs.length > 2 ? 1 : xs.length - 1];
        if (!x || (xs.length < 2 && !S.open && z < in1 - 0.6 && z > in0 + 0.6 && !lan)) continue;
        const y = top(x, z) - 0.35;
        g.beam([-x, y, z], [x, y, z], 0.2, 0.3);
        if (!lan && !S.trusses) continue;
        // the open truss of the north: king post, a second beam, short posts under it
        const t = under(0, z) - 0.3, m = y + (t - y) * 0.42; // prettier-ignore
        g.beam([-x * 0.5, m, z], [x * 0.5, m, z], 0.14, 0.2).beam([0, y, z], [0, t, z], 0.16, 0.16);
        for (const s of [-1, 1]) g.beam([s * x * 0.45, y, z], [s * x * 0.45, m, z], 0.12, 0.12);
      }
    if (!lan && S.aisles && S.ceiling !== false && !S.open) {
      // a flat ceiling over the nave: vermilion with gilded stars
      const a = S.w * 0.22, y = min(top(a, in1 - 1), top(a, in0 + 1)) - 0.2; // prettier-ignore
      g.ink('stencil', 0x7a1a14, { age: 0.1 }).quad([-a, y, in0 + t], [a, y, in0 + t], [a, y, in1 - t], [-a, y, in1 - t], {
        ao: 0.45,
      });
    }
  }
  if (S.brackets !== false && g.fine && !walk && S.open !== true) {
    const n = max(1, round(L / bay));
    for (const s of [1, -1]) for (let i = 0; i <= n; i++) g.at((s * bw) / 2, E - S.wall * 0.42, in0 + 0.3 + ((L - 0.6) * i) / n, s * 90, 1, (g) => bracket(g, S.wall * 0.36, over * 1.15, S.style === 'central' ? 'gold' : 'carving', { age: 0.3 })); // prettier-ignore
  }
  // ---- the altar ----
  if (S.altar) {
    const z = (S.open === true ? -S.l / 2 + bay * 0.8 : in0 + t) + S.w * 0.17;
    g.push().move(0, F, z);
    typeof S.altar === 'function'
      ? S.altar(g)
      : altar(g, S.w * 0.42, min(S.wall * 0.62, S.w * 0.34), {
          manner: lan ? 'lanna' : 'sukhothai',
          posts: rows.flatMap(([pz, xs]) => (abs(pz - z) < S.w * 0.4 ? xs.map((x) => [x, pz - z, C.r * 1.15]) : [])),
          room: S.open ? S.w / 2 : bw / 2 - t,
        });
    g.pop();
  }
  return { floor: F, eaves: eave, ridge: eave + rise, front: S.l / 2, walls: { x: bw / 2, z0: in0, z1: in1 }, roof: RO, under };
}
/** An altar: a throne in tiers with an image on it, smaller images at its sides, vases of lotus, candles, a rug before it. w: width, h: height of the image to its crown
 *  attend: false, or where the small ones stand ([x, z] in the frame of the altar); posts: columns near it, [x, z, radius]: the small ones step out of their way, as far as room metres from the middle */
export function altar(
  g,
  w,
  h,
  {
    skin = 'gold',
    manner = 'sukhothai',
    pose = 'earth',
    attend = true,
    robe = 0xd9781a,
    rug = true,
    posts = [],
    room = 1e9,
  } = {},
) {
  const b = h * 0.42;
  g.push();
  for (const [k, y, t] of [[1, 0, 0.5], [0.82, 0.5, 0.5]]) g.push().move(0, b * y, 0).ink('gold', undefined, { age: 0.2, glow: 0.5 }).courses(square(h * 1.25 * k, h * 0.85 * k), lotus(b * t, h * 0.05)).pop(); // prettier-ignore
  g.at(0, b, 0, 0, 1, (g) => buddha(g, h, { skin, manner, pose, robe, base: 0.14, o: { glow: 0.7 } }));
  const f = h * 0.62;
  if (!g.fine) return (alight(g, min(w * 0.8, h * 1.6) * 0.9, 0.72, f + h * 0.25), g.pop());
  if (attend) {
    let [ax, az] = attend.length ? attend : [w * 0.42, h * 0.1];
    const free = (x, z) => !posts.some(([px, pz, r]) => abs(x - abs(px)) < r + h * 0.22 && abs(z - pz) < r + h * 0.19);
    // best outside of the columns, where one sees them from the middle; in a narrow hall a little back or forth between two columns
    if (!free(ax, az)) {
      const out = max(...posts.map(([x, , r]) => abs(x) + r)) + h * 0.24;
      if (out + h * 0.22 < room) ax = out;
      else [ax, az] = [0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((d) => [ax, az + d * h]).find((q) => free(...q)) ?? [ax, az];
    }
    g.both((g) => {
      g.push().move(ax, 0, az).ink('gold', undefined, { age: 0.3 }).courses(square(h * 0.4, h * 0.34), lotus(b * 0.7, h * 0.025)).pop(); // prettier-ignore
      g.at(ax, b * 0.7, az, 0, 1, (g) => buddha(g, h * 0.42, { skin: 'bronze', manner, pose: 'earth', base: 0.12, eyes: false }));
    });
  }
  // the table of offerings
  const z = f + h * 0.25, tw = min(w * 0.8, h * 1.6); // prettier-ignore
  g.ink('door', 0x5a1410, { age: 0.2 }).box(0, 0.32, z, tw, 0.4, 0.55, { under: true });
  g.both((g) => g.box(tw * 0.46, 0, z + 0.2, 0.08, 0.32, 0.08).box(tw * 0.46, 0, z - 0.2, 0.08, 0.32, 0.08));
  offerings(g.push().move(0, 0.72, z), tw * 0.9);
  g.pop();
  if (rug) g.ink('carpet', undefined, { age: 0.5 }).box(0, 0, z + 1.6, tw * 1.2, 0.015, 2);
  return g.pop();
}
// a profile [[r, y], ...] with its corners rounded off: k steps from one point to the next, never thinner than nothing
export const flow = (P, k = 3) => {
  const at = (i) => P[max(0, min(P.length - 1, i))], out = []; // prettier-ignore
  for (let i = 0; i + 1 < P.length; i++)
    for (let j = 0; j < k; j++) {
      const t = j / k, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; // prettier-ignore
      out.push([0, 1].map((q) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q]))))); // prettier-ignore
    }
  out.push(at(P.length - 1));
  return out.map(([r, y]) => [max(0, r), y]);
};
/** candles, a bowl of incense, vases of lotus, along w metres on a table at y = 0 */
// the light of its candles is known even where the table itself is too far away to be drawn
const alight = (g, w, y, z) => g.flames?.push(g.to(-w * 0.2, y, z), g.to(w * 0.2, y, z));
export const offerings = (g, w) => (alight(g, w, 0, 0), g.fine ? g.nook((g) => laid(g, w), 2) : g);
function laid(g, w) {
  g.solid(false);
  g.both((g) => {
    vase(g.push().move(w * 0.42, 0, 0), 0.24);
    g.pop();
    for (const x of [0.12, 0.2, 0.28])
      (candle(g.push().move(w * x, 0, 0.05), 0.2 + x * 0.3 - (g.close ? 0.05 * ((x * 700) % 1) : 0)), g.pop());
  });
  incense(g, 0.11);
  return g.solid(true);
}
/** A bowl of sand with sticks of incense, r: its radius. They burn from the tip down: some are new, some short, of some only the red foot is left */
export function incense(g, r) {
  g.push().size(r / 0.11);
  g.ink('bronze', undefined, { age: 0.3 });
  if (!g.close) {
    g.round([[0.05, 0], [0.09, 0.02], [0.11, 0.09], [0.1, 0.1], [0.092, 0.09]], 14, { least: g.fine ? 14 : 5 }); // prettier-ignore
    if (g.fine) g.ink('plain', 0xa79f92).round([[0.093, 0.09], [0, 0.098]], 10, { least: 10 }); // prettier-ignore
  } else {
    for (let i = 0; i < 3; i++) g.at(0, 0, 0, i * 120 + 30, 1, (g) => g.round(flow([[0, 0], [0.012, 0.002], [0.013, 0.014], [0.02, 0.03], [0, 0.034]], 2), 8, { at: [0, 0.062] })); // prettier-ignore
    g.round([...flow([[0.03, 0.02], [0.075, 0.028], [0.1, 0.055], [0.104, 0.08], [0.096, 0.098]]), [0.108, 0.104], [0.11, 0.109], [0.107, 0.112], [0.094, 0.111], [0.091, 0.09]], 20, { least: 28, full: true }); // prettier-ignore
    g.ink('plain', 0xa79f92).round([[0.093, 0.094], [0.06, 0.099], [0.03, 0.097], [0, 0.101]], 16, { full: true }); // prettier-ignore
  }
  sticks(g, 17, 0.066, 0.092);
  return g.pop();
}
/** An urn of bronze full of sand on three feet, as it stands before a temple for the incense of all who come. r: its radius, about 0.5; at y = 0 */
export function urn(g, r = 0.5) {
  const k = r / 0.5;
  g.push().size(k);
  g.ink('bronze', undefined, { age: 0.45 });
  const cup = [[0, 0.17], [0.2, 0.18], [0.38, 0.27], [0.45, 0.42], [0.42, 0.56], [0.4, 0.63], [0.45, 0.69]]; // prettier-ignore
  g.round([...(g.fine ? flow(cup) : cup), [0.49, 0.705], [0.5, 0.735], [0.48, 0.755], [0.43, 0.75], [0.41, 0.66]], 26, {
    full: true,
    least: g.close ? 48 : 12,
  });
  if (g.fine) {
    for (const [y, q] of [[0.42, 0.452], [0.575, 0.418]]) g.round([[q - 0.02, y - 0.016], [q + 0.006, y - 0.01], [q + 0.01, y], [q + 0.006, y + 0.01], [q - 0.02, y + 0.016]], 26, { full: true, least: g.close ? 48 : 12 }); // prettier-ignore
    for (let i = 0; i < 3; i++) g.at(0, 0, 0, i * 120 + 60, 1, (g) => g.tube([[0, 0.3, 0.33, 0.07], [0, 0.18, 0.37, 0.075], [0, 0.08, 0.35, 0.05], [0, 0.025, 0.38, 0.055], [0, 0, 0.4, 0.05]], 8, { smooth: 2 })); // prettier-ignore
    // a handle on either side, bent up
    g.both((g) => g.tube([[0.43, 0.5, -0.1, 0.022], [0.55, 0.56, -0.1, 0.022], [0.6, 0.72, -0.07, 0.022], [0.6, 0.76, 0, 0.024], [0.6, 0.72, 0.07, 0.022], [0.55, 0.56, 0.1, 0.022], [0.43, 0.5, 0.1, 0.022]], 6, { smooth: 2 })); // prettier-ignore
  }
  g.ink('plain', 0xa79f92).round([[0.42, 0.685], [0.3, 0.7], [0.15, 0.692], [0, 0.705]], 16, { full: true }); // prettier-ignore
  g.pop();
  return g.fine ? g.nook((g) => sticks(g, 46, 0.32 * k, 0.695 * k), 2) : g;
}
/** n sticks of incense standing in sand at height y, up to `wide` from the middle: some new, some short, of some only the red foot */
function sticks(g, n, wide, y) {
  for (let i = 0; i < (g.close ? n : g.fine ? ceil(n * 0.4) : 0); i++) {
    const a = i * 2.4, q = 0.012 + wide * sqrt(i / n), x = q * sin(a), z = q * cos(a), k = (i * 0.618) % 1, h = k < 0.3 ? 0.035 + 0.05 * k : 0.06 + 0.2 * k; // prettier-ignore
    const lean = (0.17 * (0.4 + k)) / (wide + 0.012);
    const on = (t) => [x * (1 + t * lean), y + t, z * (1 + t * lean)];
    if (!g.close) {
      g.ink('plain', 0x7a5c3a).tube([[...on(0), 0.0018], [...on(h), 0.0018]], 3); // prettier-ignore
      continue;
    }
    g.ink('plain', 0xb03030).tube([[...on(0), 0.0011], [...on(min(h, 0.06)), 0.0011]], 4); // prettier-ignore
    if (h < 0.06) continue;
    g.ink('plain', [0x7a5c3a, 0x86683f, 0x6e5236][i % 3]).tube([[...on(0.052), 0.0012], [...on(0.056), 0.002], [...on(h), 0.0019]], 5); // prettier-ignore
    g.ink('lamp', 0xff6a30, { p: 1 }).tube([[...on(h), 0.0019], [...on(h + 0.004), 0.0017]], 5).ink('plain', 0xc9c5bd).tube([[...on(h + 0.004), 0.0018], [...on(h + 0.013 + 0.012 * k), 0.0013]], 4); // prettier-ignore
  }
  return g;
}
export function candle(g, h) {
  g.ink('gold', undefined, { age: 0.2 });
  if (!g.close) {
    g.round([[0.05, 0], [0.05, 0.015], [0.015, 0.03], [0.015, 0.08], [0.035, 0.1]], 8); // prettier-ignore
    g.ink('plain', 0xf0c040, { glow: 0.6 }).tube([[0, 0.1, 0, 0.014], [0, 0.1 + h, 0, 0.012]], 6); // prettier-ignore
    return g.ink('lamp', 0xffb050, { p: 0.9 }).round([[0.001, 0.108 + h], [0.012, 0.127 + h], [0.007, 0.155 + h], [0, 0.185 + h]], 6); // prettier-ignore
  }
  // a turned foot, a dish that catches the wax
  const foot = [[0.05, 0], [0.051, 0.006], [0.046, 0.011], [0.03, 0.017], [0.015, 0.027], [0.012, 0.036], [0.017, 0.044], [0.012, 0.052], [0.011, 0.072], [0.016, 0.084], [0.035, 0.094], [0.037, 0.099], [0.034, 0.1], [0.012, 0.094]]; // prettier-ignore
  g.round(flow(foot, 2), 14, { least: 14, full: true });
  // the wax: its rim stands a little higher than the pool round the wick, and some has run down
  const y = 0.096 + h;
  g.ink('plain', 0xeebf48, { glow: 0.6 }).round([[0.0145, 0.094], [0.0135, y - 0.05], [0.0132, y - 0.004], [0.0118, y], [0.0095, y - 0.003], [0, y - 0.005]], 14, { least: 14, full: true }); // prettier-ignore
  for (const [a, l] of [[0.6, 0.3], [2.9, 0.16], [4.4, 0.45]]) g.tube([[0.0118 * sin(a), y - 0.001, 0.0118 * cos(a), 0.002], [0.0134 * sin(a), y - l * h * 0.5, 0.0134 * cos(a), 0.0024], [0.0138 * sin(a), y - l * h, 0.0138 * cos(a), 0.0034], [0.0138 * sin(a), y - l * h - 0.005, 0.0138 * cos(a), 0.0008]], 5, { smooth: 2 }); // prettier-ignore
  g.ink('plain', 0x2a2019).tube([[0, y - 0.006, 0, 0.0011], [0.0012, y + 0.007, 0, 0.0009]], 4); // prettier-ignore
  return g.ink('lamp', 0xffb050, { p: 0.9 }).round(flow([[0, y + 0.002], [0.0045, y + 0.007], [0.0066, y + 0.016], [0.0045, y + 0.031], [0.0016, y + 0.046], [0, y + 0.054]], 2), 10, { least: 10, full: true }); // prettier-ignore
}
/** A bud of the lotus that stands at its foot in the frame, h: its height. The outer petals are greener and end lower */
export function bud(g, h, colour = 0xf0a8bc) {
  const body = (t) => 0.27 * pow(sin(PI * pow(t, 0.72)), 0.8) * (1 - 0.25 * t) + 0.012;
  if (!g.fine) return g.ink('petal', colour, { p: 1, glow: 0.4 }).round([[0.02, 0], [0.24, 0.28], [0.21, 0.6], [0, 1]].map(([r, y]) => [r * h, y * h]), 6); // prettier-ignore
  // a few steps back: a smooth bud
  if (!g.close)
    return g.ink('plain', tint(colour, 0xffffff, 0.12), { glow: 0.5 }).round(Array.from({ length: 6 }, (_, i) => [(i < 5 ? body(i / 5) + 0.015 : 0) * h, (i / 5) * h]), 8, { least: 8, full: true }); // prettier-ignore
  g.ink('plain', colour, { glow: 0.5 }).round(Array.from({ length: 7 }, (_, i) => [body(i / 6) * h * 0.93 * (i < 6 ? 1 : 0), (i / 6) * h * 0.97]), g.thrift ? 5 : 7, { full: true }); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const out = i > 4, top = out ? 0.62 + 0.06 * (i % 2) : 0.93 + 0.03 * (i % 3), a = (out ? i / 3 : i / 5) * 2 * PI + (out ? 0.5 : 0), half = out ? 0.95 : 0.88; // prettier-ignore
    g.ink('plain', out ? tint(colour, 0xdfe6b4, 0.5) : tint(colour, 0xffffff, 0.12 * (i % 3)), { glow: 0.5 }).sheet((u, v) => {
      const t = v * top, wide = half * pow(max(0, 1 - pow(v, 3.2)), 0.7), b = a + (u * 2 - 1) * wide, r = (body(t) + (out ? 0.026 : 0.012) + 0.016 * v * (1 - abs(u * 2 - 1))) * h; // prettier-ignore
      return [r * sin(b), t * h, r * cos(b)];
    }, g.thrift ? 2 : 4, g.thrift ? 3.5 : 4); // prettier-ignore
  }
  return g;
}
const tint = (a, b, t) => [16, 8, 0].reduce((c, s) => c | (round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);
/** the head of a marigold, r: its radius: frilled petals row over row */
export function marigold(g, x, y, z, r, colour = 0xf0a014) {
  g.ink('plain', colour, { glow: 0.3 });
  if (!g.shows(r * 0.3)) return g.ball(x, y, z, r, r * 0.8, r, 7);
  // one closed skin in seven rows: each comes out to the tips of its petals and goes back in under the next
  return g.at(x, y, z, 0, r, (g) =>
    g.sheet((u, v) => {
      const j = round(v * 14), k = j >> 1, tip = j & 1, wave = cos(u * 28 * PI + (k % 2) * PI + k * 0.4); // prettier-ignore
      const lie = j > 13 ? 0 : 2 - k * 0.29 - tip * (0.17 + 0.09 * wave), l = j > 13 ? 0.88 : tip ? 1 + 0.07 * wave - 0.015 * k : 0.85; // prettier-ignore
      return [l * sin(lie) * sin(-u * 2 * PI), l * cos(lie) * 0.8, l * sin(lie) * cos(-u * 2 * PI)];
    }, 35, 8.75, { wrap: true }),
  ); // prettier-ignore
}
/** a vase of lotus buds, h: height of the vase */
export function vase(g, h, colour = 0xf0a8bc) {
  const up = (P) => P.map(([r, y]) => [r * h, y * h]);
  g.ink('glaze', 0x2a5a8a);
  if (!g.close)
    g.round(up((g.fine ? (P) => flow(P, 2) : (P) => P)([[0.3, 0], [0.34, 0.06], [0.42, 0.35], [0.36, 0.62], [0.16, 0.82], [0.24, 1]])), g.fine ? 16 : 12, { least: g.fine ? 16 : 5, full: true }); // prettier-ignore
  else {
    g.round(up([...flow([[0.23, 0], [0.25, 0.03], [0.24, 0.07], [0.37, 0.25], [0.42, 0.45], [0.36, 0.64], [0.2, 0.78], [0.155, 0.86], [0.18, 0.95], [0.245, 1]]), [0.235, 1.012], [0.17, 0.95], [0.13, 0.84]]), 20, { least: 26, full: true }); // prettier-ignore
    // a line of gold at the foot, the shoulder and the lip
    g.ink('gold', undefined, { age: 0.2 });
    for (const [r, y] of [[0.247, 0.035], [0.297, 0.7], [0.243, 1.004]]) g.round(up([[r, y - 0.012], [r + 0.012, y], [r, y + 0.012]]), 20, { least: 26, full: true }); // prettier-ignore
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = 0.1 + 0.35 * ((i % 3) / 2), x = sin(a) * r * h, z = cos(a) * r * h, y = h * (2.3 - r * 0.9 + (i % 2) * 0.25); // prettier-ignore
    if (!g.shows(h * 0.08)) g.ink('plain', 0x5a7d3c).tube([[x * 0.1, h * 0.8, z * 0.1, h * 0.025], [x, y, z, h * 0.025]], 3); // prettier-ignore
    else g.ink('plain', 0x5a7d3c).tube([[x * 0.12, h * 0.8, z * 0.12, h * 0.022], [x * 0.4, h * 1.35, z * 0.4, h * 0.02], [x, y - h * 0.04, z, h * 0.02]], 5, { smooth: 3 }); // prettier-ignore
    g.at(x, y - h * 0.08, z, 180 - (a * 180) / PI, 1, (g) => bud(g.tilt(r * 38), h * 0.56, i % 4 === 2 ? 0xf2e6e0 : colour));
  }
  return g;
}
/** A sala: an open pavilion on columns, w across and l long */
export const sala = (g, o) => hall(g, { style: 'central', w: 5, l: 7, floor: 0.5, wall: 2.9, bays: 2, porch: [0, 0], aisles: 0, open: true, steps: 1.6, brackets: false, ...o, roof: { laps: 2, front: 0, back: 0, comb: 0.8, ...o?.roof } }); // prettier-ignore
/** A gallery along l metres, a wall at its back (z = 0, looking out towards +z over the court): columns in front, a lean-to roof, images along the wall: seat(g, i) draws one */
export function cloister(
  g,
  l,
  { d = 4, h = 3.4, bay = 3.5, floor: F = 0.6, image, style = 'central', walls = ['wash'], roof: R = {}, close = true } = {},
) {
  const n = max(1, round(l / bay));
  platform(g.push().move(0, 0, d / 2), l, d, F, { moulded: false });
  g.pop();
  const y = F + h - 0.25,
    O = { style, w: d + 1.6, l, y, h: d * 0.62, laps: 1, front: 0, back: 0, comb: 0, chofa: null, board: null, ...R };
  if (close) {
    // the wall at the back goes up to the underside of the roof, which falls away behind it, and no further
    const T = O.section || section(O.w / 2, O.y, O.h, O.laps), a = under(T, d / 2), b = under(T, d / 2 + 0.4), x = l / 2; // prettier-ignore
    g.push().ink(...walls);
    g.quad([-x, F, 0], [x, F, 0], [x, a, 0], [-x, a, 0], { w: F }).quad([x, 0, -0.4], [-x, 0, -0.4], [-x, b, -0.4], [x, b, -0.4]); // prettier-ignore
    g.quad([x, 0, 0], [x, 0, -0.4], [x, b, -0.4], [x, a, 0]).quad([-x, 0, -0.4], [-x, 0, 0], [-x, a, 0], [-x, b, -0.4]);
    g.pop();
  }
  for (let i = 0; i <= n; i++)
    g.at(-l / 2 + 0.25 + ((l - 0.5) * i) / n, F, d - 0.4, 0, 1, (g) => column(g, 0.2, h, { kind: 'square' }));
  if (image) for (let i = 0; i < n; i++) g.at(-l / 2 + ((i + 0.5) * l) / n, F, 0.75, 0, 1, (g) => image(g, i));
  g.push()
    .move(0, 0, d / 2)
    .turn(90);
  roof(g, O);
  return g.pop();
}
/** a row of images' thrones and the like uses throne() of figures.js */
export { throne };
