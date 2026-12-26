window.goCar = (want, far = 5) => {
  const all = play.vehicles
    .solids(play.me.x, play.me.z, 70)
    .filter((b) => b.ride.from === 'parked' && (!want || want.includes(b.ride.id)));
  all.sort((a, b) => Math.hypot(a.x - play.me.x, a.z - play.me.z) - Math.hypot(b.x - play.me.x, b.z - play.me.z));
  const b = all[0];
  if (!b)
    return (
      'none of ' +
      play.vehicles
        .solids(play.me.x, play.me.z, 70)
        .map((q) => q.ride.from + ':' + q.ride.id)
        .join()
    );
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw),
    u = -b.hl - 1.5,
    w = b.hw + far - 3.5;
  const x = b.x + c * u + s * w,
    z = b.z - s * u + c * w,
    g = solid.ground(x, z, b.y0 + 1);
  play.enter('foot', { x, z, y: g.y, yaw: Math.atan2(b.x - x, -(b.z - z)) });
  return [all.length, b.ride.id, x, z, g.y, b.y0].join(' ');
};
window.tell = () => {
  const r = play.ride,
    d = play.me;
  return JSON.stringify({
    mode: play.mode,
    offer: play.offer && play.offer.id + ' ' + play.offer.en,
    ride: r && [r.id, +r.kmh.toFixed(1), r.gear, +r.revs.toFixed(2), +r.steer.toFixed(2)],
    at: [d.x, d.y, d.z, d.yaw].map((q) => +q.toFixed(2)),
    stands: play.vehicles.stands.map((s) => [s.id, s.x, s.y, s.z].map((q) => (q.toFixed ? +q.toFixed(1) : q)).join('/')),
    body: play.body.mode,
  });
};
