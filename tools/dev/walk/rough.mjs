// Somebody who plays roughly, on foot, in Node: runs, jumps, climbs, falls off roofs, swims, turns at every moment. Is there a spot where one hangs fast, or falls through?
//   node tools/dev/walk/rough.mjs lon,lat [lon,lat ...] [--minutes 4] [--seed 5]        far from Bangkok the page opens there and one travels
// Every eight seconds: does one get away from here in any of eight directions, with a jump or by letting go? Ends with 1 when one did not.
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? +a.splice(a.indexOf('--' + k), 2)[1] : d),
  minutes = opt('minutes', 4),
  places = ((n) => n)(a.filter((q) => /^-?\d/.test(q)));
let seed = opt('seed', 5);
places.splice(0, places.length, ...a.filter((q) => /^\d+\.\d+,/.test(q)));
process.argv.splice(2, 99, places[0]);
process.env.OPEN ??= '100.5335,13.7457';
globalThis.STAY = true;
await import('./ingame.mjs');
const { play, walk, solid, land, O, go, settle, B } = globalThis,
  m = await import('../../../js/play/index.js'),
  { geo, toCountry } = await import('../../../js/land/frame.js'),
  dice = (p = 0, q = 1) => ((seed = (seed * 48271) % 2147483647), p + ((q - p) * seed) / 2147483647),
  bad = [],
  at = () => {
    const [E, N] = toCountry(play.me.x, play.me.z);
    return `${E.toFixed(1)},${N.toFixed(1)} y ${play.me.y.toFixed(1)} ${walk.body.mode}`;
  },
  say = (...q) => (bad.push(q.join(' ')), console.log('  !!', ...q));
let fell = 0,
  swam = 0,
  high = 0;
const watch = () => {
  const { me } = play;
  if (![me.x, me.y, me.z].every(Number.isFinite)) say('NOT A NUMBER');
  const under = land.at(me.x, me.z) - me.y;
  if (
    under > 1.5 &&
    walk.body.mode !== 'swim' &&
    solid.ground(me.x, me.z, me.y).kind !== 'water' &&
    !(solid.wet(me.x, me.z) > me.y - 3)
  )
    fell++;
  else fell = 0;
  if (fell === 30) say('under the ground', at());
  swam += walk.body.mode === 'swim';
  high = Math.max(high, me.y - land.at(me.x, me.z));
};
const part = async (secs, i) => {
  for (let t = 0; t < secs; t += 0.2)
    (await go(0.2, { ...i, jump: i.jump && t === 0, look: (i.look ?? [0, 0]).map((v) => (v * 0.2) / secs) }), watch());
};
for (const p of places) {
  const [lon, lat] = p.split(',').map(Number),
    [x, z] = m.toScene(...geo(lon, lat));
  play.enter('foot', { x, z });
  for (let k = 0; k < 40 && !(walk.body.time > 0 && k > 3); k++) (await settle(1500), await go(0.1));
  let metres = 0;
  const n = bad.length;
  let roofs = 0,
    rides = 0;
  for (let t = 0, turn = 0; t < minutes * 60; turn++) {
    if (turn % 4 === 1) {
      // from a roof near by, over its edge
      for (let k = 0; k < 40; k++) {
        const u = play.me.x + dice(-40, 40),
          v = play.me.z + dice(-40, 40),
          g = solid.ground(u, v, land.at(u, v) + dice(5, 40));
        if (g.y < land.at(u, v) + 4 || g.water != null) continue;
        play.enter('foot', { x: u, z: v, y: g.y, yaw: dice(0, 6) });
        await go(0.6);
        roofs++;
        await part(6, { move: [0, 1], run: true, jump: true });
        t += 6.6;
        break;
      }
    } else if (turn % 4 === 3) {
      // into something that stands wherever there is room, a few metres, and out again
      const id = ['sedan', 'scooter', 'tuktuk', 'van', 'pickup'][Math.floor(dice(0, 5))];
      play.enter('drive', { ride: id, again: true });
      await go(2);
      await go(dice(0.5, 5), { move: [dice(-1, 1), dice() < 0.8 ? 1 : -1] });
      await go(1.5, { brake: true });
      for (let k = 0; k < 4 && play.mode === 'drive'; k++) (await go(0.3, { use: true }), await go(2));
      if (play.mode === 'drive') say('cannot get out of', id, at());
      rides++;
      t += 8;
    }
    for (let k = 0; k < 5; k++) {
      const s = dice(0.6, 2.4),
        q = [play.me.x + O.x, play.me.z + O.z];
      await part(s, { move: dice() < 0.8 ? [dice(-0.4, 0.4), 1] : [dice(-1, 1), dice(-1, 1)], run: dice() < 0.7, jump: dice() < 0.55, use: dice() < 0.06, look: [dice() < 0.3 ? dice(-170, 170) : dice(-40, 40), 0] }); // prettier-ignore
      metres += Math.hypot(play.me.x + O.x - q[0], play.me.z + O.z - q[1]);
      t += s;
    }
    if (play.mode !== 'foot') {
      await go(1.5, { use: true });
      if (play.mode !== 'foot') (play.enter('foot', { x: play.me.x, z: play.me.z }), await go(1));
      continue;
    }
    const q = [play.me.x + O.x, play.me.z + O.z, at()];
    let best = 0;
    for (let k = 0; k < 9 && best < 1.5; k++) {
      await part(1.3, { move: [0, 1], jump: k > 2, run: true, look: [k ? 47 : 0, 0] });
      best = Math.max(best, Math.hypot(play.me.x + O.x - q[0], play.me.z + O.z - q[1]));
      t += 1.3;
    }
    if (best < 1.5) {
      say('stuck', q[2], 'got only', best.toFixed(1), 'm');
      play.enter('foot', { x: x + dice(-60, 60), z: z + dice(-60, 60) });
      await go(1);
    }
  }
  console.log(
    `${p}: ${metres.toFixed(0)} m, swam ${(swam / 5).toFixed(0)} s, ${high.toFixed(1)} m up at most, ${roofs} roofs, ${rides} rides, ${bad.length - n} faults`,
  );
  swam = high = 0;
}
process.exit(bad.length ? 1 : 0);
