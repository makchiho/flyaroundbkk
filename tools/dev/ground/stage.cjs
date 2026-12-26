// A page of the land that stays open, for quick rounds: the country is loaded once, changed shaders are put in while it runs.
//   node tools/dev/ground/stage.cjs &                      opens it (LITE=0 full quality, PHONE=1, W, H the size of the pictures)
//   tools/dev/ground/see.sh NAME "{E:-244750,N:-607100,up:1.7,yaw:250,pit:-4,h:16}" ...   one picture for each view, side by side
// Before every job the texts of js/shade/ are read again. A change anywhere else needs a fresh page: see.sh -r NAME ...
const { chromium } = require('playwright'),
  http = require('http'),
  { execFileSync } = require('child_process');
const S = process.env.THAI || process.env.HOME + '/thai',
  W = +process.env.W || 640,
  H = +process.env.H || 360,
  port = +process.env.PORT || 8811,
  page = `http://localhost:8800/ground/js/land/test.html?${process.env.LITE === '0' ? 'full' : 'lite'}${process.env.PHONE ? '&phone' : ''}&lens`;
let p,
  b,
  turn = 0,
  log = [];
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
      if (o.name === 'land') put(m, land.LAND_VS, C + land.LAND_FS);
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
    await p.evaluate(v.startsWith('{') ? `look({n:4,...${v}})` : `(async()=>{${v}})()`);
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
