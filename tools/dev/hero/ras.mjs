// quick look at meshes without a browser: z-buffer, 2x2 supersampling, three lights and a crude occlusion from depth
import zlib from 'zlib';
import fs from 'fs';
import os from 'os';
const S = process.env.THAI ?? os.homedir() + '/thai';
export const SHOTS = S + '/shots/',
  WORK = S + '/work/hero-';
export function png(w, h, rgb, file) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  }
  const crcT = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcT[n] = c >>> 0;
  }
  const crc = (b) => {
    let c = ~0;
    for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  };
  const chunk = (t, d) => {
    const l = Buffer.alloc(4);
    l.writeUInt32BE(d.length);
    const b = Buffer.concat([Buffer.from(t), d]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(b));
    return Buffer.concat([l, b, c]);
  };
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0);
  ih.writeUInt32BE(h, 4);
  ih[8] = 8;
  ih[9] = 2;
  fs.writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ih),
      chunk('IDAT', zlib.deflateSync(raw, { level: 4 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}
// view: {yaw, pitch, at:[x,y,z], size (metres high), }  mesh: {P,N,I,C?(rgb per vertex 0..1), col}
export function view(meshes, { yaw = 0, pitch = 0, at = [0, 0.9, 0], size = 1.9, w = 400, h = 600, wire = false }) {
  const W = w * 2,
    H = h * 2,
    Z = new Float32Array(W * H).fill(1e9),
    B = new Float32Array(W * H * 3).fill(0.32);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  // camera looks at -d; yaw 0: camera in front of the person (at +z)
  const f = [sy * cp, sp, cy * cp],
    r = [cy, 0, -sy],
    u = [-sy * sp, cp, -cy * sp],
    s = H / size;
  const L = [
    [0.45, 0.7, 0.55, 1.05, 1, 0.94],
    [-0.8, 0.25, 0.35, 0.28, 0.33, 0.42],
    [0.1, 0.4, -0.9, 0.35, 0.36, 0.4],
  ].map((l) => {
    const v = [
        r[0] * l[0] + u[0] * l[1] + f[0] * l[2],
        r[1] * l[0] + u[1] * l[1] + f[1] * l[2],
        r[2] * l[0] + u[2] * l[1] + f[2] * l[2],
      ],
      k = Math.hypot(...v);
    return [v[0] / k, v[1] / k, v[2] / k, l[3], l[4], l[5]];
  });
  for (const m of meshes) {
    if (!m) continue;
    const n = m.P.length / 3,
      X = new Float32Array(n),
      Y = new Float32Array(n),
      D = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = m.P[i * 3] - at[0],
        y = m.P[i * 3 + 1] - at[1],
        z = m.P[i * 3 + 2] - at[2];
      X[i] = W / 2 + (x * r[0] + y * r[1] + z * r[2]) * s;
      Y[i] = H / 2 - (x * u[0] + y * u[1] + z * u[2]) * s;
      D[i] = -(x * f[0] + y * f[1] + z * f[2]);
    }
    const col = m.col || [0.72, 0.55, 0.44];
    for (let t = 0; t < m.I.length; t += 3) {
      const a = m.I[t],
        b = m.I[t + 1],
        c = m.I[t + 2];
      const A = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]);
      if (A === 0 || (A > 0 && !m.two)) continue;
      const x0 = Math.max(0, Math.floor(Math.min(X[a], X[b], X[c]))),
        x1 = Math.min(W - 1, Math.ceil(Math.max(X[a], X[b], X[c]))),
        y0 = Math.max(0, Math.floor(Math.min(Y[a], Y[b], Y[c]))),
        y1 = Math.min(H - 1, Math.ceil(Math.max(Y[a], Y[b], Y[c])));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          const wb = ((px - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (py - Y[a])) / A,
            wc = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / A,
            wa = 1 - wb - wc;
          if (wa < 0 || wb < 0 || wc < 0) continue;
          const d = wa * D[a] + wb * D[b] + wc * D[c],
            q = y * W + x;
          if (d >= Z[q]) continue;
          Z[q] = d;
          let nx = wa * m.N[a * 3] + wb * m.N[b * 3] + wc * m.N[c * 3],
            ny = wa * m.N[a * 3 + 1] + wb * m.N[b * 3 + 1] + wc * m.N[c * 3 + 1],
            nz = wa * m.N[a * 3 + 2] + wb * m.N[b * 3 + 2] + wc * m.N[c * 3 + 2];
          const k = 1 / (Math.hypot(nx, ny, nz) || 1);
          nx *= k;
          ny *= k;
          nz *= k;
          if (m.two && A > 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }
          let R = 0.16 + 0.08 * ny,
            G = R,
            E = R;
          for (const l of L) {
            const e = Math.max(0, nx * l[0] + ny * l[1] + nz * l[2]);
            R += e * l[3] * 0.8;
            G += e * l[4] * 0.8;
            E += e * l[5] * 0.8;
          }
          const C = m.C;
          const cr = C ? wa * C[a * 3] + wb * C[b * 3] + wc * C[c * 3] : col[0],
            cg = C ? wa * C[a * 3 + 1] + wb * C[b * 3 + 1] + wc * C[c * 3 + 1] : col[1],
            cb = C ? wa * C[a * 3 + 2] + wb * C[b * 3 + 2] + wc * C[c * 3 + 2] : col[2];
          let sp_ = 0;
          {
            const l = L[0],
              hx = l[0] + f[0],
              hy = l[1] + f[1],
              hz = l[2] + f[2],
              hl = Math.hypot(hx, hy, hz);
            sp_ = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 40) * 0.12;
          }
          let w_ = 1;
          if (wire && Math.min(wa, wb, wc) < 0.04) w_ = 0.55;
          B[q * 3] = (R * cr + sp_) * w_;
          B[q * 3 + 1] = (G * cg + sp_) * w_;
          B[q * 3 + 2] = (E * cb + sp_) * w_;
        }
    }
  }
  // occlusion from depth
  const O = new Float32Array(W * H).fill(1);
  const rad = [0.006, 0.014, 0.03];
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const q = y * W + x;
      if (Z[q] > 1e8) continue;
      let o = 0,
        n = 0;
      for (let i = 0; i < 9; i++) {
        const an = i * 2.4 + ((x * 7 + y * 13) % 5),
          R = rad[i % 3] * s,
          X_ = Math.round(x + Math.cos(an) * R),
          Y_ = Math.round(y + Math.sin(an) * R);
        if (X_ < 0 || Y_ < 0 || X_ >= W || Y_ >= H) continue;
        const dz = Z[q] - Z[Y_ * W + X_];
        n++;
        if (dz > 0.002 && dz < 0.12) o += Math.min(1, dz / rad[i % 3]);
      }
      O[q] = 1 - (0.65 * o) / Math.max(n, 1);
    }
  const out = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let k = 0; k < 3; k++) {
        let v = 0;
        for (let a = 0; a < 4; a++) {
          const q = (y * 2 + (a >> 1)) * W + x * 2 + (a & 1);
          v += B[q * 3 + k] * (Z[q] > 1e8 ? 1 : O[q]);
        }
        out[(y * w + x) * 3 + k] = Math.min(255, 255 * Math.pow(v / 4, 1 / 2.0));
      }
  return { w, h, px: out };
}
export function sheet(views, cols, file) {
  const w = views[0].w,
    h = views[0].h,
    r = Math.ceil(views.length / cols),
    o = new Uint8Array(w * cols * h * r * 3);
  views.forEach((v, i) => {
    const X = (i % cols) * w,
      Y = Math.floor(i / cols) * h;
    for (let y = 0; y < h; y++) o.set(v.px.subarray(y * w * 3, (y + 1) * w * 3), ((Y + y) * w * cols + X) * 3);
  });
  png(w * cols, h * r, o, file);
}
