// Pieces whose floodlights are worked out lamp by lamp when they are built: every corner of the model keeps the light that reaches it,
// so a bell of white plaster glows evenly from its foot and a church front carries the overlapping cones of real lamps.
// Same materials as the solids of the kit; one mesh per call.
import * as THREE from 'three';
import { stay as add, mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { SOLID_VS, SOLID_FS } from '../../hero/solid.js';
import { lights } from '../../hero/pool.js';
import { lin } from '../../hero/style.js';
import { Build } from '../../build.js';
import { scrap } from '../../row.js';
import { pace, walk } from '../steps.js';
const VS = SOLID_VS.replace('void main() {', 'attribute vec3 aF;\nvarying vec3 vF;\nvoid main() {\n  vF = aF;'),
  FS = SOLID_FS.replace('void main() {', 'varying vec3 vF;\nvoid main() {')
    // rain has drawn grey runs down the plaster
    .replace(
      'if (al < .995',
      `if (m == 36) {  // brick in half bond; the joints fade out before they would shimmer
    vec2 tg = normalize(vec2(-N.z, N.x) + 1e-5), q = vec2(dot(vP.xz, tg) / .24, vP.y / .075), w = fwidth(q) + 1e-4;
    q.x += .5 * step(.5, fract(q.y * .5));
    vec2 id = floor(q), f = abs(fract(q) - .5);
    float joint = max(smoothstep(.42 - w.y, .42 + w.y, f.y), smoothstep(.46 - w.x, .46 + w.x, f.x)), nr = 1. - smoothstep(.25, .7, w.y);
    a *= mix(1., .82 + .36 * fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5), nr);
    a = mix(a, vec3(.42, .38, .33), joint * nr * .55 + (1. - nr) * .09);
    a *= .80 + .38 * n.r;
    // some courses were burnt darker, and the wall is grimy under its ledges
    a *= mix(vec3(1.), vec3(.78, .74, .74), smoothstep(.45, .75, ns(vec2(dot(vP.xz, tg) * .035, vP.y * .11)).g));
  }
  if (m == 33) {
    float run = smoothstep(.50, .78, ns(vec2(vW.x * .21, vW.y * .016)).g) * side, spot = smoothstep(.55, .8, ns(vec2(vW.x * .06, vW.y * .05)).b);
    a *= mix(vec3(1.), vec3(.70, .70, .66), (.55 * run + .25 * spot) * (1. - smoothstep(.5, .9, N.y)));
    a *= mix(vec3(1.), vec3(.74, .72, .66), smoothstep(.6, .95, N.y));
  }
  if (al < .995`,
    )
    .replace('vec4(c + e, 1.)', 'vec4(c + e + a * vF * uNight * (.94 + .12 * n.g) * (m == 28 ? 0. : 1.), 1.)');
const DVS = 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  DFS = 'void main(){gl_FragColor=vec4(1.);}';
let main, shade;
// A list of numbers that grows without a new small array for every corner
class Out {
  constructor(size, room) {
    this.size = size;
    this.a = new Float32Array(room * size);
    this.n = 0;
  }
  // corner number i of S, of which this keeps the numbers from `at` on
  add(S, i, at) {
    const { size } = this;
    if (this.n + size > this.a.length) {
      const was = this.a;
      this.a = new Float32Array(was.length * 2);
      this.a.set(was);
      scrap(was);
    }
    for (let j = 0; j < size; j++) this.a[this.n++] = S[i * WIDE + at + j];
  }
}
const KEYS = ['position', 'normal', 'aC', 'aM', 'aW'],
  WIDE = 12, // numbers of a corner: place, normal, colour, material, two for the pattern
  DEEP = 12; // no edge is halved more often
// cuts long edges in half until none is longer than `cut`, the same way on both sides of an edge, so no cracks open
function* split(g, cut) {
  const A = KEYS.map((n) => g.attributes[n].array),
    size = KEYS.map((n) => g.attributes[n].itemSize),
    from = size.map((_, k) => size.slice(0, k).reduce((a, b) => a + b, 0)),
    count = g.attributes.position.count,
    out = size.map((n) => new Out(n, count * 2)),
    // the three corners of a triangle, then the middles that were set on the way down, one for each step
    S = new Float64Array((3 + DEEP + 1) * WIDE),
    due = pace();
  const len = (p, q) => {
    p *= WIDE;
    q *= WIDE;
    return Math.hypot(S[p] - S[q], S[p + 1] - S[q + 1], S[p + 2] - S[q + 2]);
  };
  const half = (p, q, o) => {
    for (let j = 0; j < WIDE; j++) S[o * WIDE + j] = (S[p * WIDE + j] + S[q * WIDE + j]) / 2;
    S[o * WIDE + from[3]] = S[p * WIDE + from[3]]; // the material is that of the first
  };
  const walk = (a, b, c, d) => {
    const x = len(a, b),
      y = len(b, c),
      z = len(c, a),
      m = Math.max(x, y, z);
    if (m <= cut || d > DEEP) {
      for (let k = 0; k < out.length; k++) (out[k].add(S, a, from[k]), out[k].add(S, b, from[k]), out[k].add(S, c, from[k]));
      return;
    }
    const h = 3 + d;
    if (m === x) (half(a, b, h), walk(a, h, c, d + 1), walk(h, b, c, d + 1));
    else if (m === y) (half(b, c, h), walk(a, b, h, d + 1), walk(a, h, c, d + 1));
    else (half(c, a, h), walk(a, b, h, d + 1), walk(h, b, c, d + 1));
  };
  for (let i = 0; i < count; i += 3) {
    for (let v = 0; v < 3; v++)
      for (let k = 0; k < A.length; k++)
        for (let j = 0; j < size[k]; j++) S[v * WIDE + from[k] + j] = A[k][(i + v) * size[k] + j];
    walk(0, 1, 2, 0);
    if (due()) yield;
  }
  const o = new THREE.BufferGeometry();
  KEYS.forEach((n, k) => {
    o.setAttribute(n, new THREE.BufferAttribute(out[k].a.slice(0, out[k].n), size[k]));
    scrap(out[k].a);
  });
  return o;
}
export const BRICK = 36; // one more material, beside those of the kit
// lamps: { at: [east, north, height], aim: [east, north, height], color, power, wide: half angle of the cone in radians, near: metres at which
// the light has fallen to half }
export function floodlit(k, lamps, f, { cut = 4.5 } = {}) {
  walk(k, function* () {
    const b = new Build();
    // the model itself may be a function* and give way as well
    const it = f(b);
    if (it?.next) yield* it;
    yield;
    const plain = b.geo();
    yield;
    const g = yield* split(plain, cut);
    yield;
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      F = new Float32Array(P.length),
      due = pace(),
      S = lamps.map(({ at, aim, color = 0xffd9a8, power = 1, wide = 0.7, near = 9 }) => {
        const d = aim && [aim[0] - at[0], aim[2] - at[2], -(aim[1] - at[1])],
          l = d && Math.hypot(...d);
        return {
          p: [at[0], at[2], -at[1]],
          d: d && d.map((v) => v / l),
          c: lin(color).map((v) => v * power),
          cos: Math.cos(wide),
          r: near * near,
        };
      });
    for (let i = 0; i < P.length; i += 3) {
      if (i % 192 === 0 && due()) yield;
      for (const s of S) {
        const x = s.p[0] - P[i],
          y = s.p[1] - P[i + 1],
          z = s.p[2] - P[i + 2],
          q = x * x + y * y + z * z,
          l = Math.sqrt(q) + 1e-3,
          nl = (x * N[i] + y * N[i + 1] + z * N[i + 2]) / l;
        // a little wrap: light also comes off the ground around the lamp
        let e = (Math.max(nl, 0) * 0.92 + Math.max(nl * 0.5 + 0.5, 0) * 0.08) * (s.r / (q + s.r));
        if (s.d) {
          const c = -(x * s.d[0] + y * s.d[1] + z * s.d[2]) / l,
            t = Math.min(1, Math.max(0, (c - s.cos) / ((1 - s.cos) * 0.75)));
          e *= t * t * (3 - 2 * t) + 0.02;
        }
        if (e < 1e-4) continue;
        for (let j = 0; j < 3; j++) F[i + j] += s.c[j] * e;
      }
    }
    yield;
    g.setAttribute('aF', new THREE.BufferAttribute(F, 3));
    g.computeBoundingSphere();
    main ??= mat(VS, COMMON + FS, { ...lights }, { side: 2 });
    shade ??= mat(DVS, DFS, {}, { side: 2 });
    (k.owns ??= []).push(add(g, main, shade));
  });
}
