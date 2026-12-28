// The camera on the stair inside the teak house of Phrae, down and up at 60 frames a second: how often does it move by more than 10 cm in a frame, and how far at worst?
//   FPS=60 node tools/dev/walk/ingame.mjs 100.140353,18.144253 "$(cat tools/dev/walk/stairs.js)"
const TH = await import(new URL('js/th/index.js', 'file://' + process.cwd() + '/').href);
await go(3);
await settle();
const P = TH.standing.get('phrae-teak');
if (!P) return 'no place';
const put = (x, z, tz, y) => {
  const [a, b] = P.toScene(x, z),
    [c, e] = P.toScene(x, tz),
    q = Math.atan2(c - a, b - e);
  walk.put(a, b, q, P.y0 + y);
  camera.cut(q);
};
const out = [],
  v = camera.view,
  b = walk.body;
for (const [name, x, z, tz, y, inp, secs] of [
  ['down, jogging', 1.72, -18.1, -11.9, 4.9, {}, 2.6],
  ['down, walking', 1.72, -18.1, -11.9, 4.9, { slow: 1 }, 5],
  ['down, running', 1.72, -18.1, -11.9, 4.9, { run: true }, 1.6],
  ['up, jogging', 1.72, -11, -18.1, 1.1, {}, 2.6],
  ['up, running', 1.72, -11, -18.1, 1.1, { run: true }, 1.8],
]) {
  put(x, z, tz, y);
  await go(1.5);
  let p = null,
    worst = [0],
    many = 0,
    n = 0,
    ys = [b.y];
  for (let t = 0; t < secs; t += 1 / 60) {
    await go(1 / 60, { move: [0, inp.slow ? 0.45 : 1], run: !!inp.run });
    const q = [v.x - b.x, v.y - b.y, v.z - b.z, v.y, camera.inner().arm, b.y];
    if (p) {
      const d = Math.hypot(q[0] - p[0], v.y - p[3], q[2] - p[2]);
      n++;
      if (d > 0.1) many++;
      if (d > worst[0])
        worst = [
          d,
          `at ${t.toFixed(2)} s y ${(b.y - P.y0).toFixed(2)} cam y ${(p[3] - P.y0).toFixed(2)}>${(v.y - P.y0).toFixed(2)} arm ${p[4].toFixed(2)}>${q[4].toFixed(2)}`,
        ];
    }
    p = q;
  }
  ys.push(b.y);
  out.push(
    `${name}: from ${(ys[0] - P.y0).toFixed(2)} to ${(ys[1] - P.y0).toFixed(2)}, ${b.mode}, over 10 cm in ${many} of ${n} frames, worst ${worst[0].toFixed(2)} ${worst[1]}`,
  );
}
return '\n' + out.join('\n');
