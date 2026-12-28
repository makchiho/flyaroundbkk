// What becomes of a vehicle that has been hit: it slides on its tyres, spins, shoves the next one, falls over if it has two wheels, and in the
// end its driver sorts himself out and drives on. The vehicles are the stands of js/play/vehicles.js; those that came out of the traffic have
// `car`, their old self there, and go back to it. No three.js: tools/test/shunt.mjs runs it.
import { SPECS } from './vehicles-specs.js';
import { boxes } from './wheels-thing.js';
const { abs, hypot, min, max, sin, cos, atan2, sign, exp, PI } = Math,
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  FLAT = 1.32, // how far over a bike lies
  GRIP = 6.2, // what sliding tyres hold, metres a second per second
  D = [0, 0, 0];
/** a knock: jx, jz newton seconds at x, z; hard: metres a second between the two; m: how heavy it is taken for */
export function knock(s, h, m = s.S.mass) {
  const { S } = s;
  s.vx += h.jx / m;
  s.vz += h.jz / m;
  // off the middle it turns
  const rx = h.x - s.x,
    rz = h.z - s.z,
    turn = (rz * h.jx - rx * h.jz) / (m * (S.size[0] ** 2 + S.size[1] ** 2) * 0.1);
  s.va = max(-4.5, min(4.5, s.va + turn));
  if (h.hard > 1) s.since = 0;
  if (S.two && !s.down && h.hard > 0.7) {
    // away from where it was touched
    const side = sin(s.a) * h.jx + cos(s.a) * h.jz;
    s.down = side < 0 ? -1 : 1;
    s.fall = 0.6 + min(3, h.hard * 0.3);
  }
}
const body = { S: null, s: null, body: { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], at: () => [body.s.x, 0, body.s.z] } };
/** where the outlines of a stand and of a box of the kind solids() gives meet, or null */
export function meets(s, b) {
  body.s = s;
  body.S = s.S;
  body.body.R[0] = cos(s.a);
  body.body.R[2] = -sin(s.a);
  O.x = b.x;
  O.z = b.z;
  O.a = b.yaw;
  O.hl = b.hl;
  O.hw = b.hw;
  return boxes(body, O);
}
const O = { x: 0, z: 0, a: 0, hl: 0, hw: 0 },
  near = [];
/** one step of a stand that has been hit. W: { push, ground, solids, shove(box, h), tell(x, y, z, speed, mass, into) }. -> does it still move? */
export function slide(s, dt, W) {
  const { S } = s;
  s.loud = max(0, (s.loud || 0) - dt);
  if (s.down) tumble(s, dt, W);
  let v = hypot(s.vx, s.vz);
  if (v < 0.05 && abs(s.va) < 0.05) {
    s.vx = s.vz = s.va = 0;
    return !!s.fall;
  }
  // small steps, or a fast one goes through a wall
  const n = min(8, Math.ceil((v * dt) / 0.25) || 1),
    h = dt / n;
  for (let i = 0; i < n; i++) {
    const c = cos(s.a),
      z = sin(s.a);
    // along itself it rolls more than it slides
    let along = s.vx * c - s.vz * z,
      across = s.vx * z + s.vz * c;
    v = hypot(along, across);
    const lying = s.down ? 0.8 : 1,
      hold = min(1, (GRIP * lying * h) / max(v, 0.001)),
      rolls = s.down ? hold : hold * (s.car ? 0.85 : 0.6);
    along -= along * rolls;
    across -= across * hold;
    s.vx = along * c + across * z;
    s.vz = across * c - along * z;
    s.va *= exp(-h * 1.3);
    s.va -= sign(s.va) * min(abs(s.va), h * 1.6);
    s.x += s.vx * h;
    s.z += s.vz * h;
    s.a += s.va * h;
    wall(s, W);
  }
  if (!S.two) s.roll = max(-0.09, min(0.09, (s.vx * sin(s.a) + s.vz * cos(s.a)) * 0.02));
  others(s, W);
  const g = W.ground(s.x, s.z, s.y - 0.6);
  s.y += (g.y - s.y) * min(1, dt * 12);
  return true;
}
function wall(s, W) {
  const { S } = s,
    r = min(0.8, S.size[1] / 2);
  for (const u of [S.size[0] / 2 - r, 0, r - S.size[0] / 2]) {
    const px = s.x + cos(s.a) * u,
      pz = s.z - sin(s.a) * u,
      o = W.push(px, pz, r, s.y + 0.35, 1, D, false),
      d = hypot(o[0], o[1]);
    if (d < 1e-3) continue;
    const nx = o[0] / d,
      nz = o[1] / d,
      into = -(s.vx * nx + s.vz * nz);
    s.x += o[0];
    s.z += o[1];
    if (into > 0) {
      s.vx += nx * into * 1.15;
      s.vz += nz * into * 1.15;
      s.va += (-sin(s.a) * u * nx - cos(s.a) * u * nz) * into * 0.25; // the end that struck is held back
      s.va = max(-4.5, min(4.5, s.va * 0.8));
      if (into > 2 && !s.loud) ((s.loud = 0.4), W.tell(px - nx * r, s.y + 0.5, pz - nz * r, into, S.mass, 'wall'));
    }
  }
}
// into the next one, and that into the next
function others(s, W) {
  if (hypot(s.vx, s.vz) < 0.8) return;
  near.length = 0;
  W.solids(s.x, s.z, s.S.size[0] / 2 + 3, near);
  for (const b of near) {
    if (b.id === s || b.ride?.v === s || abs(b.y0 - s.y) > 1.2) continue;
    const c = meets(s, b);
    if (!c) continue;
    const m = SPECS[b.ride?.id]?.mass ?? 1200,
      M = s.S.mass,
      vx = b.v * cos(b.yaw),
      vz = -b.v * sin(b.yaw),
      into = -((s.vx - vx) * c.nx + (s.vz - vz) * c.nz),
      e = (M * m) / (M + m),
      j = into > 0 ? into * e * 1.15 : 0;
    s.x += c.nx * c.d * (m / (M + m));
    s.z += c.nz * c.d * (m / (M + m));
    s.vx += (c.nx * j) / M;
    s.vz += (c.nz * j) / M;
    if (into > 0.5) {
      W.shove(b, { jx: -c.nx * j, jz: -c.nz * j, x: c.x, z: c.z, dx: 0, dz: 0, hard: into });
      if (into > 1.5 && !s.loud)
        ((s.loud = 0.4), W.tell(c.x, s.y + 0.5, c.z, into, min(m, M), b.ride && SPECS[b.ride.id]?.two ? 'bike' : 'car'));
    }
  }
}
// a bike goes over, and takes the ones beside it along
function tumble(s, dt, W) {
  if (abs(s.roll) >= FLAT) return void (s.fall = 0);
  const was = abs(s.roll);
  s.fall += dt * (2 + 9 * sin(was));
  const now = min(FLAT, was + s.fall * dt);
  s.roll = s.down * now;
  if (was < 0.55 && now >= 0.55) {
    // the handlebar is there first
    const px = s.x + sin(s.a) * s.down * 0.65,
      pz = s.z + cos(s.a) * s.down * 0.65;
    near.length = 0;
    W.solids(px, pz, 1.5, near);
    for (const b of near)
      if (b.id !== s && b.ride?.v !== s && !b.ride?.v?.down && SPECS[b.ride?.id]?.two && hypot(b.x - px, b.z - pz) < 0.75) {
        const p = 0.9 * s.S.mass;
        W.shove(b, { jx: sin(s.a) * s.down * p, jz: cos(s.a) * s.down * p, x: b.x, z: b.z, dx: 0, dz: 0, hard: 1.4 });
      }
  }
  if (now >= FLAT) W.tell(s.x, s.y + 0.2, s.z, 2.2, s.S.mass, 'fall');
}
/** how high it is drawn over the ground: what lies, lies on its side and not in the asphalt */
export const lies = (s) => (s.down ? sin(min(abs(s.roll), PI / 2)) * s.S.size[1] * 0.36 : 0);
/** somebody picks it up. -> is it on its wheels again? */
export function pick(s, dt) {
  if (!s.down) return true;
  s.fall = 0;
  s.roll -= sign(s.roll) * min(abs(s.roll), dt * 1.8);
  if (abs(s.roll) > 0.02) return false;
  s.down = s.roll = 0;
  return true;
}
/**
 * Back into its lane: a car that stands askew goes there by itself, backwards first where it looks the wrong way. T: { x, z, a } a place on the
 * lane a few metres on, and the way it runs there. -> 'there' when it stands in its lane, 'stuck' when it cannot get on, else ''
 */
export function home(s, T, dt, W) {
  const dx = T.x - s.x,
    dz = T.z - s.z,
    c = cos(s.a),
    n = sin(s.a),
    off = wrap(atan2(-dz, dx) - s.a), // where to, from its nose
    lane = -(dx * sin(T.a) + dz * cos(T.a)), // beside the lane
    long = s.S.size[0] * 0.6,
    back = s.backing ? abs(off) > 0.5 : abs(off) > 1.5;
  if (abs(lane) < 0.35 && abs(wrap(T.a - s.a)) < 0.12) return 'there';
  s.backing = back;
  s.go = (s.go || 0) + ((back ? -1.6 : 2.6) - (s.go || 0)) * min(1, dt * 1.5);
  const bend = max(-0.55, min(0.55, off * 1.3)),
    turn = (Math.tan(bend) / long) * abs(s.go),
    x = s.x + c * s.go * dt,
    z = s.z - n * s.go * dt,
    was = [s.x, s.z, s.a];
  s.x = x;
  s.z = z;
  s.a += turn * dt;
  // something in the way: wait, and give up after a while
  let shut = false;
  const r = s.S.size[1] / 2 - 0.05,
    u = sign(s.go) * (s.S.size[0] / 2 - r),
    o = W.push(s.x + cos(s.a) * u, s.z - sin(s.a) * u, r, s.y + 0.35, 1, D, false);
  if (hypot(o[0], o[1]) > 0.02) shut = true;
  near.length = 0;
  W.all(s.x + cos(s.a) * u, s.z - sin(s.a) * u, 3.5, near);
  for (const b of near) {
    if (b.id === s || b.ride?.v === s) continue;
    const m = meets(s, b);
    // only what lies the way it goes
    if (m && (m.nx * cos(s.a) - m.nz * sin(s.a)) * s.go < 0) shut = true;
  }
  if (shut) {
    [s.x, s.z, s.a] = was;
    s.go = 0;
    s.held = (s.held || 0) + dt;
    if (s.held > 1 && !s.tried) ((s.backing = !s.backing), (s.tried = true));
    return s.held > 6 ? 'stuck' : '';
  }
  s.wheel = bend;
  s.y += (W.ground(s.x, s.z, s.y - 0.6).y - s.y) * min(1, dt * 12);
  return '';
}
