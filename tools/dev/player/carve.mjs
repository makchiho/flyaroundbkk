// How a boat turns at full speed: node tools/dev/player/carve.mjs [jetski ...] -> km/h, degrees a second at full lock, how far it leans, seconds until it turns
import { SPECS } from '../../../js/play/vehicles-specs.js';
import { Boat } from '../../../js/play/wheels-water.js';
const world = { water: () => 0, ground: () => ({ y: -9, nx: 0, ny: 1, nz: 0, kind: 'sand', water: 0 }), wet: 0 };
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['jetski', 'speedboat', 'longtail']) {
  const b = new Boat(SPECS[id]);
  b.place(0, 0, 0, 0);
  const run = (s, I, f) => {
    for (let t = 0; t < s; t += 1 / 60) (b.step(1 / 60, { steer: 0, gas: 0, back: 0, ...I }, world), f?.(t));
  };
  run(14, { gas: 1 });
  const v0 = b.speed * 3.6;
  let was = b.body.heading, most = 0, first = null, lean = 0, sum = 0, n = 0, up = 1; // prettier-ignore
  run(4, { gas: 1, steer: 1 }, (t) => {
    let d = ((was - b.body.heading) * 180) / Math.PI;
    d = (((d + 540) % 360) - 180) * 60;
    was = b.body.heading;
    most = Math.max(most, d);
    if (first === null && d > 15) first = t;
    lean = Math.max(lean, (Math.asin(-b.body.R[7]) * 180) / Math.PI);
    up = Math.min(up, b.body.R[4]);
    if (t > 1.5) ((sum += d), n++);
  });
  const v1 = b.speed * 3.6;
  run(3, { gas: 1 });
  console.log(id, `${v0.toFixed(0)} km/h, ${(sum / n).toFixed(0)} degrees/s (most ${most.toFixed(0)}), leans ${lean.toFixed(0)}, answers after ${first?.toFixed(2)} s, then ${v1.toFixed(0)} km/h, upright ${up.toFixed(2)}, after: heading still ${(b.body.w[1] * 57).toFixed(1)}`); // prettier-ignore
}
