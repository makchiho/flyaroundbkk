// NODE_PATH=$(npm root -g) node tools/dev/eyes/studio.cjs CHECKOUT [QUERY] [PORT]: the whole page, 1920x1080, best quality, held open, its clock in the hand:
//   curl -s localhost:8897 --data-binary 'return play.mode'    runs that in the page. There: play, mods, E, C, Tr, B, u(file) = import, wait(ms), step(dt) one step of the
//   game (its own camera too), settle(most) until all is there, draw(n) the picture in n goes; a returned { shot: 'NAME' } is written to $THAI/shots/NAME.png
// A film: step(1 / 30) and draw() for each picture, then ffmpeg -framerate 30 -i DIR/%04d.png -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart out.mp4
const { chromium } = require('playwright'),
  http = require('http'),
  path = require('path'),
  { mkdirSync } = require('fs'),
  S = process.env.THAI || process.env.HOME + '/thai',
  [co = 'eyes', query = 'at=100.51,13.74,160,90,25&h=19', port = 8897] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.setDefaultTimeout(900e3);
  const said = [];
  p.on('pageerror', (e) => said.push('PAGEERROR ' + e.message.slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && said.push('CONSOLE ' + m.text().slice(0, 200)));
  await p.goto(`http://localhost:8800/${co}/index.html?still&n=1&${query}`);
  await p.waitForFunction(() => document.title === 'ready');
  await p.evaluate(async () => {
    self.u = (f) => import(new URL(f, document.baseURI).href);
    const { updateMods, mods } = await u('js/mods.js'),
      { runJobs } = await u('js/hooks.js'),
      { play } = await u('js/play/index.js'),
      { E, C, Tr } = B;
    Object.assign(self, { E, C, Tr, play, mods, wait: (ms) => new Promise((r) => setTimeout(r, ms)) });
    play.read = () =>
      Object.assign(
        play.input,
        { move: [0, 0], look: [0, 0], gas: 0, back: 0, steer: 0, brake: false, kind: 'keys' },
        self.hands?.(),
      );
    self.step = (dt, jobs = 6) => {
      runJobs(jobs, E.camera.position);
      updateMods(dt, E.camera.position);
      C.update(dt);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
    };
    self.settle = async (most = 900) => {
      let q = 0;
      for (let still = 0; q < most && still < 12; q++) {
        step(0, 14);
        await wait(20);
        still = !E.stat.want && E.idle() ? still + 1 : 0;
      }
      return q;
    };
    self.draw = (n = 4, dt = 1 / 30) => {
      for (let q = 0; q < n; q++) E.frame(q ? 0 : dt, C.t, C.d);
    };
  });
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', async () => {
        const t = Date.now();
        try {
          const v = await p.evaluate((code) => new (Object.getPrototypeOf(async () => {}).constructor)(code)(), s);
          if (v?.shot) {
            const f = `${S}/shots/${v.shot}.png`;
            mkdirSync(path.dirname(f), { recursive: true });
            await p.screenshot({ path: f });
          }
          r.end(JSON.stringify(v) + ` (${((Date.now() - t) / 1000).toFixed(1)} s) ${said.splice(0).join(' | ')}\n`);
        } catch (e) {
          r.end('FAIL ' + e.message.slice(0, 500) + '\n');
        }
        if (s === 'quit') process.exit(0);
      });
    })
    .listen(+port, '127.0.0.1');
  console.log('open');
})();
