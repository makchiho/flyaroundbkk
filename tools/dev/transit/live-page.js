// More helpers for pictures in the whole game, see live.cjs: run in the page after it has come up.
//   await T.line(id)                     a line with its course;   T.at(line, s, left) -> [E, N, direction in degrees from north]
//   await T.meet(id, station, kind, wait)  sets the clock to when the next train stands or passes there -> the line, or null
//   await T.beside(id, station or s, { left, up, turn, on, pit, fov })   the camera beside a line, looking along it, turned to the left
//   await T.pier(route, i, { off, along, up, turn, later })    the camera off a pier when a boat has come there `later` seconds ago
//   await T.board(id, station, { kind, seat, no })             gets on the next train there;  T.inside(yaw from ahead, pitch)
//   await T.field(id, { s, left, up, turn, after })            beside the runway, `after` seconds after a landing
//   await T.people(id, station, before, { ... })             a platform `before` seconds before the next train that takes people (as beside)
//   await T.street(kind)                 sits down in a songthaew ('pickup'), tuk-tuk ('tuk') or bus ('bus', { vr: 2 }: cooled, 3 electric) of the street near by
//   await T.run(seconds)                 lets time pass
//   await T.cost()                       draw calls and triangles of the whole picture, and without ours
const L = () => index.transit.lines;
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
T.line = async (id) => {
  const l = L().find((q) => q.id === id);
  if (!l.course) l.take(await index.ask('line', { line: id }));
  return l;
};
const metre = (l, s) => (typeof s === 'number' ? s : l.stations.find((q) => q.en === s || q.th === s).s);
T.at = (l, s, left = 0) => {
  const p = l.course.at(s, []);
  return [p[0] - p[3] * left, p[1] + p[2] * left, 90 - (Math.atan2(p[3], p[2]) * 180) / Math.PI];
};
T.meet = async (id, st, kind, wait = 0) => {
  const l = await T.line(id),
    s = metre(l, st);
  for (let t = T.clock; t < T.clock + 40000; t += 1) {
    let hit = null;
    l.each(t, s - 25, s + 25, (no, way, k, x, v) => {
      if (!kind || l.kindOf(no) === kind) hit = { no, way, kind: l.kindOf(no), s: x, v };
    });
    if (hit) {
      T.clock = t + wait;
      return hit;
    }
  }
  return null;
};
// the eye goes to a place of the country; the ground there comes first
T.stand = async (e, n, up, yaw, pit = 0, fov = 55, top = null) => {
  const [x, z] = frame.toScene(e, n);
  if (Math.hypot(x - E().camera.position.x, z - E().camera.position.z) > 3000) await T.goto(e, n, yaw);
  T.eye(e, n, 0, yaw, pit, fov);
  const [X, Z] = frame.toScene(e, n);
  T.free.h = (top ?? land.at(X, Z)) + up;
};
const E = () => B.E;
T.beside = async (id, st, o = {}) => {
  const l = await T.line(id),
    s = metre(l, st) + (o.on || 0),
    [e, n, a] = T.at(l, s, o.left ?? 8);
  await T.stand(e, n, o.up ?? 1.7, a - (o.turn || 0), o.pit, o.fov);
  T.free.h = index.railTop(l, s) + (o.up ?? 1.7);
  return [Math.round(e), Math.round(n), +T.free.h.toFixed(1)];
};
T.pier = async (id, i, o = {}) => {
  while (!index.transit.boats) await nap(50);
  const v = index.transit.boats.find((q) => q.id === id),
    q = v.stations[i],
    c = v.calls.find((c) => c.station === q),
    C = Math.cos(q.out),
    S = Math.sin(q.out),
    off = o.off ?? 40,
    al = o.along ?? 0;
  T.clock += (((c.come + (o.later ?? 20) - v.since(0, T.clock)) % v.round) + v.round) % v.round;
  await T.stand(q.E + C * off - S * al, q.N + S * off + C * al, o.up ?? 2.5, 90 - (Math.atan2(-S, -C) * 180) / Math.PI - (o.turn || 0), o.pit, o.fov, 0); // prettier-ignore
};
T.board = async (id, st, o = {}) => {
  const l = await T.line(id),
    h = await T.meet(id, st, o.kind, o.wait ?? 0),
    [e, n] = T.at(l, h.s, 6);
  await T.goto(e, n, 0);
  const { train } = await import(new URL('js/th/transit/ride.js', document.baseURI).href);
  index.transit.aboard(train(l, h.no, h.way), { seat: o.seat ?? true, part: o.part });
  await T.settle(60);
  T.step();
  return h;
};
// on board a third class carriage where the line runs `s` metres from its beginning, at a moment when whoever sells things in the aisle comes
// towards the seat and stands there; o: { kind, way, wide: how far from s, from, to: metres before the seat }
T.lunch = async (id, s, o = {}) => {
  const l = await T.line(id),
    [e, n] = T.at(l, s, 6);
  await T.goto(e, n, 0);
  const url = (f) => new URL('js/th/transit/' + f, document.baseURI).href,
    { train } = await import(url('ride.js')),
    { selling } = await import(url('riders.js')),
    wide = o.wide ?? 500,
    seen = new Map();
  for (let t = T.clock + 5, end = t + 4e5; t < end; t += 0.9) {
    let hit = null;
    l.each(t, s - wide, s + wide, (no, way, k, x, v) => {
      if ((o.kind && l.kindOf(no) !== o.kind) || (o.way && way !== o.way)) return;
      const key = no + ':' + way,
        trip = seen.get(key) ?? seen.set(key, train(l, no, way)).get(key),
        q = selling(trip, t);
      if (!q || !/^third/.test(trip.parts[q.part].name) || q.rest < 0.5 || q.rest > 2) return;
      hit = { trip, q, x, v, t };
    });
    if (hit) {
      const p = hit.trip.parts[hit.q.part];
      T.clock = t;
      index.transit.aboard(hit.trip, { seat: true, part: hit.q.part });
      T.step();
      const m = index.transit.me.seat;
      if (m) {
        const d = (hit.q.x - m.hip[0]) * m.f,
          comes = hit.q.way * m.f * (p.turned ? -1 : 1) < 0;
        // o.full: so many passengers at least on the benches in front, up to 7 m away
        const { taken } = await import(url('riders.js')),
          { poolFor } = await import(url('index.js')),
          near = (p.model.seats || poolFor(p.name, 0)?.seats || []).filter((q, n) => {
            const f = (q.hip[0] - m.hip[0]) * m.f;
            return q !== m && f > 0.4 && f < 7 && taken(hit.trip.key, hit.q.part, n, p.name);
          }).length;
        if (near < (o.full ?? 0)) {
          t += 4;
          continue;
        }
        if (d > (o.from ?? 1.2) && d < (o.to ?? 2.8) && (o.comes === undefined || comes === o.comes)) {
          // everybody needs a few seconds to be there
          T.clock = t - 5;
          await T.settle(60);
          await T.run(t + (o.late ?? 0) - T.clock - 1, 0.05);
          await T.settle(40); // finer bodies are made in the background, and then fade in
          await T.run(1, 0.05);
          return { kind: l.kindOf(hit.trip.no), way: hit.trip.way, s: hit.x, v: hit.v, d, comes, seat: m };
        }
      }
      t += 4;
    }
  }
  return 'nobody';
};
// the first signal after a station, seen as the driver sees it: `away` metres before it. sec: seconds after the next train has passed
T.signal = async (id, st, o = {}) => {
  const l = await T.line(id),
    s = metre(l, st),
    { posts, aspect } = await import(new URL('js/th/transit/lights.js', document.baseURI).href),
    p = posts(l).find((p) => p.s > s && p.way > 0),
    [e, n, a] = T.at(l, p.s - (o.away ?? 14), l.apart(p.s) + (o.left ?? 0.4));
  await T.stand(e, n, 2.6, a - (o.turn ?? 6), o.pit ?? 6, o.fov ?? 50);
  return { s: p.s - s, shows: aspect(l, p, T.clock) };
};
// among the balloons of a field: u seconds after the first has gone up, looking `yaw` (degrees from north) past the one that hangs nearest
// to the others, `away` metres behind it
T.dawn = async (which, u, { yaw = 250, away = 70, side = 22, up = 4, pit = -3, fov = 60 } = {}) => {
  const { FIELDS, where } = await import(new URL('js/th/transit/balloons.js', document.baseURI).href),
    f = FIELDS[which];
  await T.goto(f.E, f.N, yaw);
  T.clock = Math.ceil(T.clock / 2400) * 2400 + u;
  const all = [],
    r = (yaw * Math.PI) / 180,
    d = [Math.sin(r), Math.cos(r)];
  for (let i = 0; i < f.n; i++) {
    const o = {};
    if (where(f, i, T.clock, o)) all.push({ i, E: o.E, N: o.N, up: o.up });
  }
  // the hindmost as seen that way, so that all the others are in front
  all.sort((a, b) => (a.E - b.E) * d[0] + (a.N - b.N) * d[1]);
  const q = all[0],
    ground = play.me.y;
  T.eye(q.E - d[0] * away + d[1] * side, q.N - d[1] * away - d[0] * side, ground + q.up + up, yaw, pit, fov);
  await T.settle(80);
  return { ground, all: all.map((q) => [q.i, q.E - f.E, q.N - f.N, q.up].map(Math.round)) };
};
// leaning out of a door while the train runs where the line is `s` metres long: o: { kind, way, left: which side, back: share of the train
// that is ahead, out: metres from the middle, up: over the rails, turn: degrees outwards from the way it goes, pit, fov }
T.lean = async (id, s, o = {}) => {
  const l = await T.line(id),
    [e, n] = T.at(l, s, 6);
  await T.goto(e, n, 0);
  const { train } = await import(new URL('js/th/transit/ride.js', document.baseURI).href);
  let hit = null;
  for (let t = T.clock + 10, end = t + 4e5; t < end && !hit; t += 0.5)
    l.each(t, s - 12, s + 12, (no, way, k, x, v) => {
      if (Math.abs(v) > 0.5 && (!o.kind || l.kindOf(no) === o.kind) && (!o.way || way === o.way)) hit = { no, way, t, v };
    });
  if (!hit) return 'none';
  const trip = train(l, hit.no, hit.way),
    P = trip.parts,
    far = Math.floor(P.length * (o.back ?? 0.7)),
    part = P.findIndex((p, i) => i >= far && p.model.walk);
  T.clock = hit.t - 5;
  index.transit.aboard(trip, { seat: true, part: part < 0 ? undefined : part });
  T.step();
  await T.settle(60);
  await T.run(5, 0.05);
  const { at } = index.transit.riding(),
    p = P[index.transit.me.part],
    a = at.a + (p.turned ? Math.PI : 0),
    m = o.left === false ? -1 : 1,
    x = o.along ?? p.model.half * 0.86,
    z = o.out ?? 1.75;
  T.eye(at.E + Math.cos(a) * x - Math.sin(a) * z * m, at.N + Math.sin(a) * x + Math.cos(a) * z * m, 0, 90 - (a * 180) / Math.PI - m * (o.turn ?? 8), o.pit ?? -4, o.fov ?? 62); // prettier-ignore
  T.free.h = at.h + (o.up ?? 2.5);
  return { kind: l.kindOf(hit.no), way: hit.way, v: hit.v, parts: P.length, part: index.transit.me.part, at: { ...at } };
};
// on board: lets the clock run until whoever sells things in the aisle stands `from` .. `to` metres before the seat (the way it faces)
T.vendor = async (from = 1.2, to = 2.6) => {
  let was = 0; // coming towards the seat, not going away
  for (let i = 0; i < 500; i++) {
    const v = index.transit.crowd?.().seller,
      r = index.transit.riding();
    if (v && r) {
      const f = index.transit.me.seat.f * (r.trip.parts[index.transit.me.part].turned ? -1 : 1),
        x = v[0] - play.me.x,
        z = v[2] - play.me.z,
        d = (x * Math.cos(r.at.a) - z * Math.sin(r.at.a)) * f;
      const near = d < was - 0.01;
      was = d;
      if (near && d > from && d < to && Math.abs(v[1] - play.me.y) < 3) {
        await T.settle(40);
        await T.run(1, 0.05);
        return { i, d, seat: index.transit.me.seat, t: T.clock };
      }
    }
    T.clock += 1.5;
    T.step(0.05);
    await nap(5);
  }
  return 'nobody';
};
// where to look while riding: degrees to the right of the way it goes
T.inside = async (right = 0, pit = 0) => {
  const r = index.transit.riding(),
    p = r.trip.parts[index.transit.me.part];
  camera.view.yaw = Math.PI / 2 - r.at.a + (p.turned ? Math.PI : 0) + (right * Math.PI) / 180;
  camera.view.pitch = (pit * Math.PI) / 180;
  // everybody dressed and their bodies faded in, or they stand there half way, as dots
  const { folk } = await import(new URL('js/th/folk/index.js', document.baseURI).href);
  for (let k = 0; k < 400 && (k < 12 || folk.close?.stats.waiting); k++) {
    T.step(k % 8 ? 0.0001 : 0.05);
    await nap(50);
  }
};
T.field = async (id, o = {}) => {
  while (!index.transit.fields) await nap(50);
  const f = index.transit.fields.find((q) => q.id === id),
    r = o.leave ? f.leave : f.land,
    s = o.s ?? 300,
    l = o.left ?? 60;
  let no = Math.ceil(T.clock / f.beat);
  while (!f.slot(no)) no++;
  T.clock = no * f.beat + (o.after ?? 0);
  const e = r.a[0] + r.ux * s - r.uy * l,
    n = r.a[1] + r.uy * s + r.ux * l;
  await T.stand(e, n, o.up ?? 2, 90 - (r.dir * 180) / Math.PI - (o.turn || 0), o.pit, o.fov);
  T.free.h = f.top(e, n) + (o.up ?? 2);
};
// an airliner on its way down, `before` seconds before it touches the ground (after it: less than 0). The eye stands `ahead` metres further on and
// `left` of its way, looking at it
T.plane = async (id, o = {}) => {
  while (!index.transit.fields) await nap(50);
  const f = index.transit.fields.find((q) => q.id === id),
    w = {},
    ahead = o.ahead ?? 70,
    left = o.left ?? 45;
  let no;
  // a field knows its flights only when somebody is near
  await T.goto(f.land.a[0] + 200, f.land.a[1], 0);
  for (let i = 0; !f.ready; i++) {
    if (i > 200) throw new Error('the field never comes: ' + id);
    await T.settle(5);
  }
  // twice: the way there takes time, and the plane does not wait
  for (let k = 0; k < 2; k++) {
    no = Math.ceil(T.clock / f.beat);
    const before = o.before ?? 6;
    // not every landing in the table has a plane
    for (let i = 0; !f.where(no, no * f.beat - before, w) || (o.kind && w.kind !== o.kind); no++)
      if (++i > 500) throw new Error('no such plane at ' + id);
    T.clock = no * f.beat - before;
    const c = Math.cos(w.a),
      s = Math.sin(w.a),
      e = w.E + c * ahead - s * left,
      n = w.N + s * ahead + c * left,
      look = (Math.atan2(w.E - e, w.N - n) * 180) / Math.PI + (o.turn || 0);
    if (!k) await T.goto(e, n, look);
    else {
      await T.stand(e, n, o.up ?? 1.8, look, 0, o.fov);
      T.free.pit = (Math.atan2(f.top(w.E, w.N) + w.h + 2 - T.free.h, Math.hypot(ahead, left)) * 180) / Math.PI + (o.pit ?? -6);
    }
  }
  return { no, kind: w.kind, stage: w.stage, high: +w.h.toFixed(1), top: f.top(w.E, w.N), ...T.free };
};
// a level crossing: number i of a line, or the first with at least that rank; `before` seconds before the nose of a train comes there. The eye
// stands `back` metres down the road and `left` of its middle, looking at the track, turned to the left
T.cross = async (id, o = {}) => {
  const l = await T.line(id),
    { shut, what } = await import(new URL('js/th/transit/barrier.js', document.baseURI).href);
  let i = o.i ?? l.cross.findIndex((q) => q[3] >= (o.rank ?? 3) && q[0] > (o.after ?? 0));
  const q = what(l, i);
  for (;;) {
    const s = shut([l], q.s, T.clock);
    if (s.next < 2) break;
    T.clock += s.next === Infinity ? 20 : Math.max(0.5, s.next - 1);
  }
  T.clock += shut([l], q.s, T.clock).next - (o.before ?? 0);
  const [e, n, a] = T.at(l, q.s, 0),
    r = ((90 - a) * Math.PI) / 180 + q.turn,
    b = o.back ?? 22,
    v = o.left ?? 5;
  await T.stand(
    e - Math.cos(r) * b - Math.sin(r) * v,
    n - Math.sin(r) * b + Math.cos(r) * v,
    o.up ?? 1.7,
    90 - (r * 180) / Math.PI - (o.turn || 0),
    o.pit,
    o.fov,
  );
  return { i, ...q };
};

T.run = async (sec, dt = 0.1) => {
  for (let t = 0; t < sec; t += dt) {
    T.step(dt);
    await nap(12);
  }
};
T.people = async (id, st, before = 20, o = {}) => {
  const l = await T.line(id),
    q = l.stations.find((q) => q.en === st),
    { coming } = await import(new URL('js/th/transit/waiting.js', document.baseURI).href);
  const a = coming(q, T.clock + 60);
  T.clock += 60 + a.in - before;
  await T.beside(id, st, o);
  await T.run(4);
  await T.beside(id, st, o);
  return { train: l.kindOf(a.no), way: a.way, crowd: index.transit.crowd?.() };
};
T.street = async (kind = 'pickup', o = {}) => {
  const s = index.transit.street;
  for (let i = 0; i < 40; i++) {
    const v = s.about(900).find((v) => v.k === kind && v.v > 3 && (!o.vr || v.vr === o.vr));
    if (v) {
      if (kind === 'bus')
        for (let k = 0; k < 100 && !index.poolFor(['bus', 'bus', 'cool', 'volt', 'coach'][o.vr ?? 1], 0); k++) await T.settle(12);
      s.take(v);
      await T.run(o.sec ?? 2, 0.05);
      await T.settle(40);
      await T.run(1, 0.05);
      return { v: v.v, on: play.mode, seat: index.transit.me.seat };
    }
    await T.run(2);
  }
  return 'none about';
};

// milliseconds of the main thread for ours alone, over n frames of 1/60 s: middle, slowest twentieth, slowest
T.ms = async (n = 240) => {
  const all = [],
    c = E().camera.position;
  for (let i = 0; i < n; i++) {
    T.clock += 1 / 60;
    const a = performance.now();
    B.mods.transit.update(1 / 60, c);
    all.push(performance.now() - a);
    if (i % 20 === 0) await nap(5);
  }
  all.sort((a, b) => a - b);
  return [all[n >> 1], all[Math.floor(n * 0.95)], all[n - 1]].map((v) => +v.toFixed(2));
};
// what our own things cost in this picture: the whole frame, and without everything of ours
T.cost = async () => {
  const S = E().scene,
    // some frames renew more shadow maps than others: the cheapest of several, with and without
    draw = async () => {
      let least = [Infinity, Infinity];
      for (let i = 0; i < 5; i++) {
        await T.draw(1);
        if (E().stat.tris < least[1]) least = [E().stat.calls, E().stat.tris];
      }
      return least;
    },
    all = await draw(),
    mine = [];
  S.traverse((o) => /^transit/.test(o.name) && mine.push([o, o.layers.mask]));
  for (const [o] of mine) o.layers.mask = 0;
  const rest = await draw();
  for (const [o, m] of mine) o.layers.mask = m;
  return { all, rest, ours: [all[0] - rest[0], all[1] - rest[1]], meshes: mine.length };
};
// what a frame of play costs while one rides on, by pass and by thing: average and worst of n frames. A still draws all shadow maps and counts double.
// From how far each thing is drawn does not matter here; `all` shows more lines
T.bill = async (n = 60, all = 26) => {
  const e = E(),
    R = e.renderer,
    draw = R.renderBufferDirect,
    from = {},
    sums = [];
  let K;
  const count = (g, o, k) => {
    if (!o.isMesh) return 0;
    if (o.isBatchedMesh || o._multiDrawCount !== undefined)
      return o._multiDrawCounts.subarray(0, o._multiDrawCount).reduce((s, v) => s + v, 0) / 3;
    const { start, count: most } = k || g.drawRange,
      m =
        Math.max(
          0,
          Math.min((g.index || g.attributes.position)?.count ?? 0, start + most, g.drawRange.start + g.drawRange.count) - start,
        ) / 3;
    if (o.isInstancedMesh) return m * o.count;
    if (!g.isInstancedBufferGeometry) return m;
    let room = Infinity;
    for (const q of Object.values(g.attributes)) {
      const by = q.meshPerAttribute || q.data?.meshPerAttribute;
      if (by) room = Math.min(room, q.count * by);
    }
    return m * Math.min(g.instanceCount, room);
  };
  const named = (o, m) => {
    for (let q = o; q; q = q.parent) if (q.name) return q.name;
    return m.name || o.type + ' ' + (o.material?.type ?? '');
  };
  R.renderBufferDirect = function (c, s, g, m, o, k) {
    // only counted, not drawn: that would take seconds a frame here
    const t = count(g, o, k),
      key = (c.name || 'main') + ' ' + named(o, m),
      q = (from[key] ??= [0, 0]);
    ((q[0] += t), q[1]++, (K[0] += t), K[1]++);
  };
  const keen = e.Q.keen;
  e.Q.keen = false;
  // the first frames fill the maps of shadows
  for (let i = -20; i < n; i++) {
    if (!i) for (const k in from) delete from[k];
    K = [0, 0];
    await T.run(1 / 30, 1 / 30);
    e.frame(1 / 30, B.C.t, B.C.d);
    if (i >= 0) sums.push(K);
  }
  e.Q.keen = keen;
  R.renderBufferDirect = draw;
  const M = (v) => +(v / 1e6).toFixed(2),
    worst = [...sums].sort((a, b) => b[0] - a[0])[0];
  return {
    // what the pictures of the river, the shadows and the map of roofs take of it
    passes: Object.fromEntries(
      ['main', 'mirror', 'shadow', 'roof', 'screen'].map((p) => [
        p,
        Object.entries(from)
          .filter(([k]) => k.startsWith(p))
          .reduce((s, [, q]) => [+(s[0] + q[0] / n / 1e6).toFixed(2), Math.round(s[1] + q[1] / n)], [0, 0]),
      ]),
    ),
    average: [M(sums.reduce((s, q) => s + q[0], 0) / n), Math.round(sums.reduce((s, q) => s + q[1], 0) / n)],
    worst: [M(worst[0]), worst[1]],
    most: Math.max(...sums.map((q) => q[1])),
    by: Object.entries(from)
      .sort((a, b) => b[1][0] - a[1][0])
      .slice(0, all)
      .map(([k, q]) => `${k}: ${Math.round(q[0] / n / 1000)}k ${(q[1] / n).toFixed(1)}`),
    calls: Object.entries(from)
      .sort((a, b) => b[1][1] - a[1][1])
      .slice(0, 14)
      .map(([k, q]) => `${k}: ${(q[1] / n).toFixed(1)}`),
  };
};
// which of our meshes cost what: [name, thousands of triangles, pieces, throws a shadow], the dearest first
T.parts = () => {
  const out = [];
  E().scene.traverse((o) => {
    if (!/^transit/.test(o.name) || !o.visible || !o.geometry) return;
    const g = o.geometry,
      n = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? (g.instanceCount === Infinity ? 1 : g.instanceCount) : 1;
    let v = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
    if (o._multiDrawCount !== undefined) v = [...o._multiDrawCounts.slice(0, o._multiDrawCount)].reduce((a, b) => a + b, 0);
    else if (g.drawRange.count !== Infinity) v = Math.min(v, g.drawRange.count);
    if (n && v) out.push([o.name, +((v * n) / 3000).toFixed(1), n, !!o.castShadow]);
  });
  return out.sort((a, b) => b[1] - a[1]);
};
// in the window seat of a flight (js/th/transit/journey.js), `s` seconds after it began to run; right: degrees to the right of the nose, or `out`: away from
// the nose to the side one sits on. Comes with the land there: at first a long wait, for later moments of the same flight a short one
T.flight = async (from, to, s, o = {}) => {
  const J = await import(new URL('js/th/transit/journey.js', document.baseURI).href),
    { transit } = index;
  while (!transit.fields || !transit.fly) await nap(50);
  const [a, b] = [from, to].map((id) => transit.fields.find((f) => f.id === id));
  T.air ??= {};
  const key = from + to;
  if (T.air.key !== key || transit.riding()?.trip.kind !== 'plane') {
    const no = J.nextFrom(T.clock);
    T.air = { key, no, trip: transit.flight(a, b, no) };
  }
  T.clock = J.starts(T.air.no) + s - (o.before ?? 1);
  if (play.mode !== 'aboard' || transit.riding()?.trip !== T.air.trip) transit.aboard(T.air.trip, { part: 0, seat: true });
  for (let k = 0; k < 200 && !index.poolFor('cabin', 0); k++) await T.settle(5);
  T.step(0.001);
  await T.settle(o.settle ?? 400);
  await T.run(o.before ?? 1, 0.05);
  await T.inside((o.out ?? 78) * T.air.trip.side, o.pit ?? -4);
  const { now, at } = transit.riding(),
    f = now.field;
  return { s: now.s, stage: now.stage, up: Math.round(at.h - f.top(at.E, at.N)), land: Math.round(at.h - land.at(at.E - frame.O.x, -at.N - frame.O.z)), seat: transit.me.seat?.hip }; // prettier-ignore
};
// on a coach out of the town one is in; s: seconds on the road, there: already near the other one; right, pit: where one looks
T.coach = async (from, to, there, s, o = {}) => {
  while (!index.transit.tour) await nap(50);
  const [a, b] = [from, to].map((id) => index.transit.towns.find((c) => c.id === id)),
    j = there ? b : a;
  if (play.mode === 'aboard') play.enter('foot', {});
  await T.goto(j.E1, j.N1, 0);
  const [x, z] = frame.toScene(j.E1, j.N1);
  play.enter('foot', { x, z });
  await T.run(1);
  index.transit.tour(b);
  for (let k = 0; k < 300 && play.mode !== 'aboard'; k++) await T.run(0.1, 0.1);
  if (play.mode !== 'aboard')
    return { mode: play.mode, alive: B.E.stat, me: [play.me.x, play.me.z], town: index.transit.tours().length };
  await T.run(s, 0.05);
  await T.inside(o.right ?? -70, o.pit ?? -4);
  const { now, trip } = index.transit.riding() ?? {};
  return { mode: play.mode, v: now?.v, key: trip?.key, to: trip?.to.en, seat: index.transit.me.seat?.hip };
};
