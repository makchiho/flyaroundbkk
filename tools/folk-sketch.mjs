// People of js/th/folk drawn without a browser: real bodies, clothes, poses and things, a plain sun, no cloth shading. For looking at a pose,
// a scene or a hat in half a minute instead of waiting for a picture of the page.
//   node tools/folk-sketch.mjs out.png [--w 700 --h 700 --n 2 --detail .22 --t 3 --region isan] "row([{role:'cook',act:'cook'},{role:'monk'}])" "look(0,1,0,4,20,6,30)" "scene('noodles',3)" "look(...)" ...
// row(list, gap) and scene(name, seed) set the stage, look(x, y, z, distance, turn, tilt, field) takes a picture: turn 0 = from the front.
// people: what folk.put takes (role, act, sit, prop, hat, seed, row, on: more to wear), go: pace in m/s, yaw, mood, eyes.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { serialize, deserialize } from 'node:v8';
import { createHash } from 'node:crypto';
registerHooks({
  resolve: (name, c, next) =>
    name === 'three' ? { url: 'data:text/javascript,export class DataTexture{};export const RGBAFormat=0,FloatType=0;', shortCircuit: true } : next(name, c),
}); // prettier-ignore
const { make } = await import('../js/play/hero/build.js'),
  { wear, BRIM } = await import('../js/th/folk/worn.js'),
  { CUTS } = await import('../js/th/folk/robes.js'),
  { fit } = await import('../js/th/folk/fit.js'),
  { Person } = await import('../js/th/folk/mind.js'),
  { Stir } = await import('../js/th/folk/stir.js'),
  { dressFor, whoIs, read, redress } = await import('../js/th/folk/cast.js'),
  { SCENES } = await import('../js/th/folk/scenes.js'),
  { SHAPES } = await import('../js/th/folk/shapes.js'),
  { PROP } = await import('../js/th/folk/acts.js'),
  { held } = await import('../js/th/folk/hold.js'),
  { BONE, COUNT, rest } = await import('../js/play/hero/rig.js'),
  { Frame } = await import('../js/play/hero/pose.js'),
  { FALLS } = await import('../js/play/hero/falls.js'),
  { dice } = await import('../js/play/online/clock.js');
const a = process.argv.slice(2),
  out = a.shift(),
  o = { w: 700, h: 700, n: 2, detail: 0.22, t: 3, region: 'central' },
  steps = [];
while (a.length) {
  const k = a.shift();
  if (k.startsWith('--')) o[k.slice(2)] = isNaN(+a[0]) ? a.shift() : +a.shift();
  else steps.push(k);
}
const roller = (...n) => {
  let k = 0;
  return () => dice(n[0], ...n.slice(1), k++);
};
// ---- bodies are kept on disk: making one takes a second ----
const store = (process.env.FOLK_CACHE ?? tmpdir()) + '/folk-bodies';
mkdirSync(store, { recursive: true });
const recipe = createHash('md5');
for (const f of ['build', 'form', 'face', 'cloth', 'garments', 'hair', 'shoes', 'rig', '../../th/folk/robes']) recipe.update(readFileSync(new URL(`../js/play/hero/${f}.js`, import.meta.url))); // prettier-ignore
const version = recipe.digest('hex').slice(0, 8);
function body(look) {
  const { on, ...bare } = look,
    file = `${store}/${version}-${createHash('md5')
      .update(JSON.stringify([bare, o.detail]))
      .digest('hex')}`;
  let A = existsSync(file) ? deserialize(readFileSync(file)) : null;
  if (!A) writeFileSync(file, serialize((A = make(bare, o.detail, CUTS))));
  return wear(A, on, o.detail);
}
// ---- the stage: triangles as [positions, normals, colours] ----
let T = { P: [], N: [], C: [] };
const push = (P, N, C) => (T.P.push(...P), T.N.push(...N), T.C.push(...C));
function thing(name, [x, y, z, at], colour = [0.5, 0.5, 0.5]) {
  const s = SHAPES[name](),
    m = (v, w) => [0, 1, 2].map((k) => x[k] * v[0] + y[k] * v[1] + z[k] * v[2] + w * at[k]);
  for (const i of s.index) {
    const c = s.col.slice(i * 4, i * 4 + 4);
    push(m([s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]], 1), m([s.nrm[i * 3], s.nrm[i * 3 + 1], s.nrm[i * 3 + 2]], 0), c[3] > 127 ? colour : c.slice(0, 3).map((q) => q / 255)); // prettier-ignore
  }
}
const stand = (name, x, y, z, yaw, colour, size = 1) => {
  const c = -Math.cos(yaw) * size,
    s = Math.sin(yaw) * size;
  thing(name, [[c, 0, -s], [0, size, 0], [s, 0, c], [x, y, z]], colour); // prettier-ignore
};
function person(q, i) {
  const seed = q.seed ?? dice(i, 5),
    row = new Float32Array(24),
    role = q.role ?? 'walker';
  for (let k = 0; k < 400; k++) {
    // sex: 'f' or 'm', hair: 'scarf' ...: the first one like that
    row.set(q.row ?? dressFor(roller((seed * 1e6) | 0, 1 + k), q.dress ?? role, role === 'win' ? 'win' : 'stand'), 12);
    const r = read(row, 12);
    if ((!q.sex || q.sex === (r.fem > 0.5 ? 'f' : 'm')) && (!q.hair || q.hair === r.hair) && (!q.arm || r.trunk !== 'robe'))
      break;
  }
  if (q.wear) row.set(redress(row.slice(12), q.wear), 12);
  row[8] = seed;
  row[10] = q.sit ? 3 : 2;
  const who = whoIs(row, 12, seed, role, o.region);
  if (q.hat) who.hat = q.hat;
  const p = new Person('p' + i, row, 0, who, [q.x ?? 0, q.y ?? 0, q.z ?? 0]);
  Object.assign(p, { a: null, yaw: q.yaw ?? Math.PI, base: q.act ?? null, seat: q.sit ?? 0, same: q.same, mood: q.mood ?? 'plain', eyes: q.eyes ?? null, act: q.does ?? null, t: q.does ? (q.at ?? 0.8) : 0, point: q.point }); // prettier-ignore
  if (q.go) Object.assign(p, { go: 1, speed: q.go, steps: seed * 7 + (q.step ?? 0) });
  const f = fit(p.look, 0, who);
  if (!f) return console.log('not dressed:', role, i, who.age, row[12]);
  if (q.on) f.look.on = { ...f.look.on, ...q.on };
  if (f.look.on?.hat) f.look.head = { brim: BRIM[f.look.on.hat] };
  const A = body(f.look),
    st = new Stir(p, f.look, f.tall);
  for (let k = 0; k < 3; k++) st.step(k ? 0.03 : 0, o.t);
  const M = new Float32Array(COUNT * 12),
    fold = st.poser.folds();
  st.poser.write(M, 0);
  if (q.raw) {
    // the resting body, or one of the poses the clothes were cut in, for comparison: raw: 'rest' | 'stand' | 'reach' | 'lap'
    const F = new Frame(rest(st.body));
    if (FALLS[q.raw]) F.bend(FALLS[q.raw]());
    else for (let b = 0; b < COUNT; b++) F.m.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], b * 12);
    M.set(F.m);
    for (let b = 0; b < COUNT; b++) M[b * 12 + 3] += p.x;
  }
  for (const { bone, parent } of A.soft ?? []) {
    const k = parent === BONE.head ? 0.12 : 0.65;
    for (let e = 0; e < 12; e++) M[bone * 12 + e] = M[BONE.head * 12 + e] * (1 - k) + M[BONE.chest * 12 + e] * k;
  }
  const n = A.pos.length / 3,
    P = new Float32Array(n * 3),
    N = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const f1 = A.pos[v * 3] > 0 ? fold[0] : fold[1],
      f2 = A.pos[v * 3] > 0 ? fold[2] : fold[3],
      x = [0, 1, 2].map((e) => A.pos[v * 3 + e] + (A.foldA[v * 4 + e] * f1 + A.foldB[v * 4 + e] * f2) * 1e-5),
      m = [0, 1, 2].map((e) => A.nrm[v * 4 + e] / 127 + ((A.turnA[v * 4 + e] * f1 + A.turnB[v * 4 + e] * f2) * 2) / 127);
    if (A.info[v * 4] === 13) for (let e = 0; e < 3; e++) m[e] = A.nrm[v * 4 + e] / 127;
    for (let k = 0; k < 4; k++) {
      const w = A.shares[v * 4 + k] / 255,
        b = A.bones[v * 4 + k] * 12;
      if (w)
        for (let e = 0; e < 3; e++) {
          P[v * 3 + e] += w * (M[b + e * 4] * x[0] + M[b + e * 4 + 1] * x[1] + M[b + e * 4 + 2] * x[2] + M[b + e * 4 + 3]);
          N[v * 3 + e] += w * (M[b + e * 4] * m[0] + M[b + e * 4 + 1] * m[1] + M[b + e * 4 + 2] * m[2]);
        }
    }
  }
  let bad = 0;
  for (const v of A.index) {
    const slot = A.info[v * 4 + 1],
      ao = 0.45 + (0.55 * A.nrm[v * 4 + 3]) / 127,
      stuff = A.info[v * 4];
    if (P[v * 3] !== P[v * 3]) bad++;
    let c = [0, 1, 2].map((e) => f.sheet[slot * 4 + e] * ao);
    if (stuff === 1) {
      // the eye: white, with a dark ring where the iris is
      const u = A.uv[v * 2],
        w = A.uv[v * 2 + 1];
      c = Math.hypot(u, w) < 0.5 ? [0.03, 0.015, 0.01] : [0.62, 0.6, 0.56];
    } else if (stuff === 14 || stuff === 15) c = stuff === 14 ? [0.35, 0.1, 0.09] : [0.7, 0.68, 0.6];
    T.P.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
    T.N.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
    T.C.push(...c);
  }
  if (bad) console.log('!!', bad, 'numbers are not finite');
  const list = q.prop ? [q.prop] : [];
  if (!q.prop) for (const g of [PROP[q.does ?? q.act] ?? []]) for (let k = 0; k < g.length; k += 2) list.push([g[k], g[k + 1] || 'belly']); // prettier-ignore
  for (const [name, where] of list) thing(name, held(name, st.poser, where).map((v) => [...v]), q.colour ?? f.tone); // prettier-ignore
  console.log(role, who.sex, who.age, JSON.stringify(f.look.on ?? {}), f.look.hair.kind, A.index.length / 3, 'triangles');
}
// ---- drawing ----
const { w: W, h: H2 } = o,
  RAD = Math.PI / 180,
  pics = [];
function look(x, y, z, d, turn = 0, tilt = 6, field = 30) {
  const p = turn * RAD, t = tilt * RAD, eye = [x + Math.sin(p) * Math.cos(t) * d, y + Math.sin(t) * d, z + Math.cos(p) * Math.cos(t) * d]; // prettier-ignore
  const f = [x - eye[0], y - eye[1], z - eye[2]], F = f.map((q) => q / d), rl = Math.hypot(F[0], F[2]) || 1e-6, R = [-F[2] / rl, 0, F[0] / rl], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]], k = H2 / 2 / Math.tan((field * RAD) / 2); // prettier-ignore
  const c = new Float32Array(W * H2 * 3), Z = new Float32Array(W * H2).fill(1e9), sun = [0.42 * Math.cos(p) + 0.5 * Math.sin(p), 0.66, 0.6 * Math.cos(p) - 0.42 * Math.sin(p)]; // prettier-ignore
  for (let j = 0; j < H2; j++)
    for (let i = 0; i < W; i++) {
      const dy = F[1] + (U[1] * (H2 / 2 - j)) / k, s = dy < 0 && -eye[1] / dy < 60 ? [0.3, 0.29, 0.27] : [0.55, 0.6, 0.66]; // prettier-ignore
      c.set(s, (j * W + i) * 3);
      if (s[0] < 0.4) Z[j * W + i] = -eye[1] / dy;
    }
  const v = [];
  for (let i = 0; i < T.P.length; i += 9) {
    for (let e = 0; e < 3; e++) {
      const X = T.P[i + e * 3] - eye[0], Y = T.P[i + e * 3 + 1] - eye[1], Q = T.P[i + e * 3 + 2] - eye[2], q = X * F[0] + Y * F[1] + Q * F[2]; // prettier-ignore
      v[e] = [W / 2 + ((X * R[0] + Q * R[2]) * k) / q, H2 / 2 - ((X * U[0] + Y * U[1] + Q * U[2]) * k) / q, q];
    }
    const [A, B, D] = v;
    if (A[2] < 0.05 || B[2] < 0.05 || D[2] < 0.05) continue;
    const S = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]);
    if (Math.abs(S) < 1e-7) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(A[0], B[0], D[0]) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(A[0], B[0], D[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], D[1]) - 0.5)), y1 = Math.min(H2 - 1, Math.floor(Math.max(A[1], B[1], D[1]) - 0.5)); // prettier-ignore
    for (let py = y0; py <= y1; py++)
      for (let px = x0; px <= x1; px++) {
        const u = ((B[0] - A[0]) * (py + 0.5 - A[1]) - (B[1] - A[1]) * (px + 0.5 - A[0])) / S, w = ((px + 0.5 - A[0]) * (D[1] - A[1]) - (py + 0.5 - A[1]) * (D[0] - A[0])) / S, r = 1 - u - w; // prettier-ignore
        if (u < 0 || w < 0 || r < 0) continue;
        const dd = 1 / (r / A[2] + w / B[2] + u / D[2]), j = py * W + px; // prettier-ignore
        if (dd >= Z[j]) continue;
        Z[j] = dd;
        const n = [0, 1, 2].map((e) => r * T.N[i + e] + w * T.N[i + 3 + e] + u * T.N[i + 6 + e]), l = Math.hypot(...n) || 1, side = n[0] * F[0] + n[1] * F[1] + n[2] * F[2] > 0.15 * l ? -1 : 1, L = 0.36 + (0.12 * n[1] * side) / l + 0.95 * Math.max(0, (side * (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2])) / l); // prettier-ignore
        for (let e = 0; e < 3; e++) c[j * 3 + e] = (r * T.C[i + e] + w * T.C[i + 3 + e] + u * T.C[i + 6 + e]) * L;
      }
  }
  pics.push(c);
}
const row = (list, gap = 0.95) => {
  T = { P: [], N: [], C: [] };
  list.forEach((q, i) => person({ x: (i - (list.length - 1) / 2) * gap, ...q }, i));
};
const scene = (name, seed = 1) => {
  T = { P: [], N: [], C: [] };
  const s = SCENES[name](roller(seed, 3));
  // the street is at the back of a scene (z minus): look at it from there
  s.people.forEach((q, i) => person({ ...q, x: -q.x, z: -q.z, yaw: -q.yaw, seed: dice(seed, i) }, i));
  for (const t of s.things) stand(t.name, -t.x, t.y ?? 0, -t.z, (t.yaw ?? 0) + Math.PI, t.colour, t.size);
};
for (const s of steps) new Function('row', 'look', 'scene', 'o', s)(row, look, scene, o);
if (pics.length) {
  const n = Math.min(o.n, pics.length), m = Math.ceil(pics.length / n), w = W * n, h = H2 * m, raw = Buffer.alloc((w * 3 + 1) * h); // prettier-ignore
  pics.forEach((c, i) => {
    for (let y = 0; y < H2; y++) for (let x = 0; x < W * 3; x++) raw[(((i / n) | 0) * H2 + y) * (w * 3 + 1) + 1 + (i % n) * W * 3 + x] = 255 * Math.min(1, Math.max(0, c[y * W * 3 + x])) ** 0.45; // prettier-ignore
  });
  const crc = (b) => { let c = -1; for (const q of b) { c ^= q; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return (c ^ -1) >>> 0; }; // prettier-ignore
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), L = Buffer.alloc(4), C = Buffer.alloc(4); L.writeUInt32BE(d.length); C.writeUInt32BE(crc(b)); return Buffer.concat([L, b, C]); }; // prettier-ignore
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0), head.writeUInt32BE(h, 4), (head[8] = 8), (head[9] = 2); // prettier-ignore
  writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))])); // prettier-ignore
}
