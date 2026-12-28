// What lies over or stands on the asphalt near many places, for the game without a picture: a lid over the road that is more than 35 cm higher than it, or
// something solid at bumper height, both at least 60 cm inside the edge. Not what drives or is parked
//   LIST=places.json PART=0/3 FIRST=165 node tools/dev/walk/ingame.mjs 100.7730,18.7770 "$(cat tools/dev/ground/onroad.js)"      the list as for robot.js
const { readFileSync } = await import('node:fs'),
  F = await import('file://' + process.cwd() + '/js/land/frame.js'),
  list = JSON.parse(readFileSync(process.env.LIST, 'utf8')).slice(0, +process.env.FIRST || 1e9),
  [me0, of] = (process.env.PART || '0/1').split('/').map(Number),
  FAR = 110,
  g = {};
for (let i = me0; i < list.length; i += of) {
  const [E, N, yaw] = list[i];
  let [x, z] = F.toScene(E, N);
  play.me.y = solid.bare(x, z) || 0;
  play.enter('foot', { x, z, yaw, sudden: true, again: true, firm: true });
  for (let k = 0; k < 900; k++) {
    (await go(1 / 30), await wait(4));
    [x, z] = F.toScene(E, N);
    if (k > 20 && walk.body.time > 0 && Math.hypot(play.me.x - x, play.me.z - z) < 400 && solid.ready(x, z, 40)) break;
  }
  await settle(9000);
  [x, z] = F.toScene(E, N);
  solid.load(x, z, FAR);
  const found = new Map();
  let road = 0;
  for (let a = -FAR; a <= FAR; a += 1.5)
    for (let b = -FAR; b <= FAR; b += 1.5) {
      const [px, pz] = [x + a, z + b],
        s = solid.street(px, pz, 1);
      if (!s || s.class >= 6 || s.off > s.half - 0.6) continue;
      road++;
      const top = solid.ground(px, pz, s.y + 2.6, Object.assign(g, { fixed: true })).y - s.y,
        hit = top > 0.35 ? [] : solid.inside(px, pz, 0.2, s.y + 0.45, 0.8);
      if (top <= 0.35 && !hit.length) continue;
      const key = top > 0.35 ? 'lid ' + g.kind : 'wall ' + hit[0].constructor.name + ' ' + hit[0].kind,
        q = found.get(key) || found.set(key, { n: 0, most: 0, at: null, class: s.class }).get(key);
      q.n++;
      if (top > q.most || !q.at) ((q.most = Math.max(q.most, top)), (q.at = F.toCountry(px, pz).map((v) => Math.round(v))));
    }
  console.log(
    [
      '@',
      i,
      Math.round(E),
      Math.round(N),
      road + ' points',
      ...[...found].map(
        ([k, q]) => `| ${k} x${q.n} ${q.most > 0.35 ? q.most.toFixed(1) + ' m ' : ''}class ${q.class} at ${q.at}`,
      ),
    ].join(' '),
  );
}
