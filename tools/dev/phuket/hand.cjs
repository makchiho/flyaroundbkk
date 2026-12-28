// The game in a page that stays open, played with real keys and touches; the clock goes on only while a command runs, so every second is a second of
// the game however slow the machine. Film strips instead of single pictures.
//   NODE_PATH=$(npm root -g) node tools/dev/phuket/hand.cjs open [--phone] [--port 8820] [--base http://localhost:8800/phuket/] ["&at=..."]   in the background; says "up"
//   hand.cjs go SECONDS [KeyW+ShiftLeft] [--film /abs/strip.jpg --every 1] [--until "expression"]    keys held for so long (game seconds)
//   hand.cjs press KeyE      hand.cjs type "words"      hand.cjs click "text on a button, a selector, or x,y"      hand.cjs mouse dx,dy SECONDS (looks round)
//   hand.cjs stick x,y SECONDS [--film ... --every ...]   the thumb on the phone's stick, -1..1, y up      hand.cjs tap x,y (css pixels)
//   hand.cjs js "code"       hand.cjs shot /abs/file.png      hand.cjs see     what stands on the screen, in words      hand.cjs close
const http = require('http'),
  { execFileSync } = require('child_process'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { port: 8820, base: 'http://localhost:8800/phuket/' },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (['--phone', '--lite'].includes(k)) o[k.slice(2)] = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else rest.push(k);
}
if (what === 'open') open();
else {
  const q = http.request({ port: o.port, method: 'POST' }, (r) => {
    let s = '';
    r.on('data', (d) => (s += d));
    r.on('end', () => console.log(s));
  });
  q.on('error', (e) => console.log('no page open:', e.message));
  q.end(JSON.stringify({ what, rest, o }));
}

async function open() {
  const { chromium, devices } = require('playwright'),
    t0 = Date.now(),
    said = [],
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    c = await b.newContext(
      o.phone ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 960, height: 540 } },
    ),
    p = await c.newPage(),
    cdp = await c.newCDPSession(p);
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) said.push(m.type() + ' ' + m.text().slice(0, 300)); // prettier-ignore
  });
  await p.goto(`${o.base}?still&hud&n=1${o.lite ? '&lite' : ''}${rest[0] ?? ''}`);
  await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
  await p.evaluate(async () => {
    const imp = (f) => import(new URL(f, document.baseURI).href),
      { play, walk, solid, camera } = await imp('js/play/index.js'),
      { updateMods } = await imp('js/mods.js'),
      { E, C, Tr } = B,
      T = { t: 0, ms: [] };
    Object.assign(window, { E, C, play, walk, solid, camera, T, story: B.mods.missions?.story });
    T.step = (dt) => {
      const t = performance.now();
      updateMods(dt, E.camera.position);
      C.update(dt);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
      E.camera.updateMatrixWorld();
      T.t += dt;
      T.ms.push(performance.now() - t);
    };
    T.run = async (sec, until, dt = 1 / 30) => {
      const f = until ? new Function('return ' + until) : () => false,
        n = Math.round(sec / dt);
      let k = 0;
      for (; k < n && !f(); k++) {
        T.step(dt);
        if (k % 4 === 3) await new Promise((r) => setTimeout(r, E.stat.want > 3 ? 30 : 0));
      }
      return k * dt;
    };
    T.wait = async (n = 60) => {
      for (let k = 0; k < n && (E.stat.want || !E.idle()); k++) {
        updateMods(0, E.camera.position);
        E.stream(E.camera.position, C.t);
        await new Promise((r) => setTimeout(r, 40));
      }
    };
    T.draw = (n = 2) => {
      for (let k = 0; k < n; k++) (updateMods(0, E.camera.position), E.frame(k ? 0 : 0.016, C.t, C.d));
      return { calls: E.stat.calls, tris: E.stat.tris };
    };
    const { W } = await imp('js/play/missions/world.js').catch(() => ({ W: {} }));
    const { list } = await imp('js/th/list.js'), { site } = await imp('js/th/site.js'), { toScene } = await imp('js/land/frame.js'); // prettier-ignore
    // to the gate of a place, as from the map; or to E, N
    T.to = (id, x, z, yaw, mode = 'foot') => {
      const q = list.find((q) => q.id === id), s = q && site(q), g = q?.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = q ? s.toCountry(x ?? g.x, z ?? g.z) : [x, z], [X, Z] = toScene(E, N); // prettier-ignore
      play.enter(mode, { x: X, z: Z, yaw: (((q?.yaw || 0) + (yaw ?? g.yaw ?? 0)) * Math.PI) / 180 });
    };
    T.spot = (id, x, z) => toScene(...(id === '-' ? [x, z] : site(list.find((q) => q.id === id)).toCountry(x, z)));
    T.road = async (id, x, z, by = 'car') => {
      const { desk } = await imp('js/play/hud/desk.js'),
        { toCountry, toScene: S } = await imp('js/land/frame.js'), // prettier-ignore
        [X, Z] = T.spot(id, x, z),
        r = await desk.route(toCountry(play.me.x, play.me.z), toCountry(X, Z), { by, heading: play.me.yaw }),
        out = [];
      if (!r) return null;
      const L = [];
      for (let i = 0; i < r.line.length - 2; i += 2) {
        const [a, b, c, d] = r.line.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 5)); // prettier-ignore
        for (let k = 0; k < n; k++) L.push(a + ((c - a) * k) / n, b + ((d - b) * k) / n);
      }
      L.push(...r.line.slice(-2));
      for (let i = 0; i < L.length; i += 2) {
        // on the left of the middle, as one drives here
        const j = Math.min(i, L.length - 4), l = Math.hypot(L[j + 2] - L[j], L[j + 3] - L[j + 1]) || 1, off = by === 'foot' ? 0 : (r.left ?? 1.8); // prettier-ignore
        out.push(S(L[i] - ((L[j + 3] - L[j + 1]) / l) * off, L[i + 1] + ((L[j + 2] - L[j]) / l) * off));
      }
      return out;
    };
    // somebody in front, nearer than one could stop
    T.full = () => {
      const m = play.me, v = Math.hypot(m.vx, m.vz), l = 4 + v * 0.9, s = Math.sin(m.yaw), c = -Math.cos(m.yaw); // prettier-ignore
      return play.mode === 'drive' && [-0.7, 0, 0.7].some((w) => solid.ray(m.x + s * 2.6 - c * w, m.y + 0.9, m.z + c * 2.6 + s * w, m.x + s * l - c * w, m.y + 0.9, m.z + c * l + s * w, 0) < 1); // prettier-ignore
    };
    T.pedals = () => {
      const at = (k) => { const b = document.querySelectorAll('.pads > *')[k]?.getBoundingClientRect(); return b?.width ? [b.x + b.width / 2, b.y + b.height / 2] : null; }; // prettier-ignore
      return play.ride ? { gas: at(0), back: at(1) } : {};
    };
    document.body.classList.replace('clean', 'rest');
    W.clock = (h) => E.setHour(h); // a still bakes the whole sky for every step of the clock: here the hour jumps
  });
  const js = (s) => p.evaluate((s) => (0, eval)(`(async()=>{${s}})()`), s),
    shot = async (f) => {
      await p.evaluate(() => T.draw());
      await p.screenshot({ path: f });
    };
  // plays on for so many seconds, with a picture every now and then on one strip
  let films = 0;
  const film = async (sec, q) => {
    const every = +(q.every ?? 1),
      F = [];
    let t = 0;
    if (!q.film) return 't ' + (await p.evaluate(([s, u]) => T.run(s, u), [sec, q.until || '']));
    for (;;) {
      const f = `/tmp/hand-${o.port}-${films++ % 90}.png`;
      await shot(f);
      F.push(f);
      if (t >= sec - 1e-3) break;
      const d = await p.evaluate(([s, u]) => T.run(s, u), [Math.min(every, sec - t), q.until || '']);
      t += d;
      if (d < every - 0.05 && t < sec - 0.05) t = sec;
    }
    const w = o.phone ? 260 : 480,
      n = o.phone ? 8 : 4;
    execFileSync('python3', [__dirname + '/../missions/sheet.py', q.film, Math.min(n, F.length), w, ...F]);
    return `${F.length} pictures`;
  };
  const state = () =>
    p.evaluate(() => {
      const r = story?.run, u = r?.ui, m = play.me || {}, seen = []; // prettier-ignore
      for (const e of document.querySelectorAll('body *')) {
        if (e.children.length && ![...e.childNodes].some((q) => q.nodeType === 3 && q.textContent.trim())) continue;
        const s = e.textContent.trim().replace(/\s+/g, ' ');
        if (!s || /^(SCRIPT|STYLE|TITLE)$/.test(e.tagName)) continue;
        const b = e.getBoundingClientRect();
        if (!b.width || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
        let q = e, k = 1; // prettier-ignore
        for (; q && q !== document.body; q = q.parentElement) {
          const c = getComputedStyle(q);
          k *= +c.opacity;
          if (c.visibility === 'hidden' || c.display === 'none') k = 0;
        }
        if (k > 0.3) seen.push(`${Math.round(b.x)},${Math.round(b.y)} ${s.slice(0, 90)}`);
      }
      const ms = T.ms.splice(0).sort((a, b) => a - b), at = (q) => ms[Math.floor(ms.length * q)]?.toFixed(1); // prettier-ignore
      return { mode: play.mode, at: [m.E, m.N, m.y].map((v) => v?.toFixed?.(1)), t: T.t.toFixed(1), step: r && [r.i, r.step_?.do, r.over], ms: [at(0.5), at(0.99), ms.at(-1)?.toFixed(0)], seen }; // prettier-ignore
    });
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 1]) => ({ x, y, id })) }); // prettier-ignore
  const DO = {
    js: ([s]) => js(s),
    see: state,
    shot: ([f]) => shot(f).then(() => 'ok'),
    wait: () => p.evaluate(() => T.wait(200)).then(() => 'ok'),
    async go([sec, keys = ''], q) {
      const K = keys.split('+').filter(Boolean);
      for (const k of K) await p.keyboard.down(k);
      const v = await film(+sec, q);
      for (const k of K) await p.keyboard.up(k);
      return v;
    },
    async press([k]) {
      await p.keyboard.down(k);
      await p.evaluate(() => T.run(0.12));
      await p.keyboard.up(k);
      await p.evaluate(() => T.run(0.12));
      return 'ok';
    },
    type: async ([s]) => (await p.keyboard.type(s, { delay: 20 }), await p.evaluate(() => T.run(1)), 'ok'),
    async click([s]) {
      if (/^[\d.]+,[\d.]+$/.test(s)) {
        if (o.phone) return DO.tap([s]);
        await p.mouse.click(...s.split(',').map(Number));
        return (await p.evaluate(() => T.run(0.2)), 'ok');
      }
      const q = /^[#.\[]/.test(s) ? p.locator(s).first() : p.getByText(s, { exact: false }).locator('visible=true').first(),
        r = await q.boundingBox({ timeout: 5000 });
      if (!r) return 'not there';
      return o.phone ? DO.tap([`${r.x + r.width / 2},${r.y + r.height / 2}`]) : (await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2), await p.evaluate(() => T.run(0.2)), 'ok'); // prettier-ignore
    },
    async tap([xy, hold = 0.1]) {
      const [x, y] = xy.split(',').map(Number);
      await touch('touchStart', [[x, y]]);
      await p.evaluate((s) => T.run(s), +hold);
      await touch('touchEnd', []);
      await p.evaluate(() => T.run(0.15));
      return 'ok';
    },
    async mouse([d, sec = 0.5]) {
      const [x, y] = d.split(',').map(Number),
        n = 8;
      await p.mouse.move(480, 270);
      await p.mouse.down();
      for (let i = 1; i <= n; i++)
        (await p.mouse.move(480 + (x * i) / n, 270 + (y * i) / n), await p.evaluate((s) => T.run(s), sec / n));
      await p.mouse.up();
      return 'ok';
    },
    // thumbs: "x,y" for the stick and, with --also "x,y;x,y" in css pixels, other fingers held down meanwhile
    async stick([d, sec], q) {
      const [x, y] = d.split(',').map(Number),
        [X, Y] = (q.from || '110,689').split(',').map(Number),
        more = (q.also || '').split(';').filter(Boolean).map((s, i) => [...s.split(',').map(Number), i + 2]); // prettier-ignore
      await touch('touchStart', [[X, Y, 1], ...more]);
      for (let i = 1; i <= 4; i++) await touch('touchMove', [[X + (x * 60 * i) / 4, Y - (y * 60 * i) / 4, 1], ...more]);
      const v = await film(+sec, q);
      await touch('touchEnd', []);
      return v;
    },
    // a finger drawn over the glass, to look round
    async swipe([d, sec = 0.4], q) {
      const [x, y] = d.split(',').map(Number),
        [X, Y] = (q.from || '290,380').split(',').map(Number);
      await touch('touchStart', [[X, Y]]);
      for (let i = 1; i <= 8; i++)
        (await touch('touchMove', [[X + (x * i) / 8, Y + (y * i) / 8]]), await p.evaluate((s) => T.run(s), sec / 8));
      await touch('touchEnd', []);
      return 'ok';
    },
    // to a point of a place ("id" x,z) on foot or at the wheel, by the keys or the stick alone: hand.cjs to phuket-airport 0,31 [--fast] [--max 40] [--film ...]
    async to([id, ...xz], q) {
      const pts = await p.evaluate(([id, xz]) => xz.map((q) => T.spot(id, ...q.split(',').map(Number))), [id, xz]);
      return DO.path([pts], q);
    },
    // along the streets to that point, as the line on the road leads: hand.cjs road patong 0,20 --kmh 70
    async road([id, xz], q) {
      const pts = await p.evaluate(([id, xz]) => T.road(id, ...xz.split(',').map(Number)), [id, xz]);
      return pts ? DO.path([pts], q) : 'no way there';
    },
    // to the mark of the story, the way the game shows it: hand.cjs mark [--max 120] [--film ...]
    async mark(_, q) {
      const pts = await p.evaluate(async () => {
        const { W } = await import(new URL('js/play/missions/world.js', document.baseURI).href), { story } = await import(new URL('js/play/missions/index.js', document.baseURI).href), s = story.run?.step_, to = s && W.at(s.to ?? s.at); // prettier-ignore
        if (story.run?.m?.way) return story.run.m.way.map(([E, N]) => T.spot('-', E, N));
        if (to && play.ride?.S?.water || to?.kind === 'water') return [T.spot('-', to.E, to.N)]; // prettier-ignore
        return to ? ((await T.road('-', to.E, to.N, play.mode === 'foot' ? 'foot' : 'car')) ?? [T.spot('-', to.E, to.N)]) : null;
      });
      return pts ? DO.path([pts], q) : 'no mark';
    },
    async path([pts], q) {
      const F = [],
        every = +(q.every ?? 2),
        t0 = await p.evaluate(() => T.t),
        on = new Set(),
        log = [];
      let next = 0, i = 0, was = null, still = 0, end = 'time is up', back = 0, slow = 0, swerve = 0, over = 0; // prettier-ignore
      const keys = async (want) => {
        for (const k of [...on]) if (!want.includes(k)) (on.delete(k), await p.keyboard.up(k));
        for (const k of want) if (!on.has(k)) (on.add(k), await p.keyboard.down(k));
      };
      let down = false,
        pedal = null;
      for (;;) {
        const s = await p.evaluate(() => ({ t: T.t, mode: play.mode, x: play.me.x, z: play.me.z, yaw: play.me.yaw, v: Math.hypot(play.me.vx, play.me.vz), full: T.full() })), // prettier-ignore
          t = s.t - t0;
        if (q.film && t >= next) {
          const f = `/tmp/hand-${o.port}-p${F.length}.png`;
          (await shot(f), F.push(f), (next += every));
        }
        const wheel = s.mode !== 'foot',
          ahead = wheel ? Math.max(9, s.v * 0.75) : 1.2;
        while (i < pts.length - 1 && Math.hypot(pts[i][0] - s.x, pts[i][1] - s.z) < ahead) i++;
        const d = Math.hypot(pts[i][0] - s.x, pts[i][1] - s.z);
        if (i === pts.length - 1 && d < (wheel ? 12 : 0.9)) { end = 'there'; break; } // prettier-ignore
        if (t > +(q.max ?? 40)) break;
        const to = Math.atan2(pts[i][0] - s.x + swerve * Math.cos(s.yaw), -(pts[i][1] - s.z + swerve * Math.sin(s.yaw)));
        let off = Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw));
        // how sharp it bends within the next few seconds: whoever drives sees that
        let bend = 0;
        for (let k = i, l = 0; wheel && k < pts.length - 2 && l < s.v * 2.4; k++) {
          const [a, b, c] = [pts[k], pts[k + 1], pts[k + 2]], u = Math.atan2(b[0] - a[0], b[1] - a[1]), w = Math.atan2(c[0] - b[0], c[1] - b[1]); // prettier-ignore
          ((bend += Math.abs(Math.atan2(Math.sin(w - u), Math.cos(w - u)))), (l += Math.hypot(b[0] - a[0], b[1] - a[1])));
        }
        const most = Math.min(+(q.kmh ?? 60) / 3.6, q.wild ? 99 : Math.max(5, 26 / (1 + bend * 1.6))),
          free = s.v < most ? 1 : s.v > most * 1.25 ? -1 : 0;
        if (wheel) still = s.v < 0.7 ? still + 0.1 : 0;
        else still = was && Math.hypot(was[0] - s.x, was[1] - s.z) < 0.03 ? still + 0.1 : 0;
        was = [s.x, s.z];
        if (still > (wheel ? 12 : 4)) { end = 'stuck'; break; } // prettier-ignore
        // caught: back a little with the wheel the other way, as anybody would; behind a slow one: past it on the right
        if (wheel && still > 1.6 && !back) back = 1.6;
        if (back) back = Math.max(0, back - 0.1);
        slow = wheel && s.v < 2 ? slow + 0.1 : 0;
        if (slow > 6) ((swerve = 3.2), (over = 3));
        if ((over -= 0.1) < 0) swerve = 0;
        const gas = back ? -1 : s.full && !swerve && !q.wild ? (s.v > 1 ? -1 : 0) : free;
        if (s.full && !swerve) still = 0;
        if (back) off = -off;
        if (o.phone) {
          if (!wheel) await p.evaluate((y) => (camera.view.yaw = y), to);
          const g = wheel ? await p.evaluate(() => T.pedals()) : {},
            foot = gas > 0 ? g.gas : gas < 0 ? g.back : null, // the other thumb
            S = [110 + (wheel ? Math.max(-1, Math.min(1, off * 2)) * 58 : 0), wheel ? 689 : 631, 1];
          if (!down) await touch('touchStart', [[110, 689, 1]]);
          down = true;
          if (foot + '' !== pedal + '') {
            if (pedal) await touch('touchEnd', [S]);
            if (foot) await touch('touchStart', [S, [...foot, 2]]);
            pedal = foot;
          }
          await touch('touchMove', pedal ? [S, [...pedal, 2]] : [S]);
        } else if (!wheel) (await p.evaluate((y) => (camera.view.yaw = y), to), await keys(q.fast ? ['KeyW', 'ShiftLeft'] : ['KeyW']));
        else await keys([gas > 0 ? 'KeyW' : gas < 0 ? 'KeyS' : '', off > 0.05 ? 'KeyD' : off < -0.05 ? 'KeyA' : ''].filter(Boolean)); // prettier-ignore
        await p.evaluate(() => T.run(0.1));
        if (wheel && Math.round(t * 10) % 50 === 0) log.push(`${t.toFixed(0)}s ${(s.v * 3.6).toFixed(0)}`);
      }
      await keys([]);
      if (down) await touch('touchEnd', []);
      if (q.film && F.length) {
        const n = o.phone ? 8 : 4;
        execFileSync('python3', [__dirname + '/../missions/sheet.py', q.film, Math.min(n, F.length), o.phone ? 260 : 480, ...F]);
      }
      return `${end} after ${((await p.evaluate(() => T.t)) - t0).toFixed(1)} s, ${F.length} pictures, point ${i} of ${pts.length} ${log.join(' ')}`;
    },
    close: () => (setTimeout(() => b.close().then(() => process.exit(0)), 50), 'closed'),
  };
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        const { what, rest, o: q } = JSON.parse(s);
        line = line.then(async () => {
          let v;
          try {
            v = await DO[what](rest, q);
            if (typeof v !== 'string') v = JSON.stringify(v, null, 1) ?? '';
          } catch (e) {
            v = 'FAIL ' + e.message.slice(0, 900);
          }
          r.end(v + (said.length ? '\n!! ' + [...new Set(said.splice(0))].slice(0, 12).join('\n!! ') : ''));
        });
      });
    })
    .listen(+o.port, '127.0.0.1', () => console.log('up', ((Date.now() - t0) / 1000).toFixed(0) + 's'));
}
