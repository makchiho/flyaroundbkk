// Gets into things and out again in a made-up street of Yaowarat: no picture, but the whole mode with its doors, seats and ways out.
// node tools/test/getin.mjs [-v]   says `getin ok`
await import('../dev/drive/hook-game.mjs');
const { play, solid, X, Z, go } = await import('../dev/drive/game.mjs');
const { runPlain } = await import('../../js/hooks.js');
const loud = process.argv.includes('-v');
let bad = 0;
const check = (id, what, ok, value = '') => {
  if (!ok) bad++;
  if (!ok || loud) console.log(`${ok ? 'ok  ' : 'BAD '} ${id} ${what} ${value}`);
};
solid.load(X, Z, 90);
const q = solid.street(X, Z, 60),
  yaw = Math.atan2(q.dx, -q.dz),
  tick = (s, hands) => {
    for (let t = 0; t < s; t += 0.5) {
      runPlain();
      go(0.5, hands);
    }
  };
for (const ride of ['taxi', 'tuktuk', 'scooter', 'van']) {
  try {
    play.enter('drive', { ride, x: q.x, z: q.z, y: solid.ground(q.x, q.z, 0).y, yaw, again: true });
    tick(1);
    check(ride, 'is at the wheel', play.mode === 'drive' && play.ride);
    tick(1.5, { gas: 1 });
    const far = Math.hypot(play.me.x - q.x, play.me.z - q.z);
    check(ride, 'drives off', far > 1, `${far.toFixed(1)} m`);
    tick(2.5, { brake: true });
    go(0.05, { use: true });
    tick(4);
    check(ride, 'lets you out', play.mode === 'foot', play.mode);
    const g = solid.ground(play.me.x, play.me.z, play.me.y);
    check(
      ride,
      'puts you on the ground',
      Math.abs(play.me.y - g.y) < 0.4 && Number.isFinite(play.me.yaw),
      `${(play.me.y - g.y).toFixed(2)}`,
    );
  } catch (e) {
    check(ride, 'threw', false, e.stack.split('\n').slice(0, 3).join(' | '));
  }
}
console.log(bad ? `${bad} faults` : 'getin ok');
process.exit(bad ? 1 : 0);
