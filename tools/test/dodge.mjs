// Nobody under a wheel: animals of every kind before vehicles of every size, from every side, straight and in a bend, 20 to 160 km/h.
//   node tools/test/dodge.mjs [KIND...] [--n 1000] [--say]
// How it looks is counted too: how fast they run, whether they come back, whether anybody goes through a wall.
import { Beast, feetOf } from '../../js/th/animals/life.js';
import { KIND } from '../../js/th/animals/habitat.js';
import { grow } from '../../js/th/animals/flesh.js';
import { rigOf, newPose } from '../../js/th/animals/rig.js';
const { cos, sin, abs, hypot, atan2, max, min, PI } = Math,
  args = process.argv.slice(2),
  N = args.includes('--n') ? +args[args.indexOf('--n') + 1] : 1000,
  say = args.includes('--say'),
  names = args.filter((a) => KIND[a]),
  KINDS = names.length ? names : ['dog', 'cat', 'hen', 'macaque', 'goat', 'buffalo', 'cow', 'elephant', 'deer', 'monitor', 'frog', 'snake', 'crab', 'pigeon', 'sparrow', 'myna', 'egret'], // prettier-ignore
  // half length, half width, height
  CARS = {
    scooter: [0.95, 0.35, 1.1],
    tuktuk: [1.55, 0.73, 1.9],
    saloon: [2.3, 0.9, 1.5],
    pickup: [2.65, 0.93, 1.8],
    bus: [6, 1.25, 3.1],
  };
const models = {};
let seed = 7;
const r = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647);
let bad = 0;
const wall = { on: false }; // a house wall beside the road, along the way of the vehicle
// a share of the way from a to b until the wall
const way = (x, y, z, u, v) => {
  if (!wall.on) return 1;
  const a = (x - wall.x) * wall.nx + (z - wall.z) * wall.nz,
    b = (u - wall.x) * wall.nx + (v - wall.z) * wall.nz;
  return b > 0 ? 1 : a <= 0 ? 0 : a / (a - b);
};
const w = {
  scene: (E, N) => [E, -N],
  ground: () => 0,
  water: () => null,
  way,
  dry: () => true,
  bare: () => 0,
  clear: () => 1,
  room: () => true,
  refuge: (x, y, z) => [x, z, 0, false], // prettier-ignore
  push(b, k) {
    if (!wall.on) return;
    const a = (b.x - wall.x) * wall.nx + (b.z - wall.z) * wall.nz - k;
    // 0.4 m thick: whoever is past the middle of it comes out on the far side, as in the game
    const out = a >= 0 ? 0 : a + k > -0.2 ? -a : a + k > -0.4 - k ? -(a + k + 0.4 + k) : 0;
    ((b.x += wall.nx * out), (b.z += wall.nz * out));
  },
};
const rows = [];
for (const id of KINDS) {
  seed = 7; // the same passes whichever kinds are asked for
  const K = KIND[id],
    sum = { hit: 0, close: 9, fast: 0, home: 0, wall: 0, jump: 0, moved: 0, leg: 0 };
  for (let k = 0; k < N; k++) {
    const h = { id, K, key: 't' + k, seed: 1 + k * 7919, n: Array.isArray(K.n) ? K.n[1] : 4, i: 0, j: 0, E: 0, N: 0, x: 0, y: 0, z: 0, off: r(), way: [[0, 0, 0, null]], bath: null, wash: 0 }, // prettier-ignore
      b = new Beast(h, floor(r() * (K.flies ? 1 : min(3, h.n)))),
      c = { T: 3e7 + k * 977, dt: 1 / 60, hour: 10, x: { rain: 0, wet: 0 }, me: { x: 1e5, y: 0, z: 0, v: 0, still: 0 }, cars: [], w, say() {}, calm: true }; // prettier-ignore
    wall.on = false;
    for (let i = 0; i < 40; i++) ((c.T += c.dt), b.step(c, false));
    const kmh = 20 + 140 * r(),
      v = kmh / 3.6,
      names = Object.keys(CARS),
      name = names[floor(r() * names.length)],
      [hl, hw, high] = CARS[name],
      a = r() * 2 * PI,
      chase = k % 7 === 3, // the player, who steers after it
      late = chase && k % 2 === 0, // and swerves only at the last moment, from a way that would have passed it by
      miss = late ? (r() < 0.5 ? -1 : 1) * (hw + 0.6 + 2.5 * r()) : (2 * r() - 1) * (hw + 0.4), // at which part of the vehicle
      bend = k % 3 || chase ? 0 : ((r() - 0.5) * 2 * min(5.5, v * 1.2)) / v, // turning, radians a second
      time = 2.2 + 3 * r(), // so long before it would be there it comes into sight
      back = k % 17 === 0 && !chase, // in reverse
      most = min(5.5 / v, v / (name === 'bus' ? 9 : 5)); // no tighter than its wheel turns
    // its way is played backwards from the place where the animal stands
    let q = { x: b.x + sin(a) * miss, z: b.z + cos(a) * miss, yaw: a };
    for (let t = 0; t < time; t += c.dt) ((q.x -= cos(q.yaw) * v * c.dt), (q.z += sin(q.yaw) * v * c.dt), (q.yaw -= bend * c.dt));
    const car = { x: q.x, z: q.z, y0: 0, y1: high, yaw: back ? q.yaw + PI : q.yaw, hl, hw, v: back ? -v : v, turn: bend };
    if (chase) car.id = 'mine';
    let dir = q.yaw,
      near = 9,
      ex = b.x, ez = b.z; // prettier-ignore
    const home = [b.x, b.z];
    if (k % 5 === 1 && !bend) {
      const side = r() < 0.5 ? 1 : -1;
      // it stands 0.4 to 1.4 m before a wall beside the road; the vehicle passes 0.6 m from that wall at the least
      Object.assign(wall, { nx: sin(a) * side, nz: cos(a) * side });
      const off = max(b.B.size * b.scale * 0.35 + 0.3, abs(miss * 1) + hw + 0.6 + r());
      ((wall.x = b.x - wall.nx * off), (wall.z = b.z - wall.nz * off), (wall.on = true));
    }
    c.dt = k % 4 === 1 ? 1 / 12 : 1 / 60; // every fourth one on a slow computer
    c.cars = [car];
    const rig = !K.flies && k % 10 === 3 ? rigOf(b.B, (models[b.kind] ??= grow(b.B, [2]))) : null,
      feet = rig?.legs ? feetOf(rig) : null;
    feet?.put(b.x / b.scale, b.y / b.scale, b.z / b.scale, b.yaw, () => 0);
    if (name === 'scooter' && r() < 0.5) c.drives = false;
    for (let t = 0; t < time + 4; t += c.dt) {
      c.T += c.dt;
      // every seventh driver steers after it, as far as the wheel turns at that speed, until it is too late to turn
      if (chase) {
        const to = atan2(-(b.z - car.z), b.x - car.x) - dir,
          off = atan2(sin(to), cos(to)),
          on = (b.x - car.x) * cos(dir) - (b.z - car.z) * sin(dir);
        car.turn = on > 0 && !(late && on > v * 0.9 + 2) ? max(-most, min(most, off * 4)) : 0;
        dir += car.turn * c.dt;
      }
      ((dir += bend * c.dt), (car.x += cos(dir) * v * c.dt), (car.z -= sin(dir) * v * c.dt));
      car.yaw = back ? dir + PI : dir;
      // whoever steers after it into the wall stops there
      if (chase && wall.on) {
        const deep = abs(cos(dir) * wall.nx - sin(dir) * wall.nz) * hl + abs(sin(dir) * wall.nx + cos(dir) * wall.nz) * hw;
        if ((car.x - wall.x) * wall.nx + (car.z - wall.z) * wall.nz < deep) break;
      }
      if (k % 2 || chase) ((c.me.x = car.x), (c.me.z = car.z), (c.me.v = v), (c.me.drive = true)); // every other one is driven by the player
      b.step(c, false);
      if (feet) {
        // its legs, as the page moves them: none longer than it is
        const e = b.scale;
        feet.step(
          c.dt,
          b.x / e,
          b.y / e,
          b.z / e,
          b.yaw,
          b.v / e,
          b.w,
          () => 0,
          newPose(),
          b.mode === 'dodge' ? b.goes : undefined,
        );
        for (let i = 0; i < 4; i++) {
          const q = rig.legs[i].rest,
            X = feet.rel[i * 3] - (cos(b.yaw) * q[0] + sin(b.yaw) * q[2]),
            Z = feet.rel[i * 3 + 2] - (-sin(b.yaw) * q[0] + cos(b.yaw) * q[2]);
          sum.leg = max(sum.leg, hypot(X, Z) / feet.leg);
        }
      }
      const s = hypot(b.x - ex, b.z - ez) / c.dt;
      if (s > sum.fast) sum.fast = s;
      ((ex = b.x), (ez = b.z));
      if (wall.on && (b.x - wall.x) * wall.nx + (b.z - wall.z) * wall.nz < -0.03) sum.wall++;
      // its body, a line from nose to tail with a breadth, against the box of the vehicle
      if (b.y > high) continue;
      const L = b.B.size * 0.45, W = b.B.trunk?.[1] ?? b.B.size * 0.1; // prettier-ignore
      for (const u of [-1, -0.5, 0, 0.5, 1]) {
        const X = b.x + cos(b.yaw) * L * u * b.scale - car.x,
          Z = b.z - sin(b.yaw) * L * u * b.scale - car.z, // prettier-ignore
          f = max(0, abs(X * cos(car.yaw) - Z * sin(car.yaw)) - hl),
          g = max(0, abs(X * sin(car.yaw) + Z * cos(car.yaw)) - hw);
        near = min(near, hypot(f, g) - W * b.scale);
      }
    }
    if (near < 0) {
      sum.hit++;
      if (say && sum.hit < 6) console.log(' ', id, k, name, kmh.toFixed(0) + ' km/h', 'miss', miss.toFixed(2), 'bend', bend.toFixed(2), 'time', time.toFixed(1), wall.on ? 'wall' : '', back ? 'back' : '', near.toFixed(2), b.act); // prettier-ignore
    }
    sum.close = min(sum.close, near);
    // the road is empty again: it comes back, on its own feet
    c.cars = [];
    ((c.me.x = home[0] + (K.flies ? 90 : 40)), (c.me.z = home[1] + 40), (c.me.v = 0));
    let was = [b.x, b.z];
    for (let t = 0; t < 40; t += 1 / 20) {
      ((c.T += 1 / 20), (c.dt = 1 / 20), (b.near = 60));
      b.step(c, false);
      if (hypot(b.x - was[0], b.z - was[1]) > 1.2) sum.jump++;
      was = [b.x, b.z];
    }
    if (hypot(b.x - home[0], b.z - home[1]) < 14) sum.home++;
  }
  rows.push([id, sum]);
  const ok = !sum.hit && !sum.wall && !sum.jump && sum.leg < 1.15 && sum.home > N * 0.97;
  if (!ok) bad++;
  console.log(`${ok ? '  ' : 'NOT'} ${id}: ${N} passes, ${sum.hit} hit, nearest ${sum.close.toFixed(2)} m, fastest ${sum.fast.toFixed(1)} m/s, ${sum.home} home again, ${sum.wall} in a wall, ${sum.jump} leaps on the way back, legs out by ${sum.leg.toFixed(2)}`); // prettier-ignore
}
function floor(x) {
  return Math.floor(x);
}
console.log(bad ? 'dodge: FAULTS' : 'dodge ok');
process.exitCode = bad ? 1 : 0;
