// node tools/dev/sky/wincol.cjs work/NAME DIR LON,LAT,DIST,YAW,PIT ... : every program with lit() that the page makes at these places, as Windows gets it, into DIR
// (HAS=pattern: others). Then wincmp.sh. Server on :8800 as for render.js, NODE_PATH=$(npm root -g).
const { chromium } = require('playwright'),
  fs = require('fs'),
  crypto = require('crypto'),
  { slot, free } = require((process.env.THAI || process.env.HOME + '/thai') + '/tools/queue.js');
const [co, dir, ...ats] = process.argv.slice(2);
(async () => {
  await slot(co);
  fs.mkdirSync(dir, { recursive: true });
  const all = new Map(),
    who = new Map();
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const at of ats) {
    const p = await b.newPage({ viewport: { width: 320, height: 200 } });
    p.setDefaultTimeout(500e3);
    await p.goto(`http://localhost:8800/${co}/index.html?still&n=1&lite&win=1&at=${at}&h=21`);
    await p.waitForFunction(() => document.title === 'ready');
    const L = await p.evaluate(async () => {
      const E = await import(new URL('js/engine.js', document.baseURI)),
        g = E.renderer.getContext(),
        names = new Map();
      const see = (r) =>
        r &&
        r.traverse((o) => {
          for (const m of [o.material, o.customDepthMaterial].flat()) {
            if (!m) continue;
            const q = E.renderer.properties?.get(m)?.currentProgram;
            if (q) names.set(q.id, names.get(q.id) || '' || o.name || m.name || o.parent?.name || '');
          }
        });
      see(E.scene);
      see(E.shadowScene);
      return E.renderer.info.programs.map((q) => {
        const s = g
          .getAttachedShaders(q.program)
          .map((s) => g.getShaderSource(s))
          .sort((a, b) => b.includes('gl_Position') - a.includes('gl_Position'));
        return [names.get(q.id) || q.name || 'x', s[0], s[1]];
      });
    });
    for (const [n, v, f] of L) {
      const h = crypto
        .createHash('sha256')
        .update(v + '\0' + f)
        .digest('hex')
        .slice(0, 6);
      if (!who.has(h)) {
        who.set(h, n);
        all.set(h, [v, f]);
      }
    }
    console.log(at, L.length, all.size);
    await p.close();
  }
  const N = [];
  let k = 0;
  for (const [h, [v, f]] of all) {
    if (!new RegExp(process.env.HAS || 'vec3 lit\\(').test(f)) continue;
    const n = (who.get(h).replace(/\W+/g, '_') || 'x').slice(0, 24) + '-' + h;
    N.push(n);
    fs.writeFileSync(`${dir}/${n}.v`, v);
    fs.writeFileSync(`${dir}/${n}.f`, f);
  }
  fs.writeFileSync(dir + '/names.txt', N.join('\n') + '\n');
  console.log('with the term', N.length);
  await b.close();
  free();
})().catch((e) => {
  console.log('FAIL', e.message.slice(0, 300));
  process.exit(1);
});
