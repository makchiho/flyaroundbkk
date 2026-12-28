// The class of a drowned school: twenty boats that come out from behind a rock when the bell rings, and draw up before whoever rang it.
// A mission asks for it with pupils: { step, line: the words with which the first one shows, near: the words by which they are there,
// way: [[E, N], ...] behind the rock and out into the open, yaw: the way the one with the bell looks }.
// Three kinds of boat share their models (js/play/missions/models.js), those who sit in them come from the crowd.
import * as THREE from 'three';
import { toScene } from '../../land/frame.js';
import { swell, height } from '../wheels-waves.js';
import * as solid from '../solid.js';
import { body, does } from './bodies.js';
import * as things from './things.js';
const { sin, cos, min, max, hypot, atan2, PI } = Math,
  MANY = 20,
  KINDS = ['classboat', 'classboat2', 'classboat3'],
  GAP = 11, // metres from bow to bow on the way
  FAST = 8.5,
  FRONT = 8, // boats in the first row
  one = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1,
  ease = (u) => 1 - (1 - max(0, min(1, u))) ** 3,
  EU = new THREE.Euler(),
  V = new THREE.Vector3();
/** where one boat lies in the end, metres to the right and ahead of the one with the bell */
export function seat(i) {
  const back = i >= FRONT,
    k = back ? i - FRONT : i,
    n = back ? MANY - FRONT : FRONT,
    a = (k / (n - 1) - 0.5) * (back ? 2.3 : 1.95),
    r = back ? 21 : 14.5;
  return [sin(a) * r, cos(a) * r, a];
}
export class Pupils {
  constructor(E, spec, folk) {
    Object.assign(this, { E, spec, folk, t: 0, phase: 0 });
    this.sets = KINDS.map((id, k) => things.several(id, Math.ceil((MANY - k) / KINDS.length)));
    this.all = Array.from({ length: MANY }, (_, i) => ({ i, set: this.sets[i % KINDS.length], n: (i / KINDS.length) | 0 }));
    for (const b of this.all) b.set.show(b.n, false);
    this.way = [];
    let s = 0;
    spec.way.forEach((p, i, all) => {
      if (i) s += hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]);
      this.way.push([...p, s]);
    });
  }
  on(s) {
    const W = this.way;
    let i = 1;
    while (i < W.length - 1 && W[i][2] < s) i++;
    const [a, b] = [W[i - 1], W[i]],
      k = (s - a[2]) / (b[2] - a[2]);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[0] - a[0], b[1] - a[1])];
  }
  /** step and line: how far the story is */
  draw(me, dt, step, line) {
    const { spec } = this,
      phase = step < spec.step || (step === spec.step && line < spec.line) ? 0 : step === spec.step && line < spec.near ? 1 : 2;
    if (phase !== this.phase) ((this.phase = phase), (this.t = 0), (this.me = [me.E, me.N]));
    if (!phase) return;
    this.t += dt;
    for (const b of this.all) {
      let E, N, yaw;
      if (phase === 1) {
        [E, N, yaw] = this.on(max(0, spec.from + this.t * FAST - b.i * GAP));
        const off = 1.6 * sin(b.i * 2.1);
        ((E += cos(yaw) * off), (N -= sin(yaw) * off));
      } else {
        // they glide in, the last ones a little later, and straighten up when they are told to
        const [r, f, a] = seat(b.i),
          late = 1.4 * one(b.i),
          u = ease((this.t + 1.5 - late) / 7),
          tidy = line > spec.near ? ease((this.tidy = (this.tidy ?? 0) + dt / MANY) / 3) : 0,
          far = 1 + (1 - u) * 1.5 + (1 - tidy) * 0.09 * (one(b.i + 40) - 0.5),
          w = spec.yaw;
        E = this.me[0] + (cos(w) * r + sin(w) * f) * far;
        N = this.me[1] + (cos(w) * f - sin(w) * r) * far;
        yaw = w + a + PI + (1 - tidy) * 0.3 * (one(b.i + 60) - 0.5);
      }
      this.put(b, E, N, yaw, phase, line);
    }
  }
  put(b, E, N, yaw, phase, line) {
    const [x, z] = toScene(E, N),
      high = height(x, z),
      [s, c] = [sin(yaw), cos(yaw)],
      bow = swell(x + s * 2.6, z - c * 2.6, high),
      stern = swell(x - s * 2.6, z + c * 2.6, high),
      t = this.t + b.i * 7,
      y = (solid.wet(x, z) ?? this.spec.level) + (bow + stern) / 2 + 0.015 * sin(t * 1.3);
    EU.set(-atan2(bow - stern, 5.2) - (phase === 1 ? 0.045 : 0), PI - yaw, 0.03 * sin(t * 0.9), 'YXZ');
    const m = b.set.at[b.n].makeRotationFromEuler(EU).setPosition(x, y, z);
    b.set.show(b.n, true);
    // somebody in every boat, past fifty all of them
    const folk = this.folk();
    if (!folk) return;
    if (!b.who) {
      const she = b.i % 2 === 1;
      b.who = body('class of 1986, ' + b.i, { body: she ? 'woman' : 'man', age: 50 + (b.i % 9) });
      b.api = folk.put({ id: 'story class ' + b.i, E, N, y, yaw, row: b.who.row, seed: b.who.seed, role: b.who.role, act: does('sit'), sit: 0.36, mute: true }); // prettier-ignore
    }
    const p = b.api?.person;
    // the crowd only knows people near the one who plays; on their way these are far off, but the camera is there
    const q = folk.company?.puts.get('story class ' + b.i);
    if (q) [q.E, q.N] = this.me;
    if (!p) return;
    V.set(0, 0.42 - 0.262 * b.who.tall, -0.9).applyMatrix4(m);
    const greets = phase === 2 && line === this.spec.near && this.t > 1.2 + one(b.i + 9) && this.t < 4.6 + one(b.i + 5);
    Object.assign(p, { ridden: true, seat: 0.36, x: V.x, y: V.y, z: V.z, yaw, home: yaw, place: [V.x, V.y, V.z], act: null, base: greets ? 'wai' : 'sit', dry: true }); // prettier-ignore
  }
  clear() {
    for (const b of this.all) b.api?.remove();
    for (const s of this.sets) s.clear();
  }
}
