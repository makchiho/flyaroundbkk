// What stands wholly behind the houses one walks past is not drawn. The fronts of the modelled blocks (js/hero/kit.js) stand on the ground and nothing
// shows through them: from the eye a skyline is made of them before every picture, for every direction how steeply one has to look up to see over
// what stands within so many metres. A box that lies lower and farther off cannot be seen. It is worked out for this very picture, so nothing
// comes late round a corner. Only for the picture itself: shadows and mirrors look from elsewhere.
const N = 4096, // directions all round, each three dots of a phone wide
  TURN = N / (Math.PI * 2),
  RINGS = [6, 10, 16, 25, 40, 65, 100, 160, 260, 400, 650], // metres: what stands nearer than this
  R = RINGS.length,
  FAR = RINGS[R - 1],
  LUMP = 16, // (1 << 4)
  NONE = -1e9,
  top = new Float32Array(N * R),
  low = new Float32Array((N / LUMP) * R), // the lowest of so many directions beside one another
  dx = Float32Array.from({ length: N }, (_, i) => Math.sin((i + 0.5) / TURN - Math.PI)),
  dz = Float32Array.from({ length: N }, (_, i) => Math.cos((i + 0.5) / TURN - Math.PI)),
  sets = new Set(); // { mesh, rows: five numbers a front, see fronts(), next: which fronts go on at a and at b, or -1,
// x0, z0, x1, z1 }
export const behind = { on: true, walls: 0, ms: 0 };
let eye = null, // the camera it was made for, while its picture is drawn
  X = 0,
  Y = 0,
  Z = 0,
  left = 0, // the directions the picture shows, from here so many: only these are worked out
  wide = N,
  row = N, // the same, whole lumps: so many numbers a ring
  sa = 0, // sine and cosine of the picture's left and right edge
  ca = 0,
  sb = 0,
  cb = 0;
// Two points, and all between them, to one side of the picture? (seen from the eye; a picture of less than half the way round)
const aside = (ax, az, bx, bz) =>
  wide < N && ((ax * ca < az * sa && bx * ca < bz * sa) || (ax * cb > az * sb && bx * cb > bz * sb));
/** g: walls as js/hero/kit.js builds them, their arrays still there; mesh: draws them, and says by `visible` whether they are there */
export function fronts(g, mesh) {
  const P = g.attributes.position.array,
    I = g.index.array,
    by = new Map(), // the same stretch of plan -> storeys above one another
    c = (v) => Math.round(v * 50);
  for (let k = 0; k + 5 < I.length; k += 6) {
    // two triangles: a, b, over b; a, over b, over a
    const [a, b, d, a2, d2, e] = I.subarray(k, k + 6);
    if (a !== a2 || d !== d2) continue;
    const [ax, ay, az, bx, by_, bz] = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2]];
    if (P[d * 3] !== bx || P[d * 3 + 2] !== bz || P[e * 3] !== ax || P[e * 3 + 2] !== az) continue; // not upright
    if (Math.hypot(bx - ax, bz - az) < 0.3) continue;
    // which side it is drawn from: the one from where its corners run against the clock
    const up = P[d * 3 + 1] > by_ === P[e * 3 + 1] > ay && P[d * 3 + 1] > by_;
    if (!up) continue;
    const q = [ax, az, bx, bz],
      key = q.map(c).join();
    (by.get(key) || by.set(key, []).get(key)).push([Math.max(ay, by_), Math.min(P[d * 3 + 1], P[e * 3 + 1]), q]);
  }
  // [ax, az, bx, bz, top]. What stands on something, a tower on its shops, costs more to work out than it hides
  const L = [];
  for (const q of by.values()) {
    q.sort((a, b) => a[0] - b[0]);
    if (q[0][0] > 0.3) continue; // one can look under it
    let h = q[0][1];
    for (const [lo, hi] of q) if (lo <= h + 0.05) h = Math.max(h, hi);
    if (h > 2.5) L.push([...q[0][2], h]);
  }
  const n = L.length;
  if (!n) return;
  const from = new Map(), // corner -> the front that begins there
    next = new Int32Array(n * 2).fill(-1),
    s = {
      mesh,
      next,
      rows: Float32Array.from(L.flat()),
      x0: 1e9,
      z0: 1e9,
      x1: -1e9,
      z1: -1e9,
    },
    key = (q, i) => c(q[i]) + ',' + c(q[i + 1]);
  L.forEach((q, k) => from.set(key(q, 0), k));
  L.forEach((q, k) => {
    const o = from.get(key(q, 2));
    if (o !== undefined) ((next[k * 2 + 1] = o), (next[o * 2] = k));
    s.x0 = Math.min(s.x0, q[0], q[2]);
    s.x1 = Math.max(s.x1, q[0], q[2]);
    s.z0 = Math.min(s.z0, q[1], q[3]);
    s.z1 = Math.max(s.z1, q[1], q[3]);
  });
  sets.add(s);
  mesh.addEventListener('removed', () => sets.delete(s));
}
const faces = (q, k, x, z) => (q[k] - x) * (q[k + 3] - q[k + 1]) - (q[k + 1] - z) * (q[k + 2] - q[k]) > 0;
// the fronts of a set drawn into the skyline
function draw(s) {
  const o = s.mesh.matrixWorld.elements,
    x = X - o[12],
    z = Z - o[14],
    q = s.rows,
    h0 = Y - o[13];
  for (let n = 0; n < q.length / 5; n++) {
    const k = n * 5,
      ax = q[k] - x,
      az = q[k + 1] - z,
      bx = q[k + 2] - x,
      bz = q[k + 3] - z,
      ex = bx - ax,
      ez = bz - az,
      D = ax * ez - az * ex; // times the length: how far the eye stands before it
    if (D <= 0 || D * D > FAR * FAR * (ex * ex + ez * ez)) continue; // from inside it is not drawn
    if (aside(ax, az, bx, bz)) continue;
    let a = (Math.atan2(ax, az) + Math.PI) * TURN - 0.5,
      b = (Math.atan2(bx, bz) + Math.PI) * TURN - 0.5;
    if (b - a > N / 2) a += N;
    else if (a - b > N / 2) b += N;
    const turn = a > b,
      lo = turn ? b : a,
      hi = turn ? a : b,
      first = Math.ceil(lo),
      to = Math.floor(hi);
    if (first > to) continue;
    // where a front ends only half a direction may be covered: that counts if the next one goes on from there, as high as the lower of the two
    const at = (w) => {
      const m = s.next[n * 2 + w] * 5;
      return m >= 0 && faces(q, m, x, z) ? Math.min(q[k + 4], q[m + 4]) - h0 : NONE;
    };
    for (let i = first; i <= to; i++) {
      const slot = (i - left) & (N - 1);
      if (slot >= wide) continue;
      let h = q[k + 4] - h0;
      if (i - 0.5 < lo) h = Math.min(h, at(+turn));
      if (i + 0.5 > hi) h = Math.min(h, at(+!turn));
      if (h === NONE) continue;
      const j = i & (N - 1),
        d = D / (dx[j] * ez - dz[j] * ex); // metres to it in this direction
      if (!(d > 1 && d < FAR)) continue; // right before the eye the picture's near end may cut it open
      let r = 0;
      while (RINGS[r] < d) r++;
      const v = h / d;
      if (v > top[r * row + slot]) top[r * row + slot] = v;
    }
    behind.walls++;
  }
}
const close = [];
/** before the picture of this camera is drawn */
export function look(camera) {
  eye = null;
  behind.walls = 0;
  if (!behind.on || !sets.size) return;
  const t = performance.now(),
    m = camera.matrixWorld.elements;
  X = m[12];
  Y = m[13];
  Z = m[14];
  // straight up or down it would show all of them; else its corners say
  const e = camera.projectionMatrixInverse.elements,
    ahead = Math.atan2(-m[8], -m[10]);
  let a = 0,
    b = 0;
  wide = N;
  left = 0;
  if (Math.abs(m[9]) < 0.75) {
    for (let i = 0; i < 4; i++) {
      const u = (i & 1 ? 1 : -1) * e[0] + e[12],
        w = (i & 2 ? 1 : -1) * e[5] + e[13],
        x = m[0] * u + m[4] * w - m[8],
        z = m[2] * u + m[6] * w - m[10];
      let q = Math.atan2(x, z) - ahead;
      if (q > Math.PI) q -= Math.PI * 2;
      else if (q < -Math.PI) q += Math.PI * 2;
      a = Math.min(a, q);
      b = Math.max(b, q);
    }
    if (b - a < 3) {
      left = Math.floor((ahead + a + Math.PI) * TURN) - 3;
      wide = Math.ceil((b - a) * TURN) + 6;
      // a little wider than those directions, as the test need not be sharp
      const p = ahead + a - 6 / TURN,
        q = ahead + b + 6 / TURN;
      [sa, ca, sb, cb] = [Math.sin(p), Math.cos(p), Math.sin(q), Math.cos(q)];
    }
  }
  row = Math.ceil(wide / LUMP) * LUMP;
  close.length = 0;
  for (const s of sets) {
    const o = s.mesh.matrixWorld.elements,
      x = X - o[12],
      z = Z - o[14];
    if (s.mesh.visible && Math.max(s.x0 - x, x - s.x1, s.z0 - z, z - s.z1) < FAR) close.push(s);
  }
  if (!close.length) return;
  top.fill(NONE, 0, row * R);
  for (const s of close) draw(s);
  if (!behind.walls) return;
  for (let k = row; k < row * R; k++) if (top[k - row] > top[k]) top[k] = top[k - row];
  for (let k = 0; k < (row * R) / LUMP; k++) {
    let v = Infinity;
    for (let i = k * LUMP; i < (k + 1) * LUMP; i++) if (top[i] < v) v = top[i];
    low[k] = v;
  }
  eye = camera;
  behind.ms = performance.now() - t;
}
/** the same for a THREE.Box3, while the picture is being made; more: metres it may be higher than it says */
export const covers = (b, more = 0) =>
  !!eye &&
  behind.on &&
  hides((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2 + more, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2, (b.max.z - b.min.z) / 2); // prettier-ignore
/** is this the camera whose picture is being drawn, and does anything stand before it? */
export const looking = (camera) => behind.on && camera === eye;
// Math.atan2(x, z) to a fifth of a direction, which is enough where one more to either side is asked anyway, and several times as fast
function towards(x, z) {
  const p = x < 0 ? -x : x,
    q = z < 0 ? -z : z,
    m = p < q ? p / q : q / (p || 1),
    s = m * m;
  let a = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * m + m;
  if (p >= q) a = Math.PI / 2 - a;
  if (z < 0) a = Math.PI - a;
  return x < 0 ? -a : a;
}
/** Is a box, given by its middle and half its size in metres of the scene, wholly behind the fronts? */
export function hides(x, y, z, a, b, c) {
  x -= X;
  z -= Z;
  const nx = Math.max(Math.abs(x) - a, 0),
    nz = Math.max(Math.abs(z) - c, 0),
    near = Math.sqrt(nx * nx + nz * nz);
  if (near < RINGS[0]) return false;
  let r = 0;
  while (r + 1 < R && RINGS[r + 1] <= near) r++;
  const h = y + b - Y,
    fx = Math.abs(x) + a,
    fz = Math.abs(z) + c,
    v = h > 0 ? h / near : h / Math.sqrt(fx * fx + fz * fz), // as steeply as one has to look to see its highest corner
    mid = towards(x, z),
    m = (Math.round((mid + Math.PI) * TURN - 0.5) - left) & (N - 1);
  if (m < wide && top[r * row + m] < v) return false; // most of what is seen is seen in its middle
  // the widest angle of its four corners to either side
  let lo = 0,
    hi = 0;
  for (let i = 0; i < 4; i++) {
    let w = towards(x + (i & 1 ? a : -a), z + (i & 2 ? c : -c)) - mid;
    if (w > Math.PI) w -= Math.PI * 2;
    else if (w < -Math.PI) w += Math.PI * 2;
    if (w < lo) lo = w;
    if (w > hi) hi = w;
  }
  let from = Math.floor((mid + lo + Math.PI) * TURN) - 1 - left,
    to = Math.ceil((mid + hi + Math.PI) * TURN) + 1 - left;
  if (wide < N) {
    // of these the ones inside the picture
    to -= from;
    from &= N - 1;
    to += from;
    if (to >= N) from = 0; // it reaches round behind the eye
    if (to >= wide) to = wide - 1;
  }
  // whole lumps first, and one by one only where a lump is not enough (row is N where the directions go all the way round)
  for (let i = from >> 4; i <= to >> 4; i++) {
    if (low[(r * row) / LUMP + (i & (N / LUMP - 1))] >= v) continue;
    for (let k = Math.max(from, i * LUMP), e = Math.min(to, i * LUMP + LUMP - 1); k <= e; k++)
      if (top[r * row + (k & (N - 1))] < v) return false;
  }
  return true;
}
const gone = [];
/** a whole shape that lies behind the fronts is left out of this picture; box: how much room it takes, x and z: moved so far */
export function drop(o, box, x = 0, z = 0) {
  if (!eye || !o.visible || !behind.on) return;
  const { min: a, max: b } = box;
  if (!hides((a.x + b.x) / 2 + x, (a.y + b.y) / 2, (a.z + b.z) / 2 + z, (b.x - a.x) / 2, (b.y - a.y) / 2, (b.z - a.z) / 2))
    return;
  o.visible = false;
  gone.push(o);
}
/** the picture is drawn */
export function done() {
  eye = null;
  for (const o of gone) o.visible = true; // the river may still show it, and others ask whether it is there
  gone.length = 0;
}
