// E in the air: down to whatever one can stand on and off, from 7, 20 and 35 m over places of all kinds. Is there always something, is the way down
// free and without a jump, does one stand where one can stand (not in the traffic, not in a wall), and did the hint say what then happened?
// Once more from 20 m, and while it comes down a hall is put where it stood the time before: then it has to go elsewhere.
//   node tools/test/below.mjs [region ...]   LOUD=1: every landing      a region whose land is not in this workshop is NOT JUDGED
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const REGIONS = {
    siam: [100.5341, 13.7455, 8],
    yaowarat: [100.5095, 13.7405, 8],
    river: [100.5135, 13.7318, 8],
    chiangmai: [98.9925, 18.7877, 8],
    patong: [98.2952, 7.8935, 8],
    maeklong: [99.9998, 13.4072, 7],
    fields: [100.15, 14.45, 5],
    water: [100.4899, 13.7445, 4],
    sea: [98.2805, 7.893, 4],
  },
  names = process.argv.slice(2);
if (names.length !== 1) {
  const all = names.length ? names : Object.keys(REGIONS),
    how = all.map((n) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), n], { stdio: 'inherit' }).status),
    bad = all.filter((_, i) => how[i] && how[i] !== 2);
  console.log(bad.length ? 'below: FAULTS in ' + bad.join(', ') : 'below ok: ' + all.filter((_, i) => !how[i]).join(', '));
  process.exit(bad.length ? 1 : 0);
}
await import('./dummy/files.mjs');
const { open } = await import('./dummy/page.mjs'),
  [lon, lat, many] = REGIONS[names[0]],
  { geo } = await import('../../js/land/frame.js'),
  { tileOf, old } = await import('../../js/land/height.js'),
  need = tileOf(...geo(lon, lat)).join('_');
if (
  !old(...geo(lon, lat)) &&
  !JSON.parse(readFileSync(new URL('../../th/land/index.json', import.meta.url))).tiles.includes(need)
) {
  console.log(`${names[0]}: NOT JUDGED, th/land has no tile ${need} here`);
  process.exit(2);
}
const B = await open(`?still&n=1&lite&at=${lon},${lat},160,0,25,8`),
  { E, C, Tr } = B,
  { play, walk, solid } = await import('../../js/play/index.js'),
  { updateMods } = await import('../../js/mods.js'),
  { Vector3 } = await import('three'),
  net = await import('../../js/traffic/net.js'),
  bird = await import('../../js/mod/bird.js'),
  { stands } = await import('../../js/th/index.js'), // what is made by hand there comes later
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  f = (v) => +v.toFixed(1),
  S = bird.state;
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, view: false, brake: false, horn: false, lights: false, reset: false, steer: 0, gas: 0, back: 0, kind: 'keys' }); // prettier-ignore
const hand = { x: 0, y: 0, flap: 0, dive: 0, land: false, lookX: 0, lookY: 0, idle: 0 };
bird.input((dt, h) => Object.assign(h, hand));
const step = (dt) => {
  bird.solid.debug().h = null; // the heights for the flight are read from a picture, and here nothing is drawn
  updateMods(dt, E.camera.position);
  C.update(dt);
  E.stream(E.camera.position, C.t);
  Tr.update(dt, E.camera.position);
};
for (let k = 0; k < 6000 && !(play.ctx && bird.ways.down); k++) (updateMods(0, E.camera.position), await wait(5));
const [X, Z] = B.ll(lon, lat);
let bad = 0, n = 0, longest = 0, slow = 0, steps = 0, waits = 0, last = null; // prettier-ignore
const what = {};
for (let i = 0; i < many; i++)
  for (const [high, late] of [[7], [20], [20, true], [35]]) {
    // prettier-ignore
    if (late && (!last || last.i !== i)) continue; // it jumped into the water there
    const r = 28 * Math.sqrt(i) * 1.6,
      x = X + Math.sin(i * 2.4) * r,
      z = Z - Math.cos(i * 2.4) * r,
      open = (a, y) =>
        solid.ray(x, y, z, x - Math.sin(a) * 9, y, z - Math.cos(a) * 9, 1.5) === 1 && !solid.inside(x, z, 1.5, y - 1, 2).length;
    play.enter('map');
    for (let k = 0; k < 4000; k++) {
      C.set({ x, z, y: 0, d: 90, yaw: 0, pit: 0.9 });
      updateMods(0, E.camera.position);
      E.stream(E.camera.position, C.t);
      solid.load(x, z, 70);
      if (k > (n ? 5 : 60) && !E.stat.want && E.idle() && solid.ready(x, z, 60) && stands(x, z)) break;
      await wait(3);
    }
    // so high over whatever is there, a roof too, and not in the side of a tower
    const y = Math.max(solid.ground(x, z, 400).y, solid.wet(x, z) ?? -1e9) + high,
      yaw = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => i * 1.7 + (k * Math.PI) / 4).find((a) => open(a, y));
    if (yaw === undefined) {
      console.log('     no room to fly over', f(x), f(z));
      continue;
    }
    play.enter('fly', { sudden: true });
    bird.flight.start(new Vector3(x, y, z), yaw, 14);
    S.auto = false;
    for (let k = 0; k < 24; k++) (step(k < 10 ? 0 : 1 / 30), await wait(8)); // (the hint looks twice a second)
    const hint = play.offer?.say?.en,
      name = `${names[0]} ${i} at ${f(x)},${f(z)} ${high} m up${late ? ', a hall comes' : ''}`,
      t = performance.now();
    bird.land();
    slow = Math.max(slow, performance.now() - t);
    // the rest of the search is spread over the next pictures
    let after = 0;
    for (; after < 30 && S.mode === 'air' && play.mode === 'fly'; after++) {
      const t = performance.now();
      step(1 / 30);
      steps = Math.max(steps, performance.now() - t);
      await wait(1);
    }
    waits = Math.max(waits, after);
    n++;
    const wrong = [];
    if (after > 8) wrong.push(`thinks for ${after} pictures`);
    let s = 0,
      site = null,
      far = 0,
      cut = 0,
      eye = 0;
    if (S.mode !== 'land')
      wrong.push(play.mode === 'foot' ? 'what is solid has not come' : `nothing to land on from ${[S.p.x, S.p.y, S.p.z].map(f)}`);
    else {
      let p = S.p.clone(),
        c = E.camera.position.clone();
      for (; s < 4 && play.mode === 'fly'; s += 1 / 30) {
        if (late && Math.abs(s - 0.4) < 0.01)
          solid.add('late', { x: last.x, y: last.y, z: last.z, boxes: [0, 0, 0, 4, 4, -1, 2.4] });
        step(1 / 30);
        await wait(1);
        if (play.mode !== 'fly') break;
        far = Math.max(far, S.p.distanceTo(p) * 30);
        if (solid.ray(p.x, p.y, p.z, S.p.x, S.p.y, S.p.z, 0.35, true) < 1) cut ||= [p.x, p.y, p.z, S.p.y].map(f);
        p = S.p.clone();
      }
      site = { ...play.me };
      for (let k = 0; k < 45; k++) {
        c.copy(E.camera.position);
        step(1 / 30);
        eye = Math.max(eye, c.distanceTo(E.camera.position));
      }
      const { me } = play,
        b = walk.body,
        g = solid.ground(b.x, b.z, b.y + 0.3),
        st = solid.street(b.x, b.z, 25);
      if (!late) longest = Math.max(longest, s);
      if (play.mode !== 'foot') wrong.push('still ' + play.mode);
      else if (!['foot', 'swim'].includes(b.mode)) wrong.push('is ' + b.mode);
      if (hint !== 'Jump into the water' && Math.hypot(site.x - b.x, site.z - b.z) > 0.3) wrong.push('is pushed about');
      if (late && Math.max(Math.abs(S.p.x - last.x), Math.abs(S.p.z - last.z)) < 4.5 && S.p.y < last.y + 2)
        wrong.push('stands in the hall');
      if (s > (late ? 3.2 : 2.3)) wrong.push(`took ${f(s)} s`);
      if (far > 75) wrong.push(`as fast as ${f(far)} m/s`);
      if (cut) wrong.push('through something at ' + cut);
      if (eye > 2.5) wrong.push(`the picture jumps ${f(eye)} m`);
      if (Math.hypot(me.x - x, me.z - z) > 48) wrong.push(f(Math.hypot(me.x - x, me.z - z)) + ' m away');
      if (b.mode === 'down')
        wrong.push(
          `run over or fallen, from ${[site.x, site.y, site.z].map(f)} street class ${st?.class} off ${f(st?.off)} half ${f(st?.half)}`,
        );
      if (b.mode === 'foot' && g.kind === 'asphalt' && st?.class < 5 && st.off < st.half) wrong.push('in the traffic');
      if (b.mode === 'foot' && g.kind === 'asphalt')
        for (const e of [...net.edges.values()].flat()) {
          const q = e.c < 5 && !(e.over?.[0] > 2.5) && net.on(e, b.x, -b.z);
          if (q && Math.abs(q.o) < e.w / 2) wrong.push(`where cars drive, ${f(q.o)} m off the middle of ${f(e.w)}`);
        }
      if (solid.inside(b.x, b.z, 0.25, b.y + 0.6, 0.9).length) wrong.push('inside something');
      if ((b.mode === 'swim') !== (hint === 'Jump into the water')) wrong.push(`said "${hint}" and it is ${b.mode} on ${g.kind}`);
      if (!hint) wrong.push('no hint');
    }
    if (hint !== 'Jump into the water' && S.mode === 'perch' && !late) last = { i, x: S.p.x, y: S.p.y - 0.92, z: S.p.z };
    solid.remove('late');
    what[hint] = (what[hint] || 0) + 1;
    if (wrong.length) bad++;
    if (wrong.length || process.env.LOUD)
      console.log(
        wrong.length ? 'BAD ' : 'ok  ',
        name,
        '|',
        hint,
        '|',
        wrong.join(', '),
        f(s) + ' s',
        site
          ? `from ${[site.x, site.y, site.z].map(f)} to ${[walk.body.x, walk.body.y, walk.body.z].map(f)}, tuk-tuk ${JSON.stringify(play.movers && [S.p.x, S.p.y, S.p.z].map(f))}`
          : '',
      );
    play.enter('map');
  }
console.log(`${names[0]}: ${bad ? bad + ' of ' : ''}${n} ${bad ? 'BAD' : 'ok'}, longest way ${f(longest)} s, looking for it took up to ${f(slow)} ms and ${waits} pictures more (the longest ${f(steps)} ms);`, JSON.stringify(what)); // prettier-ignore
process.exit(bad ? 1 : 0);
