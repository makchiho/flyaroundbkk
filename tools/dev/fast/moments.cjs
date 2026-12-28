// The moments between two things, in the running page with real keys and clicks: does the game stutter there, and whose work is it?
//   node tools/dev/fast/moments.cjs URL [phone|desk] [--only walk,drive,in,map,jump,expressway,motorway] [--worst 4] [--out rows.json] [--car sports]
//   walk, drive   the button on the start screen as soon as it can be pressed, and the first minute from the first picture on
//   in            out of the car and in again, three times     map   opened and closed, three times
//   jump          to Nan, and the first 20 s there from the first picture on
//   expressway, motorway   60 s at 150 km/h, as far as the road lets one (the row says how fast it was)
// Columns as in scenes.cjs. Nothing is drawn, see bench.cjs. While a curtain is down or the map of a jump covers everything nobody sees a stutter: such
// pictures are counted apart (`dark`).
const fs = require('fs'),
  path = require('path'),
  { chromium, devices } = require('playwright'),
  { before, card, owned, worst, tell } = require('./common.cjs'),
  WAYS = JSON.parse(fs.readFileSync(path.join(__dirname, 'ways-fast.json')));
const args = process.argv.slice(2),
  opt = (k, d) => {
    const i = args.indexOf('--' + k);
    return i < 0 ? d : args.splice(i, 2)[1];
  };
const ALL = ['walk', 'drive', 'in', 'map', 'jump', 'expressway', 'motorway'],
  ONLY = opt('only', ALL.join()).split(','),
  WORST = +opt('worst', 4),
  OUT = opt('out', ''),
  CAR = opt('car', 'sports'),
  [url, who = 'desk'] = args;
const up = (L) => [...L].sort((a, b) => a - b),
  at = (L, q) => (L.length ? L[Math.min(L.length - 1, Math.floor(L.length * q))] : 0);

// in the page: a car along a way as fast as the road lets it. Hands of the player, as in bench.cjs
const pilot = async ({ line, geo0, ref, fast, car }) => {
  const { play } = window.B.mods.play,
    { hypot, atan2, PI, min, max, abs } = Math,
    F = window.__fast,
    wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
    scene = (E, N) => {
      const [x, z] = window.B.ll(...ref);
      return [x + E - geo0[0], z - (N - geo0[1])];
    },
    P = [];
  for (let i = 0; i < line.length; i += 2) P.push([line[i], line[i + 1]]);
  const yaw = atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]),
    nap = (ms) => new Promise((r) => setTimeout(r, ms));
  await play.jump(P[0][0], P[0][1], { mode: 'foot', yaw, found: true });
  // (somebody on foot already is so from the first moment on)
  for (let i = 0; i < 300; i++) {
    const [x, z] = scene(...P[0]);
    if (play.mode === 'foot' && hypot(play.me.x - x, play.me.z - z) < 200 && !window.B.E.Q.blind) break;
    await nap(200);
  }
  const [x0, z0] = scene(...P[0]);
  play.enter('drive', { ride: car, x: x0, z: z0, yaw });
  for (let i = 0; i < 100 && !play.ride; i++) await nap(200);
  const S = (F.trip = { i: 1, way: 0, top: 0, back: 0, stuck: 0, high: 0, was: null }),
    read = play.read;
  let last = 0;
  const set = (left) => {
    let { x, z } = play.me,
      a = play.me.yaw;
    while (left > 0 && S.i < P.length - 1) {
      const [px, pz] = scene(...P[S.i]),
        d = hypot(px - x, pz - z);
      a = atan2(px - x, -(pz - z));
      const go = min(d, left);
      x += Math.sin(a) * go;
      z -= Math.cos(a) * go;
      left -= go;
      if (go === d) S.i++;
    }
    S.back++;
    play.ride?.put?.(x, play.me.y + 0.3, z, PI / 2 - a);
  };
  play.read = (dt) => {
    read?.(dt);
    if (play.mode !== 'drive' || !F.on) return;
    const { me, input: I } = play,
      v = hypot(me.vx, me.vz);
    for (; S.i < P.length - 1; S.i++) {
      const [px, pz] = scene(...P[S.i]);
      if (hypot(px - me.x, pz - me.z) > max(10, v * 0.8)) break;
    }
    const [ax, az] = scene(...P[S.i]),
      off = wrap(atan2(ax - me.x, -(az - me.z)) - me.yaw),
      want = abs(off) > 0.5 ? 7 : abs(off) > 0.2 ? 14 : fast;
    I.steer = max(-1, min(1, off * 2));
    I.gas = v < want ? 1 : 0;
    I.back = v > want + 5 ? 1 : 0;
    I.brake = false;
  };
  F.steer = (t) => {
    const dt = min(0.1, (t - (last || t)) / 1000),
      { me } = play,
      o = scene(0, 0)[0];
    last = t;
    if (S.was && S.was.o === o && dt) {
      const l = hypot(me.x - S.was.x, me.z - S.was.z);
      if (l < 20) S.way += l;
      if (l < 20) S.top = max(S.top, l / dt);
      S.stuck = l < 3 * dt ? S.stuck + dt : 0;
      if (S.stuck > 2.5) ((S.stuck = 0), set(40));
    }
    S.high = max(S.high, me.y);
    S.was = { x: me.x, z: me.z, o };
  };
  return play.ride?.id ?? null;
};
// in the page: how much is covered just now?
const covered = () => {
  const F = window.__fast,
    was = F.steer;
  const S = (F.dark = []);
  F.steer = (t) => {
    was?.(t);
    const e = document.querySelector('#curtain');
    const f = F.frames.at(-1);
    if (f && !f.seen) f.seen = true;
    S.push([performance.now(), +(e?.style.opacity || 0) > 0.95 || !!window.B.E.Q.blind]);
  };
};

(async () => {
  const { geo } = await import('../../../js/land/frame.js');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    rows = [];
  let c, p, cdp;
  const wrong = [];
  const open = async () => {
    await c?.close();
    c = await b.newContext(who === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }); // prettier-ignore
    p = await c.newPage();
    p.setDefaultTimeout(300e3);
    p.on('pageerror', (e) => wrong.push((e.stack || e.message).slice(0, 500)));
    p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && wrong.push(m.text().slice(0, 500)));
    await p.addInitScript(before);
    await p.addInitScript(card);
    await p.goto(url, { waitUntil: 'commit' });
    cdp = await c.newCDPSession(p);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  };
  const mode = (m) => p.waitForFunction((m) => window.B?.mods?.play?.play?.mode === m && !window.B.E.Q.blind && !(+(document.querySelector('#curtain')?.style.opacity || 0) > 0), m, { polling: 20 }), // prettier-ignore
    press = async (word) => {
      await p.waitForSelector(`[data-go=${word}]:not(.later)`, { state: 'attached' });
      await p.evaluate((w) => document.querySelector(`[data-go=${w}]`).click(), word);
    };
  // f: what is done while it is measured
  const take = async (name, f) => {
    wrong.length = 0;
    await cdp.send('Profiler.start');
    await p.evaluate(covered);
    const pace = await p.evaluate(() => {
      const F = window.__fast,
        N = window.__card,
        pace = window.__pace();
      F.frames.length = F.long.length = N.all.length = 0;
      F.a = performance.now();
      (function __mark() {
        while (performance.now() - F.a < 8);
      })();
      F.on = N.on = true;
      return pace;
    });
    let failed = null;
    try {
      await f();
    } catch (e) {
      failed = e.message.slice(0, 200);
    }
    const r = await p.evaluate(() => {
      const F = window.__fast,
        N = window.__card;
      F.on = N.on = false;
      F.steer = null;
      return { a: F.a, end: performance.now(), frames: F.frames.map(({ at, ms }) => ({ at, ms })), long: F.long.slice(), card: N.all.slice(), dark: F.dark, trip: F.trip, mode: window.B.mods.play.play.mode, queue: Object.values(window.B.queue?.().left ?? {}).reduce((a, q) => a + q, 0) }; // prettier-ignore
    });
    const { profile } = await cdp.send('Profiler.stop');
    owned(r);
    // the last word before a picture says whether it was seen
    let k = 0;
    for (const q of r.frames) {
      while (k < r.dark.length - 1 && r.dark[k + 1][0] <= q.at + 0.5) k++;
      q.dark = !!r.dark[k]?.[1];
    }
    const seen = r.frames.filter((q) => !q.dark),
      own = up(seen.map((q) => q.own)),
      sum = (k, v) => r.card.reduce((a, q) => a + (q.kind === k ? v(q) : 0), 0),
      row = { name, who, pace: +pace.toFixed(1), secs: +((r.end - r.a) / 1000).toFixed(1), n: seen.length, dark: r.frames.length - seen.length, mid: +at(own, 0.5).toFixed(1), p99: +at(own, 0.99).toFixed(1), slow: +at(own, 1).toFixed(1), over16: own.filter((v) => v > 16.7).length, over33: own.filter((v) => v > 33.4).length, links: sum('link', () => 1), textures: +(sum('texture', (q) => q.bytes) / 1e6).toFixed(1), buffers: +(sum('buffer', (q) => q.bytes) / 1e6).toFixed(1), mode: r.mode, queue: r.queue, failed, wrong: [...new Set(wrong)] }; // prettier-ignore
    if (r.trip) Object.assign(row, { way: Math.round(r.trip.way), kmh: Math.round((r.trip.way / ((r.end - r.a) / 1000)) * 3.6), top: Math.round(r.trip.top * 3.6), set: r.trip.back, high: Math.round(r.trip.high) }); // prettier-ignore
    // who sent how much, and whose work the slow pictures were, over all of them
    const from = {};
    for (const q of r.card) if (q.bytes && q.by) from[q.by.split(' < ')[0]] = (from[q.by.split(' < ')[0]] || 0) + q.bytes / 1e6;
    const took = {};
    for (const q of r.card) if (q.by) took[q.by.split(' < ')[0]] = (took[q.by.split(' < ')[0]] || 0) + q.ms;
    row.from = Object.entries(from).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${v.toFixed(0)} MB ${took[k].toFixed(0)} ms ${k}`); // prettier-ignore
    const every = {},
      list = worst(profile, { ...r, frames: seen }, 400);
    for (const w of list)
      for (const e of w.all) {
        const [, k, v] = e.match(/^(.*) (\d+)$/);
        every[k] = (every[k] || 0) + +v;
      }
    row.whose = Object.entries(every).sort((a, b) => b[1] - a[1]).slice(0, 45).map(([k, v]) => `${v} ${k}`); // prettier-ignore
    rows.push(row);
    console.log(`${name.padEnd(12)} ${row.secs} s | ${row.n} seen, ${row.dark} dark | ${row.mid} / ${row.p99} / ${row.slow} | ${row.over16}, ${row.over33} | ${row.links} | ${row.textures} + ${row.buffers} | ${row.pace}${r.trip ? ` | ${row.way} m, ${row.kmh} km/h on average, ${row.top} at the most, set on ${row.set} times, up to ${row.high} m high` : ''} | ${row.mode} | ${row.queue} jobs left${failed ? ' FAILED ' + failed : ''}`); // prettier-ignore
    for (const w of row.wrong.slice(0, 4)) console.log('      ! ' + w);
    console.log('      sent: ' + row.from.join(', '));
    console.log(
      '      ms in the slow ones: ' +
        row.whose
          .filter((q) => !/three\.module|js\/main/.test(q))
          .slice(0, 24)
          .join(', '),
    );
    row.worst = list.slice(0, WORST);
    tell(row.worst);
    if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));
  };
  const nap = (s) => p.waitForTimeout(s * 1000),
    // on foot or in a car, on and a little to the side now and then
    ahead = async (secs) => {
      await p.keyboard.down('KeyW');
      for (let t = 0; t < secs; t += 5) {
        await nap(3.8);
        const k = t % 10 ? 'KeyA' : 'KeyD';
        await p.keyboard.down(k);
        await nap(0.5);
        await p.keyboard.up(k);
        await nap(0.7);
      }
      await p.keyboard.up('KeyW');
    };
  console.log(`${who}: seconds | pictures | middle / slowest hundredth / slowest | over 16, over 33 | shaders | MB sent | this machine's ms for a fixed sum`); // prettier-ignore
  for (const m of ONLY.filter((q) => q === 'walk' || q === 'drive')) {
    await open();
    await press(m);
    await mode(m === 'walk' ? 'foot' : 'drive');
    await take(m, () => ahead(60));
  }
  const rest = ONLY.filter((q) => q !== 'walk' && q !== 'drive');
  if (rest.length && !ONLY.includes('drive')) {
    await open();
    await press('drive');
    await mode('drive');
    await nap(20);
  }
  for (const m of rest) {
    if (m === 'in') {
      if ((await p.evaluate(() => window.B.mods.play.play.mode)) !== 'drive') continue;
      await nap(4);
      await take(m, async () => {
        for (let k = 0; k < 3; k++) {
          for (const want of ['foot', 'drive']) {
            await p.keyboard.press('KeyE');
            await p.waitForFunction((w) => window.B.mods.play.play.mode === w, want, { polling: 50, timeout: 20e3 });
            await nap(3);
          }
        }
      });
    } else if (m === 'map')
      await take(m, async () => {
        for (let k = 0; k < 3; k++) {
          await p.keyboard.press('KeyM');
          await nap(4);
          await p.keyboard.press('KeyM');
          await nap(3);
        }
      });
    else if (m === 'jump')
      await take(m, async () => {
        const g = geo(100.7705, 18.7755);
        await p.evaluate((g) => window.B.mods.play.play.jump(g[0], g[1], { mode: 'foot', found: true }), g);
        await mode('foot');
        await ahead(20);
      });
    else if (WAYS[m]) {
      const L = WAYS[m].car;
      const ref = [100.5301, 13.7465];
      const ride = await p.evaluate(pilot, { line: L, geo0: geo(...ref), ref, fast: 150 / 3.6, car: CAR });
      if (!ride) {
        console.log(`${m}: no car`);
        continue;
      }
      await nap(4);
      await take(m, () => nap(60));
      await p.evaluate(() => (window.__fast.trip = undefined));
    }
  }
  await b.close();
  process.exit(0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
