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
// where the vehicle says it is at the moment it becomes yours: the camera reads this before the first step
let born = 1e9;
const tell = play.tell;
play.tell = (what, ride, ...more) => {
  if (what === 'ride' && ride) born = Math.hypot(ride.matrix.elements[12] - q.x, ride.matrix.elements[14] - q.z);
  return tell(what, ride, ...more);
};
// a body that only writes down where it is told to sit: without one, whatever is wrong there would go unnoticed
const sat = [];
play.hero = { show() {}, hide() {}, head() {}, sit: (r) => sat.push([r.way, r.side, !!r.hinge]) };
for (const ride of ['taxi', 'tuktuk', 'scooter', 'van']) {
  born = 1e9;
  sat.length = 0;
  try {
    play.enter('drive', { ride, x: q.x, z: q.z, y: solid.ground(q.x, q.z, 0).y, yaw, again: true });
    tick(1);
    check(ride, 'is here from the first picture on', born < 25, `${born.toFixed(0)} m off`);
    check(ride, 'is at the wheel', play.mode === 'drive' && play.ride);
    if (ride !== 'scooter') {
      // set down on the bare ground before the street was there, which then comes to lie over it
      const low = play.me.y,
        top = low + 1.6,
        late = (x, z, y) => (y > top - 1.2 ? { y: top, kind: 'asphalt' } : null);
      solid.layers.push(late);
      tick(1.5);
      check(ride, 'comes up out of the street', Math.abs(play.me.y - top) < 0.15, `${(play.me.y - low).toFixed(2)} m`);
      solid.layers.splice(solid.layers.indexOf(late), 1);
      tick(2);
    }
    tick(1.5, { gas: 1 });
    const gone = Math.hypot(play.me.x - q.x, play.me.z - q.z);
    check(ride, 'drives off', gone > 1, `${gone.toFixed(1)} m`);
    tick(2.5, { brake: true });
    go(0.05, { use: true });
    tick(4);
    check(ride, 'lets you out', play.mode === 'foot', play.mode);
    check(
      ride,
      'has a body in it all the way',
      sat.length > 60 && sat.every(([w]) => w >= 0 && w <= 1),
      `${sat.length} pictures`,
    );
    check(ride, 'lets it out by degrees', sat.filter(([w]) => w > 0 && w < 1).length > 5);
    if (ride === 'taxi')
      check(
        ride,
        'has a door that opens',
        sat.every((q) => q[2]),
      );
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
{
  // beside your own car a stranger's passes, and stops: the offer is never the one that drives by, and yours goes first
  const { V, Tr } = await import('../dev/drive/game.mjs'),
    { x, z } = play.me,
    y = play.me.y;
  V.stands.length = 0;
  Tr.sim.cars.clear();
  V.near(x, y, z, 3.9); // the short list of the cars near by (js/traffic/about.js) hears that the road is empty
  const mine = V.leave({ id: 'taxi', x: x + 3.2, z, y, a: 0, mine: true }),
    other = { k: mine.k, x, rx: x, y: -z - 1.6, ry: -z - 1.6, h: y, rh: y, an: 0, v: 4, vr: 0, tone: 0, sd: 0.4, wb: 2.6 };
  Tr.sim.cars.add(other);
  const get = () => V.near(x, y, z, 3.9);
  check('offer', 'is your own car while another drives by', get()?.ride.v === mine);
  other.v = 0;
  check('offer', 'is your own car though a stranger stands nearer', get()?.ride.v === mine);
  V.stands.length = 0;
  other.v = 1;
  check('offer', 'is nothing when somebody only drives by', !get());
  other.v = 0.2;
  const o = get();
  check('offer', 'is who has stopped', o?.ride.v === other && V.still(o));
  other.x = other.rx = x + 30;
  check('offer', 'is over when it has driven on', !V.still(o));
}
console.log(bad ? `${bad} faults` : 'getin ok');
process.exit(bad ? 1 : 0);
