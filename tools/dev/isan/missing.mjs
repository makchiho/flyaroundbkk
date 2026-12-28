// node tools/dev/isan/missing.mjs PLACE ... [--parts] [--from 0.06] : what is not there from afar. The outlines of the plain model and of the one for near by
// are laid over each other from three sides; named are copies (with --parts the single parts too) of which more than that share is missing in the plain one, or stands
// out in it, by more than a fortieth of the size: a trunk, an arm, legs, a finial. A long tooth or a chain may well be missing: look before you mend.
import { readdirSync, existsSync } from 'node:fs';
const R = new URL('../../../js/th/', import.meta.url),
  { Smith } = await import(R + 'kit/smith.js'),
  { Shape } = await import(R + 'kit/mesh.js'),
  { finish } = await import(R + 'kit/paper.js');
const args = process.argv.slice(2),
  k = args.indexOf('--from'),
  FROM = k < 0 ? 0.06 : +args.splice(k, 2)[1],
  parts = args.includes('--parts'),
  given = args.filter((a) => a !== '--parts'),
  names = given.length ? given : readdirSync(R).filter((n) => existsSync(new URL(n + '/place.js', R))),
  N = 80; // cells across the size of a thing
/** the outline of g seen along the way at angle a round the upright axis, as cells of size c from the corner o */
function outline(g, a, [x0, y0, r], c) {
  const M = new Uint8Array((N + 5) * (N + 5)), ca = Math.cos(a), sa = Math.sin(a), at = (i) => [((g.P[i * 3] * ca + g.P[i * 3 + 2] * sa - x0(ca, sa)) + r) / c + 2, (g.P[i * 3 + 1] - y0) / c + 2]; // prettier-ignore
  for (let i = 0; i < g.i; i += 3) {
    const [A, B, C] = [0, 1, 2].map((k) => at(g.I[i + k])),
      n = Math.ceil(2 * Math.max(Math.hypot(A[0] - B[0], A[1] - B[1]), Math.hypot(B[0] - C[0], B[1] - C[1]), Math.hypot(C[0] - A[0], C[1] - A[1]))) + 1; // prettier-ignore
    if (n > 900) continue;
    for (let u = 0; u <= n; u++)
      for (let v = 0; v <= n - u; v++) {
        const w = n - u - v, x = Math.floor((A[0] * u + B[0] * v + C[0] * w) / n), y = Math.floor((A[1] * u + B[1] * v + C[1] * w) / n); // prettier-ignore
        if (x >= 0 && y >= 0 && x < N + 5 && y < N + 5) M[y * (N + 5) + x] = 1;
      }
  }
  return M;
}
/** the share of A that has nothing of B within two cells */
function lone(A, B) {
  let all = 0, no = 0; // prettier-ignore
  for (let y = 0; y < N + 5; y++)
    for (let x = 0; x < N + 5; x++) {
      if (!A[y * (N + 5) + x]) continue;
      all++;
      let f = 0;
      for (let b = Math.max(0, y - 2); b <= Math.min(N + 4, y + 2) && !f; b++) for (let a = Math.max(0, x - 2); a <= Math.min(N + 4, x + 2); a++) if (B[b * (N + 5) + a]) { f = 1; break; } // prettier-ignore
      if (!f) no++;
    }
  return all ? no / all : 0;
}
const out = [];
for (const id of names)
  try {
    const { place, build } = await import(`${R}${id}/index.js`),
      s = new Smith(place, { grid: { x: -60, z: -60, step: 1, n: 122, m: 122, h: new Float32Array(122 * 122) }, small: true });
    await s.open(build);
    const things = s.P.sets.map((c) => [c.name, c.model, c.small, `${c.rows.length} of them, near ${c.near}`]);
    if (parts) for (const p of s.P.parts) things.push([p.name, p.f, null, `a part, near ${p.near}`]);
    for (const [name, model, small, n] of things) {
      const G = [];
      for (const l of [0, 1]) {
        const g = new Shape(l, small?.[l]);
        await finish(model(g));
        G.push(g);
      }
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (const g of G) for (let i = 0; i < g.i; i++) for (let q = 0; q < 3; q++) { const v = g.P[g.I[i] * 3 + q]; b[q] = Math.min(b[q], v); b[q + 3] = Math.max(b[q + 3], v); } // prettier-ignore
      if (!G[1].i) continue;
      if (b[4] > 0.3 && b[1] < 0) b[1] = 0; // what is in the ground is not seen
      const size = Math.max(b[4] - b[1], Math.hypot(b[3] - b[0], b[5] - b[2])), mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2, o = [(c, s) => mx * c + mz * s, b[1], size / 2]; // prettier-ignore
      let miss = 0, more = 0; // prettier-ignore
      for (const a of [0, Math.PI / 2, 0.7]) {
        const [A, B] = G.map((g) => outline(g, a, o, size / N));
        miss = Math.max(miss, lone(B, A));
        more = Math.max(more, lone(A, B));
      }
      if (Math.max(miss, more) >= FROM) out.push([miss, `${(100 * miss).toFixed(0)}% missing, ${(100 * more).toFixed(0)}% too much`, id, name, `${size.toFixed(1)} m`, n]); // prettier-ignore
    }
  } catch (e) {
    console.log(id, e.message.slice(0, 120));
  }
for (const [, ...r] of out.sort((a, b) => b[0] - a[0])) console.log(r.join(' / '));
process.exit(0);
