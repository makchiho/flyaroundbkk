// Puts bodies on the screen: geometry and materials, a small shadow map of their own (the city's is kept from frame to frame and too coarse
// for a face), and the pass that lays their shadows on whatever stands round them.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { again } from '../../data.js';
import { COMMON, PHONE } from '../../shade/common.js';
import { COUNT, BONE } from './rig.js';
import { Goods, HELMET } from './goods.js';
import { KEY } from './key.js';
import { ss } from './maths.js';
import { CAST_FS, CAST_VS, CLOTH_FS, HAIR_FS, SKIN_FS, VS } from './shade.js';
import { swimming } from './swim.js';
import { WHOLE_CAST_FS, WHOLE_CAST_VS, WHOLE_FS, WHOLE_VS } from './shade-whole.js';

const v = (x) => ({ value: x }),
  { Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;
const ROWS = 12, // people at most
  SHEET = 2048, // the shadows of all: a big square for the first, small ones for the others
  sheet = {
    bones: new Float32Array(COUNT * 3 * ROWS * 4),
    last: new Float32Array(COUNT * 3 * ROWS * 4), // the bones of the last picture
    was: null,
    tex: null,
    map: null,
    rows: new Array(ROWS).fill(null),
  };
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 12),
  stage = new THREE.Scene(),
  SPOTS = [[0, 0, 0.5], [0.5, 0, 0.25], [0.75, 0, 0.25], [0.5, 0.25, 0.25], [0.75, 0.25, 0.25], [0, 0.5, 0.25], [0.25, 0.5, 0.25], [0.5, 0.5, 0.25], [0.75, 0.5, 0.25], [0, 0.75, 0.25], [0.25, 0.75, 0.25], [0.5, 0.75, 0.25]]; // prettier-ignore
export const everyone = new Set();
export const renderer = () => E.renderer;

function start() {
  if (sheet.tex) return;
  sheet.tex = new THREE.DataTexture(sheet.bones, COUNT * 3, ROWS, THREE.RGBAFormat, THREE.FloatType);
  sheet.tex.needsUpdate = true;
  sheet.was = new THREE.DataTexture(sheet.last.slice(), COUNT * 3, ROWS, THREE.RGBAFormat, THREE.FloatType);
  const d = new THREE.DepthTexture(SHEET, SHEET, THREE.UnsignedIntType);
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  sheet.map = new THREE.WebGLRenderTarget(SHEET, SHEET, { depthTexture: d, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); // prettier-ignore
  // a rear mirror may draw a figure before its shadow was ever drawn: without this the card has no such map yet and leaves the figure out
  renderer()?.initRenderTarget?.(sheet.map);
  hooks.shift.push((dx, dz) => {
    for (const f of everyone) ((f.past.elements[12] += dx), (f.past.elements[14] += dz));
  });
  if (E.renderer) shade();
  hooks.pass.fogged.push({ on: () => [...everyone].some((f) => f.shown), run: ground });
}
const attr = (a, n, norm = false) => new THREE.BufferAttribute(a, n, norm);
/** colours come as sRGB numbers 0xrrggbb and are kept linear */
export const linear = (hex) => {
  const f = (c) => ((c /= 255), c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return new V3(f(hex >> 16), f((hex >> 8) & 255), f(hex & 255));
};
const paintings = new Map();
/** a picture that is painted on a figure, loaded once */
export function painting(url) {
  if (!paintings.has(url)) {
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.ready = again(() => new THREE.ImageLoader().loadAsync(url)).then((i) => ((t.image = i), (t.needsUpdate = true)));
    t.ready.catch(() => paintings.delete(url)); // whoever asks later gets a new try
    paintings.set(url, t);
  }
  return paintings.get(url);
}
/** reads a picture that is there already: (u, v) -> [red, green, blue], 0..1 */
function reader(url) {
  const { image } = painting(url),
    c = document.createElement('canvas'),
    w = (c.width = image.width),
    h = (c.height = image.height),
    g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  const { data } = g.getImageData(0, 0, w, h);
  return (u, v) => {
    const x = Math.floor((u - Math.floor(u)) * w),
      y = h - 1 - Math.floor((v - Math.floor(v)) * h),
      i = (y * w + x) * 4;
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
  };
}
const FLAT = new THREE.DataTexture(new Uint8Array([128, 128, 64, 255]), 1, 1); // stands in for a relief: no folds, a little shine
FLAT.needsUpdate = true;
const NONE = [0, 0, 0];
/** One person on the screen. A: from make(); paint: see wardrobe.js */
export class Figure {
  constructor(first = false) {
    start();
    this.row = first ? 0 : sheet.rows.findIndex((r, i) => i && !r);
    if (this.row < 0) throw new Error('too many people');
    sheet.rows[this.row] = this;
    this.bones = sheet.bones.subarray(this.row * COUNT * 12, (this.row + 1) * COUNT * 12);
    this.root = new M4();
    this.past = new M4(); // where it stood in the last picture
    this.rides = false; // sits in something the engine follows as E.ride, which then is all the antialiasing needs
    this.known = false; // whether it was in the last picture at all
    this.shown = false;
    this.mine = first; // travels with the camera
    this.meshes = [];
    const spot = SPOTS[this.row];
    this.u = {
      tBones: v(sheet.tex),
      tWas: v(sheet.was),
      uWasRoot: v(new M4()),
      uWasVP: v(new M4()),
      uGo: v(0),
      uSize: v(new THREE.Vector2(1, 1)),
      uRow: v(this.row),
      uRoot: v(new M4()),
      uFold: v(new V4()),
      uSway: v(new V4()),
      uBeat: v(0),
      uCol: v(Array.from({ length: 16 }, () => new V3(0.5, 0.5, 0.5))),
      uAlt: v(Array.from({ length: 16 }, () => new V3(0.8, 0.8, 0.8))),
      uPat: v(new Float32Array(16)),
      tOwn: v(sheet.map.depthTexture),
      uOwn: v(new M4()),
      uOwnAt: v(new V4(spot[0], spot[1], spot[2], 0.002)),
      uFace: v(new V4(0.025, 1, 1, 0)),
      uFace2: v(new V4(1, 0, 0.0146, 0.3)),
      uGaze: v(new V4()),
      uIris: v(new V3(0.06, 0.028, 0.012)),
      uBrow: v(new V3(0.012, 0.009, 0.008)),
      uLip: v(new V3(0.42, 0.17, 0.14)),
      uSweat: v(0),
      uGrin: v(0),
      uStride: v(new THREE.Vector2()),
      uSwirl: v(0),
      uTwist: v(0),
      uReach: v(new THREE.Vector2()),
      uBow: v(0),
      uSoaked: v(0),
      uMud: v(0), // how much of a wet field is on them, see muddy() in shade.js
      uBare: v(0),
      uHelm: v(new V4(0, 0, 0, 0)), // whole figures: middle of the helmet in the pose of the corners, and whether it is on
      uFrom: v(new M4()),
      ...KEY,
    };
    const kind = first ? E.riding : E.moving,
      two = { side: THREE.DoubleSide };
    // a mark of their own, so that the pass below knows whom it need not darken twice
    this.marked = (m) => {
      kind(m).fragmentShader = m.fragmentShader.replace(
        /gl_FragColor\.a=\.9[68];}$/,
        E.MARK
          ? `gl_FragColor.a = uGo > .5 ? mark(vWas, vNow, uSize) : ${first ? '.95' : '.975'};}`
          : `gl_FragColor.a=${first ? '.95' : '.975'};}`,
      );
      if (E.MARK)
        m.fragmentShader = m.fragmentShader.replace(
          'void main()',
          `varying vec3 vWas, vNow;\nuniform vec2 uSize;\nuniform float uGo;\n${E.MARK}void main()`,
        );
      return m;
    };
    this.mats = [SKIN_FS, CLOTH_FS, HAIR_FS].map((f, i) => this.marked(E.mat(VS, f, this.u, i ? two : {})));
    this.sized = (r) => {
      const t = r.getRenderTarget();
      if (t) this.u.uSize.value.set(t.width, t.height);
    };
    this.goods = new Goods(this, stage, this.row);
    this.dark = new THREE.ShaderMaterial({
      vertexShader: CAST_VS,
      fragmentShader: CAST_FS,
      uniforms: this.u,
      side: THREE.DoubleSide,
    });
    everyone.add(this);
  }
  /** a new body or new clothes */
  wear(A) {
    this.strip();
    const at = A.whole
      ? {
          position: attr(A.pos, 3),
          uv: attr(A.uv, 2),
          aN: attr(A.whole.normal, 4),
          aT: attr(A.whole.tangent, 4),
          aBones: attr(A.bones, 4),
          aShares: attr(A.shares, 4, true),
        }
      : {
          position: attr(A.pos, 3),
          uv: attr(A.uv, 2),
          aN: attr(A.nrm, 4, true),
          aBones: attr(A.bones, 4),
          aShares: attr(A.shares, 4, true),
          aInfo: attr(A.info, 4),
          aFoldA: attr(A.foldA, 4),
          aFoldB: attr(A.foldB, 4),
          aTurnA: attr(A.turnA, 4, true),
          aTurnB: attr(A.turnB, 4, true),
        };
    const index = attr(A.index, 1),
      geo = (start, count) => {
        const g = new THREE.BufferGeometry();
        for (const k in at) g.setAttribute(k, at[k]);
        g.setIndex(index);
        g.setDrawRange(start, count);
        return g;
      },
      put = (g, m, to) => {
        const o = new THREE.Mesh(g, m);
        o.frustumCulled = false;
        o.matrixAutoUpdate = false;
        o.visible = false;
        o.name = 'person';
        o.onBeforeRender = this.sized;
        to.add(o);
        this.meshes.push(o);
        return o;
      };
    const [light, dark] = A.whole ? this.figure(A.whole) : [null, this.dark];
    for (const g of A.groups) put(geo(g.start, g.count), light ?? this.mats[g.kind], E.scene);
    this.cast = put(geo(0, A.index.length), dark, stage);
    if (A.whole) this.painted[2].uNeck.value.fromArray(A.bind[BONE.neck]).y += 0.03;
    // a figure with feet of its own: the same corners with other triangles, see paint()
    this.soles = A.whole?.barefoot && { shod: index, bare: attr(A.whole.barefoot, 1), off: false };
    this.A = A;
    this.shod = index;
    this.dry = A.whole && at;
    this.swims = false;
    this.painted?.[2].uSuit.value.set(0, 0, 0, 0);
  }
  /** the materials for a whole figure out of a file; whole: see body() in figures.js */
  figure({ pictures, tones = [], hair, skin, eyes, iris, face, lid, shoe, socks, suit, brows = 0.02 } = {}) {
    if (!this.painted) {
      const u = {
        ...this.u,
        tColour: v(null),
        tRelief: v(null),
        tMask: v(null),
        uTones: v(Array.from({ length: 4 }, () => new V3())),
        uHair: v(new V4(0, 0, 0, 0)),
        uSkin: v(new V4(0, 0, 0, 0)),
        uTop: v(new V4(0, 0, 0, 0)),
        uLegs: v(new V4(0, 0, 0, 0)),
        uEyes: v(new V4(0, 9, 1, 1)),
        uSocks: v(new V4(0, 0, 0, 0)),
        uShoe: v(new V3()),
        uLid: v(new V3()),
        uFore: v(new V3()),
        uFleck: v(new V4()),
        uBrow: v(new V4()),
        uMouth: v(new V4()),
        uChin: v(new V4()),
        uCollar: v(new V4()),
        uLapel: v(new V4()),
        uSpeck: v(new V4()),
        uRuff: v(new V4()),
        uOpen: v(new V4(0, 0, 1, 0)),
        uRim: v(new V4()),
        uIris: v(new V4(0, 0, 1, 0)),
        uTone: v(new V3()),
        uLook: v(new V3()),
        uSay: v(new V3()),
        uNeck: v(new V3()), // where it is closed without the head
        uSuit: v(new V4()), // swimming clothes, see swim()
        uRash: v(new V3()),
        uShorts: v(new V3()),
      };
      this.painted = [
        this.marked(E.mat(WHOLE_VS, WHOLE_FS, u, { side: THREE.DoubleSide })),
        new THREE.ShaderMaterial({ vertexShader: WHOLE_CAST_VS, fragmentShader: WHOLE_CAST_FS, uniforms: this.u, side: THREE.DoubleSide }), // prettier-ignore
        u,
      ];
    }
    const [, , u] = this.painted;
    const { colours, masks, relief } = pictures ?? {};
    if (suit) (u.uRash.value.fromArray(suit[0]), u.uShorts.value.fromArray(suit[1]));
    if (pictures) ((u.tColour.value = painting(colours)), (u.tMask.value = painting(masks)));
    if (this.relief !== relief) ((this.relief = relief), (this.worn = 0), (u.tRelief.value = FLAT));
    tones.forEach((q, i) => u.uTones.value[i].fromArray(q));
    // the fourth number: 0 leaves it as it is painted
    if (hair) u.uHair.value.set(...hair, 1);
    if (skin) u.uSkin.value.set(...skin, 1);
    if (eyes) {
      (u.uEyes.value.set(eyes[0], eyes[1], brows, 0), u.uLid.value.set(...lid), u.uShoe.value.set(...shoe, 0));
      (u.uOpen.value.fromArray(iris.open), u.uRim.value.set(...iris.rim, eyes[5]), u.uIris.value.set(...iris.at, 0), u.uTone.value.fromArray(iris.tone)); // prettier-ignore
      this.ball = iris.ball;
      const none = [0, 0, 0, 0],
        {
          fore = lid,
          fleck,
          brow = none,
          mouth = none,
          chin = none,
          collar,
          lapel,
          speck = none,
          neck = none,
          bare,
        } = face ?? {};
      u.uFore.value.fromArray(fore);
      u.uFleck.value.fromArray(fleck ?? none);
      u.uBrow.value.set(brow[0], brow[1], brow[2], fleck ? 1 : 0);
      u.uMouth.value.fromArray(mouth);
      u.uChin.value.set(chin[0], chin[1], chin[2], bare ? 1 : 0);
      u.uCollar.value.set(...(collar ?? [0, 0, 0]), collar && !lapel ? 1 : 0);
      u.uLapel.value.fromArray(lapel ?? none);
      u.uSpeck.value.fromArray(speck);
      u.uRuff.value.fromArray(neck);
    }
    if (socks) u.uSocks.value.set(...socks, u.uSocks.value.w);
    return this.painted;
  }
  /** of a whole figure: how far the eyes are shut, where they look (radians to the left, down), whether the shoes are off: feet, or socks
   *  painted over them, and what the face says, see SAYS in shade-whole.js */
  paint(shut, [yaw, pitch], unshod, say = NONE) {
    if (!this.painted) return;
    const [, , u] = this.painted;
    u.uLook.value.set((this.ball ?? 0) * Math.sin(yaw), -(this.ball ?? 0) * Math.sin(pitch), shut);
    u.uSay.value.fromArray(say);
    // folds and pores come once the city has got what it needs, at the latest after some seconds: the first step does not wait for them
    if (u.tRelief.value === FLAT && !this.asked && ++this.worn > (E.idle() ? 60 : 600)) {
      const { relief } = this,
        t = painting(relief),
        done = () => (this.asked = false);
      this.asked = true;
      t.ready.then(() => (done(), this.relief === relief && (u.tRelief.value = t)), done);
    }
    const s = this.soles;
    u.uSocks.value.w = unshod && !s && !this.swims ? 1 : 0;
    if (!s || s.off === !!unshod) return;
    s.off = !!unshod;
    if (this.swims) return; // they have triangles of their own
    this.fit();
  }
  /** which triangles the body and its shadow are drawn with: in shoes, barefoot, in swimming clothes; on phones fewer where that does not show */
  fit() {
    const w = this.A.whole,
      bare = this.soles?.off ? 1 : 0,
      few = (l) => (l?.[bare] ? ((l.sent ??= [])[bare] ??= attr(l[bare], 1)) : null),
      all = this.swims ? w.swim.all : bare ? this.soles.bare : this.shod,
      body = (PHONE && !this.swims && this.small && few(w.mid)) || all,
      shade = (PHONE && !this.swims && few(w.low)) || all;
    for (const o of this.meshes) {
      const g = o.geometry,
        index = o === this.cast ? shade : body;
      if (g.index === index) continue;
      g.setIndex(index);
      g.setDrawRange(0, index.count);
    }
  }
  /** once a picture, on phones: does it fill less than half the height of the picture? Then the middle step does */
  size(eye) {
    if (!this.A?.whole) return;
    const e = this.root.elements,
      far = Math.sqrt((e[12] - eye.x) ** 2 + (e[13] + 1 - eye.y) ** 2 + (e[14] - eye.z) ** 2),
      much = (0.88 * E.camera.projectionMatrix.elements[5]) / Math.max(far, 0.1);
    this.small = much < (this.small ? 0.6 : 0.5); // half a metre between going and coming back, or it would flicker
    this.fit();
  }
  /** a little of the work on them, while somebody is still on the beach. -> whether they are there */
  sew() {
    const w = this.A?.whole;
    if (!w || !this.painted || w.swim) return !!w?.swim;
    // for three milliseconds a picture; no step of it takes longer than a few more
    const t0 = performance.now();
    let done, value;
    do ({ done, value } = (w.sewing ??= swimming(this.A, reader(w.pictures.masks))).next());
    while (!done && performance.now() - t0 < 3);
    if (done) w.swim = value;
    return done;
  }
  /** into swimming clothes and out of them: the same triangles with corners drawn in to the body, made when they are first wanted */
  swim(on) {
    const { A } = this;
    if (!A?.whole || !this.painted || !!on === !!this.swims) return;
    if (on) while (!this.sew());
    const s = on && A.whole.swim;
    this.swims = !!on;
    this.painted[2].uSuit.value.set(on ? (A.body.fem ? 1 : 2) : 0, s ? s.waist : 0, s ? s.hem : 0, s ? s.ankle : 0);
    const all = on
      ? (s.at ??= {
          position: attr(s.pos, 3),
          uv: attr(s.uv, 2),
          aN: attr(s.normal, 4),
          aT: attr(s.tangent, 4),
          aBones: attr(s.bones, 4),
          aShares: attr(s.shares, 4, true),
          aSuit: attr(s.inside, 2),
        })
      : this.dry;
    if (on) s.all ??= attr(s.index, 1);
    for (const { geometry: g } of this.meshes) for (const k in all) g.setAttribute(k, all[k]);
    this.fit();
  }
  /** a helmet for a whole figure, whose hair has to go into it */
  helmet(on) {
    const h = this.A?.whole && this.A.bind[BONE.head];
    if (on && h) this.u.uHelm.value.set(h[0], h[1] + HELMET.up, h[2] + HELMET.back, 1);
    else this.u.uHelm.value.w = 0;
    this.goods.helmet = !!(on && h);
  }
  strip() {
    const used = new Set();
    for (const o of this.meshes) {
      o.removeFromParent();
      used.add(o.geometry);
    }
    for (const g of used) g.dispose();
    this.meshes = [];
  }
  show(on) {
    this.shown = on && this.meshes.length > 0;
    for (const o of this.meshes) if (o !== this.cast) o.visible = this.shown;
    if (!this.shown) for (const t of this.goods.all.values()) t.mesh.visible = false;
  }
  free() {
    this.show(false);
    this.strip();
    for (const m of [...this.mats, ...(this.painted ?? []).slice(0, 2)]) m.dispose();
    this.goods.free();
    sheet.rows[this.row] = null;
    everyone.delete(this);
  }
}
const at = new V3(),
  dir = new V3(),
  T = new M4(),
  bias = new M4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
/** what the antialiasing has to know of the last picture; farther than some metres is a jump, and no way */
function came(f, eye) {
  const { u, past, root } = f,
    a = past.elements,
    b = root.elements;
  const went = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]);
  u.uGo.value = E.MARK && f.known && went < 5 && !(f.mine && f.rides) ? 1 : 0;
  const e = u.uWasRoot.value.copy(past).elements;
  e[12] -= eye.x;
  e[13] -= eye.y;
  e[14] -= eye.z;
  if (E.MARK) u.uWasVP.value.copy(E.wasVP).multiply(T.makeTranslation(eye.x, eye.y, eye.z)); // from the eye: far from 0, 0 it would tremble
  past.copy(root);
  f.known = true;
  f.goods.came();
}
/** Once a frame, when all are posed and the camera stands: matrices from the eye, bones to the card, shadows from the sun */
export function ready() {
  const list = [...everyone].filter((f) => f.shown);
  for (const f of everyone) if (!f.shown) f.known = false;
  if (!list.length) return;
  const eye = E.camera.position,
    sun = E.G.uSun.value,
    r = E.renderer;
  sheet.tex.needsUpdate = true;
  sheet.was.image.data.set(sheet.last);
  sheet.last.set(sheet.bones);
  sheet.was.needsUpdate = true;
  const was = r.getRenderTarget(),
    auto = r.autoClear;
  r.autoClear = false;
  r.setRenderTarget(sheet.map);
  r.clear();
  cam.up.set(0, Math.abs(sun.y) > 0.98 ? 0 : 1, Math.abs(sun.y) > 0.98 ? 1 : 0);
  for (const f of list) {
    if (PHONE) f.size(eye);
    const e = f.u.uRoot.value.copy(f.root).elements;
    e[12] -= eye.x;
    e[13] -= eye.y;
    e[14] -= eye.z;
    // who looks through these eyes may do so from the middle of the body, as aboard a train: then the body steps back until its eyes are there,
    // or one looks down into one's own collar
    if (f.u.uBare.value > 0.5 && f.eyes) {
      const [x, , z] = f.eyes,
        by = Math.min(1, 0.3 / (Math.hypot(eye.x - x, eye.z - z) || 1));
      if (by > 0.3) ((e[12] += (eye.x - x) * by), (e[14] += (eye.z - z) * by));
      // who turns to look back turns the shoulders too. This body does not, so it gives way, or one sees one's own closed collar from above
      const { x: right, z: aside } = dir.set(1, 0, 0).applyQuaternion(E.camera.quaternion),
        long = Math.hypot(e[8], e[10]) || 1,
        back = ss(-0.25, 0.45, (e[10] * right - e[8] * aside) / long / (Math.hypot(right, aside) || 1));
      ((e[12] += (e[8] / long) * 0.34 * back), (e[14] += (e[10] / long) * 0.34 * back));
    }
    came(f, eye);
    // the light looks at the middle of the body
    const h = BONE.spine2 * 12,
      b = f.bones;
    at.set(b[h + 3], b[h + 7] + b[h + 5], b[h + 11]).applyMatrix4(f.u.uRoot.value);
    if (f.A) {
      const q = (f.A.bind ?? f.A.rest)[BONE.spine2];
      at.set(
        b[h] * q[0] + b[h + 1] * q[1] + b[h + 2] * q[2] + b[h + 3],
        b[h + 4] * q[0] + b[h + 5] * q[1] + b[h + 6] * q[2] + b[h + 7],
        b[h + 8] * q[0] + b[h + 9] * q[1] + b[h + 10] * q[2] + b[h + 11],
      ).applyMatrix4(f.u.uRoot.value); // prettier-ignore
    }
    const R = 1.32,
      spot = SPOTS[f.row];
    cam.left = cam.bottom = -R;
    cam.right = cam.top = R;
    cam.near = 0;
    cam.far = 6;
    cam.position.copy(at).addScaledVector(dir.copy(sun), 3);
    cam.lookAt(at);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    T.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    f.u.uFrom.value.multiplyMatrices(T, f.u.uRoot.value);
    f.u.uOwn.value.multiplyMatrices(bias, T);
    f.u.uOwnAt.value.w = (2 * R) / (SHEET * spot[2]);

    sheet.map.viewport.set(spot[0] * SHEET, spot[1] * SHEET, spot[2] * SHEET, spot[2] * SHEET);
    r.setRenderTarget(sheet.map);
    const own = [f.cast, ...f.goods.shades()];
    for (const o of stage.children) o.visible = own.includes(o);
    r.render(stage, cam);
  }
  sheet.map.viewport.set(0, 0, SHEET, SHEET);
  r.autoClear = auto;
  r.setRenderTarget(was);
}

// ---- shadows on the ground and on everything near ----
const GROUND_FS = `
${COMMON}
uniform sampler2D tD, tMark;
uniform sampler2DShadow tOwn;
uniform mat4 uOwn;
uniform vec4 uOwnAt;
uniform vec3 uR, uU, uF, uFeet[2], uMid;
uniform vec2 uNF;
uniform float uShut;
varying vec2 vUv;
vec3 stood(vec2 u) {
  float z = textureLod(tD, u, 0.).r;
  z = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  return (uF + (u.x * 2. - 1.) * uR + (u.y * 2. - 1.) * uU) * z;
}
void main() {
  vec2 h = 1. / vec2(textureSize(tD, 0)), at = (floor(vUv / h) + .5) * h;
  float mark = textureLod(tMark, vUv, 0.).a;
  vec3 q = stood(at), a = stood(at + vec2(h.x, 0.)) - q, b = stood(at + vec2(0., h.y)) - q, a2 = q - stood(at - vec2(h.x, 0.)), b2 = q - stood(at - vec2(0., h.y));
  // the smaller step on either side, so that an edge does not tilt the surface
  a = dot(a, a) < dot(a2, a2) ? a : a2;
  b = dot(b, b) < dot(b2, b2) ? b : b2;
  vec3 N = normalize(cross(a, b) + 1e-12);
  if (dot(N, q) > 0.) N = -N;
  // 2 and more: whoever tells the way it came, this body or one of the crowd; which of them cannot be told
  bool own_ = (mark > .945 && mark < .955) || (mark > .97 && mark < .978) || mark > 1.5;
  vec3 u = (uOwn * vec4(q + N * .006, 1.)).xyz;
  float nl = dot(N, uSun), lit_ = 1., low = max(-dot(q - uMid, uSun), 0.);
  if (u.x > .005 && u.y > .005 && u.x < .995 && u.y < .995 && nl > 0.) {
    float an = ign() * 6.2832, s = 0., soft = (.0025 + .0047 * low) / 1.32 * .5;
    const int LOOK = ${PHONE ? 5 : 12};
    for (int i = 0; i < LOOK; i++) {
      float f = float(i);
      vec2 o = vec2(cos(an + f * 2.4), sin(an + f * 2.4)) * sqrt((f + .5) / float(LOOK)) * soft;
      s += textureLod(tOwn, vec3(uOwnAt.xy + clamp(u.xy + o, .003, .997) * uOwnAt.z, min(u.z, .9999) - .001), 0.);
    }
    lit_ = max(s / float(LOOK), uShut * smoothstep(.6, .85, low));
  }
  vec3 w = vec3(.3, .6, .1), P = q + uCam;
  float sun = 0.;
  if (lit_ < .995 && uSunCol.r + uSunCol.b > 1e-4) sun = dot(uSunCol, w) * max(nl, 0.) * shadow(P, N) * cloudSh(P.xz);
  float sky = dot(mix(uGndCol, uSkyCol, N.y * .5 + .5), w) + uNight * .05;
  float k = (1. - lit_) * sun / (sun + sky + 1e-4);
  // the sky, too, is hidden close to the feet and under the body
  float near = 0.;
  for (int i = 0; i < 2; i++) {
    vec3 e = q - uFeet[i];
    float up = max(abs(e.y) - .03, 0.);
    near = max(near, exp(-dot(e.xz, e.xz) / (.017 + up * .35)) * exp(-up * 9.));
  }
  vec3 m = q - uMid;
  near = near * .62 + .16 * exp(-dot(m.xz, m.xz) * 4.5) * exp(-max(abs(m.y) - 1.1, 0.) * 3.) * max(N.y, 0.);
  k = 1. - (1. - k) * (1. - near * sky / (sun * lit_ + sky + 1e-4));
  gl_FragColor = vec4(0., 0., 0., own_ ? 0. : clamp(k, 0., 1.));
}
`;
let pass = null,
  quad = null;
const own = new THREE.Scene();
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// Its own little scene among those of the engine: the program is made ready ahead, and until then there is no shadow instead of a standstill
function shade() {
  const U = { tD: v(null), tMark: v(null), tOwn: v(sheet.map.depthTexture), uOwn: v(new M4()), uOwnAt: v(new V4()), uR: v(new V3()), uU: v(new V3()), uF: v(new V3()), uFeet: v([new V3(), new V3()]), uShut: v(0), uMid: v(new V3()), uNF: v(new THREE.Vector2()) }; // prettier-ignore
  pass = E.mat('varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', GROUND_FS, U, {
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass);
  quad.frustumCulled = false;
  own.add(quad);
  E.stages.push(own);
}
function ground(c, src) {
  if (!pass) shade();
  const u = pass.uniforms,
    e = E.camera.matrixWorld.elements,
    r = E.renderer,
    auto = r.autoClear;
  u.tD.value = c.D;
  u.tMark.value = c.T.main.texture;
  u.uNF.value.copy(c.nf);
  u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * E.camera.aspect);
  u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
  u.uF.value.set(-e[8], -e[9], -e[10]);
  r.autoClear = false;
  for (const f of everyone) {
    if (!f.shown || !scissor(f, src)) continue;
    u.uOwn.value.copy(f.u.uOwn.value);
    u.uOwnAt.value.copy(f.u.uOwnAt.value);
    u.uMid.value.copy(at);
    u.uShut.value = f.rides && f.shut ? 1 : 0;
    if (f.low) u.uMid.value.y -= 99; // a pair of shoes: there is no body over them
    'LR'.split('').forEach((s, i) => joint(f, 'foot' + s, u.uFeet.value[i], [0, -0.075, 0.06]));
    r.setRenderTarget(src);
    r.render(own, flat);
  }
  src.scissorTest = false;
  r.setRenderTarget(null);
  r.autoClear = auto;
  return src;
}
/** where a joint stands, from the eye */
function joint(f, name, out, off = [0, 0, 0]) {
  const i = BONE[name],
    q = (f.A.bind ?? f.A.rest)[i], // a figure out of a file stands otherwise than a body of ours at rest
    b = f.bones,
    j = i * 12,
    [x, y, z] = [q[0] + off[0], q[1] + off[1], q[2] + off[2]];
  return out
    .set(b[j] * x + b[j + 1] * y + b[j + 2] * z + b[j + 3], b[j + 4] * x + b[j + 5] * y + b[j + 6] * z + b[j + 7], b[j + 8] * x + b[j + 9] * y + b[j + 10] * z + b[j + 11])
    .applyMatrix4(f.u.uRoot.value); // prettier-ignore
}
const p = new V3();
/** only the part of the picture that the shadow can reach is worked on */
function scissor(f, t) {
  joint(f, 'spine2', at);
  const sun = E.G.uSun.value,
    long = Math.min(2.2 / Math.max(sun.y, 0.12), 14);
  let x0 = 1, y0 = 1, x1 = -1, y1 = -1, behind = false; // prettier-ignore
  for (let i = 0; i < 16; i++) {
    const far = i & 8 ? long : 0;
    p.set(
      at.x + (i & 1 ? 1.35 : -1.35) - sun.x * far,
      at.y + (i & 2 ? 1.2 : -1.35) - sun.y * far,
      at.z + (i & 4 ? 1.35 : -1.35) - sun.z * far,
    );
    p.add(E.camera.position).applyMatrix4(E.camera.matrixWorldInverse);
    if (p.z > -E.camera.near) {
      behind = true;
      continue;
    }
    p.applyMatrix4(E.camera.projectionMatrix);
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
  }
  if (behind) ((x0 = y0 = -1), (x1 = y1 = 1));
  const c = (q) => Math.min(1, Math.max(0, q * 0.5 + 0.5)),
    a = Math.floor(c(x0) * t.width),
    b = Math.floor(c(y0) * t.height),
    w = Math.ceil(c(x1) * t.width) - a,
    h = Math.ceil(c(y1) * t.height) - b;
  if (w < 1 || h < 1) return false;
  t.scissorTest = true;
  t.scissor.set(a, b, w, h);
  return true;
}
