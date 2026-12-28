// A film of the real page, picture by picture: the clock of the page stands still and goes on by 1/30 s for each one, so nothing depends on how long a picture takes.
//   node clip.cjs URL OUT.mp4 [--w 1920 --h 1080 --s 5 --crf 18 --hour 18.2 --at 4240 (metres along the round) --keep]      the film
//   node clip.cjs URL OUT.png --look 0,2.5,5 [--w 960 --h 540]                                                              only these moments, one above the other
// The long-tail goes round the island in front of Chaiwatthanaram; the camera glides low over the water beside it.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), [url, out] = a.splice(0, 2);
const o = { w: 1920, h: 1080, s: 5, crf: 18, hour: 18.2, at: 4240, side: 19, back: 2, high: 1.7, up: 6, fov: 36, turn: 0, slow: 0.75, warm: 60, date: 1798433540, q: 1 };
while (a.length) { const k = a.shift().slice(2); o[k] = k === 'keep' ? 1 : k === 'look' ? a.shift().split(',').map(Number) : +a.shift(); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now(), p = await b.newPage({ viewport: { width: o.w, height: o.h } });
  p.setDefaultTimeout(1.8e6);
  let n = 0;
  p.on('pageerror', (e) => console.log('PAGEERROR', (e.stack || e.message).slice(0, 400)));
  p.on('console', (m) => m.type() === 'error' && n++ < 8 && console.log('CONSOLE', m.text().slice(0, 200)));
  await p.addInitScript((day) => {
    const now = performance.now.bind(performance), date = () => day * 1000 + now(), T = (window.STEP = { at: null, d0: 0 });
    performance.now = () => T.at ?? now();
    Date.now = () => (T.at === null ? date() : T.d0 + T.at);
    T.hold = () => ((T.at = 3e5), (T.d0 = day * 1000)); // always the same moment of the same day: the clouds, the birds and the passengers come again
  }, o.date);
  await p.goto(`${url}?still&n=1&hq&at=100.5435,14.3437,300,250,20&h=${o.hour}&q=${o.q}`);
  await p.waitForFunction(() => document.title === 'ready');
  console.log('up after', Math.round((Date.now() - t0) / 1000), 's');
  const got = await p.evaluate(async (o) => {
    const at = (f) => import(new URL(f, document.baseURI).href), { transit } = await at('js/th/transit/index.js'), { toScene } = await at('js/land/frame.js'), { updateMods } = await at('js/mods.js'), { runJobs } = await at('js/hooks.js'), { E, C, Tr } = B; // prettier-ignore
    B.mods.lens.set({ motion: 0, dof: 0, grain: 0.4 }); // the shutter knows only the camera's own way and would smear the boat that goes with it
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 600 && !transit.boats?.length; i++) (updateMods(0.03, E.camera.position), await wait(50));
    const v = transit.boats.find((q) => q.id === 'ayutthaya-round');
    const spot = (s) => { const [way, m] = v.where(0, transit.time()); return [way, m, s]; }; // prettier-ignore
    let first = null;
    const film = (window.FILM = { t: 0 });
    // the boat's way is a function of the clock: find the moment at which it is `at` metres along
    const along = (m) => { let lo = 0, hi = 3600; const t = transit.time(); for (let i = 0; i < 40; i++) { const q = (lo + hi) / 2; v.phase = t - q; const w = v.where(0, t); (w[1] < m ? (lo = q) : (hi = q)); } v.phase = t - lo; return v.where(0, t); }; // prettier-ignore
    film.set = (t) => {
      const [way, m] = first, sp = film.sp, q = v.place(way, m, { v }), r = v.place(way, m + sp * o.s, { v }), L = Math.hypot(r.E - q.E, r.N - q.N), d = [(r.E - q.E) / L, (r.N - q.N) / L], side = [d[1], -d[0]]; // prettier-ignore
      const go = o.back * -1 + (L / o.s) * o.slow * t + (L / 2) * (1 - o.slow), E0 = q.E + d[0] * go + side[0] * o.side, N0 = q.N + d[1] * go + side[1] * o.side, [x, z] = toScene(E0, N0); // a straight line at one speed
      const [tx, tz] = toScene(773 + o.turn * d[0], 66210 + o.turn * d[1]);
      E.camera.fov = o.fov; E.camera.updateProjectionMatrix();
      const w = film.water ?? 0;
      E.camera.position.set(x, w + o.high, z);
      E.camera.lookAt(tx, w + o.high + o.up, tz);
      E.camera.updateMatrixWorld();
      C.g.x = x; C.g.z = z;
    };
    film.water = 0;
    first = along(o.at); film.sp = first[2]; first = [first[0], first[1]];
    const pl = v.place(first[0], first[1], { v });
    film.water = pl.y ?? pl.h ?? 0;
    C.pilot = () => film.set(film.t);
    C.fly = null;
    film.step = (dt) => { runJobs(12, E.camera.position); updateMods(dt, E.camera.position); C.update(dt); E.stream(E.camera.position, C.t); Tr.update(dt, E.camera.position); film.set(film.t); E.camera.updateMatrixWorld(); }; // prettier-ignore
    film.set(0);
    E.setHour(o.hour);
    let calm = 0;
    for (let i = 0; i < 6000 && calm < 80; i++) { film.step(0.0001); await wait(15); calm = !E.stat.want && E.idle() ? calm + 1 : 0; } // prettier-ignore
    along(o.at);
    STEP.hold();
    along(o.at); // the clock stands: the boat lies exactly there
    film.first = v.phase;
    film.go = (dt) => { STEP.at += dt * 1000; film.t += dt; film.step(dt); E.frame(dt, C.t, C.d); };
    // the water and the light have to be going already when the film begins
    v.phase += o.warm / 30; film.t = -o.warm / 30;
    const k = E.renderer ?? E.R, size = document.querySelector('canvas');
    return { m: first, sp: film.sp, place: Object.keys(pl), y: film.water, eye: E.camera.position.toArray().map((q) => +q.toFixed(1)), canvas: [size.width, size.height], calm };
  }, o);
  console.log(JSON.stringify(got));
  const step = (draw) => p.evaluate((d) => (d ? FILM.go(1 / 30) : ((STEP.at += 1000 / 30), (FILM.t += 1 / 30), FILM.step(1 / 30))), draw), dir = out + '.d';
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const N = Math.round(o.s * 30), looks = o.look?.map((t) => Math.min(N - 1, Math.round(t * 30)));
  for (let i = -o.warm; i < N; i++) {
    const near = !looks || looks.some((l) => l >= i && l - i < 12);
    await step(near && i >= -12);
    if (i < 0 || (looks && !looks.includes(i))) continue;
    await p.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.png') });
    if (i % 15 === 0) console.log(i, Math.round((Date.now() - t0) / 1000), 's');
  }
  await b.close();
  if (looks) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', dir + '/*.png', '-vf', `tile=1x${looks.length}`, '-frames:v', '1', out]);
  else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', dir + '/%04d.png', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(o.crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
  if (!o.keep) fs.rmSync(dir, { recursive: true });
  console.log('saved', out, Math.round(fs.statSync(out).size / 1024), 'KB', Math.round((Date.now() - t0) / 1000), 's');
})().catch((e) => (console.log('FAIL', e.stack.slice(0, 600)), process.exit(1)));
