// A real vehicle of the garage with the person at its wheel, for pictures: await shot({ ride: 'tuktuk', speed, steer, g, seat, enter, yaw })
// The hands and feet are found as in js/play/drive.js, for a vehicle that stands on the slab and is only turned over, never driven.
import * as THREE from 'three';
import { make } from '../garage/index.js';
import { SPECS } from '../vehicles-specs.js';
import { ajar } from './getin.js';
import { cos, sin, PI, ss } from './maths.js';

let now = null;
export function away() {
  now?.car.done();
  now = null;
}
/** o: { ride, steer -1..1, speed, g, lean, where } -> { ride } as js/play/drive.js hands it to hero.sit() */
export function stage(o) {
  const S = SPECS[o.ride];
  if (now?.id !== o.ride) {
    away();
    now = { id: o.ride, car: make(o.ride, { seed: 0.37 }) };
  }
  const { car } = now,
    v = o.speed ?? 0,
    steer = (o.steer ?? 0) * (S.lock || 0.6) * 0.5,
    matrix = new THREE.Matrix4().makeRotationX(o.lean ?? 0);
  matrix.setPosition(0, S.water ? 0.35 : 0, 0);
  if (o.where) matrix.premultiply(o.where); // somewhere in the country: tools/dev/hero/city.js
  const grips = [[0, 0, 0], [0, 0, 0]], gripDir = [[0, 1, 0], [0, 1, 0]]; // prettier-ignore
  let bars = steer;
  car.show(true);
  const pose = () =>
    car.pose({ matrix: matrix.elements, wheels: S.wheels?.map((w) => ({ up: 0, steer: w.steer ? steer : 0, turn: v })) || [], bars, tail: S.water ? -steer * 0.5 : undefined, doors: o.doors ?? (o.way !== undefined ? [o.side < 0 ? 0 : ajar(o.way), o.side < 0 ? ajar(o.way) : 0] : [0, 0]), kmh: v * 3.6, revs: 0.4, gear: 1, wipe: -1, crank: o.crank ?? 0.6, flags: 0, view: 'chase', fast: v }); // prettier-ignore
  if (S.bars?.r) {
    bars = (steer / (S.lock || 0.6)) * 7.4;
    const { at, tilt, r: R } = S.bars,
      up = [sin(tilt), cos(tilt), 0];
    [PI - 0.18, 0.18].forEach((base, n) => {
      const a = base - (bars - 2.5 * Math.round(bars / 2.5)) * 0.9,
        to = n ? 1 : -1;
      grips[n] = [at[0] + up[0] * sin(a) * R, at[1] + up[1] * sin(a) * R, at[2] + cos(a) * R];
      gripDir[n] = [to * up[0] * cos(a), to * up[1] * cos(a), -to * sin(a)];
    });
  }
  pose();
  if (S.tiller) for (const n of [0, 1]) (car.bar(S.tiller[n], grips[n]), (gripDir[n] = [0.95, 0.05, 0]));
  else if (S.bars && !S.bars.r) {
    const { at, w } = S.bars;
    for (const n of [0, 1]) {
      const z = n ? w : -w,
        q = car.bar([at[0], at[1], z * 0.8], [0, 0, 0]);
      car.bar([at[0], at[1], z], grips[n]);
      gripDir[n] = q.map((e, k) => (e - grips[n][k]) / (w * 0.2));
    }
  }
  let pedals;
  if (S.cranks) {
    const { at, r: R, z } = S.cranks,
      c = cos(o.crank ?? 0.6) * R,
      s = -sin(o.crank ?? 0.6) * R;
    pedals = [[at[0] - c, at[1] - s + 0.015, -z], [at[0] + c, at[1] + s + 0.015, z]]; // prettier-ignore
  } else if (S.feet) {
    const k = S.two ? 1 - ss(0.4, 1.8, v) : 0,
      [L, R] = S.feet;
    pedals = [[L[0] - 0.12 * k, L[1] + (0.03 - L[1]) * k, L[2] - 0.13 * k], R];
  } else {
    const [x, h, z] = S.seats[0].hip,
      y = h - S.well;
    pedals = [[x + 0.74, y + 0.09, z - 0.2], [x + 0.78, y + 0.12, z + 0.12]]; // prettier-ignore
  }
  return {
    S,
    matrix,
    speed: v,
    g: o.g ?? [0, 0, 0],
    way: o.way ?? 1,
    hinge: car.hinge,
    door: [S.door[0], 0, S.door[1] * (o.side ?? 1)],
    side: o.side ?? 1,
    seat: S.seats[0],
    seats: S.seats,
    grips,
    gripDir,
    pedals,
    look: [0, 0],
    steer,
  };
}
