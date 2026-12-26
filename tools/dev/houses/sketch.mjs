// node tools/dev/houses/sketch.mjs out.png "street x z h yaw pitch fov" ... : a quick look at the near houses without a browser: shapes, colours,
// sun; no textures. Signs are yellow or orange, leaves hatched. Streets: row lane old homes village south works civic. 960 x 540 a view, two across
import { fileURLToPath as pathOf } from 'node:url';
import { mkdirSync as folder } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const R = pathOf(new URL('../../../js/th/houses/', import.meta.url)),
  CELLS = (process.env.THAI || process.env.HOME + '/thai') + '/work/houses-cells/';
folder(CELLS, { recursive: true });
const { streets } = await import(R + 'streets.js'),
  { build, Survey, openAt } = await import(R + 'build.js'),
  { M } = await import(R + 'mason.js');
const [out, ...V] = process.argv.slice(2).filter((v) => v !== '--fresh'),
  S = 1250,
  W = 960,
  H = 540,
  n = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k]));
// --cell: real places instead of the test streets; views then are "E,N h yaw pitch fov" in country metres (E,N = UTM 47N minus 665500, 1520000), or
// "E,N road", "E,N road180": on the nearest road, looking along it. Cells are kept in work/houses-cells; --fresh reads them anew. Reading a tile of the
// country takes 2 GB for half a minute: not beside a picture of the whole city
const ci = V.indexOf('--cell'),
  real = ci >= 0 ? (V.splice(ci, 1), true) : false;
let D, at;
const loaded = new Map();
async function realCell(E, N) {
  const { readFileSync } = await import('node:fs'),
    { fileURLToPath } = await import('node:url');
  if (!globalThis.self) {
    globalThis.fetch = async (u) => {
      try {
        const f = String(u);
        return new Response(readFileSync(f.startsWith('file:') ? fileURLToPath(f.split('?')[0]) : f));
      } catch {
        return new Response(null, { status: 404 });
      }
    };
    globalThis.self = {
      name: '',
      location: { href: new URL('../../worker.js', 'file://' + R).href },
      postMessage: (m) => self.answer(m),
    };
    globalThis.document ??= { baseURI: new URL('../../../', 'file://' + R).href };
    await import(new URL('../../worker.js', 'file://' + R).href);
  }
  const cx = Math.floor((E + 25500) / S),
    cy = Math.floor((N + 30000) / S),
    k = cx + '_' + cy;
  if (loaded.has(k)) return loaded.get(k);
  const v8 = await import('node:v8'),
    kept = CELLS + k;
  if (existsSync(kept) && !process.argv.includes('--fresh')) {
    const c = v8.deserialize(readFileSync(kept));
    loaded.set(k, c);
    return c;
  }
  {
    const { readFileSync: rf } = await import('node:fs'),
      mb = /MemAvailable:\s+(\d+)/.exec(rf('/proc/meminfo', 'utf8'))[1] / 1024;
    if (mb < 5000) {
      console.log('only', mb | 0, 'MB free: a country tile would push the browsers of others out of memory; later');
      process.exit(3);
    }
  }
  const tx = cx >> 2,
    ty = cy >> 2,
    own = tx >= 0 && tx <= 10 && ty >= 0 && ty <= 11,
    id = tx + '_' + ty;
  const m = await new Promise((done) => {
    self.answer = done;
    self.onmessage({ data: { id, url: own && readable(new URL('../../../data/t' + id + '.png', 'file://' + R)) } });
  });
  if (m.err) throw new Error(m.err);
  m.cells.forEach((c, i) => loaded.set(tx * 4 + (i % 4) + '_' + (ty * 4 + (i >> 2)), c));
  m.cells.forEach((c, i) => {
    // all the cells of the tile are kept, and what is in them told
    const kk = tx * 4 + (i % 4) + '_' + (ty * 4 + (i >> 2));
    if (!c) return;
    const { a, b, ag, poly, cars, lanes } = c;
    writeFileSync(kept.replace(k, kk), v8.serialize({ a, b, ag, poly, cars, lanes }));
    const [X, Y] = kk.split('_');
    console.log(
      'cell',
      kk,
      'middle',
      X * S - 25500 + S / 2,
      Y * S - 30000 + S / 2,
      'boxes',
      a ? a.length / 4 : 0,
      'outlines',
      poly ? poly.idx?.length || poly.a.length / 5 : 0,
      'lanes',
      (lanes || []).length,
    );
  });
  if (!loaded.get(k)) throw new Error('nothing built in ' + k);
  return loaded.get(k);
}
import { existsSync } from 'node:fs';
const readable = (u) => (existsSync(u) ? u.href : null);
let sv,
  got = new Map();
const files = [];
const survey = (D) =>
  new Survey(
    { a: D.a, b: D.b, ag: D.ag, poly: D.poly, roads: [...(D.cars || []), ...(D.lanes || [])].filter((l) => !l.h && l.c < 8) },
    S,
  );
if (!real) (({ D, at } = streets(S)), (sv = survey(D)));
const sun = [0.45, 0.72, 0.53];
for (const [vi, v] of V.entries()) {
  let [st, x = 0, z = 0, h = 1.65, yaw = 0, pitch = 0, fov = 60] = v.split(/\s+/).map((q, i) => (i ? +q : q));
  const r = Math.PI / 180;
  let ex = x,
    ez,
    g0 = 0,
    road = null;
  if (real) {
    const [E, N] = st.split(',').map(Number);
    [h, yaw, pitch, fov] = [x || 1.65, z, h === 1.65 && v.split(/\s+/).length < 4 ? 0 : h, v.split(/\s+/).length > 4 ? yaw : 60];
    D = await realCell(E, N);
    sv = survey(D);
    got = new Map();
    ex = E + 25500 - (Math.floor((E + 25500) / S) + 0.5) * S;
    ez = -(N + 30000 - (Math.floor((N + 30000) / S) + 0.5) * S);
    if (/road/.test(v)) {
      // stand on the nearest road and look along it, plus the yaw given
      let best = 1e9;
      for (const l of [...(D.cars || []), ...(D.lanes || [])]) {
        if (l.h || l.c > 6.5) continue;
        for (let i = 0; i + 1 < l.x.length; i++) {
          const x0 = l.x[i],
            y0 = l.y[i],
            dx = l.x[i + 1] - x0,
            dy = l.y[i + 1] - y0,
            t = Math.max(0, Math.min(1, ((ex - x0) * dx + (-ez - y0) * dy) / (dx * dx + dy * dy || 1))),
            d = Math.hypot(x0 + dx * t - ex, y0 + dy * t + ez);
          if (d < best) ((best = d), (road = [x0 + dx * t, -(y0 + dy * t), Math.atan2(dx, dy) / r, l.w, l.c]));
        }
      }
      ex = road[0];
      ez = road[1];
      yaw = road[2] + (+v.match(/road([-+.0-9]*)/)[1] || 0);
      h = 1.65;
      pitch = 2;
      fov = 65;
      const { read } = await import(R + 'rules.js'),
        n = {};
      for (let i = 0; i < D.a.length; i += 4)
        if (Math.hypot((D.a[i] / 65535 - 0.5) * S - ex, (0.5 - D.a[i + 1] / 65535) * S - ez) < 150) {
          const q = read(D.b[i + 3]),
            w = q.k + '.' + q.st + ' r' + q.region;
          n[w] = (n[w] || 0) + 1;
        }
      console.log('road', road[3], 'm wide class', road[4], 'boxes within 150 m:', JSON.stringify(n), 'outlines', sv.at.size);
    }
    // the ground: the floor of the nearest house
    let b = 1e9;
    for (let i = 0; i < (D.a?.length || 0); i += 4) {
      const d = Math.hypot((D.a[i] / 65535 - 0.5) * S - ex, (0.5 - D.a[i + 1] / 65535) * S - ez);
      if (d < b) ((b = d), (g0 = D.ag ? D.ag[i / 2] - D.ag[i / 2 + 1] / 2 : 0));
    }
    at = { [st]: -ez };
    console.log(
      'nearest house',
      b.toFixed(0),
      'm, ground',
      g0.toFixed(1),
      'houses',
      D.a?.length / 4,
      'outlines',
      D.poly ? D.poly.p.length / 3 : 0,
    );
  } else ez = -at[st] + z;
  h += g0;
  const f = [Math.sin(yaw * r) * Math.cos(pitch * r), Math.sin(pitch * r), -Math.cos(yaw * r) * Math.cos(pitch * r)],
    ri = [Math.cos(yaw * r), 0, Math.sin(yaw * r)],
    up = [ri[1] * f[2] - ri[2] * f[1], ri[2] * f[0] - ri[0] * f[2], ri[0] * f[1] - ri[1] * f[0]];
  const k = H / 2 / Math.tan((fov * r) / 2),
    Z = new Float32Array(W * H).fill(1e9),
    P = new Uint8Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const y = Math.floor(i / W),
      t = y / H;
    P.set([150 + 60 * t, 180 + 40 * t, 220], i * 3);
    // the ground at 0: street and yards
    const a = ((i % W) + 0.5 - W / 2) / k,
      b = (H / 2 - y - 0.5) / k,
      dy = f[1] + b * up[1];
    if (dy < -1e-4) {
      const d = (g0 - h) / dy,
        gz = ez + d * (f[2] + b * up[2] + a * ri[2]) + at[st],
        gx = ex + d * (f[0] + b * up[0] + a * ri[0]),
        q = Math.min(1, d / 260),
        c = Math.abs(gz) < 3 ? [92, 92, 94] : (Math.floor(gx) + Math.floor(gz)) & 1 ? [134, 128, 112] : [128, 122, 106];
      Z[i] = d;
      P.set(
        c.map((v, j) => v * (1 - q) + [190, 200, 215][j] * q),
        i * 3,
      );
    }
  }
  const cells = [...sv.at.keys()].filter(
    (q) => Math.hypot(((q % 25) + 0.5) * 50 - 625 - ex, 625 - (Math.floor(q / 25) + 0.5) * 50 - ez) < 130,
  );
  let tris = 0;
  for (const q of cells) {
    const near =
        Math.hypot(
          Math.max(0, Math.abs(((q % 25) + 0.5) * 50 - 625 - ex) - 25),
          Math.max(0, Math.abs(625 - (Math.floor(q / 25) + 0.5) * 50 - ez) - 25),
        ) < 42,
      key = q + ':' + near;
    if (!got.has(key)) got.set(key, build(sv, q, openAt(0, 0.6), near ? 2 : 1));
    const g = got.get(key);
    if (!g) continue;
    tris += g.i.length / 3;
    for (let t = 0; t < g.i.length; t += 3) {
      let pts = [0, 1, 2].map((j) => {
        const o = g.i[t + j] * 3,
          a = [g.p[o] - ex, g.p[o + 1] - h, g.p[o + 2] - ez];
        return [a[0] * ri[0] + a[2] * ri[2], a[0] * up[0] + a[1] * up[1] + a[2] * up[2], a[0] * f[0] + a[1] * f[1] + a[2] * f[2]];
      });
      if (pts.every((p) => p[2] < 0.15)) continue;
      const o = g.i[t] * 4,
        N = [g.q[o] / 127, g.q[o + 1] / 127, g.q[o + 2] / 127],
        sky = g.q[o + 3] / 127,
        mt = n[g.c[o + 3]];
      if (mt === 'mesh') continue;
      const li = 0.42 + 0.2 * N[1] + 0.62 * Math.max(0, N[0] * sun[0] + N[1] * sun[1] + N[2] * sun[2]) * (sky < 0 ? 0 : 1);
      let c = [g.c[o], g.c[o + 1], g.c[o + 2]].map(
        (q) => 255 * Math.pow(Math.pow(q / 255, 2.2) * li * (sky < 0 ? 0.6 : 1), 1 / 2.2),
      );
      if (mt === 'pane') c = [52, 66, 78];
      if (mt === 'sign' || mt === 'poster') c = [214, 60 + 10 * (g.d[o] % 16), 40];
      if (mt === 'goods' || mt === 'shop') c = [150, 60 + (g.d[o] % 8) * 20, 90];
      const bars = mt === 'bars' ? 1 : mt === 'leaf' ? 2 : 0;
      // clip at the eye
      const poly = [];
      for (let j = 0; j < 3; j++) {
        const a = pts[j],
          b = pts[(j + 1) % 3],
          A = a[2] > 0.15,
          B = b[2] > 0.15;
        if (A) poly.push(a);
        if (A !== B) {
          const s = (0.15 - a[2]) / (b[2] - a[2]);
          poly.push(a.map((q, w) => q + (b[w] - q) * s));
        }
      }
      const s = poly.map((p) => [W / 2 + (p[0] / p[2]) * k, H / 2 - (p[1] / p[2]) * k, 1 / p[2]]);
      for (let j = 2; j < s.length; j++) {
        const [A, B, C] = [s[0], s[j - 1], s[j]],
          ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (ar >= 0) {
          if (ar > 0 && !bars) continue;
        } // seen from behind
        const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))),
          x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))),
          y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))),
          y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5,
              py = y + 0.5,
              a = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / ar,
              b = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / ar,
              e = 1 - a - b;
            if (a < 0 || b < 0 || e < 0) continue;
            if (bars === 1 && (x + y) % 3) continue;
            if (bars === 2 && (x * 7 + y * 13) % 5 < 2) continue;
            const d = 1 / (a * A[2] + b * B[2] + e * C[2]),
              w = y * W + x;
            if (d < Z[w]) {
              Z[w] = d;
              const q = Math.min(1, d / 260);
              P[w * 3] = c[0] * (1 - q) + 190 * q;
              P[w * 3 + 1] = c[1] * (1 - q) + 200 * q;
              P[w * 3 + 2] = c[2] * (1 - q) + 215 * q;
            }
          }
      }
    }
  }
  writeFileSync(out + '.' + vi + '.ppm', Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), Buffer.from(P)]));
  files.push(out + '.' + vi + '.ppm');
  console.log(v, cells.length, 'squares', tris, 'triangles');
}
execFileSync('python3', [
  '-I',
  '-c',
  `
import sys,os
from PIL import Image
F=sys.argv[2:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(2,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`,
  out,
  ...files,
]);
