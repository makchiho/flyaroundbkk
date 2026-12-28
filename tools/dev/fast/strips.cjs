// node tools/dev/fast/strips.cjs [URL of an unpacked checkout] : a canvas sent to the card in strips (js/strips.js) is the same there, dot for dot and in
// every smaller size, as one that three.js sent in one go
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  p.setDefaultTimeout(300e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  await p.goto((process.argv[2] || 'http://localhost:8800/frames/') + '?still&lite&n=1&at=100.5095,13.7408,160,0,25');
  await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
  const said = await p.evaluate(async () => {
    const at = (f) => import(new URL(f, document.baseURI).href),
      { inStrips } = await at('js/strips.js'),
      { spent, runJobs } = await at('js/hooks.js'),
      { THREE } = B,
      R = B.E.renderer,
      gl = R.getContext(),
      out = [];
    const read = (t) => {
      const fb = gl.createFramebuffer(),
        all = [];
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      for (let l = 0, w = t.w, h = t.h; w >= 1 && h >= 1; l++, w >>= 1, h >>= 1) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.properties.get(t).__webglTexture, l);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        all.push(px);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      R.resetState();
      return all;
    };
    for (const [w, h, flip, clear] of [
      [1024, 1024, true, false],
      [1024, 700, false, false],
      [512, 300, true, true],
      [2048, 4096, false, false],
    ]) {
      // prettier-ignore
      let seed = 5;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const paint = () => {
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
          x = c.getContext('2d');
        seed = 5;
        if (!clear) x.fillRect(0, 0, w, h);
        for (let i = 0; i < 400; i++) {
          x.fillStyle = `hsla(${rnd() * 360},80%,${20 + rnd() * 60}%,${clear ? 0.2 + rnd() * 0.8 : 1})`;
          x.fillRect(rnd() * w, rnd() * h, rnd() * 90, rnd() * 90);
          x.font = `${10 + rnd() * 40}px sans-serif`;
          x.fillText('กขค Aa', rnd() * w, rnd() * h);
        }
        const t = Object.assign(new THREE.CanvasTexture(c), { flipY: flip, w, h, minFilter: THREE.LinearMipmapLinearFilter });
        return t;
      };
      const one = paint(),
        two = paint();
      R.initTexture(spent(one));
      let there = false,
        slow = 0;
      inStrips(two, () => (there = true));
      for (let i = 0; i < 500 && !there; i++) {
        const t = performance.now();
        runJobs(0.01);
        slow = Math.max(slow, performance.now() - t);
      }
      const [A, B2] = [read(one), read(two)];
      let off = 0,
        some = 0;
      A.forEach((a, l) => a.forEach((v, i) => ((off += v !== B2[l][i]), (some += v > 0))));
      out.push(`${w} x ${h}${flip ? ' upside down' : ''}${clear ? ' see-through' : ''}: ${there ? '' : 'NOT READY '}${A.length} sizes, ${some} numbers above 0, ${off} differ; longest piece ${slow.toFixed(0)} ms`); // prettier-ignore
    }
    out.push('error ' + gl.getError());
    return out;
  });
  console.log(said.join('\n'));
  await b.close();
  process.exit(said.some((s) => /NOT|[1-9]\d* differ|error [1-9]/.test(s)) ? 1 : 0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
