// Somebody walks ahead of a car in a narrow soi, at its edge, half way in and in its middle, or stands there: how long is the car behind them, does it
// get past, how near does it come, how often does it hoot?
//   node tools/dev/walk/ingame.mjs 100.5835,13.7325 "$(cat tools/dev/walk/soi.js)"
const { sim } = B.Tr,
  ways = new Set();
for (let k = 0; k < 20; k++) {
  await go(0.5);
  for (const v of sim.cars) ways.add(v.lane.way);
}
for (const w of [...ways]) for (const q of [...w.from.out, ...w.to.out, ...w.from.in, ...w.to.in]) ways.add(q);
const good = [...ways]
  .filter(
    (w) =>
      w.on &&
      !w.dead &&
      w.c > 4 &&
      w.e.w < 7 &&
      w.len > 70 &&
      w.lanes.some((l) => !l.moto) &&
      Math.abs(Math.atan2(Math.sin(w.a1 - w.a0), Math.cos(w.a1 - w.a0))) < 0.1,
  )
  .sort((a, b) => a.e.w - b.e.w);
const picks = [0, 0.3, 0.6, 0.9].map((f) => good[Math.floor(f * good.length)]).filter(Boolean);
const out = [`${ways.size} ways, ${good.length} narrow and straight`];
let hoots = 0;
play.on('hoot', () => hoots++);
for (const w of picks)
  for (const [name, side, speed] of [
    ['edge', 0.9, 0.45],
    ['half in', 0.5, 0.45],
    ['middle', 0, 0.45],
    ['jogs in the middle', 0, 1],
    ['stands at the edge', 0.9, 0],
    ['stands in the middle', 0, 0],
  ]) {
    const lane = w.lanes.find((l) => !l.moto),
      o = Math.sign(lane.o || 1) * side * (w.e.w / 2 - 0.35),
      [x, y, h, yaw] = sim.point(w, 24, o);
    play.enter('foot', { x, z: -y, y: h + 0.1, yaw: Math.PI / 2 - yaw, sudden: true, again: true });
    await go(0.3);
    for (const v of [...lane.q]) sim.leave(v);
    const v = sim.place(lane, 8, { ...sim.outfit(w.c, false), sd: 0.4 }, 60);
    hoots = 0;
    let past = 0,
      near = 99,
      still = 0,
      t = 0,
      hit = false;
    const max = w.len - 32;
    for (; t < 30 && !past && sim.cars.has(v); t += 0.1) {
      await go(0.1, { move: [0, speed] });
      const b = walk.body,
        dx = b.x - v.x,
        dy = -b.z - v.y,
        c = Math.cos(v.an),
        s = Math.sin(v.an),
        a = dx * c + dy * s,
        l = Math.abs(dx * s - dy * c);
      hit ||= b.mode === 'down';
      if (a < v.nose && a > v.nose - v.L) near = Math.min(near, l - v.W / 2);
      if (a < v.nose - v.L) past = t;
      if (v.v < 0.2) still += 0.1;
      if (speed && Math.hypot(b.x - x, -b.z - y) > max) break;
    }
    out.push(
      `way ${w.e.w.toFixed(1)} m wide, ${w.e.ways.length} ways, ${w.len.toFixed(0)} long, ${v.k} ${v.W.toFixed(1)} | ${name}: ${past ? 'past after ' + past.toFixed(1) + ' s, ' + near.toFixed(2) + ' m beside' : 'not past in ' + t.toFixed(0) + ' s'}, still ${still.toFixed(0)} s, hoots ${hoots}${hit ? ', RUN OVER' : ''}`,
    );
  }
return '\n' + out.join('\n');
