// Flies every craft of js/th/transit/flight.js without a page: node tools/test/transit-flight.mjs
import { begin, step, wind } from '../../js/th/transit/flight.js';
let bad = 0;
const say = (ok, what) => (ok || bad++, console.log(ok ? 'ok   ' : 'WRONG', what)),
  flat = { ground: () => 0 },
  f = (x, n = 1) => x.toFixed(n);
function fly(s, seconds, stick, air = flat, seen = () => {}) {
  const events = [];
  for (let t = 0; t < seconds; t += 1 / 50) {
    step(s, stick(t, s), air, 1 / 50);
    if (s.event) events.push([s.event, +t.toFixed(1)]);
    if (![s.x, s.y, s.z, s.yaw, s.pitch, s.roll, s.speed].every(Number.isFinite))
      return (say(false, s.kind + ' loses its numbers'), events);
    seen(t, s);
  }
  return events;
}
// ---- the aeroplane takes off, climbs, cruises, turns, stalls, lands
{
  const s = begin('plane');
  let run = 0;
  const e = fly(
    s,
    40,
    (t, s) => ({ power: 1, pitch: s.speed > 27 ? 0.35 : 0 }),
    flat,
    (t, s) => s.on && (run = -s.z),
  );
  say(e[0]?.[0] === 'liftoff' && run > 120 && run < 420, `plane lifts off after ${f(run, 0)} m`);
  say(s.y > 60 && s.climb > 1.5, `and is ${f(s.y, 0)} m up after 40 s, ${f(s.speed * 3.6, 0)} km/h`);
  fly(s, 60, () => ({}));
  say(
    Math.abs(s.climb) < 3 && s.speed > 42 && s.speed < 64,
    `level with the hands off: ${f(s.speed * 3.6, 0)} km/h, climbing ${f(s.climb)} m/s`,
  );
  const y = s.y,
    a = s.yaw;
  let round = 0,
    last = a;
  fly(
    s,
    20,
    () => ({ roll: 0.6 }),
    flat,
    (t, s) => ((round += Math.atan2(Math.sin(s.yaw - last), Math.cos(s.yaw - last))), (last = s.yaw)),
  );
  say(round > 1.5 && s.y > y - 40, `turns right by ${f((round * 180) / Math.PI, 0)} degrees in 20 s, height ${f(s.y - y, 0)} m`);
  fly(s, 5, () => ({}));
  say(Math.abs(s.roll) < 0.05, 'levels its wings by itself');
  s.y = 600;
  let slowest = 99,
    stalled = 0;
  fly(s, 25, () => ({ power: -1, pitch: 0.7 }), flat, (t, s) => ((slowest = Math.min(slowest, s.speed)), (stalled = Math.max(stalled, s.stall)))); // prettier-ignore
  say(stalled > 0.3 && s.y > 100, `stalls at ${f(slowest * 3.6, 0)} km/h and mushes down, ${f(s.y, 0)} m left`);
  // landing: along a slope of 1 in 14, hold off at the end
  const l = begin('plane', { y: 70, speed: 32, power: 0.25 });
  const ev = fly(l, 60, (t, s) => (s.on ? { brake: 1, power: -1 } : s.y > 6 ? { pitch: (-0.075 - s.path) * 5, power: (31 - s.speed) * 0.2 } : { pitch: ((-0.012 - 0.008 * s.y) - s.path) * 7, power: -1 })); // prettier-ignore
  say(
    ev.some((q) => q[0] === 'touch') && l.speed < 1,
    `lands (${ev.map((q) => q.join(' at ')).join(', ')}) and stops after ${f(-l.z, 0)} m`,
  );
}
// ---- the paramotor
{
  const s = begin('paramotor'),
    e = fly(s, 60, () => ({ power: 1 }));
  say(e[0]?.[0] === 'liftoff' && e[0][1] < 8, `paramotor off the ground after ${e[0]?.[1]} s`);
  say(
    s.y > 50 && s.y < 160,
    `${f(s.y, 0)} m up after a minute, ${f(s.speed * 3.6, 0)} km/h, body swung ${f((s.pitch * 180) / Math.PI, 0)} degrees`,
  );
  fly(s, 3, () => ({ power: -1 }));
  const y = s.y;
  fly(s, 20, () => ({}));
  say((y - s.y) / 20 > 0.8 && (y - s.y) / 20 < 2.2, `glides down with ${f((y - s.y) / 20)} m/s`);
  const ev = fly(s, 120, (t, s) => ({ pitch: s.y < 3.2 ? 1 : 0 }));
  say(
    ev.some((q) => q[0] === 'touch'),
    `and lands softly with both brakes (${ev.map((q) => q.join(' at ')).join(', ')})`,
  );
}
// ---- the helicopter
{
  const s = begin('helicopter');
  fly(s, 12, () => ({ power: 0.6 }));
  say(s.y > 15 && Math.abs(s.x) + Math.abs(s.z) < 1, `helicopter ${f(s.y, 0)} m straight up`);
  fly(s, 6, () => ({}));
  const y = s.y;
  fly(s, 30, () => ({ pitch: -1 }));
  say(s.speed > 40 && s.speed < 75 && Math.abs(s.y - y) < 3, `${f(s.speed * 3.6, 0)} km/h forward and as high as before`);
  fly(s, 30, () => ({}));
  const v = s.speed;
  fly(s, 12, () => ({ pitch: 0.8 }));
  fly(s, 10, () => ({}));
  say(s.speed < 1.5, `slows from ${f(v * 3.6, 0)} km/h and stands still: ${f(s.speed, 2)} m/s`);
  const e = fly(s, 60, (t, s) => ({ power: -1 }));
  say(e.length === 1 && e[0][0] === 'touch', `sits down (${e.join(' ')})`);
}
// ---- the balloon
{
  const air = { ...flat, wind: (x, y, z) => wind(x, y, z, 1000, 20) },
    s = begin('balloon');
  const e = fly(s, 60, (t) => ({ power: t < 14 || t % 12 < 3 ? 1 : 0 }), air),
    d = Math.atan2(s.vx, -s.vz);
  fly(s, 120, (t) => ({ power: t % 12 < 3 ? 1 : 0 }), air);
  say(
    e[0]?.[0] === 'liftoff',
    `balloon lifts off after ${e[0]?.[1]} s, ${f(s.y, 0)} m after three minutes, drifting ${f(s.speed)} m/s`,
  );
  say(s.y > 80 && s.climb < 6, 'and does not shoot up');
  s.y = 900;
  fly(s, 120, (t, s) => ({ power: s.climb < 0 ? 1 : 0 }), air);
  say(
    Math.abs(Math.atan2(s.vx, -s.vz) - d) > 0.4,
    `another wind higher up: turned by ${f((Math.abs(Math.atan2(s.vx, -s.vz) - d) * 180) / Math.PI, 0)} degrees`,
  );
  const ev = fly(s, 900, (t, s) => ({ power: s.climb < -2.6 + 1.6 * (s.y < 60) ? 1 : s.climb > -1.2 ? -0.5 : 0 }), air);
  say(
    ev.some((q) => q[0] === 'touch' || q[0] === 'hard'),
    `comes down (${ev.map((q) => q.join(' at ')).join(', ')})`,
  );
}
// ---- the parachute
{
  const s = begin('parachute', { y: 3000 });
  fly(s, 15, () => ({}));
  say(s.vy < -48 && s.vy > -58, `falls with ${f(-s.vy)} m/s`);
  let most = 0;
  fly(
    s,
    6,
    () => ({ power: 1 }),
    flat,
    (t, s) => (most = Math.max(most, s.load)),
  );
  say(s.vy > -6 && most < 7, `open: ${f(-s.vy)} m/s, ${f(most)} g`);
  const e = fly(s, 900, (t, s) => ({ pitch: s.y < 3.5 ? 1 : 0, roll: s.y > 100 ? 0.3 : 0 }));
  say(e.at(-1)?.[0] === 'touch', `lands (${e.join(' ')})`);
  const l = begin('parachute', { y: 1000 }),
    ev = fly(l, 200, () => ({}));
  say(
    ev[0]?.[0] === 'open' && ev.at(-1)[0] !== 'crash',
    `opens by itself when forgotten (${ev.map((q) => q.join(' at ')).join(', ')})`,
  );
}
// ---- cost
{
  const s = begin('plane', { y: 500, speed: 50, power: 0.6 }),
    t0 = performance.now();
  for (let i = 0; i < 50000; i++) step(s, { roll: Math.sin(i / 90) }, flat, 0.02);
  console.log(`${((performance.now() - t0) / 50).toFixed(2)} us a step`);
}
console.log(bad ? bad + ' wrong' : 'all well');
process.exit(bad ? 1 : 0);
