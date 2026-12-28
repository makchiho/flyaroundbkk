// Of a large shape only the stretches in sight are drawn. A box is kept for every 128 triangles in the order they come; whoever draws the shape
// (the eye, the sun's map, the mirror of a pond) looks which boxes it can see and has those stretches drawn in a single call
// (WEBGL_multi_draw; a card without it draws everything, as before). Order, buffers and programs stay as they are.
import * as THREE from 'three';
import { looking, hides } from './behind.js';
const EACH = 128 * 3, // corners in a stretch
  LEAST = 6000 * 3, // smaller shapes are drawn whole
  REACH = 2, // metres that a shader may move a corner
  moved = new WeakMap(), // material -> that part, or -1
  known = new WeakMap(), // the index buffer -> its boxes, for shapes may share one
  M = new THREE.Matrix4(),
  T = new THREE.Matrix4();
/** on: false draws everything, to compare (tools/dev/sky/corners.js) ; gap: so many unseen stretches between two seen ones are drawn along, for over
 *  Metal every stretch is a draw call of its own */
export const stretches = { on: true, gap: 8 };
let multi = null, // the graphics card's call for several stretches
  from = new Int32Array(512),
  many = new Int32Array(512),
  planes = 20,
  now = null, // boxes of the shape about to be drawn, tested by `side`
  veil = false, // and by what stands before them (js/behind.js): there the boxes are moved so far
  offX = 0,
  offY = 0,
  offZ = 0,
  band = null, // [from, to]: only what lies so many metres from the eye, on the map
  eyeX = 0,
  eyeZ = 0;
const side = new Float64Array(20); // five planes in the shape's own metres; the far one never matters
const longer = (o) => {
  const q = new Int32Array(o.length * 2);
  q.set(o);
  return q;
};
/** the boxes of g, from its arrays, which have to be there still */
export function measure(g) {
  const ix = g.index,
    p = g.attributes.position;
  if (!multi || !ix || ix.count < LEAST || known.has(ix) || g.isInstancedBufferGeometry || g.groups.length) return;
  const at = ix.array,
    P = p?.array || p?.data?.array;
  if (!at || !P || ix.usage !== THREE.StaticDrawUsage) return;
  const n = Math.ceil(ix.count / EACH),
    box = new Float32Array((n + Math.ceil(n / 16)) * 6), // and behind them one about every 16
    floor = g.attributes.aQ1 && g.attributes.aG, // houses (POLY_VS) stand on a floor of their own, which may be a mountain's, and reach below it
    plain = !p.isInterleavedBufferAttribute && !p.normalized && p.itemSize === 3;
  for (let s = 0; s < n; s++) {
    let a = Infinity,
      b = Infinity,
      c = Infinity,
      d = -Infinity,
      e = -Infinity,
      f = -Infinity;
    for (let i = s * EACH, to = Math.min(i + EACH, ix.count); i < to; i++) {
      const k = at[i],
        x = plain ? P[k * 3] : p.getX(k),
        h = floor ? floor.getX(k) : 0,
        y = (plain ? P[k * 3 + 1] : p.getY(k)) + h,
        z = plain ? P[k * 3 + 2] : p.getZ(k);
      if (x < a) a = x;
      if (y - (floor ? 64 : 0) < b) b = y - (floor ? 64 : 0);
      if (z < c) c = z;
      if (x > d) d = x;
      if (y > e) e = y;
      if (z > f) f = z;
    }
    box.set([(a + d) / 2, (b + e) / 2, (c + f) / 2, (d - a) / 2 + REACH, (e - b) / 2 + REACH, (f - c) / 2 + REACH], s * 6);
  }
  for (let s = 0; s < n; s += 16)
    for (let k = 0; k < 3; k++) {
      let a = Infinity,
        b = -Infinity;
      for (let i = s; i < Math.min(s + 16, n); i++) {
        a = Math.min(a, box[i * 6 + k] - box[i * 6 + k + 3]);
        b = Math.max(b, box[i * 6 + k] + box[i * 6 + k + 3]);
      }
      box[(n + s / 16) * 6 + k] = (a + b) / 2;
      box[(n + s / 16) * 6 + k + 3] = (b - a) / 2 + 0.01;
    }
  known.set(ix, box);
}
// The shaders of the city's squares move a shape to its corner of the map: by how much of the square's width beside its corner
const HALF = 'position.x + uCell.x + uCell.z * .5',
  FLAT = 'position.x+uCell.x,position.y,position.z+uCell.y';
function before(r, scene, camera, g, m) {
  now = (stretches.on && this.frustumCulled && known.get(g.index)) || null;
  if (!now) return;
  M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.matrixWorld);
  const cell = m.uniforms?.uCell?.value,
    w = this.matrixWorld.elements;
  veil = looking(camera);
  band = this.userData.band;
  if (band) ((eyeX = camera.matrixWorld.elements[12]), (eyeZ = camera.matrixWorld.elements[14]));
  [offX, offY, offZ] = [w[12], w[13], w[14]];
  if (cell) {
    let part = moved.get(m);
    if (part === undefined) moved.set(m, (part = m.vertexShader.includes(HALF) ? 0.5 : m.vertexShader.includes(FLAT) ? 0 : -1));
    if (part < 0) return void (now = null); // moved in a way not known here
    offX += cell.x + cell.z * part;
    offZ += cell.y - cell.z * part;
    M.multiply(T.makeTranslation(cell.x + cell.z * part, 0, cell.y - cell.z * part));
  }
  const e = M.elements;
  planes = camera.isOrthographicCamera ? 16 : 20; // the sun's map: what stands before its near end throws its shadow all the same
  for (let i = 0; i < 5; i++) {
    const row = i >> 1,
      s = i & 1 ? -1 : 1; // left, right, bottom, top, near
    for (let k = 0; k < 4; k++) side[i * 4 + k] = e[k * 4 + 3] + s * e[k * 4 + row];
  }
}
const after = () => (now = null);
/** for the tools: six numbers a stretch, the middle and half its size */
export const boxesOf = (g) => known.get(g.index);
/** o draws only what is in sight of its shape, if that is a large one. For shapes whose shader leaves the corners within REACH of where the arrays
 *  have them; tools/dev/sky/corners.js proof() tells. Whoever sets an onBeforeRender of their own later calls this one from it */
export function sparing(o) {
  if (!multi || Object.hasOwn(o, 'onBeforeRender')) return;
  o.onBeforeRender = before;
  o.onAfterRender = after;
}
const seen = (s) => {
  const b = s * 6;
  for (let i = 0; i < planes; i += 4) {
    const A = side[i],
      B = side[i + 1],
      C = side[i + 2];
    if (
      A * now[b] +
        B * now[b + 1] +
        C * now[b + 2] +
        side[i + 3] +
        Math.abs(A) * now[b + 3] +
        Math.abs(B) * now[b + 4] +
        Math.abs(C) * now[b + 5] <
      0
    )
      return false;
  }
  if (band) {
    // what lies across the border is drawn by both, and there is no gap between them
    const x = Math.abs(now[b] + offX - eyeX),
      z = Math.abs(now[b + 2] + offZ - eyeZ),
      p = now[b + 3],
      q = now[b + 5],
      u = Math.max(x - p, 0),
      v = Math.max(z - q, 0);
    if ((x + p) * (x + p) + (z + q) * (z + q) < band[0] * band[0] || u * u + v * v > band[1] * band[1]) return false;
  }
  return !(veil && hides(now[b] + offX, now[b + 1] + offY, now[b + 2] + offZ, now[b + 3], now[b + 4], now[b + 5]));
};
/** once, before anything is drawn */
export function learn(gl) {
  multi = gl.getExtension('WEBGL_multi_draw');
  if (!multi) return;
  const whole = gl.drawElements;
  gl.drawElements = function (mode, count, type, offset) {
    if (!now) return whole.call(gl, mode, count, type, offset);
    const size = type === gl.UNSIGNED_INT ? 4 : 2,
      start = offset / size,
      end = start + count,
      small = Math.floor(((now.length / 6) * 16) / 17); // boxes of single stretches
    let n = 0,
      last = -1e9; // the stretch drawn last
    for (let s = Math.floor(start / EACH); s * EACH < end; s++) {
      if (!(s & 15) && !seen(small + (s >> 4))) {
        s += 15;
        continue;
      }
      if (!seen(s)) continue;
      const a = Math.max(start, s * EACH),
        b = Math.min(end, (s + 1) * EACH);
      if (s - last <= stretches.gap + 1) many[n - 1] = b - from[n - 1] / size;
      else {
        if (n === from.length) [from, many] = [from, many].map((o) => longer(o));
        from[n] = a * size;
        many[n++] = b - a;
      }
      last = s;
    }
    if (n === 1) whole.call(gl, mode, many[0], type, from[0]);
    else if (n) multi.multiDrawElementsWEBGL(mode, many, 0, type, from, 0, n);
  };
}
