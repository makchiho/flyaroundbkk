// People on the back of passing pick-ups: on the benches of a songthaew, or on the sides of an open bed with their tools. They sit where the
// traffic (js/traffic/) takes them, look about, and some wave to whoever stands at the roadside. Guests in the Minds like everybody else.
//
//   const A = new Aboard(world, cars, most);  A.step(dt, eye, lag)    cars: the set of js/traffic/sim.js; lag: how far it is behind, seconds
import { dice } from '../../play/online/clock.js';
import { Person } from './mind.js';
import { dressFor, whoIs } from './cast.js';

const { sin, cos, hypot, floor, PI } = Math,
  COME = 75,
  GO = 95,
  BED = { x0: -0.93, x1: -2.57 }; // the bed of a pick-up behind its middle, metres (js/traffic/cars.js)
// who rides on what: [roles, how many at most, height of the feet, of the seat over them, how far out they sit]
const LOAD = {
  0: { roles: ['builder', 'farmer', 'keeper', 'farmer'], most: 3, feet: 0.76, seat: 0.36, out: 0.7, share: 0.4 },
  2: {
    roles: ['walker', 'market', 'tourist', 'walker', 'campus', 'keeper'],
    most: 6,
    feet: 0.68,
    seat: 0.4,
    out: 0.6,
    share: 0.85,
  },
};
// Ayutthaya's tuk-tuk: room for two on the bench along either side. They sit on the right one, that by the kerb stays free for whoever waves; those that carry somebody are its second look (vr 1), whose painted
// passengers stay away meanwhile (v.real, see js/traffic.js)
const FROG = {
  roles: ['tourist', 'walker', 'market', 'tourist', 'campus'],
  most: 2,
  feet: 0.4,
  seat: 0.17, // they duck a little: the helmet is low
  out: 0.46,
  share: 1,
  spots: [
    [-0.42, -1],
    [-1.08, -1],
  ],
};
const loadOf = (v) => (v.m === 'frog' ? v.vr === 1 && FROG : v.k === 'pickup' && LOAD[v.vr]);
export class Aboard {
  constructor(world, cars, most = 2) {
    Object.assign(this, { w: world, cars, most });
    this.on = new Map(); // vehicle -> [Person]
    this.next = 0;
  }
  step(dt, eye, lag = 0) {
    if ((this.next -= dt) <= 0) {
      this.next = 0.5;
      this.look(eye);
    }
    const { me } = this.w;
    for (const [v, list] of this.on) {
      const c = cos(v.an),
        s = sin(v.an),
        go = v.v * lag,
        x = (v.x + v.rx) / 2 + c * go,
        n = (v.y + v.ry) / 2 + s * go,
        rise = (v.h - v.rh) / (v.wb || 3);
      for (const p of list) {
        const [ahead, left] = p.berth;
        p.x = x + c * ahead - s * left;
        p.z = -(n + s * ahead + c * left);
        p.y = (v.h + v.rh) / 2 + 0.042 + rise * ahead + p.feet;
        // facing the middle; yaw counts from north with the clock, the vehicle's from east against it
        p.yaw = p.home = PI / 2 - v.an + (left > 0 ? PI / 2 : -PI / 2);
        p.place = [p.x, p.y, p.z];
        if (me.on === 'foot' && p.d < 16 && !p.greeted) {
          p.greeted = true;
          if (dice(p.dice, 51) < 0.5) {
            p.see(me.x, me.y + 1.5, me.z, 3);
            p.do('wave');
            p.mood = 'glad';
            if (dice(p.dice, 52) < 0.4) this.w.call?.(p);
          }
        }
      }
    }
  }
  // which vehicles have people on them just now
  look(eye) {
    for (const [v, list] of this.on)
      if (!this.cars.has(v) || v.fade > 0.3 || hypot(v.x - eye.x, v.y + eye.z) > GO) {
        for (const p of list) ((p.gone = true), this.w.forget?.(p), this.w.minds.guests.delete(p.id));
        v.real = false;
        this.on.delete(v);
      }
    for (const v of this.cars) {
      const L = loadOf(v);
      // full, but for the one that stands right here or in which the player sits
      if (this.on.size >= this.most + (L && hypot(v.x - eye.x, v.y + eye.z) < 6 ? 1 : 0)) continue;
      if (!L || v.an === undefined || v.fade || this.on.has(v) || hypot(v.x - eye.x, v.y + eye.z) > COME) continue;
      const seed = floor(v.sd * 1e9);
      if (dice(seed, 1) > L.share) continue;
      this.on.set(v, this.fill(v, L, seed));
      v.real = true;
    }
  }
  fill(v, L, seed) {
    const n = 1 + floor(dice(seed, 2) * L.most);
    return Array.from({ length: n }, (_, i) => {
      let k = 0;
      const role = L.roles[floor(dice(seed, 3, i) * L.roles.length)],
        row = new Float32Array(24);
      row.set(
        dressFor(() => dice(seed, 4, i, k++), role, 'stand'),
        12,
      );
      row[8] = dice(seed, 5, i);
      row[10] = 3;
      const p = new Person(`aboard ${seed} ${i}`, row, 0, whoIs(row, 12, row[8], role, this.w.region()), [v.x, v.h, -v.y]),
        side = i % 2 ? 1 : -1,
        size = p.who.size;
      Object.assign(p, { a: null, base: null, seat: L.seat, feet: L.feet - (L.spots ? Math.max(0, size - 0.95) * 0.7 : 0), ridden: true, mute: true, place: [v.x, v.h, -v.y], berth: L.spots ? [L.spots[i][0], L.spots[i][1] * L.out] : [BED.x0 - 0.35 - (floor(i / 2) + (side > 0 ? 0.3 : 0)) * 0.52 * size, side * L.out] }); // prettier-ignore
      this.w.minds.guests.set(p.id, p);
      return p;
    });
  }
}
