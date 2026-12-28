// One animal placed by hand, for stories: the dog that waits in the station, walks ahead or trots along with the player. It has the body, the feet
// and the manners of all the others, only where it goes and what it does comes from outside. Everybody sees his own. Pure, like life.js.
//   const g = put({ kind: 'dog', E, N, y, yaw, pose, coat, tips, scale, seed })
//     y: about the height of the floor in the scene, where there are several; yaw: radians from the east, against the clock
//     pose: stand sit lie sleep loaf sniff beg eat ... (`poses` in the kind's file); coat: number of a coat, or four colours as 0xrrggbb or 'rrggbb' (body, back, belly, snout)
//     marks: pattern on it, 0 none (dog: 1 patches, 2 brindle)
//     calm: it does not leap out of the way of vehicles, it has a part to play
//     kind: any that walks, also 'rooster', 'chick' and 'stag'
//     tips: how far each ear hangs, 0 up, 1.2 folded [right, left]
//   g.act('sleep', yaw)              does this, here
//   g.walk([[E, N], ...], { v, then, yaw }, done)   along these points, then this pose; done() once it is there
//   g.follow(true | false, { v })    comes along at the player's side, sits down where he stops, is gone while he drives and there when he gets out
//   g.look('me' | [E, N] | null)     turns its head there; null: wherever it likes
//   g.glad(1)                        wags its tail, 0..1
//   g.remove()   g.x .y .z .E .N .d (metres from the player) .busy .id .doing .hidden
import { Beast, TEMPER } from './life.js';
import { KIND } from './habitat.js';
import { KINDS, c as light } from './kinds/index.js';
const { hypot, atan2, cos, sin, min, max } = Math;
let count = 0;
// these live only among others of their herd
const AMONG = { rooster: 'hen', chick: 'hen', stag: 'deer' };
// country: (x, z) of the scene -> [E, N]
export function guest(o, country) {
  const kind = AMONG[o.kind] ?? o.kind,
    K = KIND[kind];
  if (!K || !KINDS[o.kind] || K.flies || K.air || K.dive || (K.swim && !K.where))
    throw new Error('no animal to be placed by hand: ' + o.kind);
  const id = o.id ?? `guest ${++count}`,
    h = { id: kind, body: o.kind, key: id, seed: o.seed ?? 7001 + count * 13, n: 1, K, lead, calm: o.calm },
    b = new Beast(h, 0),
    S = { E: o.E, N: o.N, yaw: o.yaw ?? 0, act: o.pose ?? 'stand', way: [], v: 0, then: null, done: null, follow: false, run: 0, stuck: 0, still: 0, hidden: false }; // prettier-ignore
  b.id = id;
  if (typeof o.coat === 'number') b.set = o.coat;
  else if (o.coat) ((b.own = o.coat.map(light)), (b.marks = 0));
  b.marks = o.marks ?? b.marks;
  if (o.tips) b.tips = o.tips;
  if (o.scale) b.scale = o.scale;
  b.girth = o.girth ?? b.girth;
  b.floorY = o.y;
  // what habitat.where says of the others
  function lead(c, I) {
    I.h = 0;
    I.gone = S.hidden;
    I.v = 0;
    // what it stands on may be built only when somebody comes: a path on posts, a jetty
    b.stands = o.y !== undefined && !S.way.length && !S.follow && S.E === o.E && S.N === o.N ? o.y + 0.3 : undefined;
    if (S.follow) return beside(c, I);
    const p = S.way[0];
    if (p) {
      const [x, z] = c.w.scene(p[0], p[1]),
        d = hypot(x - b.x, z - b.z);
      if (d < (S.way.length > 1 ? 0.7 : 0.25)) {
        S.way.shift();
        if (!S.way.length) {
          (([S.E, S.N] = p), (S.yaw = S.turn ?? b.yaw), (S.act = S.then));
          const { done } = S;
          S.done = null;
          done?.();
        }
      } else {
        ((I.E = p[0]),
          (I.N = p[1]),
          (I.v = S.way.length > 1 ? S.v : min(S.v, max(0.35, d * 1.6))),
          (I.act = 'go'),
          (I.yaw = b.yaw));
        return;
      }
    }
    ((I.E = S.E), (I.N = S.N), (I.act = S.act), (I.yaw = S.yaw));
    // pushed aside: back to its place, once that is worth getting up for
    const [x, z] = c.w.scene(S.E, S.N),
      d = hypot(x - b.x, z - b.z);
    if (d > (b.v > 0 ? 0.2 : 0.6)) ((I.v = min(K.v, 0.3 + d)), (I.act = 'go'));
  }
  // at the heel of the player, a little behind on the side where it is already
  function beside(c, I) {
    const { me } = c;
    if (me.drive) S.hidden = I.gone = S.hidden || hypot(me.x - b.x, me.z - b.z) < 25;
    const yaw = me.yaw ?? 0, // 0 looks north, as the player's own
      fx = sin(yaw),
      fz = -cos(yaw),
      dx = me.x - b.x,
      dz = me.z - b.z,
      d = hypot(dx, dz),
      side = (b.x - me.x) * -fz + (b.z - me.z) * fx > 0 ? 1 : -1,
      tx = me.x - fx * 0.5 - fz * side * 0.95,
      tz = me.z - fz * 0.5 + fx * side * 0.95,
      e = hypot(tx - b.x, tz - b.z);
    const back = (m) =>
      b.place(
        me.x - fx * m - fz * side * (m < 2 ? 0.95 : 0),
        me.z - fz * m + fx * side * (m < 2 ? 0.95 : 0),
        { yaw: Math.PI / 2 - yaw, act: 'stand' },
        c.w,
      );
    // lost: it turns up again from behind, where nobody looks
    S.stuck = d > 9 && b.v < 0.3 && !S.hidden ? S.stuck + c.dt : 0;
    if (S.hidden && !me.drive) {
      S.hidden = I.gone = false;
      b.floorY = me.y + 0.3;
      b.here = false;
      back(0.5);
      return beside(c, I);
    }
    if (!me.drive && (d > 60 || S.stuck > 5)) {
      S.stuck = 0;
      b.floorY = me.y + 0.3;
      b.here = false;
      back(11);
      return beside(c, I);
    }
    const go = S.go ? e > 0.35 && (me.v > 0.25 || d > 1.7) : me.v > 0.5 ? e > 0.9 : d > 2.6;
    S.go = go;
    S.still = go || me.v > 0.3 ? 0 : S.still + c.dt;
    const [E, N] = country(go ? tx : b.x, go ? tz : b.z);
    ((I.E = S.E = E), (I.N = S.N = N));
    I.yaw = S.yaw = go || d < 0.3 ? b.yaw : atan2(-dz, dx);
    I.v = go ? min(b.t.run, S.run || max(me.v + (e - 0.6) * 1.1, 0.5)) : 0;
    I.act = S.act = go ? 'go' : S.still > 40 ? 'lie' : S.still > 4 ? 'sit' : 'stand';
  }
  const g = {
    id,
    beast: b,
    act(pose, yaw) {
      ((S.way = []), (S.done = null), (S.follow = false), (S.act = pose));
      if (yaw !== undefined) S.yaw = yaw;
      return g;
    },
    walk(points, { v = K.v, then = 'stand', yaw } = {}, done) {
      ((S.way = points.map((p) => [...p])),
        (S.v = min(v, b.t.run)),
        (S.then = then),
        (S.turn = yaw),
        (S.done = done),
        (S.follow = false));
      return g;
    },
    follow(yes = true, { v } = {}) {
      ((S.follow = !!yes), (S.run = v || 0), (S.way = []), (S.done = null));
      if (!yes) ((S.act = 'stand'), (S.hidden = false));
      return g;
    },
    look: (at) => ((b.eyes = at), g),
    glad: (k = 1) => ((b.wags = k), g),
    get x() {
      return b.x;
    },
    get y() {
      return b.y;
    },
    get z() {
      return b.z;
    },
    get E() {
      return b.here ? country(b.x, b.z)[0] : S.E;
    },
    get N() {
      return b.here ? country(b.x, b.z)[1] : S.N;
    },
    get d() {
      return b.d ?? 1e9;
    },
    get busy() {
      return S.way.length > 0 || (S.follow && !!S.go);
    },
    get doing() {
      return b.act;
    },
    get hidden() {
      return S.hidden;
    },
    get follows() {
      return S.follow;
    },
    goal: () => (b.here ? country(b.x, b.z) : [S.E, S.N]),
  };
  return g;
}

// ---- an animal led from outside, frame by frame: the pony before a carriage ----
//   const p = puppet({ kind: 'pony', coat, seed, scale })
//   p.put(x, y, z, yaw, speed, dt)   the middle of the body on the ground, scene metres; yaw as above; speed metres a second. The feet follow
//   p.gone()
export function puppet(o) {
  if (!KINDS[o.kind] || !TEMPER[o.kind]) throw new Error('no animal to be led: ' + o.kind);
  const id = o.id ?? `led ${++count}`,
    K = { v: 1.6, big: true, r: 1, ...KIND[o.kind] },
    b = new Beast({ id: o.kind, key: id, seed: o.seed ?? 9001 + count * 13, n: 1, K, lead() {} }, 0),
    now = { yaw: 0, rest: 0, next: null };
  b.id = id;
  if (typeof o.coat === 'number') b.set = o.coat;
  else if (o.coat) ((b.own = o.coat.map(light)), (b.marks = 0));
  if (o.scale) b.scale = o.scale;
  b.girth = o.girth ?? 0;
  // instead of its own will
  b.step = (c, far) => {
    const { w, me } = c;
    b.d = hypot(me.x - b.x, me.z - b.z);
    if (!b.here) return;
    now.rest = b.v > 0.05 ? 0 : now.rest + c.dt;
    b.act = b.v > 0.05 ? 'go' : now.rest > 3 && b.B.poses.rest ? 'rest' : 'stand';
    if (!far) {
      const l = b.B.trunk[0] * b.scale,
        x = cos(b.yaw) * l,
        z = sin(b.yaw) * l,
        e = atan2(w.ground(b.x + x, b.z - z, b.y + 0.5) - w.ground(b.x - x, b.z + z, b.y + 0.5), 2 * l);
      b.slope += (max(-0.5, min(0.5, e)) - b.slope) * min(1, c.dt * 6);
    }
    b.pose(c, b.act, far);
  };
  return {
    id,
    beast: b,
    goal: null,
    follows: true,
    get hidden() {
      return !b.here;
    },
    put(x, y, z, yaw, speed = 0, dt = 0.016) {
      const new_ = !b.here || hypot(x - b.x, z - b.z) > 6;
      if (dt > 0) b.w = new_ ? 0 : Math.max(-2, Math.min(2, Math.atan2(sin(yaw - now.yaw), cos(yaw - now.yaw)) / dt));
      ((b.x = x), (b.y = y), (b.z = z), (b.yaw = now.yaw = yaw), (b.v = speed), (b.here = true));
      if (new_) {
        b.fresh = true;
        b.body?.feet?.put(x / b.scale, y / b.scale, z / b.scale, yaw, () => y / b.scale);
      }
      return this;
    },
  };
}
