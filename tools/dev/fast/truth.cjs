// node tools/dev/fast/truth.cjs : reads back from the card, after every draw at Siam Square, whether the lists of js/upload.js are the ones the material holds. Unpacked page
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage(); p.setDefaultTimeout(300e3);
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await p.goto('http://localhost:8800/frames/?still&live&hq&at=100.5341,13.7452,150,30,14&h=17.5');
  await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
  console.log(JSON.stringify(await p.evaluate(async () => {
    const R = B.E.renderer, gl = R.getContext(), was = R.renderBufferDirect, bad = {}; let draws = 0, checked = 0;
    const { stat } = await import(new URL('js/upload.js', document.baseURI).href), s0 = { ...stat };
    R.renderBufferDirect = function (cam, sc, g, m, o, gr) {
      was.call(this, cam, sc, g, m, o, gr); draws++;
      const q = R.properties.get(m), pr = q.currentProgram?.program; if (!pr) return;
      for (const u of q.uniformsList || []) { if (!u.size || ![5126, 35664, 35665, 35666, 35676].includes(u.type)) continue;
        const v = q.uniforms[u.id].value, f = typeof v[0] === 'number' ? Array.from(v) : v.slice(0, u.size).flatMap((x) => x.toArray()), w = { 5126: 1, 35664: 2, 35665: 3, 35666: 4, 35676: 16 }[u.type];
        for (let i = 0; i < u.size && (i + 1) * w <= f.length; i++) { const l = gl.getUniformLocation(pr, `${u.id}[${i}]`); if (!l) continue; const c = [gl.getUniform(pr, l)].flatMap((x) => (x.length ? [...x] : [x])); checked++;
          if (c.some((x, k) => Math.fround(f[i * w + k]) !== x)) bad[u.id] = (bad[u.id] || 0) + 1; } } };
    for (let i = 0; i < 6; i++) window.tickStill(i < 3 ? 0.001 : 0.2);
    R.renderBufferDirect = was;
    let U; B.E.scene.traverse((o) => (U ??= o.material?.uniforms?.uBloom && o.material.uniforms));
    return { draws, checked, bad, asked: stat.asked - s0.asked, sent: stat.sent - s0.sent, bloom: [...U.uBloom.value], pic: [...U.uPic.value] };
  })));
  await b.close();
})().catch((e) => (console.log('FAIL', e.message), process.exit(1)));
