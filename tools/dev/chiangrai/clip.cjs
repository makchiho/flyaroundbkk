// [SCENE=fog] NODE_PATH=$(npm root -g) node tools/dev/chiangrai/clip.cjs OUTDIR [w] [h] [every] : the pictures of a gliding camera, OUTDIR/0000.png …
// 30 a second of the game, 150 in all; every = 30: only each thirtieth is kept, to try a way out. The page's clock goes on by 1/30 s a picture, however long it takes.
// Then: ffmpeg -framerate 30 -i OUTDIR/%04d.png -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -movflags +faststart clip.mp4
const { chromium } = require('playwright'),
  fs = require('node:fs');
const [out, w = 1920, h = 1080, every = 1, n = 150] = process.argv.slice(2),
  t0 = Date.now(),
  say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', ...a);
// where the player stands and looks (metres and degrees of the place), how fast they walk, and the way of the camera, u: 0 to 1:
// [x, z, up over the zero of the place, degrees as on foot, pitch, opening of the lens]; ahead: x, z and up are counted from the player, along their look
const SCENES = {
  fog: {
    place: 'phu-chi-fa',
    stand: [-132.2, 43.3, 118],
    hour: 6.9,
    ahead: true,
    way: `(u, m) => [m(1.1, 3.4), m(4.8, -6), m(1.75, 2.9), m(-8, -3), m(0.5, 2), 38]`,
  },
  bridge: {
    place: 'white-temple',
    stand: [-0.5, 39, 0],
    hour: 7.7,
    weather: 'clear',
    walk: 0.34,
    way: `(u, m) => [m(-10.6, -8.8), m(46.6, 43), m(1.5, 4.8), m(16, 13), m(4, 0), 48]`,
  },
};
const S = { ...SCENES[process.env.SCENE || 'fog'], ...JSON.parse(process.env.HOW || '{}') };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const { place } = await import(`../../../js/th/${S.place}/place.js`), { site } = await import('../../../js/th/site.js'), [E0, N0] = site(place).toCountry(S.stand[0], S.stand[1]), [X0, Z0] = site(place).toCountry(0, 0); // prettier-ignore
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.setDefaultTimeout(900e3);
  p.on('pageerror', (e) => say('ERROR', e.stack.slice(0, 500)));
  p.on('console', (m) => m.type() === 'error' && say('console', m.text().slice(0, 400)));
  await p.goto('http://localhost:8800/chiangrai/index.html?still&live&hq&n=1&at=' + `${place.lon},${place.lat},160,0,25`);
  await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
  await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
  say('ready');
  await p.evaluate(async ({ E0, N0, X0, Z0, yaw, turn, hour, S, id }) => {
    const at = (f) => import(new URL('js/' + f, document.baseURI).href), { play, solid, toScene } = await at('play/index.js'), { updateMods } = await at('mods.js'), { runJobs } = await at('hooks.js'), W = await at('mod/weather.js'), THREE = await import('three'); // prettier-ignore
    const { E, C, Tr } = window.B, way = eval(S.way), Y = (yaw * Math.PI) / 180, F = [Math.sin(Y), -Math.cos(Y)], cam = E.camera, was = {}; // prettier-ignore
    play.read = () => Object.assign(play.input, { move: [0, window.going ? S.walk || 0 : 0], look: [0, 0], run: false, jump: false, use: false });
    E.setHour(hour);
    S.weather ? W.set(S.weather, true) : W.set('live', true);
    // visitors, trains, cars and clouds go by the world's clock: it has to go on by a picture at a time too, or they leap while one is being drawn
    const { clock } = await at('play/online/clock.js');
    let film = clock.now();
    clock.now = () => film;
    const step = (dt) => { film += dt * 1000; runJobs(8, cam.position); updateMods(dt, cam.position); C.update(dt); E.stream(cam.position, C.t); Tr.update(dt, cam.position); cam.updateMatrixWorld(); }; // prettier-ignore
    const [x, z] = toScene(E0, N0), zero = toScene(X0, Z0);
    S.y = (await import(new URL(`js/th/${id}/place.js`, document.baseURI).href)).place.level || 0;
    await play.enter('foot', { x, z, yaw: Y, spot: { id, y: 0 } });
    window.ready = async (secs) => { const t = performance.now(); let calm = 0; while (performance.now() - t < secs * 1000 && calm < 80) { step(1 / 30); calm = !E.stat.want && E.idle() ? calm + 1 : 0; await new Promise((r) => setTimeout(r, 25)); } return [calm, play.me.x - x, play.me.z - z]; }; // prettier-ignore
    window.walked = () => [play.me.x - x, play.me.z - z, play.me.y - S.y].map((v) => +v.toFixed(1));
    window.shot = (u, dt, draw = true) => {
      if (dt) step(dt);
      const leaves = E.scene.getObjectByName('drift'); // beyond the edge, where no player stands, a hundred leaves would appear at once
      if (leaves) leaves.visible = false;
      was.fov ??= cam.fov;
      const s = u * u * (3 - 2 * u) * 0.5 + u * 0.5, m = (a, b) => a + (b - a) * s, [x, z, up, q, tilt, fov] = way(u, m), R = Math.PI / 180, { me } = play; // prettier-ignore
      // from the zero of the place, or from the player
      const [ox, oz, oy, t, look] = S.ahead ? [me.x, me.z, me.y, Y, Y] : [zero[0], zero[1], S.y, turn * R, turn * R];
      const A = look + q * R, T = tilt * R, X = ox + x * Math.cos(t) - z * Math.sin(t), Z = oz + x * Math.sin(t) + z * Math.cos(t); // prettier-ignore
      cam.fov = fov;
      cam.position.set(X, oy + up, Z);
      cam.lookAt(new THREE.Vector3(X + Math.sin(A) * Math.cos(T) * 100, oy + up + Math.sin(T) * 100, Z - Math.cos(A) * Math.cos(T) * 100));
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      if (draw) E.frame(dt, C.t, C.d);
    };
  }, { E0, N0, yaw: (place.yaw || 0) + S.stand[2], X0, Z0, turn: place.yaw || 0, hour: S.hour, S, id: S.place }); // prettier-ignore
  say('there', JSON.stringify(await p.evaluate(() => window.ready(120))));
  // the first look settles: light, fog and what remembers the last picture
  await p.evaluate(() => (window.going = true));
  for (let i = 0; i < 24; i++) await p.evaluate(() => window.shot(0, 1 / 30));
  for (let i = 0; i < +n; i++) {
    const keep = i % every === 0 || i === n - 1;
    await p.evaluate(([u, dt, keep]) => { for (let k = 0; k < (keep > 1 ? 12 : 1); k++) window.shot(u, k ? 0 : dt, !!keep); }, [i / 149, 1 / 30, keep ? (every > 1 ? 2 : 1) : 0]); // prettier-ignore
    if (!keep) continue;
    await p.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.png` });
    if (i % 15 === 0) say('picture', i);
  }
  say('the player walked', JSON.stringify(await p.evaluate(() => window.walked())), 'm');
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
