// Fly over the city in a tuk-tuk: the chase camera, and what ties the flight, the body and the drawing together.
//
//   enter({ auto, fresh })  take off. auto: it flies itself round the hero district until somebody steers.
//                           fresh: begin at the start of that route (the opening shot) instead of where the camera is
//   leave()                 back to the map, from wherever it is
//   steer()                 the visitor takes over      land()   come down on the nearest roof, or take off from it
//   state                   position, speed, height, mode, throttle; see js/bird/flight.js
//   flying(), current       whether it is up, and the reading for the interface
//   poseAt(f, p, yaw)       freeze it somewhere, for stills
import * as THREE from 'three';
import * as E from '../engine.js';
import * as solid from '../bird/solid.js';
import * as F from '../bird/flight.js';
import { hold, LEG } from '../bird/body.js';
import * as draw from '../bird/draw.js';
import { hooks } from '../hooks.js';
const { sin, cos, max, min, abs, exp, PI, hypot, atan2, asin } = Math,
  V3 = THREE.Vector3,
  cl = (x, a, b) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const state = F.S;
export let on = false;
export const flying = () => on;
export const settings = { calm: false, zoom: 1 };
let ctx,
  mods = null,
  hand = { x: 0, y: 0, flap: 0, dive: 0, land: false, lookX: 0, lookY: 0, idle: 0 },
  read = null; // gives the hand its orders; see Stick in controls.js
export const onChange = []; // called with 'enter', 'leave', 'steer', 'glide', 'perch', 'away', 'nowhere', 'down'
const tell = (w) => onChange.forEach((f) => f(w));
export const input = (f) => (read = f);

// ---- the camera: just behind and above, a little late in everything, like someone flying after it ----
const cam = {
  yaw: 0,
  pit: 0,
  roll: 0,
  dist: 7.6,
  room: 1,
  fov: 52,
  orbit: 0, // where the visitor, or the film, has swung it round to
  tilt: 0,
  low: 0.17, // how far above it the camera flies, as an angle
  t: 0,
  look: new V3(),
  far: 40,
  way: null, // [turn, rise]: something close behind leaves no room there, so it looks from here
  turn: 0,
  rise: 0,
  tried: 0,
};
// where else there may be room, the smallest change first: over it, then from the side, then from straight above
const WAYS = [];
for (const up of [0, 0.35, 0.7, 1]) for (const by of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) if (up || by) WAYS.push([by, up]);
WAYS.sort((a, b) => abs(a[0]) + a[1] * 0.8 - abs(b[0]) - b[1] * 0.8);
hooks.shift.push((dx, dz) => ((cam.look.x += dx), (cam.look.z += dz)));
const v = new V3(),
  w = new V3(),
  P = new V3();
function follow(dt, snap) {
  const S = F.S,
    c = E.camera,
    k = (r) => (snap ? 1 : 1 - exp(-dt * r)),
    calm = settings.calm,
    film = S.auto && S.mode === 'air';
  cam.t += dt;
  const sat = S.stand;
  // Left to itself the camera wanders round it; it comes back behind as soon as someone steers. It begins by looking to the
  // left, at the screens of Siam Square and MBK, and has swung over to the right when the way turns back towards the towers.
  const wander = film && !calm ? 0.52 * sin(cam.t * 0.085 + 2.4) + 0.22 * sin(cam.t * 0.21) : 0,
    lift = film && !calm ? 0.07 * sin(cam.t * 0.13 + 2) : 0;
  cam.orbit += wrap(hand.lookX + wander + sat * 2.4 - cam.orbit) * k(film ? 0.7 : 2.6);
  cam.tilt += (hand.lookY + lift - cam.tilt) * k(2.4);
  cam.yaw += wrap(S.yaw - cam.yaw) * k(mix(3.1, 1, sat));
  cam.pit += (S.gam * 0.72 - cam.pit) * k(2.7);
  const speed = ss(13, 34, S.v);
  const want =
    (mix(7.1, 9.4, speed) + 1.1 * S.beat * ss(20, 40, S.v) + (film ? 0.5 + 0.8 * sin(cam.t * 0.11) : 0) - sat * 0.6) *
    settings.zoom *
    (c.aspect < 0.8 ? 1.2 : 1);
  cam.dist += (want - cam.dist) * k(1.9);
  cam.low += ((film ? 0.17 : 0.22) - sat * 0.07 - cam.low) * k(1.2);
  const yaw = cam.yaw + cam.orbit,
    // low enough behind it to have the skyline in the upper third and the tuk-tuk against the city, not against the ground
    pit = cl(cam.low + cam.tilt - cam.pit * 0.9, -0.5, 1.2);
  // from there back to the camera; stop short of a wall
  P.copy(S.p);
  P.y += 0.75 + 0.1 * sat;
  const back = (by, up) => {
      const a = yaw + by,
        b = up ? min(pit + up, 1.35) : pit;
      v.set(sin(a) * cos(b), sin(b), cos(a) * cos(b));
      return cl((solid.free(P.x, P.y, P.z, v.x, v.y, v.z, cam.dist + 1.6, 0.4) - 0.4) / cam.dist, 0.25, 1);
    },
    // right behind it the tuk-tuk would be all there is to see: then over it or past it
    plain = back(0, 0);
  if (plain > (cam.way ? 0.75 : 0.5)) cam.way = null;
  else if (snap || cam.t > cam.tried + 0.12 || cam.t < cam.tried) {
    cam.tried = cam.t;
    if (!cam.way || back(...cam.way) < 0.65) {
      let best = plain + 0.15;
      cam.way = null;
      for (const o of WAYS) {
        const f = back(...o);
        if (f > best) ((best = f), (cam.way = o));
        if (f > 0.8) break;
      }
    }
  }
  cam.turn += ((cam.way?.[0] ?? 0) - cam.turn) * k(cam.way ? 6 : 2.5);
  cam.rise += ((cam.way?.[1] ?? 0) - cam.rise) * k(cam.way ? 6 : 2.5);
  const fit = back(abs(cam.turn) < 1e-3 ? 0 : cam.turn, cam.rise < 1e-3 ? 0 : cam.rise);
  cam.room += (fit - cam.room) * (fit < cam.room ? k(16) : k(cam.way ? 5 : 1.6));
  c.position.copy(P).addScaledVector(v, cam.dist * cam.room);
  // rough air shakes the hand that holds it
  if (!calm) {
    const s = (0.006 + 0.05 * S.rough + 0.03 * speed) * (1 - sat * 0.9);
    c.position.x += s * (sin(cam.t * 7.3) + sin(cam.t * 11.9 + 2)) * 0.5;
    c.position.y += s * (sin(cam.t * 8.7 + 1) + sin(cam.t * 13.1)) * 0.5;
  }
  c.position.y = max(c.position.y, solid.ground(c.position.x, c.position.z) + 0.9);
  // look past it, further ahead the faster it goes
  const ahead = mix(5, 10, speed) * (1 - sat * 0.95);
  w.copy(P).addScaledVector(v, -ahead);
  w.y += mix(1, 0.1, sat) + 0.35 * cam.pit * ahead;
  // on an upright phone the pictures of the opening cover the lower half: what flies is seen above them
  const cards = c.aspect < 0.8 && document.getElementById('go')?.classList.contains('pictures') ? 0.17 : 0;
  cam.low = (cam.low ?? cards) + (cards - (cam.low ?? cards)) * k(1.2);
  w.y -= cam.low * (ahead + cam.dist);
  cam.look.copy(w);
  c.up.set(0, 1, 0);
  c.lookAt(w);
  cam.roll += (-S.bank * (calm ? 0 : 0.42) * (1 - min(abs(cam.orbit), 1.2) * 0.6) - cam.roll) * k(3.4);
  c.rotateZ(cam.roll);
  const fov = calm ? 52 : mix(50, 50 + 20 * ss(13, 44, S.v), 1 - sat) + (sat ? -8 * sat : 0);
  cam.fov += (fov - cam.fov) * k(1.8);
  c.fov = cam.fov * (c.aspect < 0.8 ? 1.18 : 1);
}
// What the renderer needs to know: where to put its sharpest shadows and how near the nearest thing may be
function focus(C) {
  const c = E.camera.position,
    S = F.S;
  let near = max(c.y - solid.ground(c.x, c.z) - 1, 2);
  for (let i = 0; i < 8; i++) near = min(near, solid.free(c.x, c.y, c.z, cos((i * PI) / 4), 0, sin((i * PI) / 4), 60, 0.3) + 0.6);
  const d = cl(near * 6, 9, 420);
  if (d > cam.far * 1.7 || d < cam.far * 0.6) cam.far = d;
  E.camera.getWorldDirection(w);
  C.t.copy(c).addScaledVector(w, cl(cam.far, 30, 160));
  C.t.y = max(C.t.y, solid.ground(C.t.x, C.t.z));
  C.d = cam.far;
  // The lens focuses on the city around, not on the tuk-tuk, which is drawn sharp anyway: closer in when the street is close, and
  // with half the blur, because everything here is meant to be looked at.
  const L = mods?.lens;
  L?.set?.({ focus: cl(near * 4, 28, 160), dof: L.current === 'clean' ? 0 : 0.5 });
}
const refocus = () => {
  const L = mods?.lens;
  L?.focusOn?.(null);
  L?.preset?.(L.current);
};

export function enter({ auto = false, fresh = false } = {}) {
  const { C } = ctx,
    c = E.camera;
  if (!on) {
    C.stop?.();
    C.hold?.(fresh ? 0 : 1.5); // ease over from wherever the camera is now
    c.getWorldDirection(w);
    const yaw = atan2(-w.x, -w.z),
      floor = solid.ground(c.position.x, c.position.z);
    let lowest = solid.top(c.position.x, c.position.z) + 26;
    P.copy(c.position).addScaledVector(w, 9);
    // from far out over the map, start at what was being looked at
    if (c.position.y > floor + 620) {
      P.set(C.t.x + sin(yaw) * 420, 0, C.t.z + cos(yaw) * 420);
      P.y = solid.ground(P.x, P.z) + 240;
      lowest = P.y;
    }
    P.y = cl(P.y, lowest, max(lowest, floor + 620));
    F.start(P, yaw, 16, cl(asin(w.y), -0.4, 0.1));
    on = draw.bird.on = true;
    C.pilot = pilot;
  }
  F.S.auto = false;
  if (auto) F.glide(fresh);
  cam.t = 0;
  cam.yaw = F.S.yaw;
  cam.pit = F.S.gam * 0.7;
  cam.orbit = auto && fresh ? 0.3 : 0;
  cam.room = 1;
  cam.way = null;
  cam.turn = cam.rise = 0;
  hand.lookX = hand.lookY = 0;
  hold(F.S, F.S.p, F.S.q, 0);
  follow(0, true);
  tell('enter');
}
/** Begin right here instead, p: a Vector3: js/play/whistle.js has taken it up from the street */
export function from(p, yaw, v) {
  F.start(p, yaw, max(v, 12), 0.3);
  F.S.q.setFromEuler(new THREE.Euler(0, yaw + PI / 2, 0.3, 'YZX'));
  cam.yaw = yaw;
  hold(F.S, F.S.p, F.S.q, 0);
  follow(0, true);
}
export function leave() {
  if (!on) return;
  down = 0;
  const { C } = ctx,
    c = E.camera;
  on = draw.bird.on = false;
  C.pilot = null;
  C.hold?.(1.3);
  c.getWorldDirection(w);
  // carry on looking the same way, from higher up and further back, clear of the roofs
  const pit = cl(-asin(cl(w.y, -1, 1)), 0.5, 1.2),
    d = cl((c.position.y - solid.ground(c.position.x, c.position.z)) * 3.4, 340, 1400),
    yaw = atan2(-w.x, -w.z);
  C.set({ x: c.position.x - sin(yaw) * d * 0.6, z: c.position.z - cos(yaw) * d * 0.6, y: 0, d, yaw, pit });
  refocus();
  tell('leave');
}
export function steer() {
  if (!on || !F.S.auto) return;
  F.S.auto = false;
  tell('steer');
}
export function glide() {
  if (!on || F.S.auto) return;
  F.glide(false);
  tell('glide');
}
/** set by js/play/index.js: seat(matrix, steer, dt) -> true, the player's own body sits at the bars; getting off. down() -> true: it is on its way to wherever one can stand below; off() -> true: somebody has got off */
export const ways = { down: null, off: null, going: null, seat: null };
/** there is no place to land down there: js/play/index.js finds that out a few pictures later at times */
export const nowhere = () => (down > 0 || high() ? sink() : tell('nowhere'));
// Asked to land from high up it comes down by itself, looking for a place on the way. Boost, or steering up, ends that
const high = () => F.S.height > 40;
let down = 0, // seconds left for it
  ask = 0; // until it is asked again whether there is a place now
function sink() {
  if (down > 0) return;
  down = 40;
  ask = 0.5;
  tell('down');
}
const glideDown = { x: 0, y: 0, flap: 0, dive: 0 };
function sinking(dt) {
  if (F.S.mode !== 'air' || F.S.auto || hand.flap || hand.y > 0.25) return ((down = 0), hand);
  if ((down -= dt) <= 0) return (tell('nowhere'), hand);
  if ((ask -= dt) <= 0) {
    ask = 0.7;
    // (what it answers later comes through nowhere() and only means: further down)
    if (F.S.height < 240) ways.down ? ways.down() : F.land();
  }
  const h = F.S.height;
  glideDown.x = hand.x;
  glideDown.y = h > 150 ? -0.95 : h > 60 ? -0.6 : h > 25 ? -0.3 : 0;
  glideDown.dive = h > 150 ? 0.6 : 0;
  return glideDown;
}
/** Come down, or where it stands already get off; without js/play/ on the nearest roof, or leave it again */
export function land() {
  if (!on) return;
  if (F.S.auto) steer();
  if (F.S.mode === 'perch') ways.off?.() || F.takeOff();
  else if (F.S.mode === 'air' && !down && !(ways.down ? ways.down() : F.land())) nowhere();
}
export const current = { place: '', height: 0, kmh: 0 };
let mode = '';
function pilot(dt) {
  if (read) read(dt, hand);
  const S = F.S;
  if (hand.land) land();
  F.step(dt, down > 0 ? sinking(dt) : hand);
  if (S.mode !== mode) {
    if (S.mode === 'perch') tell('perch');
    else if (mode === 'perch') tell('away');
    mode = S.mode;
  }
  hold({ ...S, wind: S.rough }, S.p, S.q, dt);
  draw.bird.own(!!ways.seat?.(draw.bird.matrix, draw.bird.steer, dt));
  const low = S.mode === 'perch' ? LEG : S.height;
  draw.bird.foot.set(S.p.x, S.p.y - low, S.p.z, low - LEG);
  shade(S.p);
  follow(dt);
  focus(ctx.C);
  solid.update(S.p, S.vel);
  current.height = S.height;
  current.kmh = S.v * 3.6;
}
// Whether its shadow falls anywhere near enough to be seen
function shade(p) {
  const s = E.G.uSun.value;
  draw.bird.shade = s.y > 0.06 && E.G.uSunCol.value.y > 0.25 && solid.free(p.x, p.y, p.z, -s.x, -s.y, -s.z, 78, 0.2) < 78;
}
/** A still one: f as in js/bird/body.js, p a position, yaw a heading; dist, side and up place the camera behind it */
export function poseAt(f, p, yaw, { dist = 8.5, orbit = 0, tilt = 0, fov = 50, bank = 0, pitch = 0.04 } = {}) {
  on = draw.bird.on = true;
  F.start(p, yaw, 16, 0);
  F.S.bank = bank;
  F.step(0.0001, hand);
  F.S.p.copy(p);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-bank, yaw + PI / 2, pitch, 'YZX'));
  hold({ bank, load: 1, turn: bank, v: 20, wind: 0.2, beat: 0.4, ...f }, p, q, 0);
  const a = 0.2 + tilt,
    c = E.camera;
  v.set(sin(yaw + orbit) * cos(a), sin(a), cos(yaw + orbit) * cos(a));
  c.up.set(0, 1, 0);
  c.position.copy(p).addScaledVector(v, dist);
  c.lookAt(
    w
      .copy(p)
      .addScaledVector(v, -5)
      .setY(p.y - v.y * 5 + 1.2),
  );
  c.rotateZ(-bank * 0.42);
  c.fov = fov;
  shade(p);
  focus(ctx.C);
}
export async function init(c) {
  ctx = c;
  settings.calm = !c.still && matchMedia('(prefers-reduced-motion: reduce)').matches;
  draw.init();
  solid.init();
  ({ mods } = await import('../mods.js'));
  if (mods.rail?.line) solid.rail(mods.rail.line);
}
export function update() {
  // the state of the air, from the weather and the hour
  const n = mods?.weather?.now ?? { rain: 0, cover: 0 },
    sun = max(E.G.uSun.value.y, 0) * (1 - E.G.uNight.value);
  F.weather.gust = 0.16 + 0.5 * n.rain + 0.1 * n.cover;
  F.weather.sun = ss(0.15, 0.7, sun) * (1 - ss(0.1, 0.6, n.rain)) * (1 - 0.6 * n.cover);
}
export { solid, F as flight };
