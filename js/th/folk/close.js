// The ten to thirty people nearest the player, with faces, fingers and folds. Their bodies are the player's own kind (js/play/hero), made to
// measure in a worker; here they share one buffer, cut into places, and are drawn all at once: a draw each for skin, cloth and hair. What
// belongs to one person (bones, colours, face, how far they have faded in) is a row of a small table that the shaders look up.
//
//   const C = new Close({ big: 4, small: 22, budget: 0 })
//   C.show(persons, eye, dt)     persons as in mind.js, nearest first, each posed: p.body (pose.js), p.fit (fit.js)
//                                sets p.shown 0..1: how much of them is drawn here; the crowd draws the rest, dot for dot
//   C.stats                      { people, tris, waiting, ms, made: bodies so far, sewing: seconds the worker took for them }
import { helper } from '../../turns.js';
import * as THREE from 'three';
import * as E from '../../engine.js';
import { moving, ashore } from '../../traffic/moving.js';
import { BONE, COUNT } from '../../play/hero/rig.js';
import { HEAD } from '../../play/hero/face.js';
import { KEY } from '../../play/hero/key.js';
import { LAMP_GLSL, U as LAMPS } from './lamps.js';
import { SKIN_FS, CLOTH_FS, HAIR_FS, sortOf } from '../../play/hero/shade.js';

const PLACE = {
    big: { v: 26000, i: 126000, detail: 0.35 },
    small: { v: 9800, i: 48000, detail: 0.22 },
  },
  // on phones the tailor thins each body (js/play/hero/thin.js): [triangles aimed at, metres a surface may move for that]. A thinned `big` one looks more like
  // the full one than a whole `small` one does, with fewer triangles than that
  FEW = { big: [8000, 0.005], small: [4500, 0.006] },
  COST = { big: 8000, small: 4900 }, // what they really come to, on average of eight roles
  OWN = COUNT * 3, // the first texel of a row after the bones
  // texels of a row from there on
  T = {
    fold: 0,
    sway: 1,
    part: 2,
    gaze: 3,
    sheet: 4,
    face: 36,
    face2: 37,
    iris: 38,
    brow: 39,
    lip: 40,
    wet: 41,
  }, // sheet: 32 colours
  WIDE = OWN + 42,
  FADE = 0.35, // seconds
  SOON = 1, // seconds: whoever is out of the picture before that is not dressed any more,
  PIECE = 4000, // corners of a body written in one picture, 0.24 MB, and three times as many numbers of its triangles
  FAST = 8; // when they go by faster than this, metres a second: on foot nothing changes
// ---- the buffer ----
// name in a mesh, name in the shader, numbers a corner, kind of number, the card's word for it, normalized
const COLS = [
    ['pos', 'position', 3, Float32Array, 5126],
    ['nrm', 'aN', 4, Int8Array, 5120, true],
    ['uv', 'uv', 2, Float32Array, 5126],
    ['bones', 'aBones', 4, Uint8Array, 5121],
    ['shares', 'aShares', 4, Uint8Array, 5121, true],
    ['info', 'aInfo', 4, Uint8Array, 5121],
    ['foldA', 'aFoldA', 4, Int16Array, 5122],
    ['foldB', 'aFoldB', 4, Int16Array, 5122],
    ['turnA', 'aTurnA', 4, Int8Array, 5120, true],
    ['turnB', 'aTurnB', 4, Int8Array, 5120, true],
  ],
  COPY_WRITE = 0x8f36; // a place to bind a buffer to that three.js does not use
// so many bytes on the card with nothing in them
function room(gl, bytes, index) {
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
  gl.bufferData(COPY_WRITE, bytes, gl.DYNAMIC_DRAW);
  gl.bindBuffer(COPY_WRITE, null);
  return b;
}
// ---- shaders: the player's own, with a table instead of uniforms ----
// what the fragment stage knows about one person -> texel of their row
const WHO = {
  uFace: `WHO(${T.face})`,
  uFace2: `WHO(${T.face2})`,
  uGaze: `WHO(${T.gaze})`,
  uIris: `WHO(${T.iris}).rgb`,
  uBrow: `WHO(${T.brow}).rgb`,
  uLip: `WHO(${T.lip}).rgb`,
  uSweat: `WHO(${T.wet}).x`,
  uSoaked: `WHO(${T.wet}).y`,
  uGrin: `WHO(${T.wet}).z`, // nothing writes it yet
  uMud: `WHO(${T.wet}).w`,
};
const LOOKUP = `flat varying int vRow;
uniform highp sampler2D tBones;
#define WHO(k) texelFetch(tBones, ivec2(${OWN} + (k), vRow), 0)
`;
/** takes the declarations of what is now looked up out of a shader, and the player's private shadow map with them */
export function shared(src) {
  let s = src.replace(/uniform\s+(\w+)\s+([^;]+);/g, (all, type, list) => {
    const names = list.split(',').map((q) => q.trim()),
      left = names.filter((q) => !(q in WHO) && !['tOwn', 'uOwn', 'uOwnAt'].includes(q));
    return left.length === names.length ? all : left.length ? `uniform ${type} ${left.join(', ')};` : '';
  });
  const a = s.indexOf('float own(vec3'),
    b = a < 0 ? -1 : s.indexOf('\n}', a);
  if (b > 0) s = s.slice(0, a) + 'float own(vec3 q, vec3 N, float soft) { return 1.; }' + s.slice(b + 2);
  // the bulb of a stall lights whoever stands near
  s = s
    .replace(/gl_FragColor = vec4\(c, 1\.\);/, (all) => {
      const n = /lit\(alb, M,/.test(s) ? 'M' : 'N';
      return `c += alb * (stall(vP, ${n}) + WHO(${T.part}).w * uNight * uNight * vec3(1., .95, .84) * (.52 + .34 * ${n}.y)); ${all}`;
    })
    .replace(/void main\(\)/, `${LAMP_GLSL}void main()`);
  // closed hair (mane.js) shows strands of a few millimetres where the finest ones have run together
  s = s.replace(
    /one = clamp\(\.5 \+ lump \* 1\.1 \+/,
    (
      all,
    ) => `float t_ = u.x * 330. + noise(u * 3.1, 0.) * 7., w_ = 1. - smoothstep(.3, 1., px * 330.), g_ = h11(mod(floor(t_), 997.)) - .5, e_ = abs(fract(t_) - .5) * 2.;
    lump += w_ * (g_ * .42 - .16 * e_ * e_) + (1. - smoothstep(.3, 1., px * 90.)) * .10 * sin(u.x * 520. + 3. * noise(u * 2., 0.));
    ${all}`,
  );
  // bare feet: between the toes and under them it is dark, or a light line parts them from the road
  s = s.replace('vec3 a3 = pow(', 'ao *= mix(.12, 1., smoothstep(-.004, .042, vQ.y));\n  vec3 a3 = pow(');
  // a face as calm as the painted ones beside it (CALM in the vertex shader): half the shade that lies on every face, hardly any blotches
  s = s
    .replace('alb *= 1. - dim *', 'alb *= 1. - .5 * dim *')
    .replace('alb *= 1. + (mottle *', 'alb *= 1. + (head ? .4 : 1.) * (mottle *')
    .replace('spot * .6 * old', 'spot * (head ? .15 : .6) * old');
  const main = s.indexOf('void main()'),
    open = s.indexOf('{', main) + 1,
    use = Object.entries(WHO).map(([k, v]) => `#define ${k} ${v}\n`).join(''); // prettier-ignore
  // one kind of dots with the crowd's own fading: what one leaves out the other draws
  const head = s.indexOf('varying vec3 vP');
  return s.slice(0, head) + LOOKUP + use + s.slice(head, open) + `\n  vec2 part = WHO(${T.part}).xy;\n  float dot_ = ign();\n  if (dot_ < part.x || dot_ >= part.y) discard;` + s.slice(open); // prettier-ignore
}
const VS = `
precision highp float;
precision highp int;
attribute vec4 aN, aBones, aShares, aInfo, aFoldA, aFoldB, aTurnA, aTurnB;
attribute float aRow;
uniform vec3 uCam, uFrom;  // uFrom: the point the bones are measured from
uniform float uBeat;
varying vec3 vP, vN, vQ, vNb, vT, vE;
varying vec2 vUv;
varying vec4 vI;
flat varying int vStuff, vSlot;
flat varying vec3 vCol, vAlt;
flat varying float vPat;
${LOOKUP}
uniform highp sampler2D tWas;
uniform mat4 uWasVP;
uniform vec3 uWasFrom;
uniform float uGo;
varying vec3 vWas, vNow;
mat4 bone(int k) {
  return mat4(texelFetch(tBones, ivec2(k, vRow), 0), texelFetch(tBones, ivec2(k + 1, vRow), 0), texelFetch(tBones, ivec2(k + 2, vRow), 0), vec4(0., 0., 0., 1.));
}
mat4 boneWas(int k) {
  return mat4(texelFetch(tWas, ivec2(k, vRow), 0), texelFetch(tWas, ivec2(k + 1, vRow), 0), texelFetch(tWas, ivec2(k + 2, vRow), 0), vec4(0., 0., 0., 1.));
}
void main() {
  vRow = int(aRow + .5);
  vec4 fold = WHO(${T.fold}), sway = WHO(${T.sway});
  ivec4 b = ivec4(aBones + .5) * 3;
  mat4 m = aShares.x * bone(b.x) + aShares.y * bone(b.y) + aShares.z * bone(b.z) + aShares.w * bone(b.w);  // rows
  vec2 f = position.x > 0. ? fold.xz : fold.yw;
  vec3 p = position + (aFoldA.xyz * f.x + aFoldB.xyz * f.y) * 1e-5, n = aN.xyz + (aTurnA.xyz * (abs(aInfo.x - 13.) < .5 ? 0. : f.x) + aTurnB.xyz * f.y) * 2.;  // not for hair: there it is the way of the strands
  float loose = aFoldA.w / 1000.;
  vec3 wave = vec3(sin(position.y * 21. + position.x * 9. - uBeat * 7.), 0., cos(position.y * 17. + position.z * 14. - uBeat * 8.3));
  // where it was in the last picture, by the one bone that holds it most: enough for the antialiasing to find it again
  int most = aShares.x >= max(aShares.y, max(aShares.z, aShares.w)) ? b.x : aShares.y >= max(aShares.z, aShares.w) ? b.y : aShares.z >= aShares.w ? b.z : b.w;
  vec3 came = uGo > .5 ? (vec4(p, 1.) * boneWas(most)).xyz - (vec4(p, 1.) * bone(most)).xyz + uWasFrom : vec3(0.);
  p = (vec4(p, 1.) * m).xyz + (sway.xyz + wave * sway.w * .011) * loose * loose;
  mat3 R = mat3(m);
  float open_ = aN.w;
  // CALM: with few corners every fold beside nose, mouth and eyes throws a wedge of shade. The front of the face is lit as if it were rounder
  if (aInfo.x < .5 && abs(aInfo.y - 2.) < .5 && aInfo.w < 1.) {
    vec3 h = position - vec3(${HEAD.map((q) => q.toFixed(4)).join(', ')});
    float on = .62 * smoothstep(.0, .05, h.z) * smoothstep(-.125, -.10, h.y);
    n = mix(n, normalize((h + vec3(0., .01, .03)) * vec3(1.1, .6, 1.)) * length(n), on);
    open_ = mix(open_, 1., on * .8);
  }
  vN = n * R;
  p += uFrom - uCam;
  vP = p + uCam;
  vE = p;
  vQ = position;
  vNb = aN.xyz;
  vUv = uv;
  vStuff = int(aInfo.x + .5);
  vSlot = int(aInfo.y + .5);
  vI = vec4(open_, aInfo.z / 4000., aInfo.w, loose);
  vec4 c = WHO(${T.sheet} + vSlot);  // sixteen colours with their patterns, then the second colours
  vCol = c.rgb;
  vPat = c.w;
  vAlt = WHO(${T.sheet + 16} + vSlot).rgb;
  // R holds rows: a vector times R goes from the body to the scene, R times a vector back again. It is a little larger or smaller than a turn
  vT = vStuff == 13 ? aTurnA.xyz * R : R * -normalize(p);
  vNow = (uWasVP * vec4(p, 1.)).xyw;
  vWas = (uWasVP * vec4(p + came, 1.)).xyw;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
}
`;

export class Close {
  constructor({ big = 4, small = 22, keep = 90, budget = 0 } = {}) {
    this.keep = keep; // sewn bodies kept for the next who look the same
    this.budget = budget; // triangles for all of them together; 0: no limit and whole bodies
    const places = [];
    let v = 0,
      i = 0;
    for (const [kind, n] of [['big', big], ['small', small]])
      for (let k = 0; k < n; k++) {
        places.push({ row: places.length, kind, v, i, who: null, groups: null, t: 0, key: null, left: 0 });
        v += PLACE[kind].v;
        i += PLACE[kind].i;
      } // prettier-ignore
    this.places = places;
    this.big = big;
    this.small = small;
    this.most = big + small;
    this.stats = {
      people: 0,
      tris: 0,
      waiting: 0,
      ms: 0,
      faults: 0,
      made: 0,
      sewing: 0,
    };
    // ---- one buffer for all ----
    // The card is told how large it is and gets no empty numbers; bodies go straight there (write()). The page keeps no copy: when the card is
    // lost it begins again anyway
    const g = (this.g = new THREE.BufferGeometry()),
      gl = (this.gl = E.renderer.getContext());
    this.at = {};
    for (const [key, name, w, Kind, type, norm] of COLS) {
      const a = new THREE.GLBufferAttribute(room(gl, v * w * Kind.BYTES_PER_ELEMENT), type, w, Kind.BYTES_PER_ELEMENT, v);
      a.normalized = !!norm;
      g.setAttribute(name, (this.at[key] = a));
    }
    const rows = new Uint8Array(v);
    for (const p of places) rows.fill(p.row, p.v, p.v + PLACE[p.kind].v);
    g.setAttribute('aRow', new THREE.BufferAttribute(rows, 1));
    g.setIndex(new THREE.GLBufferAttribute(room(gl, i * 4, true), 5125, 1, 4, i));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    // ---- the table ----
    // two of them take turns: what was the present picture is the last one next time, and the card has it already. Only the rows of those who
    // are there are sent (send())
    this.tables = [0, 1].map(() => {
      const t = new THREE.DataTexture(new Float32Array(WIDE * places.length * 4), WIDE, places.length, THREE.RGBAFormat, THREE.FloatType); // prettier-ignore
      t.needsUpdate = true; // whole only once
      return Object.assign(t, { rows: new Set() }); // those the card does not have yet
    });
    [this.table, this.was] = this.tables;
    this.data = this.table.image.data;
    this.turn = 0;
    this.writing = null; // the body that is being put into the buffer
    this.uni = { ...LAMPS, tBones: { value: this.table }, uFrom: { value: new THREE.Vector3() }, uBeat: { value: 0 },
      // the last picture: its bones, the point they were measured from (from the present one), and whether there is any way to tell
      tWas: { value: null }, uWasFrom: { value: new THREE.Vector3() }, uWasVP: { value: new THREE.Matrix4() }, uGo: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, ...KEY }; // prettier-ignore
    this.uni.tWas.value = this.was;
    this.eye = new THREE.Vector3();
    this.drawn = 0; // the picture that these bones have been drawn in, 0 not yet
    // four draws, each of as many pieces as there are people: skin, what is sewn, hair, whatever else is worn (see apart())
    this.meshes = [SKIN_FS, '#define SORT 1\n' + CLOTH_FS, HAIR_FS, '#define SORT 2\n' + CLOTH_FS].map((fs, kind) => {
      const m = new THREE.Mesh(
        g,
        moving(
          E.mat(VS, shared(fs), this.uni, {
            side: kind ? THREE.DoubleSide : THREE.FrontSide,
          }),
        ),
      );
      Object.assign(m, {
        isBatchedMesh: true, // for the renderer: many pieces of one buffer in one call
        _multiDrawStarts: new Int32Array(this.most), _multiDrawCounts: new Int32Array(this.most), _multiDrawCount: 0,
        _multiDrawInstances: null, _matricesTexture: null, _indirectTexture: null, _colorsTexture: null,
        frustumCulled: false, matrixAutoUpdate: false, visible: false, name: 'close ' + kind,
      }); // prettier-ignore
      // who sits in the player's own train is as still as its walls for the antialiasing (alpha .96, see riding() in js/engine.js)
      m.material.fragmentShader = m.material.fragmentShader.replace(
        'gl_FragColor.a=.98;',
        `gl_FragColor.a = WHO(${T.part}).z > .5 ? .96 : mark(vWas, vNow, uSize);`,
      ).replace('void main()', `varying vec3 vWas, vNow;\nuniform vec2 uSize;\n${E.MARK}void main()`); // prettier-ignore
      m.onBeforeRender = (r, _, cam) => {
        this.send(r);
        const e = cam.matrixWorld.elements,
          t = r.getRenderTarget();
        this.uni.uWasVP.value.copy(E.wasVP).multiply(shift.makeTranslation(e[12], e[13], e[14])); // measured from the eye, or far from 0, 0 it would tremble
        if (t) this.uni.uSize.value.set(t.width, t.height);
        // the same bones drawn again, as in a picture that stands: nobody has moved
        const now = E.G.uFrame.value;
        if (!this.drawn) this.drawn = now;
        else if (this.drawn !== now) this.uni.uGo.value = 0;
      };
      E.scene.add(ashore(m));
      return m;
    });
    // ---- the tailor ----
    this.shapes = new Map(); // key and detail -> { state: 'asked' | 'here' | 'fault', mesh, used }
    this.jobs = new Map(); // id -> shape
    this.serial = 0;
    const done = ({ data }) => {
      const s = this.jobs.get(data.id);
      this.jobs.delete(data.id);
      if (!s) return;
      if (data.fault) {
        s.state = 'fault';
        if (!this.stats.faults++) console.warn('a passer-by could not be dressed:', data.fault);
        return;
      }
      s.mesh = apart(data.mesh);
      this.stats.made++;
      this.stats.sewing += data.ms / 1000;
      s.state = 'here';
    };
    // a second pair of hands where there are cores to spare
    this.workers = Array.from({ length: (navigator.hardwareConcurrency || 4) > 7 ? 2 : 1 }, () => {
      const w = helper(
        'tailor',
        4,
        () => new Worker(new URL('./tailor.js', import.meta.url), { type: 'module', name: 'tailor' }),
      );
      w.onmessage = done;
      w.onerror = (e) => (this.stats.faults++, console.warn('tailor:', e.message));
      return w;
    });
  }
  // a shape by its key; asks for it when it is not there yet
  shape(fit, kind, d) {
    const key = kind + fit.key;
    let s = this.shapes.get(key);
    if (!s) {
      if (this.jobs.size > 5) return null;
      s = { state: 'asked', mesh: null, used: 0 };
      this.shapes.set(key, s);
      this.jobs.set(++this.serial, s);
      this.workers[this.serial % this.workers.length].postMessage({
        id: this.serial,
        look: fit.look,
        detail: PLACE[kind].detail,
        most: this.budget && FEW[kind],
        d: d + (kind === 'big' ? 3 : 0),
      });
      if (this.shapes.size > this.keep) {
        // forgets the one that has not been worn for longest
        let old = null;
        for (const [k, q] of this.shapes) if (q.state === 'here' && (!old || q.used < old[1].used)) old = [k, q];
        if (old && old[1] !== s) this.shapes.delete(old[0]);
      }
    }
    s.used = performance.now();
    return s.state === 'here' ? s : null;
  }
  // the rows that have changed, to the card. By hand: three.js would send the whole table
  send(r) {
    for (const t of this.tables) {
      if (!t.rows.size) continue;
      const on = r.properties.get(t);
      if (!on.__webglTexture)
        r.initTexture(t); // the first time: all of it
      else {
        const gl = r.getContext(),
          rows = [...t.rows].sort((a, b) => a - b);
        r.state.bindTexture(gl.TEXTURE_2D, on.__webglTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        for (let i = 0, k; i < rows.length; i = k) {
          for (k = i + 1; rows[k] === rows[k - 1] + 1;) k++; // neighbours in one go
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, rows[i], WIDE, k - i, gl.RGBA, gl.FLOAT, t.image.data, rows[i] * WIDE * 4);
        }
      }
      t.rows.clear();
    }
  }
  // whether somebody goes by so fast that they are out of the picture before one has seen them: the crowd's figure does for them. By how
  // they have moved past the eye since the last picture, so whoever rides along with the player is not meant
  brief(p, eye, dt) {
    const x = p.x - eye.x,
      z = p.z - eye.z,
      o = p.past,
      known = o?.turn === this.turn - 1,
      vx = known ? (x - o.x) / dt : 0,
      vz = known ? (z - o.z) / dt : 0;
    p.past = { x, z, turn: this.turn };
    if (!dt) return false; // a still picture
    if (!known) return true; // the next picture tells
    if (vx * vx + vz * vz < FAST * FAST) return false;
    const e = E.camera.matrixWorld.elements,
      l = Math.sqrt(e[8] * e[8] + e[10] * e[10]) || 1,
      fx = -e[8] / l,
      fz = -e[10] / l,
      deep = x * fx + z * fz,
      v = vx * fx + vz * fz,
      // so deep they pass the edge of the picture
      edge = Math.max(0, Math.abs(x * fz - z * fx) - 0.5) * E.camera.projectionMatrix.elements[0];
    return v < 0 ? deep - edge < -v * SOON : 30 - deep < v * SOON;
  }
  // begins to put a shape into an empty place of the buffer. A whole body in one picture is a stutter: write() does it piece by piece
  load(place, mesh, key) {
    const P = PLACE[place.kind],
      n = mesh.pos.length / 3,
      ni = mesh.index.length;
    if (n > P.v || ni > P.i) {
      if (!this.stats.faults++) console.warn(`a body too large for its place: ${n} corners, ${ni / 3} triangles`);
      return false;
    }
    place.key = null; // what lay there is gone
    this.writing = { place, mesh, key, v: 0, i: 0 };
    return true;
  }
  // the next piece, or all that is left. Once it is whole the place has its key, and whoever wants that shape finds it there
  write(all) {
    const W = this.writing;
    if (!W) return;
    const { place, mesh } = W,
      n = mesh.pos.length / 3,
      ni = mesh.index.length,
      v = all ? n : Math.min(n, W.v + PIECE),
      i = all ? ni : Math.min(ni, W.i + PIECE * 3);
    const { gl } = this,
      send = (a, at, list, from, n) => {
        gl.bindBuffer(COPY_WRITE, a.buffer);
        gl.bufferSubData(COPY_WRITE, at * a.elementSize, list, from, n);
      };
    if (v > W.v)
      for (const k in this.at) {
        const a = this.at[k],
          w = a.itemSize;
        send(a, (place.v + W.v) * w, mesh[k], W.v * w, (v - W.v) * w);
      }
    if (i > W.i) {
      const m = i - W.i,
        I = m > PART.length ? new Uint32Array(m) : PART;
      for (let k = 0; k < m; k++) I[k] = mesh.index[W.i + k] + place.v;
      send(this.g.index, place.i + W.i, I, 0, m);
    }
    gl.bindBuffer(COPY_WRITE, null);
    W.v = v;
    W.i = i;
    if (v < n || i < ni) return;
    place.groups = mesh.groups;
    place.soft = lengths(mesh.soft);
    place.tris = ni / 3;
    place.key = W.key;
    place.left = this.turn;
    this.writing = null;
  }
  show(persons, eye, dt) {
    const t0 = performance.now(),
      { places } = this;
    this.turn++;
    this.write(!dt); // in still pictures all at once
    // who should be here, and who of them at the finer level
    const here = new Map(); // person -> wants the finer body
    let waiting = 0,
      fines = 0,
      left = this.budget || 1e9;
    // the nearest may always have the finer body, the next one only if there is enough for all the others
    const all = Math.min(
        persons.reduce((n, p) => n + (p.fit && !p.leaving ? 1 : 0), 0),
        this.most,
      ),
      finest = Math.max(1, Math.floor((left - all * COST.small) / (COST.big - COST.small)));
    for (const p of persons) {
      p.shown = 0;
      if (!p.fit || p.leaving || here.size >= this.most) continue;
      p.places ??= { big: null, small: null };
      const brief = this.brief(p, eye, dt);
      if (brief && !p.places.big && !p.places.small) continue;
      // the two kinds are counted apart: whoever is too far off for a finer body must find one of the coarser places, else the first of all
      // would wait for good behind others who keep theirs
      const fine = fines < Math.min(this.big, finest) && p.d < (p.places.big ? 8 : 7) && (!brief || !!p.places.big);
      if (!fine && here.size - fines >= this.small) continue;
      if ((left -= COST[fine ? 'big' : 'small']) < 0) continue; // the crowd's figure does
      if (fine) fines++;
      here.set(p, fine);
    }
    for (const [p, fine] of here) {
      const want = fine ? 'big' : 'small';
      if (p.places[want]) continue;
      // a place where the same body still lies, from the last time or from somebody else of that shape: nothing to send
      const { key } = p.fit,
        lies = (kind) => places.find((q) => q.kind === kind && !q.who && q.key === key);
      let kind = want,
        free = lies(want),
        s = free ? null : this.shape(p.fit, want, p.d);
      if (!free && !s) {
        waiting++;
        if (!fine || p.places.small) continue;
        kind = 'small'; // the coarser one is soon made: it comes first
        free = lies(kind);
        s = free ? null : this.shape(p.fit, kind, p.d);
      }
      if (!free) {
        if (!s || this.writing) continue;
        // the one that has been empty for longest
        for (const q of places) if (q.kind === kind && !q.who && (!free || q.left < free.left)) free = q;
        if (!free) continue;
        if (!this.load(free, s.mesh, key)) {
          p.fit = null;
          continue;
        }
        if (dt) continue; // from the next picture on, and theirs as soon as it is whole
        this.write(true);
      }
      free.who = p;
      free.fresh = true;
      // under a finer body that is there already it need not fade in
      free.t = kind === 'small' && p.places.big ? 1 : 0;
      p.places[kind] = free;
      for (const t of this.tables) t.image.data.set(p.fit.sheet.subarray(0, 37 * 4), (free.row * WIDE + OWN + T.sheet) * 4);
    }
    // ---- fading: the coarser body over the crowd's figure, the finer one over both ----
    const step = dt ? dt / FADE : 1;
    for (const q of places) {
      const p = q.who;
      if (!p) continue;
      const { big, small } = p.places;
      if (q === small && here.get(p) && big?.t >= 1) {
        this.quit(q); // nothing of it shows any more
        continue;
      }
      // the finer body only goes when the coarser one stands behind it, unless they both go
      const up = here.has(p) && (q === small || here.get(p) || !small);
      q.t = Math.max(0, Math.min(1, q.t + (up ? step : -step)));
      if (!up && q.t <= 0) this.quit(q);
    }
    // ---- the table ----
    // what has been drawn becomes the last picture; what has not is simply forgotten
    const U = this.uni;
    if (this.drawn) {
      [this.table, this.was] = [this.was, this.table];
      U.tBones.value = this.table;
      U.tWas.value = this.was;
      this.eye.copy(U.uFrom.value);
    }
    const data = (this.data = this.table.image.data),
      was = this.was.image.data;
    this.drawn = 0;
    U.uWasFrom.value.copy(this.eye).sub(eye);
    U.uGo.value = U.uWasFrom.value.length() < 30 ? 1 : 0; // farther: the scene is measured from another point, or somebody has jumped
    const from = this.uni.uFrom.value.copy(eye);
    let people = 0,
      tris = 0;
    for (const q of places) {
      const p = q.who;
      if (!p) continue;
      const o = q.row * WIDE * 4,
        w = o + OWN * 4,
        { big, small } = p.places,
        fine = big?.t ?? 0;
      p.shown = Math.max(fine, small?.t ?? 0);
      p.body.write(data, o, from.x, from.y, from.z);
      // long hair starts from the head and lies on the back and the shoulders further down
      const head = o + BONE.head * 12,
        back = o + BONE.chest * 12;
      for (const { bone, k } of q.soft)
        for (let e = 0; e < 12; e++) data[o + bone * 12 + e] = data[head + e] * (1 - k) + data[back + e] * k;
      data.set(p.body.folds(), w + T.fold * 4);
      data.set(p.sway ?? NONE, w + T.sway * 4);
      // which dots: the crowd's figure keeps those below 1 - shown, the finer body takes the uppermost
      data[w + T.part * 4] = 1 - (q === big ? fine : p.shown);
      data[w + T.part * 4 + 1] = q === big || !fine ? 2 : 1 - fine;
      if (p.thin) data[w + T.part * 4 + 1] = Math.min(data[w + T.part * 4 + 1], 1 - p.thin);
      data[w + T.part * 4 + 2] = p.along ? 1 : 0;
      data[w + T.part * 4 + 3] = p.lit ?? 0; // 0..1: under the lamps of a carriage
      const g = p.body.gaze;
      data.set([g[0], g[1], g[0], g[1]], w + T.gaze * 4);
      data[w + T.wet * 4] = p.sweat ?? 0;
      data[w + T.wet * 4 + 1] = p.soaked ?? 0;
      data[w + T.wet * 4 + 3] = p.mud ?? 0;
      this.table.rows.add(q.row);
      if (q.fresh) (was.set(data.subarray(o, o + OWN * 4), o), this.was.rows.add(q.row), (q.fresh = false)); // nobody stood in this row before
      if (q.t > 0) (people++, (tris += q.tris));
    }
    this.meshes.forEach((m, kind) => {
      let n = 0;
      for (const q of places) {
        if (!q.who || q.t <= 0) continue;
        for (const c of q.groups)
          if (c.kind === kind) ((m._multiDrawStarts[n] = (q.i + c.start) * 4), (m._multiDrawCounts[n++] = c.count));
      }
      m._multiDrawCount = n;
      m.visible = n > 0;
    });
    if (dt) this.uni.uBeat.value = (this.uni.uBeat.value + dt) % 628.318;
    Object.assign(this.stats, { people, tris, waiting });
    this.stats.ms += (performance.now() - t0 - this.stats.ms) * 0.1;
  }
  quit(place) {
    const p = place.who;
    if (p?.places) p.places[place.kind] = null;
    place.who = null;
    place.t = 0;
    place.left = this.turn;
  }
  /** somebody has gone for good */
  forget(p) {
    for (const k of ['big', 'small']) if (p.places?.[k]) this.quit(p.places[k]);
  }
}
/** parts the clothes of a body into what is sewn (kind 1) and shoes, straw, leather, metal (kind 3): one shader for both is slow to compile */
export function apart(mesh) {
  const { index, info } = mesh,
    groups = [];
  for (const g of mesh.groups) {
    if (g.kind !== 1) {
      groups.push(g);
      continue;
    }
    const heaps = [[], []];
    for (let i = g.start; i < g.start + g.count; i += 3) {
      const c = index[i + 2] * 4; // the corner whose flat values count
      heaps[sortOf(info[c], info[c + 1]) - 1].push(index[i], index[i + 1], index[i + 2]);
    }
    let start = g.start;
    heaps.forEach((h, k) => {
      if (!h.length) return;
      index.set(h, start);
      groups.push({ kind: k ? 3 : 1, start, count: h.length });
      start += h.length;
    });
  }
  mesh.groups = groups;
  return mesh;
}
/** how much a piece of hair goes with the back instead of the head, by how far down its chain it is */
export function lengths(soft = []) {
  const deep = new Map();
  return soft.map(({ bone, parent }) => {
    const n = (deep.get(parent) ?? -1) + 1;
    deep.set(bone, n);
    return { bone, k: [0.12, 0.55, 0.75, 0.85][Math.min(n, 3)] };
  });
}
const PART = new Uint32Array(PIECE * 3), // the triangles of a piece on their way to the card
  NONE = [0, 0, 0, 0],
  shift = new THREE.Matrix4();
