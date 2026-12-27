// A page that stays open, with trees set out by hand on a real field: the quickest way to look at one.
//   node tools/dev/trees/stage.cjs &                       CO=trees the checkout, PORT=8821, LITE=0 full quality, W, H size of the pictures
//   tools/dev/trees/see.sh [-r] NAME "{...}" "{...}"       -> ~/thai/shots/NAME.png
// A view: { set: [[x, z, height, kind, yaw], ...] trees round a middle, metres east and south; from: [east, south], up, yaw, pit, h, fov, w }.
// The set stays until another is given. Everything else as in tools/dev/ground/stage.cjs, whose pages this one opens; -r after changes outside js/shade/.
const { chromium } = require('playwright'),
  http = require('http'),
  { execFileSync } = require('child_process');
const S = process.env.THAI || process.env.HOME + '/thai',
  W = +process.env.W || 640,
  H = +process.env.H || 360,
  port = +process.env.PORT || 8821,
  game = process.env.GAME,
  co = process.env.CO || 'trees',
  page = game
    ? `http://localhost:8800/${co}/index.html?still&n=1${process.env.LITE === '0' ? '' : '&lite'}&at=${game},300,0,25`
    : `http://localhost:8800/${co}/js/land/test.html?${process.env.LITE === '0' ? 'full' : 'lite'}${process.env.PHONE ? '&phone' : ''}&lens`;
let p,
  b,
  turn = 0,
  log = { list: [], push: (t) => (console.log(t), log.list.push(t)), splice: () => log.list.splice(0) };
// js/shade/x.js?v=7 brings its neighbours in the same edition
const edition = async (r) => {
  const u = new URL(r.request().url()),
    v = u.searchParams.get('v');
  if (!v) return r.continue();
  const t = await (await fetch(u.origin + u.pathname, { cache: 'no-store' })).text();
  return r.fulfill({ contentType: 'text/javascript', body: t.replace(/from '(\.\/[\w-]+\.js)'/g, `from '$1?v=${v}'`) });
};
async function open() {
  await p?.close();
  b ??= await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  p = await b.newPage({ viewport: { width: W, height: H } });
  p.setDefaultTimeout(200000);
  p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', (m) => {
    if (/GPU stall/.test(m.text())) return;
    if (['error', 'warning', 'log'].includes(m.type()))
      log.push((m.type() === 'log' ? '' : m.type() + ' ') + m.text().slice(0, 700));
  });
  await p.route('**/js/shade/*.js?v=*', edition);
  await p.goto(page);
  await p.waitForFunction(() => document.title === 'ready' || document.title === 'error');
  if (game) await p.evaluate(inGame);
  await p.evaluate(lab);
}
// look() of js/land/test.js for the whole game
async function inGame() {
  const g = (f) => import(new URL(f, document.baseURI).href),
    [{ land }, { O, frameOf }, { cutLand }, { updateMods }, weather, lens] = await Promise.all(
      ['js/land/index.js', 'js/land/frame.js', 'js/cut.js', 'js/mods.js', 'js/mod/weather.js', 'js/mod/lens.js'].map(g),
    ),
    { E, THREE } = B,
    eye = { x: 0, z: 0, up: 1.7, yaw: 0, pit: 0 },
    focus = new THREE.Vector3(),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pose = () => {
    const y = Math.max(cutLand(eye.x, eye.z), land.water(eye.x, eye.z) ?? -1e9) + eye.up,
      [a, b] = [(eye.yaw * Math.PI) / 180, (eye.pit * Math.PI) / 180],
      [dx, dy, dz] = [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)],
      d = Math.min(60, b < -0.02 ? eye.up / -dy : 1e9);
    E.camera.position.set(eye.x, y, eye.z);
    E.camera.lookAt(eye.x + dx, y + dy, eye.z + dz);
    E.camera.updateMatrixWorld();
    focus.set(eye.x + dx * d, y + dy * d, eye.z + dz * d);
    return d;
  };
  const look = async (o) => {
    if (o.E !== undefined) {
      const [x, z] = frameOf(o.E, o.N);
      if (x !== O.x || z !== O.z) E.shift(x, z);
      Object.assign(eye, { x: o.E - x, z: -o.N - z });
    }
    for (const k of ['up', 'yaw', 'pit']) if (o[k] !== undefined) eye[k] = o[k];
    E.camera.fov = o.fov || 60;
    if (o.h) E.setHour(o.h);
    weather.set(o.w || 'clear', 0);
    lens.focusOn?.(o.focus || 200);
    for (let i = 0, still = 0; i < 900 && still < 6; i++) {
      pose();
      updateMods(i ? 0 : 0.04, E.camera.position);
      E.stream(E.camera.position, focus);
      await wait(20);
      still = !E.stat.want && E.idle() ? still + 1 : 0;
    }
    B.Tr.update(0.4, E.camera.position);
    for (let i = 0; i < (o.n || 4); i++) {
      updateMods(i ? 0 : 0.016, E.camera.position);
      const d = pose();
      E.frame(i ? 0 : 0.016, focus, d);
      await wait(0);
    }
    const i = land.kind(eye.x, eye.z);
    console.log(JSON.stringify({ y: +E.camera.position.y.toFixed(1), kind: i, tris: E.stat.tris, calls: E.stat.calls }));
  };
  Object.assign(window, { look, E, land, O, THREE, cutLand });
}
// trees on a harvested field near Chiang Mai
async function lab() {
  const T = await import(new URL('js/trees.js', document.baseURI).href),
    M = [-166466, 566305]; // the nearest other tree is 100 m away
  let now = '';
  window.view = async (o) => {
    if (o.from || o.set) await look({ n: 0, E: M[0] + (o.from?.[0] ?? 0), N: M[1] - (o.from?.[1] ?? 0) });
    if (o.set && JSON.stringify(o.set) !== now) {
      now = JSON.stringify(o.set);
      T.plant(
        'lab',
        o.set.map(([x, z, ...r]) => [M[0] - O.x + x, -M[1] - O.z + z, ...r]),
        { ground: (x, z) => land.at(x, z) },
      );
    }
    // the stubble costs more time than all the rest: only on demand (grass: 1)
    E.scene.traverse((q) => q.name.startsWith('plants') && (q.layers.mask = o.grass ? 1 : 0));
    await look({ ...o, n: 0 });
    for (let i = 0; i < 40; i++) T.updateTrees(E.camera.position, E.camera, E.Q);
    await look({ n: 5, ...o });
  };
  window.trees = T;
}
const swap = (v) =>
  p.evaluate(async (v) => {
    const g = (n) => import(new URL(`js/shade/${n}.js?v=${v}`, document.baseURI)),
      [c, land, plants, stones, water, tree, forest] = await Promise.all(
        ['common', 'land', 'land-plants', 'land-stones', 'land-water', 'tree', 'land-forest'].map(g),
      ),
      C = c.COMMON,
      put = (m, vs, fs) => {
        if (m.vertexShader === vs && m.fragmentShader === fs) return;
        m.vertexShader = vs;
        m.fragmentShader = fs;
        m.needsUpdate = true;
        n++;
      };
    let n = 0;
    E.scene.traverse((o) => {
      const m = o.material;
      if (!m?.isShaderMaterial) return;
      if (o.name === 'land') put(m, land.LAND_VS, (m.fragmentShader.includes(land.FAR) ? land.FAR : '') + C + land.LAND_FS);
      else if (o.name.startsWith('plants')) put(m, plants.PLANT_VS, C + plants.PLANT_FS);
      else if (o.name === 'stones') put(m, stones.STONE_VS, C + stones.STONE_FS);
      else if (o.name === 'sea') put(m, water.SEA_VS, C + water.SEA_FS);
      else if (o.name.startsWith('woods')) put(m, forest.FOREST_VS, C + tree.TREE_FS);
      else if (m.uniforms.uLod && m.uniforms.uSlot) put(m, tree.NEAR_VS, C + tree.NEAR_FS);
      else if (m.uniforms.uCell && m.uniforms.tShotA) put(m, tree.TREE_VS, C + tree.TREE_FS);
    });
    return n;
  }, v);
async function job({ name, views, fresh, across }) {
  const t = Date.now();
  if (fresh || !p) await open();
  else log.push((await swap(++turn)) + ' shaders changed');
  const F = [];
  for (const [i, v] of views.entries()) {
    const f = `${S}/shots/${name}.v${i}.png`;
    await p.evaluate(v.startsWith('{') ? `view(${v})` : `(async()=>{${v}})()`);
    await p.screenshot({ path: f });
    F.push(f);
  }
  const out = `${S}/shots/${name}.png`;
  execFileSync('python3', [
    '-c',
    `import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`,
    out,
    String(across || 2),
    ...F,
  ]);
  return log.splice(0).join('\n') + `\n${out} ${((Date.now() - t) / 1000).toFixed(0)} s\n`;
}
let line = Promise.resolve();
http
  .createServer((q, r) => {
    let s = '';
    q.on('data', (d) => (s += d));
    q.on('end', () => {
      line = line.then(() =>
        job(JSON.parse(s)).then(
          (t) => r.end(t),
          (e) => r.end(log.splice(0).join('\n') + '\nFAIL ' + String(e.message).slice(0, 800) + '\n'),
        ),
      );
    });
  })
  .listen(port, '127.0.0.1');
line = open().catch((e) => log.push(e.message));
process.on('SIGTERM', async () => {
  await b?.close().catch(() => 0);
  process.exit();
});
