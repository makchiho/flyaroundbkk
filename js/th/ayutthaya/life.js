// What moves about the old temples: swifts that race round the towers when the sun is low, long-tail boats on the river. All of it hangs on the clock
// that everybody shares, so two people side by side see the same bird. Of the light it only needs how high the sun stands.
import { boat } from '../kit/town.js';
const { sin, cos, PI, hypot, atan2, max, min, floor } = Math;
const ease = (a, b, x) => ((t) => t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))));
/** height of the sun as the materials have it: -1 .. 1 */
function sun(P) {
  for (const m of P.meshes) if (m.material.uniforms.uSun) return m.material.uniforms.uSun.value.y;
  return 1;
}
// a swift, 0.45 m across: a dark sickle, its wings bent up so that a change of height is a beat of them
function swift(g) {
  g.ink('plain', 0x1c1916, { age: 0.1 });
  g.tube([[0, 0, 0.1, 0.004], [0, 0, 0.07, 0.017], [0, 0, 0, 0.022], [0, 0, -0.07, 0.012], [0, 0, -0.13, 0.003]], 5); // prettier-ignore
  g.both((g) => {
    g.quad([0.012, 0.004, -0.03], [0.012, 0.004, 0.045], [0.1, 0.05, 0.055], [0.1, 0.05, 0.005]);
    g.quad([0.1, 0.05, 0.005], [0.1, 0.05, 0.055], [0.235, 0.115, -0.055], [0.235, 0.115, -0.058]);
    g.tri?.([0.004, 0, -0.1], [0.012, 0, -0.1], [0.03, 0, -0.17]);
  });
}
/** swifts round a tower. towers: [[x, z, radius, low, high], ...]; they fly in troops of seven, most of them morning and evening, a few all day, none by night */
export function swifts(P, towers, n = 42, size = 1.25) {
  const row = (x, y, z, turn, flap) => [x, y, z, turn, [size, size * flap, size]],
    away = row(0, -60, 0, 0, 0.1),
    set = P.copies('swifts', { near: 60, close: 0, far: 420 }, swift, Array.from({ length: n }, () => away)); // prettier-ignore
  const way = (i, t) => {
    const k = floor(i / 7), j = i % 7, [X, Z, R, y0, y1] = towers[k % towers.length], dir = k % 2 ? -1 : 1, w = 0.5 + 0.07 * (k % 3), s = t - j * 0.19 - 0.1 * sin(j * 5.1), a = dir * w * s + k * 2.1; // prettier-ignore
    const r = R * (1.15 + 0.42 * sin(a * 0.37 + k) + 0.16 * sin(a * 1.7 + k * 3)) + 0.9 * sin(j * 2.4 + s * 0.7), h = 0.5 + 0.34 * sin(a * 0.61 + k * 1.3) + 0.16 * sin(a * 1.31 + k); // prettier-ignore
    return [X + r * sin(a), y0 + (y1 - y0) * h + 0.7 * sin(j * 4.1 + s * 0.9), Z + r * cos(a)];
  };
  let was = -1;
  P.tick((dt, eye, time) => {
    const t = time % 86400, y = sun(P), many = Math.round(n * (y > 0.5 ? 0.17 : ease(-0.14, -0.05, y) * (0.17 + 0.83 * ease(0.5, 0.25, y)))); // prettier-ignore
    if (hypot(eye.x - towers[0][0], eye.z - towers[0][1]) > 430) return;
    for (let i = 0; i < max(many, was); i++) {
      if (i >= many) { set.set(i, away); continue; } // prettier-ignore
      const p = way(i, t), q = way(i, t + 0.05), beat = sin(t * 0.9 + i * 1.9) > -0.1 ? sin(t * 47 + i * 2) : 0.35; // prettier-ignore
      set.set(i, row(...p, (atan2(q[0] - p[0], q[2] - p[2]) * 180) / PI, 0.15 + 0.95 * beat || 0.1));
    }
    was = many;
  });
}
// ---- the river ----
const spline = (L, f) => {
  const i = min(L.length - 2, floor(f)), t = f - i, a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(L.length - 1, i + 2)]; // prettier-ignore
  return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); // prettier-ignore
};
function sitter(g, x, y, z, shirt, hat, whole = true) {
  g.push().move(x, y, z);
  const skin = () => g.ink('plain', 0x9a6a48);
  g.ink('cloth', shirt).tube([[0, 0, 0, 0.15], [0, 0.16, -0.01, 0.145], [0, 0.34, -0.015, 0.175], [0, 0.46, -0.01, 0.15], [0, 0.52, 0, 0.07]], 9, { flat: 0.64 }); // prettier-ignore
  skin().tube([[0, 0.5, 0, 0.048], [0, 0.6, 0.01, 0.046]], 7);
  if (whole) {
    // short sleeves, hands in the lap, knees over the edge of the thwart
    g.ink('cloth', shirt).both((g) => g.tube([[0.15, 0.44, -0.01, 0.062], [0.215, 0.38, 0, 0.06], [0.225, 0.25, 0.02, 0.056]], 7)); // prettier-ignore
    skin().both((g) => g.tube([[0.222, 0.28, 0.02, 0.04], [0.22, 0.19, 0.05, 0.038], [0.12, 0.15, 0.25, 0.03], [0.07, 0.14, 0.3, 0.036]], 6)); // prettier-ignore
    g.ink('cloth', 0x3a3f4c).both((g) => g.tube([[0.08, 0.05, -0.04, 0.085], [0.11, 0.07, 0.3, 0.078], [0.115, 0.05, 0.41, 0.068], [0.115, -0.12, 0.43, 0.058], [0.115, -0.26, 0.41, 0.05]], 7)); // prettier-ignore
  }
  skin().ball(0, 0.7, 0.015, 0.08, 0.11, 0.095, 12);
  skin().ball(0, 0.69, 0.108, 0.013, 0.02, 0.016, 6);
  if (hat) g.ink('thatch', 0xc8ae74).round([[0.25, 0.72], [0.12, 0.81], [0, 0.88]], 16); // prettier-ignore
  g.ink('plain', 0x17120f).ball(0, 0.735, -0.018, 0.088, 0.093, 0.094, 12);
  g.pop();
}
const GUESTS = [[-0.28, -1.9, 0xc84a3a, 0], [0.28, -1.8, 0xe8e2d2, 1], [0.26, -0.4, 0xe0a030, 0], [-0.25, 0.9, 0x5a7a4a, 1]]; // prettier-ignore
/** a long-tail boat of 11.5 m, its bow to +z, with the man at the engine and guests [x, z, shirt, hat] on the thwarts */
export function tailboat(g, colour, guests) {
  g.lit(0); // the floodlights of the temple do not reach out here
  boat(g, 11.5, { colour });
  // boards on the ribs, above the water line: else the river would stand in the hull
  const B = [[-5, 0.4], [-3.4, 0.62], [-1.2, 0.72], [1.2, 0.7], [2.8, 0.56], [3.9, 0.36], [4.7, 0.16]]; // prettier-ignore
  g.ink('teak', 0x6e4a2e, { age: 0.6 });
  for (let i = 1; i < B.length; i++) { const [[a, p], [b, q]] = [B[i - 1], B[i]]; g.quad([-q, 0.14, b], [-p, 0.14, a], [p, 0.14, a], [q, 0.14, b]); } // prettier-ignore
  g.push().move(0, 0.35, -4.55);
  g.ink('cloth', 0x3a4a5a).both((g) => g.tube([[0.1, 0, 0, 0.075], [0.09, 0.8, 0, 0.09]], 6)); // prettier-ignore
  sitter(g, 0, 0.78, 0, 0x4a6a8a, true, false);
  g.ink('plain', 0x9a6a48).tube([[0.17, 1.24, 0, 0.05], [0.24, 0.98, -0.12, 0.045], [0.1, 0.72, -0.34, 0.035]], 5); // prettier-ignore
  g.pop();
  for (const [x, z, shirt, hat] of guests) sitter(g, x, 0.42, z, shirt, hat);
  g.ink('lamp', 0xfff0d0).ball(0, 1.76, 1.72, 0.05).ink('metal', 0x2a2c2e).tube([[0, 1.8, 1.72, 0.012], [0, 1.92, 1.72, 0.012]], 5); // under the edge of the awning
}
/** long-tail boats under way. line: [[x, z], ...] the middle of the river from one end to the other, y: height of the water; boats: [side in metres, metres a second, seconds till it comes again, seconds later, colour] */
export function longtails(P, line, y, boats) {
  const L = [[0, 0]], N = (line.length - 1) * 12; // metres along the line -> where on it
  let was = line[0], run = 0; // prettier-ignore
  for (let i = 1; i <= N; i++) {
    const p = spline(line, i / 12);
    run += hypot(p[0] - was[0], p[1] - was[1]);
    L.push([run, i / 12]);
    was = p;
  }
  const at = (d) => {
    let a = 0, b = L.length - 1; // prettier-ignore
    while (b - a > 1) ((m) => (L[m][0] > d ? (b = m) : (a = m)))((a + b) >> 1);
    return spline(line, L[a][1] + ((L[b][1] - L[a][1]) * (d - L[a][0])) / (L[b][0] - L[a][0] || 1));
  };
  boats.forEach(([side, speed, every, later, colour], i) => {
    const pose = (o, time, up) => {
      const s = ((time + later) % every) * speed, d = side > 0 ? s : run - s; // prettier-ignore
      if (s > run - 2 || s < 1) return void o.position.set(0, y - 40, 0);
      const p = at(d), q = at(max(0, min(run, d + (side > 0 ? 1 : -1)))), l = hypot(q[0] - p[0], q[1] - p[1]) || 1, f = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = Math.abs(side); // prettier-ignore
      o.position.set(p[0] - f[1] * k, y + (up ? 0.12 + 0.035 * sin(time * 2.3 + i) : 0.05), p[1] + f[0] * k);
      o.rotation.set(up ? -0.045 + 0.012 * sin(time * 1.9 + i) : 0, atan2(f[0], f[1]), up ? 0.02 * sin(time * 1.3 + i * 2) : 0, 'YXZ');
    };
    P.moves(`long-tail ${i}`, { at: [0, y, 0], far: 900 }, (g) => tailboat(g, colour, GUESTS), (o, t) => pose(o, t, true));
    // what it leaves behind on the water: the skin of the place draws it, see `sand` in skin.js
    const wake = P.moves(`wake ${i}`, { at: [0, y, 0], far: 700 }, (g) => g.ink('sand', 0xffffff).quad([-24, 0, -3], [24, 0, -3], [24, 0, -72], [-24, 0, -72]), (o, t) => {
      wake.mesh?.[1].removeFromParent(); // foam throws no shadow
      pose(o, t, false);
    }); // prettier-ignore
  });
}

/**
 * A ferry of two long-tail boats that go round for ever, always bow first, half a round apart, so that one lies at each of the two landings at the same time.
 * One can ride in them: js/th/transit/hoist.js. loop: [[x, z], ...] the closed course; the first point and point `other` are the landings.
 * stops: for these two [{ th, en, out: [x, y, z] where one steps ashore, yaw }]; trip, rest: seconds under way and at a landing.
 */
export function ferry(P, loop, other, y, { id, label, stops, colours, trip = 90, rest = 35 }) {
  const n = loop.length, L = [[0, 0]]; // prettier-ignore
  const on = (f) => { const i = floor(f), k = (d) => loop[(((i + d) % n) + n) % n]; return spline([k(-1), k(0), k(1), k(2)], 1 + f - i); }; // prettier-ignore
  let was = loop[0], run = 0, half = 0; // prettier-ignore
  for (let i = 1; i <= n * 16; i++) {
    const p = on(i / 16);
    run += hypot(p[0] - was[0], p[1] - was[1]);
    L.push([run, i / 16]);
    if (i === other * 16) half = run;
    was = p;
  }
  // metres along the course -> where that is
  const at = (d) => {
    d = ((d % run) + run) % run;
    let a = 0, b = L.length - 1; // prettier-ignore
    while (b - a > 1) ((m) => (L[m][0] > d ? (b = m) : (a = m)))((a + b) >> 1);
    return on(L[a][1] + ((L[b][1] - L[a][1]) * (d - L[a][0])) / (L[b][0] - L[a][0]));
  };
  const LAP = 2 * (trip + rest), SLOW = 14; // prettier-ignore
  // it gathers way for SLOW seconds and loses it again in as many: 0 .. 1 of the way, and how fast (1: full speed)
  const go = (t) => {
    const v = 1 / (trip - SLOW), e = min(t, trip - t), s = e < SLOW ? (v * SLOW * ((e / SLOW) ** 3 - (e / SLOW) ** 4 / 2)) : v * (e - SLOW / 2); // prettier-ignore
    return [t * 2 < trip ? s : 1 - s, ease(0, SLOW, e)];
  };
  const pose = (time, i) => {
    const t = (((time + (i * LAP) / 2) % LAP) + LAP) % LAP, k = t < LAP / 2 ? 0 : 1, u = t - (k * LAP) / 2, lies = u < rest, [s, v] = lies ? [0, 0] : go(u - rest); // prettier-ignore
    const d = k ? half + s * (run - half) : s * half, p = at(d), a = at(d - 3), b = at(d + 3); // prettier-ignore
    const r = time * 1.3 + i * 2;
    return { p: [p[0], y + 0.12 + (0.02 + 0.012 * v) * sin(r * 1.6), p[1]], turn: (atan2(a[0] - b[0], a[1] - b[1]) * 180) / PI, stop: lies ? k : -1, v, r }; // prettier-ignore
  };
  const seats = [1.84, 0.46, -0.92].flatMap((x) => [-0.36, 0.36].map((z) => ({ hip: [x, 0.42, z], f: 1, view: 1 + x * 0.1 })));
  const ride = {
    id,
    label,
    cars: colours.length,
    where: (time, i) => pose(time, i),
    cabin: { half: 5.75, side: 0.84, floor: 0.16, back: 12, open: true, sit: true, seats, walk: [[0.2, -0.3, 2.1, 0.3]] },
    stops: stops.map((s) => ({ door: 1.15, ...s })),
    t: null,
  };
  P.rides = [...(P.rides || []), ride];
  colours.forEach((colour, i) => {
    P.moves(`ferry ${i}`, { at: [0, y, 0], far: 900 }, (g) => tailboat(g, colour, i ? [[0.28, -2.3, 0xd8d4c8, 1]] : [[-0.28, -2.3, 0xb84a5a, 0], [0.28, -2.25, 0x4a7a9a, 0]]), (o, time) => {
      const q = pose(time, i);
      ride.t = time; // whoever rides in it is moved to this very moment
      o.position.set(...q.p);
      o.rotation.set(-0.022 * q.v, ((q.turn + 180) * PI) / 180, 0.012 * sin(q.r), 'YXZ');
    }); // prettier-ignore
    const wake = P.moves(`ferry wake ${i}`, { at: [0, y, 0], far: 700 }, (g) => g.ink('sand', 0xffffff).quad([-24, 0, -3], [24, 0, -3], [24, 0, -72], [-24, 0, -72]), (o, time) => {
      wake.mesh?.[1].removeFromParent(); // foam throws no shadow
      // short and narrow, for it goes slowly and round bends
      const q = pose(time, i), s = 0.12 + 0.4 * q.v; // prettier-ignore
      const back = 4.6 * (1 - s) + 0.6, a = (q.turn * PI) / 180; // so that it begins behind the stern, however small it is
      o.position.set(q.p[0] + sin(a) * back, q.v < 0.25 ? y - 40 : y + 0.05, q.p[2] + cos(a) * back);
      o.rotation.set(0, ((q.turn + 180) * PI) / 180, 0);
      o.scale.set(s, 1, s);
    }); // prettier-ignore
  });
  return ride;
}
