// Little pictures of outfits for a menu, made on the spot with the page's own renderer: plain light from a window, no city.
import * as THREE from 'three';
import { COUNT, SIDES } from './rig.js';
import { Frame, set, still } from './pose.js';
import { Chain, grip } from './limbs.js';
import { Soft } from './soft.js';
import { spin } from './maths.js';
import { SKINNING } from './shade.js';
import { linear, renderer } from './draw.js';
import { made } from './index.js';
import { paint } from './wardrobe.js';
import { PEOPLE } from './figures.js';

const FS = `
precision highp float;
varying vec3 vN, vC, vA;
varying vec4 vI;
varying vec2 vUv;
flat varying int vS;
void main() {
  vec3 N = normalize(gl_FrontFacing ? vN : -vN), c = vC;
  float s = max(dot(N, normalize(vec3(.5, .65, .75))), 0.), b = max(dot(N, normalize(vec3(-.8, .2, -.3))), 0.);
  if (vS == 1) { float r = length(vUv); c = r < .25 ? vec3(.01) : r < .58 ? vec3(.05, .025, .012) : vec3(.6); }
  if (vS == 13) c *= .7 + .9 * pow(1. - abs(N.y - .55), 6.);
  c *= (vec3(1.05, 1., .93) * s * 1.5 + vec3(.33, .37, .43) * (.75 + .4 * N.y) + vec3(.5, .55, .6) * b * .5) * mix(.35, 1., vI.x);
  gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`,
  VS = `
precision highp float;
${SKINNING}
uniform mat4 uTo;
uniform vec3 uCol[16];
varying vec3 vN, vC, vA;
varying vec4 vI;
varying vec2 vUv;
flat varying int vS;
void main() {
  vec3 p, n; mat4 m;
  body(p, n, m);
  vN = n; vI = aN.wwww; vUv = uv; vA = vec3(0.);
  vS = int(aInfo.x + .5);
  vC = uCol[int(aInfo.y + .5)];
  gl_Position = uTo * vec4(p, 1.);
}`;
/** standing at ease, the weight on one leg */
function ease_(at) {
  const p = still(),
    c = new Chain(at);
  p.at = [0.02, -0.012, 0];
  set(p, 'hips', spin([0, 0, 1], 0.04));
  set(p, 'spine2', spin([0, 0, 1], -0.05));
  set(p, 'head', spin([0, 1, 0], 0.12));
  for (const s of SIDES) {
    const m = s === 'L' ? 1 : -1;
    c.arm(p, s, { flex: 0.05, out: 0.14, roll: 0.1, elbow: 0.32 });
    grip(p, s, 0.25);
    c.step(p, s, [m * 0.115 + (m < 0 ? -0.03 : 0), 0.0835, m < 0 ? 0.05 : -0.01], { foot: spin([0, 1, 0], m * 0.22) });
  }
  return p;
}
/** whole figures have a picture of their face made beforehand, for every size */
async function portrait(url, size) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  try {
    c.getContext('2d').drawImage(await new THREE.ImageLoader().loadAsync(url), 0, 0, size, size);
    return c;
  } catch {
    return null;
  }
}
let stage = null;
const waiting = new Map();
/** -> a promise of a canvas, size x size * 1.5, transparent; part: 'head' for a close look at hair and hats */
export function picture(outfit, size = 128, { part = 'all' } = {}) {
  const known = outfit?.figure && PEOPLE.find((q) => q.look.figure === outfit.figure);
  if (known) return portrait(known.picture, size);
  const key = JSON.stringify([outfit, size, part]);
  if (!waiting.has(key)) {
    waiting.set(
      key,
      made(outfit, 0.36).then((A) => (A ? draw(A, outfit, size, part) : null)),
    );
    if (waiting.size > 80) waiting.delete(waiting.keys().next().value);
  }
  return waiting.get(key);
}
function draw(A, outfit, size, part) {
  const r = renderer(),
    w = size,
    h = part === 'head' ? size : Math.round(size * 1.5),
    big = 2;
  const v = (value) => ({ value });
  stage ??= {
    scene: new THREE.Scene(),
    cam: new THREE.OrthographicCamera(),
    mat: new THREE.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: FS,
      side: THREE.DoubleSide,
      uniforms: { tBones: v(null), uRow: v(0), uFold: v(new THREE.Vector4()), uSway: v(new THREE.Vector4()), uBeat: v(0), uTo: v(new THREE.Matrix4()), uCol: v([]) }, // prettier-ignore
    }),
  };
  const { scene, cam, mat } = stage,
    f = new Frame(A.rest).bend(ease_(A.rest));
  new Soft(A.soft, A.rest).step(0, f, { x: 0, y: 0, z: 0, yaw: Math.PI, k: 1 });
  const data = new Float32Array(COUNT * 12);
  data.set(f.m);
  const tex = new THREE.DataTexture(data, COUNT * 3, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  mat.uniforms.tBones.value = tex;
  mat.uniforms.uCol.value = Array.from({ length: 16 }, (_, i) => linear(paint(outfit).col[i] ?? 0x888888));
  const g = new THREE.BufferGeometry(),
    a = (n, q, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(q, k, norm));
  a('position', A.pos, 3);
  a('uv', A.uv, 2);
  a('aN', A.nrm, 4, true);
  a('aBones', A.bones, 4);
  a('aShares', A.shares, 4, true);
  a('aInfo', A.info, 4);
  a('aFoldA', A.foldA, 4);
  a('aFoldB', A.foldB, 4);
  a('aTurnA', A.turnA, 4, true);
  a('aTurnB', A.turnB, 4, true);
  g.setIndex(new THREE.BufferAttribute(A.index, 1));
  const o = new THREE.Mesh(g, mat);
  o.frustumCulled = false;
  scene.add(o);
  // seen a little from the side
  const tall = part === 'head' ? 0.21 : 0.96,
    mid = part === 'head' ? 1.6 : 0.89,
    t = new THREE.Matrix4().makeRotationY(-0.42),
    P = new THREE.Matrix4().makeOrthographic((-tall * w) / h, (tall * w) / h, tall, -tall, -2, 2);
  mat.uniforms.uTo.value
    .copy(P)
    .multiply(new THREE.Matrix4().makeTranslation(0, -mid, 0))
    .multiply(t);
  const to = new THREE.WebGLRenderTarget(w * big, h * big, { depthBuffer: true }),
    was = r.getRenderTarget(),
    clear = r.getClearColor(new THREE.Color()),
    alpha = r.getClearAlpha();
  r.setRenderTarget(to);
  r.setClearColor(0, 0);
  r.clear();
  r.render(scene, cam);
  const px = new Uint8Array(w * h * big * big * 4);
  r.readRenderTargetPixels(to, 0, 0, w * big, h * big, px);
  r.setClearColor(clear, alpha);
  r.setRenderTarget(was);
  scene.remove(o);
  g.dispose();
  tex.dispose();
  to.dispose();
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    q = c.getContext('2d'),
    out = q.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let k = 0; k < 4; k++) {
        const i = ((h * big - 1 - y * big) * w * big + x * big) * 4 + k,
          s = px[i] + px[i + 4] + px[i - w * big * 4] + px[i - w * big * 4 + 4];
        out.data[(y * w + x) * 4 + k] = s / 4;
      }
  q.putImageData(out, 0, 0);
  return c;
}
