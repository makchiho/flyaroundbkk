// Is anything missing that js/behind.js leaves out? Somebody walks for real; every two seconds the clock stops, the same moment is drawn with it and
// without it, and all dots of the page are compared. Beside it twice without: what the drawing itself wavers by.
//   NODE_PATH=$(npm root -g) node tools/dev/fast/veil.cjs URL [--at e,n,yaw/e,n,yaw] [--n 6 stops at each] [--hour 13] [--desk] [--out DIR]
const { chromium, devices } = require('playwright'),
  ways = require('./ways.json');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  AT = opt('at', ''),
  N = +opt('n', 6),
  HOUR = opt('hour', '13'),
  OUT = opt('out', ''),
  DESK = args.includes('--desk'),
  url = args.find((a) => /^http/.test(a)),
  way = ways.bangkok.foot,
  from = AT
    ? AT.split('/').map((s) => s.split(',').map(Number))
    : [10, 26, 34, 48].map((k) => [way[k], way[k + 1], Math.atan2(way[k + 2] - way[k], way[k + 3] - way[k + 1])]);
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await br.newContext(DESK ? { viewport: { width: 1600, height: 900 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined }), // prettier-ignore
    p = await c.newPage();
  p.setDefaultTimeout(500e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window),
      H = (window.HELD = { on: false, t: 0, list: [] });
    window.requestAnimationFrame = (f) =>
      H.on
        ? (H.list.push(f), 0)
        : raf((t) => {
            if (H.on) return void H.list.push(f);
            f((H.t = t));
          });
    const now = performance.now.bind(performance);
    performance.now = () => (H.on ? H.now : (H.now = now()));
    // the picture has to be there still when it is read
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, o) {
      return get.call(this, k, /webgl/.test(k) ? { ...o, preserveDrawingBuffer: true } : o);
    };
  });
  await p.goto(`${url}?stats&h=${HOUR}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
  let worst = 0;
  for (const [i, at] of from.entries()) {
    await p.evaluate(async (at) => {
      const { play } = window.B.mods.play,
        { E } = window.B,
        wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await play.jump(at[0], at[1], { mode: 'foot', yaw: at[2], found: true });
      const t = performance.now();
      for (let calm = 0; calm < 6 && performance.now() - t < 40000;) {
        await wait(400);
        calm = E.stat.want === 0 && (!E.idle || E.idle()) ? calm + 1 : 0;
      }
    }, at);
    for (let k = 0; k < N; k++) {
      await p.keyboard.down('KeyW');
      await p.waitForTimeout(2000);
      const r = await p.evaluate(async () => {
        const H = window.HELD,
          { behind } = await import(new URL('js/behind.js', document.baseURI).href),
          { me } = window.B.mods.play.play,
          gl = window.B.E.renderer.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight;
        H.on = true;
        await new Promise((r) => setTimeout(r, 300));
        // without the gathering of pictures over time, which shifts each by part of a dot
        const { Q } = window.B.E,
          taa = Q.taa;
        Q.taa = false;
        const { E } = window.B,
          { renderer: R, scene, camera } = E,
          { G } = await import(new URL('js/engine.js', document.baseURI).href),
          f0 = G.uFrame.value,
          render = R.render,
          aim = [camera.position.clone(), camera.quaternion.clone()];
        let got = null,
          W = 0;
        R.render = function (s, cam) {
          render.call(R, s, cam);
          if (s !== scene || cam !== camera) return;
          // the picture itself, before anything is done to it
          const t = R.getRenderTarget();
          W = t.width;
          got = new Float32Array(t.width * t.height * 4);
          gl.readPixels(0, 0, t.width, t.height, gl.RGBA, gl.FLOAT, got);
        };
        const shoot = (on) => {
          behind.on = on;
          camera.position.copy(aim[0]);
          camera.quaternion.copy(aim[1]);
          G.uFrame.value = f0;
          E.frame(0, window.B.C?.t ?? camera.position, window.B.C?.d ?? 10);
          return got;
        };
        for (let i = 0; i < 6; i++) shoot(false); // the shadows settle
        const a = shoot(false),
          b = shoot(true),
          tris = window.B.E.stat.tris,
          walls = behind.walls,
          c = shoot(false),
          off = (p, q) => {
            let n = 0,
              most = 0;
            for (let i = 0; i < p.length; i += 4) {
              const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]));
              if (d > 0.02) n++;
              if (d > most) most = d;
            }
            return [(n / p.length) * 400, most];
          };
        // with, without, and what differs in red
        const paint = (p, q) => {
          const c = Object.assign(document.createElement('canvas'), { width: W, height: p.length / 4 / W }),
            x = c.getContext('2d'),
            d = x.createImageData(c.width, c.height);
          for (let y = 0; y < c.height; y++)
            for (let i = 0; i < W * 4; i += 4) {
              const f = y * W * 4 + i,
                t = (c.height - 1 - y) * W * 4 + i,
                bad = q && [0, 1, 2].some((j) => Math.abs(p[f + j] - q[f + j]) > 0.02);
              for (let j = 0; j < 3; j++)
                d.data[t + j] = bad ? (j ? 0 : 255) : 255 * Math.min(1, p[f + j] ** 0.45) * (q ? 0.4 : 1);
              d.data[t + 3] = 255;
            }
          x.putImageData(d, 0, 0);
          return c.toDataURL();
        };
        const shots = off(a, b)[0] > 0 && { with: paint(b), without: paint(a), off: paint(a, b) };
        const out = { shots, with: off(a, b), without: off(a, c), at: [me.x, me.z], walls, size: [w, h], tris };
        R.render = render;
        behind.on = true;
        Q.taa = taa;
        H.on = false;
        for (const f of H.list.splice(0)) requestAnimationFrame(f);
        return out;
      });
      worst = Math.max(worst, r.with[0] - r.without[0]);
      console.log(`${i}.${k} at ${r.at.map((v) => v.toFixed(0))}, ${r.walls} fronts, ${r.size.join('x')}: with against without ${r.with[0].toFixed(3)} % of the dots (most ${r.with[1]}), twice without ${r.without[0].toFixed(3)} % (most ${r.without[1]})`); // prettier-ignore
      if (OUT && r.shots) for (const [n, u] of Object.entries(r.shots)) require('node:fs').writeFileSync(`${OUT}/veil-${i}-${k}-${n}.png`, Buffer.from(u.split(',')[1], 'base64')); // prettier-ignore
    }
    await p.keyboard.up('KeyW');
  }
  await br.close();
  console.log(`worst: ${worst.toFixed(3)} % more than the drawing itself wavers`);
})();
