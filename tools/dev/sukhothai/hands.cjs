// The game in a browser that stays open, played with real keys, mouse and touches; the clock of the game goes in fixed steps, so a slow machine sees what a quick one sees.
//   node tools/dev/sukhothai/hands.cjs open [--phone] [--port 8820] [--at lon,lat,up,yaw,pitch] ["&w=rain"]      in the background; says "up"
//   ... js "code"                as in tools/dev/missions/live.cjs, also: shot, stack, close, run, say (what the story shows)
//   ... play /abs/prefix "script" [--every 0]      steps split by ';', a picture after every `shot` and, with --every, every so many seconds of the game:
//        KeyW+ShiftLeft 2.5      holds real keys for 2.5 s of the game        KeyE       presses once        wait 3
//        tap 300,200             a finger         load       until what is near has come
//                                            hold 100,300>100,250 3 [& 700,300]     a thumb that is laid down, drawn on, and held; & a second finger
//        to mark 60 45           runs or drives there with real keys, at most 60 s, at most 45 km/h; or to E,N
//   ... reload               the page anew; the story goes on where the book kept it
//        cook                    hits every arrow of a cooking step
//        mouse 200,-30           turns the view        click 300,200         shot
//   ... robot story/id /abs/prefix [--every 4] [--from 3] [--real 400]      the robot of missions/auto.js plays it on from here; `robot -` goes on, `robot off` gives the hands back
const http = require('http'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { w: 768, h: 432, port: 8820 },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (['--full', '--phone'].includes(k)) o[k.slice(2)] = 1;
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
      o.phone
        ? {
            ...devices['iPhone 14 landscape'],
            defaultBrowserType: undefined,
            deviceScaleFactor: 1.5,
            ...(o.upright ? { viewport: { width: 390, height: 664 } } : {}),
          }
        : { viewport: { width: +o.w, height: +o.h } },
    ),
    p = await ctx.newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) said.push(m.type() + ' ' + m.text().replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1').slice(0, 500)); // prettier-ignore
  });
  const boot = async () => {
    await p.goto(
      `http://localhost:8800/missions/index.html?still&hud&n=1${o.full ? '' : '&lite'}${rest[0] ?? ''}&at=${o.at ?? '100.5123,13.7435,160,0,25'}`,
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
      T.real = play.read;
      T.robot = () => {
        const i = play.input;
        for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
        i.move = [...hand.move];
        i.look = [...hand.look];
        i.steer = hand.steer ?? hand.move[0];
        i.gas = hand.gas ?? Math.max(0, hand.move[1]);
        i.back = hand.back ?? Math.max(0, -hand.move[1]);
        i.kind = 'keys';
      };
      T.hands = (robot) => {
        play.read = robot ? T.robot : T.real;
        if (!robot && T.plain) T.step = T.plain;
      };
      T.step = (dt) => {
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
  };
  await boot();
  const js = (c) => p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), c),
    shot = async (f, n = 5) => {
      const c = await p.evaluate((n) => T.draw(n), +n);
      await p.screenshot({ path: f });
      return c;
    },
    say = () => p.evaluate(() => { const r = story.run, u = r?.ui; return r ? { i: r.i, do: r.step_?.do, over: r.over, goal: u.goal?.[1], line: u.line && `${u.line.who}: ${u.line.en}`, n: u.line?.n, ask: !!u.ask, wide: u.wide, title: !!u.title } : null; }); // prettier-ignore
  const DO = {
    // the page anew, with all that it has kept; then goes on with the story that was running, as the button of the start screen does
    reload: async () => (
      await boot(),
      js(
        "const { at } = story.book.s; play.enter('fly', { auto: true, fresh: true }); await T.run(0.3); if (at) story.start(at.id); await T.run(0.3); return at",
      )
    ),
    js: ([c]) => js(c),
    shot: ([f, n]) => shot(f, n),
    run: ([s, u]) => p.evaluate(([s, u]) => T.run(s, u), [+s, u || 'false']),
    async robot([id, pre], q) {
      if (id === 'off') return js('T.hands(false)');
      await js('T.hands(true)');
      const every = +(q.every ?? 6),
        out = [],
        end = Date.now() + 1000 * (q.real ?? 100);
      DO.k ??= 0;
      if (id !== '-') {
        await p.evaluate(({ id, pick, from }) => { if (id === 'bkk/sit') play.enter('fly', { auto: true, fresh: true }); if (T.plain) T.step = T.plain; T.shown = 0; auto(from ? null : id, { pick }); if (from) { B.mods.bird.steer?.(); story.quit(); story.book.open = () => true; story.book.s.at = { id, i: from, v: {}, a: [], t: 0, r: 0 }; story.start(id); } }, { id, pick: +(q.pick ?? 0), from: +(q.from ?? 0) }); // prettier-ignore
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
    say: async () => say(),
    async play([pre, script], q) {
      const out = [], every = +(q.every ?? 0), n = +(q.n ?? 1); // prettier-ignore
      let since = 0;
      DO.k = q.k ? +q.k : (DO.k ?? 0);
      const pic = async () => {
        const f = `${pre}-${String(DO.k++).padStart(2, '0')}.png`, c = await shot(f, n); // prettier-ignore
        const w = await js(
          "const r = story.run, me = play.body ?? {}; return [play.mode, T.t.toFixed(1), play.offer?.id ?? '-', document.querySelector('#hud')?.innerText.replace(/\\s+/g, ' ').slice(0, 260)]",
        );
        out.push(`${f.split('/').at(-1)} ${w.join(' | ')} ${c.calls} calls ${(c.tris / 1e6).toFixed(2)}M`);
        since = 0;
      };
      const pass = async (sec) => {
        for (let left = sec; left > 1e-6;) {
          const s = every ? Math.min(left, every - since) : left;
          await p.evaluate((s) => T.run(s), s);
          ((left -= s), (since += s));
          if (every && since >= every - 1e-6) await pic();
        }
      };
      const at = (s) => { const [x, y] = s.split(',').map(Number); return { x, y }; }; // prettier-ignore
      for (const st of script
        .split(';')
        .map((q) => q.trim())
        .filter(Boolean)) {
        const w = st.split(/\s+/);
        if (w[0] === 'shot') await pic();
        else if (w[0] === 'wait') await pass(+w[1]);
        else if (w[0] === 'load')
          await p.evaluate(async () => { for (let k = 0; k < 400 && (k < 5 || B.E.stat.want || !B.E.idle() || /Landing|Loading/.test(document.querySelector('#hud')?.innerText ?? '')); k++) (T.step(0.001), await new Promise((r) => setTimeout(r, 60))); }); // prettier-ignore
        else if (w[0] === 'tap') { const { x, y } = at(w[1]); await p.touchscreen.tap(x, y); await pass(0.2); } // prettier-ignore
        else if (w[0] === 'click') { const { x, y } = at(w[1]); await p.mouse.click(x, y); await pass(0.2); } // prettier-ignore
        else if (w[0] === 'mouse') { const { x, y } = at(w[1]); await p.mouse.move(384, 200); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(384 + (x * i) / 10, 200 + (y * i) / 10); await pass(0.1); await p.mouse.up(); } // prettier-ignore
        else if (w[0] === 'to') {
          // real keys towards the mark (or a place E,N) as somebody presses them who looks up five times a second; along the drawn way if there is one
          const goal = w[1] === 'mark' ? null : w[1].split(',').map(Number), fast = +(w[3] ?? 45), held = new Set(); // prettier-ignore
          let slow = 0;
          for (let t = 0; t < +(w[2] ?? 60); t += 0.2) {
            const q = await p.evaluate(async ([goal]) => {
              const r = story.run, W = r?.W ?? (await import(new URL('js/play/missions/world.js', document.baseURI).href)).W, me = W.me, m = goal ? { E: goal[0], N: goal[1], r: 3 } : r?.ui.marks[0];
              if (!m || (r?.ui.wide && !goal)) return null;
              const G = (await import(new URL('js/play/hud/way.js', document.baseURI).href)).way, L = !goal && G?.route?.line;
              let bend = 0, to = [m.E, m.N], end = Math.hypot(m.E - me.E, m.N - me.N);
              if (L && end > 20 && G.goal && Math.hypot(G.goal.E - m.E, G.goal.N - m.N) < 60) {
                let best = 1e9, at = 0, f = 0;
                for (let i = 0; i + 3 < L.length; i += 2) { const e = L[i + 2] - L[i], n = L[i + 3] - L[i + 1], k = Math.max(0, Math.min(1, ((me.E - L[i]) * e + (me.N - L[i + 1]) * n) / (e * e + n * n || 1))), d = Math.hypot(L[i] + e * k - me.E, L[i + 1] + n * k - me.N); if (d < best) ((best = d), (at = i), (f = k)); }
                const dir = (i) => Math.atan2(L[i + 2] - L[i], L[i + 3] - L[i + 1]); for (let i = at + 2, s = Math.hypot(L[at + 2] - me.E, L[at + 3] - me.N); i + 3 < L.length && s < 6 + me.v * 2.2; i += 2) { bend = Math.max(bend, Math.abs(Math.sin((dir(i) - dir(at)) / 2)) * 2); s += Math.hypot(L[i + 2] - L[i], L[i + 3] - L[i + 1]); }
                let on = play.mode === 'foot' ? 3 : 5 + me.v * 0.6;
                for (; at + 3 < L.length; at += 2, f = 0) { const e = L[at + 2] - L[at], n = L[at + 3] - L[at + 1], l = Math.hypot(e, n) || 1; if (l * (1 - f) >= on || at + 5 >= L.length) { const k = Math.min(1, f + on / l), off = play.mode === 'foot' ? 0 : 1.6; to = [L[at] + e * k - (n / l) * off, L[at + 1] + n * k + (e / l) * off]; break; } on -= l * (1 - f); }
              }
              const a = Math.atan2(to[0] - me.E, to[1] - me.N), turn = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI));
              return { d: end, r: m.r ?? 3, off: turn(a - (play.mode === 'foot' ? camera.view.yaw : me.yaw)), v: me.v, bend, mode: play.mode, i: r?.i };
            }, [goal]);
            if (!q || q.d < (goal ? 3 : Math.max(1, q.r * 0.5))) break;
            const K = new Set();
            if (q.mode === 'foot') {
              if (Math.abs(q.off) < 1.2) K.add('KeyW');
              if (Math.abs(q.off) > 1.9) K.add('KeyS');
              if (q.off > 0.4 && q.off < 2.75) K.add('KeyD');
              if (q.off < -0.4 && q.off > -2.75) K.add('KeyA');
              if (q.d > 6) K.add('ShiftLeft');
            } else {
              const most = Math.min(fast / 3.6, q.bend > 0.9 ? 5 : q.bend > 0.4 ? 8 : 99, Math.abs(q.off) > 0.6 ? 4 : Math.abs(q.off) > 0.3 ? 7 : 99, 3 + q.d * 0.35);
              slow = q.v < 0.4 ? slow + 0.2 : 0;
              if (slow > 3) { K.add('KeyS'); K.add(q.off > 0 ? 'KeyA' : 'KeyD'); if (slow > 5) slow = 0; } // prettier-ignore
              else { if (q.v < most) K.add('KeyW'); else if (q.v > most + 2) K.add('KeyS'); if (q.off > 0.07) K.add('KeyD'); if (q.off < -0.07) K.add('KeyA'); } // prettier-ignore
            }
            for (const k of held) if (!K.has(k)) (await p.keyboard.up(k), held.delete(k));
            for (const k of K) if (!held.has(k)) (await p.keyboard.down(k), held.add(k));
            await pass(0.2);
          }
          for (const k of held) await p.keyboard.up(k);
          await pass(0.05);
        } else if (w[0] === 'cook') {
          // every arrow as it meets the ring: keys, or the stick and the button on a phone
          const way = { left: [-45, 0], right: [45, 0], up: [0, -45] }, key = { left: 'KeyA', right: 'KeyD', up: 'KeyW', use: 'KeyE' }; // prettier-ignore
          const stick = (type, x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 100 + x, y: 235 + y }] }); // prettier-ignore
          for (let i = 0; i < 400; i++) {
            const q = await js("const r = story.run, n = r?.m.notes?.find((n) => n.hit === null && n.at > r.t - 0.1); return r?.step_?.do === 'cook' ? (n ? [n.key, n.at - r.t] : ['', 9]) : null");
            if (!q) break;
            if (q[1] > 0.04) { await pass(Math.min(0.2, q[1] - 0.02)); continue; } // prettier-ignore
            if (!o.phone) { await p.keyboard.down(key[q[0]]); await pass(0.05); await p.keyboard.up(key[q[0]]); } // prettier-ignore
            else if (q[0] === 'use') {
              const b = await js("const b = [...document.querySelectorAll('#hud button')].find((b) => /Off the fire/.test(b.innerText)); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]");
              if (b) await p.touchscreen.tap(b[0], b[1]);
              else out.push('no button');
              await pass(0.1);
            } else { await stick('touchStart'); await stick('touchMove', ...way[q[0]]); await pass(0.05); await stick('touchEnd'); await pass(0.05); } // prettier-ignore
          }
        } else if (w[0] === 'hold') {
          const [a, c] = st.slice(5).split('&').map((q) => q.trim()), of = a.split(/\s+/), F = [of[0], ...(c ? [c] : [])].map((q, id) => ({ from: at(q.split('>')[0]), to: at(q.split('>').at(-1)), id })); // prettier-ignore
          const send = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : F.map(({ from, to, id }) => ({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, id })) }); // prettier-ignore
          await send('touchStart', 0);
          for (let i = 1; i <= 5; i++) await send('touchMove', i / 5);
          await pass(+(of[1] ?? 1));
          await send('touchEnd');
          await pass(0.1);
        } else {
          const K = w[0].split('+');
          for (const k of K) await p.keyboard.down(k);
          await pass(+(w[1] ?? 0.1));
          for (const k of K) await p.keyboard.up(k);
          await pass(0.05);
        }
      }
      return out.join('\n');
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
