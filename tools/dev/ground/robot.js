// Drives, falls, swims and walks at many places, one after the other, in the whole game without a picture, and writes down where the ground fails:
//   [ONLY=5,18] LIST=places.json PART=0/3 OUT=found.jsonl node tools/dev/walk/ingame.mjs 100.7730,18.7770 "$(cat tools/dev/ground/robot.js)"
// places.json: [[E, N, heading (radians, clockwise from north), kind], ...]; what OUT holds already is not done again. A line a place:
//   { i, E, N, kind, ride, km, top, bad: [[what, E, N, seconds, more], ...] }
//   under    below the land and below what one can stand on      hover   upright, no wheel on the ground and not falling
//   stuck    gas, then reverse: neither moves it                 blocked gas alone does not, reverse does
//   thrown   lifted by more than 1.5 m by something on the way   over    on its side or roof for more than 4 s
//   step     the road ahead rises or drops by over 40 cm         wetroad a street under water
//   late     the ground came after the wheels, seconds            back    set down somewhere else by the game, and what it said
//   fallen   on foot out of the air: not on the ground after 9 s  sunk    a car in the water is not back on dry ground after 6 s
//   noshore  swimming straight for the nearest bank, and four other ways: never out
const { readFileSync, appendFileSync, existsSync } = await import('node:fs');
const js = (f) => import('file://' + process.cwd() + '/js/' + f),
  { state_ } = await js('play/drive.js'),
  F = await js('land/frame.js'),
  { list: sites } = await js('th/list.js'),
  list = JSON.parse(readFileSync(process.env.LIST, 'utf8')),
  [me0, of] = (process.env.PART || '0/1').split('/').map(Number),
  OUT = process.env.OUT,
  done = new Set(existsSync(OUT) ? readFileSync(OUT, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).i) : []), // prettier-ignore
  only = process.env.ONLY?.split(',').map(Number), // these places of the list and no others
  { hypot, abs, min, max, sin, cos, atan2, PI } = Math,
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  RIDES = ['sports', 'pickup', 'scooter', 'sedan', 'tuktuk', 'offroad', 'bus'],
  DT = 1 / 30,
  { me } = play;
let said = '',
  seed = 1;
play.on('hint', (t) => (said = t?.en || ''));
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  r1 = (v) => +(+v).toFixed(1),
  at = () => F.toCountry(me.x, me.z).map(r1);
// one frame. Where the ground ahead is not there yet the clock runs no faster than a player's
async function frame(i, look = 90) {
  for (const q in hand) delete hand[q];
  Object.assign(hand, { move: [0, 0], look: [0, 0] }, i);
  const t = performance.now(),
    v = hypot(me.vx, me.vz);
  step(DT);
  const k = v > 3 ? look / v : 0;
  if (!solid.ready(me.x + me.vx * k, me.z + me.vz * k, 20) || !solid.ready(me.x, me.z, 20))
    await wait(max(0, DT * 1000 - (performance.now() - t)));
  else await wait(0);
}
// what stands about the vehicle: shapes that do not move, and the traffic
const what = (x, y, z, rig) => {
  const c = {};
  for (const s of solid.inside(x, z, 2.6, y + 0.45, 1.2)) c[s.constructor.name + ' ' + (s.kind || '')] = 1;
  const h = rig.body.heading,
    cars = play.vehicles.solids(x + cos(h) * 3, z - sin(h) * 3, 3.5, []).filter((b) => b.id !== state_()?.stand);
  for (const b of cars) c[b.ride?.from || 'vehicle'] = 1;
  return Object.keys(c).join('+') || 'nothing';
};
const fresh = (E, N) => F.toScene(E, N);
async function stand(E, N, yaw, ride) {
  const [x, z] = fresh(E, N);
  me.y = solid.bare(x, z) || 0;
  play.enter(ride ? 'drive' : 'foot', { x, z, yaw, ride, sudden: true, again: true, firm: true });
  for (let k = 0; k < 900; k++) {
    await frame({});
    await wait(4);
    if (k > 5 && (ride ? play.ride && state_()?.phase === 'go' : walk.body.time > 0) && solid.ready(me.x, me.z, 40)) return true;
  }
  return false;
}
for (let i = me0; i < list.length; i += of) {
  if (done.has(i) || (only && !only.includes(i))) continue;
  const [E0, N0, yaw0, kind] = list[i],
    bad = [],
    note = (what, sec = 0, more = '') => {
      const p = at(),
        was = bad.find((b) => b[0] === what && hypot(b[1] - p[0], b[2] - p[1]) < 25);
      if (was) was[3] = max(was[3], r1(sec));
      else if (bad.length < 40) bad.push([what, ...p, r1(sec), more]);
    };
  seed = 1 + i * 7919;
  const ride = RIDES[i % RIDES.length];
  let km = 0,
    top = 0,
    ok = await stand(E0, N0, yaw0, ride);
  if (!ok) note('nostart', 0, play.mode);
  await settle(2500);
  // ---- at the wheel: along the street as fast as it goes, then across whatever there is ----
  const drive = async (seconds, wild) => {
    let hung = 0,
      hang = { x: me.x, z: me.z },
      air = 0,
      low = 0,
      side = 0,
      late = 0,
      takeoff = null,
      turn = 0,
      last = [me.x, me.y, me.z];
    for (let t = 0; t < seconds; t += DT) {
      const s0 = state_();
      if (!s0?.rig?.wheels) return note('noride', t, play.mode);
      const { rig } = s0,
        v = max(0, rig.speed),
        head = PI / 2 - rig.body.heading;
      let steer = 0,
        gas = 1,
        back = 0;
      if (wild) {
        if (rnd() < DT * 0.7) turn = rnd() < 0.5 ? 0 : (rnd() - 0.5) * 1.2;
        steer = turn;
      } else {
        const d = 9 + v * 0.7,
          s = solid.street(me.x + sin(head) * d, me.z - cos(head) * d, 30);
        if (s) {
          // its left half, the way it goes
          const f = s.dx * sin(head) - s.dz * cos(head) < 0 ? -1 : 1,
            o = min(2.6, s.half * 0.5) * f,
            tx = s.x + s.dz * o,
            tz = s.z - s.dx * o,
            off = wrap(atan2(tx - me.x, -(tz - me.z)) - head);
          steer = max(-1, min(1, off * 2.2));
          if (abs(off) > 0.5 && v > 9) ((gas = 0), (back = 1));
        }
      }
      await frame({ gas, back, steer });
      const { x, y, z } = me,
        rig1 = state_()?.rig;
      if (!rig1) continue;
      const moved = hypot(x - last[0], z - last[2]);
      if (moved > max(4, v * DT * 3) || abs(y - last[1]) > 5) {
        note('back', t, said || 'no word');
        said = '';
        hang = { x, z };
        hung = air = low = side = 0;
        takeoff = null;
      } else km += moved / 1000;
      top = max(top, v * 3.6);
      const g = solid.ground(x, z, y + 1, { fixed: true }),
        bare = solid.bare(x, z);
      low = g.y - y > 0.5 && bare - y > 0.5 ? low + DT : 0;
      if (low > 0.25) note('under', low, r1(bare - y));
      const wheels = rig1.wheels.some((w) => w.on);
      air = !wheels && abs(me.vy) < 0.3 && rig1.wading < 0.5 ? air + DT : 0;
      if (air > 0.7 && rig1.body.R[4] > 0.7) note('hover', air, r1(y - g.y) + ' m, ' + what(x, y, z, rig1) + ', up ' + r1(rig1.body.R[4]));
      if (wheels) takeoff = y;
      else if (takeoff !== null && y - takeoff > 1.5) note('thrown', y - takeoff, ride + ' ' + (v * 3.6).toFixed(0) + ' km/h');
      side = rig1.body.R[4] < 0.4 && !rig1.down ? side + DT : 0;
      if (side > 4) note('over', side, ride);
      if (!solid.ready(x, z, 6)) (late += DT) > 0.4 && note('late', late, (v * 3.6).toFixed(0) + ' km/h');
      else late = 0;
      const s = solid.street(x, z, 1);
      if (s && s.off < s.half && wheels) {
        if (g.water !== null && g.water - g.y > 0.05 && g.y - y > -0.5) note('wetroad', g.water - g.y, 'class ' + s.class);
        if (!wild && v > 2) {
          let h = g.y;
          for (let k = 0.5; k < 8; k += 0.5) {
            const px = x + (me.vx / v) * k,
              pz = z + (me.vz / v) * k,
              q = solid.street(px, pz, 1);
            if (!q || q.off > q.half - 0.3) break;
            const n = solid.ground(px, pz, h, { fixed: true });
            if (abs(n.y - h) > 0.4) {
              note('step', abs(n.y - h), `${r1(q.y - s.y)}, class ${s.class}, ${n.kind}`);
              break;
            }
            h = n.y;
          }
        }
      }
      last = [x, y, z];
      if (hypot(x - hang.x, z - hang.z) > 1.5) ((hang = { x, z }), (hung = 0));
      else if ((hung += DT) > 3) {
        const o = what(x, y, z, rig1),
          p0 = [x, z],
          k0 = rnd() < 0.5 ? -1 : 1;
        for (let k = 0; k < 75; k++) await frame({ back: 1, steer: k0 });
        const far = hypot(me.x - p0[0], me.z - p0[1]);
        note(
          far > 1.5 ? 'blocked' : 'stuck',
          3,
          `${ride}, ${g.kind}${g.water !== null ? ' in water' : ''}, at ${o}, up ${r1(rig1.body.R[4])}, wheels ${rig1.wheels.filter((w) => w.on).length}`,
        );
        hang = { x: me.x, z: me.z };
        last = [me.x, me.y, me.z];
        hung = 0;
      }
    }
  };
  if (ok) {
    await drive(14, false);
    await drive(9, true);
  }
  // ---- water within reach: the car into it, then a swimmer ----
  const deep = [];
  for (let r = 12; r <= 110; r += 7)
    for (let a = 0; a < 20; a++) {
      const x = me.x + sin((a * PI) / 10) * r,
        z = me.z - cos((a * PI) / 10) * r,
        w = solid.wet(x, z);
      if (w !== null && w - solid.ground(x, z, w - 1.3).y > 1.7) deep.push([x, z, w]);
    }
  if (ok && deep.length && play.ride?.put) {
    const [x, z, w] = deep[0];
    play.ride.put(x, w + 0.5, z, 0);
    let t = 0;
    for (; t < 6; t += DT) {
      await frame({ gas: 1 });
      if (t > 1 && solid.wet(me.x, me.z) === null) break;
    }
    if (t >= 6) note('sunk', t, said);
  }
  if (deep.length) {
    const [x, z, w] = deep[Math.floor(rnd() * deep.length)],
      from = F.toCountry(x, z);
    // the nearest dry ground
    let best = null;
    for (let r = 2; r < 60 && !best; r += 2)
      for (let a = 0; a < 24 && !best; a++) {
        const px = x + sin((a * PI) / 12) * r,
          pz = z - cos((a * PI) / 12) * r;
        if (solid.wet(px, pz) === null) best = [(a * PI) / 12, r];
      }
    if (best) {
      let out = 0;
      const tried = [];
      for (const turn of [0, 0.6, -0.6, 1.3, PI]) {
        const [sx, sz] = F.toScene(...from);
        play.enter('foot', { x: sx, z: sz, y: w - 1.2, yaw: best[0] + turn, sudden: true, again: true, firm: true });
        await frame({});
        for (let k = 0; k < 400 && play.descent?.active?.(); k++) (await frame({}), await wait(3));
        walk.put(...F.toScene(...from), best[0] + turn, w - 1.2);
        let t = 0,
          dry = 0;
        const T = best[1] * (turn ? 2.5 : 1) * 1.1 + 14;
        for (; t < T && dry < 0.6; t += DT) {
          camera.view.yaw = best[0] + turn;
          await frame({ move: [0, 1], run: true, jump: Math.round(t / DT) % 20 === 0 });
          dry = !/swim|dive|climb/.test(walk.body.mode) && solid.wet(me.x, me.z) === null ? dry + DT : 0;
        }
        if (dry >= 0.6) {
          out = 1;
          break;
        }
        tried.push(walk.body.mode + ' ' + at());
      }
      if (!out) note('noshore', best[1], tried.join('; '));
      else if (tried.length) note('hardshore', tried.length, tried.join('; '));
    }
  }
  // ---- out of the air on foot, then a run ----
  for (let n = 0; n < 2; n++) {
    const [x0, z0] = F.toScene(E0, N0),
      a = rnd() * 6.283,
      r = rnd() * 70,
      x = x0 + sin(a) * r,
      z = z0 + cos(a) * r;
    if (play.mode !== 'foot') play.enter('foot', { x, z, sudden: true, again: true, firm: true });
    await frame({});
    for (let k = 0; k < 300 && !solid.ready(x, z, 12); k++) (solid.near(x, z), await wait(5));
    walk.put(x, z, a, solid.bare(x, z) + 45);
    let t = 0;
    for (; t < 9 && (t < 0.3 || walk.body.mode === 'air' || walk.body.mode === 'down'); t += DT) await frame({});
    const under = solid.bare(me.x, me.z) - me.y,
      wet = solid.wet(me.x, me.z);
    if (t >= 9) note('fallen', t, walk.body.mode);
    if (under > 0.6 && wet === null && solid.ground(me.x, me.z, me.y + 1).y - me.y > 0.5)
      note('under', t, 'on foot ' + r1(under));
    let hung = 0,
      from = [me.x, me.z];
    camera.view.yaw = a;
    for (let k = 0; k < 240; k++) {
      await frame({ move: [0, 1], run: true });
      const b = solid.bare(me.x, me.z) - me.y;
      if (b > 0.6 && solid.wet(me.x, me.z) === null && solid.ground(me.x, me.z, me.y + 1).y - me.y > 0.5)
        note('under', k * DT, 'running ' + r1(b));
      if (hypot(me.x - from[0], me.z - from[1]) > 0.7) ((from = [me.x, me.z]), (hung = 0));
      else if ((hung += DT) > 1.2) {
        // held up: is there a way out at all?
        let free = 0;
        for (let q = 1; q < 8 && !free; q++) {
          camera.view.yaw = a + (q * PI) / 4;
          const p = [me.x, me.z];
          for (let w = 0; w < 24; w++) await frame({ move: [0, 1], run: true, jump: w === 4 });
          free = hypot(me.x - p[0], me.z - p[1]) > 1;
        }
        if (!free) note('stuckfoot', 7, walk.body.mode + ' ' + walk.body.kind);
        hung = 0;
        from = [me.x, me.z];
        camera.view.yaw = a + rnd() * 6;
      }
    }
  }
  appendFileSync(OUT, JSON.stringify({ i, E: E0, N: N0, kind, ride, km: +km.toFixed(2), top: Math.round(top), bad }) + '\n');
}
return 'done';
