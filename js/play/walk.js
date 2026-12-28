// On foot: walking, running, jumping, climbing, swimming, falling over and getting up. Pure logic on js/play/solid.js, no three.js:
// tools/test/walk.mjs walks it in Node. index.js feeds it, draws the body (js/play/hero/) and moves the camera.
import * as solid from './solid.js';
import { O, home } from '../land/frame.js';
import { kept, start } from '../th/pads.js';
import { among } from './lanes.js';
import { len } from './len.js';
import * as tumble from './hero/tumble.js';
const R = 0.28, // half as wide as the shoulders
  TALL = 1.72,
  STEP = 0.46, // the highest step one takes without thinking
  G = 12.5, // a little more than the earth's: a jump feels slow otherwise
  WALK = 1.55,
  TIPTOE = 1.05,
  CREEP = 0.85,
  SHORT = 1.2, // how tall the figure is when it squats (js/play/hero/modes.js): its crown is at 1.1 m
  BENT = 1.42, // and on the way down and up
  JOG = 3.4,
  SPRINT = 6.4,
  TURN = Math.PI * 2;
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  wrap = (a) => a - TURN * Math.round(a / TURN);
export const HIGH = TALL;
export const body = {
  x: 0, // scene metres; y: the soles
  y: 0,
  z: 0,
  yaw: 0, // where it faces: 0 north, clockwise
  vx: 0,
  vy: 0,
  vz: 0,
  speed: 0, // along the ground, what the legs do
  mode: 'foot', // foot | air | swim | dive | climb | sit | down
  time: 0, // seconds in this mode
  act: null, // a movement by name, see js/play/hero/SEAMS.md
  actTime: 0,
  kind: 'concrete', // of the ground underfoot
  water: null, // height of its surface, when in it
  on: null, // what moves under the feet
  ledge: null,
  fall: null, // while one is down, see js/play/hero/tumble.js
  seat: null,
  duck: false, // crouching, by one's own wish; low: how far down one is, 0..1
  low: 0,
  breath: 1, // 1 rested, 0 spent: never told, it only makes a very long sprint a little slower
};
/** How a story has the player walk: soft: on tiptoe unless the key for running is held; lug: something heavy in both arms;
 * lamp: a lamp held up in the right hand */
export const manner = { soft: false, lug: false, lamp: false, down: null }; // down: 'kneel' or 'sitfloor', in a scene
/** Down, or up again: false if there is no room for it over the head */
export function duck(on = !body.duck) {
  const b = body;
  if (on === b.duck) return true;
  if (on ? b.mode !== 'foot' || manner.lug : !room()) return false;
  b.duck = on;
  return true;
}
const room = () => {
  const b = body,
    o = solid.push(b.x, b.z, R - 0.06, b.y + SHORT - 0.1, TALL - SHORT + 0.1);
  return len(o[0], o[1]) < 0.02 && solid.ray(b.x, b.y + 0.7, b.z, b.x, b.y + TALL, b.z) >= 1;
};
let spare = 0, // seconds for which a jump is still allowed after the edge, and is remembered before landing
  want = 0,
  from = null, // where a climb began
  leap = false, // jump was pressed again during a climb: straight off the top
  fallen = 0, // speed of the last fall
  stuck = 0;
const g = {},
  p = [0, 0, 0];
const to = (mode, act = null) => {
  body.mode = mode;
  body.time = 0;
  if (act !== undefined) ((body.act = act), (body.actTime = 0));
};
export const act = (name, seconds = 0) => ((body.act = name), (body.actTime = 0), (body.actFor = seconds));
// puts the body down at a place, on what is there at about that height
export function put(x, z, yaw = body.yaw, y = null) {
  const b = body;
  b.x = x;
  b.z = z;
  b.yaw = yaw;
  b.vx = b.vy = b.vz = b.speed = 0;
  solid.ground(x, z, y ?? 0, g);
  b.y = y !== null && y - g.y > 0.6 ? y : g.y;
  b.water = g.water;
  b.seat = b.ledge = b.fall = null;
  b.duck = false;
  b.low = 0;
  to(b.y > g.y + 0.6 ? 'air' : 'foot');
}
// a floor overhead: a hall, or the hollow under a terrace from which there is no way out
const covered = (x, z, y) => [1.2, 2.4, 3.6].some((up) => solid.ground(x, z, y + up).y > y + 1);
// Height to begin at: the bare land, or a beach, a deck or a terrace made by hand up to 2 m above it, if that is wide enough to stand on
function firm(x, z) {
  const y = solid.bare(x, z),
    sea = solid.ground(x, z, y).water, // over water it is a village on piles or a pier, up to 3 m above that
    up = solid.ground(x, z, sea === null || sea === undefined ? y + 1.6 : Math.max(y + 1.6, sea + 3)).y;
  if (up < y + 0.4) return y;
  for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(solid.ground(x + u, z + w, up + 0.1).y - up) > 0.45) return y; // prettier-ignore
  return up;
}
// is there another carriageway going the same way right beyond that side of the street?
function between(s, k) {
  for (const d of [4, 8, 12]) {
    const out = s.half + d,
      t = solid.street(s.x - s.dz * k * out, s.z + s.dx * k * out, 4);
    if (!t || Math.abs(t.dx * s.dx + t.dz * s.dz) < 0.9) continue;
    if (Math.abs((t.x - s.x) * -s.dz + (t.z - s.z) * s.dx) > s.half + 1) return true;
  }
  return false;
}
// A free place on a pavement near x, z, facing the street: { x, z, y, yaw }
export function pavement(x, z, reach = 60, sky = true) {
  const free = (px, pz, y = firm(px, pz), deck = true) => {
      const o = solid.push(px, pz, R + 0.12, y + STEP, TALL - STEP),
        X = px + o[0],
        Z = pz + o[1],
        q = solid.ground(X, Z, y);
      // a raised way, a low bridge or the side of a stair: nobody has room under it, so one stands on it
      if (deck)
        for (const up of [0.5, 1.2]) {
          const top = solid.ground(X, Z, q.y + up).y;
          if (top > y + 0.1 && top < q.y + TALL + 0.3) return free(px, pz, top, false);
        }
      return len(o[0], o[1]) < 0.5 && q.water === null && q.y > y - 0.6 && q.y < y + 0.6 && !(sky && covered(X, Z, q.y))
        ? [X, Z, q.y]
        : null;
    },
    // where a place made by hand has taken the map's streets away it has its own: right there then
    own = !kept(x + O.x, -(z + O.z), 'road'),
    s = own ? null : solid.street(x, z, reach),
    // the middle of Bangkok is measured: its roads are wider than the map's lines, but it knows its kerbs
    raised = (X, Z) => solid.layers.some((f) => f(X, Z)?.kind === 'concrete');
  if (home() && solid.layers.some((f) => f(x, z)))
    for (let r = 0; r < reach; r += 1.5)
      for (let a = 0; a < 16; a++) {
        const px = x + Math.sin((a * TURN) / 16) * r,
          pz = z + Math.cos((a * TURN) / 16) * r;
        // not on the narrow strip between two carriageways
        if (!raised(px, pz) || ![0, 1, 2, 3, 4, 5, 6, 7].every((k) => raised(px + Math.sin((k * TURN) / 8) * 1.7, pz + Math.cos((k * TURN) / 8) * 1.7))) continue; // prettier-ignore
        const q = free(px, pz);
        if (q) return { x: q[0], z: q[1], y: q[2], yaw: Math.atan2(x - q[0], q[1] - z) };
        if (!r) break;
      }
  if (s) {
    const near = (x - s.x) * -s.dz + (z - s.z) * s.dx < 0 ? -1 : 1,
      // the strip between two carriageways, under the Skytrain too, is no pavement: the other side then
      side = between(s, near) && !between(s, -near) ? -near : near;
    // beside the carriageway, the near side first, a little up and down the street if something stands there
    for (const along of [0, 3, -3, 6, -6, 10, -10, 15, -15, 22, -22])
      for (const k of [side, -side]) {
        let cars = false; // that is the other carriageway of a wide road: further out then
        for (const out of [Math.max(0.5, Math.min(s.verge * 0.55, 1.5)), 0.4, -0.5, 3, 5, 7, 9, 11]) {
          if (out > 2 && !cars) break;
          const px = s.x + s.dx * along - s.dz * k * (s.half + out),
            pz = s.z + s.dz * along + s.dx * k * (s.half + out),
            q = free(px, pz, s.y);
          if (q && among(q[0], q[1], q[2])) cars = true;
          else if (q) return { x: q[0], z: q[1], y: q[2], yaw: Math.atan2(s.dz * k, s.dx * k) };
        }
      }
  }
  // the place says itself where one begins: on the planks of its pier, not on the sand beside them
  const its = own && sky && start(x + O.x, -(z + O.z), reach);
  if (its) {
    const px = its[0] - O.x,
      pz = -its[1] - O.z,
      y = solid.ground(px, pz, solid.bare(px, pz) + its[2]).y;
    // (as long as the deck has not been built there is only sand or water)
    const q = y > solid.bare(px, pz) + 0.4 ? (free(px, pz, y, false) ?? [px, pz, y]) : null;
    if (q) return { x: q[0], z: q[1], y: q[2], yaw: 0 };
  }
  // no street, or not the map's: the nearest free spot, in widening rings
  for (let r = 0; r < reach; r += 1.5)
    for (let a = 0; a < 12; a++) {
      const q = free(x + Math.sin((a * TURN) / 12) * r, z + Math.cos((a * TURN) / 12) * r);
      if (q) return { x: q[0], z: q[1], y: q[2], yaw: 0 };
      if (!r) break;
    }
  // nowhere under the open sky: then under a roof
  if (sky) return pavement(x, z, reach, false);
  return { x, z, y: solid.ground(x, z, firm(x, z)).y, yaw: 0 };
}
// hit by something that comes with vx, vz metres a second
// (how: { kind } as in KINDS of js/play/hero/tumble.js; without it, it depends on how fast, and on the moment. from: 'saddle': thrown over the
// handlebar, the body put() beside or on the vehicle just before)
export function knock(vx, vz, { from = null, ...how } = {}) {
  const b = body;
  if (b.mode === 'down') return; // not again before they stand
  const v = len(vx, vz),
    dice = (b.x * 7.3 + b.z * 3.1 + v) % 1;
  // over the bar one goes head first, and rolls or slides; and looks the way one rode
  if (from === 'saddle') ((b.yaw = Math.atan2(vx, -vz)), (how.kind ??= Math.abs(dice) < 0.55 ? 'roll' : 'back'));
  b.fall = tumble.fall([vx, vz], b.yaw, { kind: v < 2.2 ? 'sit' : null, dice: Math.abs(dice), quick: true, ...how });
  [b.vx, b.vz] = tumble.go(b.fall, 0);
  b.vy = 0;
  b.seat = b.ledge = null;
  b.duck = false;
  b.slowed = 1; // what walls have left of it
  b.meant = 0;
  to('down', 'knock');
}
// is there a ledge ahead to climb? -> { x, y, z, high } or null
export function ledge(reach = 0.95, most = 2.25) {
  const b = body,
    fx = Math.sin(b.yaw),
    fz = -Math.cos(b.yaw);
  // a swimmer hangs 1.42 m under the surface and must get out over the kerb of a temple's pond
  if (solid.isHoly(b.x, b.z)) most = b.mode === 'swim' ? 1.42 + 0.85 : 0.7;
  for (let d = 0.35; d <= reach; d += 0.15) {
    const x = b.x + fx * d,
      z = b.z + fz * d,
      q = solid.ground(x, z, b.y + most - 1.2, {}),
      high = q.y - b.y;
    if (high < STEP || high > most || q.water !== null || q.ny < 0.7) continue;
    // room to stand there, and nothing in the way of getting up
    const o = solid.push(x + fx * 0.25, z + fz * 0.25, 0.22, q.y + 0.1, TALL - 0.3);
    if (len(o[0], o[1]) > 0.3) continue;
    if (solid.ray(b.x, b.y + 1, b.z, b.x, q.y + 1.2, b.z) < 1) continue;
    return { x: x + fx * 0.22 + o[0], y: q.y, z: z + fz * 0.22 + o[1], high };
  }
  return null;
}
// Something of a height to sit on ahead, a bench, a step, a low wall -> { x, z, y: of the ground before it, yaw: which way one looks, high }
export function bench(reach = 0.9) {
  const b = body,
    fx = Math.sin(b.yaw),
    fz = -Math.cos(b.yaw),
    top = (x, z) => {
      const q = solid.ground(x, z, b.y - 0.3, {});
      return q.water === null && q.ny > 0.95 && !q.on ? q.y - b.y : 0;
    };
  for (let d = 0.15; d <= reach; d += 0.1) {
    const x = b.x + fx * d,
      z = b.z + fz * d,
      high = top(x, z);
    if (high < 0.3 || high > 0.62) continue;
    // square to its edge, as far as that can be told
    const o = solid.push(x, z, 0.3, b.y + 0.12, 0.12),
      l = len(o[0], o[1]),
      [nx, nz] = l > 0.02 ? [o[0] / l, o[1] / l] : [-fx, -fz],
      [u, v] = [x - nx * 0.2, z - nz * 0.2];
    if (nx * fx + nz * fz > -0.3) return null; // it is the wrong side of it
    // wide enough, and nothing where the back and the head go
    for (const k of [-0.24, 0, 0.24]) if (Math.abs(top(u - nz * k, v + nx * k) - high) > 0.06) return null;
    const p = solid.push(u, v, 0.2, b.y + high + 0.15, 0.75);
    if (len(p[0], p[1]) > 0.12) return null;
    return { x: u, z: v, y: b.y, yaw: Math.atan2(nx, -nz), high };
  }
  return null;
}
// An edge ahead with nothing beyond it, a river wall, a pier, a roof -> a seat on it, legs over the side and looking out
export function brink(reach = 0.9) {
  const b = body;
  if (b.water !== null || solid.isHoly(b.x, b.z)) return null;
  const fx = Math.sin(b.yaw),
    fz = -Math.cos(b.yaw),
    down = (x, z) => b.y - solid.ground(x, z, b.y - 0.3, {}).y; // so far below the feet
  let d = 0.1;
  while (d <= reach && down(b.x + fx * d, b.z + fz * d) < 0.6) d += 0.05;
  if (d > reach) return null;
  // square to the edge: where does it run half a metre to the left and to the right?
  const edge = (k) => {
    for (let q = d - 0.6; q <= d + 0.6; q += 0.05) if (down(b.x + fx * q - fz * k, b.z + fz * q + fx * k) >= 0.6) return q;
    return null;
  };
  const l = edge(-0.3),
    r = edge(0.3);
  if (l === null || r === null) return null;
  const a = Math.atan2(l - r, 0.6),
    yaw = b.yaw + a,
    nx = Math.sin(yaw),
    nz = -Math.cos(yaw),
    ex = b.x + fx * d,
    ez = b.z + fz * d;
  // the legs hang free, and there is room for the back
  for (const k of [-0.2, 0.2]) if (down(ex + nx * 0.4 - nz * k, ez + nz * 0.4 + nx * k) < 0.6) return null;
  const x = ex - nx * 0.18,
    z = ez - nz * 0.18;
  if (Math.abs(down(x, z)) > 0.1) return null;
  const p = solid.push(x, z, 0.2, b.y + 0.15, 0.75),
    q = solid.push(ex + nx * 0.3, ez + nz * 0.3, 0.14, b.y - 0.45, 0.9);
  if (len(p[0], p[1]) > 0.12 || len(q[0], q[1]) > 0.12) return null;
  return { x, z, y: b.y - 0.45, yaw, high: 0.45, brink: true };
}
export function sit(seat) {
  const b = body;
  b.seat = seat;
  b.duck = false;
  b.vx = b.vy = b.vz = b.speed = 0;
  to('sit');
}
export const stand = () => {
  const s = body.seat;
  body.seat = null;
  // from an edge one gets up backwards
  const far = s?.brink ? -0.25 : 0.55;
  if (s?.out)
    put(...s.out); // a seat that moves says itself where one gets off: [x, z, yaw, y]
  else if (s) put(s.x + Math.sin(s.yaw) * far, s.z - Math.cos(s.yaw) * far, s.yaw, body.y + (s.brink ? s.high : 0));
  else to('foot');
};
// ---- round what stands in the way ----
// Whoever holds forward against a cabinet, a post or a parked cart slides off it at a slant, but square against its middle hangs there for ever. So after a
// third of a second a step to the side, if there is a way past close by; along a house front there is none, and one stands before it as ever.
const PAST = 1.35; // radians off the way
let hang = 0, // seconds it has got nowhere; below 0: it has looked just now and found nothing
  side = 0, // -1 to the left, 1 to the right, 0 straight on
  aside = 0, // for so long already
  meant = 0; // where to, when it began
const open = (x, z) => {
  const b = body,
    q = solid.push(x, z, R, b.y + STEP, TALL - STEP, hit);
  return len(q[0], q[1]) < 0.02 && Math.abs(solid.ground(x, z, b.y + STEP - 1.2, lies).y - b.y) < 0.5; // not off a quay either
};
const hit = [0, 0, 0],
  lies = {};
const ahead = (x, z, way, far) => {
  for (let d = 0.2; d <= far; d += 0.2) if (!open(x + Math.sin(way) * d, z - Math.cos(way) * d)) return false;
  return true;
};
function past(way) {
  const { x, z } = body,
    rx = Math.cos(way),
    rz = Math.sin(way);
  let l = true,
    r = true; // still open that far to this side
  for (let d = 0.15; d <= 1.2; d += 0.15) {
    // a little back from it, or its own face would be in the way
    const u = x - Math.sin(way) * 0.06,
      v = z + Math.cos(way) * 0.06;
    if (r && !(r = open(u + rx * d, v + rz * d)) && !l) return 0;
    if (l && !(l = open(u - rx * d, v - rz * d)) && !r) return 0;
    if (r && ahead(u + rx * d, v + rz * d, way, 1.6)) return 1;
    if (l && ahead(u - rx * d, v - rz * d, way, 1.6)) return -1;
  }
  return 0;
}
// along a wall, and a pot, a pillar or a bench stands at its foot: how far off `way` to side k it is free for a step or two, 0: nowhere
const OFF = [0.26, 0.52, 0.79];
const slant = (way, k, x = body.x, z = body.z) => OFF.find((a) => ahead(x, z, way + k * a, 1.2)) ?? 0;
// the side on which it is so, up to a step out from the wall; 0: neither. Who walks straight at a wall finds none: 45 degrees off it is still the wall
function along(way) {
  const y = body.y + STEP;
  for (const k of [1, -1]) {
    let { x, z } = body;
    for (let d = 0; d <= 0.8; d += 0.2) {
      if (slant(way, k, x, z)) return k;
      // as the legs will go: off to the side, and what is in the way there pushes one aside
      solid.push((x += Math.cos(way) * k * 0.2), (z += Math.sin(way) * k * 0.2), R, y, TALL - STEP, hit);
      ((x += hit[0]), (z += hit[1]));
      if (len(hit[0], hit[1]) > R || Math.abs(solid.ground(x, z, y - 1.2, lies).y - body.y) > 0.5) break;
    }
  }
  return 0;
}
let tilt = 0; // off the way just now, while it goes like that
// where the legs really go, for somebody who wants to go `way`
function round(dt, way, push) {
  if (way === null || push < 0.6 || body.mode !== 'foot' || (side && Math.abs(wrap(way - meant)) > 0.5)) {
    hang = side = tilt = 0;
    return way;
  }
  if (!side) {
    if (hang < 0.33) return way;
    side = past(way);
    tilt = 0;
    if (!side && (side = along(way))) tilt = PAST;
    hang = side ? 0 : -1.5;
    aside = 0;
    meant = way;
  } else if ((aside += dt) > (tilt ? 2.6 : 1.6) || ahead(body.x, body.z, way, 1)) side = 0;
  else if (tilt) tilt = slant(way, side) || PAST;
  return way + side * (tilt || PAST);
}
// One step. i: { move: [right, forward], run, jump }, yaw and pitch: where the camera looks. Tells what happened as a list of names.
export function step(dt, i, yaw, pitch = 0) {
  const b = body,
    news = [];
  b.time += dt;
  b.actTime += dt;
  if (b.actFor && b.actTime > b.actFor) b.act = b.actFor = null;
  // crouching: the key, and up again by it, by a jump or by running, if there is room over the head
  if (i.duck) duck();
  else if (b.duck && (i.jump || i.run) && duck(false) && i.jump) i = { ...i, jump: false };
  if (b.mode !== 'foot') b.duck = false;
  b.low += cl((b.duck ? 1 : 0) - b.low, -4.5 * dt, 4.5 * dt);
  const tall = !b.duck ? TALL : b.low === 1 ? SHORT : BENT;
  want = i.jump && !b.duck ? 0.16 : Math.max(0, want - dt);
  const push = Math.min(1, len(i.move[0], i.move[1])),
    wish = push > 0.08 ? yaw + Math.atan2(i.move[0], i.move[1]) : null,
    way = round(dt, wish, push);
  if (b.mode === 'sit') {
    b.x = b.seat.x;
    b.y = b.seat.y;
    b.z = b.seat.z;
    b.yaw = b.seat.yaw;
    if (b.time > 0.6 && (push > 0.3 || i.jump)) ((want = 0), stand()); // up, and no hop after it
    return news;
  }
  if (b.mode === 'climb') {
    if (i.jump && b.time > 0.12) leap = true;
    return climbing(news);
  }
  if (b.mode === 'swim' || b.mode === 'dive') return swimming(dt, i, way, push, pitch, news);
  // ---- what the legs want ----
  const down = b.mode === 'down',
    air = b.mode === 'air' || (down && b.time < 0.05),
    deep = b.water !== null ? cl((b.water - b.y) / 1.1, 0, 1) : 0;
  let goal = 0;
  if (way !== null && !down) {
    goal = b.duck
      ? CREEP * cl(push * 1.15, 0, 1)
      : manner.soft
        ? (i.run ? JOG : TIPTOE) * cl(push * 1.15, 0, 1)
        : i.run
          ? SPRINT * (0.88 + 0.12 * Math.min(1, b.breath * 3))
          : push < 0.6
            ? WALK * (0.55 + push * 0.75)
            : JOG * cl(push * 1.15, 0, 1);
    goal *= 1 - deep * 0.65;
    if (g.ny < 0.97 && g.ny > 0) goal *= 1 - cl((Math.sin(b.yaw) * -g.nx - Math.cos(b.yaw) * -g.nz) * 0.9, -0.1, 0.6); // uphill
  }
  b.breath = cl(b.breath + (i.run && goal > JOG ? -dt / 45 : dt / 12), 0, 1);
  if (!air && !down) {
    let off = way === null ? 0 : wrap(way - b.yaw);
    // a sharp turn at speed: brake first, then go the other way
    if (Math.abs(off) > 2 && b.speed > 2.4) goal = 0;
    const rate = b.speed < 0.6 ? 11 : b.speed < 2 ? 9 : b.speed < 4.5 ? 6.5 : 4.2,
      most = rate * dt;
    if (goal || b.speed < 2.4) b.yaw = wrap(b.yaw + cl(off * (1 - Math.exp(-14 * dt)), -most, most));
    off = way === null ? 0 : wrap(way - b.yaw);
    goal *= Math.max(0.25, Math.cos(Math.min(Math.abs(off), 1.4)));
    const pull = goal > b.speed ? (b.speed < 1.2 ? 9 : 5.5) : goal ? 9 : 11;
    b.speed += cl(goal - b.speed, -pull * dt, pull * dt);
    if (b.speed < 0.02 && !goal) b.speed = i.back ? -i.back : 0; // back: a slow step away from whom one faces, m/s
    b.vx = Math.sin(b.yaw) * b.speed;
    b.vz = -Math.cos(b.yaw) * b.speed;
  } else if (air && way !== null && !down) {
    // a little say in the air
    const ax = Math.sin(way) * 5 * dt,
      az = -Math.cos(way) * 5 * dt,
      v = len(b.vx, b.vz);
    b.vx += ax;
    b.vz += az;
    const n = len(b.vx, b.vz),
      top = Math.max(v, 2.2);
    if (n > top) ((b.vx *= top / n), (b.vz *= top / n));
    b.yaw = wrap(b.yaw + cl(wrap(way - b.yaw), -3 * dt, 3 * dt));
  } else if (down) {
    // over the ground as the figure slides or rolls; against a wall it is soon over. Whoever falls off something lands when the ground is there
    // (until then the fall waits as it is. The steps of a stair are nothing to wait for: down those they slide or roll)
    const f = b.fall;
    if (g.y < b.y - 0.45 && b.time > f.land * 0.9) b.time = b.actTime = Math.max(f.land * 0.9, b.time - dt);
    const v = tumble.go(f, b.time),
      was = len(b.vx, b.vz);
    if (b.meant > 0.5 && was < b.meant * 0.6) b.slowed *= 0.5;
    b.vx = v[0] * b.slowed;
    b.vz = v[1] * b.slowed;
    b.meant = len(b.vx, b.vz);
    // the body lies the way the figure does; that is not seen, for the figure knows about it
    if (b.time >= f.land) b.yaw = tumble.at(f, b.time).facing;
  }
  // ---- jump, or climb what stands ahead ----
  spare = b.mode === 'foot' ? 0.12 : Math.max(0, spare - dt);
  if (want && !down && (spare || b.mode === 'air')) {
    const l = ledge(b.mode === 'air' ? 0.8 : 0.95, b.mode === 'air' ? 1.9 : 2.25);
    if (l && (l.high > 0.55 || b.speed < 1)) {
      want = 0;
      b.ledge = l;
      from = [b.x, b.y, b.z];
      // at a run a low wall is taken in one go, with a hand on it, and the run goes on
      l.pace = b.speed > 2.6 && l.high < 1.45 ? b.speed : 0;
      leap = false;
      b.vx = b.vy = b.vz = 0;
      to('climb');
      news.push('climb');
      return news;
    }
    if (spare) {
      want = spare = 0;
      b.vy = 3.75 + Math.min(b.speed, 6) * 0.07;
      to('air');
      news.push('jump');
    }
  }
  // ---- move, never further at a time than half of the body's width ----
  const flying = b.mode === 'air' || b.mode === 'down',
    n = Math.max(1, Math.ceil((len(b.vx, b.vz) * dt) / 0.14), Math.ceil((Math.abs(b.vy) * dt) / 0.4)),
    h = dt / n,
    bx = b.x,
    bz = b.z;
  for (let k = 0; k < n; k++) {
    let x = b.x + b.vx * h,
      z = b.z + b.vz * h;
    const lift = b.mode === 'air' ? 0.25 : STEP;
    solid.push(x, z, R, b.y + lift, tall - lift, p);
    if (len(p[0], p[1]) > R + 0.2) {
      // something has come over us, or a corner too narrow: stay
      stuck += h;
      if (stuck < 0.5) continue;
    } else stuck = 0;
    x += p[0];
    z += p[1];
    if (p[2] && flying) {
      // glances off in the air
      const l = len(p[0], p[1]) || 1,
        d = (b.vx * p[0] + b.vz * p[1]) / l;
      if (d < 0) ((b.vx -= (d * p[0]) / l), (b.vz -= (d * p[1]) / l));
    }
    if (b.mode === 'foot') {
      solid.ground(x, z, b.y + STEP - 1.2, g);
      const drop = b.y - g.y;
      if (drop > 0.55) {
        // over an edge
        b.x = x;
        b.z = z;
        b.vy = 0;
        b.on = null;
        to('air');
        break;
      }
      b.x = x;
      b.z = z;
      b.y = g.y;
      if (g.ny < 0.643 && g.water === null) {
        // too steep to stand on: slides down
        b.vx += g.nx * 9 * h;
        b.vz += g.nz * 9 * h;
        b.x += g.nx * 3 * h;
        b.z += g.nz * 3 * h;
      }
      if (g.water !== null && g.water - g.y > 1.25) {
        b.water = g.water;
        b.y = Math.max(g.y, g.water - 1.42);
        to('swim');
        news.push('swim');
        return news;
      }
    } else {
      const head = b.vy > 0 ? solid.ray(x, b.y + 1, z, x, b.y + TALL + b.vy * h + 0.05, z) : 1;
      if (head < 1) b.vy = 0;
      b.vy -= G * h;
      let y = b.y + b.vy * h;
      solid.ground(x, z, Math.max(y, b.y) + (b.vy > 0 ? 0 : 0.3) - 1.2, g);
      b.x = x;
      b.z = z;
      if (g.water !== null && y < g.water - 0.9 && g.water - g.y > 1.25) {
        b.water = g.water;
        b.y = y;
        fallen = -b.vy;
        b.speed = len(b.vx, b.vz) * 0.4;
        b.vy *= 0.35;
        news.push('splash');
        to(b.vy < -1.5 ? 'dive' : 'swim');
        return news;
      }
      if (y <= g.y && b.vy <= 0) {
        fallen = -b.vy;
        b.y = g.y;
        b.vy = 0;
        if (b.mode === 'down') continue;
        b.speed = Math.max(0, b.vx * Math.sin(b.yaw) - b.vz * Math.cos(b.yaw));
        if (fallen > 12.5) {
          // more than six metres: that hurts
          knock(b.vx * 0.3 + Math.sin(b.yaw) * 0.3, b.vz * 0.3 - Math.cos(b.yaw) * 0.3, { kind: 'back' });
          b.time = b.actTime = b.fall.land * 0.6; // on the ground already
          news.push('fall');
        } else {
          const roll = fallen > 8 && b.speed > 2.5;
          to('foot', roll ? 'roll' : fallen > 5 ? 'land' : null);
          b.actFor = roll ? 0.75 : 0.45;
          if (fallen > 5 && !roll) b.speed *= 0.35;
          news.push('land');
        }
        break;
      }
      b.y = y;
    }
  }
  b.on = g.on;
  b.kind = g.kind;
  b.water = g.water !== null && g.water > b.y ? g.water : null;
  if (b.mode === 'foot' && dt > 0) {
    // the legs do what was really covered: nobody runs on the spot against a wall
    const real = len(b.x - bx, b.z - bz) / dt;
    // not forward by a hand's breadth in a third of a second
    if (hang < 0) hang = Math.min(0, hang + dt);
    else if (wish !== null && !side) hang = (b.x - bx) * Math.sin(wish) - (b.z - bz) * Math.cos(wish) < 0.35 * dt ? hang + dt : 0;
    if (real < b.speed * 0.6) b.speed += (real - b.speed) * Math.min(1, dt * 12);
    b.vx = (b.x - bx) / dt;
    b.vz = (b.z - bz) / dt;
  }
  if (b.mode === 'down' && b.y <= g.y + 0.02) {
    if (b.time >= (b.fall.stands ?? b.fall.time)) {
      b.fall = null;
      b.speed = 0;
      to('foot');
      news.push('up');
    }
  }
  b.fallen = fallen;
  return news;
}
// seconds a climb takes, and how far along it one is: up first, then forward (the body may bring its own curve, see index.js)
export const CLIMB = (high, pace = 0) => (pace ? 0.3 + high * 0.12 : high < 1.15 ? 0.62 : 0.75 + high * 0.17);
export const curve = { climb: null };
function climbing(news) {
  const b = body,
    l = b.ledge,
    T = CLIMB(l.high, l.pace),
    k = Math.min(1, b.time / T),
    s = (a, c) => {
      const q = cl((k - a) / (c - a), 0, 1);
      return q * q * (3 - 2 * q);
    },
    up = s(0.08, 0.72),
    on = l.pace ? k : s(l.high < 1.15 ? 0.25 : 0.5, 1);
  b.x = from[0] + (l.x - from[0]) * on;
  b.y = from[1] + (l.y - from[1]) * up;
  b.z = from[2] + (l.z - from[2]) * on;
  if (k === 1) {
    b.ledge = null;
    b.speed = l.pace ? l.pace * 0.92 : l.high < 1.15 ? 1.4 : 0;
    if (l.pace) ((b.vx = Math.sin(b.yaw) * b.speed), (b.vz = -Math.cos(b.yaw) * b.speed));
    b.water = null;
    to('foot');
    want = leap ? 0.16 : 0;
    spare = 0.12;
    leap = false;
    news.push('up');
  }
  return news;
}
// A swimmer square against a trunk, a pile or the side of a raft: a little to one side, and if that was not enough, further to the other
const veer = { left: 0, to: 1, long: 1.2, free: 0 }; // seconds to go, which side, for how long the next time, seconds without anything in the way
function round_(dt, way) {
  if (way === null) return ((veer.left = 0), (veer.long = 1.2), way);
  if (veer.left > 0) return ((veer.left -= dt), way + veer.to * PAST);
  veer.free += dt;
  if (veer.free > 3) veer.long = 1.2;
  return way;
}
function aside_(way) {
  const b = body,
    open = (k) => {
      const a = way + k * PAST,
        q = solid.push(b.x + Math.sin(a) * 0.8, b.z - Math.cos(a) * 0.8, R + 0.1, b.y + 0.2, TALL - 0.35, hit);
      return len(q[0], q[1]) < 0.05;
    };
  veer.to = veer.long === 1.2 ? (open(1) ? 1 : -1) : -veer.to;
  veer.left = veer.long;
  veer.long = Math.min(10, veer.long * 2);
  veer.free = 0;
}
function swimming(dt, i, wish, push, pitch, news) {
  const b = body,
    way = round_(dt, wish);
  solid.ground(b.x, b.z, b.y - 0.75, g);
  const surface = g.water ?? b.water,
    float = surface - 1.42;
  // the camera points the way: looking well down takes one under, jump brings one up
  const under = b.mode === 'dive',
    sink = way !== null && pitch < -0.55 ? Math.sin(pitch) : 0;
  let goal = way === null ? 0 : (i.run ? 1.9 : 1.15) * Math.max(0.4, push);
  if (way !== null) {
    const most = 3.2 * dt;
    b.yaw = wrap(b.yaw + cl(wrap(way - b.yaw), -most, most));
  }
  b.speed += cl(goal - b.speed, -1.6 * dt, 2.2 * dt);
  let rise = 0;
  if (under || sink) {
    rise = i.jump || i.up ? 1.4 : way !== null ? b.speed * Math.sin(pitch) : b.time > 1.5 ? 0.35 : 0;
    b.breath = cl(b.breath - dt / 50, 0, 1);
    if (!b.breath) rise = 1.6;
  } else b.breath = cl(b.breath + dt / 6, 0, 1);
  b.vy += (rise - b.vy) * Math.min(1, dt * 3);
  const flat = under ? Math.max(0.35, Math.cos(pitch)) : 1;
  let x = b.x + Math.sin(b.yaw) * b.speed * flat * dt,
    z = b.z - Math.cos(b.yaw) * b.speed * flat * dt,
    y = b.y + b.vy * dt;
  if (!under && !sink) y = b.y + (float - b.y) * Math.min(1, dt * 3.5);
  solid.push(x, z, R + 0.1, Math.min(y, float) + 0.2, TALL - 0.35, p);
  x += p[0];
  z += p[1];
  const q = solid.ground(x, z, y - 0.75, {});
  if (q.water === null && q.y > y + STEP) {
    // the shore is a wall here: along it only
    x = b.x;
    z = b.z;
    b.speed *= 0.5;
  } else if (q.water === null || q.water - q.y < 1.2) {
    // ground under the feet again
    b.x = x;
    b.z = z;
    b.y = q.y;
    b.vy = 0;
    b.water = q.water;
    to('foot');
    news.push('ashore');
    return news;
  }
  y = Math.max(y, q.y + 0.15);
  if (dt > 0) {
    b.vx = (x - b.x) / dt;
    b.vz = (z - b.z) / dt;
  }
  b.x = x;
  b.z = z;
  b.y = y;
  b.water = surface;
  b.kind = 'water';
  if (y > float - 0.12 && !sink) {
    if (under) ((b.vy = 0), to('swim'), news.push('breath'));
  } else if (!under && y < float - 0.25) (to('dive'), news.push('dive'));
  // out on to a bank or a pontoon: jump, or keep swimming against it
  stuck = way !== null && p[2] && len(b.vx, b.vz) < 0.4 ? stuck + dt : 0;
  if (b.mode === 'swim' && (want || stuck > 0.5)) {
    const l = ledge(1.1, 3.4);
    if (l && l.y - surface < 2) {
      want = stuck = 0;
      b.ledge = l;
      from = [b.x, b.y, b.z];
      b.vx = b.vy = b.vz = 0;
      to('climb');
      news.push('climb');
    } else if (stuck > 0.6 && veer.left <= 0) ((stuck = 0), aside_(wish));
  }
  return news;
}
export const shift = (dx, dz) => {
  body.x += dx;
  body.z += dz;
  for (const o of [body.ledge, body.seat]) if (o) ((o.x += dx), (o.z += dz));
  if (from) ((from[0] += dx), (from[2] += dz));
};
