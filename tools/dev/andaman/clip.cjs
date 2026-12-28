// NODE_PATH=$(npm root -g) node tools/dev/andaman/clip.cjs URL PLACE DIR : a film of a walk on a beach, from the real page in steps of 1/30 s, however long a picture takes.
// It stays open and waits for DIR/go.json: { hour, walk: [[x, z], ...] (metres of the place), push (how fast: 0.4 strolls), cam: [[ahead, right, up], [...]] metres from the walker along the way,
// at the first and at the last picture, look: [ahead, right, up] what it looks at, fov, lead (s walked before the first picture), secs, only: [0, 75] (just these), clock: ms since 1970 (the same boats again), eye and to: [x, z, height] of the place (the camera stands still there), as: 'name' } -> DIR/name/0000.png
// { js: '...' } runs a line in the page and prints what it returns; { quit: 1 } ends it. Then: ffmpeg -framerate 30 -i DIR/name/%04d.png -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -movflags +faststart clip.mp4
const { chromium } = require('playwright'),
  fs = require('node:fs');
const [url, id, dir, W = 1920, H = 1080] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  const p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.setDefaultTimeout(1.8e6);
  p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 600)));
  p.on('pageerror', (e) => console.log('PAGEERROR', (e.stack || e.message).slice(0, 700)));
  // boats and people go by the clock on the wall, which runs seven hundred times too fast while a picture takes twenty seconds: from the walk on it goes with the film
  await p.addInitScript(() => {
    const now = performance.now.bind(performance), date = Date.now.bind(Date), T = (window.STEP = { at: null, d0: 0, hold: () => T.at ?? ((T.d0 = date() - now()), (T.at = now())), free: () => (T.at = null) }); // prettier-ignore
    performance.now = () => T.at ?? now();
    Date.now = () => (T.at === null ? date() : T.d0 + T.at);
  });
  const { place } = await import(new URL(`../../../js/th/${id}/place.js`, require('node:url').pathToFileURL(__filename)));
  await p.goto(`${url}?still&n=1&w=clear&h=16&at=${place.lon},${place.lat},160,90,25`);
  await p.waitForFunction(() => document.title === 'ready');
  await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
  await p.evaluate(async (id) => {
    const u = (f) => import(new URL(f, document.baseURI).href),
      m = await u('js/play/index.js'),
      { updateMods } = await u('js/mods.js'),
      { runJobs } = await u('js/hooks.js'),
      { list } = await u('js/th/list.js'),
      { site } = await u('js/th/site.js'),
      TH = await u('js/th/index.js'),
      cam = await u('js/play/camera.js'),
      { solid } = await u('js/play/solid.js').then((s) => ({ solid: s.solid || s })),
      { play } = m,
      { E, C, Tr } = B,
      wait = (ms) => new Promise((r) => setTimeout(r, ms)),
      S = site(list.find((q) => q.id === id)),
      scene = (x, z) => m.toScene(...S.toCountry(x, z));
    let o = null, way = null, gone = 0, turn = 0, eye = null; // prettier-ignore
    // where the walker should be heading: a point three metres on along the line
    const along = (d) => {
      for (let i = 0; i + 1 < way.length; i++) {
        const [a, b] = [way[i], way[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
        if (d <= l || i + 2 === way.length) return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, Math.atan2(b[0] - a[0], -(b[1] - a[1]))];
        d -= l;
      }
    };
    play.read = () => {
      const i = Object.assign(play.input, { move: [0, 0], look: [0, 0], gas: 0, back: 0, steer: 0, kind: 'keys', use: false, jump: false, run: false }); // prettier-ignore
      if (!way || play.mode !== 'foot') return;
      let best = 1e9;
      for (let d = Math.max(0, gone - 1); d < gone + 3; d += 0.1) {
        const [x, z] = along(d), l = Math.hypot(x - play.me.x, z - play.me.z); // prettier-ignore
        if (l < best - 1e-6) ((best = l), (gone = d));
      }
      const [x, z] = along(gone + 2.5), to = Math.atan2(x - play.me.x, -(z - play.me.z)) - (cam.view?.ry ?? cam.camera?.view?.ry ?? 0); // prettier-ignore
      i.move = [Math.sin(to) * o.push, Math.cos(to) * o.push];
    };
    const look = (k) => {
      if (!o) return;
      if (o.eye) {
        const [[ex, ez, eh], [tx, tz, th]] = [o.eye, o.to], [x, z] = scene(ex, ez), [X, Z] = scene(tx, tz), y = S_.y0 ?? 0, q = E.camera; // prettier-ignore
        q.position.set(x, y + eh, z);
        q.rotation.set(Math.atan2(th - eh, Math.hypot(X - x, Z - z)), -Math.atan2(X - x, -(Z - z)), 0, 'YXZ');
        q.fov = o.fov;
        q.updateProjectionMatrix();
        return q.updateMatrixWorld();
      }
      const { me } = play, mix = (i) => o.cam[0][i] + (o.cam[1][i] - o.cam[0][i]) * k, s = Math.sin(turn), c = -Math.cos(turn); // prettier-ignore
      const on = (a, r) => [eye[0] + s * a - c * r, eye[2] + c * a + s * r];
      const [x, z] = on(mix(0), mix(1)), [X, Z] = on(o.look[0], o.look[1]), q = E.camera; // prettier-ignore
      q.position.set(x, eye[1] + mix(2), z);
      const dx = X - x, dz = Z - z, dy = o.look[2] - mix(2); // prettier-ignore
      q.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), -Math.atan2(dx, -dz), 0, 'YXZ');
      q.fov = o.fov;
      q.updateProjectionMatrix();
      q.updateMatrixWorld();
    };
    const step = (dt, k) => {
      if (STEP.at !== null) STEP.at += dt * 1000;
      look(k);
      runJobs(dt ? 6 : 12, E.camera.position);
      updateMods(dt, E.camera.position);
      C.update(dt);
      if (o && dt) {
        // the lens follows softly: neither the steps nor the slope of the sand shake it
        const { me } = play, a = Math.min(1, dt * 2.5), d = along(gone)[2] - turn; // prettier-ignore
        eye = eye ? [eye[0] + (me.x - eye[0]) * Math.min(1, dt * 6), eye[1] + (me.y - eye[1]) * a, eye[2] + (me.z - eye[2]) * Math.min(1, dt * 6)] : [me.x, me.y, me.z];
        turn += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 0.8);
      }
      look(k);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
    };
    const settle = async (k, most) => {
      let q = 0;
      for (let still = 0; q < most && still < 12; q++) {
        step(0, k);
        await wait(25);
        still = !E.stat.want && E.idle() ? still + 1 : 0;
      }
      return q;
    };
    window.S_ = { S, scene, play, E, C, TH, solid, m, cam };
    window.begin = async (how) => {
      STEP.free();
      o = { hour: 16, push: 0.45, fov: 50, lead: 2, secs: 6, n: 5, look: [6, 0, 1.2], ...how };
      E.setHour(o.hour);
      if (o.wear) await play.hero.wear(o.wear);
      way = o.walk.map(([x, z]) => scene(x, z));
      gone = 0;
      const [x, z, yaw] = along(0);
      turn = yaw;
      eye = null;
      play.enter('foot', { x, z, y: 6, yaw });
      eye = [x, 1, z];
      for (let q = 0; q < 60 && TH.standing.get(id)?.state !== 'on'; q++) {
        for (let r = 0; r < 4; r++) step(0, 0);
        await wait(300);
      }
      const a = await settle(0, 1500);
      eye = [play.me.x, play.me.y, play.me.z];
      STEP.hold();
      if (o.clock) {
        const { clock } = await u('js/play/online/clock.js'), now = clock.now.bind(clock), d = o.clock - now(); // prettier-ignore
        clock.now = () => now() + d; // the same boats and people again
      }
      for (let q = 0; q < o.lead * 30; q++) step(1 / 30, 0);
      const c = await settle(0, 600);
      for (let q = 0; q < 10; q++) (step(1 / 30, 0), E.frame(1 / 30, C.t, C.d));
      return [TH.standing.get(id)?.state, a, c, play.me.x - x, play.me.y, play.me.z - z];
    };
    window.film = (k, draw, near) => {
      step(1 / 30, k);
      if (draw) for (let q = 0; q < o.n; q++) E.frame(q ? 0 : 1 / 30, C.t, C.d);
      else if (near) E.frame(1 / 30, C.t, C.d);
      return [E.stat.want, E.stat.tris, +play.me.speed?.toFixed?.(2), +play.me.y.toFixed(2)];
    };
  }, id);
  console.log('up');
  for (;;) {
    if (!fs.existsSync(dir + '/go.json')) { await new Promise((r) => setTimeout(r, 300)); continue; } // prettier-ignore
    let o = null;
    try {
      o = JSON.parse(fs.readFileSync(dir + '/go.json', 'utf8'));
    } catch (e) {
      console.log('FAIL', e.message);
    }
    fs.unlinkSync(dir + '/go.json');
    if (o?.quit) break;
    try {
      if (o?.js) console.log(JSON.stringify(await p.evaluate(`(async () => { ${o.js} })()`)));
      else if (o) {
        console.log('begin', JSON.stringify(await p.evaluate((o) => begin(o), o)));
        const N = Math.round((o.secs ?? 6) * 30), to = `${dir}/${o.as ?? 'film'}`; // prettier-ignore
        fs.mkdirSync(to, { recursive: true });
        for (let i = 0; i < N; i++) {
          if (o.only && i > Math.max(...o.only)) break;
          const draw = !o.only || o.only.includes(i),
            s = await p.evaluate(([k, d, n]) => film(k, d, n), [i / (N - 1), draw, !o.only || o.only.some((w) => w > i && w - i <= (o.near ?? 6))]);
          if (draw) await p.screenshot({ path: `${to}/${String(i).padStart(4, '0')}.png` });
          if (draw && (o.only || i % 10 === 0)) console.log(i, new Date().toISOString().slice(11, 19), s.join(' '));
        }
      }
    } catch (e) {
      console.log('FAIL', e.message.slice(0, 400));
    }
    console.log('DONE');
  }
  await b.close();
})();
