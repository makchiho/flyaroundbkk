// NODE_PATH=$(npm root -g) node tools/dev/isan/clip.cjs CHECKOUT PLACE DIR '{"hour":6.5,"from":[x,z,up,yaw,pitch],"to":[...],"you":[x,z,yaw]}' [seconds=5] [only=0,75,149]
// A film of a place, the real page in steps of 1/30 s: the camera glides from one spot to another, gently at both ends, and every picture is drawn
// until it is smooth. x, z: metres of the place, up: metres over the zero of the place, yaw as on foot (0 north, 90 east), pitch up is plus. you: where
// the player stands. Pictures: DIR/0000.png ...; then  ffmpeg -framerate 30 -i DIR/%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p out.mp4
const { chromium } = require('playwright'),
  { mkdirSync } = require('fs'),
  { slot, free } = require(`${process.env.HOME}/thai/tools/queue.js`);
const [co, id, dir, how, secs = 5, only] = process.argv.slice(2),
  o = { hour: 12, w: 1920, h: 1080, n: 5, weather: 'clear', fov: 52, ...JSON.parse(how) },
  N = Math.round(secs * 30),
  want = only ? only.split(',').map(Number) : null;
process.on('exit', free);
(async () => {
  await slot(co);
  mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  const p = await b.newPage({ viewport: { width: o.w, height: o.h } });
  p.setDefaultTimeout(900e3);
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  await p.goto(`http://localhost:8800/${co}/index.html?still&n=1&w=${o.weather}&at=${o.at ?? '105.51,15.4'},160,90,25`);
  await p.waitForFunction(() => document.title === 'ready');
  console.log('up');
  await p.evaluate(
    async ({ o, id }) => {
      const u = (f) => import(new URL(f, document.baseURI).href),
        m = await u('js/play/index.js'),
        { updateMods } = await u('js/mods.js'),
        { runJobs } = await u('js/hooks.js'),
        { list } = await u('js/th/list.js'),
        { site } = await u('js/th/site.js'),
        TH = await u('js/th/index.js'),
        { play } = m,
        { E, C, Tr } = B,
        wait = (ms) => new Promise((r) => setTimeout(r, ms)),
        S = site(list.find((q) => q.id === id)),
        scene = (x, z) => m.toScene(...S.toCountry(x, z));
      play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], gas: 0, back: 0, steer: 0, kind: 'keys' });
      E.setHour(o.hour);
      const [x, z] = scene(o.you[0], o.you[1]);
      play.enter('foot', { x, z, y: 200, yaw: (o.you[2] * Math.PI) / 180 });
      const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
      const look = (k) => {
        const [x, z, up, yaw, pitch] = mix(o.from, o.to, k),
          [X, Z] = scene(x, z),
          c = E.camera;
        c.position.set(X, TH.standing.get(id).y0 + up, Z);
        c.rotation.set((pitch * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ');
        c.fov = o.fov;
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
      };
      const step = (dt, k) => {
        if (k !== null) look(k);
        runJobs(dt ? 6 : 12, E.camera.position);
        updateMods(dt, E.camera.position);
        C.update(dt);
        if (k !== null) look(k);
        E.stream(E.camera.position, C.t);
        Tr.update(dt, E.camera.position);
      };
      const settle = async (k, most) => {
        for (let q = 0, still = 0; q < most && still < 12; q++) {
          step(0, k);
          await wait(25);
          still = !E.stat.want && E.idle() ? still + 1 : 0;
        }
      };
      for (let q = 0; q < 40 && TH.standing.get(id)?.state !== 'on'; q++) {
        for (let r = 0; r < 4; r++) step(1 / 30, null);
        await wait(300);
      }
      // everything the way will need is there before it begins
      for (const k of [1, 0.5, 0]) await settle(k, 900);
      for (let q = 0; q < 60; q++) step(1 / 30, 0);
      await settle(0, 400);
      for (let q = 0; q < 24; q++) E.frame(q < 12 ? 1 / 30 : 0, C.t, C.d);
      window.film = (k, draw) => {
        step(1 / 30, k);
        if (draw) for (let q = 0; q < o.n; q++) E.frame(q ? 0 : 1 / 30, C.t, C.d);
        else E.frame(1 / 30, C.t, C.d);
        return [E.stat.want, E.stat.calls, E.stat.tris];
      };
    },
    { o, id },
  );
  console.log('settled');
  for (let i = 0; i < N; i++) {
    const q = i / (N - 1),
      k = q * 0.7 + q * q * (3 - 2 * q) * 0.3, // one steady movement
      draw = !want || want.includes(i);
    if (want && !draw && !want.some((w) => w > i && w - i <= 8)) continue; // for a look: only the last steps before each picture
    const s = await p.evaluate(([k, d]) => film(k, d), [k, draw]);
    if (draw) await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300e3 });
    if (draw && (want || i % 10 === 0)) console.log(i, new Date().toISOString().slice(11, 19), s.join(' '));
  }
  await b.close();
  console.log('done');
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
