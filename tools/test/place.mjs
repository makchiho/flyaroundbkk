// node tools/test/place.mjs [NAME ...] : a place set up, looked at, moved and taken down without a browser, the engine being an empty shell.
// Without a name: all places and the loader; --loader: that alone. Says what each costs and fails where one breaks.
import './shell.mjs';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
const root = new URL('../../', import.meta.url).href;
const THREE = await import('three'),
  { Place } = await import(root + 'js/th/kit/place.js'),
  { runJobs, jobs, hooks } = await import(root + 'js/hooks.js');
const dir = new URL('../../js/th/', import.meta.url),
  all = readdirSync(dir).filter((n) => n !== 'kit' && existsSync(new URL(n + '/place.js', dir))),
  names = process.argv.slice(2).filter((n) => !n.startsWith('-')),
  faults = [],
  error = console.error;
console.error = (...a) => (faults.push(a.join(' ')), error(...a));
// stretches of the shared buffers: never two on the same spot, and all of it one piece again in the end
{
  const { Row } = await import(root + 'js/th/kit/pool.js'),
    r = new Row(1000),
    have = [];
  for (let i = 0, x = 7; i < 4000; i++) {
    x = (x * 48271) % 2147483647;
    if (x % 5 < 3) {
      const n = 1 + (x % 90),
        at = r.take(n);
      if (at < 0) continue;
      assert.ok(at + n <= 1000 && have.every(([a, m]) => at >= a + m || a >= at + n));
      have.push([at, n]);
    } else if (have.length) r.give(...have.splice(x % have.length, 1)[0]);
  }
  for (const h of have) r.give(...h);
  assert.deepEqual(r.free, [[0, 1000]]);
}
// The picture draws only those copies of a row that are in it: whoever is left out must really be outside, wherever the camera has turned since, and
// nobody may get lost from the lists or stand in them twice
const seeing = { drawn: 0, all: 0, ms: 0, times: 0 };
function inView(name, P) {
  const cam = new THREE.PerspectiveCamera(60, 0.5, 0.3, 80000),
    v = new THREE.Vector3(),
    ball = new THREE.Sphere(),
    cone = new THREE.Frustum(),
    { list, copy } = P.sheets,
    members = (c) => [0, 1, 2].map((l) => [...list.a.subarray(c.first * 3 + l * c.n, c.first * 3 + l * c.n + c.count[l])].sort((a, b) => a - b).join()); // prettier-ignore
  const sets = P.sets.filter((c) => c.count),
    was = sets.map(members);
  let r = 7,
    yaw = 0,
    pitch = 0;
  const any = () => (r = (r * 48271) % 2147483647) / 2147483647;
  v.set(0, 2, 0);
  for (let i = 0; i < 60; i++) {
    // mostly small steps, as of somebody who looks about; now and then a leap
    const leap = i % 12 === 0;
    yaw += (any() - 0.5) * (leap ? 6 : 0.12);
    pitch = leap ? (any() - 0.5) * 2 : pitch + (any() - 0.5) * 0.05;
    const c = leap && sets.length ? sets[(any() * sets.length) | 0] : null;
    if (c) v.fromArray(copy.a, (c.first + ((any() * c.n) | 0)) * 12).add({ x: 3, y: 2, z: 5 });
    else v.add({ x: any() - 0.5, y: 0, z: any() - 0.5 });
    cam.fov = i > 40 ? 35 : 60;
    cam.updateProjectionMatrix();
    cam.position.copy(v).applyMatrix4(P.node);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
    const t = performance.now();
    P.see(cam);
    seeing.ms += performance.now() - t;
    seeing.times++;
    cone.setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(P.node),
    );
    for (const c of sets)
      for (let l = 0; l < 3; l++) {
        const from = c.first * 3 + l * c.n;
        seeing.drawn += c.seen[l];
        seeing.all += c.count[l];
        for (let k = c.seen[l]; k < c.count[l]; k++) {
          const q = list.a[from + k] * 12;
          ball.center.fromArray(copy.a, q);
          ball.radius = c.span * Math.max(copy.a[q + 4], copy.a[q + 5], copy.a[q + 6]);
          assert.ok(!cone.intersectsSphere(ball), `${name}: a copy of ${c.name} is in the picture and not drawn`);
        }
      }
  }
  assert.deepEqual(sets.map(members), was, name + ': the lists of copies have changed');
}
const only = process.argv.includes('--loader');
for (const name of only ? [] : names.length ? names : all) {
  globalThis.calls = {};
  const { place, build } = await import(root + `js/th/${name}/index.js`),
    P = new Place(place, { flat: false }),
    eye = { x: P.at[0] + 5, y: P.y0 + 2, z: P.at[1] + 25 },
    t = performance.now();
  P.begin(build);
  while (!(P.idle && !jobs.length) && performance.now() - t < 100000 && !faults.length) {
    P.update(0.016, eye, performance.now() / 1000);
    runJobs(3, eye);
    await new Promise((r) => setTimeout(r));
  }
  assert.ok(P.idle, name + ' never came to rest');
  // the page left out what the worker did not call live: a whole build() here must find no more than that
  {
    const { finish } = await import(root + 'js/th/kit/paper.js'),
      Q = P.page(),
      was = P.live;
    Object.assign(P, { live: 0, ticks: [], look: { ...P.look, skin() {} } });
    P.moves = () => ({});
    await finish(build(Q));
    if (P.told.live !== Infinity)
      assert.equal(P.live, P.told.live, name + ': build() finds other live things in the page than in the worker');
    P.live = was;
  }
  // every board has its own words: all parts are made, the finest too where the sheet of the boards is getting full
  {
    const { Smith } = await import(root + 'js/th/kit/smith.js'),
      S = new Smith(place, { flat: true });
    await S.open(build);
    for (const level of [1, 2]) if (level === 1 || S.P.signs.area > 0.4) for (const p of [...S.P.parts]) await S.part(p.k, level);
    const { wrong } = S.P.signs;
    if (wrong.length) console.error(`${name}: no room on the sheet for ${wrong.length} boards, they say what others say: ${wrong.slice(0, 5).join(', ')}`); // prettier-ignore
  }
  if (P.sheets) inView(name, P);
  P.moved();
  assert.ok([...P.meshes].every((m) => m.matrix.elements.every(Number.isFinite)));
  const { far, near, close, parts } = P.tally,
    k = (n) => (n / 1000).toFixed(1) + 'k';
  console.log(
    `${name}: ${((performance.now() - t) / 1000).toFixed(1)} s, ${parts} parts, triangles ${k(far)} far, ${k(near)} near (level 1), ${k(close)} more round the eye (level 2), ${P.meshes.size} draws; ` +
      Object.entries(calls).map(([k, v]) => k + ' ' + v.length).join(', '),
  ); // prettier-ignore
  if (near > 500000) console.log('  over the limit of 500k at level 1');
  if (far > 40000) console.log('  much for the distance: 25k is the aim');
  P.end();
  assert.equal(P.meshes.size + P.pool.pages.length, 0);
}
if (seeing.times)
  console.log(
    `copies in the picture: ${((seeing.drawn / seeing.all) * 100).toFixed(0)} % of those within reach; ${(seeing.ms / seeing.times).toFixed(3)} ms a picture`,
  );
// on phones the finest models come only within twelve metres, and what is finer than the look from afar goes when the eye does
{
  settings.slim = true;
  for (const [name, x, z] of [
    ['kad-kong-ta', -70, 1.4],
    ['trang-breakfast', 5.6, 1.9],
    ['white-temple', -22, 64.5],
  ]) {
    const { place, build } = await import(root + `js/th/${name}/index.js`),
      P = new Place(place, { flat: false }),
      go = async (x, z) => {
        const [X, Z] = P.toScene(x, z), eye = { x: X, y: P.y0 + 2, z: Z }, t = performance.now(); // prettier-ignore
        for (let i = 0; (i < 400 || !P.idle || jobs.length) && performance.now() - t < 100000 && !faults.length; i++) {
          P.update(0.016, eye, i / 60);
          runJobs(3, eye);
          await new Promise((r) => setTimeout(r));
        }
        assert.ok(P.idle, name + ' never came to rest on a phone');
      },
      fine = () => P.sets.reduce((n, c) => n + c.lists.filter((l, i) => l && i).length, 0);
    P.begin(build);
    await go(x, z);
    const c = P.sets.find((c) => c.close && !c.rock),
      k = c.first * 12,
      a = P.sheets.copy.a,
      here = [a[k], a[k + 2]];
    assert.ok(c.close === 0 || c.r[2] * Math.max(...a.subarray(k + 4, k + 7)) < 30, name + ': the finest copies from too far');
    await go(here[0] + 1, here[1] + 1);
    assert.equal(c.got[2], 2, `${name}: ${c.name} has no finest model before one's eyes`);
    assert.ok(c.count[2] > 0 || !c.lists[2]);
    for (const p of P.parts) if (p.m[2]) assert.ok(P.finest(p) <= 12, [name, p.name, P.small, p.close, P.finest(p)].join(' '));
    await go(4000, 4000);
    assert.equal(fine(), 0, name + ': finer copies stay when nobody is there');
    assert.ok(
      P.parts.every((p) => !p.m[1] && !p.m[2]),
      name + ': finer parts stay when nobody is there',
    );
    console.log(`${name} on a phone: ${P.pool.pages.length} pages from afar`);
    P.end();
  }
  settings.slim = false;
}
// people with hours of their own come and go, those without stay, and what a crowd is told is handed on
{
  const P = new Place({ id: 'hours', name: '', lon: 100, lat: 14, reach: 100 }, { flat: true }),
    snap = { share: 0.5, hours: [17, 19] },
    there = (h) => {
      calls.crowd = calls.seat = calls.remove = undefined;
      setHour(h);
      P.files();
      return [calls.crowd?.length || 0, calls.seat?.length || 0, calls.remove?.length || 0].join();
    };
  calls.crowd = undefined;
  P.crowd(0, 0, 5);
  P.crowd(1, 0, 5, 2, { y: 0, turn: 0, snap, hours: [16.5, 19] });
  P.seat([[0, 1, 0, 0]], { snap, hours: [20, 2] });
  P.people();
  assert.equal(calls.crowd.length, 1);
  assert.deepEqual([12, 16.6, 18, 19, 20, 23.9, 1, 2].map(there), [
    '0,0,0',
    '1,0,0',
    '0,0,0',
    '0,0,1',
    '0,1,0',
    '0,0,0',
    '0,0,0',
    '0,0,1',
  ]);
  there(17);
  P.unfile();
  assert.equal(calls.remove.length, 1);
  assert.equal(there(17), '1,0,0');
  assert.deepEqual(calls.crowd[0].at(-1), { snap });
  setHour(12);
}
// a coconut palm leans where it is told to, whatever way the place lies: the model itself is asked, and turned as js/shade/tree.js turns it
{
  const { KINDS } = await import(root + 'js/tree/kinds.js'),
    { SPECIES, slotOf } = await import(root + 'js/species.js'),
    grow = KINDS.coconut(slotOf.coconut * 31 + 5),
    crown = { x: 0, z: 0 }, // the middle of all that is high up
    P = new Place({ id: 'palm', name: '', lon: 100, lat: 14, yaw: 30, reach: 100 }, { flat: true });
  assert.equal(SPECIES[slotOf.coconut].id, 'coconut');
  for (let q = grow.mid.p, i = 0; i < q.length; i += 3) if (q[i + 1] > 10) ((crown.x += q[i]), (crown.z += q[i + 2]));
  for (const lean of [0, 90, 200]) {
    P.tree('coconut', 0, 0, 12, { lean });
    const turn = P.rows.trees.at(-1)[4],
      A = P.site.turn + (turn * Math.PI) / 180,
      { x, z } = crown,
      to = [Math.cos(A) * x + Math.sin(A) * z, -Math.sin(A) * x + Math.cos(A) * z],
      [X0, Z0] = P.toScene(0, 0),
      [X, Z] = P.toScene(Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)),
      off = Math.acos((to[0] * (X - X0) + to[1] * (Z - Z0)) / Math.hypot(...to) / Math.hypot(X - X0, Z - Z0));
    assert.ok(off < 0.25, `a palm that should lean to ${lean} is off by ${((off * 180) / Math.PI).toFixed(0)} degrees`);
  }
}
// on phones the work of places far from the eye waits (apart in js/hooks.js), that of the place one stands at never, whatever the frame
{
  const { O, geo } = await import(root + 'js/land/frame.js'),
    { apart, from, later } = await import(root + 'js/hooks.js'),
    was = { ...O },
    done = [];
  // Bangkok, Nan, Trang: the eye stands there, one place is 0.01 degrees north of it (a kilometre), the other 0.1
  for (const [name, lon, lat, x, z] of [
    ['bangkok', 100.5, 13.75, 0, 0],
    ['nan', 100.77, 18.77, 80000, -560000],
    ['trang', 99.6, 7.55, -80000, 720000],
  ]) {
    Object.assign(O, { x, z });
    const at = (d) => new Place({ id: name + d, name: '', lon, lat: lat + d, reach: 100 }, { flat: true }),
      [there, here] = [at(0.1), at(0.01)],
      [E, N] = geo(lon, lat),
      eye = { x: E - x, y: 2, z: -N - z },
      work = () => {
        for (let i = 0; i < 20; i++) runJobs(3, eye);
        return done.join();
      };
    done.length = 0;
    apart.reach = 2600;
    for (const P of [there, here]) from(P.id, () => later(() => done.push(P.id)));
    assert.equal(work(), here.id, `phone in ${name}: the place a kilometre away is to be made, the one at eleven waits`);
    apart.reach = Infinity;
    assert.equal(work(), here.id + ',' + there.id);
    // the rough shape of a place, to be seen from afar, does not wait
    apart.reach = 2600;
    done.length = 0;
    const far = new Place({ id: name + 'far', name: '', lon, lat: lat + 0.1, reach: 6000 }, { flat: true, rough: true });
    from(far.id, () => later(() => done.push(far.id)));
    assert.equal(work(), far.id, `phone in ${name}: the rough shape of a place far off is to be made`);
  }
  apart.reach = Infinity;
  Object.assign(O, was);
}
// the loader: comes, survives a shift of the frame, goes, and comes back at once
const L = names.length && !only ? null : await import(root + 'js/th/index.js');
if (L && !L.places.length) console.log('list.js is empty, so the loader was not tried: node tools/places.mjs');
else if (L) {
  const { O } = await import(root + 'js/land/frame.js'),
    p = L.places[0],
    turn = async (eye, n) => {
      for (let i = 0; i < n; i++) {
        L.update(0.1, eye);
        runJobs(3, eye);
        await new Promise((r) => setTimeout(r, 1));
      }
    },
    until = async (eye, f, what = '') => {
      for (let i = 0; i < 400 && !f(); i++) await turn(eye, 10);
      assert.ok(f(), what + ' never came; standing: ' + [...L.standing.keys()].join(' '));
    };
  L.init();
  const [x, z] = (await import(root + 'js/land/frame.js')).toScene(...(({ E, N }) => [E, N])((await import(root + 'js/th/site.js')).site(p))),
    eye = { x: x + 20, y: 9, z }; // prettier-ignore
  await until(eye, () => L.standing.get(p.id)?.idle);
  const at = [...L.standing.get(p.id).at];
  // as js/land/frame.js does it: all of the scene jumps, and the eye with it
  O.x += 80000;
  eye.x -= 80000;
  for (const f of hooks.shift) f(-80000, 0);
  await turn(eye, 20);
  assert.ok(Math.abs(L.standing.get(p.id).at[0] - (at[0] - 80000)) < 1e-6 && L.standing.get(p.id).idle, 'lost by a shift');
  await turn({ ...eye, x: eye.x + 30000 }, 5);
  await until(eye, () => L.standing.get(p.id)?.idle);
  await turn({ ...eye, x: eye.x + 30000 }, 30);
  assert.equal(L.standing.size, 0);
  console.log('loader: comes, shifts, goes, comes back');
  // every place from 0.8 times its reach, where the land is only roughly known: its outline has to stand there; then the fine land comes,
  // and in no picture may the place be missing, or stand there twice
  const { site } = await import(root + 'js/th/site.js'),
    { toScene } = await import(root + 'js/land/frame.js'),
    closed = await import(root + 'js/traffic/closed.js'),
    bare = (o) => ['khao-chong-phran'].includes(o.spec.id), // a hill of pads: the ground is the sight, nothing is built there
    seen = (o) => o.state === 'on' && ([...o.meshes].some((m) => m.visible) || bare(o));
  let slow = 0;
  for (const p of only && process.argv.includes('--few')
    ? L.places.slice(0, 6)
    : L.places.filter((p) => !names.length || names.includes(p.id))) {
    const { E, N } = site(p),
      [x, z] = toScene(E, N),
      far = { x: x + p.reach * 0.8, y: 60, z },
      get = () => L.standing.get(p.id),
      t = performance.now(),
      market = p.street && closed.CLOSED.find((c) => c.id === p.street);
    if (p.street) assert.ok(market, p.id + ' waits for a street that never closes: ' + p.street);
    Object.assign(world, { fine: false, known: false, rise: 0, wave: 2 });
    if (market) {
      // while cars drive there is no market in the street
      const feast = market.only;
      if (feast) market.only = () => false;
      closed.tick(12, 1);
      world.known = true;
      await turn(far, 40);
      assert.ok(!get(), p.id + ' stands in a street that is open to traffic');
      world.known = false;
      if (feast) market.only = () => true;
      closed.tick(market.from + 3, market.days[0]);
      setHour(market.from + 3);
      await turn({ x: x + 90000, y: 60, z: z + 90000 }, 12);
    }
    await turn(far, 8);
    assert.ok(!get(), p.id + ' came before anything was known of the land');
    world.known = true;
    await until(far, () => get() && seen(get()), p.id);
    const rough = get();
    // (tally.far does not count copies, and the houses along a river are nothing else: there one has to be drawn from here. The stalls of a street
    // market end nearer than this; the diving rocks are the ground itself, with boats beside them)
    const copies = () => rough.sets.some((c) => c.count?.[0] > 0);
    if (!(rough.tally.far > 0 || market || p.relief || bare(rough)))
      await until(far, () => get() !== rough || copies(), p.id + ' (its copies)');
    assert.ok(
      rough.rough && (rough.tally.far > 0 || copies() || market || p.relief || bare(rough)),
      p.id + ' shows nothing from afar',
    );
    const said = p.level,
      drawn = 5 + Math.sin(rough.at[0] * 0.01) * 2;
    assert.ok(Math.abs(rough.y0 - (said === undefined ? drawn : said > 2 ? Math.max(said, drawn) : said)) < 0.1, p.id + ' is not on the land that is drawn'); // prettier-ignore
    Object.assign(world, { fine: true, rise: 3, wave: 6 });
    for (let i = 0; i < 6000 && get() === rough; i++) {
      assert.ok(seen(rough), p.id + ' was gone for a moment');
      await turn(far, 1);
    }
    assert.ok(get() !== rough && !get().rough && seen(get()) && !seen(rough), p.id + ' never settled on the fine land');
    assert.ok(Math.abs(get().y0 - get().zero()) < 0.04 && get().uneasy() < 0.05, p.id + ' stands on old heights');
    slow = Math.max(slow, performance.now() - t);
    await turn({ x: x + 90000, y: 60, z: z + 90000 }, 12);
    assert.equal(L.standing.size, 0);
    assert.equal(rough.meshes.size + rough.pool.pages.length, 0, p.id + ' left something behind');
    if (market?.only) market.only = () => false;
    closed.tick(12, 1);
    setHour(12);
  }
  console.log('loader: each place from 0.8 of its reach, rough and then fine; the slowest took', (slow / 1000).toFixed(1), 's');
}
console.log(faults.length ? 'BROKEN' : 'all well');
process.exit(faults.length ? 1 : 0);
