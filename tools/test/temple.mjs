// node tools/test/temple.mjs : manners in the temples of the country, over all places.
//   a crowd on a raised floor under a roof of a temple says whether that is a hall (`hall: true` or `false`); in a hall everybody kneels; they look to the image, are barefoot and
//   covered, and no monk is among them;   no woman stands within reach of a monk, in any crowd;   where people pray before monks they are lower and out of reach
import './shell.mjs';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url).href,
  dir = new URL('../../js/th/', import.meta.url),
  self = fileURLToPath(import.meta.url),
  { modest, covered, visitor, places, apart, near, worn, REACH, ROOM, KNEELS } = await import(root + 'js/th/folk/temple.js'),
  { read, dressFor } = await import(root + 'js/th/folk/cast.js'),
  { SCENES } = await import(root + 'js/th/folk/scenes.js'),
  { roles } = await import(root + 'js/th/folk/who.js');
const dice = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
if (process.env.PART) {
  process.on('uncaughtException', (e) => (console.log(e.stack), process.exit(1)));
  process.on('unhandledRejection', (e) => (console.log(e.stack), process.exit(1)));
  const { Place } = await import(root + 'js/th/kit/place.js'),
    { runJobs, jobs } = await import(root + 'js/hooks.js');
  console.warn = () => {};
  let bad = 0;
  const say = (...a) => (bad++, console.log(...a));
  for (const name of process.argv.slice(2)) {
    globalThis.calls = {};
    const { place, build } = await import(root + `js/th/${name}/index.js`),
      P = new Place(place, { flat: false }),
      eye = { x: P.at[0] + 5, y: P.y0 + 2, z: P.at[1] + 25 };
    P.begin(build);
    while (!(P.idle && !jobs.length)) {
      P.update(0.016, eye, performance.now() / 1000);
      runJobs(3, eye);
      await new Promise((r) => setTimeout(r));
    }
    // the same words by which js/play/places.js knows a temple
    const temple = /\b(Wat|Phra That|Pathom Chedi|chedis|Buddha|Phanom Rung|Phimai|Prang)\b/.test(place.name),
      raised = (x, y, z) => y !== undefined && y > P.ground(x, z) + 0.45;
    // is there anything over their heads? Straight up through the model as it is seen from afar, and through what stands in it many times
    const { Smith } = await import(root + 'js/th/kit/smith.js'),
      S = new Smith(place, {});
    await S.open(build);
    const m = await S.far(),
      at = m.position?.[0] ?? [],
      I = m.index ?? [],
      over = (x, y, z) => {
        for (let i = 0; i < I.length; i += 3) {
          const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
            d = (at[b + 2] - at[c + 2]) * (at[a] - at[c]) + (at[c] - at[b]) * (at[a + 2] - at[c + 2]);
          if (Math.abs(d) < 1e-9) continue;
          const u = ((at[b + 2] - at[c + 2]) * (x - at[c]) + (at[c] - at[b]) * (z - at[c + 2])) / d,
            v = ((at[c + 2] - at[a + 2]) * (x - at[c]) + (at[a] - at[c]) * (z - at[c + 2])) / d,
            h = u * at[a + 1] + v * at[b + 1] + (1 - u - v) * at[c + 1];
          if (u >= 0 && v >= 0 && u + v <= 1 && h > y + 1.9 && h < y + 27) return true;
        }
        return false;
      },
      inside = (x, y, z) => [-0.7, 0, 0.7].filter((d) => over(x + d, y, z + d * 0.6)).length > 1;
    let halls = 0;
    for (const p of P.rows.people) {
      if (p.how?.hall) {
        halls++;
        if (p.is === 'crowd' && p.turn === undefined)
          say(`${name}: people kneel at ${p.x} ${p.z} and nobody said where the image is (turn)`);
      } else if (temple && p.is === 'crowd' && p.how?.hall === undefined && raised(p.x, p.y, p.z) && inside(p.x, p.y, p.z))
        say(`${name}: a crowd on a raised floor under a roof at ${p.x} ${p.z}, ${p.y}: hall: true, or false where it is no hall`);
    }
    if (halls) console.log(`${name}: ${halls} in halls`);
    P.end();
  }
  process.exit(bad ? 1 : 0);
}
// ---- the rules themselves, over some thousand people ----
for (const role of roles)
  for (let i = 0; i < 60; i++) {
    const v = visitor(dice(i * 7919 + 3), role),
      q = worn(v);
    assert.ok(
      covered(v) && v[2] % 64 === 63 && q.foot === 'bare' && q.trunk !== 'robe' && q.years >= 8,
      `${role} ${i} in a hall: ${JSON.stringify(q)}`,
    );
    if (read(dressFor(dice(i), role, 'stand')).years >= 8) assert.ok(covered(modest(dressFor(dice(i), role, 'stand'))), role);
  }
for (let n = 1; n < 12; n++) {
  const L = places(dice(n), n, 2.4, 0.7);
  assert.equal(L.length, n);
  L.forEach(([x, y, f], i) => {
    assert.ok(Math.abs(f - 0.7) < 0.1, 'all look to the image');
    for (const [u, v] of L.slice(0, i)) assert.ok(Math.hypot(x - u, y - v) > ROOM * 0.75, 'nobody kneels in another');
  });
}
// ---- the crowds as the game lays them out: monks and women thrown together at random ----
let monks = 0,
  sent = 0;
for (let k = 0; k < 400; k++) {
  const r = dice(k * 31 + 1),
    o = [];
  for (let i = 0; i < 6; i++) {
    const x = r() * 5, z = r() * 5; // prettier-ignore
    o.push(x, 0, z, 0, x, 0, z, 0, r(), 0, r() < 0.3 ? 3 : 2, 0, ...dressFor(r, r() < 0.4 ? 'monk' : 'walker', 'stand'));
  }
  const robes = () => o.filter((_, i) => i % 24 === 0 && read(o, 0).trunk).length && [0, 1, 2, 3, 4, 5].filter((i) => read(o, i * 24 + 12).trunk === 'robe'); // prettier-ignore
  const was = robes().length;
  apart(o, () => dressFor(r, 'keeper', 'stand'));
  const now = robes();
  ((monks += was), (sent += was - now.length));
  for (const i of now)
    for (let j = 0; j < 6; j++)
      if (j !== i && read(o, j * 24 + 12).fem > 0.5 && read(o, j * 24 + 12).trunk !== 'robe') assert.ok(!near(o, i * 24, j * 24), 'a woman within reach of a monk'); // prettier-ignore
}
assert.ok(sent > 50 && monks - sent > 50, 'monks there are all the same');
// ---- those who kneel before monks ----
for (let k = 0; k < 50; k++) {
  const s = SCENES.blessing(dice(k)),
    M = s.people.filter((p) => p.role === 'monk'),
    L = s.people.filter((p) => p.role !== 'monk');
  for (const m of M) {
    assert.ok(
      s.things.some((t) => t.name === 'dais' && Math.hypot(t.x - m.x, t.z - m.z) < 0.1),
      'monks sit higher',
    );
    for (const l of L)
      assert.ok(Math.hypot(l.x - m.x, l.z - m.z) > REACH && l.act === 'pray' && l.indoors, 'out of reach, on their knees');
  }
}
assert.equal(KNEELS, 8);
// ---- all places ----
const names = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(dir).filter((n) => !['kit', 'forms', 'swatches', 'stuff'].includes(n) && existsSync(new URL(n + '/place.js', dir))), // prettier-ignore
  parts = [0, 1, 2, 3].map((k) => names.filter((_, i) => i % 4 === k)).filter((l) => l.length),
  codes = await Promise.all(parts.map((l) => new Promise((ok) => {
    const p = spawn(process.execPath, [self, ...l], { env: { ...process.env, PART: 1 }, stdio: ['ignore', 'pipe', 'ignore'] });
    p.stdout.on('data', (d) => process.stdout.write(String(d).split('\n').filter((s) => s && !s.startsWith('signs:')).map((s) => s + '\n').join('')));
    p.on('close', ok);
  }))); // prettier-ignore
if (codes.some((c) => c)) (console.log('temple: FAULTS'), process.exit(1));
console.log(`temple ok: ${names.length} places, ${monks} monks in mixed crowds, ${sent} of them turned out to be somebody else`);
process.exit(0);
