// How the things that fly behave: a small aeroplane, a paramotor, a helicopter, a balloon and a parachute. Simple, forgiving and still true
// to what each of them can and cannot do. No three.js, no page: tools/test/transit-flight.mjs flies them in Node.
//
//   const s = begin('plane', { x, y, z, yaw, speed })        y: height of the wheels, seat or basket; yaw 0 north, clockwise
//   step(s, input, air, dt)                                   changes s
//     input: { roll, pitch, yaw, power, brake }  -1..1; pitch +1 is nose up (stick back); power: how fast the lever moves, or the burner
//     air: { ground(x, z) -> height, water(x, z) -> height or null, wind(x, y, z) -> [east, up, south] m/s }
//   s: x y z yaw pitch roll (right wing down is plus), vx vy vz, speed (through the air), climb, power 0..1, on: 'ground' | 'water' | null,
//      spin (angle of the airscrew), stall 0..1, load (g), event: 'liftoff' | 'touch' | 'hard' | 'crash' | 'open' | null (for one step)
//   lens(s): what js/play/camera.js wants: { back, up, fov, pitch, roll, swing }
const g = 9.81,
  RHO = 1.17,
  cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  to = (x, y, rate, dt) => x + (y - x) * (1 - Math.exp(-rate * dt)),
  toward = (x, y, most) => x + cl(y - x, -most, most),
  turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const CRAFT = {
  // a high-winged two-seater: 1.5 kN of pull, lands at 85 km/h, cruises at 190
  plane: { mass: 620, area: 14.5, clMax: 1.75, slopeCl: 5.0, cd0: 0.034, k: 0.052, thrust: 2050, fade: 78, bank: 0.98, gear: 0.02, lens: { back: 13, up: 2.6, fov: 58, pitch: -0.1 } }, // prettier-ignore
  paramotor: {
    trim: 10.4,
    fast: 14.5,
    slow: 7.6,
    glide: 7.2,
    push: 0.31,
    bank: 0.62,
    lens: { back: 13.5, up: 3.4, fov: 60, pitch: -0.12 },
  },
  helicopter: { lean: 0.36, drag: 0.00115, climb: 9, sink: 7, lens: { back: 15, up: 3.6, fov: 58, pitch: -0.12 } },
  balloon: { volume: 2200, mass: 640, lens: { back: 34, up: 7, fov: 60, pitch: -0.02 } },
  parachute: { fall: 54, sink: 4.4, along: 8.6, lens: { back: 9.5, up: 2.2, fov: 62, pitch: -0.3 } },
};
export function begin(kind, { x = 0, y = 0, z = 0, yaw = 0, speed = 0, power = 0 } = {}) {
  const s = { kind, x, y, z, yaw, pitch: 0, roll: 0, vx: Math.sin(yaw) * speed, vy: 0, vz: -Math.cos(yaw) * speed };
  Object.assign(s, {
    speed,
    climb: 0,
    power,
    on: speed ? null : 'ground',
    spin: 0,
    stall: 0,
    load: 1,
    event: null,
    t: 0,
    path: 0,
    rate: 0,
    swing: 0,
    swung: 0,
  });
  if (kind === 'balloon') s.heat = 0; // how much warmer than what just carries it, see below
  if (kind === 'parachute') Object.assign(s, { open: 0, on: null });
  if (kind === 'helicopter') s.lift = 0;
  return s;
}
const calm = () => [0, 0, 0];
export function step(s, input, air, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.02)),
    i = { roll: 0, pitch: 0, yaw: 0, power: 0, brake: 0, ...input };
  let event = null;
  for (let k = 0; k < n; k++) {
    s.event = null;
    DO[s.kind](s, i, { wind: calm, water: () => null, ...air }, dt / n);
    s.t += dt / n;
    event = s.event ?? event;
  }
  s.event = event;
  return s;
}
const surface = (s, air) => {
  const h = air.ground(s.x, s.z),
    w = air.water(s.x, s.z);
  return w !== null && w > h ? [w, 'water'] : [h, 'ground'];
};
// speeds over the ground out of what it does in the air
function move(s, air, v, path, dt) {
  const [wx, wy, wz] = air.wind(s.x, s.y, s.z),
    c = Math.cos(path);
  s.vx = Math.sin(s.yaw) * c * v + wx;
  s.vz = -Math.cos(s.yaw) * c * v + wz;
  s.vy = Math.sin(path) * v + wy;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z += s.vz * dt;
  s.climb = s.vy;
  s.speed = v;
}

const DO = {
  // The stick asks for a bank and for how fast the nose rises; the wing gives what it can. Left alone it levels its wings and keeps its path.
  plane(s, i, air, dt) {
    const C = CRAFT.plane;
    let v = Math.max(s.speed, 0.01);
    s.power = cl(s.power + i.power * 0.5 * dt, 0, 1);
    s.spin += (12 + 150 * s.power + v * 0.8) * dt;
    const q = 0.5 * RHO * v * v * C.area,
      most = (q * C.clMax) / (C.mass * g), // times its weight that the wing can carry
      pull = C.thrust * (s.power + 0.02) * Math.max(0.12, 1 - v / C.fade);
    const [h, what] = surface(s, air);
    if (s.on) {
      // rolling: the nose wheel steers, the brakes hold, and the wing lifts when it can
      const slope = 0,
        grip = what === 'water' ? 0.5 : C.gear + i.brake * 0.35,
        drag = (0.5 * RHO * v * v * C.area * (C.cd0 + 0.01)) / C.mass;
      v = Math.max(
        0,
        v + (pull / C.mass - drag - (v > 0.05 || pull / C.mass > C.gear * g ? grip * g : pull / C.mass) - slope) * dt,
      );
      s.yaw = turn(s.yaw + cl(i.yaw + i.roll, -1, 1) * cl(v / 4, 0, 1) * (0.9 / (1 + v / 9)) * dt);
      s.roll = to(s.roll, 0, 6, dt);
      s.pitch = to(s.pitch, v > 18 ? Math.max(0, i.pitch) * 0.16 : 0, 3, dt);
      s.y = h;
      s.path = 0;
      s.load = 1;
      s.stall = 0;
      s.vx = Math.sin(s.yaw) * v;
      s.vz = -Math.cos(s.yaw) * v;
      s.vy = 0;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.speed = v;
      s.climb = 0;
      // it lifts off by itself a little later than when asked
      if (most * cl(0.42 + Math.max(0, i.pitch) * 0.6, 0, 1) > 1.02 && v > 20 && (i.pitch > 0.05 || s.power > 0.7)) {
        s.on = null;
        s.event = 'liftoff';
        s.y += 0.05;
      }
      return;
    }
    // near the ground the bank is held back, so that no wing touches
    const high = s.y - h,
      bank = C.bank * cl(high / 9, 0.12, 1),
      want = cl(i.roll, -1, 1) * bank;
    s.rate = to(s.rate, (want - s.roll) * 2.6, 4.5, dt);
    s.roll += s.rate * dt;
    const easy = cl(v / 34, 0, 1),
      nose =
        i.pitch > 0 ? i.pitch * 0.42 * cl((v - 14) / 18, 0, 1) - Math.max(0, s.path) * cl((26 - v) / 14, 0, 1) : i.pitch * 0.34,
      // released, a steep climb or dive eases towards level flight
      home = Math.abs(i.pitch) < 0.05 ? -s.path * 0.22 : 0,
      wish = (nose + home) * easy,
      need = (Math.cos(s.path) + (v * wish) / g) / Math.max(0.45, Math.cos(s.roll)),
      cushion = 1 + 0.12 * cl(1 - high / 8, 0, 1), // the ground helps to carry
      load = cl(need, -1.2, Math.min(3.8, most * cushion));
    s.stall = to(s.stall, need > most * cushion ? cl((need / (most * cushion) - 1) * 4, 0, 1) : 0, 5, dt);
    s.load = load;
    const cL = (load * C.mass * g) / Math.max(q, 1),
      drag = q * (C.cd0 + C.k * cL * cL * (high < 8 ? 0.6 + 0.05 * high : 1) + 0.12 * s.stall + 0.07 * i.brake); // the last: flaps, if one brakes in the air
    v = Math.max(4, v + ((pull - drag) / C.mass - g * Math.sin(s.path)) * dt);
    s.path = cl(s.path + (g / v) * (load * Math.cos(s.roll) - Math.cos(s.path)) * dt, -1.35, 1.2);
    s.yaw = turn(s.yaw + (((g / v) * load * Math.sin(s.roll)) / Math.max(0.3, Math.cos(s.path))) * dt + i.yaw * 0.16 * dt);
    s.pitch = to(s.pitch, s.path + cl(cL / C.slopeCl, -0.1, 0.36) - 0.05, 7, dt);
    move(s, air, v, s.path, dt);
    const [h2, what2] = surface(s, air);
    if (s.y <= h2) {
      const down = -s.vy + 0;
      s.y = h2;
      s.on = what2;
      s.event = down > 6.5 || Math.abs(s.roll) > 0.6 || (what2 === 'water' && v > 12) ? 'crash' : down > 2.6 ? 'hard' : 'touch';
      s.speed = v * Math.cos(s.path);
      s.path = 0;
    }
  },
  // A wing of cloth seven metres overhead and a fan on the back: the speed hardly changes, the fan decides about up and down, the body swings below
  paramotor(s, i, air, dt) {
    const C = CRAFT.paramotor;
    s.power = cl(s.power + i.power * 0.9 * dt, 0, 1);
    s.spin += (20 + 180 * s.power) * dt;
    const [h, what] = surface(s, air);
    if (s.on) {
      // running with the wing overhead: ten steps at full power and it carries
      const want = what === 'water' ? 0.4 : s.power * 7.4 + Math.max(0, -i.pitch) * 1.5;
      s.speed = to(s.speed, want, 0.9, dt);
      s.yaw = turn(s.yaw + cl(i.roll + i.yaw, -1, 1) * 0.8 * dt);
      s.roll = to(s.roll, 0, 4, dt);
      s.pitch = to(s.pitch, 0.06 * s.power, 2, dt);
      s.y = h;
      s.vx = Math.sin(s.yaw) * s.speed;
      s.vz = -Math.cos(s.yaw) * s.speed;
      s.vy = s.climb = 0;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      if (s.speed > 6.2 && s.power > 0.75) {
        s.on = null;
        s.event = 'liftoff';
        s.path = 0.05;
        s.energy = 0;
      }
      return;
    }
    s.rate = to(s.rate, (cl(i.roll, -1, 1) * C.bank - s.roll) * 1.5, 2.2, dt);
    s.roll += s.rate * dt;
    // both brakes slow it down and, for two seconds, carry it: that is how one lands
    const wantV = i.pitch > 0 ? C.trim + (C.slow - C.trim) * i.pitch : C.trim - (C.fast - C.trim) * i.pitch,
      was = s.speed;
    s.speed = to(s.speed, wantV / Math.sqrt(Math.max(0.6, Math.cos(s.roll))), 1.1, dt);
    const given = (was * was - s.speed * s.speed) / (2 * g) / Math.max(dt, 1e-4); // height won from speed, and lost again
    const glide = 1 / (C.glide - Math.abs(i.pitch) * 1.6),
      up = (s.power * C.push - glide / Math.max(0.5, Math.cos(s.roll)) ** 1.5) * s.speed + given * (given > 0 ? 0.8 : 0.25);
    s.path = to(s.path, Math.asin(cl(up / s.speed, -0.7, 0.5)), 2.4, dt);
    s.yaw = turn(s.yaw + ((g * Math.tan(s.roll)) / s.speed + i.yaw * 0.12) * dt);
    // the body hangs below and swings forward when the fan pushes
    s.swing += ((0.34 * s.power - s.swung) * 2.6 - s.swing * 1.1) * dt;
    s.swung += s.swing * dt;
    s.pitch = s.swung * 0.75;
    s.load = 1 / Math.cos(s.roll);
    move(s, air, s.speed, s.path, dt);
    const [h2, what2] = surface(s, air);
    if (s.y <= h2) {
      const down = -s.vy;
      s.y = h2;
      s.on = what2;
      s.power = Math.min(s.power, 0.2);
      s.event = down > 5 ? 'crash' : down > 2.2 ? 'hard' : 'touch';
    }
  },
  // The stick leans it, and it goes where it leans; let go and it comes to a stand by itself
  helicopter(s, i, air, dt) {
    const C = CRAFT.helicopter,
      [h] = surface(s, air),
      high = s.y - h;
    s.power = to(s.power, s.on && i.power <= 0 ? (s.t > 0 ? 0.35 : 0) : 1, 0.7, dt);
    s.spin += 44 * Math.min(1, s.power * 1.6) * dt;
    const [wx, , wz] = air.wind(s.x, s.y, s.z);
    if (s.on) {
      s.pitch = to(s.pitch, 0, 3, dt);
      s.roll = to(s.roll, 0, 3, dt);
      s.vx = s.vz = s.vy = s.speed = s.climb = 0;
      s.y = h;
      s.lift = 0;
      if (i.power > 0.1 && s.power > 0.8) {
        s.on = null;
        s.event = 'liftoff';
        s.y += 0.04;
        s.vy = 0.4;
      }
      return;
    }
    const fx = Math.sin(s.yaw),
      fz = -Math.cos(s.yaw),
      along = s.vx * fx + s.vz * fz,
      across = s.vx * -fz + s.vz * fx,
      free = Math.abs(i.pitch) < 0.05,
      side = Math.abs(i.roll) < 0.05,
      // hands off: it leans against its own way until it stands; at speed it keeps on
      wantP = free
        ? Math.abs(along) < 14
          ? cl(along * 0.075, -0.28, 0.28)
          : -0.0012 * along * Math.abs(along) * 0.09
        : i.pitch * C.lean * 0.95,
      wantR = side ? cl(-across * 0.08, -0.26, 0.26) : i.roll * C.lean;
    s.pitch = to(s.pitch, wantP, 2.4, dt);
    s.roll = to(s.roll, wantR + (side ? cl(s.rate * along * 0.035, -0.5, 0.5) : 0), 2.6, dt);
    // at speed a bank turns it as it does an aeroplane
    s.rate = to(s.rate, i.yaw * 1.1 + (g * Math.tan(s.roll) * cl(along / 25, 0, 1)) / Math.max(12, along), 3.5, dt);
    s.yaw = turn(s.yaw + s.rate * dt);
    const push = -g * Math.tan(s.pitch),
      slip = g * Math.tan(s.roll);
    const ax = fx * push - fz * slip,
      az = fz * push + fx * slip,
      ux = s.vx - wx * 0.4,
      uz = s.vz - wz * 0.4,
      v = Math.hypot(ux, uz);
    s.vx += (ax - ux * (0.03 + C.drag * v)) * dt;
    s.vz += (az - uz * (0.03 + C.drag * v)) * dt;
    // in a turn the way follows the nose
    if (Math.abs(along) > 8) {
      const now = s.vx * -fz + s.vz * fx,
        k = now * 0.9 * dt;
      s.vx -= -fz * k;
      s.vz -= fx * k;
    }
    // near the ground it sinks softly
    const wish = i.power > 0 ? i.power * C.climb : i.power * Math.min(C.sink, 0.9 + high * 0.55);
    s.vy = to(s.vy, wish, 1.7, dt);
    s.load = 1 + ((wish - s.vy) * 1.7) / g;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.speed = Math.hypot(s.vx, s.vz);
    s.climb = s.vy;
    const [h2, what2] = surface(s, air);
    if (s.y <= h2) {
      const down = -s.vy;
      s.y = h2;
      s.on = what2;
      s.event = down > 5.5 || s.speed > 14 || what2 === 'water' ? 'crash' : down > 2.4 ? 'hard' : 'touch';
    }
  },
  // Warm air: the burner heats it, it cools by itself, and the bag answers slowly. The only way to steer is to find another wind
  balloon(s, i, air, dt) {
    const C = CRAFT.balloon,
      vent = Math.max(0, -i.power);
    s.power = to(s.power, Math.max(0, i.power), 9, dt);
    // heat 0 just carries it at the ground; one second of burning lifts it for half a minute
    s.heat += (s.power * 0.044 - vent * 0.11 - (0.0052 + s.heat * 0.022)) * dt;
    s.heat = cl(s.heat, s.on ? -0.25 : -0.5, 0.62);
    const thin = 1 - s.y / 9000,
      lift = s.heat * 4.2 * thin - (s.y / 3000) * 0.55,
      [h] = surface(s, air),
      [wx, wy, wz] = air.wind(s.x, s.y, s.z);
    if (s.on && lift <= 0.05) {
      s.vx = to(s.vx, 0, 2, dt);
      s.vz = to(s.vz, 0, 2, dt);
      s.vy = 0;
      s.y = h;
    } else {
      if (s.on) {
        s.on = null;
        s.event = 'liftoff';
      }
      s.vy += (lift - (s.vy - wy) * Math.abs(s.vy - wy) * 0.052 - (s.vy - wy) * 0.05) * 0.42 * dt;
      s.vx = to(s.vx, wx, 0.14, dt);
      s.vz = to(s.vz, wz, 0.14, dt);
      // whoever helps the pilot burns a little before the ground comes too fast
      const most = -(1.7 + Math.max(0, s.y - h) * 0.075);
      if (s.vy < most) s.vy = to(s.vy, most, 2.5, dt);
    }
    // it turns slowly by itself and leans when the wind changes
    s.yaw = turn(s.yaw + (0.012 * Math.sin(s.t * 0.05) + i.roll * 0.12) * dt);
    s.pitch = to(s.pitch, 0, 1, dt);
    s.roll = to(s.roll, cl((wx - s.vx) * 0.03, -0.1, 0.1), 0.6, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.speed = Math.hypot(s.vx, s.vz);
    s.climb = s.vy;
    const [h2, what2] = surface(s, air);
    if (!s.on && s.y <= h2 && s.vy <= 0) {
      s.event = s.vy < -2.2 ? 'hard' : 'touch';
      s.y = h2;
      s.on = what2;
      s.vy = 0;
      s.heat = Math.min(s.heat, 0);
    }
  },
  // First the fall, then the canopy (power > 0 opens it, and near the ground it opens by itself), then gliding and one good flare
  parachute(s, i, air, dt) {
    const C = CRAFT.parachute,
      [h] = surface(s, air),
      high = s.y - h;
    if (s.on) {
      s.vx = s.vy = s.vz = s.speed = 0;
      s.y = h;
      return;
    }
    if (!s.open && (i.power > 0.3 || high < 260)) {
      s.open = 0.01;
      s.event = 'open';
    }
    if (s.open) s.open = Math.min(1, s.open + dt / 2.6);
    const o = s.open * s.open * (3 - 2 * s.open);
    // falling: lying flat 54 m/s, head down 75, arms and legs steer
    const fall = C.fall + Math.max(0, -i.pitch) * 21,
      flare = Math.max(0, i.pitch),
      sink = fall + (C.sink * (1 + Math.abs(s.roll) * 1.4) - fall) * o,
      along = (Math.max(0, -i.pitch) * 16 + 4) * (1 - o) + (C.along - flare * 6) * o;
    s.flare = to(s.flare ?? 0, flare, 2.2, dt);
    // the flare carries for a moment only
    s.held = flare > 0.3 ? (s.held ?? 0) + dt : 0;
    const soft = o * s.flare * (s.held < 4 ? 0.82 : -0.25);
    const wasY = s.vy;
    s.vy = to(s.vy, -sink * (1 - soft), o > 0 ? 1.4 + 2 * o : 0.18, dt);
    s.load = 1 + (s.vy - wasY) / dt / g;
    s.rate = to(s.rate, (cl(i.roll, -1, 1) * (0.5 + 0.25 * o) - s.roll) * 2.4, 3, dt);
    s.roll += s.rate * dt;
    s.yaw = turn(s.yaw + s.roll * 1.35 * dt);
    s.pitch = to(s.pitch, (1 - o) * (-0.12 + Math.min(0, i.pitch) * 1.1) + o * flare * 0.14, 2.5, dt);
    const [wx, , wz] = air.wind(s.x, s.y, s.z);
    s.vx = to(s.vx, Math.sin(s.yaw) * along + wx, 1.1, dt);
    s.vz = to(s.vz, -Math.cos(s.yaw) * along + wz, 1.1, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.speed = Math.hypot(s.vx, s.vy, s.vz);
    s.climb = s.vy;
    const [h2, what2] = surface(s, air);
    if (s.y <= h2) {
      const down = -s.vy;
      s.y = h2;
      s.on = what2;
      s.event = down > 9 ? 'crash' : down > 3.4 ? 'hard' : 'touch';
    }
  },
};
export function lens(s) {
  const L = CRAFT[s.kind].lens,
    v = s.speed;
  return {
    back: L.back + Math.min(5, v * 0.05),
    up: L.up,
    fov: L.fov + Math.min(8, v * 0.09),
    pitch: L.pitch + cl(s.path || 0, -0.5, 0.4) * 0.6,
    roll: s.kind === 'balloon' ? 0 : s.roll * 0.28,
    swing: 0.9,
    speed: v,
  };
}
/** The wind for everybody: from the south-west in the rains, from the north-east in the cool season, turning and growing with height, with
 *  slow gusts. day: 0..365, t: seconds on the shared clock */
export function wind(x, y, z, t, day = 20, strength = 1, out = [0, 0, 0]) {
  const wet = 0.5 - 0.5 * Math.cos(((day - 20) / 365) * 2 * Math.PI),
    from = 0.75 + wet * 3.1, // where it comes from, radians clockwise from north
    a = from + Math.PI + 0.9 * Math.log1p(Math.max(0, y) / 180) + 0.25 * Math.sin(t / 700 + x * 1e-4),
    v =
      strength *
      (1.6 + 2.1 * Math.log1p(Math.max(0, y) / 60)) *
      (1 + 0.22 * Math.sin(t / 41 + x * 0.002) * Math.sin(t / 97 + z * 0.0017));
  out[0] = Math.sin(a) * v;
  out[1] = 0;
  out[2] = -Math.cos(a) * v;
  return out;
}
