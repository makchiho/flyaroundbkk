// Drives every vehicle through a small made-up world, without a picture: does it pull away, stop, hold the bend, climb, jump, bump, fall
// and get up again as it should? node tools/test/drive.mjs [vehicle] [-v]
import { Rig, STEP } from '../../js/play/wheels.js';
import { Boat } from '../../js/play/wheels-water.js';
import { SPECS, LIST } from '../../js/play/vehicles-specs.js';
const only = process.argv.slice(2).find((a) => a[0] !== '-'),
  loud = process.argv.includes('-v');
// the same dice every time
let seed = 7;
Math.random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
const flat = (kind = 'asphalt') => ({ wet: 0, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind }) });
// height only depends on x
const along = (f, kind = 'asphalt', more = {}) => ({
  wet: 0,
  ground(x) {
    const s = (f(x + 0.02) - f(x - 0.02)) / 0.04,
      l = 1 / Math.hypot(s, 1);
    return { y: f(x), nx: -s * l, ny: l, nz: 0, kind };
  },
  ...more,
});
const wallAt = (wx) => ({
  push(x, z, r, y, h, out) {
    out[0] = out[1] = 0;
    if (x + r > wx) out[0] = wx - (x + r);
    return out;
  },
});
const DT = 1 / 60;
function run(rig, world, seconds, hands, each) {
  for (let t = 0; t < seconds; t += DT) {
    rig.step(DT, typeof hands === 'function' ? hands(t, rig) : hands, world);
    if (each && each(t, rig) === false) return t;
  }
  return seconds;
}
const start = (id, heading = 0, assist = 1) => {
  const r = new Rig(SPECS[id]);
  r.assist = assist;
  r.place(0, 0.02, 0, heading);
  return r;
};
let bad = 0;
const check = (id, what, ok, value) => {
  if (!ok) bad++;
  if (!ok || loud) console.log(`${ok ? 'ok  ' : 'BAD '} ${id} ${what}: ${value}`);
};
const sane = (r) => [...r.body.p, ...r.body.v, ...r.body.w, ...r.body.q].every(Number.isFinite);
const KMH = 3.6;
// what each should do: top speed km/h [least, most], seconds to 40 km/h at most, metres to stop from 40 at most, g in a bend [least, most]
const WANT = {
  tuktuk: [58, 85, 8, 14, 0.45, 0.85],
  frog: [55, 85, 8, 14, 0.45, 0.85],
  scooter: [75, 105, 6, 12, 0.45, 0.95],
  motorbike: [150, 225, 3, 11, 0.6, 1.1],
  sedan: [160, 215, 5, 10, 0.65, 1],
  hatch: [140, 190, 6, 12.5, 0.65, 1],
  suv: [150, 205, 5, 11, 0.6, 1],
  moped: [75, 110, 5, 12, 0.45, 0.95],
  taxi: [150, 200, 6, 11, 0.6, 1],
  pickup: [140, 192, 6, 12, 0.6, 0.95],
  songthaew: [105, 150, 9, 13, 0.5, 0.9],
  van: [130, 180, 7, 12, 0.55, 0.9],
  bus: [70, 110, 17, 15, 0.45, 0.8],
  lorry: [80, 120, 14, 15, 0.45, 0.8],
  sports: [240, 320, 2.6, 9, 0.9, 1.35],
  offroad: [130, 190, 6, 12, 0.6, 1],
  bicycle: [24, 42, 99, 12, 0.25, 0.65],
  samlor: [15, 32, 99, 14, 0.2, 0.85],
  etan: [38, 60, 14, 22, 0.35, 0.85],
  soundtruck: [65, 115, 16, 15, 0.4, 0.8],
};
for (const id of LIST) {
  const S = SPECS[id];
  if (S.water || (only && only !== id)) continue;
  const W = WANT[id],
    I = { steer: 0, gas: 1, back: 0 };
  // it stands still by itself
  let r = start(id);
  run(r, flat(), 2, { steer: 0, gas: 0, back: 0 });
  const low = r.body.foot[1];
  check(
    id,
    'stands',
    Math.abs(low) < 0.05 && Math.hypot(...r.body.v) < 0.05,
    `${low.toFixed(3)} m high, ${Math.hypot(...r.body.v).toFixed(3)} m/s`,
  );
  // from a stand to its top speed
  let to40 = 99, to100 = 99, gears = 0, pitch = 0; // prettier-ignore
  run(r, flat(), 70, I, (t) => {
    const v = r.speed * KMH;
    if (v > 40 && to40 === 99) to40 = t;
    if (v > 100 && to100 === 99) to100 = t;
    gears = Math.max(gears, r.gear);
    pitch = Math.max(pitch, Math.asin(r.body.R[1]));
  });
  const top = r.speed * KMH;
  check(id, 'top speed', top > W[0] && top < W[1], `${top.toFixed(0)} km/h, gear ${gears}, ${r.revs.toFixed(0)}/min`);
  check(
    id,
    'pulls away',
    to40 < W[2] || W[2] === 99,
    `0-40 ${to40.toFixed(1)} s, 0-100 ${to100.toFixed(1)} s, nose up ${pitch.toFixed(2)}`,
  );
  check(id, 'runs straight', Math.abs(r.body.p[2]) < (id === 'sports' ? 12 : 3) && sane(r), `${r.body.p[2].toFixed(2)} m off`);
  // brakes
  r = start(id);
  run(r, flat(), 60, I, () => r.speed * KMH < Math.min(40, top * 0.8));
  let x0 = r.body.p[0];
  const from = r.speed * KMH;
  run(r, flat(), 15, { steer: 0, gas: 0, back: 1 }, () => r.speed > 0.5);
  check(id, 'brakes', r.body.p[0] - x0 < W[3] && r.body.R[4] > 0.9, `${(r.body.p[0] - x0).toFixed(1)} m from ${from.toFixed(0)}`);
  // a bend at full lock, at a steady speed, dry and wet
  for (const [wet, keep] of [
    [0, 50],
    [0, 90],
    [1, 60],
  ]) {
    // prettier-ignore
    const goal = Math.min(keep, top * 0.75) / KMH,
      w = { ...flat(), wet };
    r = start(id);
    run(r, w, 40, I, () => r.speed < goal);
    let g = 0, n = 0, tilt = 0, up = 1; // prettier-ignore
    run(
      r,
      w,
      6,
      () => ({ steer: 1, gas: r.speed < goal ? 0.7 : 0, back: 0 }),
      (t) => {
        if (t < 2) return;
        g += (-r.body.w[1] * Math.hypot(r.body.v[0], r.body.v[2])) / 9.81;
        n++;
        tilt = Math.max(tilt, Math.abs(Math.asin(r.body.R[7])));
        up = Math.min(up, r.body.R[4]);
      },
    );
    g /= n;
    check(id, `bend at ${(goal * KMH).toFixed(0)}${wet ? ' wet' : ''}`, g > W[4] * (wet ? 0.6 : 1) && g < W[5] && up > (S.two ? 0.5 : 0.85) && !r.down && sane(r), `${g.toFixed(2)} g, leans ${tilt.toFixed(2)}, ${(r.speed * KMH).toFixed(0)} km/h`); // prettier-ignore
  }
  // left and right in quick turn: it must come back to straight
  r = start(id);
  run(r, flat(), 40, I, () => r.speed * KMH < Math.min(70, top * 0.8));
  run(r, flat(), 4, (t) => ({ steer: Math.sign(Math.sin(t * 4)), gas: 0.4, back: 0 }));
  run(r, flat(), 2.5, { steer: 0, gas: 0.3, back: 0 });
  const slipA = Math.atan2(r.body.v[0] * r.body.R[6] + r.body.v[2] * r.body.R[8], r.speed);
  check(
    id,
    'swerves and recovers',
    Math.abs(slipA) < 0.08 && r.body.R[4] > 0.95 && Math.abs(r.body.w[1]) < 0.12 && !r.down,
    `slip ${slipA.toFixed(3)}, turning ${r.body.w[1].toFixed(3)}`,
  );
  // hand brake in a bend: the tail comes round
  if (!S.two && S.engine.kind !== 'legs') {
    r = start(id);
    run(r, flat(), 40, I, () => r.speed * KMH < Math.min(60, top * 0.8));
    let most = 0;
    run(
      r,
      flat(),
      1.6,
      (t) => ({ steer: 1, gas: 0, back: 0, brake: t > 0.3 && t < 1.3 }),
      () => {
        most = Math.max(
          most,
          Math.abs(Math.atan2(r.body.v[0] * r.body.R[6] + r.body.v[2] * r.body.R[8], Math.max(r.speed, 0.1))),
        );
      },
    );
    check(
      id,
      'hand brake slide',
      most > (S.mass > 5000 ? 0.12 : 0.3) && r.body.R[4] > 0.6,
      `${((most * 180) / Math.PI).toFixed(0)} degrees`,
    );
  }
  // reverse
  r = start(id);
  run(r, flat(), 4, { steer: 0, gas: 0, back: 1 });
  check(id, 'goes back', r.speed < -0.4 && r.speed > -14, `${(r.speed * KMH).toFixed(1)} km/h`);
  // uphill: starts on one in seven (legs: one in twenty)
  const steep = S.engine.kind === 'legs' ? 0.05 : S.mass > 5000 ? 0.1 : 0.16,
    hill = along((x) => (x > -3 ? 0 : 0) + x * steep);
  r = start(id);
  r.place(0, 0, 0, 0, [-steep / Math.hypot(steep, 1), 1 / Math.hypot(steep, 1), 0]);
  const parked = r.body.p[0];
  run(r, hill, 3, { steer: 0, gas: 0, back: 0 });
  check(id, 'holds on a slope', Math.abs(r.body.p[0] - parked) < 0.1, `${(r.body.p[0] - parked).toFixed(3)} m`);
  run(r, hill, 8, I);
  check(id, 'climbs', r.speed > 1, `${(r.speed * KMH).toFixed(0)} km/h up ${(steep * 100).toFixed(0)} %`);
  if (SPECS[id].engine.gears) {
    // down a mountain without a foot on anything: the gearbox stays low and the engine holds it back
    const w = along((x) => -x * 0.1);
    r = start(id);
    run(r, w, 30, (t, r) => ({ back: r.speed * KMH > 40 ? 0.5 : 0, gas: r.speed * KMH < 30 && t < 12 ? 0.5 : 0 }));
    const from = r.speed;
    run(r, w, 15, {});
    check(
      id,
      'does not run away downhill',
      r.speed < from + 9,
      `${(from * KMH).toFixed(0)} to ${(r.speed * KMH).toFixed(0)} km/h`,
    );
  }
  // over a kerb of 15 cm
  const kerb = along((x) => (x > 20 ? 0.15 : 0));
  kerb.ground = (x) => ({ y: x > 20 ? 0.15 : 0, nx: 0, ny: 1, nz: 0, kind: 'paving' });
  r = start(id);
  let hop = 0;
  run(r, kerb, 14, () => ({ steer: 0, gas: r.speed < 5 ? 0.6 : 0, back: 0 }), () => { hop = Math.max(hop, r.body.v[1]); }); // prettier-ignore
  check(
    id,
    'takes a kerb',
    r.body.p[0] > 22 && r.body.R[4] > 0.97 && hop < 2.6,
    `${r.body.p[0].toFixed(0)} m, thrown up ${hop.toFixed(2)} m/s`,
  );
  // off a ramp
  const ramp = along((x) => (x > 60 && x < 72 ? (x - 60) * 0.2 : 0));
  r = start(id);
  r.place(-80, 0.02, 0, 0);
  let air = 0, landed = 0, high = 0; // prettier-ignore
  run(
    r,
    ramp,
    30,
    () => ({ steer: 0, gas: r.speed * KMH < 65 && r.body.p[0] < 72 ? 1 : 0, back: 0 }),
    () => {
      air = Math.max(air, r.air);
      high = Math.max(high, r.body.p[1]);
      for (const e of r.events) if (e.kind === 'land') landed++;
      return r.body.p[0] < 160;
    },
  );
  check(
    id,
    'jumps',
    sane(r) && r.body.R[4] > 0.9 && (air > 0.25 || S.engine.kind === 'legs' || S.mass > 5000),
    `${air.toFixed(2)} s in the air, ${high.toFixed(1)} m high`,
  );
  // into a wall at 40
  const w = { ...flat(), ...wallAt(40) };
  r = start(id);
  let hard = 0, far = 0, fell = false; // prettier-ignore
  run(
    r,
    w,
    14,
    () => ({ steer: 0, gas: r.speed * KMH < 40 && far < 36 ? 0.8 : 0, back: 0 }),
    () => {
      far = Math.max(far, r.body.p[0] + S.size[0] / 2);
      fell ||= r.down;
      for (const e of r.events) if (e.kind === 'bump') hard = Math.max(hard, e.power);
    },
  );
  check(
    id,
    'hits a wall',
    far < 41 && hard > 3 && sane(r) && r.body.R[4] > 0.9,
    `${hard.toFixed(1)} m/s, ${far.toFixed(2)} m, ${fell ? 'fell and got up' : 'stayed up'}`,
  );
  // on its side: gets back up
  r = start(id);
  r.body.place(0, 1, 0, 0, [0, 0.05, 1]);
  const t = run(r, flat(), 12, { steer: 0, gas: 0, back: 0 }, (u) => u < 1 || r.body.R[4] < 0.97 || r.rise > 0);
  check(id, 'gets up again', t < 11 && Math.abs(r.body.foot[1]) < 0.3, `${t.toFixed(1)} s`);
  // into a parked car and a lorry
  let given = 0;
  const box = { x: 40, z: 0.3, a: 0.4, hl: 2.3, hw: 0.9, y0: 0, y1: 1.5, m: 1300, vx: 0, vz: 0, hit: (k) => ((box.vx += k.jx / 1300), (given += k.jx), (box.x += k.dx), (box.z += k.dz)) }; // prettier-ignore
  r = start(id);
  run(
    r,
    { ...flat(), others: () => [box] },
    14,
    () => ({ steer: 0, gas: r.speed * KMH < 40 && r.body.p[0] < 34 ? 0.8 : 0, back: 0 }),
    () => {
      box.x += box.vx * DT;
      box.vx *= 0.96;
    },
  );
  check(id, 'pushes a car', given > S.mass * 0.7 && sane(r), `${given.toFixed(0)} Ns, it went ${(box.x - 40).toFixed(2)} m`);
}
// ---- boats ----
const FLOAT = {
  longtail: [45, 75, 0.12],
  kolae: [45, 75, 0.12],
  speedboat: [70, 110, 0.12],
  jetski: [75, 110, 0.3],
  rowboat: [6, 12, 0.15],
}; // top speed km/h, turning rad/s at least
let clock = 0;
const sea = (height) => ({
  wet: 0,
  ground: () => ({ y: -4, nx: 0, ny: 1, nz: 0, kind: 'sand' }),
  water: (x, z) => height * (Math.sin(x * 0.42 - clock * 2) + 0.6 * Math.sin(z * 0.9 + x * 0.2 + clock * 2.7)),
});
for (const id of LIST) {
  const S = SPECS[id];
  if (!S.water || (only && only !== id)) continue;
  const W = FLOAT[id];
  const boat = () => {
    const r = new Boat(S);
    r.place(0, 0, 0, 0);
    return r;
  };
  const go = (r, w, s, I, each) => run(r, w, s, I, (t) => ((clock += DT), each?.(t)));
  let r = boat();
  go(r, sea(0), 5, { steer: 0, gas: 0, back: 0 });
  check(
    id,
    'floats level',
    Math.abs(r.body.foot[1]) < 0.08 && Math.abs(r.body.R[1]) < 0.03,
    `${r.body.foot[1].toFixed(3)} m, nose ${r.body.R[1].toFixed(3)}`,
  );
  let bow = 0, planes = 0; // prettier-ignore
  go(r, sea(0), 30, { steer: 0, gas: 1, back: 0 }, (t) => { bow = Math.max(bow, r.body.R[1]); if (r.plane > 0.8 && !planes) planes = t; }); // prettier-ignore
  const top = r.speed * KMH;
  check(
    id,
    'top speed',
    top > W[0] && top < W[1],
    `${top.toFixed(0)} km/h, bow up ${bow.toFixed(2)} then ${r.body.R[1].toFixed(2)}, planes after ${planes.toFixed(1)} s, rides ${r.body.foot[1].toFixed(2)} m high`,
  );
  let tilt = 0;
  go(r, sea(0), 5, { steer: 1, gas: 1, back: 0 }, () => (tilt = Math.min(tilt, r.body.R[7])));
  check(
    id,
    'turns',
    -r.body.w[1] > W[2] && (S.paddle || tilt < -0.05) && r.body.R[4] > 0.7,
    `${(-r.body.w[1]).toFixed(2)} rad/s at ${(r.speed * KMH).toFixed(0)} km/h, radius ${(r.speed / -r.body.w[1]).toFixed(0)} m, leans ${-tilt.toFixed(2)}, slides ${r.slip.toFixed(1)} m/s`,
  );
  const x0 = r.speed;
  go(r, sea(0), 3, { steer: 0, gas: 0, back: 0 });
  check(id, 'slows down', r.speed < x0 * 0.6, `${(x0 * KMH).toFixed(0)} to ${(r.speed * KMH).toFixed(0)} km/h in 3 s`);
  r = boat();
  let slaps = 0, air = 0; // prettier-ignore
  go(r, sea(0.32), 40, (t) => ({ steer: Math.sin(t) * 0.5, gas: 1, back: 0 }), () => { slaps += r.events.filter((e) => e.kind === 'splash').length; air = Math.max(air, r.air); }); // prettier-ignore
  check(
    id,
    'rides waves',
    sane(r) && r.body.R[4] > 0.7 && air < 1.2 && (S.paddle ? r.speed > 1 : slaps > 0 && r.speed > 5),
    `${slaps} slaps, ${air.toFixed(2)} s in the air, ${(r.speed * KMH).toFixed(0)} km/h`,
  );
  // against a quay
  r = boat();
  let far = 0;
  go(r, { ...sea(0), ...wallAt(120) }, 25, { steer: 0, gas: 1, back: 0 }, () => (far = Math.max(far, r.body.p[0])));
  check(id, 'meets a quay', far < 120 && sane(r), `${far.toFixed(2)} m`);
  // up a beach that rises one in twelve out of the water at 200 m and goes on as a meadow two metres up: at full gas it runs up the sand and
  // stays there, and with its stern in the water it comes off again backwards
  const beach = { ...sea(0), ground: (x) => ({ y: Math.max(-4, Math.min(2, (x - 200) / 12)), nx: -0.083, ny: 0.9966, nz: 0, kind: 'sand' }), water: (x) => (x < 200 ? 0 : null) }; // prettier-ignore
  r = boat();
  far = 0;
  go(r, beach, S.paddle ? 180 : 40, { steer: 0, gas: 1, back: 0 }, () => (far = Math.max(far, r.body.p[0])));
  check(id, 'runs up a beach and stays', far > 192 && far < 220 && sane(r), `${(far - 200).toFixed(1)} m past the edge`);
  r = boat();
  go(r, beach, 200, (t) => ({ steer: 0, gas: r.body.p[0] < 185 - S.size[0] * 0.4 && !r.landed ? 0.35 : ((r.landed = 1), 0), back: 0 }));
  const lay = r.body.p[0];
  go(r, beach, 12, { steer: 0, gas: 0, back: 1 });
  check(id, 'comes off again', r.body.p[0] < lay - 4, `from ${(lay - 200).toFixed(1)} m to ${(r.body.p[0] - 200).toFixed(1)} m`);
}
// cost of a second of driving
if (!only) {
  const r = start('sedan'),
    t = performance.now();
  run(r, { ...flat(), ...wallAt(1e9) }, 60, (s) => ({ steer: Math.sin(s), gas: 0.6, back: 0 }));
  const ms = (performance.now() - t) / 60 / 50;
  console.log(`${ms.toFixed(3)} ms a frame at 50 pictures a second, ${1 / STEP} steps a second`);
}
// whoever stands on a slope stands there after two minutes as well, along it and across, also when the pictures stutter
for (const id of LIST) {
  if (SPECS[id].water || (only && only !== id)) continue;
  for (const [gx, gz] of [
    [0.12, 0],
    [-0.12, 0],
    [0, 0.12],
    [0.1, 0.1],
  ])
    // prettier-ignore
    for (const steps of [[DT], [0.25, 0.016]]) {
      const l = 1 / Math.hypot(gx, 1, gz),
        world = { ...flat(), ground: (x, z) => ({ y: x * gx + z * gz, nx: -gx * l, ny: l, nz: -gz * l, kind: 'asphalt' }) },
        r = start(id);
      let from = null;
      for (let t = 0, i = 0; t < 120; t += steps[i++ % steps.length]) {
        r.step(steps[i % steps.length], { steer: 0, gas: 0, back: 0 }, world);
        if (!from && t > 3) from = [...r.body.p];
      }
      const d = Math.hypot(r.body.p[0] - from[0], r.body.p[2] - from[2]);
      check(id, `stays on a slope of ${gx}, ${gz}`, d < 0.15, `${d.toFixed(2)} m in two minutes`);
    }
}
// a car of the traffic that runs into somebody who stands does not move them, from no side; and to nudge one that drives on is no crash
if (!only || only === 'tuktuk')
  for (const [name, a, x, z] of [
    ['behind', 0, -6, 0],
    ['the front', Math.PI, 6, 0.3],
    ['the side', -Math.PI / 2, 0.4, -6],
  ]) {
    const r = start('tuktuk'),
      box = { x, z, a, hl: 2.3, hw: 0.9, y0: 0, y1: 1.5, m: 1400, soft: true, vx: Math.cos(a) * 9, vz: -Math.sin(a) * 9 };
    let knocks = 0;
    box.hit = (h) => (knocks++, (box.x += h.dx), (box.z += h.dz));
    run(r, flat(), 1, { steer: 0, gas: 0, back: 0 });
    const [px, , pz] = r.body.p;
    let top = 0;
    run(r, { ...flat(), others: () => [box] }, 3, { steer: 0, gas: 0, back: 0 }, () => {
      box.x += box.vx * DT;
      box.z += box.vz * DT;
      top = Math.max(top, r.speed);
    });
    const d = Math.hypot(r.body.p[0] - px, r.body.p[2] - pz);
    check('tuktuk', `stands while a car pushes from ${name}`, knocks > 5 && d < 0.05 && Math.abs(top) < 0.1, `${d.toFixed(3)} m, ${(top * KMH).toFixed(1)} km/h, ${knocks} knocks`); // prettier-ignore
  }
// the tuk-tuk takes a gentle bend on three wheels, a hard one on two, and never goes over; a saloon leans, but keeps all four down
if (!only || only === 'tuktuk' || only === 'sedan')
  for (const [id, kmh, steer, most, least] of [
    ['tuktuk', 20, 0.6, 0, 0],
    ['tuktuk', 45, 1, 4, 1],
    ['tuktuk', 58, 1, 4, 1],
    ['sedan', 60, 1, 0, 0],
  ]) {
    // prettier-ignore
    const r = start(id);
    run(r, flat(), 60, { steer: 0, gas: 1, back: 0 }, () => r.speed * KMH < kmh);
    let up = 0,
      lean = 0,
      worst = 1;
    run(r, flat(), 4, { steer, gas: 0.3, back: 0 }, () => {
      if (r.wheels.some((w) => !w.on)) up += DT;
      lean = Math.max(lean, Math.abs(Math.asin(r.body.R[7])));
      worst = Math.min(worst, r.body.R[4]);
    });
    check(id, `lifts a wheel at ${kmh}`, up >= least && up <= most + 0.05 && worst > 0.95 && !r.down && (id !== 'sedan' || (lean > 0.035 && lean < 0.1)), `${up.toFixed(1)} s in the air, leans ${((lean * 180) / Math.PI).toFixed(1)} degrees`); // prettier-ignore
  }
console.log(bad ? `${bad} faults` : 'all well');
process.exit(bad ? 1 : 0);
