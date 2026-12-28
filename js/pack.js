// Many kinds of props (props.js) with one look in a single draw call, and one more for each map of the sun: thirty kinds of things on the houses were
// thirty calls. The models lie in a texture, cut into runs of 16 triangles; the card gets a list of "this run, for that copy" and reads the corners itself.
//
//   const pack = new Pack({ name, fs })          fs as for Props, but with `flat varying float vTag;` where kinds differ (Props' option tag)
//   new Props({ ..., pack, tag: 1 })             keeps its own range, its rows and its shadow; vs may use vTag too
// Props.update() says dirty(), and updateProps() calls write() once all kinds have been looked at.
import * as THREE from 'three';
import { mat, scene, shadowScene } from './engine.js';
import { COMMON } from './glsl.js';
import { PROP_VS } from './props.js';
const RUN = 48, // corners
  ROW = 16, // numbers an entry: the prop's own twelve, then first corner, range, tag
  WIDE = 1023; // texels in a row of the texture: three a corner
const FETCH = `
uniform highp sampler2D tPack;
attribute vec4 iD;
flat varying float vTag;`,
  READ = `void main() {
  int at_ = (int(iD.x) + int(position.x)) * 3;
  ivec2 to_ = ivec2(at_ % ${WIDE}, at_ / ${WIDE});
  vec4 a_ = texelFetch(tPack, to_, 0), b_ = texelFetch(tPack, to_ + ivec2(1, 0), 0), c_ = texelFetch(tPack, to_ + ivec2(2, 0), 0);
  vec3 own_ = a_.xyz, out_ = vec3(a_.w, b_.xy), aC = vec3(b_.zw, c_.x);
  float aM = c_.y, uRange = iD.y;
  vec2 aW = c_.zw;
  vTag = iD.z;`;
// the shader of a single kind, reading its corners from the texture instead
const packed = (vs) => {
  const [head, body] = vs.split('void main() {');
  return (
    head.replace(/attribute \w+ a[CMW];/g, '').replace('uniform float uRange;', '') +
    FETCH +
    '\n' +
    READ +
    body.replace(/\bposition\b/g, 'own_').replace(/\bnormal\b/g, 'out_')
  );
};
export class Pack {
  constructor({ name, vs = PROP_VS, fs, uniforms = {}, side = 2, shadow = true }) {
    this.kinds = [];
    this.corners = []; // [array of twelve numbers a corner], a run after the other
    this.n = 0; // corners so far
    this.t = { value: null };
    this.changed = false;
    const u = { ...uniforms, tPack: this.t },
      list = (s) => {
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: RUN }, (_, i) => i), 1)); // prettier-ignore
        g.instanceCount = 0;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
        const m = new THREE.Mesh(g, mat(packed(vs), s ? 'void main(){gl_FragColor=vec4(1.);}' : COMMON + fs, u, { side }));
        m.name = name;
        m.matrixAutoUpdate = m.frustumCulled = m.visible = false;
        (s ? shadowScene : scene).add(m);
        return { g, m, buf: null, room: 0, n: 0 };
      };
    this.lists = [list(false), ...(shadow ? [list(true)] : [])];
    if (shadow)
      // the large ones come first: a coarse map takes only those (js/shadows.js)
      this.lists[1].m.cast = (texel) => {
        let n = 0;
        for (const k of this.casting) if (k.shade.grain >= texel * 1.2) n = k.until;
        return n || false;
      };
    this.casting = [];
  }
  // a model joins: -> { first, runs }
  model(g) {
    const ix = g.index?.array,
      { position: P, normal: N, aC, aM, aW } = g.attributes,
      count = ix ? ix.length : P.count,
      runs = Math.ceil(count / RUN),
      o = new Float32Array(runs * RUN * 12);
    for (let i = 0; i < count; i++) {
      const k = ix ? ix[i] : i;
      o.set([P.getX(k), P.getY(k), P.getZ(k), N ? N.getX(k) : 0, N ? N.getY(k) : 1, N ? N.getZ(k) : 0], i * 12);
      if (aC) o.set([aC.getX(k), aC.getY(k), aC.getZ(k), aM ? aM.getX(k) : 0, aW ? aW.getX(k) : 0, aW ? aW.getY(k) : 0], i * 12 + 6); // prettier-ignore
    }
    const at = { first: this.n, runs };
    this.corners.push(o);
    this.n += runs * RUN;
    this.stale = true;
    return at;
  }
  add(p, shadow) {
    p.lies = this.model(p.g);
    if (shadow) p.casts = shadow === true ? p.lies : this.model(shadow);
    this.kinds.push(p);
  }
  texture() {
    const high = Math.ceil((this.n * 3) / WIDE),
      a = new Float32Array(high * WIDE * 4);
    let at = 0;
    for (const o of this.corners) (a.set(o, at), (at += o.length));
    this.t.value?.dispose();
    const t = (this.t.value = new THREE.DataTexture(a, WIDE, high, THREE.RGBAFormat, THREE.FloatType));
    t.needsUpdate = true;
    this.stale = false;
  }
  write() {
    if (!this.changed) return;
    this.changed = false;
    if (this.stale) this.texture();
    const [A, B] = this.lists;
    // what the river mirrors by day comes first (Mesh.few, js/engine.js drawMirror)
    const large = (p) => p.mesh.across >= 3 && p.mirrored !== false,
      seen = this.kinds.filter((p) => p.n).sort((a, b) => large(b) - large(a));
    this.fill(A, seen, (p) => [p.buf.array, p.n, p.lies]);
    A.m.few = seen.reduce((n, p) => (large(p) ? p.last : n), 0);
    if (!B) return;
    this.casting = this.kinds.filter((p) => p.m).sort((a, b) => b.shade.grain - a.shade.grain);
    this.fill(B, this.casting, (p) => [p.all.array, p.m, p.casts], true);
  }
  fill(L, kinds, of, shadow) {
    let need = 0;
    for (const p of kinds) {
      const [, n, k] = of(p);
      need += n * k.runs;
      if (shadow) p.until = need;
      else p.last = need;
    }
    L.g.instanceCount = L.n = need;
    L.m.visible = need > 0;
    if (!need) return;
    if (need > L.room) {
      L.g.dispose();
      delete L.g._maxInstanceCount;
      L.room = Math.ceil((need * 1.4) / 256) * 256;
      L.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(L.room * ROW), ROW).setUsage(THREE.DynamicDrawUsage);
      ['iA', 'iB', 'iC', 'iD'].forEach((k, i) => L.g.setAttribute(k, new THREE.InterleavedBufferAttribute(L.buf, 4, i * 4)));
    }
    const o = L.buf.array;
    let q = 0;
    for (const p of kinds) {
      const [a, n, { first, runs }] = of(p),
        range = p.range,
        tag = p.tag;
      for (let i = 0; i < n * 12; i += 12)
        for (let r = 0; r < runs; r++, q += ROW) {
          for (let j = 0; j < 12; j++) o[q + j] = a[i + j];
          o[q + 12] = first + r * RUN;
          o[q + 13] = range;
          o[q + 14] = tag;
        }
    }
    L.buf.clearUpdateRanges();
    L.buf.addUpdateRange(0, need * ROW);
    L.buf.needsUpdate = true;
  }
}
