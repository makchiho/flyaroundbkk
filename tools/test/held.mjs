// Does anything hold a car that drives on? Thin posts everywhere beside and under its middle, met at speed. node tools/test/held.mjs
import { Rig } from "../../js/play/wheels.js";
import { SPECS } from "../../js/play/vehicles-specs.js";
const { hypot, sin, cos } = Math;
for (const id of ["sedan", "pickup", "sports", "bus", "scooter"]) {
  let worst = 0,
    held = 0,
    runs = 0,
    tell = "";
  for (let k = 0; k < 400; k++) {
    const q = (n) => (((sin(k * 12.9 + n * 78.2) * 43758.5) % 1) + 1) % 1,
      posts = [
        [6 + q(1) * 3, (q(2) - 0.5) * 2.4, 0.03 + q(3) * 0.12],
        [9 + q(4) * 3, (q(5) - 0.5) * 2.4, 0.03 + q(6) * 0.12],
      ],
      world = {
        wet: 0,
        ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind: "asphalt" }),
        push(x, z, r, y, h, out) {
          out[0] = out[1] = 0;
          for (const [px, pz, w] of posts) {
            const dx = x + out[0] - px,
              dz = z + out[1] - pz,
              l = hypot(dx, dz) || 1e-6;
            if (l < r + w)
              ((out[0] += (dx / l) * (r + w - l)),
                (out[1] += (dz / l) * (r + w - l)));
          }
          return out;
        },
      },
      r = new Rig(SPECS[id]),
      b = r.body,
      a = (q(7) - 0.5) * 0.5;
    r.place(0, 0, 0, a);
    b.v[0] = cos(a) * 23;
    b.v[2] = -sin(a) * 23;
    runs++;
    let still = 0,
      most = 0;
    for (let t = 0; t < 1.5; t += 1 / 60) {
      const [x, , z] = b.p;
      r.step(1 / 60, { steer: 0, gas: 1, back: 0, kind: "keys" }, world);
      const v = hypot(b.v[0], b.v[2]),
        d = hypot(b.p[0] - x, b.p[2] - z);
      still = v > 5 && d < (v / 60) * 0.25 ? still + 1 : 0;
      most = Math.max(most, still);
    }
    if (most > 6) held++;
    if (most > worst) ((worst = most), (tell = `run ${k}`));
  }
  console.log(
    `${id}: held fast at speed in ${held} of ${runs} runs, the longest ${(worst / 60).toFixed(2)} s (${tell})`,
  );
  if (held) process.exitCode = 1;
}
if (!process.exitCode) console.log("held ok");
