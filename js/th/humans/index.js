// Whole people out of files: shape, skeleton, face, recorded movements. Made by tools/people from Microsoft Rocketbox (MIT, files/LICENSE.txt).
// No three.js here: plain arrays, for a worker, Node or a page. How to use it: README.md
const TYPES = {
  i2: Int16Array,
  u2: Uint16Array,
  u4: Uint32Array,
  u1: Uint8Array,
  i1: Int8Array,
  f4: Float32Array,
};
export const HERE = new URL('./files/', import.meta.url).href;
export function read(buffer) {
  const n = new DataView(buffer).getUint32(4, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, n)));
  return {
    ...head,
    get(name) {
      const a = head.at[name];
      return a && new TYPES[a[2]](buffer, 8 + n + a[0], a[1]);
    },
  };
}
const kept = new Map();
/** a person ('man') or the movements ('moves-m', 'moves-f'), fetched once */
export function file(name, from = HERE) {
  const url = from + name + '.bin';
  if (!kept.has(url))
    kept.set(
      url,
      fetch(url).then(async (r) => {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return read(await r.arrayBuffer());
      }),
    );
  return kept.get(url);
}
/** the corners of a person as numbers for a graphics card: metres, y up, z the way they face, x to their own left, soles at 0 */
export function corners(h) {
  const n = h.corners,
    p = h.get('p'),
    u = h.get('uv'),
    m = h.get('n'),
    t = h.get('t'),
    b = h.get('bones'),
    s = h.get('shares'),
    ball = ['LEye', 'REye', 'eyeL', 'eyeR'].map((b) => h.bones.indexOf(b)),
    position = Float32Array.from(p, (q) => q * h.unit),
    uv = Float32Array.from(u, (q) => q * h.uvs),
    normal = new Float32Array(n * 4); // the fourth: 1 on an eyeball
  for (let i = 0; i < n; i++) {
    for (let e = 0; e < 3; e++) normal[i * 4 + e] = m[i * 3 + e] / 127;
    for (let e = 0; e < 4; e++) if (ball.includes(b[i * 4 + e]) && s[i * 4 + e] > 127) normal[i * 4 + 3] = 1;
  }
  return {
    position,
    normal,
    uv,
    tangent: t && Float32Array.from(t, (q) => q / 127),
    colour: h.get('colour'),
    bones: b,
    shares: s,
    index: h.get('index'),
    rest: { position: position.slice(), normal: normal.slice() },
  };
}
/**
 * the triangles of a level with bare feet in place of the shoes, for the same corners (a second index); undefined where a figure has none:
 * the shoes are the last h.shoe[level] numbers of its list, `foot` the feet
 */
export function barefoot(h, level = 0) {
  const all = h.get('index' + (level || '')),
    feet = h.get('foot');
  if (!feet || !h.shoe?.[level]) return undefined;
  const legs = all.length - h.shoe[level],
    a = new all.constructor(legs + feet.length);
  a.set(all.subarray(0, legs));
  a.set(feet, legs);
  return a;
}
const TWO = { blink: ['blinkL', 'blinkR'] };
/** the face: how = { blink, open, smile, ... } 0..1 each (names: h.shapes); c out of corners(), the person's own copy. Says whether anything changed */
export function face(h, c, how) {
  const w = {};
  for (const [k, x] of Object.entries(how)) for (const q of TWO[k] ?? [k]) if (h.shapes[q]) w[q] = Math.max(w[q] ?? 0, x);
  let same = true;
  for (const k in h.shapes) if (Math.abs((w[k] ?? 0) - (c.face?.[k] ?? 0)) > 0.002) same = false;
  if (same) return false;
  c.face = w;
  c.position.set(c.rest.position);
  c.normal.set(c.rest.normal);
  for (const [k, x] of Object.entries(w)) {
    if (Math.abs(x) < 0.002) continue;
    const i = h.get(k + '.i'),
      p = h.get(k + '.p'),
      n = h.get(k + '.n');
    for (let j = 0; j < i.length; j++)
      for (let e = 0; e < 3; e++) {
        c.position[i[j] * 3 + e] += p[j * 3 + e] * h.fine * x;
        c.normal[i[j] * 4 + e] += (n[j * 3 + e] / 63) * x;
      }
  }
  return true;
}
// ---- the skeleton ----
/** a pose: for every bone its turn (x, y, z, w) and its place in its parent, metres; begins as the pose the body was modelled in */
export const pose = (h) => ({
  q: Float32Array.from(h.get('bone.q')),
  t: Float32Array.from(h.get('bone.p')),
});
/**
 * a moment of a recorded movement, into P. moves: the file of the same sex; t: seconds; whoever is taller takes longer steps: k = hip height by theirs.
 * The way that was covered is left out (a walk stays on the spot) unless `way`; how far a round goes: moves.clips[clip].go, metres, times k
 */
export function sample(h, moves, clip, t, P, way = false, raw = false) {
  const c = moves.clips[clip],
    k = h.hips ?? (h.hips = h.get('bone.p')[1] / moves.hip),
    last = c.n - 1;
  let f = t * c.fps;
  f = c.loop ? ((f % last) + last) % last : Math.min(Math.max(f, 0), last);
  const i = Math.min(Math.floor(f), last - 1),
    w = f - i,
    q = moves.get(clip + '.q'),
    still = moves.get(clip + '.s'),
    d = moves.get(clip + '.t'),
    r = moves.get(clip + '.r'),
    n = c.turns.length,
    rest = h.get('bone.p');
  // movements may know other bones than this person has, or in another order
  h.know ??= new Map();
  if (!h.know.has(moves))
    h.know.set(moves, h.bones.join() === moves.bones.join() ? null : moves.bones.map((b) => h.bones.indexOf(b)));
  const my = h.know.get(moves),
    to = (b) => (my ? my[b] : b);
  for (let j = 0; j < c.still.length; j++) {
    const o = to(c.still[j]) * 4;
    if (o >= 0) for (let e = 0; e < 4; e++) P.q[o + e] = still[j * 4 + e] / 32767;
  }
  for (let j = 0; j < n; j++) {
    const a = (i * n + j) * 4,
      b = a + n * 4,
      o = to(c.turns[j]) * 4;
    if (o < 0) continue;
    let l = 0;
    for (let e = 0; e < 4; e++) l += (P.q[o + e] = q[a + e] * (1 - w) + q[b + e] * w) ** 2;
    l = 1 / Math.sqrt(l);
    for (let e = 0; e < 4; e++) P.q[o + e] *= l;
  }
  P.t.set(rest);
  const m = c.shifts.length;
  for (let j = 0; j < m; j++)
    for (let e = 0; e < 3; e++)
      P.t[to(c.shifts[j]) * 3 + e] += (d[(i * m + j) * 3 + e] * (1 - w) + d[((i + 1) * m + j) * 3 + e] * w) * 1e-4;
  const g = way ? 0 : f / last;
  for (let e = 0; e < 3; e++) P.t[e] = ((r[i * 3 + e] * (1 - w) + r[i * 3 + 3 + e] * w) * 1e-4 - (e === 1 ? 0 : c.go[e] * g)) * k;
  if (moves.shared && !raw) {
    const G = ground(h, moves, clip),
      x = (f / last) * MOMENTS,
      j = Math.min(Math.floor(x), MOMENTS - 1),
      at = (a) => a[j] + (a[j + 1] - a[j]) * (x - j);
    P.t[1] += at(G.up) - at(G.down);
    const L = at(G.L), R = at(G.R); // prettier-ignore
    if (Math.abs(L) > 5e-4 || Math.abs(R) > 5e-4) {
      const { W } = matrices(h, P);
      if (Math.abs(L) > 5e-4) bend(h, P, W, 'L', L);
      if (Math.abs(R) > 5e-4) bend(h, P, W, 'R', R);
    }
    if (LAP[clip]) lay(h, P, LAP[clip]);
  }
  return P;
}
const MOMENTS = 48;
/** how high the top of a stool or bench is, metres; h.seat says it for one figure (set it before the first sample or bake) */
export const SEAT = 0.47;
const SEATED = { sit: 1, sit2: 1, sitdown: 1, standup: 1 };
/**
 * movements made for everybody, on the legs of this very person; measured once for a clip, at 49 moments: { up: how far the body is moved so that the foot that carries stands on the floor,
 * down: how far it sits lower, L, R: how far a foot has to be lifted so that it does not go through the floor (less than 0: stretched down to it, seated), speed: metres a second at which the soles do not slide }
 */
export function ground(h, moves, clip) {
  h.grounds ??= new Map();
  const key = moves.sex + clip;
  if (h.grounds.has(key)) return h.grounds.get(key);
  const p = h.get('p'), b = h.get('bones'), s = h.get('shares'), c = moves.clips[clip], P = pose(h), M = new Float32Array(h.parent.length * 12), go = c.loop && c.stride > 0, N = MOMENTS; // prettier-ignore
  h.soles ??= ['L', 'R'].map((k) => {
    const mine = h.bones.map((n) => n === 'foot' + k || n === 'toe' + k || n === 'shin' + k);
    return Array.from({ length: h.corners }, (_, i) => i).filter((i) => p[i * 3 + 1] * h.unit < 0.03 && mine[b[i * 4]]);
  });
  // what one sits on: behind the hips, not an apron or a skirt that hangs in front or lower
  const joint = h.bones.indexOf('thighL') * 12, stands = matrices(h, pose(h)).W; // prettier-ignore
  h.under ??= Array.from({ length: h.corners }, (_, i) => i).filter((i) => h.bones[b[i * 4]] === 'hips' && s[i * 4] > 150 && p[i * 3 + 2] * h.unit < stands[joint + 11] - 0.02 && p[i * 3 + 1] * h.unit > stands[joint + 7] - 0.13); // prettier-ignore
  const corner = (i, r) => {
    let y = 0;
    for (let e = 0; e < 4; e++) {
      const w = s[i * 4 + e] / 255,
        j = b[i * 4 + e] * 12 + r;
      if (w) y += w * ((M[j] * p[i * 3] + M[j + 1] * p[i * 3 + 1] + M[j + 2] * p[i * 3 + 2]) * h.unit + M[j + 3]);
    }
    return y;
  };
  const seen = [], hip = [], under = []; // prettier-ignore
  for (let k = 0; k <= N; k++) {
    sample(h, moves, clip, (k / N) * c.secs * 0.9999, P, false, true);
    matrices(h, P, undefined, M);
    seen.push(h.soles.map((l) => ({ y: l.map((i) => corner(i, 4)), z: l.map((i) => corner(i, 8)) })));
    hip.push(P.t[1]);
    if (SEATED[clip]) {
      // from the joint of the hip to what one sits on: measured, but never less or more than bodies have (an apron is not a body)
      const y = h.under.map((i) => corner(i, 4)).sort((a, b) => a - b), at = P.t[1] + (stands[joint + 7] - stands[7]); // prettier-ignore
      under.push(at - Math.min(Math.max(at - (y[Math.floor(y.length * 0.02)] ?? at), 0.085), 0.115));
    }
  }
  const low = seen.map((q) => q.map((f) => Math.min(...f.y))),
    out = { up: new Float32Array(N + 1), down: new Float32Array(N + 1), L: new Float32Array(N + 1), R: new Float32Array(N + 1), speed: 0 }; // prettier-ignore
  // who carries: the foot that goes back; of two the lower one. How fast: the parts of its sole that touch the floor
  const back = [];
  for (let k = 0; k <= N; k++) {
    const a = go ? (k + N - 1) % N : Math.max(k - 1, 0), e = go ? (k + 1) % N : Math.min(k + 1, N), dt = (go ? 2 : Math.max(e - a, 1)) * (c.secs / N); // prettier-ignore
    const v = [0, 1].map((f) => {
      let sum = 0, n = 0; // prettier-ignore
      seen[k][f].y.forEach((y, i) => y < low[k][f] + 0.006 && ((sum += seen[a][f].z[i] - seen[e][f].z[i]), n++));
      return sum / Math.max(n, 1) / dt;
    });
    const f = go && v[0] > 0 !== v[1] > 0 ? (v[0] > 0 ? 0 : 1) : low[k][0] < low[k][1] ? 0 : 1;
    back.push([v[f], low[k][f]]);
    out.up[k] = -low[k][f];
  }
  const fast = go && c.stride / c.secs > 2.2;
  if (go) {
    const down = Math.min(...back.map((q) => q[1])),
      v = back.filter((q) => q[0] > 0 && (!fast || q[1] < down + 0.02)).map((q) => q[0]).sort((a, b) => a - b); // prettier-ignore
    const some = v.slice(Math.floor(v.length * 0.2), Math.ceil(v.length * 0.8));
    out.speed = some.reduce((a, b) => a + b, 0) / Math.max(some.length, 1);
    if (fast) out.up.fill(-down); // both feet are in the air for a while
    else for (let n = 0; n < 3; n++) out.up.set(out.up.map((_, k) => (out.up[(k + N - 1) % N] + 2 * out.up[k % N] + out.up[(k + 1) % N]) / 4)); // prettier-ignore
  } else if (!SEATED[clip]) out.up = out.up.map((q) => Math.max(q, 0));
  if (SEATED[clip]) {
    // from standing to sitting: the lower the hips, the more of the way down to the seat
    const sits = clip === 'standup' ? 0 : N, top = h.get('bone.p')[1], much = under[sits] + out.up[sits] - (h.seat ?? SEAT); // prettier-ignore
    out.down = out.down.map((_, k) => much * Math.min(Math.max((top - hip[k]) / Math.max(top - hip[sits], 0.05), 0), 1));
  }
  for (let k = 0; k <= N; k++)
    ['L', 'R'].forEach(
      (n, f) => (out[n][k] = Math.max(SEATED[clip] ? -Math.abs(out.down[k]) : 0, -(low[k][f] + out.up[k] - out.down[k]))),
    );
  h.grounds.set(key, out);
  return out;
}
/** lifts a foot by so many metres and leaves it as it is turned: the knee bends */
function bend(h, P, W, k, much) {
  const at = (b) => h.bones.indexOf(b) * 12, place = (b) => [W[at(b) + 3], W[at(b) + 7], W[at(b) + 11]], rows = (b) => [0, 4, 8].map((e) => [W[at(b) + e], W[at(b) + e + 1], W[at(b) + e + 2]]); // prettier-ignore
  const A = place('thigh' + k), B = place('shin' + k), C = place('foot' + k), goal = v.add(C, [0, much, 0]), l1 = Math.hypot(...v.sub(B, A)), l2 = Math.hypot(...v.sub(C, B)); // prettier-ignore
  let u = v.sub(goal, A);
  const r = Math.min(Math.hypot(...u), (l1 + l2) * 0.9995),
    n = (l1 * l1 - l2 * l2 + r * r) / (2 * r);
  u = v.unit(u);
  // the knee stays on the side where it is; a straight leg bends forward
  let out = v.sub(B, A);
  out = v.add(
    v.add(out, u, -v.dot(out, u)),
    v.add(
      rows('thigh' + k).map((q) => q[2]),
      u,
      0,
    ),
    0.02,
  );
  out = v.unit(v.add(out, u, -v.dot(out, u)));
  const knee = v.add(v.add(A, u, n), out, Math.sqrt(Math.max(l1 * l1 - n * n, 0))), end = v.add(A, u, r); // prettier-ignore
  const thigh = times(from(v.sub(B, A), v.sub(knee, A)), rows('thigh' + k)), shin = times(from(v.sub(C, B), v.sub(end, knee)), rows('shin' + k)), foot = rows('foot' + k); // prettier-ignore
  const hips = rows(h.bones[h.parent[at('thigh' + k) / 12]]);
  for (const [b, up, own] of [['thigh', hips, thigh], ['shin', thigh, shin], ['foot', shin, foot]]) P.q.set(turned(within(up, own)), (at(b + k) / 12) * 4); // prettier-ignore
}
/** the smallest turn that brings direction a to b, and two turns one after the other; the turn T as seen from R */
function from(a, b) {
  a = v.unit(a);
  b = v.unit(b);
  const x = v.cross(a, b), c = v.dot(a, b), k = 1 / (1 + c); // prettier-ignore
  return [[c + k * x[0] * x[0], k * x[0] * x[1] - x[2], k * x[0] * x[2] + x[1]], [k * x[0] * x[1] + x[2], c + k * x[1] * x[1], k * x[1] * x[2] - x[0]], [k * x[0] * x[2] - x[1], k * x[1] * x[2] + x[0], c + k * x[2] * x[2]]]; // prettier-ignore
}
const times = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const within = (R, T) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => R[0][i] * T[0][j] + R[1][i] * T[1][j] + R[2][i] * T[2][j])); // prettier-ignore
// seated with the hands on the legs: how far towards the knee the palm lies, 0 hip to 1 knee
const LAP = { sit: 0.55, sit2: 0.86 };
const v = { sub: (a, b) => a.map((q, i) => q - b[i]), add: (a, b, k = 1) => a.map((q, i) => q + b[i] * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit: (a) => a.map((q) => q / Math.hypot(...a)), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }; // prettier-ignore
/** lays both hands on the legs of this very person: legs, skirts and aprons are of different thickness, so their upper side is measured once at eleven places between hip and knee */
function lay(h, P, wanted) {
  const { W, M } = matrices(h, P),
    at = (b) => h.bones.indexOf(b) * 12,
    place = (b) => [W[at(b) + 3], W[at(b) + 7], W[at(b) + 11]];
  if (!h.lap) {
    const p = h.get('p'), b = h.get('bones'), s = h.get('shares'), leg = h.bones.map((n) => /^(hips|spine1|(thigh|shin)[LR])$/.test(n)); // prettier-ignore
    h.lap = { L: new Float32Array(11), R: new Float32Array(11) };
    for (let i = 0; i < h.corners; i++) {
      let x = 0, y = 0, z = 0, mine = 0; // prettier-ignore
      for (let e = 0; e < 4; e++) {
        const w = s[i * 4 + e] / 255,
          j = b[i * 4 + e] * 12,
          c = (r) => (M[j + r] * p[i * 3] + M[j + r + 1] * p[i * 3 + 1] + M[j + r + 2] * p[i * 3 + 2]) * h.unit + M[j + r + 3];
        if (!w) continue;
        if (leg[b[i * 4 + e]]) mine += w;
        ((x += w * c(0)), (y += w * c(4)), (z += w * c(8)));
      }
      if (mine < 0.7) continue;
      for (const k of 'LR') {
        const A = place('thigh' + k),
          D = v.sub(place('shin' + k), A);
        for (let e = 0; e < 11; e++) {
          const q = v.add(A, D, e / 10);
          if (Math.hypot(x - q[0], z - q[2]) < 0.05) h.lap[k][e] = Math.max(h.lap[k][e], y - q[1]);
        }
      }
    }
  }
  for (const k of 'LR') {
    const side = k === 'L' ? 1 : -1, A = place('thigh' + k), D = v.sub(place('shin' + k), A), along = v.unit(D), S = place('arm' + k), E = place('fore' + k), H = place('hand' + k), l1 = Math.hypot(...v.sub(E, S)), l2 = Math.hypot(...v.sub(H, E)); // prettier-ignore
    let goal, u, r;
    for (let at = wanted; at > 0.2; at -= 0.03) {
      const e = Math.min(Math.floor(at * 10), 9),
        up = h.lap[k][e] + (h.lap[k][e + 1] - h.lap[k][e]) * (at * 10 - e);
      goal = v.add(v.add(v.add(A, D, at), along, -0.085), [0, up + 0.02, 0]);
      u = v.sub(goal, S);
      r = Math.hypot(...u);
      if (r < (l1 + l2) * 0.98) break; // too far for these arms: the hand lies nearer to the body
    }
    r = Math.min(r, (l1 + l2) * 0.98);
    u = v.unit(u);
    goal = v.add(S, u, r);
    const n = (l1 * l1 - l2 * l2 + r * r) / (2 * r),
      out = [0.75 * side, -0.35, -0.5],
      elbow = v.add(v.add(S, u, n), v.unit(v.add(out, u, -v.dot(out, u))), Math.sqrt(Math.max(l1 * l1 - n * n, 0)));
    // rows of a bone's turn that runs along d with the palm down; then as a turn in its parent
    let up = at(h.bones[h.parent[at('arm' + k) / 12]]);
    let R = [0, 4, 8].map((e) => [W[up + e], W[up + e + 1], W[up + e + 2]]);
    for (const [b, d] of [
      ['arm', v.unit(v.sub(elbow, S))],
      ['fore', v.unit(v.sub(goal, elbow))],
      ['hand', along],
    ]) {
      // prettier-ignore
      const x = d.map((q) => q * side), y = v.unit(v.add([0, 1, 0], x, -x[1])), z = v.cross(x, y), T = [0, 1, 2].map((e) => [x[e], y[e], z[e]]); // prettier-ignore
      P.q.set(turned(within(R, T)), (at(b + k) / 12) * 4);
      R = T;
    }
  }
}
/** rows of a turn as x, y, z, w */
function turned(m) {
  const t = m[0][0] + m[1][1] + m[2][2];
  if (t > 0) {
    const s = 2 * Math.sqrt(t + 1);
    return [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4];
  }
  const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = 2 * Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]), q = []; // prettier-ignore
  q[i] = s / 4;
  q[j] = (m[j][i] + m[i][j]) / s;
  q[k] = (m[k][i] + m[i][k]) / s;
  q[3] = (m[k][j] - m[j][k]) / s;
  return q;
}
/** P goes over into Q by w, 0..1; only: numbers of the bones it is about, all if left out */
export function blend(P, Q, w, only) {
  const n = P.t.length / 3;
  for (let j = 0; j < (only?.length ?? n); j++) {
    const b = only ? only[j] : j,
      o = b * 4;
    let s = 0,
      l = 0;
    for (let e = 0; e < 4; e++) s += P.q[o + e] * Q.q[o + e];
    s = s < 0 ? -w : w;
    for (let e = 0; e < 4; e++) l += (P.q[o + e] = P.q[o + e] * (1 - w) + Q.q[o + e] * s) ** 2;
    l = 1 / Math.sqrt(l);
    for (let e = 0; e < 4; e++) P.q[o + e] *= l;
    for (let e = 0; e < 3; e++) P.t[b * 3 + e] = P.t[b * 3 + e] * (1 - w) + Q.t[b * 3 + e] * w;
  }
  return P;
}
const mul = (a, i, b, j, o, k) => {
  // rows of three by four: o = a after b
  for (let r = 0; r < 3; r++) {
    const x = a[i + r * 4],
      y = a[i + r * 4 + 1],
      z = a[i + r * 4 + 2];
    for (let c = 0; c < 4; c++)
      o[k + r * 4 + c] = x * b[j + c] + y * b[j + 4 + c] + z * b[j + 8 + c] + (c === 3 ? a[i + r * 4 + 3] : 0);
  }
};
/** where every bone is: rows of 3 x 4 numbers in W; and in M what moves the corners there: a corner p goes to the sum of share * M[bone] * p */
export function matrices(h, P, W = new Float32Array(h.parent.length * 12), M = new Float32Array(h.parent.length * 12)) {
  const n = h.parent.length,
    L = new Float32Array(12),
    set = (P, b) => {
      const o = b * 4, x = P.q[o], y = P.q[o + 1], z = P.q[o + 2], w = P.q[o + 3], t = b * 3; // prettier-ignore
      L[0] = 1 - 2 * (y * y + z * z);
      L[1] = 2 * (x * y - z * w);
      L[2] = 2 * (x * z + y * w);
      L[3] = P.t[t]; // prettier-ignore
      L[4] = 2 * (x * y + z * w);
      L[5] = 1 - 2 * (x * x + z * z);
      L[6] = 2 * (y * z - x * w);
      L[7] = P.t[t + 1]; // prettier-ignore
      L[8] = 2 * (x * z - y * w);
      L[9] = 2 * (y * z + x * w);
      L[10] = 1 - 2 * (x * x + y * y);
      L[11] = P.t[t + 2]; // prettier-ignore
    },
    run = (P, W) => {
      for (let b = 0; b < n; b++) {
        set(P, b);
        if (h.parent[b] < 0) W.set(L, b * 12);
        else mul(W, h.parent[b] * 12, L, 0, W, b * 12);
      }
      return W;
    };
  if (!h.back) {
    // the way back from the pose the body was modelled in
    const B = run(pose(h), new Float32Array(n * 12));
    h.back = new Float32Array(n * 12);
    for (let b = 0; b < n; b++) {
      const o = b * 12;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) h.back[o + r * 4 + c] = B[o + c * 4 + r];
        h.back[o + r * 4 + 3] = -(B[o + r] * B[o + 3] + B[o + 4 + r] * B[o + 7] + B[o + 8 + r] * B[o + 11]);
      }
    }
  }
  run(P, W);
  for (let b = 0; b < n; b++) mul(W, b * 12, h.back, b * 12, M, b * 12);
  return { W, M };
}
