// Drives a car against the fronts of streets, and walks along them, in the whole game without a picture: who hangs, who is stopped, who is thrown?
//   node tools/dev/houses/along.mjs lon,lat [--streets 40] [--reach 500] [--only car|foot] [--json FILE]
// Car: 11 m/s along the lane, turned 14 degrees towards the houses, the gas held for five seconds. On foot: a run along the wall, pushed 35 degrees into it
import { writeFileSync } from 'node:fs';
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  streets = +opt('streets', 40),
  reach = +opt('reach', 500),
  only = opt('only', ''),
  file = opt('json', '');
globalThis.ALONG = async () => {
  const { E, play, solid, settle, go } = globalThis,
    signs = await import('../../../js/mod/signs.js'),
    G = await import('../../../js/engine.js'),
    cars = await import('../../../js/play/vehicles.js'),
    { hypot, atan2, sin, cos, PI, abs, round } = Math,
    { Thing } = await import('../../../js/play/wheels-thing.js'),
    { Bar } = await import('../../../js/play/shapes.js'),
    walls = Thing.prototype.walls,
    touched = [], // [metres a second before, degrees between the way and the wall, how long ago the last touch was, metres a second half a second later, where]
    from = { ...play.me },
    roads = [];
  for (const r of signs.known.values()) {
    const X = G.GX + (r.cell.cx + 0.5) * G.S,
      Z = -(G.GY + (r.cell.cy + 0.5) * G.S);
    for (const o of [...(r.D.cars || []), ...(r.D.lanes || [])])
      if (!o.h && o.c > 2 && o.c < 7.5)
        for (let i = 1; i < o.x.length; i++) {
          const p = [X + o.x[i - 1], Z - o.y[i - 1]],
            q = [X + o.x[i], Z - o.y[i]],
            l = hypot(q[0] - p[0], q[1] - p[1]);
          if (l > 28 && hypot((p[0] + q[0]) / 2 - from.x, (p[1] + q[1]) / 2 - from.z) < reach)
            roads.push({ p, dx: (q[0] - p[0]) / l, dz: (q[1] - p[1]) / l, l, w: o.w, c: o.c });
        }
  }
  roads.sort((p, q) => ((p.p[0] * 7.13 + p.p[1] * 3.71) % 1) - ((q.p[0] * 7.13 + q.p[1] * 3.71) % 1));
  const out = { car: [], foot: [], streets: roads.length },
    dt = 1 / 30;
  if (a.includes('--nobar')) Bar.prototype.out = () => false; // as it was, to compare
  let now = 0,
    last = -9,
    open = [];
  Thing.prototype.walls = function (world, fast) {
    const { v } = this.body,
      v0 = hypot(v[0], v[2]),
      [ux, uz] = [v[0] / (v0 || 1), v[2] / (v0 || 1)],
      was = this.wall?.[2] ?? 0;
    walls.call(this, world, fast);
    if (this !== globalThis.OWN?.() && globalThis.OWN) return;
    if (this.wall && this.wall[2] > was && v0 > 5 && now - last > 1) open.push([now, v0, (Math.asin(Math.min(1, Math.max(0, -(ux * this.wall[0] + uz * this.wall[1])))) * 180) / PI, [play.me.x, play.me.z, play.me.y], this.body.R[0] * this.wall[0] + this.body.R[2] * this.wall[1]]); // prettier-ignore
    if (this.wall && this.wall[2] > was) last = now;
    // what it met until then: degrees between its way and each wall, metres a second before and after
    if (this.wall && this.wall[2] > was)
      for (const o of open)
        (o[5] ??= []).push(
          `${this.touch.map((t) => round((Math.asin(Math.max(-1, Math.min(1, -(ux * t.nx + uz * t.nz)))) * 180) / PI)).join('/')}: ${v0.toFixed(1)}>${hypot(v[0], v[2]).toFixed(1)}`,
        );
  };
  for (const [n, r] of roads.slice(0, streets).entries()) {
    const side = n % 2 ? 1 : -1, // of the street, to the right of its line or the left
      sx = -r.dz * side,
      sz = r.dx * side,
      at = (t, o) => [r.p[0] + r.dx * t + sx * o, r.p[1] + r.dz * t + sz * o],
      heading = atan2(r.dx, -r.dz); // yaw of the player
    for (const how of ['car', 'foot']) {
      if (only && only !== how) continue;
      const [x, z] = at(5, how === 'car' ? 0 : r.w / 2 + 0.8),
        y = solid.ground(x, z, 1e3).y;
      play.enter('foot', { x, z, yaw: heading, again: true, sudden: true });
      await settle(4000);
      await go(0.3);
      const me = play.me,
        turn = side * (how === 'car' ? 14 : 35) * (PI / 180),
        yaw = heading + turn;
      let top = 0,
        hung = 0,
        worst = 0,
        hop = 0,
        roll = 0,
        gone = 0,
        spot = null;
      if (how === 'car') {
        play.enter('drive', { ride: 'sedan', x, z, yaw });
        await go(0.4);
        if (play.mode !== 'drive' || !play.ride) continue;
        play.ride.put?.(x, me.y + 0.1, z, PI / 2 - yaw);
        const b = play.ride.rig?.b ?? play.ride.rig;
        if (b?.v?.length) ((b.v[0] = sin(yaw) * 11), (b.v[2] = -cos(yaw) * 11));
      } else {
        play.view.yaw = yaw;
      }
      let px = me.x,
        pz = me.z,
        py = me.y;
      const track = [],
        hits = [];
      for (let t = 0; t < 5; t += dt) {
        if (how === 'foot') play.view.yaw = yaw;
        await go(dt, how === 'car' ? { gas: 1 } : { move: [0, 1], run: true });
        now += dt;
        for (const o of open.splice(0))
          if (now - o[0] < 0.5) open.push(o);
          else touched.push([+o[1].toFixed(1), round(o[2]), +(hypot(me.x - px, me.z - pz) / dt).toFixed(1), o[3].map((v) => +v.toFixed(1)), solid.inside(o[3][0], o[3][1], 2.4, o[3][2] + 0.25, 1.2).map((s) => s.constructor.name).join(), (o[5] ?? []).filter((_, i, L) => i < 3 || Math.abs(parseFloat(L[i].split('>')[1]) - parseFloat(L[i - 1].split('>')[1])) > 0.4).slice(0, 9).join('  ')]); // prettier-ignore
        const l = hypot(me.x - px, me.z - pz),
          along = (me.x - px) * r.dx + (me.z - pz) * r.dz;
        if (l > 5) break; // set down somewhere else
        gone += along;
        if (t > 0.5) {
          hop = Math.max(hop, abs(me.y - py) / dt);
          hung = l < 0.35 * dt ? hung + dt : 0;
          if (hung > worst) ((worst = hung), (spot = [me.x, me.y, me.z].map((v) => +v.toFixed(1))));
        }
        const was = track.at(-1) ?? 0;
        if (l / dt < was - 1.5 || (hung > 0.5 && hits.length < 1))
          hits.push(
            `${was} > ${(l / dt).toFixed(1)}: ` +
              [
                ...new Set([
                  ...solid
                    .inside(me.x, me.z, how === 'car' ? 2.6 : 0.6, me.y + 0.25, 1.2)
                    .map((s) => `${s.constructor.name}${s.home ? ' house' : ''} ${s.kind ?? ''}`),
                  ...cars
                    .solids(me.x, me.z, 1)
                    .filter((o) => o !== play.ride && hypot(o.x - me.x, o.z - me.z) < 5.5 && hypot(o.x - me.x, o.z - me.z) > 0.3)
                    .map((o) => 'vehicle ' + (o.ride?.from ?? '')),
                ]),
              ].join(', '),
          );
        top = Math.max(top, l / dt);
        track.push(+(l / dt).toFixed(1));
        const up = play.ride?.rig?.b?.R?.[4];
        if (how === 'car' && up !== undefined) roll = Math.max(roll, 1 - up);
        [px, py, pz] = [me.x, me.y, me.z];
      }
      out[how].push({ x: +x.toFixed(1), z: +z.toFixed(1), c: r.c, w: +r.w.toFixed(1), l: round(r.l), top: +top.toFixed(1), gone: +gone.toFixed(1), hung: +worst.toFixed(2), hop: +hop.toFixed(1), roll: +roll.toFixed(2), spot, hits: hits.slice(0, 4), turned: round((((me.yaw - heading) * 180) / PI + 540) % 360) - 180, v: track.filter((_, i) => i % 10 === 0) }); // prettier-ignore
    }
  }
  const med = (L) => [...L].sort((p, q) => p - q)[L.length >> 1];
  for (const how of ['car', 'foot']) {
    const L = out[how];
    if (!L.length) continue;
    const hung = L.filter((q) => q.hung > 1);
    console.log(`${how}: ${L.length} streets, hung for more than a second ${hung.length}, came along ${med(L.map((q) => q.gone))} m in the middle, thrown up faster than 3 m/s ${L.filter((q) => q.hop > 3).length}, tilted ${L.filter((q) => q.roll > 0.2).length}`); // prettier-ignore
    for (const q of L.filter((q) => q.hung > 1 || q.hop > 3 || q.roll > 0.2).slice(0, 25)) console.log(' ', JSON.stringify(q));
  }
  for (const [lo, hi] of [
    [0, 12],
    [12, 25],
    [25, 45],
    [45, 91],
  ]) {
    const T = touched.filter((q) => q[1] >= lo && q[1] < hi),
      kept = T.map((q) => Math.min(1.2, q[2] / q[0]));
    if (T.length) console.log(`touched at ${lo} to ${hi} degrees: ${T.length}, half a second later it has ${round(med(kept) * 100)} % of its speed in the middle, less than half ${kept.filter((k) => k < 0.5).length}`); // prettier-ignore
  }
  for (const q of touched.filter((q) => q[1] < 25 && q[2] < q[0] / 2).slice(0, 14))
    console.log('  glancing, but stopped', JSON.stringify(q));
  out.touched = touched;
  if (file) writeFileSync(file, JSON.stringify(out));
  return `${roads.length} pieces of street`;
};
process.argv.splice(2, Infinity, a[0], 'return ALONG()');
await import('../walk/ingame.mjs');
