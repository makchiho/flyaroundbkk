// How far ahead the ground is ready while one races over it, for the game without a picture (tools/dev/walk/ingame.mjs), at the speed of the clock:
//   AT='[[E,N,yaw,speed,up,seconds],...]' node tools/dev/walk/ingame.mjs 100.6,14.35 "$(cat tools/dev/ground/ahead.js)"      yaw in degrees, 0 north; speed m/s; up m
// For every window of heights (h0 the finest) and of covers (c0): how far round the eye it is let in, in the middle and at worst, beside how far it can be.
// And points 60 to 700 m ahead, looked at ten times a second: how near the eye the drawn ground still moved by over 30 cm, or the water came or went.
const js = (f) => import('file://' + process.cwd() + '/js/' + f),
  F = await js('land/frame.js'),
  { levels } = await js('land/index.js'),
  cover = await js('land/cover.js'),
  { cutLand } = await js('cut.js'),
  out = [];
for (const [E1, N1, deg, v, up, secs] of JSON.parse(process.env.AT)) {
  const a = (deg * Math.PI) / 180,
    all = [...levels.map((w, l) => ['h' + l, w]), ...cover.layers.map((w, l) => ['c' + l, w])],
    low = new Map(all.map(([k]) => [k, []])),
    seen = new Map(),
    moved = [],
    long = [];
  let [e, n] = [E1, N1];
  play.enter('foot', { x: F.toScene(e, n)[0], z: F.toScene(e, n)[1], yaw: a, sudden: true, again: true, firm: true });
  for (let k = 0; k < 900; k++) {
    (await go(1 / 30), await wait(4));
    if (k > 20 && Math.hypot(play.me.x - F.toScene(e, n)[0], play.me.z - F.toScene(e, n)[1]) < 300 && walk.body.time > 0) break;
  }
  await settle(15000);
  let was = performance.now(),
    y = cutLand(...F.toScene(e, n)) + up;
  const start = was;
  for (let k = 0; was - start < secs * 1000; k++) {
    await wait(Math.max(1, 33 - (performance.now() - was)));
    const now = performance.now(),
      dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    e += Math.sin(a) * v * dt;
    n += Math.cos(a) * v * dt;
    const [x, z] = F.toScene(e, n);
    y += (Math.max(cutLand(x, z), land.water(x, z) ?? -9) + up - y) * Math.min(1, dt * 4);
    Object.assign(play.me, { x, z, y });
    E.camera.position.set(x, y, z);
    E.camera.rotation.set(0, -a, 0, 'YXZ');
    E.camera.updateMatrixWorld();
    E.stream(E.camera.position, C.t);
    long.push(performance.now() - now);
    if (k % 3) continue;
    for (const [key, w] of all) low.get(key).push(w.reach);
    for (let d = Math.ceil(((e - E1) * Math.sin(a) + (n - N1) * Math.cos(a) + 60) / 20) * 20, end = d + 640; d < end; d += 20)
      for (const s of [-90, -30, 0, 30, 90]) {
        const px = E1 + Math.sin(a) * d + Math.cos(a) * s,
          pn = N1 + Math.cos(a) * d - Math.sin(a) * s,
          [sx, sz] = F.toScene(px, pn),
          h = cutLand(sx, sz),
          w = land.water(sx, sz),
          key = d + '|' + s,
          b = seen.get(key),
          off = Math.hypot(px - e, pn - n);
        if (b && (Math.abs(b[0] - h) > 0.3 || (b[1] === null) !== (w === null))) moved.push([Math.round(off), +(h - b[0]).toFixed(1), (b[1] === null) !== (w === null) ? 'water' : 'ground', Math.round(px), Math.round(pn)]);
        seen.set(key, [h, w]);
      }
  }
  const mid = (l) => l.sort((p, q) => p - q)[l.length >> 1];
  out.push(`== ${E1} ${N1} at ${v} m/s, ${up} m up: ${seen.size} points; a picture's work ${mid(long).toFixed(1)} ms, worst ${long.at(-1).toFixed(0)}`);
  out.push('  ' + all.map(([k, w]) => `${k} ${Math.round(mid(low.get(k)))}/${Math.round(low.get(k)[0])} of ${Math.round((w.n * w.step) / 2)}`).join(', '));
  for (const [p, q] of [[60, 150], [150, 300], [300, 700]]) { // prettier-ignore
    const m = moved.filter((r) => r[0] >= p && r[0] < q);
    out.push(`  moved ${p} to ${q} m off: ${m.length} ` + m.sort((r, s) => Math.abs(s[1]) - Math.abs(r[1])).slice(0, 5).map((r) => r.join(' ')).join('; ')); // prettier-ignore
  }
}
return out.join('\n');
