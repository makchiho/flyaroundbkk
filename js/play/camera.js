// The camera of the game: behind and above a shoulder on foot, behind a vehicle, or through the eyes. A mode describes what it wants to see
// (see follow) and this keeps the picture steady, out of walls and off the ground. No three.js: tools/test/walk.mjs runs it in Node.
import * as solid from './solid.js';
import { len, len3 } from './len.js';
const FEEL = [
  [0.2, 0.7],
  [-0.2, 0.7],
  [0.42, 0.35],
  [-0.42, 0.35],
]; // to the side, radians, and how much a wall there counts
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  turn = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export const view = {
  x: 0, // where the camera is, scene metres
  y: 2,
  z: 0,
  yaw: 0, // where it looks: 0 north, clockwise
  pitch: 0, // up is plus
  roll: 0,
  fov: 52, // upright, degrees
  zoom: 1, // the player's own wish, 1 is what the mode asks for; near 0 it goes behind the eyes
  calm: false, // no sway, no roll, no change of angle
  eyes: false, // it looks through the eyes just now: the head must not be drawn
  at: [0, 0, 0], // what it looks at, and how far that is: focus, shadows and streaming follow
  back: 3,
};
const FACE = 0.24, // so far over the middle of the picture stands the face of whom one talks with, radians
  NIGH = 1.55; // and so far behind the player it stands then, metres
const SKIN = 0.24; // half as wide as the near plane, corners and all
let facing = 0; // 1 while somebody is talked with
let arm = 3, // the length it has now, shorter in front of a wall
  side = 0,
  hand = 1, // the shoulder it looks over: 1 the right one, -1 the left where the right one is against a wall
  aside = [0, 0, 0],
  bridge = 0, // 1 between two railings: closer and higher
  narrow = false,
  feel = 0, // seconds since it last felt for railings
  felt = 0, // how many times running it felt something else than before
  over = 0, // how far it has risen over the head for want of room
  dip = 0, // how far the look is tilted down so that the head stays in the picture
  close = false,
  glide = null, // where it was when somebody got in or out
  snug = 0, // 1 in a gap under two metres: close over the shoulder, and it stays there until the player has been in the open for a while
  gap = 0, // seconds in the gap, or since it was left
  crowded = 0, // seconds since the other shoulder would be the better one
  level = 0, // the height it follows, without the jolts of steps and kerbs
  quiet = 9, // seconds since the player turned it
  fresh = true,
  first, // the tilt it starts with, where somebody asked for one
  t = 0;
// to a new place at once, tilted by `pitch` (up is plus) until one walks; without a direction (in or out of a vehicle) it glides there within a second, and looks where it looked
export const cut = (yaw = null, pitch) => {
  first = pitch;
  glide = yaw === null && !fresh ? { x: view.x, y: view.y, z: view.z, rx: view.rx, ry: view.ry, t: 0 } : null;
  fresh = true;
  gap = 0;
  hand = 1;
  crowded = 0;
  quiet = 9;
  if (yaw !== null) view.yaw = yaw;
};
// Getting in and out it flies past what one has got out of. Straight it would skim over the roof, and that would fill the picture: so in a bow,
// to a side or higher, whichever keeps the most distance. -> [to the right, up], metres in the middle of the way
const BOWS = [[0, 0], [1.6, 0.3], [-1.6, 0.3], [0, 1.2], [2.8, 0.6], [-2.8, 0.6], [0, 2.2], [1.8, 1.6], [-1.8, 1.6]], // prettier-ignore
  touch = [0, 0, 0];
function bow(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = len(dx, dz) || 1;
  let best = BOWS[0],
    least = 1e9;
  for (const q of BOWS) {
    let cost = Math.hypot(...q) * 0.35,
      was = [a.x, a.y, a.z];
    for (let k = 0.1; k < 0.95 && cost < least; k += 0.1) {
      const h = 4 * k * (1 - k),
        n = [a.x + dx * k - (dz / l) * q[0] * h, a.y + (b.y - a.y) * k + q[1] * h, a.z + dz * k + (dx / l) * q[0] * h];
      if (ray(...was, ...n, 0) < 1) cost += 20;
      for (const [r, much] of [
        [0.35, 6],
        [0.9, 1.5],
        [1.5, 0.7],
      ])
        // prettier-ignore
        if (solid.push(n[0], n[2], r, n[1] - r, r * 1.5, touch, false)[2]) cost += much;
      was = n;
    }
    if (cost < least) ((least = cost), (best = q));
  }
  return [(-dz / l) * best[0], best[1], (dx / l) * best[0]];
}
let climb = 0; // metres it has risen to look over what has driven up behind
let hop = 0; // metres it has risen over the roof of what you drive
/** how much higher it has to be at x, y, z so as not to be inside that box: from a step away on, little by little */
export function above(b, x, y, z) {
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw),
    u = Math.abs((x - b.x) * c - (z - b.z) * s) - b.hl,
    w = Math.abs((x - b.x) * s + (z - b.z) * c) - b.hw,
    d = len(Math.max(u, 0), Math.max(w, 0));
  return Math.max(0, b.y1 + 0.45 - y) * (1 - cl((d - 0.25) / 0.75, 0, 1));
}
const ROUND = [0, 0.7, -0.7];
const PERCH = [0.4, 0.7, 1, 1.3, 1.7]; // so much higher it may stand on foot, to look over what is behind it
const LENS = 0.1; // metres to each side of its middle that it needs at the very least
let shown = null; // see w.show
let peep = 0,
  perch = 0, // so high it wants to stand to look over something low behind it, and how high it does
  perched = 0,
  nearer = 9; // and no further back than this, or the player would be hidden behind it
let far = 1; // how far back it was before it went behind the eyes
/** from over the shoulder to behind the eyes, and back to where it was */
export function swap() {
  if (view.zoom < 0.3) view.zoom = far;
  else [far, view.zoom] = [view.zoom, 0.12];
}
/** does somebody standing at x, z hide the player's body at bx, bz from the lens at ex, ez, or fill the lens? */
// wide: metres more to each side, for an umbrella
export function hides(x, z, ex, ez, bx, bz, wide = 0) {
  const dx = bx - ex,
    dz = bz - ez,
    l = len(dx, dz) || 1,
    on = ((x - ex) * dx + (z - ez) * dz) / l, // along the look
    off = Math.abs((x - ex) * dz - (z - ez) * dx) / l;
  return on > -0.3 && on < l - 0.45 && off < wide + 0.42 + 0.3 * Math.max(0, 1 - on / l);
}
// what stands in its way: walls, and cloth that nobody else minds
const ray = (...a) => Math.min(solid.ray(...a), solid.veils.size ? solid.veiled(...a) : 1);
// the free share of the way for something as thick as the near plane
function clear(ax, ay, az, bx, by, bz, wide = 0.16) {
  const dx = bx - ax,
    dz = bz - az,
    l = len(dx, dz) || 1,
    px = (-dz / l) * wide,
    pz = (dx / l) * wide;
  let k = ray(ax, ay, az, bx, by, bz);
  k = Math.min(k, ray(ax, ay, az, bx + px, by, bz + pz), ray(ax, ay, az, bx - px, by, bz - pz));
  return Math.min(k, ray(ax, ay, az, bx, by - wide, bz), ray(ax, ay, az, bx, by + wide, bz));
}
// is there room beside the head on this side, and nothing big right before the lens? spare: so far beyond the shoulder
function open(x, y, z, yaw, wish, back, spare = 0.45) {
  const rx = Math.cos(yaw),
    rz = Math.sin(yaw),
    fx = Math.sin(yaw),
    fz = -Math.cos(yaw),
    out = wish + Math.sign(wish) * spare,
    [ax, az] = [x + rx * wish - fx * back, z + rz * wish - fz * back];
  return (
    ray(x, y, z, x + rx * out, y, z + rz * out) === 1 &&
    ray(ax, y, az, x + rx * out - fx * back * 0.4, y, z + rz * out - fz * back * 0.4, 0) === 1
  );
}
/** how far back it could stand behind x, y, z (the eyes) looking that way, of `back` metres: for finding a good place to begin */
export function room(x, y, z, yaw, back = 3.2, beside = 0.42) {
  let best = 0;
  for (const q of [1, -1]) {
    const px = x + Math.cos(yaw) * beside * q,
      pz = z + Math.sin(yaw) * beside * q;
    if (clear(x, y, z, x + Math.cos(yaw) * beside * 1.3 * q, y, z + Math.sin(yaw) * beside * 1.3 * q) < 1) continue;
    best = Math.max(best, back * clear(px, y, pz, px - Math.sin(yaw) * back, y + 0.3, pz + Math.cos(yaw) * back));
  }
  return best;
}
// 2: a wall on this side stays out of the picture, 1: the lens fits in, 0: it does not
const airy = (...a) => (open(...a, 1) ? 2 : open(...a) ? 1 : 0);
// In a pit, below a quay, beside a terrace: over the edge behind it would look at the player's hair through the railing up there. -> how far back it may
// stand so as to see the chest too. Only for a step as high as a table and higher: stairs, slopes and stalls are no reason to come closer
function ledge(x, y, z, fx, fy, fz, reach, level) {
  const chest = level - 0.6,
    d = reach + 0.3,
    k = solid.ray(x, chest, z, x - fx * d, y - fy * d, z - fz * d, 0);
  if (k >= 1) return reach;
  const floor = (q) => solid.ground(x - fx * d * q, z - fz * d * q, y + 1).y,
    foot = floor(Math.max(0, k - 0.3 / d));
  if (floor(Math.min(1, k + 0.3 / d)) - foot < 0.9) return reach;
  // what comes down again soon is no edge but a car, a stall, a table: it looks over that
  if (floor(k + 2.5 / d) - foot < 0.9 || floor(k + 5.5 / d) - foot < 0.9) return reach;
  return Math.min(reach, Math.max(0.25, d * k - 0.2));
}
// w: { at: [x, y, z] the point it turns about (scene metres), yaw: where the player or vehicle heads, speed,
//      back, up, side: how far behind, above and beside that point, fov, roll, pitch: tilt it likes to have,
//      view: 'over' (on foot) | 'chase' | 'bonnet' | 'inside', eye: [x, y, z] for the view from inside,
//      way: where it really goes, which is not where it heads when a wall is in the way,
//      rise: how much further up it goes where there is no room behind,
//      face: [x, y, z] of whom one talks with: it comes round and closer until that face stands in the upper half, and waits while the player looks about,
//      show: a direction to look from for a moment, by itself,
//      shake: 0..1 a knock that is felt,
//      swing: how strongly it comes round behind by itself, 0 to 1, come: how fast it turns to yaw at once (getting in) }
// look: [right, up] radians the player has turned it by; kind: 'keys' | 'pad' | 'touch'
export function follow(dt, w, look = [0, 0], kind = 'keys') {
  const v = view,
    [x, y, z] = w.at,
    chase = w.view === 'chase',
    inside = w.view === 'inside' || w.view === 'bonnet' || (!chase && v.zoom < 0.3);
  t += dt;
  if (fresh) {
    arm = w.back;
    side = w.side || 0;
    level = y;
    v.pitch = first ?? w.pitch ?? -0.12;
  }
  if (look[0] || look[1]) quiet = 0;
  else quiet += dt;
  v.yaw = turn(v.yaw + look[0]);
  v.pitch = cl(v.pitch + look[1], inside ? -1.35 : -1.2, inside ? 1.35 : 0.85);
  // Left alone it comes round behind: soon at the wheel, slowly on foot, and with a mouse in the hand not at all on foot
  const wait = chase ? 1.4 : kind === 'keys' ? 1e9 : 1.2,
    swing = (w.swing ?? 1) * cl((quiet - wait) * 1.5, 0, 1) * cl((w.speed || 0) / (chase ? 5 : 1.5), 0, 1);
  if (swing && !(inside && !chase)) {
    const off = turn(w.yaw - v.yaw);
    // (quicker behind when the tail is far out or one drives fast, so that one sees where it goes)
    if (chase) v.yaw = turn(v.yaw + off * ease((3 + cl((w.speed || 0) / 14, 0, 1) * 1.4) * swing, dt));
    else {
      // On foot somebody coming towards the camera is left alone, and so is a thumb that lies a little beside straight ahead: whoever makes for
      // something at the edge of the picture shall get there, not walk a circle round it (tools/dev/walk/bend.mjs)
      const u = cl((Math.abs(off) - 0.26) / 0.6, 0, 1),
        pull = Math.max(0, Math.cos(off * 0.5)) * Math.abs(Math.sin(off)) * u * u * (3 - 2 * u);
      v.yaw = turn(v.yaw + cl(off * 1.5 * pull, -0.9, 0.9) * swing * dt);
    }
    v.pitch += ((w.pitch ?? -0.12) - v.pitch) * ease(1.2 * swing, dt);
  }
  // somebody who slides along the wall of a narrow lane is turned into the lane, unless the player looks about
  if (w.way !== undefined && !chase && !inside && quiet > 0.6 && arm < 1.9 && w.speed > 0.7) {
    const off = turn(w.way - v.yaw);
    if (Math.abs(off) < 1.25) v.yaw = turn(v.yaw + off * ease(1.8 * cl((1.9 - arm) / 0.6, 0, 1), dt));
  }
  if (w.view === 'inside' || w.view === 'bonnet') v.yaw = turn(v.yaw + (w.turned || 0)); // sits in what turns
  if (w.come && quiet > 0.3) {
    // getting in: the eyes go to where the nose points, unless the player looks elsewhere
    const k = ease(w.come, dt);
    v.yaw = turn(v.yaw + turn(w.yaw - v.yaw) * k);
    v.pitch += (-0.1 - v.pitch) * k;
  }
  // to show something for a moment, and then back to where it looked; whoever looks about or walks off has it as it is
  if (w.show !== undefined && !shown && quiet > 0.4 && !(w.speed > 0.2)) shown = { back: v.yaw, t: 0 };
  if (shown) {
    const over = w.show === undefined;
    if (over) shown.t += dt;
    if (quiet < 0.2 || (w.speed || 0) > 0.4 || inside || shown.t > 2.5)
      shown = shown.t > 2.5 || over ? null : { ...shown, off: true };
    if (shown && !shown.off) v.yaw = turn(v.yaw + cl(turn((over ? shown.back : w.show) - v.yaw) * 2.6, -1.5, 1.5) * dt);
  }
  facing += ((w.face && !inside ? 1 : 0) - facing) * ease(fresh ? 1e9 : 3, dt);
  if (facing < 0.01) facing = 0;
  if (w.face && quiet > 1.2) {
    // seen from where it stood in the last picture: what it moves by turning is less than it turns, so this comes to rest
    const [dx, dy, dz] = [w.face[0] - v.x, w.face[1] - v.y, w.face[2] - v.z],
      k = ease(3.5, dt);
    v.yaw = turn(v.yaw + turn(Math.atan2(dx, -dz) - v.yaw) * k);
    v.pitch += (cl(Math.atan2(dy, len(dx, dz)) - FACE, -0.6, 0.3) - v.pitch) * k;
  }
  // steps and kerbs are smoothed, a fall or a jump down is not left behind
  // (fall: metres per second. In a long one it goes along, or the player would sink out of the picture; what little it lags makes the landing soft)
  const down = w.fall || 0;
  if (down < -5 && !fresh) level += down * dt * 0.8 * cl((-5 - down) / 5, 0, 1);
  const off = y - level;
  level = Math.abs(off) > 1.5 ? y - Math.sign(off) * 1.5 : level + off * ease(fresh ? 1e9 : chase ? 14 : 11, dt);
  const sway = v.calm ? 0 : 1,
    n = (a, b) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 2.17 + b * 1.7) * 0.4,
    life = sway * (0.0016 + Math.min(w.speed || 0, 7) * 0.00035),
    yaw = v.yaw + n(0.9, 1) * life,
    pitch = v.pitch + n(1.1, 4) * life,
    c = Math.cos(pitch),
    fx = Math.sin(yaw) * c,
    fy = Math.sin(pitch),
    fz = -Math.cos(yaw) * c,
    rx = Math.cos(yaw),
    rz = Math.sin(yaw);
  v.eyes = inside && w.view !== 'bonnet';
  if (inside) {
    const e = w.eye || [x, y + 0.2, z];
    v.x = e[0];
    v.y = w.eye ? e[1] : level + 0.2;
    v.z = e[2];
    arm = 0.3;
  } else {
    // out to the shoulder first, then back; both only as far as there is room
    if (!chase && (gap += dt) >= 0) {
      // across the view, and along it
      const free = (dx, dz) =>
          2.4 * (ray(x, level, z, x + dx * 2.4, level, z + dz * 2.4, 0) + ray(x, level, z, x - dx * 2.4, level, z - dz * 2.4, 0)),
        tight = free(rx, rz) < 2 || free(rz, -rx) < 2;
      if (tight === close) gap = 0;
      if (fresh || gap > (close ? 3 : 0.25)) ((close = tight), (gap = 0));
      snug += ((close ? 1 : 0) - snug) * ease(fresh ? 1e9 : 4, dt);
    }
    // on a footbridge the railing behind would cross the player's legs in the picture: closer and higher there, so that it looks over it
    if (!chase) {
      if (fresh || (feel += dt) > 0.2) {
        feel = 0;
        const rail = (way) => {
          for (let d = 0.5; d < 2.6; d += 0.25) {
            solid.push(x + Math.sin(yaw) * d * way, z - Math.cos(yaw) * d * way, 0.14, level - 0.87, 0.5, aside, false);
            if (aside[2]) return d;
          }
          return 9;
        };
        const back = Math.abs(w.speed || 0) < 2.5 && Math.abs(pitch) < 0.5 ? rail(-1) : 9;
        // not for a gap between two stalls: it has to stay narrow for a while, and then to be clearly over
        const [near, wide] = narrow ? [2.4, 3.9] : [2, 3.4],
          is =
            back < near &&
            back + rail(1) < wide &&
            ray(x, level, z, x - Math.sin(yaw) * 2.4, level, z + Math.cos(yaw) * 2.4, 0) === 1;
        felt = is === narrow ? 0 : felt + 1;
        if (fresh || felt > (narrow ? 2 : 4)) ((narrow = is), (felt = 0));
      }
      bridge += ((narrow ? 1 : 0) - bridge) * ease(fresh ? 1e9 : 2.5, dt);
      if (bridge < 0.001) bridge = 0;
    } else bridge = 0;
    const usual = chase
        ? w.back * cl(v.zoom, 0.6, 2.2)
        : (w.back + Math.min(0, 2.2 - w.back) * bridge) * v.zoom +
          (Math.min(1.6, w.back * v.zoom) - w.back * v.zoom) * snug * (1 - bridge),
      reach = usual + (Math.min(NIGH, usual) - usual) * facing,
      // between two walls nearly straight behind: beside the shoulder it would soon scrape along one of them
      plain = (w.side || 0) * Math.max(facing, cl(reach / 2.5, 0.4, 1)) * (1 - 0.6 * snug);
    if (plain) {
      // over the other shoulder where this one brushes along a wall; back again only when there is room for a while
      const here = airy(x, level, z, yaw, plain * hand, arm),
        best = hand > 0 && here === 2, // the right one is as good as can be
        other = best ? 0 : airy(x, level, z, yaw, -plain * hand, arm),
        change = hand > 0 ? other > here : other >= here && other > 0;
      crowded = change ? crowded + dt : 0;
      if (crowded > (hand > 0 || here < other ? 0.3 : 2.2) || (fresh && other > here)) ((hand = -hand), (crowded = 0));
    }
    const wish = plain * hand;
    let free = wish ? clear(x, level, z, x + rx * wish * 1.3, level, z + rz * wish * 1.3) : 1;
    side += (wish * Math.max(0, free * 1.3 - 0.3) - side) * ease(fresh ? 1e9 : free < 0.99 ? 14 : 3.2, dt);
    const px = x + rx * side,
      py = level + (w.up || 0),
      pz = z + rz * side,
      lift = clear(x + rx * side, level, z + rz * side, px, py + 0.2, pz, 0.05) < 1 ? 0 : 1, // a low roof: do not rise into it
      low = level + (w.up || 0) * lift * (1 - 1.6 * facing); // lower in a talk, or it looks down on both
    // On foot between parked cars, with a stall or a shelf behind: rather over that than right up to the hair. Not under a roof, not for a wall
    if (!chase && (fresh || (peep += dt) > 0.12)) {
      peep = 0;
      const least = Math.min(reach, 1.2),
        dir = ROUND.map((a) => [Math.sin(yaw + a) * c, Math.cos(yaw + a) * c]),
        // from the boom's foot back to the lens, with more room than it needs later on (see snugly), and from there a free look at the head
        far = (up, d, [s, k]) => clear(px, low + up, pz, px - s * d, low + up - fy * d, pz + k * d, 0.24) === 1,
        seen = (up, d, [s, k]) => ray(x, level + 0.15, z, px - s * d, low + up - fy * d, pz + k * d) === 1,
        good = (up, d, all) => all.every((q) => seen(up, d, q) && far(up, d + 0.3, q)),
        space = (q) => clear(px, low, pz, px - q[0] * 2.5, low - fy * 2.5, pz + q[1] * 2.5, 0.24) * 2.5,
        tight = (q) =>
          perch ? !good(0, reach, [q]) : space(q) < 1.5 || (q === dir[0] && !seen(0, reach, q) && space(q) === 2.5),
        shut = facing || w.rise ? [] : dir.filter(tight);
      perch = 0;
      nearer = 9;
      if (shut.length) {
        // rather lower and nearer than high up and looking down
        const find = (all, ds) => {
          let best = null,
            cost = 9;
          for (const up of PERCH)
            for (const d of ds) {
              const much = up + (reach - d) * 0.5;
              if (much < cost && good(up, d, all) && clear(px, low, pz, px, low + up + 0.25, pz, LENS) === 1)
                ((cost = much), (best = [up, d]));
            }
          return best;
        };
        // for what is only beside it, it rises but comes no closer
        const all = [reach, (reach + least) / 2, least],
          best = shut[0] !== dir[0] ? find(shut, [reach]) : (find(shut, all) ?? (shut.length > 1 ? find([dir[0]], all) : null));
        if (best) [perch, nearer] = best;
      }
    }
    if (chase) ((perch = 0), (nearer = 9));
    perched += (perch - perched) * ease(fresh ? 1e9 : perch > perched ? 6 : 1.6, dt);
    if (perched < 0.005) perched = 0;
    const top = low + perched;
    if (chase) {
      // a van or a bus close behind, in the queue at the lights: rather over it than forward on to the player's own roof
      const l = reach + 2.4,
        to = (up) => [px, top, pz, px - fx * l, top - fy * l + up * (l / reach), pz - fz * l];
      let need = 0;
      if (clear(...to(0)) < 1 && solid.ray(...to(0), 0.35, true) === 1)
        need = ([0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.2, 4.8, 5.4].find((up) => clear(...to(up)) === 1) ?? 0.9) * 1.1 + 0.4; // (what only just clears it is never quite reached)
      climb += (need - climb) * ease(fresh ? 1e9 : need > climb ? 7 + need : 1, dt);
      if (climb < 0.01) climb = 0;
    } else climb = 0;
    const rise = climb / reach;
    // what is before the lens itself moves it in at once. What only touches the hand's breadth round it, as the banister of a stair it glides along at a
    // flat angle, now does and now does not: for that it comes in quickly, but does not jump
    const back = reach + 0.3,
      to = [px, top, pz, px - fx * back, top + (rise - fy) * back, pz - fz * back],
      fits = (wide) => Math.min(reach, Math.max(0.25, back * clear(...to, wide) - 0.3)),
      room = fits(LENS),
      snugly = fits(0.16 - 0.08 * snug);
    // it feels for walls to both sides and draws in before one comes between, rather than jumping
    let soon = room;
    if (fresh) soon = snugly;
    if (!fresh)
      for (const [a, much] of FEEL) {
        const c = Math.cos(pitch),
          d = reach + 0.3,
          k = ray(px, top, pz, px - Math.sin(yaw + a) * c * d, top + (rise - fy) * d, pz + Math.cos(yaw + a) * c * d);
        // (between two walls close by it is near enough already)
        soon = Math.min(soon, reach + (Math.max(0.9, d * k - 0.3) - reach) * much * (1 - 0.85 * snug));
      }
    soon = Math.min(soon, nearer);
    if (!chase) soon = Math.min(soon, ledge(px, top, pz, fx, fy, fz, reach, level));
    // in at once, out again without haste
    if (room < arm) arm = room + Math.min(0.25, (arm - room) * Math.exp(-dt * 26));
    if (snugly < arm) arm += (snugly - arm) * ease(10, dt);
    soon = Math.min(soon, snugly);
    if (soon < arm) arm += (soon - arm) * ease(5, dt);
    else if (room >= arm) arm += (Math.min(room, soon) - arm) * ease(fresh ? 1e9 : 2.6, dt);
    v.x = px - fx * arm;
    v.y = top + (climb ? Math.max(climb * 0.8, rise * arm) : 0) - fy * arm;
    v.z = pz - fz * arm;
    // squeezed up against the head it looks over it, not through the hair
    // (and over somebody who lies there from further up: the body is long)
    const tight = w.rise
      ? cl((2.3 - arm) / 1.2, 0, 1) * w.rise
      : chase || !plain
        ? 0
        : cl((1.3 - arm) / 0.8, 0, 1) * 0.5 * (1 - facing);
    over += (tight - over) * ease(fresh ? 1e9 : 9, dt);
    if (over > 0.01) v.y += over * clear(v.x, v.y, v.z, v.x, v.y + over + 0.12, v.z, 0.05);
    if (bridge) v.y += 0.45 * bridge * clear(v.x, v.y, v.z, v.x, v.y + 0.57, v.z, 0.05);
    // with a wall close behind it looks over the roof, not out of the boot
    const roof = w.own ? above(w.own, v.x, v.y, v.z) : 0;
    hop += (roof - hop) * ease(fresh ? 1e9 : roof > hop ? 16 : 2.5, dt);
    if (hop > 0.01) v.y += hop * clear(v.x, v.y, v.z, v.x, v.y + hop + 0.12, v.z, 0.05);
    // so far from every wall that the picture does not begin behind it
    solid.push(v.x, v.z, SKIN, v.y - 0.1, 0.2, aside, false);
    if (aside[2] && len(aside[0], aside[1]) < SKIN) ((v.x += aside[0]), (v.z += aside[1]));
    // never under the ground, and a hand above the water
    const g = solid.ground(v.x, v.z, v.y - 0.9),
      dives = w.under ?? null,
      floor = Math.max(g.y + 0.22, g.water !== null && dives === null ? g.water + 0.2 : -1e9);
    if (dives !== null && v.y > dives - 0.3) v.y = dives - 0.3; // it goes under with the diver
    if (v.y < floor) {
      // boards overhead (a landing, a porch, a bridge) are no ground to be lifted onto: it stays below them, with the player
      // (also where one looks up through the opening of a stair: what has a storey under it is a ceiling as long as the head is below)
      const storey = () => ray(px, top, pz, v.x, floor, v.z, 0) < 1 || solid.ground(v.x, v.z, level - 0.6).y < floor - 1.4;
      if (floor > level && storey()) {
        arm = Math.min(arm, room);
        v.x = px - fx * arm;
        v.y = top - fy * arm;
        v.z = pz - fz * arm;
      } else v.y = floor;
    }
  }
  v.rx = pitch + (inside ? w.tip || 0 : 0); // tip: how far what one sits in points up
  v.ry = yaw;
  // where it was pushed up the look goes on to the same point
  if (!inside) {
    const far = 14 - Math.min(1, over / 0.3) * 10, // from right above the head at what is just ahead
      tx = v.x - fx * -far,
      ty = level + (w.up || 0) * (1 - 1.6 * facing) + fy * (far - arm),
      tz = v.z - fz * -far;
    v.rx = Math.atan2(ty - v.y, len(tx - v.x, tz - v.z));
    // with little room behind the head would sink out of the lower edge: it stays in the lower third, unless the player looks up
    if (!chase) {
      const head = Math.atan2(
          level + (w.rise ? -0.45 : 0.05) - v.y,
          Math.max(0.2, (x - v.x) * Math.sin(yaw) - (z - v.z) * Math.cos(yaw)),
        ),
        most = head + v.fov * (Math.PI / 360) * (w.rise ? 0.3 : 0.62); // (a body on the ground nearer to the middle)
      // (and where the head is out of the picture however far it bends, it looks ahead and not at the bare floor)
      const bend = Math.max(0, v.rx - most),
        low = bend * cl((0.45 - pitch) / 0.3, 0, 1) * (w.rise ? 1 : cl((0.75 - bend) / 0.3, 0, 1));
      dip += (low - dip) * ease(fresh ? 1e9 : low > dip ? 14 : 6, dt);
      v.rx -= dip;
      // with the back to a wall that would be the floor before one's feet: rather the room over the shoulder, and less of the head
      if (!w.rise) v.rx = Math.max(v.rx, Math.min(pitch, 0) - 0.45);
    }
  }
  const fast = v.calm ? 0 : cl(((w.speed || 0) - (chase ? 7 : 4.5)) / (chase ? 30 : 3), 0, 1),
    fov = (w.fov || 52) + fast * (chase ? 14 : 4) + (inside && !chase ? 6 : 0);
  v.fov += (fov - v.fov) * ease(fresh ? 1e9 : 3, dt);
  v.roll += ((v.calm ? 0 : w.roll || 0) - v.roll) * ease(fresh ? 1e9 : 6, dt);
  // a knock is felt: w.shake 0..1
  if (w.shake > 0.01 && !v.calm) {
    const k = w.shake * w.shake * (inside ? 0.02 : 0.034);
    v.rx += k * (Math.sin(t * 71) + Math.sin(t * 43 + 1) * 0.6);
    v.ry += k * (Math.sin(t * 59 + 2) + Math.sin(t * 37) * 0.6);
  }
  v.at = [x, level, z];
  v.back = Math.max(0.4, len3(v.x - x, v.y - level, v.z - z));
  fresh = false;
  if (glide) {
    glide.long ??= 0.7 + 0.08 * len3(glide.x - v.x, glide.y - v.y, glide.z - v.z);
    glide.bow ??= bow(glide, v);
    const k = (glide.t += dt) / glide.long,
      s = 1 - k * k * k * (k * (k * 6 - 15) + 10), // what is left of the old place
      d = [glide.x - v.x, glide.y - v.y, glide.z - v.z];
    if (k >= 1 || v.eyes || Math.hypot(...d) > 9) glide = null;
    else {
      const h = 4 * s * (1 - s);
      v.x += d[0] * s + glide.bow[0] * h;
      v.y += d[1] * s + glide.bow[1] * h;
      v.z += d[2] * s + glide.bow[2] * h;
      v.rx += (glide.rx - v.rx) * s;
      v.ry += turn(glide.ry - v.ry) * s;
      solid.push(v.x, v.z, SKIN, v.y - 0.1, 0.2, aside, false);
      if (aside[2] && len(aside[0], aside[1]) < SKIN) ((v.x += aside[0]), (v.z += aside[1]));
    }
  }
  return v;
}
export const inner = () => ({ arm, over, side, snug, hand, bridge, perched }); // for the tools
// a sudden turn of what carries the view, or a jump of the frame of the scene
export const shift = (dx, dz) => ((view.x += dx), (view.z += dz), (view.at[0] += dx), (view.at[2] += dz));
