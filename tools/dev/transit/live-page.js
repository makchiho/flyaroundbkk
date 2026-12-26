// More helpers for pictures in the whole game, see live.cjs: run in the page after it has come up.
//   await T.line(id)                     a line with its course;   T.at(line, s, left) -> [E, N, direction in degrees from north]
//   await T.meet(id, station, kind, wait)  sets the clock to when the next train stands or passes there -> the line, or null
//   await T.beside(id, station or s, { left, up, turn, on, pit, fov })   the camera beside a line, looking along it, turned to the left
//   await T.pier(route, i, { off, along, up, turn, later })    the camera off a pier when a boat has come there `later` seconds ago
//   await T.board(id, station, { kind, seat, no })             gets on the next train there;  T.inside(yaw from ahead, pitch)
//   await T.field(id, { s, left, up, turn, after })            beside the runway, `after` seconds after a landing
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
// where to look while riding: degrees to the right of the way it goes
T.inside = (right = 0, pit = 0) => {
  const r = index.transit.riding(),
    p = r.trip.parts[index.transit.me.part];
  camera.view.yaw = Math.PI / 2 - r.at.a + (p.turned ? Math.PI : 0) + (right * Math.PI) / 180;
  camera.view.pitch = (pit * Math.PI) / 180;
  T.step(0.0001);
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
