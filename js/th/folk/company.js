// People who are put somewhere: by missions, stalls and stations (folk.put), and by the country itself, which has small scenes standing about
// (scenes.js): supper at a cart, chess, alms at dawn. They are guests in the Minds, so they look up, answer a wai and can be spoken to like
// anybody else. Everything is kept in country metres and is there only while the player is near.
//
//   const Y = new Company(world);  Y.step(dt, now);  Y.things(T)    world: { minds, me, height, clear(x, z, r), spotAt(x, z), now() }
import { clock, dice } from '../../play/online/clock.js';
import { toCountry, toScene } from '../../land/frame.js';
import { Person } from './mind.js';
import { dressFor, redress, whoIs } from './cast.js';
import { SCENES, ball } from './scenes.js';
import { sceneOf } from './who.js';
import { nameOf } from './names.js';
import { PROP } from './acts.js';

const { sin, cos, hypot, floor, PI, min, max } = Math,
  COME = 42, // metres at which they are there
  GO = 55,
  SQUARE = 70; // one scene at most in each square of this size
const roller = (...n) => {
  let k = 0;
  return () => dice(n[0] | 0, ...n.slice(1), k++);
};
const text = (s) => {
  let h = 7;
  for (const c of String(s)) h = (Math.imul(h, 31) + c.codePointAt(0)) | 0;
  return h;
};

export class Company {
  constructor(world) {
    this.w = world;
    this.puts = new Map(); // id -> what folk.put was told, with the Person while they are there
    this.groups = new Map(); // key -> { E, N, y, yaw, scene, ids }
    this.squares = new Map(); // squares looked at lately -> group key or null
    this.held = new Map(); // person id -> [thing, where, colour]
    this.due = 0;
  }
  // ---- single people ----
  put(o) {
    const id = o.id ?? 'p' + this.puts.size + '_' + floor(o.E) + '_' + floor(o.N);
    this.puts.get(id)?.api.remove();
    const q = { id, E: o.E, N: o.N, y: o.y ?? null, yaw: o.yaw ?? 0, o, p: null, way: null, act: o.act ?? null },
      self = this;
    q.api = {
      id,
      get person() {
        return q.p;
      },
      walk(points, pace = 1.2) {
        q.way = { points: points.map((v) => [...v]), pace };
        return this;
      },
      act(name) {
        q.act = name;
        if (q.p) ((q.p.base = name), self.hold(q.p, name, o));
        return this;
      },
      face(E, N) {
        q.yaw = Math.atan2(E - q.E, N - q.N);
        if (q.p) q.p.home = q.yaw;
        return this;
      },
      say(line) {
        if (q.p) self.w.say(q.p, line);
        return this;
      },
      move(E, N, y = null, yaw = q.yaw) {
        Object.assign(q, { E, N, y, yaw, way: null });
        if (q.p) ((q.p.home = yaw), (q.p.fresh = true));
        return this;
      },
      remove() {
        self.leave(q);
        self.puts.delete(id);
      },
    };
    this.puts.set(id, q);
    return q.api;
  }
  come(q) {
    const { o } = q,
      n = text(q.id),
      r = roller(n, 1),
      role = o.role ?? 'walker',
      kind = role === 'cook' || role === 'market' ? 'cart' : role === 'win' ? 'win' : 'stand',
      row = new Float32Array(24);
    // dress: like another role; wear: changes to it, as redress() of cast.js takes them
    let looks = o.row ?? dressFor(r, o.dress ?? role, kind);
    if (o.wear) looks = redress(looks, o.wear);
    if (o.hat) looks = redress(looks, { hat: o.hat === 'hardhat' ? 'cap' : o.hat });
    row.set(looks, 12);
    row[8] = dice(n, 2);
    row[10] = o.sit ? 3 : 2;
    row[7] = PI / 2 - q.yaw;
    const [x, z] = toScene(q.E, q.N),
      y = q.y ?? this.w.height(x, z),
      who = whoIs(row, 12, row[8], role, this.w.region()),
      p = new Person(q.id, row, 0, who, [x, y, z]);
    if (o.hat) who.hat = o.hat;
    if (o.name) who.name = [o.name.th ?? o.name[0], o.name.en ?? o.name[1]];
    Object.assign(p, { a: null, place: [x, y, z], home: q.yaw, yaw: q.yaw, base: q.act, lines: o.lines ?? null, asks: o.ask ?? null, goods: o.goods ?? null, same: o.same, seat: o.sit ?? 0, mute: o.mute }); // prettier-ignore
    p.steps = p.seed;
    q.p = p;
    this.w.minds.guests.set(q.id, p);
    this.hold(p, q.act, o);
  }
  hold(p, act, o = {}) {
    const h = [];
    if (o.prop) h.push([...o.prop, o.colour]);
    else {
      const list = PROP[act] ?? [];
      for (let i = 0; i < list.length; i += 2) h.push([list[i], list[i + 1] || 'belly', o.colour]);
    }
    if (h.length) this.held.set(p.id, h);
    else this.held.delete(p.id);
  }
  leave(q) {
    if (!q.p) return;
    q.p.gone = true;
    this.w.forget?.(q.p);
    this.w.minds.guests.delete(q.id);
    this.held.delete(q.id);
    q.p = null;
  }
  /** somebody goes their own way from now on: nobody here moves them or sends them home */
  release(p) {
    this.puts.delete(p.id);
    this.held.delete(p.id);
  }
  // ---- groups ----
  scene(name, { E, N, y = null, yaw = 0, seed = 1, key = `${name}_${floor(E)}_${floor(N)}` }) {
    const make = SCENES[name];
    if (!make) return null;
    this.drop(key);
    const s = make(roller(text(key), seed)),
      c = cos(yaw),
      n = sin(yaw),
      // x to the right and z to the back of somebody who looks along yaw
      at = (x, z) => [E + x * c + z * n, N - x * n + z * c],
      g = { name, E, N, y, yaw, s, at, ids: [], key, t: 0 };
    s.people.forEach((p, i) => {
      const [e, nn] = at(p.x, p.z),
        id = `${key}/${i}`;
      this.put({ ...p, id, E: e, N: nn, y, yaw: yaw + p.yaw });
      this.puts.get(id).home = [e, nn];
      g.ids.push(id);
    });
    this.groups.set(key, g);
    return { key, remove: () => this.drop(key) };
  }
  drop(key) {
    const g = this.groups.get(key);
    if (!g) return;
    for (const id of g.ids) this.puts.get(id)?.api.remove();
    this.groups.delete(key);
  }
  // which scenes the country itself has round here
  settle(now) {
    const { me } = this.w,
      [E, N] = toCountry(me.x, me.z),
      a = floor(E / SQUARE),
      b = floor(N / SQUARE),
      seen = new Set(),
      day = Math.floor((clock.time() + 7 * 3600) / 86400);
    let done = 0;
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        const key = `@${i},${j}`;
        seen.add(key);
        const r = roller(i, j, 77);
        let q = this.squares.get(key);
        if (!q) {
          if (done) continue; // one square a time
          done++;
          const place = this.place(i, j, r);
          if (place === undefined) continue; // the ground has not arrived
          this.squares.set(key, (q = { place, name: null }));
        }
        if (!q.place) continue;
        const want = sceneOf(q.place.spot, now, [i, j], day);
        if (want === q.name) continue;
        // never in front of somebody's eyes
        if (q.name && q.place && hypot(q.place.E - E, q.place.N - N) < 30) continue;
        this.drop(key);
        q.name = want;
        if (!want) continue;
        const size = SCENES[want](roller(1));
        if ((size.field && q.place.spot.at !== 'field') || !this.fits(q.place, size)) continue;
        this.scene(want, { ...q.place, seed: day, key });
      }
    for (const [key, q] of this.squares)
      if (!seen.has(key) && hypot((+key.slice(1).split(',')[0] + 0.5) * SQUARE - E, (+key.split(',')[1] + 0.5) * SQUARE - N) > SQUARE * 2.4) {
        if (q.name) this.drop(key);
        this.squares.delete(key);
      } // prettier-ignore
  }
  /** a good place in a square: beside the street, facing it; undefined: not known yet, null: none */
  place(i, j, r) {
    for (let k = 0; k < 6; k++) {
      const [x, z] = toScene((i + 0.1 + 0.8 * r()) * SQUARE, (j + 0.1 + 0.8 * r()) * SQUARE),
        q = this.w.site(x, z, r());
      if (q === undefined) return undefined;
      if (!q) continue;
      const [E, N] = toCountry(q.x, q.z);
      return { E, N, y: null, yaw: q.yaw, spot: q.spot };
    }
    return null;
  }
  fits(place, { wide, deep }) {
    const [x, z] = toScene(place.E, place.N),
      c = cos(place.yaw),
      s = sin(place.yaw),
      y = this.w.height(x, z);
    for (const u of [-1, -0.5, 0, 0.5, 1])
      for (const v of [-0.8, 0, 0.8]) {
        const px = x + u * wide * c + v * deep * s,
          pz = z + u * wide * s - v * deep * c;
        if (Math.abs(this.w.height(px, pz) - y) > 0.4 || !this.w.clear(px, pz, 0.35)) return false;
      }
    return true;
  }
  // ---- every frame ----
  step(dt, now) {
    const { me, minds } = this.w,
      [E, N] = toCountry(me.x, me.z);
    if ((this.due -= dt) < 0) {
      this.due = 0.4;
      this.settle(now);
    }
    const t = (this.w.when ?? clock.time()) % 100000;
    for (const q of this.puts.values()) {
      const d = hypot(q.E - E, q.N - N);
      if (!q.p && d < COME && minds.guests.size < 40) this.come(q);
      else if (q.p && d > GO) this.leave(q);
      const { p } = q;
      if (q.way) this.walk(q, dt);
      else if (q.o.play !== undefined && p && !p.with) {
        // football: everybody runs about on their side of the ball
        const g = q.o.play,
          [bx, , bz] = ball('pitch', t),
          a = g * 2.4 + 0.4 * sin(t * 0.5 + g),
          far = 1.2 + (g % 4) * 1.3,
          G = this.groups.get(q.id.split('/')[0]);
        if (G) {
          const [e, n] = G.at(max(-5, min(5, bx + sin(a) * far)), max(-8, min(8, bz + cos(a) * far))),
            k = 1 - Math.exp(-dt * 1.1);
          q.E += (e - q.E) * k;
          q.N += (n - q.N) * k;
        }
      }
      if (!p) continue;
      const [x, z] = toScene(q.E, q.N);
      p.place = [x, q.y ?? this.w.height(x, z, p.place[1]), z];
    }
  }
  walk(q, dt) {
    const { way } = q,
      stop = q.p && (q.p.with || q.p.held > 0);
    if (stop) return;
    let left = way.pace * dt;
    while (left > 0 && way.points.length) {
      const [e, n] = way.points[0],
        d = hypot(e - q.E, n - q.N);
      if (d > 0.01) q.yaw = Math.atan2(e - q.E, n - q.N);
      if (d <= left) {
        [q.E, q.N] = way.points.shift();
        left -= d;
      } else {
        q.E += ((e - q.E) / d) * left;
        q.N += ((n - q.N) / d) * left;
        left = 0;
      }
    }
    if (q.p) q.p.home = q.yaw;
    if (!way.points.length) {
      q.way = null;
      q.o.arrived?.(q.api);
    }
  }
  /** hands everything there is to see to the drawer of things */
  things(T, seen) {
    const t = (this.w.when ?? clock.time()) % 100000,
      e = this.w.eye;
    for (const p of seen) {
      const h = this.held.get(p.id);
      if (h) for (const [name, where, colour] of h) T.hold(name, p.body, where, colour);
    }
    for (const g of this.groups.values()) {
      const [x, z] = toScene(g.E, g.N);
      if (hypot(x - e.x, z - e.z) > GO + 15) continue;
      for (const q of g.s.things) {
        let { x: a, z: b, y = 0 } = q;
        if (q.ball) [a, y, b] = ball(q.ball, t);
        const [px, pz] = toScene(...g.at(a, b));
        T.stand(q.name, px, (g.y ?? this.w.height(px, pz)) + y, pz, g.yaw + (q.yaw ?? 0) + PI, q.colour, q.size ?? 1);
      }
    }
  }
}
export { nameOf };
