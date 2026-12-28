// A thumb that holds the stick a little beside straight ahead: how far does the way bend within SECONDS? Free ground, the camera as on a phone.
//   node tools/dev/walk/bend.mjs
import { view, cut, follow } from '../../../js/play/camera.js';
const { sin, cos, PI } = Math,
  dt = 1 / 60,
  turned = (deg, sec) => {
    const b = { x: 0, z: 0, yaw: 0 };
    cut(0);
    for (let t = 0; t < sec; t += dt) {
      b.yaw = view.yaw + (deg * PI) / 180;
      b.x += sin(b.yaw) * 3 * dt;
      b.z -= cos(b.yaw) * 3 * dt;
      follow(dt, { at: [b.x, 1.5, b.z], yaw: b.yaw, speed: 3, back: 3.2, up: 0.3, side: 0.4 }, [0, 0], 'touch');
    }
    return (view.yaw * 180) / PI;
  };
for (const deg of [5, 10, 17, 25, 35, 50, 70, 90, 135, 170])
  console.log(
    `${String(deg).padStart(3)}° beside: ${[2, 5, 10].map((s) => `${turned(deg, s).toFixed(0)}° after ${s} s`).join(', ')}`,
  );
