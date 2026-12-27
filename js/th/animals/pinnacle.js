// Rocks that come up out of deep water: towers with steep walls and ledges on a bed of sand, as one sum for the land, the feet, the fish and the
// corals (`relief` in js/th/pads.js). js/th/sail-rock and js/th/richelieu say where their towers stand. No three.js.
// The sand sinks away all round, into the blue.
//   pinnacle({ box, floor, towers: [[x, z, half length, half width, turn, top]], slots: [[x0, z0, x1, z1, half width, bottom]] })
// Metres; x east, z south, heights over the sea.
import { noise, smooth, clamp } from '../../land/noise.js';
import { dice } from '../../play/online/clock.js';
const { hypot, min, max, exp, sin, cos, PI } = Math;
const EDGE = 60; // metres over which the bed meets the sea floor of the map
export function pinnacle({ box, floor, steep = 3.4, towers, slots = [], seed = 1 }) {
  // no tower is one plain cone: lower shoulders lean on it, three to a large one, and a small crown stands on top of the ones under water
  const grown = towers.flatMap(([x, z, a, b, turn, top], i) => {
    const m = min(a, b),
      L = [[x, z, a, b, turn, top]];
    if (m < 5 || top > 5) return L;
    for (let q = 0; q < 3; q++) {
      const w = q * 2.1 + 6.28 * dice(seed, i, q),
        s = 0.34 + 0.2 * dice(seed, i, q + 10);
      L.push([
        x + cos(w) * a * 0.86,
        z + sin(w) * b * 0.86,
        a * s,
        b * s,
        turn + 40 * q,
        top - 2.5 - 2.6 * q - 3 * dice(seed, i, q + 20),
      ]);
    }
    if (top < -2.5) {
      const w = 6.28 * dice(seed, i, 30);
      L[0][5] -= 0.24 * m; // the crown keeps the height, the tower under it steps back
      L.push([x + cos(w) * a * 0.3, z + sin(w) * b * 0.3, a * 0.46, b * 0.4, turn + 25, min(-1.3, top + 0.06 * m)]);
    }
    return L;
  });
  const T = grown.map(([x, z, a, b, turn, top]) => ({
    x,
    z,
    a,
    b,
    m: min(a, b),
    top,
    c: cos((turn * PI) / 180),
    s: sin((turn * PI) / 180),
  }));
  // how far outside the nearest tower, and how high its rock stands there
  const spot = { d: 0, y: 0 };
  function rock(x, z, fine) {
    const wild =
      3.2 * noise(x / 12, z / 12, seed) +
      1.7 * noise(x / 4.6, z / 4.6, seed + 1) +
      0.55 * noise(x / 1.9, z / 1.9, seed + 2) +
      (fine ? 0.12 * noise(x / 0.7, z / 0.7, seed + 3) : 0);
    spot.d = 1e9;
    spot.y = -1e9;
    for (const t of T) {
      const u = (x - t.x) * t.c + (z - t.z) * t.s,
        v = (z - t.z) * t.c - (x - t.x) * t.s,
        r = hypot(u / t.a, v / t.b),
        d = (r - 1) * t.m + wild * min(1, t.m / 9);
      if (d - t.m > (t.top - floor) / steep + 6) continue;
      // a dome, a shoulder that rolls over, then the wall, steeper the further down
      const y = t.top - max(3, 0.62 * t.m) * clamp(1 + d / t.m) ** 2.2 - steep * (max(0, d + 1.5) ** 2 / (max(0, d + 1.5) + 2.5));
      spot.d = min(spot.d, d);
      spot.y = max(spot.y, y);
    }
    if (spot.y > -1e8) spot.y += 1.1 * noise(x / 6.5, z / 6.5, seed + 10) * smooth(2, -3, spot.y); // lumps on the domes
    // ledges, not quite level, one every six metres or so
    if (spot.y > -1e8) spot.y += 0.75 * sin(spot.y * 1.05 + 2.2 * noise(x / 17, z / 17, seed + 4)) * smooth(1.5, -1.5, spot.y);
    return spot;
  }
  function height(x, z, fine = true) {
    const { d, y } = rock(x, z, fine);
    let h = max(
      y,
      floor -
        26 * smooth(70, 210, hypot(x, z)) * (1 - smooth(250, 430, hypot(x, z))) +
        1.3 * noise(x / 38, z / 38, seed + 5) +
        0.1 * noise(x / 6, z / 6, seed + 6) +
        5 * exp(-max(0, d) / 9),
    );
    for (const [x0, z0, x1, z1, w, bottom] of slots) {
      const u = x1 - x0,
        v = z1 - z0,
        t = clamp(((x - x0) * u + (z - z0) * v) / (u * u + v * v)),
        e = hypot(x - x0 - u * t, z - z0 - v * t) + 0.35 * noise(x / 2.3, z / 2.3, seed + 7);
      h = min(h, bottom + 11 * max(0, e - w) + 0.3 * noise(x / 1.7, z / 1.7, seed + 8));
    }
    return h;
  }
  const kind = (x, z) => (rock(x, z, false).y > floor + 1.5 ? 13 : 8);
  return {
    box,
    height,
    kind,
    part: (x, z) => smooth(0, EDGE, min(x - box[0], z - box[1], box[2] - x, box[3] - z)),
    water: () => 0,
    shoulder: () => 0,
    sand: (x, z) => +(kind(x, z) === 8),
    tint(x, z) {
      const g = 0.9 + 0.2 * noise(x / 9, z / 9, seed + 9);
      return (kind(x, z) === 13 ? [150, 136, 118] : [214, 200, 172]).map((c) => c * g);
    },
  };
}
