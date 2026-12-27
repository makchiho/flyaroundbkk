// node tools/test/khantoke.mjs: the six dances of the khantoke hall from their first second to the last: everybody comes out through the two openings
// in the wall behind the stage, not into it, is on the boards while they dance, and is behind the wall again before the next ones come.
import './shell.mjs';
import assert from 'node:assert/strict';
const js = new URL('../../js/', import.meta.url).href,
  root = js + 'th/khantoke/',
  { DANCES, LONG, REST, on, spot } = await import(root + 'dance.js'),
  { STAGE, WAY } = await import(root + 'stage.js');
const BODY = 0.3, // as in js/th/folk/mind.js
  WALL = 0.05, // half its thickness
  DT = 0.05;
// what is really solid there, as the page hands it to js/play/solid.js: the lowest sill in a way out stops everybody
const WALLS = await (async () => {
  const { Place } = await import(js + 'th/kit/place.js'),
    { runJobs, jobs } = await import(js + 'hooks.js'),
    { place, build } = await import(root + 'index.js'),
    P = new Place(place, { flat: false }),
    eye = { x: P.at[0] + 5, y: P.y0 + 2, z: P.at[1] + 25 },
    out = [];
  globalThis.calls = {};
  P.begin(build);
  for (let i = 0; i < 5000 && !(P.idle && !jobs.length); i++) {
    P.update(0.016, eye, i / 60);
    runJobs(3, eye);
    await new Promise((r) => setTimeout(r));
  }
  for (const [, { walls }] of calls.add ?? [])
    for (let i = 0; i + 5 < (walls?.length ?? 0); i += 6) out.push([...walls.slice(i, i + 6)]);
  P.end();
  assert.ok(out.length > 20, 'the hall has walls');
  return out.filter((w) => w[4] < STAGE.y + 1.6 && w[5] > STAGE.y - 0.02);
})();
const off = (p, [ax, az, bx, bz]) => {
  const dx = bx - ax,
    dz = bz - az,
    k = Math.max(0, Math.min(1, ((STAGE.x + p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(STAGE.x + p.x - ax - dx * k, p.z - az - dz * k);
};
let fast = 0,
  close = 9;
for (const dance of DANCES) {
  const n = dance.who.length;
  let was = null;
  for (let u = -REST; u < LONG; u += DT) {
    const at = dance.who.map((_, i) => spot(dance, i, u)),
      say = (i, what) => `${dance.id} ${i} at ${u.toFixed(2)} s (${at[i].x.toFixed(2)}, ${at[i].z.toFixed(2)}): ${what}`;
    at.forEach((p, i) => {
      assert.ok([p.x, p.z, p.turn].every(Number.isFinite) && p.act, say(i, 'no place'));
      const X = STAGE.x + p.x,
        from = Math.abs(X - WAY.x);
      if (from < BODY + WALL) assert.ok(Math.abs(Math.abs(p.z) - WAY.at) < WAY.wide / 2 - BODY, say(i, 'in the wall'));
      assert.ok(X < WAY.x || X > WAY.x + 0.05 || Math.abs(Math.abs(p.z) - WAY.at) < WAY.wide / 2, say(i, 'in the wall'));
      for (const w of WALLS) assert.ok(off(p, w) > BODY - 0.05, say(i, 'against what is solid: ' + w.map((v) => v.toFixed(2))));
      if (X < WAY.x) assert.ok(X > STAGE.x0 + 0.2 && Math.abs(p.z) < STAGE.z - 0.2, say(i, 'off the boards'));
      if (u < 0 || u > LONG - 0.2) assert.ok(X > WAY.x + BODY, say(i, 'seen while waiting'));
      if (u > 10 && u < 55) assert.ok(X < WAY.x - BODY - WALL, say(i, 'not on the boards'));
      if (was) {
        const v = Math.hypot(p.x - was[i].x, p.z - was[i].z) / DT;
        fast = Math.max(fast, v);
        assert.ok(v < 1.8, say(i, `${v.toFixed(1)} m/s`));
      }
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(p.x - at[j].x, p.z - at[j].z);
        close = Math.min(close, d);
        assert.ok(d > 0.45, say(i, `${d.toFixed(2)} m from ${j}`));
      }
    });
    was = at;
  }
  assert.ok(n > 1);
}
// the programme goes round without a gap
for (let t = 0; t < 2 * DANCES.length * (LONG + REST); t += 0.5) {
  const { no, dance, u } = on(t);
  assert.ok(dance === DANCES[no] && u >= -REST && u < LONG);
}
console.log(`khantoke ok: ${DANCES.length} dances, fastest ${fast.toFixed(2)} m/s, closest ${close.toFixed(2)} m`);
