// What the first picture after a far jump is like, on foot and at the wheel: is something in front of the lens?
//   node tools/dev/walk/ingame.mjs lon,lat "$(cat tools/dev/walk/firstlook.js)"
// Prints for each: the road (width, class), what stands within 2 m of the lens, whether the player or the vehicle is hidden, and how much of
// the picture (rays through it, a third to each side and as far up and down) is nearer than 4 m.
await settle(12000);
globalThis.self ??= globalThis;
const { geo } = await import('../../../js/land/frame.js');
const inbox = new Map();
let desk = null;
try {
  const old = self.onmessage;
  await import('../../../js/play/hud/desk-worker.js');
  const go1 = self.onmessage;
  self.onmessage = old;
  desk = (E, N) =>
    new Promise((ok) => {
      const post = self.postMessage;
      self.postMessage = (m) => ((self.postMessage = post), ok(m.a ?? null));
      go1({ data: { id: 1, what: 'snap', E, N, by: 'car' } });
    });
} catch (e) {
  return 'no desk: ' + e.message;
}
const me0 = { x: play.me.x, z: play.me.z },
  T = globalThis.TARGET ?? [me0.x + O.x, -me0.z - O.z],
  q = await desk(T[0], T[1]),
  at = q && q.d < 400 ? { x: q.E - O.x, z: -q.N - O.z, yaw: q.dir } : { x: T[0] - O.x, z: -T[1] - O.z, yaw: 0 },
  out = [`snapped ${q ? q.d.toFixed(0) + ' m, class ' + q.c : 'none'}`];
const look = (what) => {
  const c = E.camera,
    p = c.position,
    v = c.getWorldDirection(new c.position.constructor()),
    yaw = Math.atan2(v.x, -v.z),
    pit = Math.asin(v.y),
    { me } = play,
    s = solid.street(me.x, me.z, 30),
    near = solid.inside(p.x, p.z, 2, p.y - 0.6, 1.2).length,
    top = what === 'drive' ? 1.1 : 1.45;
  let shut = 0;
  for (const side of [-0.35, 0, 0.35])
    shut += solid.ray(p.x, p.y, p.z, me.x + Math.cos(yaw) * side, me.y + top, me.z + Math.sin(yaw) * side, 0.02, true) < 0.97;
  let close = 0,
    n = 0;
  for (let i = -6; i <= 6; i++)
    for (let j = -2; j <= 3; j++) {
      const a = yaw + i * 0.095,
        e = pit + j * 0.1;
      n++;
      close +=
        solid.ray(
          p.x,
          p.y,
          p.z,
          p.x + Math.sin(a) * Math.cos(e) * 4,
          p.y + Math.sin(e) * 4,
          p.z - Math.cos(a) * Math.cos(e) * 4,
          0.02,
          true,
        ) < 1;
    }
  const over = solid.ray(me.x, me.y + 2.3, me.z, me.x, me.y + 9, me.z, 0.02, true) < 1,
    bad = near > 0 || shut > 0 || close / n > 0.08 || (what === 'drive' && (!s || s.half * 2 < 5.5 || over));
  return `${what} ${bad ? 'BAD' : 'ok'} at ${me.x.toFixed(0)},${me.z.toFixed(0)}, ${Math.hypot(me.x - at.x, me.z - at.z).toFixed(0)} m off; road ${s ? (s.half * 2).toFixed(1) + ' m class ' + s.class : 'none'}${over ? ', roof over it' : ''}; near the lens ${near}, hidden ${shut}/3, close ${((close / n) * 100).toFixed(0)} %`;
};
for (const what of ['drive', 'foot']) {
  play.me.y = solid.bare(at.x, at.z);
  play.enter(what, { ...at, sudden: true, again: true, roam: true, ride: 'tuktuk' });
  for (let k = 0; k < 60 && !(what === 'drive' ? play.ride : walk.body.time > 0); k++) (await settle(400), await go(0.1));
  await settle(4000);
  await go(2);
  out.push(look(what));
}
return out.join('\n');
