// Over the edge of Bangkok on foot, in Node: node tools/dev/walk/edge.mjs west|north|east [how far along it, metres N or E]
// Looks for streets that lead across, walks each from 90 m inside to 90 m outside and says where the ground jumps, where one is held up, and
// whether the street goes on on the other side.
const [side = 'west', at = side === 'north' ? 6000 : 4000] = process.argv.slice(2),
  { OLD } = await import('../../../js/border.js'),
  { ll } = await import('./ll.mjs'),
  A = +at,
  p = side === 'north' ? [A, OLD.north] : side === 'east' ? [OLD.east, A] : [OLD.west, A],
  out = side === 'north' ? [0, -1] : side === 'east' ? [1, 0] : [-1, 0]; // scene directions
globalThis.across = async () => {
  const { play, solid, walk, land, O, settle, E } = globalThis,
    X0 = p[0] - O.x,
    Z0 = -p[1] - O.z,
    along = [-out[1], out[0]];
  await settle(25000);
  // what lies along the edge
  const found = [];
  for (let k = -240; k <= 240; k += 4) {
    const x = X0 + along[0] * k,
      z = Z0 + along[1] * k,
      s = solid.street(x - out[0] * 25, z - out[1] * 25, 5);
    if (!s || Math.abs(s.dx * out[0] + s.dz * out[1]) < 0.75) continue;
    if (found.some((f) => Math.hypot(f.x - s.x, f.z - s.z) < 14)) continue;
    found.push(s);
  }
  console.log(`${side} at ${A}: ${found.length} streets lead towards the edge`);
  const { body } = walk;
  for (const s of found.slice(0, 6)) {
    const way = Math.sign(s.dx * out[0] + s.dz * out[1]);
    walk.put(s.x - s.dx * way * 65, s.z - s.dz * way * 65, 0, null);
    let worst = 0,
      where = 0,
      gone = 0,
      lost = 0,
      still = 0,
      y = body.y;
    const deep = () => (body.x - X0) * out[0] + (body.z - Z0) * out[1];
    for (let k = 0; k < 30 * 70 && deep() < 90; k++) {
      if (k % 10 === 0) (solid.load(body.x, body.z, 40), k % 60 === 0 && (E.stream(E.camera.position.set(body.x, body.y + 2, body.z), { x: body.x, y: 0, z: body.z }), await new Promise((r) => setTimeout(r, 0)))); // prettier-ignore
      const t = solid.street(body.x, body.z, 12);
      if (!t) lost++;
      // along the street, drawn to its middle
      let dx = out[0],
        dz = out[1];
      if (t && t.dx * out[0] + t.dz * out[1] !== 0) {
        const w = Math.sign(t.dx * out[0] + t.dz * out[1]);
        dx = t.dx * w + (t.x - body.x) * 0.15;
        dz = t.dz * w + (t.z - body.z) * 0.15;
      }
      const px = body.x,
        pz = body.z;
      walk.step(1 / 30, { move: [0, 1] }, Math.atan2(dx, -dz));
      const d = Math.hypot(body.x - px, body.z - pz);
      gone += d;
      if (d < 0.02) still++;
      if (Math.abs(body.y - y) > worst) ((worst = Math.abs(body.y - y)), (where = deep()));
      y = body.y;
    }
    console.log(
      `  class ${s.class} ${s.kind}, ${(s.half * 2).toFixed(1)} m wide at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}: came to ${deep().toFixed(0)} m outside after ${gone.toFixed(0)} m; largest step ${worst.toFixed(2)} m at ${where.toFixed(0)}; held up ${(still / 30).toFixed(1)} s, without a street ${(lost / 30).toFixed(1)} s, ${body.mode} at ${body.y.toFixed(2)}`,
    );
  }
};
process.argv.splice(2, 9, ll(...p).join(), 'await across()');
await import('./ingame.mjs');
