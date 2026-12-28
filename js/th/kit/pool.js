// All models of a place in a few large buffers, so that the whole of it costs a handful of draw calls instead of one for every part, level and
// row of copies. A page holds up to 65 thousand corners; what comes takes a free stretch of one, what goes gives it back. For each picture
// (the city, a mirror, each shadow map) the page works out which stretches are wanted there and has them drawn with one call.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { SORTS, sorted } from './apart.js';
const { max, hypot, min } = Math;
// name in the shader, numbers a corner, bytes of one number, type for the card, normalized. As mesh.js lays them out
const COLS = [['position', 3, 4, 5126], ['aN', 4, 1, 5120, true], ['aC', 4, 1, 5121], ['aX', 4, 1, 5121], ['aW', 2, 4, 5126], ['aE', 4, 2, 5123], ['aG', 2, 2, 5122]]; // prettier-ignore
const COPY_WRITE = 0x8f36, STATIC = 0x88e4; // prettier-ignore
const MOST = 65534; // corners a page: 65535 means something else to the card
const COARSE = 0.5; // metres a point of a shadow map from which everything is drawn there at its simplest
/** stretches of a row of n places: take(n) -> where, or -1; give(at, n) */
export class Row {
  constructor(n) {
    this.free = [[0, n]];
  }
  fit(n) {
    return this.free.some((f) => f[1] >= n);
  }
  take(n) {
    const i = this.free.findIndex((f) => f[1] >= n);
    if (i < 0) return -1;
    const f = this.free[i],
      at = f[0];
    f[0] += n;
    f[1] -= n;
    if (!f[1]) this.free.splice(i, 1);
    return at;
  }
  give(at, n) {
    if (!n) return;
    const F = this.free;
    let i = F.findIndex((f) => f[0] > at);
    if (i < 0) i = F.length;
    F.splice(i, 0, [at, n]);
    if (F[i + 1] && at + n === F[i + 1][0]) (F[i][1] += F[i + 1][1]), F.splice(i + 1, 1); // prettier-ignore
    if (i && F[i - 1][0] + F[i - 1][1] === at) (F[i - 1][1] += F[i][1]), F.splice(i, 1); // prettier-ignore
  }
}
/** how a camera looks, in the axes of a place: ahead, to the right, up, and the angles from the middle of its picture to the side and to the top */
export function gaze(cam, { elements: n }) {
  const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements; // prettier-ignore
  const to = (i, s) => [0, 4, 8].map((k) => s * (n[k] * e[i] + n[k + 1] * e[i + 1] + n[k + 2] * e[i + 2]));
  return { z: to(8, -1), x: to(0, 1), y: to(4, 1), w: Math.atan(1 / p[0]), h: Math.atan(1 / p[5]) };
}
const angle = (a, b) => Math.acos(max(-1, min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
/** by what angle one picture goes beyond another; how much of ASIDE is used up */
export const beyond = (g, was) => max(angle(g.z, was.z), angle(g.x, was.x)) * 1.42 + max(0, g.w - was.w, g.h - was.h);
/** a row's list has first the copies that stand in the picture or at most so far beside it; it is made anew when half of that is used up */
export const ASIDE = 0.3;
const cone = new THREE.Frustum(),
  pv = new THREE.Matrix4();
class Page {
  constructor(pool, corners, index) {
    this.pool = pool;
    this.corners = new Row(corners);
    this.index = new Row(index);
    this.wide = corners > MOST; // needs indices of 32 bits
    this.far = []; // parts at their simplest, in the order of the buffer: neighbours are drawn as one
    this.near = []; // finer parts and rows of copies
    this.held = 0;
    const gl = (this.gl = E.renderer?.getContext()),
      q = (this.q = new THREE.BufferGeometry()),
      make = (bytes, index) => {
        if (!gl) return null;
        const b = gl.createBuffer();
        if (index) {
          // what a buffer is first bound to says what it may hold; and that binding belongs to the vertex array of whatever was drawn last
          const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
          gl.bindVertexArray(null);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
          gl.bindVertexArray(was);
        }
        gl.bindBuffer(COPY_WRITE, b);
        gl.bufferData(COPY_WRITE, bytes, STATIC);
        gl.bindBuffer(COPY_WRITE, null);
        return b;
      };
    this.buffers = COLS.map(([name, w, size, type, norm]) => {
      const b = make(corners * w * size),
        a = new THREE.GLBufferAttribute(b, type, w, size, corners);
      a.normalized = !!norm;
      q.setAttribute(name, a);
      return b;
    });
    const s = this.wide ? 4 : 2,
      b = make(index * s, true);
    this.buffers.push(b);
    q.setIndex(new THREE.GLBufferAttribute(b, this.wide ? 5125 : 5123, 1, s, index));
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.meshes = []; // one for each sort of material that has come: see apart.js
    this.shade = this.dress(new THREE.Mesh(q, pool.look.mat(true)), true);
    // a shadow map asks first, with the camera it will be drawn with
    this.shade.cast = (tx, i, m) => {
      const n = this.pick(this.shade, m.cam, tx);
      q.drawRange.count = n * 3 || Infinity; // for its reckoning only
      return n > 0;
    };
  }
  // a mesh, and with it a shader, only for what there is
  want(cut) {
    const { pool } = this;
    for (const s of SORTS)
      if (cut[s] && !this.meshes[s]) {
        const m = (this.meshes[s] = this.dress(new THREE.Mesh(this.q, pool.look.mat(false, false, {}, '', s)), false));
        m.sort = s;
        pool.put(m, false);
      }
  }
  // three.js draws a BatchedMesh with one call for many stretches of its buffers; that is all we want of it
  dress(m, shade) {
    m.isBatchedMesh = true;
    m._matricesTexture = m._indirectTexture = m._colorsTexture = m.colorTexture = null;
    m.starts = new Int32Array(0);
    m.frustumCulled = false; // each stretch by itself, below
    m._multiDrawCount = 0;
    m._multiDrawStarts = m._multiDrawCounts = m._multiDrawInstances = m.starts;
    m.onBeforeRender = (r, s, cam) => {
      const w = shade && (r.getRenderTarget()?.width || 1);
      this.pick(m, cam, shade ? (2 * cam.right) / w : 0);
    };
    return m;
  }
  // what this camera wants to see of the page. tx: metres a point of a shadow map, 0: a picture. Answers how many triangles
  pick(m, cam, tx) {
    const { pool, near, far } = this,
      show = pool.look.u.uShow.value,
      rough = tx >= COARSE,
      most = near.length + far.length;
    if (m.starts.length < most) {
      m.starts = new Int32Array(most * 2);
      m.counts = new Int32Array(most * 2);
      m.times = new Int32Array(most * 2);
    }
    const { starts, counts, times } = m, size = this.wide ? 4 : 2; // prettier-ignore
    cone.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(pool.node));
    let n = 0, all = 0, end = -1; // prettier-ignore
    const g = cam === E.camera ? gaze(cam, pool.node) : null;
    const put = (e, k) => {
      let { start, count } = e;
      if (m.sort !== undefined) {
        // the shadow takes all of it, a shader only its own
        for (let s = 0; s < m.sort; s++) start += e.cut[s];
        count = e.cut[m.sort];
        if (!count) return;
      }
      if (start === end && k === 1 && times[n - 1] === 1) counts[n - 1] += count;
      else {
        starts[n] = start * size;
        counts[n] = count;
        times[n++] = k;
      }
      end = start + count;
      all += (count / 3) * k;
    };
    for (const e of near) {
      let k = 1;
      if (tx && (e.set ? e.set.cast === false : pool.mute.has(e.k))) continue;
      if (e.set) {
        // the picture itself takes those before the eye, unless it has turned faster than the list; shadows and mirrors take all
        const { seen, count, gaze: was } = e.set; // prettier-ignore
        k = (g && seen && beyond(g, was) < ASIDE ? seen : count)[e.level];
        if (!k || (rough && e.tall < tx * 1.5)) continue;
      } else {
        const s = show[e.k];
        if (tx ? rough || e.level > 1 || s < 0.5 : s <= e.level - 1 || s >= e.level + 1) continue;
      }
      if (cone.intersectsBox(e.set ? e.set.box : e.box)) put(e, k);
    }
    end = -1;
    for (const e of far) {
      const s = show[e.k];
      if (tx ? pool.mute.has(e.k) || (!rough && s >= 0.5) : s >= 1) continue;
      if (cone.intersectsBox(e.box)) put(e, 1);
    }
    m._multiDrawStarts = starts.subarray(0, n);
    m._multiDrawCounts = counts.subarray(0, n);
    m._multiDrawInstances = times.subarray(0, n);
    m._multiDrawCount = n;
    return all;
  }
  // starts: where the parts of it begin in its index
  write(o, n, len, starts) {
    const { gl, buffers } = this,
      at = this.corners.take(n),
      start = this.index.take(len);
    const cuts = starts.map((from, k) => sorted(o.index, from, (starts[k + 1] ?? len) - from, o.aC[0]));
    for (const c of cuts) this.want(c);
    if (gl) {
      COLS.forEach(([name, w, size], i) => {
        gl.bindBuffer(COPY_WRITE, buffers[i]);
        gl.bufferSubData(COPY_WRITE, at * w * size, o[name][0]);
      });
      const I = this.wide === (o.index.BYTES_PER_ELEMENT === 4) ? o.index : new (this.wide ? Uint32Array : Uint16Array)(o.index);
      if (at) for (let i = 0; i < len; i++) I[i] += at;
      gl.bindBuffer(COPY_WRITE, buffers[COLS.length]);
      gl.bufferSubData(COPY_WRITE, start * I.BYTES_PER_ELEMENT, I);
      gl.bindBuffer(COPY_WRITE, null);
    }
    this.held++;
    return { page: this, at, n, start, len, cuts, stretches: [] };
  }
  end() {
    this.q.dispose();
    for (const b of this.buffers) this.gl?.deleteBuffer(b);
    this.pool.gone(...this.meshes, this.shade);
  }
}
/** a texture of n texels of four numbers (or one) that is written in pieces */
export class Sheet {
  constructor(n, wide, parts = 4) {
    const h = max(1, Math.ceil(n / wide));
    this.a = new Float32Array(wide * h * parts);
    this.t = new THREE.DataTexture(this.a, wide, h, parts === 4 ? THREE.RGBAFormat : THREE.RedFormat, THREE.FloatType);
    this.t.needsUpdate = true;
    this.row = wide * parts;
    this.touched = null; // rows from .. to
  }
  // numbers from .. to have changed
  touch(from, to) {
    const a = Math.floor(from / this.row), b = Math.ceil(to / this.row), q = this.touched; // prettier-ignore
    this.touched = q ? [min(q[0], a), max(q[1], b)] : [a, b];
  }
  // only the rows that changed go to the card
  send() {
    if (!this.touched) return;
    const [a, b] = this.touched, r = E.renderer, { t } = this, w = r?.properties.get(t).__webglTexture; // prettier-ignore
    this.touched = null;
    if (!w) return void (t.needsUpdate = true);
    const gl = r.getContext(), four = t.format === THREE.RGBAFormat; // prettier-ignore
    r.state.bindTexture(gl.TEXTURE_2D, w);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, t.image.width, b - a, four ? gl.RGBA : gl.RED, gl.FLOAT, this.a, a * this.row);
  }
}
const boxed = (b) => new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5]));
export class Pool {
  /** look: see materials(); node: where the place stands; put(mesh, shade): hangs a mesh into the scene; gone(...meshes) */
  constructor(look, node, put, gone, small) {
    Object.assign(this, { look, node, put, gone, room: small ? 32768 : MOST, pages: [], mute: new Set() }); // mute: parts without a shadow
  }
  page(n, len) {
    let p = this.pages.find((p) => p.corners.fit(n) && p.index.fit(len));
    if (p) return p;
    const c = max(this.room, n);
    this.pages.push((p = new Page(this, c, max(c * 3, len))));
    this.put(p.shade, true);
    return p;
  }
  // o: a model from the smith
  write(o, starts = [0]) {
    const n = o.position[0].length / 3, len = o.index.length; // prettier-ignore
    return this.page(n, len).write(o, n, len, starts);
  }
  /** all parts at their simplest; o.starts: where each begins in the index, o.boxes: how far it reaches */
  whole(o) {
    const h = this.write(o, o.starts);
    o.boxes.forEach((b, k) => {
      const from = o.starts[k], count = (o.starts[k + 1] ?? h.len) - from; // prettier-ignore
      if (count) h.stretches.push({ k, level: 0, box: boxed(b), start: h.start + from, count, cut: h.cuts[k] });
    });
    h.page.far.push(...h.stretches);
    h.page.far.sort((a, b) => a.start - b.start);
    return h;
  }
  /** a finer model of part k */
  part(k, level, o) {
    const h = this.write(o);
    h.stretches.push({ k, level, box: boxed(o.box), start: h.start, count: h.len, cut: h.cuts[0] });
    h.page.near.push(...h.stretches);
    return h;
  }
  /** a model of the row of copies c, which has count: [how many at each level] and box */
  copies(c, level, o) {
    const h = this.write(o),
      big = c.big;
    h.stretches.push({ set: c, level, tall: (o.box[4] - o.box[1]) * big, start: h.start, count: h.len, cut: h.cuts[0] });
    h.page.near.push(...h.stretches);
    return h;
  }
  drop(h) {
    const p = h.page, own = (e) => !h.stretches.includes(e); // prettier-ignore
    p.near = p.near.filter(own);
    p.far = p.far.filter(own);
    p.corners.give(h.at, h.n);
    p.index.give(h.start, h.len);
    if (--p.held) return;
    p.end();
    this.pages.splice(this.pages.indexOf(p), 1);
  }
  /** what is nearest is drawn first, and hides the rest. far(k): metres to part k */
  sort(far, x, y, z) {
    const d = (e) => (e.set ? hypot(max(e.set.box.min.x - x, 0, x - e.set.box.max.x), max(e.set.box.min.z - z, 0, z - e.set.box.max.z)) + 1 : far(e.k)); // prettier-ignore
    for (const p of this.pages) {
      for (const e of p.near) e.d = d(e) - e.level * 0.01;
      p.near.sort((a, b) => a.d - b.d);
    }
  }
  end() {
    for (const p of this.pages) p.end();
    this.pages.length = 0;
  }
}
/**
 * A mesh by itself, drawn the way the pages are: as a batch, of one. For three.js puts other lines before the shader of a batch, and then the
 * same shader would be two programs, each of which the compiler of Windows works on for up to half a minute.
 */
export function single(g, mat, from = 0, count = (g.index ?? g.attributes.position).count) {
  const m = new THREE.Mesh(g, mat);
  m.isBatchedMesh = true;
  m._matricesTexture = m._indirectTexture = m._colorsTexture = m.colorTexture = null;
  m._multiDrawStarts = new Int32Array([from * (g.index?.array.BYTES_PER_ELEMENT ?? 1)]);
  m._multiDrawCounts = new Int32Array([count]);
  m._multiDrawInstances = new Int32Array([1]);
  m._multiDrawCount = 1;
  return m;
}
/** the same with a shader for each sort of material in it: mat(sort). The others hang on the first and go where it goes */
export function several(g, mat) {
  const cut = sorted(g.index.array, 0, g.index.count, g.attributes.aC.array);
  let from = 0, first = null; // prettier-ignore
  for (const s of SORTS) {
    if (!cut[s]) continue;
    const m = single(g, mat(s), from, cut[s]);
    from += cut[s];
    if (first) {
      m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
      m.matrixWorld = first.matrixWorld;
      first.add(m);
    } else first = m;
  }
  return first ?? single(g, mat(0));
}
