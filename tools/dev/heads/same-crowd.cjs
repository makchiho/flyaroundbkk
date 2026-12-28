// Is it the same crowd to the last bit? node tools/dev/heads/same-crowd.cjs CHECKOUT OTHER [phone|desk] [--at lon,lat] [--steps 1500] [--spoil: does it notice a last digit?]
// One page, two copies of js/mod/people.js side by side: the one of CHECKOUT and the one of OTHER (names under http://localhost:8800). Both get the same people,
// clock, eye, guests, lane and sleepers; after every step all numbers for the card are compared: who is drawn, at which level, in which order, all radii.
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d);
const [lon, lat] = opt('at', '100.5095,13.7403').split(',').map(Number),
  STEPS = +opt('steps', 1500),
  SPOIL = args.includes('--spoil') && !!args.splice(args.indexOf('--spoil'), 1),
  [one, two, who = 'phone'] = args,
  root = 'http://localhost:8800/';
const run = async ({ steps }) => {
  const at = (f) => import(new URL(f, document.baseURI).href),
    { B } = window,
    { camera } = await at('js/engine.js'),
    { hooks } = await at('js/hooks.js'),
    { lane } = await at('js/traffic/lane.js'),
    game = await at('js/mod/people.js');
  const kept = { cell: hooks.cell.length, drop: hooks.drop.length, shift: hooks.shift.length };
  window.__clock = 5000.25;
  const both = [await at('js/mod/people.js?copy=one'), await at('js/mod/people.js?copy=two')];
  if (both[0].update.toString() === both[1].update.toString()) throw new Error('twice the same file');
  for (const m of both) m.init();
  for (const k in kept) hooks[k].length = kept[k];
  // the people of the game, for each a copy of its own
  const groups = [...game.groups()];
  for (const m of both) {
    m.groups().clear();
    for (const [key, g] of groups) {
      const a = Float32Array.from(g.a);
      a.key = g.a.key;
      m.groups().set(key, { ...g, a, room: a, seen: null, laid: new Map([...(g.laid ?? [])].map(([k, v]) => [k, [...v]])) });
    }
    m.__on();
  }
  let s = 77;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    home = camera.position.clone(),
    turn = camera.rotation.clone(),
    eye = home.clone(),
    seen = {
      steps: 0,
      wrong: 0,
      drawn: 0,
      first: null,
      levels: [0, 0, 0, 0, 0, 0],
      people: groups.reduce((n, [, g]) => n + g.a.length / 24, 0),
    };
  let yaw = 0;
  for (let k = 0; k < steps; k++) {
    const dt = k % 97 ? 0.016 + r() * 0.03 : 0;
    window.__clock += dt;
    if (k % 150 === 0) {
      // among the people: beside somebody, or now and then above them
      const g = groups[(r() * groups.length) | 0][1].a,
        i = Math.floor((r() * g.length) / 24) * 24;
      if (g.length) eye.set(g[i] + 2, g[i + 1] + (k % 450 ? 1.7 : 30), g[i + 2] + 2);
    }
    yaw += (r() - 0.45) * 0.08;
    eye.x += Math.sin(yaw) * 0.4;
    eye.z -= Math.cos(yaw) * 0.4;
    camera.position.copy(eye);
    camera.rotation.set(-0.1, -yaw, 0, 'YXZ');
    if (k % 40 === 0) {
      const l = [eye.x - 40 * r(), eye.z - 40 * r(), eye.x + 40 * r(), eye.z + 40 * r(), 1 + r() * 3, r()];
      for (const m of both) m.makeWay(...l);
    }
    if (k % 60 === 0) for (const m of both) m.spare(k % 120 ? [[eye.x - 9, eye.z, eye.x + 9, eye.z + 3, 6]] : []);
    if (k % 25 === 0 && groups.length) {
      const key = groups[(r() * groups.length) | 0][0],
        n = r();
      for (const m of both) {
        const a = m.groups().get(key)?.a;
        if (a?.length) m.wake(a, Math.floor((n * a.length) / 24) * 24, k % 50 === 0);
      }
    }
    const guests = Array.from({ length: k % 30 }, () => [
      eye.x + (r() - 0.5) * 300,
      eye.y - 1.6,
      eye.z + (r() - 0.5) * 300,
      r() * 6,
      r(),
      r() * 9,
      1,
      0,
      r(),
    ]);
    const got = both.map((m) => {
      for (const g of guests) m.lead(...g, m.outfitOf(g[8]));
      m.update(dt, eye);
      const near = [];
      m.nearby(eye, 30, (a, i, p, d) => near.push(i, p[0], p[1], p[2], d));
      return [...m.__all(), near];
    });
    let ok = got[0].length === got[1].length;
    got[0].forEach((a, i) => {
      const b = got[1][i];
      if (a.length !== b.length || !a.every((v, j) => Object.is(v, b[j]))) ok = false;
      if (i < 6) seen.levels[i] += a.length / 24;
    });
    seen.steps++;
    if (!ok) (seen.wrong++, (seen.first ??= [k, got[0].map((a) => a.length), got[1].map((a) => a.length)]));
  }
  camera.position.copy(home);
  camera.rotation.copy(turn);
  lane.k = 0;
  seen.levels = seen.levels.map((n) => +(n / steps).toFixed(1));
  delete seen.drawn;
  return seen;
};
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    c = await b.newContext(
      who === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 1600, height: 900 } },
    ),
    p = await c.newPage(),
    get = async (co, f) => (await fetch(root + co + '/' + f)).text();
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)));
  const src = { one: await get(one, 'js/mod/people.js'), two: await get(two, 'js/mod/people.js') },
    len = await get(one, 'js/play/len.js');
  await p.route(/js\/play\/len\.js/, (q) =>
    q.fulfill({
      contentType: 'text/javascript',
      body: SPOIL ? len.replace(/return Math\.sqrt\((.*)\) \* m;/g, 'return Math.sqrt($1) * m * (1 + 2e-16);') : len,
    }),
  );
  // the sweep of the rounds stops by the clock in the game; here it does all it has to
  await p.route(/js\/mod\/rounds\.js\?/, async (q) =>
    q.fulfill({ contentType: 'text/javascript', body: (await get(one, 'js/mod/rounds.js')).replace('ms = 0.6', 'ms = 1e9') }),
  );
  await p.route(/js\/mod\/people\.js\?copy=/, (q) => {
    let t = src[q.request().url().split('copy=')[1]];
    // one clock for both, a sweep of their own, and a look at what is meant for the card
    t = t.replace('const epoch = Math.floor(sim.clock);', 'const epoch = 5000;').replace(/sim\.clock/g, 'window.__clock').replace("'./rounds.js'", "'./rounds.js?" + q.request().url().split('copy=')[1] + "'"); // prettier-ignore
    t += `
export const __on = () => { ready3 = true; mind.update = null; pending.clear(); };
export const __all = () => [...sets, shade].map((s) => s.b.array.slice(0, s.g.instanceCount * W)).concat([[...sets.map((s) => s.R), ...sets.map((s) => +s.m.visible), thin,
  ...[...sets, shade].flatMap((s) => [s.u.uNear.value, s.u.uFar.value]), sets[4].u.uThin.value, ...uni.uLane.value.toArray(), ...uni.uLaneBy.value.toArray(), uni.uCrowd.value],
  [...store.values()].flatMap((g) => [g.a.length, g.x0, g.x1, g.z0, g.z1])]);`;
    return q.fulfill({ contentType: 'text/javascript', body: t });
  });
  await p.goto(`${root}${one}/index.html?still&live&n=1&at=${lon},${lat},12,40,0`);
  await p.waitForFunction(() => window.B?.mods && window.B.E?.idle?.(), null, { timeout: 300e3 });
  await p.waitForTimeout(20000);
  const out = await p.evaluate(run, { steps: STEPS });
  console.log(JSON.stringify(out));
  await b.close();
  process.exit(out.wrong || !out.people ? 1 : 0);
})();
