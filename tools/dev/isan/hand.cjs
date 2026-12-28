// The game in a browser that stays open, played with real keys or real fingers: nothing here writes into play.input, it all goes through the page's own ears.
//   node tools/dev/isan/hand.cjs open [--phone] [--port 8821] [--w 960 --h 540]    in the background; says "up"
//   node tools/dev/isan/hand.cjs js "code" | shot out.png | stack | close          as in tools/dev/missions/live.cjs, whose robot is used below
//   ... wait SECONDS                 time goes on, nobody touches anything
//   ... keys "KeyW ShiftLeft" SECONDS     holds these keys that long. phone: stick X Y SECONDS (-1..1), press (.pad.use | word on a button) [SECONDS]
//   ... press KeyE [SECONDS]         one key, or on a phone one button of the glass, or what stands at "x,y"
//   ... story ID /abs/prefix [--every 6] [--real 400] [--from N] [--pick 1]    the robot looks, but its hands press the real keys or the real glass
const http = require('http'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { w: 960, h: 540, port: 8821 },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (k === '--full' || k === '--ui' || k === '--phone') o[k.slice(2)] = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else rest.push(k);
}
if (what !== 'open') {
  const q = http.request({ port: o.port, method: 'POST' }, (r) => {
    let s = '';
    r.on('data', (d) => (s += d));
    r.on('end', () => console.log(s));
  });
  q.on('error', (e) => console.log('no page open:', e.message));
  q.end(JSON.stringify({ what, rest, o }));
} else open();

async function open() {
  const { chromium, devices } = require('playwright'),
    t0 = Date.now(),
    said = [],
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    ctx = await b.newContext(
      o.phone ? { ...devices['iPhone 14'], deviceScaleFactor: 1.5 } : { viewport: { width: +o.w, height: +o.h } },
    ),
    p = await ctx.newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) said.push(m.type() + ' ' + m.text().replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1').slice(0, 500)); // prettier-ignore
  });
  await p.goto(
    `http://localhost:8800/isan/index.html?still&hud&n=1${o.full ? '' : '&lite'}${rest[0] ?? ''}&at=100.5123,13.7435,160,0,25`,
  );
  await p.waitForFunction(() => document.title === 'ready');
  await p.evaluate(async () => {
    const imp = (f) => import(new URL(f, document.baseURI).href),
      { play, walk, solid, camera } = await imp('js/play/index.js'),
      { updateMods } = await imp('js/mods.js'),
      { E, C, Tr } = B,
      hand = { move: [0, 0], look: [0, 0] },
      T = { t: 0, hand };
    Object.assign(window, { play, walk, solid, camera, T });
    // the robot says what it wants in T.hand; here that becomes keys, or thumbs on the glass
    const phone = matchMedia('(pointer: coarse)').matches,
      held = new Set(),
      cv = document.getElementById('c'),
      key = (code, on) => {
        if (held.has(code) === !!on) return;
        on ? held.add(code) : held.delete(code);
        cv.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true }));
      },
      finger = (at, type, id, x, y) =>
        at.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); // prettier-ignore
    let thumb = false;
    const pads = new Map(),
      pad = (name, on) => {
        const e = document.querySelector('.pad.' + name + ':not(.also)'),
          r = e?.getBoundingClientRect();
        if (on && !pads.has(name) && r?.width) {
          pads.set(name, [r.left + r.width / 2, r.top + r.height / 2, e.parentNode]);
          finger(e.parentNode, 'pointerdown', 40 + pads.size, ...pads.get(name));
          pads.get(name).push(40 + pads.size);
        } else if (!on && pads.has(name)) {
          const [x, y, box, id] = pads.get(name);
          finger(box, 'pointerup', id, x, y);
          pads.delete(name);
        }
      };
    T.robot = false; // while it plays
    let phase = 0,
      go = false,
      stop = false;
    T.press = (dt) => {
      if (!T.robot) return;
      phase = (phase + dt * 2.5) % 1;
      const H = hand,
        ride = play.mode !== 'foot',
        s = H.steer ?? H.move[0],
        gas = H.gas ?? Math.max(0, H.move[1]),
        back = H.back ?? Math.max(0, -H.move[1]);
      // a foot stays on a pedal for a while, it does not flutter
      go = gas > (go ? 0.02 : 0.15) && back < 0.1;
      stop = back > (stop ? 0.05 : 0.22);
      if (phone) {
        const x = ride ? s : H.move[0], y = ride && play.mode === 'drive' ? 0 : H.move[1], R = 58, X = 100, Y = innerHeight - 130; // prettier-ignore
        if (Math.hypot(x, y) > 0.05) {
          if (!thumb) finger(cv, 'pointerdown', 31, X, Y);
          thumb = true;
          finger(cv, 'pointermove', 31, X + x * R * 0.96, Y - y * R * (H.run ? 1.3 : 0.75));
        } else if (thumb) (finger(cv, 'pointerup', 31, X, Y), (thumb = false));
        pad('p-gas', ride && go);
        pad('p-back', ride && stop);
        pad('p-brake', ride && H.brake);
        pad('use', H.use);
      } else {
        // a key is down or it is not: half a turn of the wheel is a key held half of the time
        key('KeyD', s > 0.08 && s > phase * 0.6);
        key('KeyA', s < -0.08 && -s > phase * 0.6);
        key('KeyW', ride ? go : gas > 0.1);
        key('KeyS', ride ? stop : back > 0.1);
        key('ShiftLeft', H.run);
        key('Space', H.brake);
        key('KeyE', H.use);
      }
    };
    T.step = (dt) => {
      T.press(dt);
      updateMods(dt, E.camera.position);
      C.update(dt);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
      E.camera.updateMatrixWorld();
      T.t += dt;
    };
    T.run = async (sec, until = 'false', dt = 1 / 30) => {
      const f = new Function('return ' + until),
        n = Math.round(sec / dt);
      let k = 0;
      for (; k < n && !f(); k++) {
        T.step(dt);
        if (k % 6 === 5) await new Promise((r) => setTimeout(r, E.stat.want > 3 ? 20 : 0));
      }
      return k * dt;
    };
    T.draw = async (n = 5) => {
      for (let k = 0; k < 40 && (E.stat.want || !E.idle()); k++) {
        updateMods(0, E.camera.position);
        E.stream(E.camera.position, C.t);
        await new Promise((r) => setTimeout(r, 25));
      }
      for (let k = 0; k < Math.min(n, 3); k++) {
        updateMods(k ? 0 : 0.0001, E.camera.position);
        E.frame(k ? 0 : 0.016, C.t, C.d);
      }
      // the light through a row of doors goes out unless it is asked for before every picture
      for (let k = 3; k < n; k++) (updateMods(0, E.camera.position), E.frame(0, C.t, C.d));
      return { calls: E.stat.calls, tris: E.stat.tris };
    };
    await imp('tools/dev/missions/auto.js');
    window.story = B.mods.missions.story;
    // a still bakes the whole sky for every step of the clock, thirteen seconds each: here the hour jumps
    const { W } = await imp('js/play/missions/world.js');
    W.clock = (h) => E.setHour(h);
    document.body.classList.replace('clean', 'rest'); // as after a few seconds without a hand on the mouse
  });
  const js = (c) => p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), c),
    shot = async (f, n = 5) => {
      const c = await p.evaluate((n) => T.draw(n), +n);
      await p.screenshot({ path: f });
      return c;
    },
    say = () => p.evaluate(() => { const r = story.run, u = r?.ui; return r ? { i: r.i, do: r.step_?.do, over: r.over, goal: u.goal?.[1], line: u.line && `${u.line.who}: ${u.line.en}`, n: u.line?.n, ask: !!u.ask, wide: u.wide, title: !!u.title } : null; }); // prettier-ignore
  const DO = {
    js: ([c]) => js(c),
    shot: ([f, n]) => shot(f, n),
    run: ([s, u]) => p.evaluate(([s, u]) => T.run(s, u), [+s, u || 'false']),
    async story([id, pre], q) {
      const every = +(q.every ?? 6),
        out = [],
        end = Date.now() + 1000 * (q.real ?? 100);
      if (id !== '-') {
        await p.evaluate(({ id, pick, from }) => { if (id === 'bkk/sit') play.enter('fly', { auto: true, fresh: true }); if (T.plain) T.step = T.plain; T.shown = 0; T.robot = true; auto(from ? null : id, { pick }); if (from) { B.mods.bird.steer?.(); story.quit(); story.book.open = () => true; story.book.s.at = { id, i: from, v: {}, a: [], t: 0, r: 0 }; story.start(id); } }, { id, pick: +(q.pick ?? 0), from: +(q.from ?? 0) }); // prettier-ignore
        DO.k = 0;
      }
      for (;;) {
        // on to the next thing worth a picture
        const was = JSON.stringify(await say()).replace(/"goal.*?,/, '');
        await p.evaluate(
          async ([every]) => {
            const key = () => { const r = story.run, u = r?.ui; return [r?.i, u?.wide ? u.line?.n : 0, r?.over, !!u?.ask, !!u?.again].join(); }, k = key(); // prettier-ignore
            let t = 0;
            while (t < every && key() === k) t += await T.run(0.2);
            await T.run(1.1);
          },
          [every],
        );
        const s = await say(),
          f = `${pre}-${String(DO.k++).padStart(2, '0')}.png`;
        const c = await shot(f, q.n ?? 1);
        out.push(`${f.split('/').at(-1)} ${JSON.stringify(s)} ${play_(await js('return [play.mode, T.t.toFixed(1)]'))} ${c.calls} calls ${(c.tris / 1e6).toFixed(1)}M`); // prettier-ignore
        if (!s || s.over || (q.to && s.i > +q.to) || Date.now() > end) break;
      }
      out.push(...(await js('const l = AUTO.log.slice(T.shown); T.shown = AUTO.log.length; return l')));
      return out.join('\n');
    },
    wait: ([s]) => p.evaluate((s) => T.run(s), +s),
    async keys([k, s]) {
      for (const c of k.split(' ')) await p.keyboard.down(c);
      await p.evaluate((s) => T.run(s), +(s ?? 1));
      for (const c of k.split(' ')) await p.keyboard.up(c);
      return js('return [play.mode, walk.body.x.toFixed(1), walk.body.z.toFixed(1)]');
    },
    async stick([x, y, s]) {
      const c = await ctx.newCDPSession(p),
        X = 100,
        Y = p.viewportSize().height - 130,
        at = (type, ...t) => c.send('Input.dispatchTouchEvent', { type, touchPoints: t });
      await at('touchStart', { x: X, y: Y });
      await at('touchMove', { x: X + x * 58, y: Y - y * 58 });
      await p.evaluate((s) => T.run(s), +(s ?? 1));
      await at('touchEnd');
      await c.detach();
      return js('return [play.mode, walk.body.x.toFixed(1), walk.body.z.toFixed(1)]');
    },
    async press([k, s]) {
      const run = () => p.evaluate((s) => T.run(s), +(s ?? 0.3));
      if (/^\d+,\d+$/.test(k)) {
        const [x, y] = k.split(',').map(Number);
        await (o.phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
        await run();
      } else if (/^(Key|Digit|Arrow|Space|Enter|Escape|Shift|Tab)/.test(k)) {
        await p.keyboard.down(k);
        await p.evaluate(() => T.run(0.12));
        await p.keyboard.up(k);
        await run();
      } else {
        const e = p.locator(/^[.#]/.test(k) ? k : `button:visible:has-text("${k}")`).first(),
          r = await e.boundingBox({ timeout: 4000 });
        if (!r) return 'not there: ' + k;
        await (o.phone ? p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2) : p.mouse.click(r.x + r.width / 2, r.y + r.height / 2)); // prettier-ignore
        await run();
      }
      return say();
    },
    close: () => (setTimeout(() => b.close().then(() => process.exit(0)), 50), 'closed'),
  };
  const play_ = (v) => v.join(' ');
  // where the page is at this moment, for when it does not answer
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Debugger.enable');
  const stack = () =>
    new Promise((ok) => {
      const late = setTimeout(() => ok('nothing runs'), 8000);
      cdp.once('Debugger.paused', async (e) => {
        clearTimeout(late);
        const out = [];
        for (const f of e.callFrames.slice(0, 14))
          out.push(`${f.functionName || '-'} ${f.url.split('/missions/')[1] ?? ''}:${f.location.lineNumber + 1}`);
        const v = await cdp.send('Debugger.evaluateOnCallFrame', { callFrameId: e.callFrames[0].callFrameId, expression: 'JSON.stringify([...arguments]).slice(0,300)', silent: true }).catch(() => null); // prettier-ignore
        await cdp.send('Debugger.resume').catch(() => null);
        ok(out.join('\n') + '\n' + (v?.result?.value ?? ''));
      });
      cdp.send('Debugger.pause').catch(() => null);
    });
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        const { what, rest, o } = JSON.parse(s);
        if (what === 'stack') return void stack().then((v) => r.end(v)); // past the queue: the page may hang
        line = line.then(async () => {
          let v;
          try {
            v = await DO[what](rest, o);
            if (typeof v !== 'string') v = JSON.stringify(v) ?? '';
          } catch (e) {
            v = 'FAIL ' + e.message.slice(0, 900);
          }
          r.end(v + (said.length ? '\n!! ' + [...new Set(said.splice(0))].slice(0, 12).join('\n!! ') : ''));
        });
      });
    })
    .listen(+o.port, '127.0.0.1', () => console.log('up', ((Date.now() - t0) / 1000).toFixed(0) + 's'));
}
