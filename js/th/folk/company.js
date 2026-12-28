// People who are put somewhere: by missions, stalls and stations (folk.put), and by the country itself, which has small scenes standing about
// (scenes.js): supper at a cart, chess, alms at dawn. They are guests in the Minds, so they look up, answer a wai and can be spoken to like
// anybody else. Everything is kept in country metres and is there only while the player is near.
//
//   const Y = new Company(world);  Y.step(dt, now);  Y.things(T)    world: { minds, me, height, clear(x, z, r), spotAt(x, z), now() }
import { clock, dice } from '../../play/online/clock.js';
import { toCountry, toScene } from '../../land/frame.js';
import { ACT, under } from '../../traffic/wardrobe.js';
import { Person } from './mind.js';
import { dressFor, redress, whoIs } from './cast.js';
import { modest } from './temple.js';
import { SCENES, ball } from './scenes.js';
import { sceneOf } from './who.js';
import { nameOf } from './names.js';
import { PROP, toss } from './acts.js';
import { held } from './hold.js';

const { sin, cos, hypot, floor, PI, min, max, abs } = Math,
  COME = 150, // metres at which they are there: nearer than that nobody appears before one's eyes
  GO = 165,
  CLOSE = 42, // whoever stops the traffic
  MOST = 90, // guests at once; the nearest go first
  SQUARE = 70, // one scene at most in each square of this size,
  LOTS = 3, // and in open country, where nobody else is about, up to so many,
  ALONG = [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6.5, -6.5, 9, -9], // metres to either side in search of room
  APART = 24, // that far from each other
  // the squares round the player, the nearest first
  ROUND = Array.from({ length: 25 }, (_, k) => [(k % 5) - 2, floor(k / 5) - 2]).sort((a, b) => hypot(...a) - hypot(...b));
/** one of a story's cast (js/play/missions/world.js puts them) */
export const ofStory = (id) => String(id).startsWith('story');
/** whether somebody may be left out of the picture where they cover the player: not in a scene of the story they play in, whatever they stand on */
export const covers = (p, filmed) => !p.with && !(filmed && ofStory(p.id));
const roller = (...n) => {
  let k = 0;
  return () => dice(n[0] | 0, ...n.slice(1), k++);
};
const text = (s) => {
  let h = 7;
  for (const c of String(s)) h = (Math.imul(h, 31) + c.codePointAt(0)) | 0;
  return h;
};

// a matrix as js/th/folk/things.js wants it, without three.js: this runs in Node too
const M4 = {
  elements: new Float64Array(16),
  set(...v) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.elements[c * 4 + r] = v[r * 4 + c];
    this.elements[15] = 1;
  },
};

// what one does not walk through: half the length, half the width, height
const FIRM = {
  cart: [0.64, 0.32, 0.95],
  table: [0.3, 0.3, 0.74],
  moped: [0.2, 0.85, 1],
  stove: [0.2, 0.2, 0.5],
  daybed: [0.98, 0.5, 0.42],
};
const FIELD = new Set(['plant', 'reap', 'shovel']); // in the mud of the rice, in the salt pans: barefoot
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
      /** sit: what one sits on, mud: 0..1. It holds as well for somebody who is not there yet, because they are far away */
      be(how) {
        Object.assign(o, how);
        if (q.p) ((q.p.seat = o.sit ?? 0), (q.p.mud = o.mud ?? 0));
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
      /** carried along by whoever draws them: only where they belong now, no step of their own */
      goes(E, N, y, yaw) {
        Object.assign(q, { E, N, y, yaw });
      },
      remove() {
        self.leave(q);
        self.puts.delete(id);
      },
    };
    this.puts.set(id, q);
    return q.api;
  }
  // all places are taken: whoever is much farther away than the new one, and nobody would miss there, goes
  spare(d) {
    if (d > CLOSE) return false;
    let far = null;
    for (const q of this.puts.values())
      if (q.p && !q.p.fell && !q.p.with && !ofStory(q.id) && q.p.d > (far?.p.d ?? CLOSE + 15)) far = q;
    if (far) this.leave(far);
    return !!far;
  }
  come(q) {
    const p = this.made(q);
    q.p = p;
    p.told = ofStory(q.id); // stands where the story says, until its floor is known (below)
    this.w.minds.guests.set(q.id, p);
    this.hold(p, q.act, q.o);
  }
  /** the person somebody will be, not among the others yet */
  made(q) {
    const { o } = q,
      n = text(q.id),
      r = roller(n, 1),
      role = o.role ?? 'walker',
      kind = role === 'cook' || role === 'market' ? 'cart' : role === 'win' ? 'win' : 'stand',
      row = new Float32Array(24);
    // dress: like another role; wear: changes to it, as redress() of cast.js takes them
    let looks =
      o.row ??
      dressFor(
        r,
        o.dress ?? role,
        kind,
        o.act?.startsWith?.('mat ') ? (n % 2 ? ACT.chat : ACT.clasp) : null,
        role === 'giver' ? role : o.act,
      ); // at dinner nobody looks at a phone
    if (o.indoors && role !== 'monk') looks = modest(looks);
    if (FIELD.has(o.act)) looks = redress(looks, { foot: 'bare' });
    if (o.wear) looks = redress(looks, o.wear);
    if (o.hat) looks = redress(looks, { hat: o.hat === 'hardhat' ? 'cap' : o.hat });
    row.set(looks, 12);
    row[8] = o.seed ?? dice(n, 2); // the same seed and row for several of a troupe: one body is sewn for all of them, and they are there sooner
    if (o.dry) row[14] = under(row[14]);
    row[10] = o.sit ? 3 : 2;
    row[7] = PI / 2 - q.yaw;
    const [x, z] = toScene(q.E, q.N),
      y = q.y ?? this.w.height(x, z),
      who = whoIs(row, 12, row[8], role, this.w.region()),
      p = new Person(q.id, row, 0, who, [x, y, z]);
    if (o.hat) who.hat = o.hat;
    if (o.name) who.name = [o.name.th ?? o.name[0], o.name.en ?? o.name[1]];
    Object.assign(p, { a: null, place: [x, y, z], home: q.yaw, yaw: q.yaw, base: q.act, lines: o.lines ?? null, asks: o.ask ?? null, goods: o.goods ?? null, same: o.same, rate: o.rate, star: o.star, under: o.dry, seat: o.sit ?? 0, mute: o.mute, mud: o.mud ?? 0, indoors: !!o.indoors }); // prettier-ignore
    p.steps = p.seed;
    return p;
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
  scene(name, { E, N, y = null, yaw = 0, seed = 1, half = null, key = `${name}_${floor(E)}_${floor(N)}` }) {
    const make = SCENES[name];
    if (!make) return null;
    this.drop(key);
    const c = cos(yaw),
      n = sin(yaw),
      // x to the right and z to the back of somebody who looks along yaw
      at = (x, z) => [E + x * c + z * n, N - x * n + z * c],
      s = make(roller(text(key), seed), { half: half ?? undefined, run: [this.free(at, -1, y), this.free(at, 1, y)] }),
      g = { name, E, N, y, yaw, s, at, ids: [], key, t: 0 };
    // where it is open and people are few they are seen from further away
    const far = s.field || (this.w.open?.(E, N) ?? false);
    s.people.forEach((p, i) => {
      const [e, nn] = at(p.x, p.z),
        id = `${key}/${i}`;
      // up: they sit that much higher than the ground, on something that stands there
      this.put({ ...p, far, id, E: e, N: nn, y: p.up ? (y ?? this.w.height(...toScene(e, nn))) + p.up : y, yaw: yaw + p.yaw });
      this.puts.get(id).home = [e, nn];
      g.ids.push(id);
    });
    this.groups.set(key, g);
    // passers-by leave room round those who give and pray
    if (s.apart) {
      const [x, z] = toScene(E, N);
      this.w.skirt?.('folk ' + key, [{ x, z, r: s.apart }]);
    }
    // the height is asked once, or a cart would climb on the block it is itself, and the bowls hover over their table
    const firm = s.things.filter((q) => FIRM[q.name]);
    for (const q of s.things) {
      if (q.ball) continue;
      const [x, z] = toScene(...at(q.x, q.z));
      Object.assign(q, { h: (y ?? this.w.height(x, z)) + (q.y ?? 0) });
    }
    if (firm.length)
      this.w.block?.(key, firm.map((q) => {
        const [x, z] = toScene(...at(q.x, q.z));
        return { x, z, y: q.h, yaw: yaw + (q.yaw ?? 0) + PI, size: FIRM[q.name] };
      })); // prettier-ignore
    return { key, remove: () => this.drop(key) };
  }
  /** how far one can walk along the pavement to one side, up to 9 metres */
  free(at, side, y) {
    let old = null;
    for (let d = 0; d <= 9; d += 0.75)
      for (const z of [0.55, 1.4]) {
        const [px, pz] = toScene(...at(side * d, z)),
          h = y ?? this.w.height(px, pz);
        if ((old !== null && abs(h - old) > 0.3) || !this.w.clear(px, pz, 0.35)) return max(0, d - 0.75);
        old = h;
      }
    return 9;
  }
  drop(key) {
    const g = this.groups.get(key);
    if (!g) return;
    for (const id of g.ids) this.puts.get(id)?.api.remove();
    this.w.block?.(key, null);
    if (g.s.apart) this.w.skirt?.('folk ' + key, []);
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
    this.short = null;
    for (const [di, dj] of ROUND) {
      const [i, j] = [a + di, b + dj];
      const taken = [];
      for (let lot = 0; lot < LOTS; lot++) {
        const key = `@${i},${j}` + (lot ? ';' + lot : ''),
          cell = [i + lot * 1e6, j];
        seen.add(key);
        let q = this.squares.get(key);
        if (!q) {
          if (max(abs(di), abs(dj)) < 2) this.short = true;
          if (done) break; // one a time
          done++;
          const place = this.place(i, j, roller(cell[0], j, 77), taken);
          if (place === undefined) break; // the ground has not arrived
          this.squares.set(key, (q = { place, name: null, i, j }));
        }
        if (!q.place) {
          if (lot) continue;
          break;
        }
        const others = taken.map((o) => o.want);
        taken.push(q);
        const not = new Set([...(q.not ?? []), ...others]);
        // nobody walks a round for alms inside a hall; the hall itself may arrive later than they
        const next = () => {
          const s = sceneOf(q.place.spot, now, cell, day, not),
            here = toScene(q.place.E, q.place.N);
          // monks do not sit down or stop in the middle of a crowd
          if (s === 'alms' && this.w.crowded?.(...here)) return null;
          return s === 'alms' && this.w.roofed?.(...here) ? 'blessing' : s;
        };
        let at = q.place,
          want = next();
        // what has no room there never has: then the next that would like to come
        while (want && want !== q.name) {
          const size = SCENES[want](roller(1));
          if ((!size.field || q.place.spot.at === 'field') && (at = this.room(q.place, size, want === 'blessing'))) break;
          (q.not ??= new Set()).add(want);
          not.add(want);
          if (want === 'blessing') not.add('alms'); // it came in their place
          want = next();
        }
        q.want = want;
        if (!lot && want && !(this.w.open?.(q.place.E, q.place.N) ?? false)) lot = LOTS; // among houses and streets the first is enough
        if (want === q.name) continue;
        // never in front of somebody's eyes
        if (q.name && want !== 'blessing' && hypot(q.place.E - E, q.place.N - N) < 30) continue;
        this.drop(key);
        q.name = want;
        if (!want) continue;
        this.scene(want, { ...at, seed: day, key });
      }
    }
    this.known = this.short ? '' : a + ',' + b;
    for (const [key, q] of this.squares)
      if (!seen.has(key) && hypot((q.i + 0.5) * SQUARE - E, (q.j + 0.5) * SQUARE - N) > SQUARE * 3.7) {
        if (q.name) this.drop(key);
        this.squares.delete(key);
      } // prettier-ignore
  }
  /** whether all who belong right round the player are there: a curtain waits for them (js/play/missions/world.js) */
  get gathered() {
    const [E, N] = toCountry(this.w.me.x, this.w.me.z);
    return this.known === floor(E / SQUARE) + ',' + floor(N / SQUARE);
  }
  /** a good place in a square: beside the street, facing it; undefined: not known yet, null: none */
  place(i, j, r, taken = []) {
    for (let k = 0; k < 6; k++) {
      const [x, z] = toScene((i + 0.1 + 0.8 * r()) * SQUARE, (j + 0.1 + 0.8 * r()) * SQUARE),
        q = this.w.site(x, z, r());
      if (q === undefined) return undefined;
      if (!q) continue;
      const [E, N] = toCountry(q.x, q.z);
      if (taken.some((o) => hypot(o.place.E - E, o.place.N - N) < APART)) continue;
      return { E, N, y: null, yaw: q.yaw, half: q.spot.half ?? null, spot: q.spot };
    }
    return null;
  }
  /** the same place, or where there is room a few steps along the kerb: between columns, parked things and steps; null: nowhere */
  room(place, size, roof = false) {
    for (const back of [0, 0.7])
      for (const d of ALONG) {
        const [x, z] = toScene(place.E, place.N),
          c = cos(place.yaw),
          s = sin(place.yaw),
          [E, N] = toCountry(x + d * c + back * s, z + d * s - back * c),
          q = d || back ? { ...place, E, N } : place;
        if (this.fits(q, size) && (!roof || !this.w.roofed || this.w.roofed(...toScene(q.E, q.N)))) return q;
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
      this.settle(now);
      // whoever has just arrived shall not see them come one after the other
      this.haste = this.short ? (this.haste ?? 0) + 1 : 0;
      this.due = this.short && this.haste < 100 ? 0.05 : 0.4;
    }
    const t = (this.w.when ?? clock.time()) % 100000,
      stop = [];
    for (const g of this.groups.values()) {
      const h = g.s.hold?.(t);
      if (!h || hypot(g.E - E, g.N - N) > CLOSE) continue;
      const [x, z] = toScene(...g.at(h.x, h.z));
      stop.push({ x, z, y: g.y ?? this.w.height(x, z), r: h.r });
    }
    // nobody drives over whoever lies in the road
    for (const p of minds)
      if (p.fall?.f.keys && p.fall.phase !== 'brush') stop.push({ x: p.x, z: p.z, y: p.y, r: 1.6, care: true });
    if (stop.length || this.stopped) this.w.hold?.(stop);
    this.stopped = stop.length;
    for (const q of this.puts.values()) {
      const d = hypot(q.E - E, q.N - N);
      // however full a temple is: whoever has a part in a story finds room
      if (!q.p && d < COME && (minds.guests.size < (this.w.most ?? MOST) || q.id.startsWith('story') || this.spare(d)))
        this.come(q);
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
      if (q.o.course) this.follow(q, p, t, dt);
      const [x, z] = toScene(q.E, q.N);
      p.place = [x, q.y ?? this.w.height(x, z, p.place[1]), z];
      p.told = q.y !== null && !q.way; // a shop's floor, a platform: whoever put them there knows it better than the ground does
    }
  }
  // who has a course goes where it says for this moment, so that all players see the same; whoever was held up hurries after it
  follow(q, p, t, dt) {
    const G = this.groups.get(q.id.split('/')[0]);
    if (!G || p.with || p.held > 0) return;
    const c = q.o.course(t),
      [e, n] = G.at(c.x, c.z),
      d = hypot(e - q.E, n - q.N),
      k = p.fresh || p.d > 30 || d < 0.001 ? 1 : min(1, (2.1 * dt) / d);
    q.E += (e - q.E) * k;
    q.N += (n - q.N) * k;
    if (c.yaw !== null) p.home = G.yaw + c.yaw;
    if (c.act !== undefined && c.act !== p.base) p.base = c.act;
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
  // the bits in the wok: where the hand holds it, and up and back again when it is tossed
  fry(T, p) {
    const s = p.stir?.on.get('cook');
    if (!s || s.k < 0.6) return;
    const [X, Y, Z, at] = held('wok', p.body, 'L');
    const mid = [0, 1, 2].map((i) => at[i] + X[i] * 0.32 + Z[i] * 0.04);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4,
        { high, fly } = toss(s.t, i * 0.045),
        u = 0.045 * cos(a) + 0.05 * sin(PI * fly) * (i % 2 ? 1 : 0.3),
        v = 0.045 * sin(a),
        spin = a + fly * (3 + i) + 0.5 * sin(s.t * 5.2 + i),
        c = cos(spin),
        n = sin(spin),
        up = (0.24 + 0.035 * i) * high,
        w = 0.05 - 0.006 * i; // over the bottom of the pan
      M4.set(
        X[0] * c + Y[0] * n, -Z[0], Y[0] * c - X[0] * n, mid[0] + X[0] * u + Y[0] * v + Z[0] * w,
        X[1] * c + Y[1] * n, -Z[1], Y[1] * c - X[1] * n, mid[1] + X[1] * u + Y[1] * v + Z[1] * w + up,
        X[2] * c + Y[2] * n, -Z[2], Y[2] * c - X[2] * n, mid[2] + X[2] * u + Y[2] * v + Z[2] * w,
      ); // prettier-ignore
      T.put('fried', M4);
    }
    // the ladle goes from the other fist to where it stirs, and waits over the rim while the pan is tossed
    const { off } = toss(s.t),
      a = s.t * 5.2,
      e = [0, 1, 2].map(
        (i) =>
          mid[i] + X[i] * (0.06 * cos(a) * (1 - off) - 0.1 * off) + Y[i] * 0.06 * sin(a) * (1 - off) - Z[i] * (0.09 * off - 0.02),
      ),
      g = held('ladle', p.body, 'R')[3],
      d = e.map((v, i) => v - g[i]),
      l = hypot(...d) || 1,
      h = hypot(d[0], d[2]) || 1,
      [q0, q1, q2] = d.map((v) => v / l),
      sx = -d[2] / h,
      sz = d[0] / h; // level, across the shaft
    M4.set(sx, q0, -q1 * sz, g[0], 0, q1, q0 * sz - q2 * sx, g[1], sz, q2, q1 * sx, g[2]); // prettier-ignore
    T.put('ladle', M4);
  }
  /** hands everything there is to see to the drawer of things */
  things(T, seen) {
    const t = (this.w.when ?? clock.time()) % 100000,
      e = this.w.eye;
    for (const p of seen) {
      const h = this.held.get(p.id);
      if (h) for (const [name, where, colour] of h) T.hold(name, p.body, where, colour);
    }
    for (const p of seen) this.fry(T, p);
    // there is room for so many things only: those near by first
    const far = (g) => (([x, z]) => hypot(x - e.x, z - e.z))(toScene(g.E, g.N)),
      all = [...this.groups.values()].map((g) => [far(g), g]).filter((q) => q[0] < GO);
    for (const [, g] of all.sort((a, b) => a[0] - b[0])) {
      for (const q of g.s.things) {
        let { x: a, z: b, y = 0 } = q;
        if (q.ball) [a, y, b] = ball(q.ball, t);
        const [px, pz] = toScene(...g.at(a, b));
        const h = q.h ?? (g.y ?? this.w.height(px, pz)) + y,
          turn = g.yaw + (q.yaw ?? 0) + PI;
        T.stand(q.name, px, h, pz, turn, q.colour, q.size ?? 1);
        if (q.name === 'cart') this.w.lamp?.(px + 0.05 * sin(turn), h + 1.69, pz - 0.05 * cos(turn), h); // its bulb
      }
    }
  }
}
export { nameOf };
