// A moon kite of the Malay south on its string. It leans on a pole beside its maker; while somebody runs with it, it climbs behind their back,
// passes over their head and pulls ahead of them; there it stays, and sways, and hums.
// A mission asks for it with kite: { step: the run, end: the place it ends at, from: [E, N] where it stands before, look: degrees it faces there,
// ahead: degrees, the way it flies in the end }. The two models are in loads.js.
import * as THREE from 'three';
import { COMMON } from '../../glsl.js';
import { toScene } from '../../land/frame.js';
import * as things from './things.js';
const { sin, cos, min, max, hypot, exp, PI } = Math,
  RAD = PI / 180,
  BIG = 1.35, // 3.2 m from tip to tip
  N = 28, // pieces of string
  soft = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const VS = `
precision highp float;
uniform vec3 uA, uB;
uniform float uSag;
varying float vFar;
void main() {
  float t = position.x;
  vec3 p = mix(uA, uB, t) - vec3(0., uSag * 4. * t * (1. - t), 0.), d = normalize(uB - uA), v = p - cameraPosition;
  vFar = length(v);
  // never thinner than a line one can see
  p += normalize(cross(d, v)) * position.y * max(.0022, vFar * .00055);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
varying float vFar;
void main() {
  gl_FragColor = vec4(vec3(.82, .8, .74) * (uSkyCol * .6 + uSunCol * step(0., uSun.y) * .35), .85 / (1. + vFar * .012));
}`;
/** p: how much of the run is done, 0..1 -> degrees over the ground, 0 behind the runner, 180 ahead, and metres of string */
export const climb = (p) => [14 + 46 * soft(0, 0.26, p) + 99 * soft(0.24, 0.56, p), 5 + 17 * soft(0, 0.7, p)];
export class Kite {
  constructor(E, W, spec) {
    Object.assign(this, { E, W, spec, t: 0, p: 0, v: 0, slack: 0 });
    const at = [],
      ix = [];
    for (let i = 0; i <= N; i++) {
      at.push(i / N, -1, 0, i / N, 1, 0);
      if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
    g.setIndex(ix);
    this.u = { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uSag: { value: 0 } };
    this.string = new THREE.Mesh(g, E.mat(VS, FS, this.u, { transparent: true, depthWrite: false, side: 2 }));
    this.string.frustumCulled = this.string.visible = false;
    this.string.renderOrder = 6;
    E.scene.add(this.string);
    for (const id of ['moonkite', 'kitepole']) things.wear(id, null, true);
  }
  draw(me, dt, high, step) {
    const s = this.spec;
    this.t += dt;
    if (step < s.step) return this.stand(high);
    things.wear('kitepole', null);
    const end = this.W.at(s.end),
      d = hypot(me.E - end.E, me.N - end.N);
    this.long ??= max(20, d);
    // it never comes down again for having gone a step back
    const p = step > s.step ? 1 : max(this.p, min(1, 1 - (d - 4) / (this.long - 4)));
    this.p += (p - this.p) * (1 - exp(-dt * 1.6));
    const v = this.was && dt > 0 ? hypot(me.E - this.was[0], me.N - this.was[1]) / dt : 0;
    this.was = [me.E, me.N];
    this.v += (min(v, 8) - this.v) * (1 - exp(-dt * 1.2));
    // whoever stands still too early sees it sink
    this.slack += ((this.p < 0.6 ? 1 - min(1, this.v / 2.5) : 0) - this.slack) * (1 - exp(-dt * 0.9));
    this.fly(me, high);
  }
  // propped up on the sand
  stand(high) {
    const { from, look } = this.spec,
      [x, z] = toScene(...from),
      y = high(...from),
      turn = [-0.24, PI - look * RAD, 0];
    things.wear('moonkite', { x, y: y + 1.13 * BIG, z, turn, size: BIG });
    things.wear('kitepole', { x, y, z, turn: [0, PI - look * RAD, 0], size: BIG });
    this.string.visible = false;
  }
  fly(me, high) {
    let [a, l] = climb(this.p);
    a = a < 90 ? a * (1 - 0.55 * this.slack) : a;
    const { t } = this,
      w = this.spec.ahead * RAD + 0.09 * sin(t * 0.43) + 0.03 * sin(t * 1.27),
      up = (a + 2.6 * sin(t * 0.61) + 0.8 * sin(t * 1.9)) * RAD,
      out = -cos(up) * l,
      ground = high(me.E, me.N),
      foot = max(ground, ground + (me.up ?? 0)),
      hand = [me.E + 0.28 * sin(w), me.N + 0.28 * cos(w), foot + 1.35],
      E = hand[0] + sin(w) * out,
      N = hand[1] + cos(w) * out,
      y = max(hand[2] + sin(up) * l, high(E, N) + 1.7),
      [x, z] = toScene(E, N),
      [hx, hz] = toScene(hand[0], hand[1]),
      over = soft(76, 104, a), // it swings round where it stands overhead
      flat = min(1.15, (a < 90 ? a : 180 - a) * RAD * 0.8);
    things.wear('moonkite', {
      x,
      y,
      z,
      turn: [flat + 0.05 * sin(t * 2.3), PI - w + PI * over + 0.12 * sin(t * 0.8), 0.11 * sin(t * 1.1)],
      size: BIG,
    });
    this.u.uA.value.set(hx, hand[2], hz);
    this.u.uB.value.set(x, y, z);
    this.u.uSag.value = l * (0.02 + 0.07 * this.slack);
    this.string.visible = true;
  }
  clear() {
    for (const id of ['moonkite', 'kitepole']) things.wear(id, null);
    this.E.scene.remove(this.string);
    this.string.geometry.dispose();
    this.string.material.dispose();
  }
}
