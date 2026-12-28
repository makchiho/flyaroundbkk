// For the scenes of rooms (scenes.sh): somebody walks through a door and out again in heavy rain, and the list that comes back says what the sound knew on the way.
//   await (await get('tools/dev/sound/inside.js')).through('hua-lamphong', [[0, 24], [0, -30, 9], [0, 24]])
// With { hop: true } nobody walks: from one point straight to the next, where water lies between.
// The points are in the metres of the place: the first is where one starts, the third number how many seconds to stay there. It comes
// back when the ear has got used to the first; from then on the walk goes on by itself, two seconds later.
// (what a scene still had to do when its tape ended never happens: else its feet walk on through the next one)
const wait = (s) =>
    new Promise((done) => {
      const no = L.no;
      setTimeout(() => L.no === no && done(), s * 1000);
    }),
  { get, play, camera, sound, frame, clock, E, L } = window;
// The same for a shop in the street. Whoever minds an open shop stands a step inside its door and looks out: that is how one is found
export async function shop({ rain = 'storm' } = {}) {
  const { mods } = await get('js/mods.js'),
    { land } = await get('js/land/index.js'),
    { folk } = await get('js/th/folk/index.js'),
    shops = new Map(),
    log = [],
    was = folk.put,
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
  folk.put = (o) => (/^shop /.test(o.id) && shops.set(o.id, o), was.call(folk, o));
  let door = null;
  const tried = new Set();
  for (let round = 0; round < 12 && !door; round++) {
    await wait(5);
    const h = [...shops.values()].find((q) => !tried.has(q.id));
    if (!h) {
      // nobody about: a little further on
      await stand(play.me.x + 25, play.me.z + (round % 2 ? 12 : -12));
      continue;
    }
    tried.add(h.id);
    const [x, z] = frame.toScene(h.E, h.N),
      [ux, uz] = [Math.sin(h.yaw), -Math.cos(h.yaw)];
    for (const side of [0, 0.8, -0.8]) {
      const at = (m) => [x + ux * m - uz * side, z + uz * m + ux * side]; // m metres before the one who minds it
      await stand(...at(4));
      if ((await walk(...at(-0.9), 4)) < 0.6) {
        door = at;
        break;
      }
      log.push(`${h.id} ${side}: ${Math.hypot(play.me.x - at(-0.9)[0], play.me.z - at(-0.9)[1]).toFixed(1)}`);
    }
  }
  folk.put = was;
  if (!door) return ['no shop lets anybody in', shops.size, ...log];
  mods.weather.set(rain, 0);
  await stand(...door(4));
  await wait(14);
  const say = (n) => {
    const w = sound.probe.world;
    log.push([n, w.room, 'shut ' + w.shut.toFixed(2), w.cover.over, w.cover.floors].join(' '));
  };
  (async () => {
    await wait(9);
    say('street');
    log.push((await walk(...door(-0.9), 6)).toFixed(1) + ' m off');
    await wait(9);
    say('shop');
    await walk(...door(4), 6);
    await wait(5);
    say('street');
  })();
  return log;
}
/** a way on foot at the place p from a to b, [x, z] in its metres, round walls and posts: corners a few metres apart, or null */
export async function way(p, a, b, wide = 110) {
  const { solid } = await get('js/play/index.js'),
    { ray } = await get('js/play/solid.js'),
    [ax, az] = a.map(Math.round),
    [bx, bz] = b.map(Math.round),
    from = new Map([[`${ax},${az}`, null]]),
    free = (x, z) => {
      const [X, Z] = p.toScene(x, z),
        y = solid.ground(X, Z, p.y0 + 1.5).y,
        q = solid.push(X, Z, 0.45, y + 0.35, 1.4);
      // not through the shops, whose doors are open: nothing overhead
      return Math.abs(y - p.y0) < 2.5 && Math.hypot(q[0], q[1]) < 0.05 && ray(X, y + 1.5, Z, X, y + 30, Z) > 0.99;
    };
  let rim = [[ax, az]],
    hit = null;
  while (rim.length && !hit) {
    const next = [];
    for (const [x, z] of rim) {
      if (Math.hypot(x - bx, z - bz) < 1.5) hit = [x, z];
      for (const [i, k] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        const to = `${x + i},${z + k}`;
        if (from.has(to) || Math.hypot(x + i - bx, z + k - bz) > wide || !free(x + i, z + k)) continue;
        from.set(to, [x, z]);
        next.push([x + i, z + k]);
      }
    }
    rim = next;
  }
  if (!hit) return null;
  const L = [];
  for (let q = hit; q; q = from.get(`${q[0]},${q[1]}`)) L.unshift(q);
  return L.filter((_, i) => i % 3 === 0 || i === L.length - 1);
}
/** by the water at Sam Phan Bok when a boat comes in: 35 seconds before it lies still */
export async function landing() {
  const { standing } = await get('js/th/index.js'),
    { timetable, LOW } = await get('js/th/sam-phan-bok/boat.js'),
    plan = timetable();
  for (let k = 0; k < 90 && !standing.get('sam-phan-bok')?.at; k++) await wait(1);
  const p = standing.get('sam-phan-bok'),
    [x, z] = p.toScene(LOW.out[0] - 8, LOW.out[1] + 6);
  play.enter('foot', { x, z });
  await wait(12);
  const third = plan.LAP / 3,
    left = third - (clock.time() % third);
  clock.set(clock.now() + (left - 47) * 1000, 0, 'page');
  await wait(12);
  const log = [];
  setInterval(() => {
    const [X, Z] = p.toScene(...((b) => [b.x, b.z])([0, 1, 2].map((i) => plan.where(clock.time(), i, {})).sort((a, b) => Math.hypot(a.x - LOW.x, a.z - LOW.z) - Math.hypot(b.x - LOW.x, b.z - LOW.z))[0])); // prettier-ignore
    log.push(Math.round(Math.hypot(X - play.me.x, Z - play.me.z)));
  }, 5000);
  return log;
}
/** beside the procession of Dan Sai, on any day; the place needs P.moving */
export async function feast() {
  (await get('js/th/dan-sai/feast.js')).force.on = true;
  const { standing } = await get('js/th/index.js');
  for (let k = 0; k < 90 && !standing.get('dan-sai-feast')?.at; k++) await wait(1);
  const p = standing.get('dan-sai-feast');
  if (!p?.at) return 'no feast';
  await wait(10);
  // where its middle will be in a while, four metres beside it
  const [, a, b] = p.moving[0].at(clock.time() + 60),
    l = Math.hypot(a[0] - b[0], a[1] - b[1]),
    [x, z] = p.toScene(a[0] + ((b[1] - a[1]) / l) * 4, a[1] - ((b[0] - a[0]) / l) * 4);
  play.enter('foot', { x, z });
  await wait(20);
  const { loops } = await get('js/sound/mixer.js'),
    log = [];
  setInterval(() => log.push([...loops].filter((l) => l.real && l.v?.loud > 0.001).map((l) => `${l.name} ${Math.round(20 * Math.log10(l.v.loud))}`).join(' ')), 5000); // prettier-ignore
  setInterval(() => log.push(p.moving[0].at(clock.time()).map(([q, r]) => ((s) => Math.round(Math.hypot(s[0] - play.me.x, s[1] - play.me.z)))(p.toScene(q, r))).join('/')), 5000); // prettier-ignore
  return log;
}
/** fourteen metres ahead of a file of people, who then come by; what comes back: how far the nearest three are, every five seconds */
export async function ahead(id, key) {
  const { standing } = await get('js/th/index.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  for (let k = 0; k < 90 && !mods.people.rowsOf(key); k++) await wait(1);
  await wait(10);
  const a = mods.people.rowsOf(key);
  if (!a) return `no ${key} at ${id}: ${!!standing.get(id)?.at}`;
  const go = async () => {
    const [x, y, z] = mods.people.roundOf(a, 0, 0),
      later = [...mods.people.roundOf(a, 0, 2)],
      u = later[0] - x,
      w = later[2] - z,
      l = Math.hypot(u, w) || 1;
    play.enter('foot', { x: x + (14 * u) / l - (0.7 * w) / l, z: z + (14 * w) / l + (0.7 * u) / l, y: y + 0.3 });
    await wait(3);
  };
  await go();
  await go();
  const log = [];
  setInterval(() => {
    const L = [...(play.folk?.awake() ?? [])]
      .map((p) => [Math.hypot(p.x - play.me.x, p.z - play.me.z), p])
      .sort((p, q) => p[0] - q[0]);
    log.push(L.slice(0, 3).map(([d, p]) => `${d.toFixed(1)} ${p.who.role} ${p.speed.toFixed(1)}`).join(', ')); // prettier-ignore
  }, 5000);
  return log;
}
/** a dive beside a rock in the sea: the head goes under after ten seconds, and comes up when the breath is spent */
export async function dive(id, a, b) {
  const { standing } = await get('js/th/index.js');
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const [x, z] = standing.get(id).toScene(a, b);
  for (let k = 0; k < 2; k++) {
    play.enter('foot', { x, z });
    await wait(8);
  }
  const log = [];
  (async () => {
    await wait(8);
    camera.view.pitch = -0.9;
    L.hands('w');
    await wait(5);
    camera.view.pitch = -0.05;
    await wait(18);
    L.hands('');
  })();
  setInterval(() => log.push([play.body.mode, play.me.y.toFixed(1), sound.probe.world.under, sound.probe.world.salt].join(' ')), 2500); // prettier-ignore
  return log;
}
/** a minute's walk: from the street before the shop houses into the yard of the shrine, and there one stays */
export async function shrine() {
  const { standing } = await get('js/th/index.js'),
    id = 'phuket-old-town',
    gate = [-153, 68];
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const p = standing.get(id);
  for (let k = 0; k < 2; k++) {
    play.enter('map');
    await wait(0.3);
    const [x, z] = p.toScene(...gate);
    play.enter('foot', { x, z, y: p.y0 + 0.3 });
    await wait(10); // the walls round it
  }
  let L = null;
  for (const start of [[-150, 14], [-165, 14], [-180, 14], [-130, 14], [-110, 15], [-165, 90], [-185, 60]]) if ((L = await way(p, gate, start))) break; // prettier-ignore
  if (!L) return 'no way out of the yard';
  // the last seventy metres of it, half a minute on foot
  const walk = L.slice(0, 24).reverse();
  const log = await through(id, walk.map((q, i) => [...q, i ? (i === walk.length - 1 ? 40 : 0) : 6]), { rain: 'clear', used: 15 }); // prettier-ignore
  log.push('way ' + walk.join(' '));
  return log;
}
export async function through(id, points, { rain = 'storm', used = 12, y = 0.3, hop = false, train = 0 } = {}) {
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
  if (train) {
    // the clock is put so that the next train stops `train` seconds from now
    const { transit } = await get('js/th/transit/index.js'),
      t = clock.time(),
      E0 = frame.toCountry(play.me.x, play.me.z),
      // (goods trains are not announced, and their doors stay shut)
      next = transit.lines
        .filter((l) => !l.city && l.plan && l.course)
        .flatMap((l) =>
          l.stations
            .filter((q) => Math.hypot(q.E - E0[0], q.N - E0[1]) < 220)
            .flatMap((q) => l.arrivals(q, t + train + 30, 9))
            .filter((a) => l.kindOf(a.no) !== 'freight'),
        )
        .sort((a, b) => a.in - b.in)[0];
    if (!next) return 'no train';
    clock.set(clock.now() + (next.in + 30) * 1000, 0, 'page');
    log.push('train ' + next.no);
    await wait(2);
  }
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
          'back ' + desk.count.back,
          Object.entries(sound.probe.level).filter(([k, v]) => /^rain/.test(k) && v > 0.03).map(([k, v]) => k.slice(5) + v.toFixed(2)).join(' '), // prettier-ignore
          ...sound.probe.bars.filter((r) => r.playing).map((r) => `bar ${r.shift} ${(20 * Math.log10((r.chain?.placed?.v?.loud ?? 0) + 1e-4)).toFixed(0)} dB`), // prettier-ignore
        ].join(' '),
      );
    }, 1000);
  (async () => {
    await wait(2 + (points[0][2] ?? 6));
    for (const [a, b, stay = 6, run = false] of points.slice(1)) {
      const [x, z] = p.toScene(a, b);
      for (let k = 0; !hop && k < 400 && Math.hypot(x - play.me.x, z - play.me.z) > 0.6; k++) {
        L.hands(run ? 'w run' : 'w');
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

const stand = async (x, z, y, spot) => {
  for (let k = 0; k < 2; k++) {
    play.enter('map');
    await wait(0.3);
    // spot: { id, y }, as somebody comes who has chosen the place on the map: they wait until its floor is there
    play.enter('foot', { x, z, ...(spot ? { spot } : y !== undefined && { y }) });
    await wait(spot ? 4 : 1);
  }
};
// The musicians of a walking street: from `far` metres along the street up to the mat at x. Until the place has them itself they are put there
export async function band(id, x, far = 45, stay = 0, line = null) {
  const { standing } = await get('js/th/index.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const p = standing.get(id);
  if (!p?.at) return 'no ' + id;
  await wait(8);
  if (!p.rows.sounds.some((q) => q.kind === 'northern band'))
    p.rows.sounds.push({ kind: 'northern band', x, y: 0.6, z: 0, r: 40 });
  // line: two points in the middle of the street, [[x, z], [x, z]]
  const middle = (u) => line[0][1] + ((line[1][1] - line[0][1]) * (u - line[0][0])) / (line[1][0] - line[0][0]),
    way = (u) => p.toScene(u, line ? middle(u) + 2.6 : 1.9);
  let at = x + far;
  await stand(...way(at), p.y0 + 0.4);
  await wait(14);
  const log = [E.hour, window.clock.date().weekday];
  (async () => {
    // along the way beside the stalls: the street is not straight, and its middle belongs to those who sell
    const go = async (to) => {
      for (const step = Math.sign(to - at) * 3; at !== to;) {
        at = Math.abs(to - at) <= 3 ? to : at + step;
        const [a, b] = way(at),
          left = () => Math.hypot(a - play.me.x, b - play.me.z);
        for (let k = 0; k < 160 && left() > 0.7; k++) {
          L.hands('w');
          window.camera.view.yaw = Math.atan2(a - play.me.x, play.me.z - b);
          await wait(0.05);
        }
        if (left() > 0.7) log.push(`${left().toFixed(1)} m short of ${at}`);
      }
      L.hands('');
      log.push(`at ${to}: ${(performance.now() / 1000 - t0).toFixed(0)} s`);
    };
    const t0 = performance.now() / 1000;
    await wait(4);
    await go(x + 2.5);
    if (!stay) return;
    await wait(stay);
    await go(x + far); // (beyond the mat it is in the way)
  })();
  return log;
}
// Moves the clock to `before` seconds before the next call of a kind within r metres: for what is heard once in five minutes
export async function soon(name, r, before = 8) {
  const { due } = await get('js/sound/place.js'),
    t = clock.time(),
    rate = sound.probe.world.calls[name] || 0,
    at = frame.toCountry(play.me.x, play.me.z);
  for (let a = t + before; a < t + 5400; a += 4) {
    const q = due(name, rate, a, a + 4, ...at, r)[0];
    if (!q) continue;
    clock.set(clock.now() + (q.at - before - clock.time()) * 1000, 0, 'page');
    await wait(1);
    return [
      name,
      'rate ' + rate.toFixed(1),
      Math.round(Math.hypot(q.E - at[0], q.N - at[1])) + ' m',
      Math.round(q.at - t) + ' s later',
    ];
  }
  return ['none', rate, sound.probe.world.hour];
}
// Up to a tree full of cicadas, in the middle of their song
export async function tree() {
  const { loops } = await get('js/sound/mixer.js');
  const { trees, swell } = await get('js/sound/fields.js'),
    { land } = await get('js/land/index.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  await wait(6);
  const q = trees(...frame.toCountry(play.me.x, play.me.z))[0],
    [x, z] = frame.toScene(q.e, q.n),
    on = (d) => stand(x + d, z, land.at(x + d, z) + 0.3);
  await on(26);
  await wait(12);
  let t = clock.time();
  while (![0, 6, 12, 18, 23].every((s) => swell(q.i, q.j, t + s) > 0.95)) t += 1;
  clock.set(clock.now() + (t - clock.time()) * 1000, 0, 'page');
  await wait(3);
  const log = ['cicadas ' + sound.probe.world.cicadas];
  (async () => {
    await wait(6);
    for (let k = 0; k < 400 && Math.hypot(x - play.me.x, z - play.me.z) > 2; k++) {
      L.hands('w');
      window.camera.view.yaw = Math.atan2(x - play.me.x, play.me.z - z);
      await wait(0.05);
      if (k % 20) continue;
      const own = [...loops].filter((l) => /cicada/.test(l.name) && Math.hypot(l.x - x, l.z - z) < 3)[0];
      log.push(
        Math.hypot(x - play.me.x, z - play.me.z).toFixed(0) +
          ' m ' +
          (own ? own.gain.toFixed(2) + (own.real ? '' : ' unheard') : 'none'),
      );
    }
    L.hands('');
  })();
  return log;
}
// Before the nearest cock one can see, at dawn: how often it opens its beak and what it says
export async function cock() {
  const { mods } = await get('js/mods.js'),
    { land } = await get('js/land/index.js');
  mods.weather.set('clear', 0);
  await wait(15);
  // hens are drawn from 70 m on only: their squares know of them from further away
  const A = mods.animals,
    far = (h) => Math.hypot(h.x - play.me.x, h.z - play.me.z),
    herds = [...A.animals.squares.values()].flatMap((q) => q.herds).filter((h) => h.id === 'hen');
  let q = null;
  for (const h of herds.sort((a, b) => far(a) - far(b)).slice(0, 8)) {
    await stand(h.x + 9, h.z, land.at(h.x + 9, h.z) + 0.3);
    for (let k = 0; k < 12 && !q; k++)
      (await wait(0.5), (q = A.near(play.me.x, play.me.z, 60).find((b) => b.kind === 'rooster')));
    if (q) break;
  }
  if (!q) return `no cock in ${herds.length} flocks`;
  await stand(q.x + 9, q.z, land.at(q.x + 9, q.z) + 0.3);
  await wait(8);
  const log = ['drawn within 60 m: ' + A.choir(play.me.x, play.me.z, 60).length],
    last = new Map();
  setInterval(() => {
    for (const b of herds.flatMap((h) => h.beasts ?? []))
      if (b.kind === 'rooster' && b.crowed > (last.get(b) ?? 0) + 0.5)
        (last.set(b, b.crowed), log.push([Math.round(b.d) + ' m', Math.round(clock.time() % 1000)]));
  }, 100);
  return log;
}
// Before and under a roof that a place has told of (P.roof, its k-th), in heavy rain, 18 seconds each, then before it again. Nobody walks:
// some lie on water or up a stair. The y of the roof says on which floor one has to stand
export async function roof(id, k = 0) {
  const [{ standing }, { mods }] = await Promise.all(['js/th/index.js', 'js/mods.js'].map(get)),
    log = [];
  for (let n = 0; n < 90 && !standing.get(id)?.at; n++) await wait(1);
  const p = standing.get(id);
  if (!p?.at) return 'no ' + id;
  await wait(6);
  mods.weather.set('storm', 0);
  const q = p.rows.roofs[k],
    on = async (x, z) => {
      await stand(...p.toScene(x, z), p.y0 + q.y - 1.9);
      await wait(1.5);
    },
    a = (q.turn * Math.PI) / 180,
    far = q.w / 2 + 7,
    out = () => on(q.x + Math.cos(a) * far, q.z - Math.sin(a) * far),
    say = (n) => {
      const w = sound.probe.world,
        rain = Object.entries(sound.probe.level).filter(([k, v]) => /^rain/.test(k) && v > 0.03);
      log.push(
        [
          n,
          'y ' + (play.me.y - p.y0).toFixed(1),
          w.room,
          w.cover.over,
          ...rain.map(([k, v]) => k.slice(5) + ' ' + v.toFixed(2)),
        ].join(' '),
      );
    };
  await out();
  await wait(12);
  (async () => {
    await wait(17);
    say('before');
    await on(q.x, q.z);
    await wait(16);
    say('under');
    await out();
    await wait(14);
    say('before');
  })();
  log.push(p.rows.roofs.length + ' roofs', JSON.stringify(q));
  return log;
}

// On a platform of the city trains near where one is, from `before` seconds before a train stops there
export async function metro(before = 22) {
  const { mods } = await get('js/mods.js');
  for (let k = 0; k < 60 && !mods.rail?.trains?.().length; k++) await wait(1);
  mods.weather.set('clear', 0);
  await wait(4);
  const log = [];
  let best = null;
  for (let k = 0; k < 400 && !best; k++) {
    best = mods.rail
      .trains()
      .find(
        (q) =>
          q.due > before + 6 && q.due < before + 12 && q.stop && Math.hypot(q.stop[0] - play.me.x, q.stop[1] + play.me.z) < 900,
      );
    await wait(0.5);
  }
  if (!best) return 'no train';
  const [x, y, h] = best.stop,
    to = Math.hypot(best.x - x, best.y - y),
    [ux, uy] = [(best.x - x) / to, (best.y - y) / to];
  // the platform lies on one side of the track
  for (const side of [4, -4]) {
    await stand(x - uy * side, -(y + ux * side), h + 1.6);
    log.push(`side ${side}: ${(play.me.y - h).toFixed(1)} m over the rails`);
    if (Math.abs(play.me.y - h - 1) < 1) break;
  }
  const now = () => mods.rail.trains().find((q) => q.id === best.id);
  while (now()?.due > before) await wait(0.1);
  setInterval(() => {
    const q = now();
    q &&
      log.push(
        [
          (q.due ?? -q.since).toFixed(0),
          'v' + q.speed.toFixed(0),
          Math.hypot(q.x - play.me.x, q.y + play.me.z).toFixed(0) + ' m',
        ].join(' '),
      );
  }, 3000);
  return log;
}

// A ride in a city train without a door to it: the body is simply carried along on a seat, from `before` seconds before a stop.
// meet: in one that another comes towards, from half a minute before they pass
export async function seat(before = 32, meet = false) {
  const { mods } = await get('js/mods.js'),
    trains = () => mods.rail?.trains?.() ?? [];
  for (let k = 0; k < 60 && !trains().length; k++) await wait(1);
  mods.weather.set('clear', 0);
  let q = null;
  for (let k = 0; k < 400 && !q; k++) {
    const now = trains();
    if (meet) {
      const old = new Map(now.map((a) => [a.id, a]));
      await wait(1);
      for (const a of trains())
        for (const b of trains()) {
          if (a === b || a.speed < 5 || !old.has(a.id) || !old.has(b.id)) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y),
            d0 = Math.hypot(old.get(a.id).x - old.get(b.id).x, old.get(a.id).y - old.get(b.id).y);
          if (d > 250 && d < 600 && d0 - d > 18 && Math.hypot(a.x - play.me.x, a.y + play.me.z) < 4000) q = a;
        }
    } else q = now.find((a) => a.due > before + 8 && a.due < before + 14 && a.speed > 3);
    await wait(0.5);
  }
  if (!q) return 'no train';
  const { id } = q,
    log = [];
  let ahead = 0,
    was = q;
  const now = () => trains().find((a) => a.id === id) ?? was;
  play.mode_('seat', {
    start() {},
    stop() {},
    step() {
      const a = now(),
        d = Math.hypot(a.x - was.x, a.y - was.y);
      if (d > 0.02) ahead = Math.atan2(a.x - was.x, a.y - was.y);
      was = a;
      Object.assign(play.me, { x: a.x, y: a.h + 1.1, z: -a.y, yaw: ahead });
    },
    camera: () => ({
      at: [play.me.x, play.me.y + 1.3, play.me.z],
      eye: [play.me.x, play.me.y + 1.3, play.me.z],
      yaw: ahead,
      view: 'inside',
    }),
  });
  play.enter('seat', {});
  // (who carries the player says so in the row; here it is said for the train)
  const { metro } = sound.probe,
    look = metro.look;
  metro.look = (ear, rows, t) => look.call(metro, ear, rows.map((a) => ({ ...a, mine: a.id === id })), t); // prettier-ignore
  while (!meet && now().due > before) await wait(0.1);
  setInterval(() => {
    const a = now(),
      by = Math.min(...trains().map((b) => (b.id === id ? 1e9 : Math.hypot(b.x - a.x, b.y - a.y))));
    log.push(
      (meet ? `${by.toFixed(0)} m ` : '') +
        `${(a.due ?? -a.since).toFixed(0)} v${a.speed.toFixed(0)} shut ${sound.probe.metro.shut} ${[...sound.probe.metro.here.values()].map((h) => (h.mine ? 'in' : 'by') + h.loops.map((l) => `:${l.gain.toFixed(2)}${l.real ? '' : '-'}`).join(''))}`,
    );
  }, 2000);
  return log;
}
// What a stranger does first: gets on a motorbike, rides off, runs softly into something, hoots. Every quarter of a second: seconds, the hand on the
// gas, metres a second, turns a minute, load.
export async function bike(id = 'motorbike') {
  const { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  await wait(3);
  const desk = await get('js/sound/mixer.js'),
    { me } = play,
    log = [],
    lane = 3,
    cars = await get('js/play/vehicles.js');
  // along the street, on its edge, just before one's feet
  (await get('js/play/vehicles.js')).leave({
    id,
    x: me.x + Math.sin(me.yaw) * lane,
    z: me.z - Math.cos(me.yaw) * lane,
    a: -me.yaw,
  });
  let hit = 0;
  play.on('bump', (k) => {
    hit ||= performance.now();
    log.push('BUMP ' + k.toFixed(2));
  });
  await wait(2);
  (async () => {
    const t0 = performance.now() / 1000,
      say = (w) => log.push(`${(performance.now() / 1000 - t0).toFixed(1)} -- ${w}`);
    let gas = 0;
    setInterval(() => {
      const m = [...desk.engines].find((e) => e.how.own === true),
        v = Math.hypot(me.vx, me.vz);
      if (m)
        log.push(
          [(performance.now() / 1000 - t0).toFixed(2), gas, v.toFixed(1), m.p.rpm.toFixed(0), m.p.load.toFixed(2)].join(' '),
        );
    }, 250);
    const hands = async (words, sec, what) => {
      gas = +(words.match(/gas=([\d.]+)/)?.[1] ?? 0);
      say(what + ': ' + words);
      L.hands(words);
      await wait(sec);
    };
    await wait(2);
    await hands('use', 0.1, 'gets on');
    for (let k = 0; k < 60 && play.mode !== 'drive'; k++) await wait(0.2);
    say(play.mode);
    await wait(4);
    await hands('gas=0.4', 0.7, 'a touch');
    await hands('', 0.7, 'lets go');
    await hands('auto=9', 9, 'rides');
    await hands('auto=9 horn', 0.6, 'hoots');
    await hands('', 1.5, 'lets go');
    await hands('auto=5', 4, 'slowly');
    hit = 0;
    // somebody has parked eleven metres ahead
    const way = me.yaw;
    cars.leave({ id: 'pickup', x: me.x + Math.sin(way) * 11, z: me.z - Math.cos(way) * 11, a: -way });
    await hands('gas=0.25', 0, 'into something');
    for (let k = 0; k < 60 && !hit; k++) await wait(0.1);
    await hands('', 1.2, 'stands');
    await hands('horn', 0.5, 'hoots');
    L.hands('');
  })();
  return log;
}
// A place, the ear on a point of it, and the clock set so that a cycle of `every` seconds stands at `at`
async function visit(id, x, z, y, every, at, yaw) {
  const { standing } = await get('js/th/index.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const p = standing.get(id);
  if (!p?.at) return null;
  await wait(8);
  await stand(...p.toScene(x, z), p.y0 + y);
  window.camera.view.yaw = yaw;
  await wait(12);
  const t = clock.time();
  clock.set(clock.now() + ((((at - t) % every) + every) % every) * 1000, 0, 'page');
  await wait(3);
  return p;
}
/** the khantoke hall from the mats: the last bars of one dance, all of the next, the beginning of the third; no: number of the first */
export async function hall(no = 1) {
  const p = await visit('khantoke', 0, 0.4, 0.9, 432, 72 * no + 8 + 42, Math.PI / 2);
  return p ? [play.me, p.y0, E.hour] : 'no hall';
}
/** the rafts of Cheow Lan before sunrise, ten seconds before the boat behind the island is started; tour: by day, when a boat of the tour comes nearest */
export async function raft(tour = false) {
  const { at } = await get('js/th/cheow-lan/place.js'),
    { touring } = await get('js/th/cheow-lan/water.js'),
    [x, z] = at(6, 0),
    log = [];
  let every = 210,
    from = 195;
  if (tour) {
    every = 1e6;
    let least = 1e9;
    for (let t = Math.ceil(clock.time()) + 60; t < clock.time() + 3000; t++)
      for (const q of touring(t, 10)) {
        const d = Math.hypot(q.x - x, q.z - z);
        if (d < least) [least, from] = [d, (t - 45) % every];
      }
    log.push(`nearest ${least.toFixed(0)} m`);
  }
  const p = await visit('cheow-lan', x, z, 0.7, every, from, -Math.PI / 2);
  return p ? [...log, play.me, p.y0, E.hour] : 'no lake';
}
/** a night in the first bed of a place: ten seconds before one lies down, and the first two minutes of the morning */
// Two metres before the first glass lift that stands, on the pavement
export async function lift() {
  const { transit } = await get('js/th/transit/index.js');
  for (let k = 0; k < 60 && !transit.lifts?.all()?.length; k++) await wait(1);
  const s = transit.lifts.all()[0],
    w = transit.lifts.place(s, clock.time(), {}),
    [x, z] = frame.toScene(w.E, w.N);
  play.enter('foot', { x: x + 2.5, z });
  await wait(25);
  return { off: Math.hypot(play.me.x - x, play.me.z - z), rise: s.rise };
}
// On the ground under the ribbon of bats, 60 metres from their cave
export async function dusk() {
  const { mods } = await get('js/mods.js'),
    { land } = await get('js/land/index.js'),
    { loops } = await get('js/sound/mixer.js');
  for (let k = 0; k < 90 && !mods.animals?.bats?.().length; k++) await wait(1);
  const under = () => mods.animals.bats()[0].at(60),
    off = () => ((p) => Math.hypot(play.me.x - p[0], play.me.z - p[2]))(under());
  // the mouth is looked for again when finer ground has come
  for (let k = 0, still = 0; k < 14 && still < 3; k++) {
    await wait(6);
    if (off() < 25) still++;
    else {
      const [x, , z] = under();
      play.enter('foot', { x, z, y: land.at(x, z) + 0.3 });
      still = 0;
    }
  }
  const wings = [...loops].find((l) => l.name === 'bats.wings');
  return { real: !!wings?.real, d: wings?.v.d, shut: wings?.v.shut, up: under()[1] - play.me.y, off: off() };
}
// The guitars of Bangla Road: from half a minute before the end of a song until the next one; half: the one who plays alone rests half a turn later
export async function guitars(spot, half = false) {
  const { BUSK, busked } = await get('js/sound/bank/pace.js'),
    out = await survey('patong', 'clear', spot),
    p = busked(clock.time(), half ? BUSK.cycle / 2 : 0),
    to = 2 * BUSK.long - 34;
  clock.set(clock.now() + ((to - p + BUSK.cycle) % BUSK.cycle) * 1000, 0, 'page');
  await wait(3);
  return out;
}
// The evening of Yi Peng on the bank of the Ping, from some seconds before many lanterns are let go at once; spot: metres of the place
export async function yipeng(spot, id = 'ping') {
  const { force, risen } = await get('js/th/lanna/yipeng.js'),
    { standing } = await get('js/th/index.js');
  force(1);
  // (the sky is not drawn here, so nobody has told it where one is)
  Object.assign((await get('js/sky/index.js')).here, { lat: 18.787, lon: 99.004 });
  const out = await survey(id, 'clear', spot);
  await wait(12); // for the people
  const { site } = standing.get(id).rows.festival;
  clock.set(clock.now() + (((60 - risen(site, clock.time()) + 80) % 80) + 80) * 1000, 0, 'page');
  await wait(4);
  setInterval(
    () => (out.held = Math.max(out.held ?? 0, standing.get(id).rows.festival.state.filter((a) => a >= 0).length)),
    1000,
  );
  out.risen = risen(site, clock.time());
  return out;
}
export async function night(id) {
  const { mods } = await get('js/mods.js'),
    { standing } = await get('js/th/index.js'),
    { beds } = await get('js/play/sleep.js'),
    { toScene } = await get('js/land/frame.js');
  mods.weather.set('clear', 0);
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  await wait(8);
  const bed = { ...beds.find((p) => p.id === id).of[4], id },
    [x, z] = toScene(...bed.at),
    log = [];
  await stand(x, z, standing.get(id).y0 + bed.y);
  await wait(15);
  setTimeout(() => {
    play.enter('sleep', { bed, nap: false });
    log.push('lies down 10 s, ' + E.hour.toFixed(2));
  }, 10000);
  setTimeout(
    () => log.push(`30 s: ${play.mode} ${E.hour.toFixed(2)}, ${(play.me.y - standing.get(id).y0).toFixed(2)} m over the zero`),
    30000,
  );
  return log;
}
/** What there is to hear at a spot, second by second: { name: [loudest dB, share of the time above -60 dB, metres at the loudest] }, loops and engines and beds.
 *  id: where a visitor of that place arrives, or at that spot [x, z] of it; none: where the scene has put the player */
/** survey() on the driest spot within six metres of a point by the water */
export async function ashore(id, [x, z], sky) {
  const { standing } = await get('js/th/index.js'),
    { land } = await get('js/land/index.js');
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const p = standing.get(id);
  if (!p?.at) return 'no ' + id;
  await wait(8);
  let spot = null;
  for (let r = 2; r <= 6; r++)
    for (let a = 0; a < 12; a++) {
      const q = [x + r * Math.sin(a * 0.5236), z + r * Math.cos(a * 0.5236)],
        y = land.at(...p.toScene(...q)) - p.y0;
      if (!spot || y > spot[2]) spot = [...q, y];
    }
  return { spot, ...(await survey(id, sky, [spot[0], spot[1], spot[2] + 0.2])) };
}
export async function survey(id, sky = 'clear', spot = null) {
  const { mods } = await get('js/mods.js'),
    { standing } = await get('js/th/index.js'),
    desk = await get('js/sound/mixer.js');
  mods.weather.set(sky, 0);
  if (id) {
    for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
    const p = standing.get(id),
      { list } = await get('js/th/list.js'),
      a = spot ? { x: spot[0], z: spot[1], y: spot[2] } : (list.find((q) => q.id === id).arrive ?? { x: 0, z: 0 });
    if (!p?.at) return 'no ' + id;
    await wait(8);
    await stand(...p.toScene(a.x, a.z), a.y === undefined ? undefined : p.y0 + a.y, spot ? undefined : { id, y: a.y ?? 0 });
  }
  await wait(15);
  const out = { me: [E.hour, +play.me.y.toFixed(1)] };
  // engines that lose their voice: how many, and how loud beside the loudest they were then (dB)
  const had = new Map();
  setInterval(() => {
    const now = [...desk.engines].filter((e) => e.real && e.v),
      top = Math.max(1e-6, ...now.map((e) => e.v.loud));
    for (const [e, loud] of had)
      if (!e.real) {
        had.delete(e);
        if (loud > 0) (out.cut ??= []).push(`${e.kind} ${Math.round(20 * Math.log10(loud / top))}`);
      }
    for (const e of now) had.set(e, e.v.loud);
  }, 250);
  out.shut = sound.probe.world.shut;
  mods.people.nearby(play.me, 42, () => (out.people = (out.people ?? 0) + 1));
  let n = 0;
  setInterval(() => {
    n++;
    for (const r of sound.probe.bars)
      if (r.playing) (out.bars ??= {})[`${r.list[r.station].id} ${r.shift}`] = (r.chain?.placed?.v?.loud ?? 0).toFixed(3);
    const now = new Map();
    for (const l of [...desk.loops, ...desk.engines]) {
      const loud = l.real && l.v?.loud;
      if (loud > 0.001 && !(now.get(l.name ?? l.kind)?.[0] > loud)) now.set(l.name ?? l.kind, [loud, l.v.d ?? 0]);
    }
    for (const [k, [loud, d]] of now) {
      const q = (out[k] ??= [-99, 0, 0, 0]),
        dB = Math.round(20 * Math.log10(loud));
      if (dB > q[0]) ((q[0] = dB), (q[2] = Math.round(d)));
      q[1] = +(++q[3] / n).toFixed(2);
    }
  }, 1000);
  return out;
}
/** at a stand that sells `sells` (js/th/roadside/stalls.js) by now, 2.5 m before its front; among those within half a kilometre */
export async function counter(sells) {
  const stalls = await get('js/th/roadside/stalls.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  const find = () => stalls.near(play.me.x, play.me.z, 500).find((s) => s.sells === sells && stalls.isOpen(s));
  for (let k = 0; k < 40 && !find(); k++) await wait(1);
  const s = find();
  if (!s) return 'none: ' + [...new Set(stalls.near(play.me.x, play.me.z, 500).map((q) => q.sells))];
  play.enter('foot', { x: s.x + (s.stand[0] - s.x) * 2, z: s.z + (s.stand[1] - s.z) * 2 });
  await wait(12);
  return [s.kind, s.sells, Math.hypot(play.me.x - s.x, play.me.z - s.z).toFixed(1), E.hour.toFixed(2)];
}
/** a school crossing, put down seven metres ahead */
export async function kerb() {
  const { toCountry } = await get('js/land/frame.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  for (let k = 0; k < 40 && !play.folk?.awake; k++) await wait(1);
  await wait(5);
  const { x, z, yaw } = play.me,
    [e, n] = toCountry(x + 7 * Math.sin(yaw), z - 7 * Math.cos(yaw));
  play.folk.scene('crossing', { E: e, N: n, yaw, id: 'sound kerb' });
  await wait(4);
  const log = [];
  setInterval(() => {
    const p = [...play.folk.awake()].find((q) => q.who.role === 'warden');
    log.push(p ? `${p.base} ${p.d.toFixed(0)}` : '-');
  }, 5000);
  return log;
}
/** two metres beside the way of a horse carriage, 14 m ahead of the pony; what comes back: how far it is and how fast, every five seconds */
export async function pony(id) {
  const { standing } = await get('js/th/index.js'),
    { mods } = await get('js/mods.js');
  mods.weather.set('clear', 0);
  for (let k = 0; k < 90 && !standing.get(id)?.at; k++) await wait(1);
  const near = () =>
    mods.animals
      .ponies()
      .map((p) => [Math.hypot(p.x - play.me.x, p.z - play.me.z), p])
      .sort((a, b) => a[0] - b[0])[0];
  for (let k = 0; k < 120 && !(near()?.[1].v > 1.5); k++) await wait(1);
  if (!near()) return 'no pony at ' + id;
  for (let k = 0; k < 2; k++) {
    const [, p] = near(),
      [u, w] = [Math.cos(p.yaw), -Math.sin(p.yaw)];
    play.enter('foot', { x: p.x + 14 * u - 2 * w, z: p.z + 14 * w + 2 * u, y: p.y + 0.3 });
    await wait(1.5);
  }
  const log = [];
  setInterval(() => {
    const q = near();
    log.push(q ? `${q[0].toFixed(0)} ${q[1].v.toFixed(1)} ${q[1].body?.feet?.kind}` : '-');
  }, 5000);
  return log;
}
