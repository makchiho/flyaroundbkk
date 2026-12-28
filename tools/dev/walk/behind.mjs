// Standing with something low at one's back, a car, a tuk-tuk, a stall, a wall: how far back and how high does the camera stand, and does it move
// smoothly when one turns there or walks off?   node tools/dev/walk/behind.mjs
import * as solid from '../../../js/play/solid.js';
import { view, cut, follow, inner } from '../../../js/play/camera.js';
const X = 50000,
  dt = 1 / 60,
  { sin, cos, PI } = Math,
  things = { 'car 1.45': 1.45, 'tuk-tuk 1.95': 1.95, 'van 2.1': 2.1, 'truck 2.8': 2.8, 'wall 6': 6 };
solid.add('stage', {
  x: X,
  y: 0,
  z: X,
  boxes: [0, 0, 0, 400, 400, -1, 0, ...Object.values(things).flatMap((h, k) => [k * 30, 1.45, 0, 0.9, 1, 0, h])],
});
solid.load(X + 60, X, 300);
const f = (v) => v.toFixed(2);
for (const [k, name] of Object.keys(things).entries()) {
  let x = X + k * 30, z = X, yaw = 0, speed = 0, worst = 0, last; // prettier-ignore
  const go = (sec, look = 0, v = 0) => {
      for (let t = 0; t < sec; t += dt) {
        speed = v;
        x += sin(view.yaw) * v * dt;
        z -= cos(view.yaw) * v * dt;
        follow(
          dt,
          { at: [x, 1.42, z], yaw: view.yaw, speed, back: 2.9, up: 0.28, side: 0.42, fov: 54, view: 'over' },
          [look * dt, 0],
          'touch',
        );
        const now = [view.x - x, view.y, view.z - z];
        if (last) worst = Math.max(worst, Math.hypot(...now.map((q, i) => q - last[i])));
        last = now;
      }
    },
    say = () =>
      `${f(Math.hypot(view.x - x, view.z - z))} m back, ${f(view.y)} m up, looks ${((view.rx * 180) / PI).toFixed(0)}°, ${solid.ray(x, 1.57, z, view.x, view.y, view.z) === 1 ? 'sees the head' : 'HIDDEN'}`;
  cut(yaw);
  go(2);
  const a = say();
  worst = 0;
  go(3, (2 * PI) / 3);
  const b = f(worst);
  worst = 0;
  go(2, 0, 3);
  console.log(`${name}: ${a}; turning once worst ${b} m a frame, walking off ${f(worst)}; perched ${f(inner().perched ?? 0)}`);
}
// a bite: round to the side within a second and a half, and back again
{
  const x = X, z = X + 60; // prettier-ignore
  let show = 1.35, all = ''; // prettier-ignore
  cut(0);
  for (let t = 0; t < 7; t += dt) {
    if (t > 4) show = undefined;
    follow(
      dt,
      { at: [x, 1.42, z], yaw: 0, speed: t < 0.3 ? 1 : 0, back: 2.9, up: 0.28, side: 0.42, fov: 54, view: 'over', show },
      [0, 0],
      'touch',
    );
    if (Math.floor(t) !== Math.floor(t + dt)) all += ` ${((view.yaw * 180) / PI).toFixed(0)}°`;
  }
  console.log('a bite, by the second:' + all);
}
