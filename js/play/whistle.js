// The flying tuk-tuk while nobody sits in it. It waits where you stepped out, comes down the street when you whistle, and takes you up
// again. index.js calls it: on foot, play.enter('fly') whistles, and being in the air only begins once you sit in it.
//   stay(p, yaw)   it stands there now, p as in js/bird/flight.js     come(x, z, y)  -> false when there is no room to land
//   away(p, yaw)   it flies off without anybody
//   board(gone)    you sit down, it rises; then gone(p, yaw, speed)   drop()         it has gone
//   update(dt, me), at() -> null or { x, y, z, yaw, state }
import { Vector3, Quaternion, Matrix4 } from 'three';
import * as E from '../engine.js';
import { hold, LEG } from '../bird/body.js';
import { bird } from '../bird/draw.js';
import { hooks } from '../hooks.js';
import * as solid from './solid.js';
import { landing, free, back, up } from './landing.js';
const { sin, cos, max, min, hypot, PI } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  COMES = 4.2, // seconds
  GOES = 2.6;
let it = null; // { x, y, z: on the ground below it, yaw, way: heading it leaves by, state: 'comes' 'stands' 'goes', t, gone }
const P = new Vector3(),
  was = new Vector3(),
  Q = new Quaternion(),
  M = new Matrix4(),
  [A, B, C] = [new Vector3(), new Vector3(), new Vector3()];
// yaw here as for everything on foot: 0 north, clockwise
function place(x, y, z, yaw, pitch, bank, f, dt) {
  A.set(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch));
  C.set(cos(yaw), 0, sin(yaw));
  B.crossVectors(C, A);
  C.multiplyScalar(cos(bank)).addScaledVector(B, -sin(bank)).normalize();
  B.crossVectors(C, A);
  Q.setFromRotationMatrix(M.makeBasis(A, B, C));
  P.set(x, y, z);
  hold(f, P, Q, dt);
  const g = solid.ground(x, z, y),
    low = max(LEG, y - g.y),
    s = E.G.uSun.value;
  bird.foot.set(x, y - low, z, low - LEG);
  bird.shade = s.y > 0.06 && E.G.uSunCol.value.y > 0.25 && solid.ray(x, y, z, x + s.x * 78, y + s.y * 78, z + s.z * 78) === 1;
}
export const at = () => it;
// where one stands to get in: on its left or its right, whichever is free
export function door() {
  for (const s of [-1, 1]) {
    const x = it.x + cos(it.yaw) * 1.15 * s,
      z = it.z + sin(it.yaw) * 1.15 * s;
    if (!solid.push(x, z, 0.3, it.y + 0.5, 1.2, [0, 0, 0], 'flying')[2]) return [x, it.y, z, it.yaw - (s * PI) / 2];
  }
  return [it.x - cos(it.yaw) * 1.15, it.y, it.z - sin(it.yaw) * 1.15, it.yaw + PI / 2];
}
export function stay(p, yaw) {
  it = { x: p.x, y: p.y - LEG, z: p.z, yaw: -yaw, state: 'stands', t: 9 };
  bird.on = true;
  place(it.x, it.y + LEG, it.z, it.yaw, 0, 0, { stand: 1, v: 0 }, 0);
}
/** somebody has jumped out of it over water: it flies off by itself */
export function away(p, yaw) {
  it = { x: p.x, y: p.y - LEG, z: p.z, yaw: -yaw, state: 'goes', t: 0, turn: 0, gone: () => (bird.on = false) };
  bird.on = true;
  place(it.x, it.y + LEG, it.z, it.yaw, 0, 0, { stand: 0, v: 0, beat: 0.8 }, 0);
}
export function come(x, z, y) {
  const p = landing(x, z, y);
  if (!p) return false;
  it = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, state: 'comes', t: -0.6 };
  return true;
}
export function board(gone) {
  // it leaves by the freer side
  const ahead = free(it.x, it.y, it.z, it.yaw, 1),
    behind = free(it.x, it.y, it.z, it.yaw);
  Object.assign(it, { state: 'goes', t: 0, gone, turn: behind > ahead + 5 ? PI : 0 });
}
export function drop(flying) {
  if (it && !flying) bird.on = false; // else it is js/mod/bird.js that draws it now
  it = null;
}
// for solid.js: nobody walks through it
export function box(out) {
  if (it?.state === 'stands')
    out.push({ x: it.x, z: it.z, y0: it.y, y1: it.y + 1.85, yaw: PI / 2 - it.yaw, hl: 1.55, hw: 0.78, id: 'flying' });
}
export function update(dt, me) {
  if (!it) return;
  it.t += dt;
  const { state, t } = it;
  was.copy(P);
  if (state === 'comes') {
    if (t < 0) return;
    const k = min(1, t / COMES),
      b = back(k),
      first = !bird.on;
    bird.on = true;
    const sway = sin(k * 5) * 5 * (1 - k) ** 1.4,
      stand = ss(0.86, 1, k),
      f = { beat: 0.35 + 0.5 * ss(0.5, 0.9, k) * (1 - stand), flare: ss(0.35, 0.8, k) * (1 - stand), stand, slow: ss(0.3, 0.9, k), v: (1 - k) * 30, turn: 0, wind: 0.2 }; // prettier-ignore
    place(
      it.x - sin(it.yaw) * b + cos(it.yaw) * sway,
      it.y + LEG + up(k),
      it.z + cos(it.yaw) * b + sin(it.yaw) * sway,
      it.yaw,
      0.24 * f.flare - 0.2 * (1 - k),
      cos(k * 5) * 0.3 * (1 - k),
      f,
      first ? 0 : dt,
    );
    if (k === 1) ((it.state = 'stands'), (it.t = 0));
  } else if (state === 'stands') {
    place(it.x, it.y + LEG, it.z, it.yaw, 0, 0, { stand: 1, v: 0 }, dt);
    // left behind, it goes home by itself
    if (me && hypot(me.x - it.x, me.z - it.z) > 260) drop();
  } else {
    const k = min(1, t / GOES),
      yaw = it.yaw + it.turn * ss(0.05, 0.5, k),
      h = 30 * k ** 1.7,
      f = 44 * k ** 2.4 * (it.turn ? -1 : 1);
    place(
      it.x + sin(it.yaw) * f,
      it.y + LEG + h,
      it.z - cos(it.yaw) * f,
      yaw,
      0.34 * ss(0, 0.4, k),
      0,
      { beat: 0.9, stand: 1 - ss(0, 0.25, k), v: 26 * k, wind: 0.2 },
      dt,
    );
    if (k === 1) {
      const { gone } = it;
      it = null;
      gone(P, -yaw, dt ? min(26, P.distanceTo(was) / dt) : 16);
    }
  }
}
/** where the picture looks while it takes you up */
export const seat = () => P;
hooks.shift.push((dx, dz) => {
  if (it) ((it.x += dx), (it.z += dz));
  P.x += dx;
  P.z += dz;
});
