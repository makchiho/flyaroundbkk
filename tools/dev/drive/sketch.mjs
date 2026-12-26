// garage models drawn without a browser: node gsketch.mjs out.png W H across 'id|opts json|yaw,pit,dist[,atx,aty,atz][,fov]' ...
import { writeFileSync } from 'fs';
import { deflateSync } from 'zlib';
const D = new URL('../../../js/', import.meta.url).href;
const noop = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : noop),
  apply: () => noop,
  construct: () => noop,
  set: () => true,
});
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('window', globalThis);
set('addEventListener', () => {});
set('location', { search: '', href: 'http://x/', pathname: '/' });
set('navigator', { userAgent: 'X11; Linux', hardwareConcurrency: 4, platform: 'Linux' });
set('devicePixelRatio', 1);
set('innerWidth', 800);
set('innerHeight', 600);
set('matchMedia', () => ({ matches: false, addEventListener() {} }));
set('document', {
  createElement: () => ({ getContext: () => noop, style: {}, addEventListener() {}, width: 1, height: 1 }),
  addEventListener() {},
  documentElement: { style: {} },
  querySelector: () => null,
  getElementById: () => null,
  baseURI: 'http://x/',
  fonts: { load: async () => [], add() {}, ready: Promise.resolve() },
  body: { append() {} },
});
set('localStorage', { getItem: () => null, setItem() {} });
set(
  'FontFace',
  class {
    load() {
      return Promise.resolve(this);
    }
  },
);
set(
  'Worker',
  class {
    postMessage() {}
    addEventListener() {}
  },
);
set('fetch', () => new Promise(() => {}));
const { make } = await import(D + 'play/garage/index.js');
const { SPECS } = await import(D + 'play/vehicles-specs.js');
const [out, Ws, Hs, ns, ...views] = process.argv.slice(2),
  S = 2,
  W = Ws * S,
  H = Hs * S,
  SUN = [0.45, 0.66, 0.6];
const pics = [];
for (const v of views) {
  const [id, opt = '{}', cam = '140,14'] = v.split('|'),
    o = JSON.parse(opt || '{}'),
    sp = SPECS[id];
  const it = make(id, { seed: 0.37, ...o.dress });
  const M = Array.from({ length: 16 }, (_, i) => (i % 5 ? 0 : 1));
  it.pose({
    matrix: M,
    wheels: sp.wheels?.map((w) => ({ up: o.up || 0, steer: w.steer ? o.steer || 0 : 0, turn: 0.3 })) || [],
    bars: (o.steer || 0) * (sp.bars?.r ? 7 : 1),
    tail: o.tail,
    doors: o.open || [0, 0],
    kmh: 60,
    revs: 0.4,
    gear: 3,
    wipe: o.wipe ?? -1,
    crank: 0.6,
    flags: 0,
    dirt: 0.1,
    fast: 0,
    view: o.view,
  });
  const [yaw, pit, dist = sp.size[0] * 1.25 + 1.5, ax = 0, ay = sp.size[2] * 0.45, az = 0, fov = 45] = cam.split(',').map(Number),
    R = Math.PI / 180;
  let eye, F;
  if (o.view) {
    eye = o.view === 'inside' ? sp.view.eye : sp.view.bonnet;
    const a = yaw * R,
      b = pit * R;
    F = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
  } else {
    const a = yaw * R,
      b = pit * R;
    eye = [ax + Math.cos(a) * Math.cos(b) * dist, ay + Math.sin(b) * dist, az + Math.sin(a) * Math.cos(b) * dist];
    F = [ax - eye[0], ay - eye[1], az - eye[2]];
    const l = Math.hypot(...F);
    F = F.map((q) => q / l);
  }
  const rl = Math.hypot(F[0], F[2]),
    Rr = [-F[2] / rl, 0, F[0] / rl],
    U = [-Rr[2] * F[1], Rr[2] * F[0] - Rr[0] * F[2], Rr[0] * F[1]],
    k = H / 2 / Math.tan(((o.view ? 62 : fov) * R) / 2);
  const c = new Float32Array(W * H * 3),
    Z = new Float32Array(W * H).fill(1e9);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dy = F[1] + (U[1] * (H / 2 - y)) / k,
        dx = F[0] + (Rr[0] * (x - W / 2) + U[0] * (H / 2 - y)) / k,
        dz = F[2] + (Rr[2] * (x - W / 2) + U[2] * (H / 2 - y)) / k,
        i = (y * W + x) * 3,
        d = dy < 0 ? -eye[1] / dy : 1e9;
      let s =
        dy < 0 && d < 400
          ? (Math.floor(eye[0] + dx * d) + Math.floor(eye[2] + dz * d)) & 1
            ? [0.3, 0.3, 0.31]
            : [0.34, 0.34, 0.35]
          : [0.62, 0.72, 0.84];
      if (sp.water && dy < 0) s = [0.25, 0.38, 0.4];
      c.set(s, i);
      if (dy < 0) Z[y * W + x] = d;
    }
  const P = it.uniforms.uG.value,
    paint = it.look.colour;
  const draw = (mesh, mode) => {
    if (!mesh || !mesh.visible) return;
    const g = mesh.geometry,
      A = g.attributes,
      pos = A.position,
      nor = A.normal,
      I = g.index.array;
    const col = A[Object.keys(A).find((n) => /col|aC/i.test(n))],
      aM = A.aM,
      aG = A.aG;
    const tr = (i) => {
      const e = P[aG.getX(i)].elements,
        x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        a = nor.getX(i),
        b = nor.getY(i),
        d = nor.getZ(i);
      const X = e[0] * x + e[4] * y + e[8] * z + e[12] - eye[0],
        Y = e[1] * x + e[5] * y + e[9] * z + e[13] - eye[1],
        q = e[2] * x + e[6] * y + e[10] * z + e[14] - eye[2];
      return [
        X * Rr[0] + q * Rr[2],
        X * U[0] + Y * U[1] + q * U[2],
        X * F[0] + Y * F[1] + q * F[2],
        e[0] * a + e[4] * b + e[8] * d,
        e[1] * a + e[5] * b + e[9] * d,
        e[2] * a + e[6] * b + e[10] * d,
      ];
    };
    for (let t = 0; t < I.length; t += 3) {
      const p = [I[t], I[t + 1], I[t + 2]],
        T = p.map(tr),
        near = 0.05,
        ah = T.filter((q) => q[2] > near).length;
      if (!ah) continue;
      let poly = T;
      if (ah < 3) {
        poly = [];
        T.forEach((a, q) => {
          const b = T[(q + 1) % 3];
          if (a[2] > near) poly.push(a);
          if (a[2] > near !== b[2] > near) poly.push(a.map((v, e) => v + ((b[e] - v) * (near * 1.001 - a[2])) / (b[2] - a[2])));
        });
      }
      const m = aM.getX(p[0]) % 32;
      let C = [col.getX(p[0]), col.getY(p[0]), col.getZ(p[0])];
      if (mode === 0 && m === 0) C = paint;
      for (let q = 2; q < poly.length; q++) fill(poly[0], poly[q - 1], poly[q], C, mode === 2);
    }
  };
  const fill = (a, b, d, C, gl) => {
    const px = (t) => W / 2 + (t[0] * k) / t[2],
      py = (t) => H / 2 - (t[1] * k) / t[2],
      X = [px(a), px(b), px(d)],
      Y = [py(a), py(b), py(d)],
      A = (X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0]);
    if (Math.abs(A) < 1e-9) return;
    const x0 = Math.max(0, Math.ceil(Math.min(...X) - 0.5)),
      x1 = Math.min(W - 1, Math.floor(Math.max(...X) - 0.5)),
      y0 = Math.max(0, Math.ceil(Math.min(...Y) - 0.5)),
      y1 = Math.min(H - 1, Math.floor(Math.max(...Y) - 0.5));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((X[1] - X[0]) * (y + 0.5 - Y[0]) - (Y[1] - Y[0]) * (x + 0.5 - X[0])) / A,
          v = ((x + 0.5 - X[0]) * (Y[2] - Y[0]) - (y + 0.5 - Y[0]) * (X[2] - X[0])) / A,
          w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const dd = 1 / (w / a[2] + v / b[2] + u / d[2]),
          j = y * W + x;
        if (dd >= Z[j]) continue;
        const at = (e) => w * a[e] + v * b[e] + u * d[e];
        let n = [at(3), at(4), at(5)];
        const l = Math.hypot(...n) || 1;
        const sx = x + 0.5 - W / 2,
          sy = H / 2 - y - 0.5,
          vv = [F[0] * k + Rr[0] * sx + U[0] * sy, F[1] * k + U[1] * sy, F[2] * k + Rr[2] * sx + U[2] * sy];
        const back = n[0] * vv[0] + n[1] * vv[1] + n[2] * vv[2] > 0 ? -1 : 1;
        n = n.map((q) => (q * back) / l);
        const Df = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]),
          L = 0.42 + 0.14 * n[1] + 0.8 * Df;
        if (gl) {
          for (let e = 0; e < 3; e++) c[j * 3 + e] = c[j * 3 + e] * 0.62 + 0.05 + 0.06 * Df;
          continue;
        }
        Z[j] = dd;
        for (let e = 0; e < 3; e++) c[j * 3 + e] = C[e] * L;
      }
  };
  draw(it.meshes.body, 0);
  draw(it.meshes.inside, 1);
  draw(it.meshes.glass, 2);
  console.log(id, 'tris', it.tris);
  const q = new Uint8Array(Ws * Hs * 3);
  for (let y = 0; y < Hs; y++)
    for (let x = 0; x < Ws; x++)
      for (let e = 0; e < 3; e++) {
        let s = 0;
        for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) s += c[((y * S + a) * W + x * S + b) * 3 + e];
        q[(y * Ws + x) * 3 + e] = 255 * Math.min(1, Math.max(0, s / S / S)) ** (1 / 2.2);
      }
  pics.push(q);
  it.done?.();
}
const n = Math.min(+ns, pics.length),
  m = Math.ceil(pics.length / n),
  w = Ws * n,
  h = Hs * m,
  raw = Buffer.alloc((w * 3 + 1) * h);
pics.forEach((q, i) => {
  const X = (i % n) * Ws,
    Y = ((i / n) | 0) * Hs;
  for (let y = 0; y < Hs; y++) Buffer.from(q.buffer, y * Ws * 3, Ws * 3).copy(raw, (Y + y) * (w * 3 + 1) + 1 + X * 3);
});
const crcT = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  }),
  crc = (b) => {
    let c = ~0;
    for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  },
  ch = (t, d) => {
    const b = Buffer.concat([Buffer.from(t), d]),
      o = Buffer.alloc(d.length + 12);
    o.writeUInt32BE(d.length);
    b.copy(o, 4);
    o.writeUInt32BE(crc(b), d.length + 8);
    return o;
  },
  hd = Buffer.alloc(13);
hd.writeUInt32BE(w);
hd.writeUInt32BE(h, 4);
hd[8] = 8;
hd[9] = 2;
writeFileSync(
  out,
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    ch('IHDR', hd),
    ch('IDAT', deflateSync(raw)),
    ch('IEND', Buffer.alloc(0)),
  ]),
);
process.exit(0);
