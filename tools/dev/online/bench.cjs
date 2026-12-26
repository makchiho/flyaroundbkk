// The two players of js/play/online/test.html in a browser that stays open, so that a picture takes seconds and not minutes:
//   node tools/dev/online/bench.cjs start [WxH]     in the background; needs the page server (tools/dev/setup.sh) and server.sh start
//   node tools/dev/online/bench.cjs /abs/out.png "js"     runs js (await allowed, see test.js: both(...), and tellme, meet, nap here) -> a picture
//   node tools/dev/online/bench.cjs - "js"  without a picture        load  the page again after a change        stop
const http = require('http'),
  PORT = 8797,
  [what, arg] = process.argv.slice(2),
  fs = require('fs');
const HELP = `
  window.nap = (ms) => new Promise((r) => setTimeout(r, ms));
  window.tellme = (w) => both(async (p, i) => console.log(w, i, p.play.mode, p.online.state, JSON.stringify(p.online.levels), JSON.stringify(p.online.near.map((o) => ({ n: o.name.en, d: +o.d.toFixed(2), v: o.vehicle })))));
  window.meet = async () => { for (let k = 0; k < 80; k++) { let n = 0; await both(async (p) => { n += p.online.near.length > 0; }); if (n === 2) return; await nap(250); } throw new Error('they do not meet'); };
  await both(async (p, i) => { p.go({ E: p.E0 + i * 1.6, N: p.N0, yaw: 0, v: 0, mode: "foot" }); p.camera({ back: 4.2, up: 1.7, yaw: i ? -0.6 : 0.6 }); });
  await both(async (p) => p.garage());
  await both(async (p) => p.see(1));
  await meet();`;
if (what !== 'start') {
  const q = http.request({ port: PORT, method: 'POST', path: '/' + (what === 'stop' || what === 'load' ? what : 'run') }, (r) => {
    let s = '';
    r.on('data', (d) => (s += d)).on('end', () => (console.log(s), process.exit(r.statusCode === 200 ? 0 : 1)));
  });
  q.on('error', () => (console.log('no bench: start it first'), process.exit(1)));
  q.end(JSON.stringify({ out: what, js: arg }));
} else
  (async () => {
    const { chromium } = require('playwright'),
      [w, h] = (arg || '1200x500').split('x').map(Number),
      dir = (process.env.THAI || process.env.HOME + '/thai') + '/work/bench'; // shaders are kept there from one time to the next
    fs.mkdirSync(dir, { recursive: true });
    const c = await chromium.launchPersistentContext(dir, {
      viewport: { width: w, height: h },
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--ignore-gpu-program-cache=false',
      ],
    });
    let p,
      said = [];
    const run = (js) => p.evaluate(async (js) => void (await (0, eval)(`(async()=>{${js}})()`)), js),
      load = async () => {
        const t = Date.now();
        await p?.close();
        p = await c.newPage();
        p.setDefaultTimeout(600e3);
        p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 700)));
        p.on(
          'console',
          (m) => /GPU stall/.test(m.text()) || said.push((m.type() === 'log' ? '' : m.type() + ' ') + m.text().slice(0, 600)),
        );
        await p.goto(
          `http://localhost:8800/${process.env.CO || 'online'}/js/play/online/test.html?online=${process.env.WPORT || 8791}&bench${process.env.Q || ''}`,
        );
        await p.waitForFunction(() => document.title === 'ready');
        await run(HELP);
        said.push(`ready after ${((Date.now() - t) / 1000).toFixed(0)} s`);
      };
    let turn = Promise.resolve();
    http
      .createServer((q, r) => {
        let b = '';
        q.on('data', (d) => (b += d)).on('end', () => {
          turn = turn.then(async () => {
            const t = Date.now();
            let code = 200;
            try {
              if (q.url === '/load') await load();
              else if (q.url === '/run') {
                const { out, js } = JSON.parse(b);
                await run(js || '');
                if (out !== '-') await p.screenshot({ path: out });
              }
            } catch (e) {
              ((code = 500), said.push('FAIL ' + e.message.slice(0, 700)));
            }
            r.writeHead(code);
            r.end(
              said.splice(0).join('\n') + `\n${((Date.now() - t) / 1000).toFixed(1)} s`,
              () => q.url === '/stop' && c.close().then(() => process.exit()),
            );
          });
        });
      })
      .listen(PORT, '127.0.0.1');
    turn = turn.then(load).catch((e) => said.push('FAIL ' + e.message.slice(0, 700)));
  })();
