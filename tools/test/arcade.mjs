// How it feels at the wheel, in numbers: docs/thailand/PLAY.md, "Handling". Drives everything on wheels badly through a small made-up world.
// node tools/test/arcade.mjs [vehicle] [-v]. Whoever changes the physics keeps these numbers, or changes them here with a reason.
import { Rig } from '../../js/play/wheels.js';
import { SPECS, LIST } from '../../js/play/vehicles-specs.js';
const only = process.argv.slice(2).find((a) => a[0] !== '-'),
  loud = process.argv.includes('-v'),
  { hypot, abs, atan2, cos, sin, PI, max, min, sign } = Math,
  KMH = 3.6,
  DT = 1 / 60,
  DEG = 180 / PI;
let seed = 7;
Math.random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
const flat = (more = {}) => ({ wet: 0, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind: 'asphalt' }), ...more });
// solid is what lies beyond the line a x + b z = c; round posts [x, z, r]; both push like js/play/solid.js
const walls = (lines, posts = []) => ({
  push(x, z, r, y, h, out) {
    out[0] = out[1] = 0;
    for (const [a, b, c] of lines) {
      const d = a * (x + out[0]) + b * (z + out[1]) + r - c;
      if (d > 0) ((out[0] -= a * d), (out[1] -= b * d));
    }
    for (const [px, pz, q] of posts) {
      const dx = x + out[0] - px,
        dz = z + out[1] - pz,
        l = hypot(dx, dz) || 1e-6;
      if (l < r + q) ((out[0] += (dx / l) * (r + q - l)), (out[1] += (dz / l) * (r + q - l)));
    }
    return out;
  },
});
const run = (r, world, seconds, hands, each) => {
  let t = 0;
  for (; t < seconds - 1e-9; t += DT) {
    r.step(DT, typeof hands === 'function' ? hands(t, r) : hands, world);
    if (each && each(t, r) === false) return t;
  }
  return t;
};
const at = (id, kmh, heading = 0, x = 0, z = 0) => {
  const r = new Rig(SPECS[id]);
  r.place(x, 0.02, z, heading);
  run(r, flat(), 1, {});
  // as if it had been rolling at that speed all along
  const v = kmh / KMH,
    b = r.body;
  b.v[0] = v * cos(heading);
  b.v[2] = -v * sin(heading);
  for (const w of r.wheels) w.spin = v / w.r;
  const E = SPECS[id].engine;
  if (E.gears) {
    r.gear = 1;
    while (r.gear < E.gears.length && ((v / r.wheels[0].r) * 60 * E.gears[r.gear - 1] * E.final) / (2 * PI) > E.max * 0.8)
      r.gear++;
    r.next = r.gear;
  }
  return r;
};
const slip = (r) => {
  const { v, R } = r.body;
  return atan2(v[0] * R[6] + v[2] * R[8], v[0] * R[0] + v[2] * R[2]);
};
const pace = (r) => hypot(r.body.v[0], r.body.v[2]) * KMH;
let bad = 0;
const table = {};
const check = (id, what, ok, text) => {
  if (!ok) bad++;
  (table[id] ??= {})[what] = text + (ok ? '' : ' <<');
  if (!ok || loud) console.log(`${ok ? 'ok  ' : 'BAD '} ${id} ${what}: ${text}`);
};
// seconds from 0 to 100 (or to 40 for what never gets there), metres from 100 (or 40) to a stand
const WANT = {
  sedan: [5, 7, 43], hatch: [5.5, 8, 43], taxi: [5.5, 8, 44], suv: [5.5, 8.5, 46], offroad: [6, 9, 48], pickup: [6, 9, 48], van: [7, 11, 50],
  sports: [2.6, 4, 36], motorbike: [2.8, 4.5, 44], songthaew: [9, 15, 52],
}; // prettier-ignore
const SLOW = {
  tuktuk: [1.5, 3, 9.5], frog: [1.5, 3, 9.5], scooter: [1.8, 3, 10], moped: [1.8, 3.2, 10], bus: [3.5, 6.5, 12], lorry: [3.5, 6.5, 12], soundtruck: [3, 6.5, 12], etan: [3, 10, 15],
}; // prettier-ignore
for (const id of LIST) {
  const S = SPECS[id];
  if (S.water || (only && only !== id)) continue;
  const heavy = S.mass > 5000,
    legs = S.engine.kind === 'legs',
    gas = { gas: 1 };
  // away and to a stand
  const W = WANT[id] || SLOW[id];
  let r;
  if (W) {
    const to = WANT[id] ? 100 : 40;
    r = at(id, 0);
    const t = run(r, flat(), 60, gas, () => r.speed * KMH < to);
    check(id, `0-${to}`, t >= W[0] && t <= W[1], `${t.toFixed(1)} s`);
    r = at(id, to);
    const x = r.body.p[0];
    run(r, flat(), 20, { back: 1 }, () => r.speed > 0.3);
    check(id, `${to}-0`, r.body.p[0] - x < W[2], `${(r.body.p[0] - x).toFixed(1)} m`);
  }
  const fast = legs ? 18 : min(50, heavy || id === 'etan' ? 35 : 50);
  // full lock: the wheels are over in a tenth of a second, and the nose follows
  r = at(id, fast);
  let over = 0, yaw = 0; // prettier-ignore
  const full = at(id, fast);
  run(full, flat(), 1, { steer: 1, gas: 0.3 });
  const goal = -full.body.w[1];
  over = run(r, flat(), 1, { steer: 1, gas: 0.3 }, () => (S.two ? r.lean < 0.6 * full.lean : r.steer < 0.9 * r.locked));
  r = at(id, fast);
  yaw = run(r, flat(), 1, { steer: 1, gas: 0.3 }, () => -r.body.w[1] < 0.7 * goal);
  check(id, 'answers', over <= (S.two ? 0.2 : 0.105) && yaw <= (heavy || legs ? 0.42 : S.two ? 0.35 : 0.25), `wheels ${over.toFixed(2)} s, nose ${yaw.toFixed(2)} s, ${(goal * DEG).toFixed(0)} degrees a second`); // prettier-ignore
  // hand brake at 60: the tail comes round; let go and steered against, it catches itself and drives on
  if (!legs && id !== 'etan') {
    const v0 = heavy ? 50 : 60;
    r = at(id, v0);
    let most = 0;
    run(r, flat(), S.two ? 0.5 : 0.7, { steer: 1, brake: true }, () => ((most = max(most, abs(slip(r)))), undefined));
    const h0 = r.body.heading;
    const back = run(r, flat(), 3, (t) => ({ steer: cl(slip(r) * 4 * 1), gas: 0.5 }), (t) => ((most = max(most, abs(slip(r)))), t < 0.2 || abs(slip(r)) > 0.12 || abs(r.body.w[1]) > 0.35)); // prettier-ignore
    check(id, 'hand brake', most * DEG > (heavy ? 4.5 : S.two ? 6 : 22) && most * DEG < 100 && back < 1.8 && pace(r) > v0 * 0.35 && !r.down, `tail out ${(most * DEG).toFixed(0)} degrees, turned ${(-r.body.heading * DEG).toFixed(0)}, caught after ${back.toFixed(1)} s at ${pace(r).toFixed(0)} km/h`); // prettier-ignore
    // and whoever lets go of everything is not spun round either
    r = at(id, v0);
    run(r, flat(), 0.7, { steer: 1, brake: true });
    const b2 = run(r, flat(), 4, {}, (t) => t < 0.2 || abs(slip(r)) > 0.12 || abs(r.body.w[1]) > 0.35);
    check(id, 'hands off after it', b2 < 2.5 && !r.down, `straight after ${b2.toFixed(1)} s`);
    // held on: round on the spot, a half turn
    r = at(id, v0);
    run(r, flat(), 2.2, { steer: 1, brake: true });
    if (!S.two)
      check(
        id,
        'hand brake turn',
        abs(r.body.heading) * DEG > (heavy ? 25 : 80),
        `${abs(r.body.heading * DEG).toFixed(0)} degrees`,
      );
  }
  // along a wall: at 15 and 30 degrees, with the key held into it
  for (const [deg, keep] of [
    [10, 0.85],
    [20, 0.78],
    [35, 0.6],
  ])
    // prettier-ignore
    for (const steer of [0, 0.6]) {
      const v0 = legs ? 18 : heavy ? 40 : 60,
        less = legs ? 0.55 : heavy && steer ? 0.88 : 1, // (little to push with)
        a = -deg / DEG;
      r = at(id, v0, a, 0, -S.size[1] / 2 - 0.4 - (S.size[0] / 2) * sin(-a));
      const w = flat(walls([[0, 1, 0]]));
      let up = 1, worst = 0; // prettier-ignore
      let met = false; // (the key goes down as it touches)
      run(r, w, 1.6, () => ({ steer: (met ||= !!r.wall) ? steer : 0, gas: 0.6 }), () => { up = min(up, r.body.R[4]); worst = max(worst, abs(r.body.heading) * DEG); }); // prettier-ignore
      check(id, `wall ${deg}${steer ? ' held in' : ''}`, pace(r) > v0 * keep * less && abs(r.body.heading) * DEG < (S.two ? 13 : 9) && up > (S.two ? 0.5 : 0.93) && !r.down, `${v0} to ${pace(r).toFixed(0)} km/h, nose ${(-r.body.heading * DEG).toFixed(0)} degrees off the wall's line`); // prettier-ignore
    }
  // a post caught with the corner: round it, not stuck on it
  {
    const v0 = legs ? 15 : 45;
    r = at(id, v0);
    const w = flat(walls([], [[14, S.size[1] / 2 - 0.06, 0.15]]));
    run(r, w, legs ? 6 : 3, { gas: 0.6 });
    check(id, 'post at the corner', r.body.p[0] > 20 && pace(r) > v0 * 0.5 && !r.down, `${r.body.p[0].toFixed(0)} m on, ${pace(r).toFixed(0)} km/h`); // prettier-ignore
  }
  // from a stand past a pillar that catches the corner: round it as its length lets it, no spinning on the spot
  for (const q of [0.35, 0.8, 0.97]) {
    r = at(id, 0);
    const seen = [];
    let top = 0;
    run(r, flat(walls([], [[S.size[0] / 2 + 5, (S.size[1] / 2) * q, 0.6]])), 6, { gas: 1 }, (t, r) => {
      if (pace(r) > 25) return false;
      const a = r.body.heading,
        b = seen[seen.length - 30];
      seen.push(a);
      if (b !== undefined) top = max(top, abs(atan2(sin(a - b), cos(a - b))) * 2 * DEG);
    });
    if (process.env.SPIN) console.log(id, S.size[0], q, top.toFixed(0));
    if (S.size[0] > 6) check(id, 'pillar at the corner', top < 240 / S.size[0], `${q}: ${top.toFixed(0)} degrees a second`);
  }
  // a tub, a column dead ahead, the pedal kept down and the hands off: it finds its way round
  for (const [q, thick] of [
    [0, 0.45],
    [0.15, 0.45],
    [0, 1],
  ]) {
    r = at(id, 0);
    let out = 99;
    run(r, flat(walls([], [[S.size[0] / 2 + 1 + thick, q, thick]])), 6, { gas: 1 }, (t, r) => {
      if (out > 90 && Math.hypot(r.body.p[0], r.body.p[2]) > 4 + thick) out = t;
    });
    check(
      id,
      'round a column',
      out < (legs || id === 'etan' || S.size[0] > 6 ? 6 : 4.5),
      `${thick} m thick, ${q} m off the middle: ${out.toFixed(1)} s`,
    );
  }
  // a thin pole anywhere before the bumper stops it: none slips in between the feelers
  if (!S.two)
    for (let q = 0; q < S.size[1] / 2 - 0.05; q += 0.1) {
      r = at(id, legs ? 12 : 40);
      let most = 0;
      run(r, flat(walls([], [[14, q, 0.06]])), 3, { gas: 0 }, (t, r) => {
        const [x, , z] = r.body.inside([14, 0.4, q]);
        if (Math.abs(x) < S.size[0] / 2 - 0.15 && Math.abs(z) < S.size[1] / 2 - 0.15) most++;
      });
      check(id, 'thin pole', most < 6, `${q.toFixed(1)} m beside the middle it stood ${most} steps inside`);
    }
  // kerbs, steps and tram lines at any angle: they are felt, and throw nobody
  for (const [deg, high] of [
    [90, 0.15],
    [30, 0.15],
    [12, 0.15],
    [90, 0.24],
  ]) {
    // prettier-ignore
    if (legs && high > 0.2) continue;
    const v0 = legs ? 15 : 60,
      a = deg / DEG;
    r = at(id, v0);
    const step = flat({
      ground: (x, z) => ({ y: (x - 12) * sin(a) + z * cos(a) > 0 ? high : 0, nx: 0, ny: 1, nz: 0, kind: 'paving' }),
    });
    if (deg < 90) r.body.p[2] = -S.size[1];
    let up = 1, turned = 0, hop = 0; // prettier-ignore
    run(r, step, 2.2, { gas: 0.4 }, () => { up = min(up, r.body.R[4]); turned = max(turned, abs(r.body.heading) * DEG); hop = max(hop, r.body.v[1]); }); // prettier-ignore
    check(id, `kerb ${deg} ${high}`, up > 0.96 && turned < 6 && hop < 2.4 && pace(r) > v0 * 0.72 && !r.down, `turned ${turned.toFixed(1)} degrees, hop ${hop.toFixed(1)} m/s, tilts ${(Math.acos(min(1, up)) * DEG).toFixed(0)}, ${pace(r).toFixed(0)} km/h`); // prettier-ignore
  }
  // head on: it stops, stays upright, and reverse gets it away at once
  {
    const v0 = legs ? 18 : 60;
    r = at(id, v0);
    const w = flat(walls([[1, 0, 14]]));
    run(r, w, 2.5, { gas: 1 });
    const [x, , z] = r.body.p;
    const t = run(r, w, 5, { back: 1 }, () => hypot(r.body.p[0] - x, r.body.p[2] - z) < 1 || r.rise > 0 || r.down);
    check(id, 'head on, then back', t < (r.S.two ? 4.5 : 2.4) && r.body.R[4] > 0.9, `free after ${t.toFixed(1)} s`);
  }
  // people: it ploughs on, each of them is hit once, and they roll off to their own side
  {
    const v0 = legs ? 18 : 60,
      got = [];
    r = at(id, v0);
    const one = (x, z) => ({ x, z, y0: 0, y1: 1.7, r: 0.25, mass: 65, hit: (h) => got.push(h) }),
      list = [one(12, 0)],
      w = flat({ bodies: () => list });
    run(r, flat(), 12 / (v0 / KMH) + 0.5, {});
    const free = pace(r);
    r = at(id, v0);
    run(r, w, 12 / (v0 / KMH) + 0.5, {});
    const cost = 1 - pace(r) / free;
    check(id, 'person', got.length === 1 && cost < (S.mass < 300 ? 0.16 : 0.05) && !r.down && got[0].vx > (v0 / KMH) * 0.6, `${got.length} hit, costs ${(cost * 100).toFixed(1)} %, flies off at ${(got[0]?.vx * KMH).toFixed(0)} km/h`); // prettier-ignore
    list.splice(0, 1, one(12, S.size[1] / 2 + 0.05), one(16, -S.size[1] / 2 - 0.05));
    got.length = 0;
    r = at(id, v0);
    run(r, w, legs ? 5 : 3, { gas: 0.4 });
    if (!S.two) check(id, 'people at the edges', got.length === 2 && got[0].vz > 0.3 && got[1].vz < -0.3, got.map((h) => `side ${h.side}, ${h.vz.toFixed(1)} m/s`).join('; ')); // prettier-ignore
  }
  // on its roof: on its wheels again within three seconds
  for (const up of [
    [0, -1, 0.05],
    [0, 0.05, 1],
  ]) {
    // prettier-ignore
    r = new Rig(S);
    r.body.place(0, 1.2, 0, 0, up);
    const t = run(r, flat(), 12, {}, (u) => u < 0.4 || r.body.R[4] < 0.97 || r.rise > 0);
    check(id, up[1] < 0 ? 'roof' : 'side', t <= 3, `up after ${t.toFixed(1)} s`);
  }
}
function cl(x) {
  return max(-1, min(1, x));
}
if (loud)
  console.table(
    Object.fromEntries(
      Object.entries(table).map(([k, v]) => [k, { a: v['0-100'] || v['0-40'], b: v['100-0'] || v['40-0'], c: v.answers }]),
    ),
  );
console.log(bad ? `${bad} faults` : 'arcade ok');
process.exit(bad ? 1 : 0);
