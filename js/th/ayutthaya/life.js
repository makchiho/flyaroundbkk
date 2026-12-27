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
const BENCHES = [1.84, 0.46, -0.92, -2.3], TOP = 0.56, BOARDS = 0.14; // of a long-tail boat: benches along it, their tops and the boards over its keel
// posts of its awning: between the benches and before the first, never beside an eye that looks at the bank
const POSTS = [2.8, -0.23, -3.3], EAVES = [2.95, -3.5]; // prettier-ignore
// the awning on its posts, the engine with its long shaft and the ribbons at the bow, as the long-tail of kit/town.js has them
function rig(g, l, colour) {
  const w = l * 0.145, dep = l * 0.055, y = dep + 1.15, bow = dep * 0.55 + l * 0.17 * (0.385 / 0.4) ** 2; // prettier-ignore
  g.ink('steel').both((g) => { for (const z of POSTS) g.tube([[w * 0.44, dep * 0.5, z, 0.018], [w * 0.5, y - 0.02, z, 0.018]], 5); }); // prettier-ignore
  g.ink('cloth', colour).sheet((u, v) => { const a = (u - 0.5) * 2.2; return [sin(a) * w * 0.62, y - 0.25 + cos(a) * 0.38, EAVES[0] + (EAVES[1] - EAVES[0]) * v]; }, 6, 2); // prettier-ignore
  g.ink('metal', 0x7a8084).box(0, dep * 0.6 + 0.1, -l * 0.43, 0.42, 0.4, 0.6, { under: true }).ink('steel').tube([[0, dep * 0.6 + 0.35, -l * 0.46, 0.035], [0, -0.35, -l * 0.46 - 3.2, 0.03]], 6); // prettier-ignore
  [0xe0457a, 0xf0c030, 0x3a9a5a].forEach((c, i) => g.ink('cloth', c, { p: 0.3 }).tube([[0, bow - 0.1 - i * 0.12, l * 0.49 - i * 0.05, 0.09 - i * 0.01], [0.05, bow - 0.5 - i * 0.12, l * 0.49 + 0.1, 0.05], [0, bow - 0.85 - i * 0.1, l * 0.49 + 0.06, 0.02]], 6)); // prettier-ignore
}
/** a long-tail boat of 11.5 m, its bow to +z, without the people in it: those come from aboard.js */
function tailboat(g, colour) {
  g.lit(0); // the floodlights of the temple do not reach out here
  boat(g, 11.5, { kind: 'hull', colour });
  rig(g, 11.5, colour);
  // boards on the ribs, above the water line: else the river would stand in the hull
  const B = [[-5, 0.4], [-3.4, 0.62], [-1.2, 0.72], [1.2, 0.7], [2.8, 0.56], [3.9, 0.36], [4.7, 0.16]]; // prettier-ignore
  g.ink('teak', 0x6e4a2e, { age: 0.6 });
  for (let i = 1; i < B.length; i++) { const [[a, p], [b, q]] = [B[i - 1], B[i]]; g.quad([-q, BOARDS, b], [-p, BOARDS, a], [p, BOARDS, a], [q, BOARDS, b]); } // prettier-ignore
  // benches for two with a low back
  g.ink('teak', 0x8a5c36, { age: 0.35 });
  for (const z of BENCHES) {
    g.box(0, TOP - 0.05, z - 0.04, 1.2, 0.05, 0.42, { under: true }).box(0, TOP + 0.22, z - 0.29, 1.2, 0.16, 0.03, { under: true });
    if (g.fine) for (const s of [-0.54, 0.54]) g.box(s, BOARDS, z + 0.12, 0.05, TOP - 0.05 - BOARDS, 0.05).box(s, BOARDS, z - 0.27, 0.05, TOP + 0.36 - BOARDS, 0.05); // prettier-ignore
  }
  g.ink('lamp', 0xfff0d0).ball(0, 1.76, 1.72, 0.05).ink('metal', 0x2a2c2e).tube([[0, 1.8, 1.72, 0.012], [0, 1.92, 1.72, 0.012]], 5); // under the edge of the awning
}
// the one at the engine, and guests on bench b (0 in front), side -1 or 1
const boatman = { at: [0.05, BOARDS, -4.15], role: 'boatman', stands: true };
const guest = (b, side, role, base) => ({ at: [side * 0.3, BOARDS, BENCHES[b] + 0.02], role, base });
/** puts the people into boats: what longtails() and ferry() give back */
export function crew(P, boats) {
  if (globalThis.process?.versions?.node) return; // the tests of a single place have no world with people
  P.here(() => void import('./aboard.js').then((m) => P.state !== 'gone' && !P.rough && m.board(P, boats)).catch((e) => console.error('boats', e.message)));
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
  return boats.map(([side, speed, every, later, colour], i) => {
    const pose = (time) => {
      const s = ((((time + later) % every) + every) % every) * speed, d = side > 0 ? s : run - s; // prettier-ignore
      if (s > run - 2 || s < 1) return { p: [0, y - 40, 0], turn: 0 };
      const p = at(d), q = at(max(0, min(run, d + (side > 0 ? 1 : -1)))), l = hypot(q[0] - p[0], q[1] - p[1]) || 1, f = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = Math.abs(side); // prettier-ignore
      return { p: [p[0] - f[1] * k, y + 0.12 + 0.035 * sin(time * 2.3 + i), p[1] + f[0] * k], turn: (atan2(f[0], f[1]) * 180) / PI };
    };
    P.moves(`long-tail ${i}`, { at: [0, y, 0], far: 900 }, (g) => tailboat(g, colour), (o, t) => {
      const { p, turn } = pose(t);
      o.position.set(...p);
      o.rotation.set(-0.03 + 0.008 * sin(t * 1.9 + i), (turn * PI) / 180, 0.015 * sin(t * 1.3 + i * 2), 'YXZ');
    }); // prettier-ignore
    // what it leaves behind on the water: the skin of the place draws it, see `sand` in skin.js
    const wake = P.moves(`wake ${i}`, { at: [0, y, 0], far: 700 }, (g) => g.ink('sand', 0xffffff).quad([-24, 0, -3], [24, 0, -3], [24, 0, -72], [-24, 0, -72]), (o, t) => {
      wake.mesh?.[1].removeFromParent(); // foam throws no shadow
      const { p, turn } = pose(t);
      o.position.set(p[0], p[1] < y - 20 ? y - 40 : y + 0.05, p[2]);
      o.rotation.set(0, (turn * PI) / 180, 0);
    }); // prettier-ignore
    const roles = i ? [[0, -1, 'tourist', 'photo'], [0, 1, 'tourist'], [2, 1, 'walker']] : [[0, 1, 'walker'], [1, -1, 'tourist'], [1, 1, 'tourist', 'phone'], [3, -1, 'market']]; // prettier-ignore
    return { key: `long-tail ${i}`, pose, crew: [boatman, ...roles.map((r) => guest(...r))] };
  });
}

/**
 * A ferry of two long-tail boats that go round for ever, always bow first, half a round apart, so that one lies at each of the two landings at the same time.
 * Gives back { ride, boats }: the ride is what the place says to js/th/transit/hoist.js, the boats go to crew(). loop: [[x, z], ...] the closed course; the first point and point `other` are the landings.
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
  const seats = BENCHES.slice(0, 3).flatMap((x) => [-0.3, 0.3].map((z) => ({ hip: [x, TOP + 0.09, z], f: 1, view: 1 + x * 0.1 })));
  const ride = {
    id,
    label,
    cars: colours.length,
    where: (time, i) => pose(time, i),
    cabin: { half: 5.75, side: 0.84, floor: 0.16, back: 12, open: true, sit: true, seats, walk: [[0.2, -0.3, 2.1, 0.3]] },
    stops: stops.map((s) => ({ door: 1.15, ...s })),
    t: null,
  };
  colours.forEach((colour, i) => {
    P.moves(`ferry ${i}`, { at: [0, y, 0], far: 900 }, (g) => tailboat(g, colour), (o, time) => {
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
  // the last bench is theirs, the others are for whoever comes
  const boats = colours.map((_, i) => ({
    key: `${id} ${i}`,
    pose: (time) => ((q) => ({ p: q.p, turn: q.turn + 180 }))(pose(time, i)),
    crew: [boatman, guest(3, -1, i ? 'market' : 'tourist'), ...(i ? [] : [guest(3, 1, 'tourist', 'phone')])],
  }));
  return { ride, boats };
}
