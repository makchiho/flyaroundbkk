// node tools/test/crash.mjs [-v]: 200 crashes of every two-wheeler into walls, 20 to 90 km/h, thin parapets to thick houses, at every angle:
// nobody ever comes out on the far side, and whoever gets up stands clear of the wall on the side they came from
import { Rig } from '../../js/play/wheels.js';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { Wall, Box } from '../../js/play/shapes.js';
const loud = process.argv.includes('-v');
let seed = 11;
const dice = (a = 0, b = 1) => ((seed = (seed * 16807) % 2147483647), a + ((b - a) * seed) / 2147483647);
Math.random = () => dice();
const world = (shapes) => ({
  wet: 0,
  // on top of a wall one can lie, as in js/play/solid.js
  ground(x, z, y = 0) {
    let best = 0;
    for (const s of shapes) {
      const t = s.top?.(x, z, y);
      if (Number.isFinite(t) && t > best && t <= y) best = t;
    }
    return { y: best, nx: 0, ny: 1, nz: 0, kind: 'asphalt' };
  },
  push(x, z, r, y, h, out) {
    const P = { x, z };
    let hits = 0;
    for (let k = 0; k < 5; k++) {
      let any = false;
      for (const s of shapes) if (s.out(P, r, y, h)) ((any = true), hits++);
      if (!any) break;
    }
    out[0] = P.x - x;
    out[1] = P.z - z;
    out[2] = hits;
    return out;
  },
});
let bad = 0;
for (const id of ['scooter', 'motorbike', 'moped', 'bicycle'].filter((q) => SPECS[q])) {
  const S = SPECS[id];
  let far = 0,
    close = 0,
    jump = 0,
    lies = 0,
    falls = 0;
  for (let n = 0; n < 200; n++) {
    const thick = [0.1, 0.15, 0.2, 0.3, 0.5, 1, 8][n % 7],
      high = [0.8, 1, 1.2, 3][(n >> 1) % 4],
      kmh = dice(20, 90),
      slant = dice(-1.35, 1.35), // 0: straight at it
      w = 20, // its near face
      shapes = [
        thick < 1
          ? new Wall(w + thick / 2, -300, w + thick / 2, 300, -1, high, -1, high, thick / 2)
          : new Box(w + thick / 2, 0, 0, thick / 2, 300, -1, high, 'concrete', 0, 0, 0),
      ],
      W = world(shapes),
      r = new Rig(S);
    r.assist = n & 1;
    r.place(w - 6, 0.02, 0, slant);
    const v = kmh / 3.6;
    r.body.v[0] = r.body.R[0] * v;
    r.body.v[2] = r.body.R[2] * v;
    let was = [...r.body.p],
      past = false,
      fell = false;
    for (let t = 0; t < 9; t += 1 / 60) {
      r.step(1 / 60, { steer: t < 1.5 ? dice(-0.3, 0.3) : 0, gas: t < 0.8 ? 0.5 : 0, back: 0, brake: false, kind: 'keys' }, W);
      const p = r.body.p;
      past ||= p[0] > w;
      fell ||= r.down;
      if (Math.hypot(p[0] - was[0], p[2] - was[2]) > v / 60 + 0.6) jump++;
      was = [...p];
    }
    falls += fell;
    if (past || r.body.p[0] > w)
      (far++,
        loud && console.log(id, 'through', { thick, high, kmh: kmh | 0, slant: slant.toFixed(2), x: r.body.p[0].toFixed(2) }));
    else if (fell && w - r.body.p[0] < 0.45 + S.size[1] / 2)
      (close++,
        loud &&
          console.log(id, 'at the wall', {
            thick,
            high,
            kmh: kmh | 0,
            slant: slant.toFixed(2),
            left: (w - r.body.p[0]).toFixed(2),
          }));
    if (r.down || r.body.R[4] < 0.7) lies++;
  }
  console.log(
    `${id}: 200 crashes, ${falls} falls, ${far} through the wall, ${close} got up closer than half a metre, ${lies} still lying, ${jump} jumps`,
  );
  bad += far + close + lies + jump;
}
if (bad) throw new Error('crash: ' + bad + ' faults');
console.log('crash ok');
