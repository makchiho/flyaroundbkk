// Roads do not follow the ground up and down: they are cut into a slope or stand on a low bank (js/roadbed.js), and the ground gives way.
//
//   cutLand(x, z)   the finished height at a place of the scene: the bed of the road there, else the bank beside it, else the land
//   draw(eye)       keeps the same thing as a map for the shaders, see js/shade/cut.js; called by js/engine.js in every frame
//   lay(key, P)     more ways than those of the map, a railway perhaps: seven numbers for every piece, east, north and height of its two
//                   ends in country metres, and half its width. lay(key) takes them away
//
// In Bangkok's old area everything is level and the answer is 0 at once.
import * as THREE from 'three';
import { GX, GY, S, cells, mat, renderer } from './engine.js';
import { land, uniforms, LAND_GLSL } from './land/index.js';
import { gives, forgets } from './land/quadtree.js';
import { old } from './border.js';
import { O } from './land/frame.js';
import { BRIDGE, TUNNEL } from './roadbed.js';
import { hooks } from './hooks.js';
import { dig } from './trees.js';
import { BOX_VS, POLY_VS } from './shade/box.js';
import { cut } from './shade/cut.js';
export const SHOULDER = 1.2, // metres beside the asphalt that are as high as the road
  BANK = 1.5, // metres out for each metre up or down
  WIDEST = 16; // and no wider than this
const G = 32, // metres: squares by which the pieces of road of a cell are found
  N = Math.ceil(S / G) + 2;
// cell -> { P: pieces, seven numbers each: ax, ay, ah, bx, by, bh, half; K: 1 with lamps, 0 without, -1 a low bridge; of: the pieces in square q, from[q] to
// from[q + 1] }, from the cell's middle
const beds = new WeakMap(),
  more = new Map(); // what lay() has been given
let version = 0; // counts what has changed for the map
// Where there is no house and no road for 5 km there is no cell either, but a railway may well go through: in those squares it has cells of ours
const bare = new Map(), // 'cx_cy', as the others
  cellAt = (key) => cells.get(key) ?? bare.get(key);
function settle() {
  const keep = new Set();
  let last = '';
  for (const P of more.values())
    for (let i = 0; i < P.length; i += 7) {
      if (old(P[i], P[i + 1])) continue;
      const u = (e) => Math.floor((e - GX - O.x) / S),
        v = (n) => Math.floor((n - GY + O.z) / S),
        [a, b] = [u(Math.min(P[i], P[i + 3]) - P[i + 6] - WIDEST), u(Math.max(P[i], P[i + 3]) + P[i + 6] + WIDEST)],
        [c, d] = [v(Math.min(P[i + 1], P[i + 4]) - P[i + 6] - WIDEST), v(Math.max(P[i + 1], P[i + 4]) + P[i + 6] + WIDEST)],
        now = a + ' ' + b + ' ' + c + ' ' + d;
      if (now === last) continue;
      last = now;
      for (let cx = a; cx <= b; cx++)
        for (let cy = c; cy <= d; cy++) {
          const key = cx + '_' + cy;
          keep.add(key);
          if (bare.has(key)) continue;
          const mid = { get x() { return GX + (cx + 0.5) * S; }, get z() { return -GY - (cy + 0.5) * S; } }; // prettier-ignore
          bare.set(key, { cx, cy, mid, wild: true, plan: {} });
        }
    }
  for (const [key, c] of bare)
    if (!keep.has(key)) {
      bare.delete(key);
      forget(c);
    }
}
export function lay(key, P) {
  // only the cells are sorted anew in which something has changed: with many pieces that takes several milliseconds each
  const was = more.get(key);
  P ? more.set(key, P) : more.delete(key);
  for (const c of [...cells.values(), ...bare.values()]) if (c.wild && beds.has(c) && mark(was, c) !== mark(P, c)) beds.delete(c);
  settle();
  version++;
}
// the middle of a cell in country metres, and whether a piece of lay() reaches into it
const midE = (c) => GX + O.x + (c.cx + 0.5) * S,
  midN = (c) => GY - O.z + (c.cy + 0.5) * S,
  into = (Q, i, E, M) => {
    const out = S / 2 + WIDEST;
    return !(Math.max(Q[i], Q[i + 3]) < E - out || Math.min(Q[i], Q[i + 3]) > E + out || Math.max(Q[i + 1], Q[i + 4]) < M - out || Math.min(Q[i + 1], Q[i + 4]) > M + out); // prettier-ignore
  };
// a number for the pieces in a cell, whatever their order
function mark(Q, c) {
  let m = 0;
  if (Q)
    for (let i = 0, E = midE(c), M = midN(c); i < Q.length; i += 7)
      if (into(Q, i, E, M)) m += 1 + Math.abs(Math.sin(Q[i] * 1.7 + Q[i + 1] * 2.3 + Q[i + 2] * 5.1 + Q[i + 3] * 3.7 + Q[i + 4] * 4.9 + Q[i + 5] * 7.3 + Q[i + 6])); // prettier-ignore
  return m;
}
// A road belongs to the cell of its middle and may be kilometres long: the cells it runs through ask for it too, or a motorway lies under the grass
const guests = new WeakMap(), // cell -> what comes in from others, as in beds: apart, for it is little and changes with every cell that arrives
  strays = new WeakMap(); // cell -> the pieces of its roads that leave its square, as in P, with K as an eighth; box: how far they go
const pieces = (cell, put) => {
  for (const L of [...(cell.plan?.cars || []), ...(cell.plan?.lanes || [])]) {
    if (!L.g || L.f & TUNNEL || L.c > 8.5) continue;
    if (L.h) {
      // a low bridge along a hillside: the ground is taken away where it stands above the deck, and never filled up
      for (let i = 1; i < L.x.length; i++)
        if (Math.min(L.h[i - 1], L.h[i]) < 4)
          put(L.x[i - 1], L.y[i - 1], L.g[i - 1] + L.h[i - 1] - 0.4, L.x[i], L.y[i], L.g[i] + L.h[i] - 0.4, L.w / 2 + SHOULDER, -1); // prettier-ignore
      continue;
    }
    if (L.f & (4 | BRIDGE)) continue;
    for (let i = 1; i < L.x.length; i++)
      put(L.x[i - 1], L.y[i - 1], L.g[i - 1], L.x[i], L.y[i], L.g[i], L.w / 2 + SHOULDER, L.f & (8 | 128) || L.c > 6.5 ? 0 : 1);
  }
};
function leave(cell) {
  let o = strays.get(cell);
  if (!o) {
    strays.set(cell, (o = { P: [], box: [0, 0, 0, 0] }));
    const { P, box } = o,
      e = S / 2;
    pieces(cell, (...q) => {
      const [ax, ay, , bx, by] = q;
      if (Math.max(ax, bx) < e && Math.min(ax, bx) > -e && Math.max(ay, by) < e && Math.min(ay, by) > -e) return;
      P.push(...q);
      box[0] = Math.min(box[0], ax, bx);
      box[1] = Math.min(box[1], ay, by);
      box[2] = Math.max(box[2], ax, bx);
      box[3] = Math.max(box[3], ay, by);
    });
  }
  return o;
}
const OUT = S / 2 + WIDEST + 10, // with half the width of the widest
  enters = (c, cell) => {
    if (c === cell || !c.wild) return false;
    const { P, box } = leave(c),
      dx = midE(c) - midE(cell),
      dy = midN(c) - midN(cell);
    return P.length > 0 && box[0] + dx < OUT && box[2] + dx > -OUT && box[1] + dy < OUT && box[3] + dy > -OUT;
  };
function changed(cell) {
  if (!cell.wild) return;
  version++;
  for (const c of cells.values()) if (c.wild && enters(cell, c)) guests.delete(c); // its own roads stay as they are
}
hooks.cell.push(changed);
hooks.drop.push(changed);
// Everything in flat arrays: a list for each square, grown one by one, took ten milliseconds in a dense cell
function sort(cell, others = false) {
  let n = 0,
    P = new Float64Array(7 * 1024),
    K = new Float32Array(1024);
  const put = (ax, ay, ah, bx, by, bh, half, kind) => {
    if (n === K.length) {
      const [p, k] = [P, K];
      (P = new Float64Array(p.length * 2)).set(p);
      (K = new Float32Array(k.length * 2)).set(k);
    }
    const i = n * 7;
    P[i] = ax;
    P[i + 1] = ay;
    P[i + 2] = ah;
    P[i + 3] = bx;
    P[i + 4] = by;
    P[i + 5] = bh;
    P[i + 6] = half;
    K[n++] = kind;
  };
  if (!others) pieces(cell, put);
  const E = midE(cell),
    M = midN(cell);
  for (const Q of others ? [] : more.values())
    for (let i = 0; i < Q.length; i += 7)
      if (into(Q, i, E, M)) put(Q[i] - E, Q[i + 1] - M, Q[i + 2], Q[i + 3] - E, Q[i + 4] - M, Q[i + 5], Q[i + 6], 0);
  if (others)
    for (const c of cells.values()) {
      if (!enters(c, cell)) continue;
      const Q = leave(c).P,
        dx = midE(c) - E,
        dy = midN(c) - M;
      for (let i = 0; i < Q.length; i += 8) {
        const [ax, ay, bx, by] = [Q[i] + dx, Q[i + 1] + dy, Q[i + 3] + dx, Q[i + 4] + dy];
        if (Math.max(ax, bx) < -OUT || Math.min(ax, bx) > OUT || Math.max(ay, by) < -OUT || Math.min(ay, by) > OUT) continue;
        put(ax, ay, Q[i + 2], bx, by, Q[i + 5], Q[i + 6], Q[i + 7]);
      }
    }
  P = P.slice(0, n * 7);
  // (what comes from other cells they have told the land themselves)
  for (let i = 0; i < P.length && !others; i += 7) {
    const R = P[i + 6] + WIDEST;
    gives(E + Math.min(P[i], P[i + 3]) - R, M + Math.min(P[i + 1], P[i + 4]) - R, E + Math.max(P[i], P[i + 3]) + R, M + Math.max(P[i + 1], P[i + 4]) + R, Math.min(P[i + 2], P[i + 5]), Math.max(P[i + 2], P[i + 5])); // prettier-ignore
  }
  // which pieces reach into a square: counted first, then written one square after the other
  const from = new Uint32Array(N * N + 1),
    square = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + S / 2) / G) + 1)),
    each = (f) => {
      for (let k = 0; k < n; k++) {
        const i = k * 7,
          R = P[i + 6] + WIDEST,
          q0 = square(Math.min(P[i], P[i + 3]) - R),
          q1 = square(Math.max(P[i], P[i + 3]) + R),
          j1 = square(Math.max(P[i + 1], P[i + 4]) + R);
        for (let j = square(Math.min(P[i + 1], P[i + 4]) - R); j <= j1; j++) for (let q = q0; q <= q1; q++) f(j * N + q, k);
      }
    };
  each((q) => from[q + 1]++);
  for (let q = 0; q < N * N; q++) from[q + 1] += from[q];
  const next = from.slice(),
    of = new Uint32Array(from[N * N]);
  each((q, k) => (of[next[q]++] = k));
  const o = { P, K: K.slice(0, n), from, of };
  (others ? guests : beds).set(cell, o);
  return o;
}
let best = 0,
  bed = 0;
function look(cell, x, y, raw) {
  seek(beds.get(cell) || sort(cell), x, y, raw);
  const g = guests.get(cell) || sort(cell, true);
  if (g.K.length) seek(g, x, y, raw);
}
function seek({ P, K, from, of }, x, y, raw) {
  const q = (Math.floor((y + S / 2) / G) + 1) * N + Math.floor((x + S / 2) / G) + 1;
  for (let e = from[q], end = from[q + 1]; e < end; e++) {
    const k = of[e],
      i = k * 7,
      dx = P[i + 3] - P[i],
      dy = P[i + 4] - P[i + 1],
      t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (y - P[i + 1]) * dy) / (dx * dx + dy * dy || 1))),
      d = Math.hypot(P[i] + dx * t - x, P[i + 1] + dy * t - y) - P[i + 6];
    if (d > WIDEST) continue;
    const h = P[i + 2] + (P[i + 5] - P[i + 2]) * t;
    if (K[k] < 0 && h > raw) continue;
    const w = d <= 0 ? 1 - d * 1e-3 : 1 - d / Math.min(WIDEST, Math.max(1.5, Math.abs(h - raw) * BANK)); // the nearer of two roads
    if (w > best) [best, bed] = [w, h];
  }
}
export function cutLand(x, z) {
  const raw = land.at(x, z),
    u = (x - GX) / S,
    v = (-z - GY) / S,
    cx = Math.floor(u),
    cy = Math.floor(v),
    cell = cellAt(cx + '_' + cy);
  best = 0;
  if (cell && !cell.wild) return raw;
  const X = (u - cx - 0.5) * S,
    Y = (v - cy - 0.5) * S,
    see = (i, j) => {
      const c = cellAt(cx + i + '_' + (cy + j));
      if (c?.wild) look(c, X - i * S, Y - j * S, raw);
    },
    e = S / 2 - WIDEST - 8, // near the edge the next cell has a say as well
    i = X > e ? 1 : X < -e ? -1 : 0,
    j = Y > e ? 1 : Y < -e ? -1 : 0;
  see(0, 0);
  if (i) see(i, 0);
  if (j) see(0, j);
  if (i && j) see(i, j);
  return raw + (bed - raw) * Math.min(1, best);
}
/** how much of what cutLand() has just answered is the road's doing: 1 on the road, falling to 0 down its bank */
export const cutShare = () => Math.max(0, Math.min(1, best));
/** the same for what lies flat beside a road: there the ground is drawn a hand lower (js/shade/land.js), and this goes most of the way with it */
export function lieLand(x, z) {
  const y = cutLand(x, z),
    w = Math.max(0, Math.min(1, best)); // (0 in Bangkok's old area)
  return y - 0.07 * w * w;
}

hooks.dug = lieLand; // feet, wheels and the camera keep to what is seen
// how far a tree goes down or up with the ground; NaN: it stood where the way itself runs now (as in js/shade/tree.js)
dig.at = (x, z) => {
  best = 0;
  const d = cutLand(x, z) - land.at(x, z);
  return best > 0.9 && d < -1.5 ? NaN : d;
};

// ---- the map, drawn from straight above ----
// Every piece of road is a rectangle with its banks and round ends; where several cover a dot the one with most say wins, by its depth.
const WAY_VS = `
attribute vec4 iA;  // one end: east, north, height ; 1 with street lamps, 0 without, -1 a bridge that only takes ground away
attribute vec4 iB;  // the other end ; half the width
uniform vec2 uMid;  // the cell's middle in the scene
uniform vec3 uWin;  // west and north edge of the sheet, 1 / width
varying vec2 vXZ;
flat varying vec4 vA, vB;
void main() {
  vec2 d = iB.xy - iA.xy;
  float l = max(length(d), 1e-3), R = iB.w + ${WIDEST}.;
  vec2 u = d / l, p = (iA.xy + iB.xy) * .5 + u * position.x * (l * .5 + R) + vec2(-u.y, u.x) * position.y * R;
  vXZ = uMid + vec2(p.x, -p.y);
  vA = vec4(uMid.x + iA.x, uMid.y - iA.y, iA.zw);
  vB = vec4(uMid.x + iB.x, uMid.y - iB.y, iB.zw);
  gl_Position = vec4((vXZ - uWin.xy) * uWin.z * 2. - 1., 0., 1.);
}`,
  WAY_FS = `
precision highp float;
precision highp int;
${LAND_GLSL}
varying vec2 vXZ;
flat varying vec4 vA, vB;
void main() {
  vec2 e = vB.xy - vA.xy;
  float t = clamp(dot(vXZ - vA.xy, e) / max(dot(e, e), 1e-4), 0., 1.), d = length(vA.xy + e * t - vXZ) - vB.w;
  if (d > ${WIDEST}.) discard;
  float raw = landH(vXZ), h = mix(vA.z, vB.z, t) - raw, w = d <= 0. ? 1. - d * 1e-3 : 1. - d / clamp(abs(h) * ${BANK}, 1.5, ${WIDEST}.);
  if (vA.w < 0. && h > 0.) discard;
  float glow = max(vA.w, 0.) * (1. - max(d, 0.) / 16.);
  if (w <= 0. && glow <= 0.) discard;
  // where the road does nothing to the ground any more its lamps still shine: behind all that does, the nearest street in front
  gl_FragColor = w > 0. ? vec4(h, min(w, 1.), glow * glow, 0.) : vec4(0., 0., glow * glow, 0.);
  gl_FragDepth = w > 0. ? .9 - w * .8 : 1. - glow * .1;
}`,
  // the light once more, over all the roads: where two meet the brighter one counts, whichever lies on top (a maximum: the height is out of reach)
  GLOW_FS = `
varying vec2 vXZ;
flat varying vec4 vA, vB;
void main() {
  vec2 e = vB.xy - vA.xy;
  float t = clamp(dot(vXZ - vA.xy, e) / max(dot(e, e), 1e-4), 0., 1.), d = length(vA.xy + e * t - vXZ) - vB.w;
  float glow = max(vA.w, 0.) * (1. - max(d, 0.) / 16.);
  if (glow <= 0.) discard;
  gl_FragColor = vec4(-1e4, 0., glow * glow, 0.);
}`,
  MOST = {
    ...{
      side: 2,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.MaxEquation,
    },
    ...{ blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor },
  },
  ROOF_FS = 'void main() { gl_FragColor = vec4(0., 0., 0., 1.); }',
  // houses only add to the last number
  ADD = {
    ...{ side: 2, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending },
    ...{ blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor },
  };
const SHEETS = [
    { w: 1024, tex: 'tCutA', houses: true },
    { w: 5120, tex: 'tCutB', houses: false },
  ],
  made = new Map(); // cell -> its pieces of road as a mesh, and its houses once more
let quad, cam;
hooks.shift.push((dx, dz) => {
  for (const u of cut.uCut.value) ((u.x += dx), (u.y += dz));
  for (const s of SHEETS) if (s.at) ((s.at.x += dx), (s.at.z += dz));
});
hooks.drop.push(forget);
function forget(cell) {
  const m = made.get(cell);
  if (!m) return;
  made.delete(cell);
  m.way?.geometry.dispose();
  for (const o of [m.way, m.glow, ...m.roofs]) o?.material.dispose();
}
function model(cell) {
  const b = beds.get(cell) || sort(cell),
    v = guests.get(cell) || sort(cell, true);
  let m = made.get(cell);
  if (m?.b === b && m.v === v) return m;
  m?.way?.geometry.dispose();
  m ??= { roofs: [] };
  m.b = b;
  m.v = v;
  made.set(cell, m);
  const n = b.K.length + v.K.length;
  if (n) {
    const A = new Float32Array(n * 4),
      B = new Float32Array(n * 4);
    let k = 0;
    for (const { P, K } of [b, v])
      for (let i = 0; i < K.length; i++, k += 4) {
        A.set([P[i * 7], P[i * 7 + 1], P[i * 7 + 2], K[i]], k);
        B.set(P.subarray(i * 7 + 3, i * 7 + 7), k);
      }
    const g = new THREE.InstancedBufferGeometry();
    quad ??= new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3);
    g.setAttribute('position', quad);
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4));
    g.instanceCount = n;
    if (m.way) m.way.geometry = m.glow.geometry = g;
    else {
      const u = { ...uniforms, uMid: { value: new THREE.Vector2() }, uWin: { value: new THREE.Vector3() } };
      m.way = new THREE.Mesh(g, mat(WAY_VS, WAY_FS, u, { side: 2, depthFunc: THREE.LessDepth }));
      m.glow = new THREE.Mesh(g, mat(WAY_VS, GLOW_FS, u, MOST));
      for (const o of [m.way, m.glow]) o.frustumCulled = o.matrixAutoUpdate = false;
    }
  }
  return m;
}
// the outlines of the houses, from the very shapes that are drawn
function roofs(cell, m) {
  if (m.roofs.length) return m.roofs;
  for (const [o, vs] of [
    [cell.box, BOX_VS],
    [cell.poly, POLY_VS],
  ])
    if (o) {
      const r = new THREE.Mesh(o.a.geometry, mat(vs, ROOF_FS, o.a.material.uniforms, ADD));
      r.frustumCulled = r.matrixAutoUpdate = false;
      r.of = o;
      m.roofs.push(r);
    }
  return m.roofs;
}
const clear = new THREE.Color();
let landed = false;
export const stat = { draws: 0, ms: 0 };
hooks.under.push((eye) => {
  if (!land.on) return;
  // the fine heights of the land have arrived: what was drawn over the rough ones is a little wrong
  const quiet = !land.busy?.();
  if (quiet && !landed) version++;
  // after a long journey: begin again with what is here
  if (forgets(40000)) {
    for (const c of [...cells.values(), ...bare.values()]) (beds.delete(c), guests.delete(c));
    version++;
  }
  landed = quiet;
  for (const [l, s] of SHEETS.entries()) {
    const now = performance.now(),
      off = s.at ? Math.max(Math.abs(s.at.x - eye.x), Math.abs(s.at.z - eye.z)) : 1e9;
    if (off < s.w * 0.12 && (s.version === version || now - s.when < 600)) continue;
    const step = s.w / 1024,
      x = Math.round(eye.x / step / 16) * step * 16,
      z = Math.round(eye.z / step / 16) * step * 16,
      reach = s.w / 2 + S / 2 + WIDEST,
      L = [];
    const near = (c) => c.wild && Math.abs(c.mid.x - x) < reach && Math.abs(c.mid.z - z) < reach && L.push(c);
    for (const c of cells.values()) near(c);
    for (const [key, c] of bare) if (!cells.has(key)) near(c);
    Object.assign(s, { at: { x, z }, version, when: now });
    const u = cut.uCut.value[l];
    u.w = +(L.length > 0);
    if (!L.length) continue;
    s.t ??= new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, generateMipmaps: false });
    cut[s.tex].value = s.t.texture;
    Object.assign(u, { x: x - s.w / 2, y: z - s.w / 2, z: 1 / s.w });
    paint(s, u, L, x, z);
    stat.draws++;
    stat.ms = performance.now() - now;
    return; // one of them in a frame is enough
  }
});
function paint(s, u, L, x, z) {
  const r = renderer,
    was = r.getRenderTarget(),
    alpha = r.getClearAlpha(),
    auto = r.autoClear;
  r.getClearColor(clear);
  cam ??= Object.assign(new THREE.OrthographicCamera(), { matrixAutoUpdate: false });
  // north is up in the world and down on the sheet, whose rows go the way z does
  Object.assign(cam, { left: -s.w / 2, right: s.w / 2, top: s.w / 2, bottom: -s.w / 2, near: 0, far: 20000 });
  cam.updateProjectionMatrix();
  cam.matrix.makeBasis(X, Z, DOWN).setPosition(x, -10000, z);
  cam.matrixWorld.copy(cam.matrix);
  cam.matrixWorldInverse.copy(cam.matrix).invert();
  r.autoClear = false;
  r.setRenderTarget(s.t);
  r.setClearColor(0, 0);
  r.clear();
  for (const c of L) {
    const m = model(c);
    if (m.way) {
      m.way.material.uniforms.uMid.value.set(c.mid.x, c.mid.z);
      m.way.material.uniforms.uWin.value.set(u.x, u.y, u.z);
      r.render(m.way, cam);
    }
  }
  for (const c of L) {
    const m = model(c);
    if (m.way) r.render(m.glow, cam);
    if (s.houses) for (const o of roofs(c, m)) ((o.geometry = o.of.all?.() ?? o.of.a.geometry), r.render(o, cam));
  }
  r.setRenderTarget(was);
  r.setClearColor(clear, alpha);
  r.autoClear = auto;
}
const X = new THREE.Vector3(1, 0, 0),
  Z = new THREE.Vector3(0, 0, 1),
  DOWN = new THREE.Vector3(0, -1, 0);
