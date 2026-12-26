// For render.js: brings an animal in front of the camera. Give it with --js "$(cat tools/dev/animals/seek.js)", then in a view:
//   "100.4875,13.7265,30,30,12,1 @9.3 dog #await seek('dog', { d: 3.2, yaw: 35, pit: 12, doing: ['sleep'] })"
// It lets the squares round the view fill up, says what lives there (SEEK ... in the log), stops the animals' clock and aims.
// Written, but never yet run to the end.
window.seek ??= async (kind, o = {}) => {
  const A = B.mods.animals,
    C = B.C,
    w = (ms) => new Promise((r) => setTimeout(r, ms)),
    all = {};
  A.hold.t = null;
  if (o.t) A.hold.t = o.t;
  const eye = () => B.E.camera.position;
  C.update(0.1);
  let hit = null,
    bad = 0;
  for (let k = 0; k < (o.tries || 260); k++) {
    B.E.stream(eye(), C.t);
    try {
      B.mods.play.update(0.05);
      A.update(0.05, eye());
    } catch (e) {
      if (!bad++) console.error('SEEK', e.stack);
    }
    await w(30);
    if (k > 120 && k % 10 === 0) {
      const L = A.near(C.t.x, C.t.z, o.r || 280);
      for (const q of L) all[q.kind] = Math.max(all[q.kind] || 0, L.filter((p) => p.kind === q.kind).length);
      hit = L.find(
        (q) => (kind instanceof Array ? kind.includes(q.kind) : q.kind === kind) && (!o.doing || o.doing.includes(q.doing)),
      );
      if (hit) break;
    }
  }
  console.warn(
    'SEEK',
    kind,
    hit ? `${hit.kind} ${hit.doing} ${hit.d.toFixed(0)} m` : 'none',
    JSON.stringify(all),
    JSON.stringify(A.stat),
  );
  if (!hit) return;
  A.hold.t = A.hold.t ?? Date.now() / 1000 - 1767225600;
  const R = Math.PI / 180,
    old = (window.tick0 ??= window.tickStill);
  let k = 0;
  const aim = () => {
    const b = A.near(hit.x, hit.z, 30).find((q) => q.id === hit.id) || hit;
    C.set({ x: b.x, z: b.z, y: b.y + (o.up ?? 0.3), d: o.d || 4, yaw: (o.yaw ?? 30) * R, pit: (o.pit ?? 10) * R });
    for (let i = 0; i < 3; i++) C.update(0.1);
  };
  for (let i = 0; i < 60; i++) {
    aim();
    A.update(0.03, eye());
    await w(25);
  }
  aim();
  window.tickStill = (d) => {
    if (k++ < 1) aim();
    old(d);
    if (k === 6) console.warn('STAT', JSON.stringify(A.stat));
  };
};
