// A phone in the hand: the page as a visitor opens it, on an emulated iPhone, played with fingers, step by step, by somebody who looks at each picture.
//   node tools/dev/eyes/phone.mjs CHECKOUT|work/dist-NAME NAME [side] [--port 8899] [--query "at=..."]     stays open; then, as often as you like:
//   curl -s localhost:8899 -d '["tap #id", "tap 195,400", "down 1 80,520", "move 1 80,470", "run 3", "up 1", "shot"]'      -> what happened, one line each
//   tap: a finger for 0.1 s on a css selector, on "text=..." or on a point. down / move / up FINGER x,y: a thumb that stays. run S: so many seconds of the
//   game. shot: $THAI/shots/NAME-n.png. js CODE: what it returns. small: buttons under 44 points, or lying over each other.
//   reload: closed and opened again. turn: upright or on its side. call S: a call of S seconds. quit
// The game stands still between two calls. It is told thirty pictures a second, and only the last ones before a shot are drawn, so nothing here says how
// smoothly it goes on a real phone. What the page does by its own timers (a hint that fades) goes by the real clock.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
let side = process.argv[4] === 'side'; // held upright or on its side
const require = createRequire((process.env.NODE_PATH || execSync('npm root -g').toString().trim()) + '/x.js'),
  { chromium, devices } = require('playwright'),
  S = process.env.THAI || process.env.HOME + '/thai',
  Q = require(S + '/tools/queue.js'),
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  [co, name] = a,
  port = +opt('port', 8899),
  t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
process.on('exit', Q.free);
await Q.slot(co + name);
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  { defaultBrowserType, ...phone } = devices[side ? 'iPhone 14 landscape' : 'iPhone 14'],
  x = await b.newContext(phone),
  p = await x.newPage(),
  cdp = await x.newCDPSession(p),
  fingers = {},
  said = [];
p.setDefaultTimeout(20000);
p.on('pageerror', (e) => said.push('PAGEERROR ' + e.message));
p.on('console', (m) => m.type() === 'error' && said.push('CONSOLE ' + m.text().slice(0, 200)));
await p.route(/fonts\.googleapis/, (r) => r.fulfill({ status: 302, headers: { location: 'http://localhost:8800/work/fonts/kanit.css' } })); // prettier-ignore
await p.route(/\/js\/main\.js/, async (r) => {
  const res = await r.fetch(),
    code = await res.text(),
    blind = code
      .replace('E.frame(dt, C.t, C.d);\n  };\n  if (still)', 'if (!window.BLIND) E.frame(dt, C.t, C.d);\n  };\n  if (still)')
      // the same place in a packed page: ...Tr.update(a,E.camera.position),frame(a,C.t,C.d)}
      .replace(/(\.position\)),([\w$]+(?:\.frame)?\((\w+),([\w$]+)\.t,\4\.d\))\}/, '$1,window.BLIND||$2}');
  if (blind === code) throw new Error('js/main.js looks different now');
  r.fulfill({ response: res, body: blind });
});
await p.addInitScript(() => {
  const r = window.requestAnimationFrame.bind(window);
  let held = [],
    clock = 0;
  window.PLAY = Infinity; // frames still to go
  window.requestAnimationFrame = (f) => (held.push(f), held.length === 1 && pump(), held.length);
  const pump = () =>
    r((t) => {
      if (!window.TIMED) clock = t;
      else if (window.PLAY <= 0) return void setTimeout(pump, 15);
      else {
        clock += 1000 / 30;
        window.PLAY--;
      }
      const now = held;
      held = [];
      for (const f of now) f(clock);
    });
  // (under a panel or the large map the page may ask for no pictures at all: then half a second without one is enough)
  window.go = (n) => ((window.PLAY = n), new Promise((ok) => { let idle = 0; const w = () => ((idle = held.length ? 0 : idle + 1), window.PLAY <= 0 || idle > 100 ? ok() : setTimeout(w, 5)); w(); })); // prettier-ignore
});
await p.goto(`http://localhost:8800/${co}/index.html?${opt('query', '')}`);
const onShow = () =>
  p
    .waitForFunction(
      () => document.querySelector('#load')?.classList.contains('done') || !document.querySelector('#load'),
      null,
      {
        timeout: 900000,
      },
    )
    .then(() =>
      p.evaluate(() => {
        window.TIMED = true;
        window.PLAY = 0;
      }),
    )
    .then(() => console.log(sec(), 'on show'));
const loaded = onShow();
const touch = (type) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(fingers).map(([id, [X, Y]]) => ({ x: X, y: Y, id: +id })) }), // prettier-ignore
  // the browser lifts the finger that is named; one that is merely missing from the list stays down until the last one goes
  lift = (id) => {
    const at = fingers[id];
    delete fingers[id];
    return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: Object.keys(fingers).length ? [{ x: at[0], y: at[1], id: +id }] : [] }); // prettier-ignore
  },
  go = async (s, draw = 0) => {
    const n = Math.max(1, Math.round(s * 30));
    await p.evaluate(([n, d]) => ((window.BLIND = !d), go(n)), [n, draw]);
  },
  state = () =>
    p.evaluate(async () => {
      const play = window.B?.mods?.play?.play ?? (await import(new URL('js/play/index.js', document.baseURI).href)).play,
        f = (v) => +(+v).toFixed(1);
      return JSON.stringify({ mode: play.mode, ride: play.ride?.name?.en || play.ride?.id, at: [play.me.x, play.me.y, play.me.z].map(f), yaw: Math.round(play.me.yaw * 57.3), v: f(play.me.speed ?? Math.hypot(play.me.vx || 0, play.me.vz || 0)), offer: play.offer?.id, body: document.body.className }); // prettier-ignore
    });
async function face(aim) {
  let d;
  for (let k = 0; k < 4; k++) {
    const q = await p.evaluate(async ([X, Z]) => {
      const play = window.B?.mods?.play?.play ?? (await import(new URL('js/play/index.js', document.baseURI).href)).play,
        c = window.B.E.camera.matrixWorld.elements,
        dx = X - play.me.x,
        dz = Z - play.me.z,
        off = Math.atan2(dx, -dz) - Math.atan2(-c[8], c[10]);
      return [Math.hypot(dx, dz), (Math.atan2(Math.sin(off), Math.cos(off)) * 180) / Math.PI];
    }, aim);
    d = q[0];
    if (Math.abs(q[1]) < 4 || d < 0.8) break;
    const px = Math.max(-150, Math.min(150, q[1] * 3)),
      [X, Y] = side ? [560, 120] : [280, 260];
    await one(`down 2 ${X - px / 2},${Y}`);
    await one(`move 2 ${X + px / 2},${Y}`);
    await one('up 2');
  }
  return d;
}
let shots = 0;
async function one(cmd) {
  const [what] = cmd.split(' '),
    rest = cmd.slice(what.length + 1);
  if (what === 'run') return (await go(+rest), state());
  // by the real clock, for the large map, whose own clock does not go with the other: press text=Map 6 = a tap, six seconds, and all stands still again
  if (what === 'press') {
    const [, on, sec_ = 3] = rest.match(/^(.*?)(?: ([\d.]+))?$/),
      point = /^[\d.]+,[\d.]+$/.test(on) && on.split(',').map(Number);
    await p.evaluate(() => ((window.TIMED = false), (window.BLIND = false)));
    if (point) await p.touchscreen.tap(...point);
    else {
      const r = await p.locator(on).locator('visible=true').first().boundingBox({ timeout: 5000 }).catch(() => null); // prettier-ignore
      if (r) await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      else said.push('NOT THERE: ' + on);
    }
    await p.waitForTimeout(sec_ * 1000);
    await p.screenshot({ path: `${S}/shots/${name}-${shots++}.png`, timeout: 120000 });
    await p.evaluate(() => ((window.TIMED = true), (window.PLAY = 0)));
    return `st-${shots - 1} ` + (await state());
  }
  // somebody closes the page and opens it again: what is kept is kept
  if (what === 'reload') return (await p.reload({ waitUntil: 'commit' }), await onShow(), state());
  // the phone is turned in the hand
  if (what === 'turn') {
    side = !side;
    await p.setViewportSize(devices[side ? 'iPhone 14 landscape' : 'iPhone 14'].viewport);
    return (await go(0.5), side ? 'on its side' : 'upright');
  }
  // a call comes in with the fingers on the glass, and lasts so many seconds: they are lifted unseen, and the page is hidden until it is over
  if (what === 'call') {
    const hide = (yes) => p.evaluate((yes) => { for (const [k, v] of [['hidden', yes], ['visibilityState', yes ? 'hidden' : 'visible']]) Object.defineProperty(document, k, { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); window.dispatchEvent(new Event(yes ? 'blur' : 'focus')); }, yes); // prettier-ignore
    if (Object.keys(fingers).length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    for (const k in fingers) delete fingers[k];
    await hide(true);
    await p.waitForTimeout(+rest * 1000);
    await hide(false);
    return (await go(0.1), state());
  }
  if (what === 'type') return (await p.keyboard.type(rest), 'typed');
  if (what === 'js') return JSON.stringify(await p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), rest));
  if (what === 'shot') {
    await go(+(process.env.DRAW || 0.17), 1); // DRAW seconds of pictures before it, five by default: each costs two seconds here
    const f = `${S}/shots/${name}-${shots++}.png`;
    await p.screenshot({ path: f, animations: 'allow', timeout: 120000 });
    return f + ' ' + rest + ' ' + (await state());
  }
  if (what === 'tap') {
    let at = /^[\d.]+,[\d.]+$/.test(rest) ? rest.split(',').map(Number) : null;
    if (!at) {
      const r = await p.locator(rest).first().boundingBox({ timeout: 4000 });
      if (!r) return 'NOT THERE: ' + rest;
      at = [r.x + r.width / 2, r.y + r.height / 2];
    }
    const hit = await p.evaluate(([X, Y]) => { const e = document.elementFromPoint(X, Y); return e && e.tagName + (e.id && '#' + e.id) + ' ' + (e.textContent || '').trim().slice(0, 30); }, at); // prettier-ignore
    // alone on the glass the browser itself makes the click of it
    if (!Object.keys(fingers).length) {
      await p.evaluate(() => ((window.BLIND = true), (window.PLAY = 1e9)));
      await p.touchscreen.tap(...at);
      await p.evaluate(() => (window.PLAY = 3));
      await go(0.1);
      return `at ${at.map(Math.round)} -> ${hit}`;
    }
    fingers[9] = at;
    await touch('touchStart');
    await go(0.1);
    await lift(9);
    await go(0.1);
    return `at ${at.map(Math.round)} -> ${hit}`;
  }
  if (what === 'down' || what === 'move') {
    const [id, q] = rest.split(' '),
      to = q.split(',').map(Number),
      from = fingers[id];
    if (what === 'down') return ((fingers[id] = to), await touch('touchStart'), await go(0.05), 'down');
    for (let k = 1; k <= 5; k++) {
      fingers[id] = [0, 1].map((i) => from[i] + ((to[i] - from[i]) * k) / 5);
      await touch('touchMove');
      await go(0.04);
    }
    return 'moved';
  }
  // the right thumb turns the picture until it looks there, as somebody would: swipe by swipe
  if (what === 'face') return face(rest.split(',').map(Number));
  // both thumbs: forward, and every half second a little correction. to X,Z METRES SECONDS
  if (what === 'to') {
    const [q, near = 1.5, most = 40] = rest.split(' '),
      aim = q.split(',').map(Number),
      [X, Y] = side ? [100, 250] : [88, 560];
    await one(`down 1 ${X},${Y}`);
    await one(`move 1 ${X},${Y - 36}`);
    let d = 0;
    for (let t = 0; t < +most; t += 0.5) {
      d = await face(aim);
      if (d < +near) break;
      await go(0.5);
    }
    await one('up 1');
    return `${d.toFixed(1)} m off, ` + (await state());
  }
  // at the wheel along the way that is shown: left thumb steers, right thumb on the pedals, off the gas for bends and for what stands ahead. drive SECONDS
  if (what === 'drive') {
    const [X, Y] = side ? [100, 250] : [88, 560],
      pad = async (w) => { const r = await p.locator(`.p-${w}`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, // prettier-ignore
      gas = await pad('gas');
    await one(`down 1 ${X},${Y}`);
    let held = false,
      least = 99;
    for (let t = 0; t < +rest; t += 0.2) {
      const q = await p.evaluate(async () => {
        const at = (f) => import(new URL(f, document.baseURI).href),
          { play } = await at('js/play/index.js'),
          { way } = await at('js/play/hud/way.js'),
          solid = await at('js/play/solid.js'),
          { me } = play,
          { toScene } = await at('js/land/frame.js'),
          // as it is drawn on the road: beside a median that is another place than on the map
          F = way.drawn?.length > 1 ? way.drawn.flatMap((p) => [p[0], p[1]]) : way.route?.line || [],
          G = way.route?.line || [0, 0],
          goal = toScene(...G.slice(-2)),
          L = Array.from({ length: F.length / 2 }, (_, i) => toScene(F[2 * i], F[2 * i + 1]));
        if (play.mode !== 'drive' || L.length < 2) return null;
        // the nearest stretch, then so many metres on from there
        let best = 1e9, on = 0, u = 0; // prettier-ignore
        for (let i = 0; i + 1 < L.length; i++) {
          const [ax, az] = L[i],
            dx = L[i + 1][0] - ax,
            dz = L[i + 1][1] - az, // prettier-ignore
            k = Math.max(0, Math.min(1, ((me.x - ax) * dx + (me.z - az) * dz) / (dx * dx + dz * dz || 1))),
            d = Math.hypot(ax + dx * k - me.x, az + dz * k - me.z);
          if (d < best) ((best = d), (on = i), (u = k));
        }
        const ahead = (m) => {
            for (let i = on, k = u; i + 1 < L.length; i++, k = 0) {
              const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) || 1e-6;
              if (m <= l * (1 - k)) return [0, 1].map((n) => L[i][n] + (L[i + 1][n] - L[i][n]) * (k + m / l));
              m -= l * (1 - k);
            }
            return L.at(-1);
          },
          off = (m) => { const [x, z] = ahead(m), a = Math.atan2(x - me.x, me.z - z) - me.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }, // prettier-ignore
          v = me.speed ?? Math.hypot(me.vx || 0, me.vz || 0),
          far = 5 + v * 1.3,
          y = me.y + 0.8,
          fx = Math.sin(me.yaw),
          fz = -Math.cos(me.yaw), // prettier-ignore
          free = far * solid.ray(me.x + fx * 2.4, y, me.z + fz * 2.4, me.x + fx * (2.4 + far), y, me.z + fz * (2.4 + far), 1.2);
        return {
          turn: off(6 + v * 0.7),
          bend: off(18 + v),
          v,
          free,
          far,
          end: Math.hypot(goal[0] - me.x, goal[1] - me.z),
        };
      });
      if (!q) break;
      least = q.end;
      const s = Math.max(-1, Math.min(1, q.turn * 2.2)),
        fast = Math.abs(q.bend) > 0.4 ? 6 : 11,
        go_ = q.free > q.far * 0.95 && q.v < fast,
        stop = (q.free < q.far * 0.6 && q.v > 1) || q.v > fast + 2;
      fingers[1] = [X + s * 50, Y];
      if (go_ && held !== 'gas') ((fingers[2] = gas), await touch('touchStart'), (held = 'gas'));
      else if (stop && held !== 'back')
        ((fingers[2] = await pad('back')), await touch(held ? 'touchMove' : 'touchStart'), (held = 'back'));
      else if (!go_ && !stop && held) (await lift(2), await touch('touchMove'), (held = false));
      else await touch('touchMove');
      await go(0.2);
      if (least < 12) break;
    }
    if (held) await one('up 2');
    await one('up 1');
    return `${least.toFixed(0)} m from the end of the way, ` + (await state());
  }
  // in the air, one thumb: to the first mark of the story, or to X,Z,Y. fly SECONDS [X,Z,Y]
  if (what === 'fly') {
    const [secs, aim] = rest.split(' '),
      [X, Y] = side ? [250, 200] : [180, 330];
    let d = 0;
    await one(`down 1 ${X},${Y}`);
    for (let t = 0; t < +secs; t += 0.25) {
      const q = await p.evaluate(async (aim) => {
        const at = (f) => import(new URL(f, document.baseURI).href),
          { play } = await at('js/play/index.js'),
          { hud } = await at('js/play/hud/index.js'),
          { toScene } = await at('js/land/frame.js'),
          S = window.B.mods.bird.state;
        if (play.mode !== 'fly') return null;
        const m = hud.story?.ui.marks?.[0],
          [x, z, y] = aim || (m ? [...toScene(m.E, m.N), m.y ?? S.p.y] : [S.p.x, S.p.z, S.p.y]),
          off = Math.atan2(-(x - S.p.x), -(z - S.p.z)) - S.yaw,
          d = Math.hypot(x - S.p.x, z - S.p.z);
        return { off: Math.atan2(Math.sin(off), Math.cos(off)), d, up: Math.atan2(y - S.p.y, d) - S.gam };
      }, aim?.split(',').map(Number)); // prettier-ignore
      if (!q) break;
      d = q.d;
      fingers[1] = [X - Math.max(-70, Math.min(70, q.off * 110)), Y - Math.max(-60, Math.min(60, q.up * 90))];
      await touch('touchMove');
      await go(0.25);
    }
    if (fingers[1]) await one('up 1');
    return `${d.toFixed(0)} m off, ` + (await state());
  }
  if (what === 'up') return (fingers[rest] && (await lift(rest)), await go(0.05), 'up');
  if (what === 'small')
    return p.evaluate(() => {
      const L = [...document.querySelectorAll('button,a,input,select,[role=button],[role=option]')]
          .map((e) => [e, e.getBoundingClientRect()])
          .filter(([e, r]) => {
            const m = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return r.width && m && (e === m || e.contains(m) || m.contains(e));
          }),
        n = (e) => (e.id ? '#' + e.id : (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24)),
        out = L.filter(([, r]) => Math.min(r.width, r.height) < 44).map(([e, r]) => `${n(e)} ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.x)},${Math.round(r.y)}`); // prettier-ignore
      const words = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && parseFloat(getComputedStyle(e).fontSize) < 12 && e.getBoundingClientRect().width && !e.closest('dialog:not([open])')).map((e) => `"${e.textContent.trim().slice(0, 24)}" ${getComputedStyle(e).fontSize}`); // prettier-ignore
      return `under 44: ${out.join(' | ')}\n  letters under 12: ${[...new Set(words)].slice(0, 30).join(' | ')}`;
    });
  return 'what is ' + what + '?';
}
http
  .createServer((q, r) => {
    let s = '';
    q.on('data', (d) => (s += d)).on('end', async () => {
      const out = [];
      for (const c of JSON.parse(s)) {
        if (c === 'quit') {
          r.end('bye\n');
          await b.close();
          Q.free();
          process.exit(0);
        }
        if (!c.startsWith('early')) await loaded;
        const t = Date.now();
        if (c === 'early') {
          const f = `${S}/shots/${name}-${shots++}.png`;
          await p.screenshot({ path: f, animations: 'allow', timeout: 120000 }).catch(() => {});
          out.push(f);
        } else
          out.push(
            `${c.slice(0, 60)}: ${await one(c).catch((e) => 'FAILED ' + e.message.split('\n')[0])} (${((Date.now() - t) / 1000).toFixed(1)}s)`,
          );
        out.push(...said.splice(0));
      }
      r.end(out.join('\n') + '\n');
    });
  })
  .listen(port, '127.0.0.1', () => console.log(sec(), 'listening on', port));
