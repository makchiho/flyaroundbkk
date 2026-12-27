// For the scenes of rooms (scenes.sh): somebody walks through a door and out again in heavy rain, and the list that comes back says what the sound knew on the way.
//   await (await get('tools/dev/sound/inside.js')).through('hua-lamphong', [[0, 24], [0, -30, 9], [0, 24]])
// With { hop: true } nobody walks: from one point straight to the next, where water lies between.
// The points are in the metres of the place: the first is where one starts, the third number how many seconds to stay there. It comes
// back when the ear has got used to the first; from then on the walk goes on by itself, two seconds later.
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)),
  { get, play, camera, sound, frame, L } = window;
// The same for a shop in the street: the nearest house whose front lets somebody in. Out, in, out.
export async function shop({ rain = 'storm' } = {}) {
  const { mods } = await get('js/mods.js'),
    { land } = await get('js/land/index.js'),
    S = 1250,
    list = [],
    log = [],
    [E0, N0] = frame.toCountry(play.me.x, play.me.z),
    stand = async (x, z) => {
      for (let k = 0; k < 2; k++) {
        play.enter('map');
        await wait(0.2);
        play.enter('foot', { x, z, y: land.at(x, z) + 0.3 });
        await wait(0.5);
      }
    },
    walk = async (x, z, sec) => {
      for (let k = 0; k < sec * 20 && Math.hypot(x - play.me.x, z - play.me.z) > 0.4; k++) {
        L.hands('w');
        camera.view.yaw = Math.atan2(x - play.me.x, play.me.z - z);
        await wait(0.05);
      }
      L.hands('');
      return Math.hypot(x - play.me.x, z - play.me.z);
    };
  await wait(15);
  for (const { west, north, D } of sound.probe.houses.values())
    for (let i = 0; i < D.a.length; i += 4) {
      const [x, z] = frame.toScene(west + (D.a[i] / 65535) * S, (D.a[i + 1] / 65535) * S - north - S),
        yaw = (D.b[i] / 65535) * Math.PI,
        d = Math.hypot(x - play.me.x, z - play.me.z);
      if (d < 120) list.push({ d, x, z, yaw, l: D.a[i + 2] / 50, w: D.a[i + 3] / 50 });
    }
  list.sort((a, b) => a.d - b.d);
  let door = null;
  const near = [];
  search: for (const h of list.slice(0, 40)) {
    await stand(h.x, h.z);
    await wait(2); // the rooms of the houses are built when one is there
    for (const [ux, uz, half, wide] of [
      [Math.cos(h.yaw), -Math.sin(h.yaw), h.l / 2, h.w],
      [Math.sin(h.yaw), Math.cos(h.yaw), h.w / 2, h.l],
    ])
      for (const s of [1, -1])
        for (const side of wide > 6 ? [0, 0.25, -0.25] : [0]) {
          const at = (m) => [h.x + s * ux * (half + m) - uz * side * wide, h.z + s * uz * (half + m) + ux * side * wide];
          await stand(...at(2.5));
          const out = Math.hypot(play.me.x - at(2.5)[0], play.me.z - at(2.5)[1]);
          if (out > 0.8) continue;
          const left = await walk(...at(-2), 2.5);
          near.push(left.toFixed(1));
          if (left < 0.6) {
            door = at;
            log.push('house ' + h.d.toFixed(0) + ' m away');
            break search;
          }
        }
  }
  if (!door) return ['no shop lets anybody in, of ' + list.length, near.join(' ')];
  mods.weather.set(rain, 0);
  await stand(...door(2.5));
  await wait(14);
  const say = (n) => {
    const w = sound.probe.world;
    log.push([n, w.room, 'shut ' + w.shut.toFixed(2), w.cover.over, w.cover.floors].join(' '));
  };
  (async () => {
    await wait(9);
    say('street');
    log.push((await walk(...door(-2), 6)).toFixed(1) + ' m off');
    await wait(9);
    say('shop');
    await walk(...door(2.5), 6);
    await wait(5);
    say('street');
  })();
  return log;
}
export async function through(id, points, { rain = 'storm', used = 12, y = 0.3, hop = false } = {}) {
  const [{ standing }, { mods }] = await Promise.all(['js/th/index.js', 'js/mods.js'].map(get));
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const p = standing.get(id),
    log = [];
  if (!p?.at) return 'no ' + id;
  await wait(6); // its walls
  mods.weather.set(rain, 0);
  const stand = async (a, b) => {
    const [x, z] = p.toScene(a, b);
    for (let k = 0; k < 2; k++) {
      play.enter('map');
      await wait(0.3);
      play.enter('foot', { x, z, y: p.y0 + y });
      await wait(1);
    }
  };
  await stand(...points[0]);
  await wait(used);
  const t0 = performance.now(),
    say = setInterval(() => {
      const w = sound.probe.world;
      log.push(
        [
          ((performance.now() - t0) / 1000).toFixed(1),
          (play.me.y - p.y0).toFixed(1),
          w.room,
          'shut ' + w.shut.toFixed(2),
          w.cover.over,
          Object.entries(sound.probe.level).filter(([k, v]) => /^rain/.test(k) && v > 0.03).map(([k, v]) => k.slice(5) + v.toFixed(2)).join(' '), // prettier-ignore
        ].join(' '),
      );
    }, 1000);
  (async () => {
    await wait(2 + (points[0][2] ?? 6));
    for (const [a, b, stay = 6] of points.slice(1)) {
      const [x, z] = p.toScene(a, b);
      for (let k = 0; !hop && k < 400 && Math.hypot(x - play.me.x, z - play.me.z) > 0.6; k++) {
        L.hands('w');
        camera.view.yaw = Math.atan2(x - play.me.x, play.me.z - z);
        await wait(0.05);
      }
      if (hop) await stand(a, b);
      L.hands('');
      log.push(`at ${a},${b}: ${Math.hypot(x - play.me.x, z - play.me.z).toFixed(1)} m off`);
      await wait(stay);
    }
    clearInterval(say);
  })();
  log.push(p.rows.roofs.length + ' roofs');
  return log; // it goes on being written: the scene prints it at its end
}
