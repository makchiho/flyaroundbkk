// Instanced props: thousands of copies of one small model, refilled from the cells around the camera.
//
//   const tank = new Props({ geo: model((b) => b.ink(0x99aabb, M.metal).loft([[1, 0], [1, 2]])), range: 900, max: 6000 });
//   hooks.cell.push((cell, D) => later(() => tank.set(cell.key, rows)));   hooks.drop.push((c) => tank.drop(c.key));
//
// rows: Float32Array, 12 numbers per copy: x, y, z, yaw,  sx, sy, sz, kind,  r, g, b, seed   (world metres; z = -north)
// Parts of the model inked pure white (1,1,1) take the row's r,g,b. kind and seed reach the shader as vK.x and vK.y.
// The default shading is the landmark material set (M in build.js). Pass fs for your own; it may use every varying below and lit().
import * as THREE from 'three';
import { G, mat, scene, shadowScene, S, GX, GY, alt } from './engine.js';
import { COMMON } from './glsl.js';
import { LM_FS } from './lmshade.js';
import { Build } from './build.js';
import { ahead, stale, version, waits, within } from './sector.js';
import { hooks } from './hooks.js';
import { O, frameFor } from './land/frame.js';
import { read } from './th/houses/rules.js';
export const PROP_VS = `
attribute vec3 aC;
attribute float aM;
attribute vec2 aW;
attribute vec4 iA, iB, iC;
uniform float uRange;
uniform vec3 uEye;
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
void main() {
  float q = cos(iA.w), r = sin(iA.w);
  float g = 1. - smoothstep(uRange * .85, uRange, length(iA.xyz - uEye));  // shrink away at the edge instead of popping
  vec3 p = position * iB.xyz * g, n = normal / max(abs(iB.xyz), vec3(1e-4));
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = normalize(vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q));
  vC = min(aC.r, min(aC.g, aC.b)) > .999 ? iC.rgb : aC;
  vM = aM;
  vW = aW;
  vK = vec2(iB.w, iC.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const model = (f) => {
  const b = new Build();
  b.at(0, 0, 0);
  f(b);
  return b.geo();
};
const all = new Set(),
  packs = new Set();
export class Props {
  constructor({
    geo,
    range = 600,
    max = 4000,
    shadow = true, // or a simpler model that throws the same shadow
    stands = !!shadow, // the player bumps into it (js/play/places.js)
    fs = LM_FS,
    vs = PROP_VS,
    uniforms = {},
    side = 2,
    order = 0,
    material = {},
    name = '', // for whoever counts what is drawn: tools/test/tris.mjs
    pack = null, // drawn together with other kinds of the same look (pack.js); vs, fs, uniforms and side are the pack's
    tag = 0,
  }) {
    this.stands = vs === PROP_VS && stands;
    this.range = range;
    this.max = max;
    this.cells = new Map();
    this.frame = new Map(); // key -> the frame its rows are measured from
    this.at = null;
    const g = (this.g = new THREE.InstancedBufferGeometry());
    if (geo.index) g.index = geo.index;
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.n = this.m = 0; // copies in the lists: of the picture, of the shadows
    g.instanceCount = 0;
    if (pack) return this.join(pack, tag, shadow);
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 12), 12).setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), range + 60);
    const u = { uRange: { value: range }, ...uniforms };
    this.u = u;
    this.mesh = new THREE.Mesh(g, mat(vs, COMMON + fs, u, { side, ...material }));
    if (name) this.mesh.name = 'prop ' + name;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = order;
    this.mesh.across = 0; // metres of the largest of them: small ones are left out of the river's mirror by day (js/engine.js)
    if (!g.boundingBox) g.computeBoundingBox();
    this.whole = g.boundingBox.getSize(new THREE.Vector3());
    scene.add(this.mesh);
    if (shadow) {
      let sg = g;
      if (shadow.attributes) {
        sg = this.sg = new THREE.InstancedBufferGeometry();
        if (shadow.index) sg.index = shadow.index;
        for (const k in shadow.attributes) sg.setAttribute(k, shadow.attributes[k]);
      } else {
        sg = this.sg = new THREE.InstancedBufferGeometry();
        if (g.index) sg.index = g.index;
        for (const k in geo.attributes) sg.setAttribute(k, geo.attributes[k]);
      }
      // shadows need what stands behind the eye too
      this.all = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 12), 12).setUsage(THREE.DynamicDrawUsage);
      ['iA', 'iB', 'iC'].forEach((k, i) => sg.setAttribute(k, new THREE.InterleavedBufferAttribute(this.all, 4, i * 4)));
      sg.instanceCount = 0;
      sg.boundingSphere = g.boundingSphere;
      this.shade = new THREE.Mesh(sg, mat(vs, 'void main(){gl_FragColor=vec4(1.);}', u, { side }));
      this.shade.matrixAutoUpdate = false;
      this.shade.grain = 0; // see shadows.js
      shadowScene.add(this.shade);
      sg.computeBoundingBox();
      this.size = sg.boundingBox.getSize(new THREE.Vector3());
    }
    this.number = all.size;
    all.add(this);
  }
  join(pack, tag, shadow) {
    const room = () => ({ array: new Float32Array(this.max * 12) }),
      size = (g) => (g.boundingBox || (g.computeBoundingBox(), g.boundingBox)).getSize(new THREE.Vector3());
    Object.assign(this, { pack, tag, buf: room(), mesh: { across: 0 }, whole: size(this.g) });
    if (shadow) {
      const g = shadow.attributes ? shadow : this.g;
      Object.assign(this, { all: room(), shade: { grain: 0 }, size: size(g) });
    }
    pack.add(this, shadow);
    packs.add(pack);
    this.number = pack.number ??= all.size; // all its lists at once
    all.add(this);
  }
  // frame: what the rows are measured from, if it is not the frame in use
  set(key, rows, frame = frameFor(key)) {
    this.cells.set(key, rows);
    this.frame.set(key, frame);
    for (const f of hooks.props) f(this, key, rows, frame);
    const { x, y, z } = this.whole;
    for (let i = 0; i < rows.length; i += 12)
      this.mesh.across = Math.max(this.mesh.across, x * rows[i + 4], y * rows[i + 5], z * rows[i + 6]);
    if (this.shade)
      for (let i = 0; i < rows.length; i += 120)
        this.shade.grain = Math.max(
          this.shade.grain,
          Math.min(Math.max(this.size.x * rows[i + 4], this.size.z * rows[i + 6]), 2 * this.size.y * rows[i + 5]),
        );
    this.at = null;
  }
  drop(key) {
    this.frame.delete(key);
    if (!this.cells.delete(key)) return;
    this.at = null;
    for (const f of hooks.props) f(this, key, null);
  }
  // called every frame by mods.js; refills only after the eye has moved a tenth of the range or has turned
  update(eye) {
    const still = this.at && this.at.distanceTo(eye) < this.range * 0.1;
    if ((still && !stale(this.ver, this.number)) || (this.at && waits(this.number))) return;
    this.ver = version();
    if (!still) this.at = (this.at || new THREE.Vector3()).copy(eye);
    const R = this.range * 1.1,
      o = this.buf.array,
      q = still ? null : this.all?.array;
    let n = 0,
      m = 0;
    const near = [],
      slack = this.range * 0.1 + this.mesh.across * 1.5 + 2, // the way until the next filling, and the largest of them
      low = alt() < R + 400;
    if (low)
      for (const [k, a] of this.cells) {
        const [cx, cy] = k.split('_').map(Number),
          d = Math.max(Math.abs(GX + (cx + 0.5) * S - eye.x), Math.abs(GY + (cy + 0.5) * S + eye.z));
        if (d < R + S / 2 + 40) near.push([d, a, this.frame.get(k)]);
      }
    near.sort((a, b) => a[0] - b[0]); // if there is not room for all, the far ones go without
    for (const [, a, frame] of near) {
      const dx = frame[0] - O.x, // from the frame of these rows to the one in use
        dz = frame[1] - O.z;
      for (let i = 0; i < a.length && n < this.max && m < this.max; i += 12) {
        const x = a[i] + dx - eye.x,
          y = a[i + 1] - eye.y,
          z = a[i + 2] + dz - eye.z;
        if (x * x + y * y + z * z > R * R) continue;
        if (q) {
          const at = m++ * 12;
          for (let j = 0; j < 12; j++) q[at + j] = a[i + j];
          q[at] += dx;
          q[at + 2] += dz;
        }
        if (!(slack < 60 ? within(x, z, slack) : ahead(x, z))) continue;
        const at = n++ * 12;
        for (let j = 0; j < 12; j++) o[at + j] = a[i + j];
        o[at] += dx;
        o[at + 2] += dz;
      }
    }
    this.g.instanceCount = this.n = n;
    this.m = m;
    if (this.pack) return void (this.pack.changed = true);
    this.g.boundingSphere.center.copy(eye);
    this.mesh.visible = n > 0;
    this.send(this.buf, n);
    if (!q) return;
    this.sg.instanceCount = m;
    this.shade.visible = m > 0;
    this.send(this.all, m);
  }
  send(b, n) {
    b.clearUpdateRanges();
    b.addUpdateRange(0, n * 12);
    b.needsUpdate = true;
  }
}
hooks.shift.push(() => all.forEach((p) => (p.at = null)));
export const updateProps = (eye) => {
  for (const p of all) p.update(eye);
  for (const p of packs) p.write();
};
hooks.cut.push(updateProps);
// The ordinary buildings of a cell, decoded from D: centre x,z, length L (along ang), width W, height H, base, kind, seed (as in shade/box.js), detail rank.
// World direction of the length axis is (cos ang, -sin ang) in (x, z); of the width axis (sin ang, cos ang).
// kind: 0 shophouse, 1 house, 2 small block, 3 condominium, 4 glass office, 5 warehouse, 6 mall or big block, 7 temple hall, 8 canopy, 9 bridge building, 10 rooftop plant
export function* boxes(cell, D) {
  if (!D.a) return;
  const x0 = GX + cell.cx * S,
    z0 = -(GY + cell.cy * S);
  for (let i = 0; i < D.a.length; i += 4) {
    const aB = D.b[i],
      kind = D.b[i + 3] % 16;
    yield {
      i: i / 4,
      x: x0 + (D.a[i] / 65535) * S,
      z: z0 - (D.a[i + 1] / 65535) * S,
      y: D.ag ? D.ag[i / 2] : 0, // its floor, in the country
      L: D.a[i + 2] / 50,
      W: D.a[i + 3] / 50,
      ang: (aB / 65535) * 3.14159265,
      H: D.b[i + 1] / 20,
      color: D.b[i + 2],
      kind,
      style: (D.b[i + 3] >> 4) & 7, // condominiums and offices, see massing.js
      base: read(D.b[i + 3]).base,
      seed:
        kind === 3 || kind === 4 || kind === 10
          ? ((D.b[i + 2] * 37 + aB * 101) % 1021) / 1021
          : (D.a[i] * 0.01371 + D.a[i + 1] * 0.02713 + aB * 0.0077) % 1,
    };
  }
}
// The streets, elevated decks and rail of a cell: { x[], y[], h[]|null, w, c, f, g[] }, x and y in metres from the cell's centre, y pointing
// north. roadPoint gives world x,z of point i. c is the class (see shade/road.js), f & 4 means elevated: h metres above the ground. In the
// country the ground is not level: g, if there is one, is the height of the road bed over the sea, and h comes on top (roadHeight).
export const roads = (D) => D.cars || [];
export const roadPoint = (cell, r, i) => [GX + (cell.cx + 0.5) * S + r.x[i], -(GY + (cell.cy + 0.5) * S + r.y[i])];
export const roadHeight = (r, i) => (r.g ? r.g[i] : 0) + (r.h ? r.h[i] : 0);
