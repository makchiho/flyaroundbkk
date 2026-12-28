// The game at a laptop: real keys and a real mouse, from the first screen on, by somebody who looks at each picture. Stays open.
//   node tools/dev/player/roam.mjs CHECKOUT [--port 8900] [--query "at=..."] [--w 960 --h 540]        in the background; then, as often as you like:
//   curl -s localhost:8900 -d '["tap Enter", "down KeyW", "run 3", "up KeyW", "shot"]'                 -> what happened, one line each
//   down / up / tap CODE   keys by their place on the keyboard: KeyW ShiftLeft Space ArrowUp; tap holds for two frames. up without a name: all
//   run S                  so many seconds of the game, nothing drawn     look DX DY   the mouse, in pixels      click x,y | css | text=...
//   shot [WORDS]           $THAI/shots/roam-n.jpg       film N S [WORDS]   N pictures, S seconds of the game apart, on one sheet
//   log S [EVERY]          runs and prints mode, place, speed every EVERY seconds           js CODE   what it returns (play, B in reach)
//   finger N X Y           with --phone (an iPhone 14 on its side): finger N goes down there or moves there; lift N, or lift: all
//   real S                 so many seconds by the clock on the wall, for what goes by timers         quit
//   watch                  what came or went in the picture nearer than 150 m since the last watch (cars, walkers)
// The game stands still between two calls and is told sixty pictures a second; so nothing here says how smoothly it goes.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire((process.env.NODE_PATH || execSync('npm root -g').toString().trim()) + '/x.js'),
  { chromium, devices } = require('playwright'),
  S = process.env.THAI || process.env.HOME + '/thai',
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  co = a[0],
  W = +opt('w', 960),
  H = +opt('h', 540),
  HZ = 60,
  t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's',
  said = [];
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  phone = a.includes('--phone'),
  x = await b.newContext(phone ? { ...devices['iPhone 14 landscape'], deviceScaleFactor: 1.5 } : { viewport: { width: W, height: H } }),
  p = await x.newPage(),
  cdp = await x.newCDPSession(p),
  fingers = new Map(),
  touch = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id: +id, x, y })) });
p.setDefaultTimeout(120000);
p.on('pageerror', (e) => console.log('PAGEERROR ' + e.message) ?? said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
p.on('console', (m) => m.type() === 'error' && said.push('CONSOLE ' + m.text().slice(0, 300)));
await p.route(/fonts\.googleapis/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
await p.route(/\/js\/main\.js/, async (r) => {
  const res = await r.fetch(),
    code = await res.text(),
    blind = code
      .replace('E.frame(dt, C.t, C.d);\n  };\n  if (still)', 'if (!window.BLIND) E.frame(dt, C.t, C.d);\n  };\n  if (still)')
      .replace(/(\.position\)),([\w$]+(?:\.frame)?\((\w+),([\w$]+)\.t,\4\.d\))\}/, '$1,window.BLIND||$2}');
  if (blind === code) throw new Error('js/main.js looks different now');
  r.fulfill({ response: res, body: blind });
});
await p.addInitScript((HZ) => {
  const r = window.requestAnimationFrame.bind(window);
  let held = [],
    clock = 0;
  window.PLAY = Infinity;
  window.requestAnimationFrame = (f) => (held.push(f), held.length === 1 && pump(), held.length);
  const chan = new MessageChannel(); // quicker than a real frame, when nothing is drawn
  let next = null;
  chan.port1.onmessage = () => next?.();
  const pump = () => {
    next = null;
    const f = (t) => {
      if (!window.TIMED) clock = t;
      else if (window.PLAY <= 0) return void setTimeout(pump, 15);
      else {
        clock += 1000 / HZ;
        window.PLAY--;
      }
      const now = held;
      held = [];
      for (const g of now) g(clock);
      window.EACH?.();
    };
    if (window.TIMED && window.PLAY > 0 && window.BLIND) ((next = () => f(0)), chan.port2.postMessage(0));
    else r(f);
  };
  window.go = (n) => ((window.PLAY = n), new Promise((ok) => { const w = () => (window.PLAY <= 0 ? ok() : setTimeout(w, 5)); w(); })); // prettier-ignore
}, HZ);
const hands = () => require('fs').readFileSync(new URL('./hands.js', import.meta.url), 'utf8'); // read again by the step `hands`
await p.addInitScript({ content: hands() });
await p.goto(`http://localhost:8800/${co}/index.html?${opt('query', '')}`);
const loaded = p
  .waitForFunction(() => document.querySelector('#load')?.classList.contains('done') || !document.querySelector('#load'), null, { timeout: 900000 }) // prettier-ignore
  .then(() => p.evaluate(() => (window.HANDS(null), (window.TIMED = true), (window.PLAY = 0))))
  .then(() => console.log(sec(), 'on show'));
const go = (s, draw = 0) => p.evaluate(([n, d]) => ((window.BLIND = !d), go(n)), [Math.max(1, Math.round(s * HZ)), draw]),
  state = () =>
    p.evaluate(async () => {
      const play = (window.play ??= (await import(new URL('js/play/index.js', document.baseURI).href)).play),
        f = (v) => +(+v).toFixed(1),
        hint = [...document.querySelectorAll('#hud *')].filter((e) => !e.children.length && e.textContent.trim() && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.textContent.trim()).join(' | ').slice(0, 260); // prettier-ignore
      const news = window.HINT === hint ? '' : ' "' + hint + '"'; // said once
      window.HINT = hint;
      return `${play.ride?.id ?? play.mode + '/' + play.body.mode} ${[play.me.x, play.me.y, play.me.z].map(f)} yaw ${Math.round(play.me.yaw * 57.3)} ${f(play.ride?.kmh ?? Math.hypot(play.me.vx || 0, play.me.vz || 0) * 3.6)} km/h${play.offer ? ` offer ${play.offer.id} ${play.offer.en ?? play.offer.say?.en ?? ''}` : ''}${news}`; // prettier-ignore
    }),
  held = new Set();
let shots = +opt('from', 0);
const pic = async (n = 3) => {
  await go(n / HZ, 1);
  return p.screenshot({ type: 'jpeg', quality: 82, animations: 'allow', timeout: 120000 });
};
async function one(cmd) {
  const [what, ...r] = cmd.split(' '),
    rest = r.join(' ');
  if (what === 'down') return (held.add(rest), await p.keyboard.down(rest), 'down');
  if (what === 'up') {
    for (const k of rest ? [rest] : [...held]) (held.delete(k), await p.keyboard.up(k));
    return 'up';
  }
  if (what === 'finger' || what === 'lift') {
    let type = fingers.size ? 'touchMove' : 'touchStart';
    if (what === 'finger') {
      if (!fingers.has(r[0])) type = 'touchStart';
      fingers.set(r[0], [+r[1], +r[2]]);
    } else {
      for (const k of r[0] ? [r[0]] : [...fingers.keys()]) fingers.delete(k);
      type = fingers.size ? 'touchMove' : 'touchEnd'; // (an end lifts them all)
    }
    await p.evaluate(() => ((window.BLIND = true), (window.PLAY = 1e9))); // the browser hands touches over with its frames
    await touch(type);
    await p.evaluate(() => (window.PLAY = 0));
    return type;
  }
  if (what === 'tap') return (await p.keyboard.down(rest), await go(2 / HZ), await p.keyboard.up(rest), await go(2 / HZ), state());
  if (what === 'run') return (await go(+rest), state());
  if (what === 'log') {
    const out = [];
    for (let t = 0; t < +r[0]; t += +(r[1] ?? 1)) (await go(+(r[1] ?? 1)), out.push(await state()));
    return '\n  ' + out.join('\n  ');
  }
  if (what === 'look') {
    // in steps, as a mouse reports them
    let [dx, dy] = r.map(Number);
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 40));
    for (let i = 0; i < n; i++) {
      await p.evaluate(([X, Y]) => document.querySelector('canvas').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: X, movementY: Y })), [dx / n, dy / n]); // prettier-ignore
      await go(1 / HZ);
    }
    return state();
  }
  if (what === 'click') {
    let at = /^[\d.]+,[\d.]+$/.test(rest) ? rest.split(',').map(Number) : null;
    if (!at) {
      const q = await p.locator(rest).locator('visible=true').first().boundingBox({ timeout: 5000 });
      at = [q.x + q.width / 2, q.y + q.height / 2];
    }
    await p.evaluate(() => ((window.BLIND = true), (window.PLAY = 1e9)));
    await p.mouse.click(...at);
    await p.evaluate(() => (window.PLAY = 3));
    await go(0.1);
    return at.map(Math.round).join() + ' ' + (await state());
  }
  if (what === 'real') {
    await p.evaluate(() => ((window.TIMED = false), (window.BLIND = true)));
    await p.waitForTimeout(+rest * 1000);
    await p.evaluate(() => ((window.TIMED = true), (window.PLAY = 0)));
    return state();
  }
  if (what === 'hands') return (await p.evaluate(hands()), await p.evaluate(() => window.HANDS(null)), 'new hands');
  if (what === 'js') return JSON.stringify(await p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), rest));
  const file = () => `${S}/shots/roam-${shots++}.jpg`;
  if (what === 'shot') {
    const f = file();
    require('fs').writeFileSync(f, await pic(4));
    return f + ' ' + rest + ' ' + (await state());
  }
  // race N S KMH: a film while the hands drive along the way that is shown
  if (what === 'film' || what === 'race') {
    const [n, s, kmh] = r.map(Number),
      f = file(),
      L = [],
      says = [];
    if (what === 'race') await p.evaluate((v) => window.HANDS('pilot', 0, v), kmh);
    for (let i = 0; i < n; i++) {
      L.push((await pic(2)).toString('base64'));
      says.push(await state());
      await go(Math.max(1 / HZ, s - 2 / HZ));
    }
    if (what === 'race') await p.evaluate(() => window.HANDS(null));
    const q = await x.newPage(),
      cols = n > 4 ? 3 : 2,
      w = Math.round(1560 / cols);
    await q.setViewportSize({ width: w * cols, height: Math.round((w * H) / W) * Math.ceil(n / cols) });
    await q.setContent(`<body style="margin:0;font-size:0;background:#000">${L.map((d) => `<img src="data:image/jpeg;base64,${d}" width=${w}>`).join('')}`); // prettier-ignore
    await q.screenshot({ path: f, type: 'jpeg', quality: 80 });
    await q.close();
    return f + ' ' + r.slice(2).join(' ') + '\n  ' + says.join('\n  ');
  }
  // to X Z [METRES SECONDS]: turns there with the mouse and walks, or runs while ShiftLeft is down
  if (what === 'to' || what === 'pilot') {
    const [n1, n2, n3, n4] = r.map(Number);
    await p.evaluate(([w, a, b, c]) => window.HANDS(w, a, b, c), [what, n1, n2, n3]);
    const most = what === 'to' ? n4 || 15 : n1;
    for (let t = 0; t < most; t += 0.5) {
      await go(0.5);
      if (await p.evaluate(() => window.THERE)) break;
    }
    await p.evaluate(() => window.HANDS(null));
    return state();
  }
  if (what === 'watch') return p.evaluate(() => { const l = window.SEEN || []; window.SEEN = []; return l.join('\n  ') || 'nothing'; }); // prettier-ignore
  return 'what is ' + what + '?';
}
let line = Promise.resolve();
http
  .createServer((q, r) => {
    let s = '';
    q.on('data', (d) => (s += d)).on('end', () => {
      line = line.then(async () => {
        const out = [];
        for (const c of JSON.parse(s)) {
          if (c === 'quit') {
            r.end('bye\n');
            await b.close();
            process.exit(0);
          }
          const t = Date.now();
          if (c === 'early') {
            const f = `${S}/shots/roam-${shots++}.jpg`;
            await p.screenshot({ path: f, type: 'jpeg' }).catch(() => {});
            out.push(f);
            continue;
          }
          await loaded;
          out.push(`${c.slice(0, 70)}: ${await one(c).catch((e) => 'FAILED ' + e.message.split('\n')[0])} (${((Date.now() - t) / 1000).toFixed(1)}s)`); // prettier-ignore
          out.push(...[...new Set(said.splice(0))].slice(0, 8));
        }
        r.end(out.join('\n') + '\n');
      });
    });
  })
  .listen(+opt('port', 8900), '127.0.0.1', () => console.log(sec(), 'listening'));
