// The game played with real keys, a real mouse and real touches, in game time instead of the slow time of this machine. The page stays open.
//   node tools/dev/chiangmai/hands.cjs open [--phone] [--port 8821] [--at lon,lat,h,yaw,pitch] ["&w=rain"]   in the background; says "up"
//   ... js "code"                       runs it in the page (async; B, E, play, solid, camera, story, T in reach)
//   ... shot /abs/out.jpg               a picture as the player sees it
//   ... keys "KeyW ShiftLeft" SECONDS [/abs/prefix --every 1]   holds the keys that long in game time, with pictures on the way
//   ... thumbs "x,y gas run" SECONDS    the same on glass: the stick (-1..1), and buttons by their name
//   ... tap "words"                     a finger or the mouse on the button that shows these words (or a CSS selector)
//   ... follow SECONDS "until" [/abs/prefix --every 2]   the robot decides where to, the keys or thumbs go down for real; until: an expression
//   ... film SECONDS /abs/prefix [--every 1] ["until"]   nobody touches anything; a picture every so many game seconds
//   ... story ID /abs/prefix [--every 8] [--dense 1.5] [--from STEP] [--to STEP] [--pick n] [--most SECONDS]   all of a story like that: dense in the scenes
//   ... walk ID "x,z[,y] x,z ..." /abs/prefix [--every 3] [--run 1]   jumps to the first mark, in the metres of place ID, and walks to the others with real
//         keys or a thumb; says what held it up for three seconds, and where it stood at each mark ("-": from where one is)
//   ... close
let clock = 9, // seconds played, and when use was pressed last: nobody presses it ten times a second
  used = 0;
const http = require('http'),
  path = require('path'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { port: 8821 },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (k === '--phone' || k === '--full') o[k.slice(2)] = 1;
  else if (/^--[a-z]/.test(k)) o[k.slice(2)] = a.shift();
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
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await b.newContext(o.phone ? { ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 } }), // prettier-ignore
    p = await c.newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|WebGL-/.test(m.text()) && said.push(m.type() + ' ' + m.text().slice(0, 300))); // prettier-ignore
  const early = setInterval(() => said.length && console.log([...new Set(said)].join('\n')), 20000);
  await p.goto(`http://localhost:8800/${o.dir || 'chiangmai'}/index.html?still&hud&n=1${o.full ? '' : '&lite'}${rest[0] ?? ''}&at=${o.at || '100.5123,13.7435,160,0,25'}`); // prettier-ignore
  await p.waitForFunction(() => document.title === 'ready');
  clearInterval(early);
  await p.evaluate(async () => {
    const imp = (f) => import(new URL(f, document.baseURI).href),
      { play, walk, solid, camera } = await imp('js/play/index.js'),
      { hands } = await imp('js/play/input.js'),
      { updateMods } = await imp('js/mods.js'),
      { E, C, Tr } = B,
      T = { t: 0, hand: { move: [0, 0], look: [0, 0] } };
    Object.assign(window, { play, walk, solid, camera, hands, T, E });
    T.step = (dt) => {
      updateMods(dt, E.camera.position);
      C.update(dt);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
      E.camera.updateMatrixWorld();
      T.t += dt;
    };
    T.n = 0;
    T.run = async (sec, until = 'false', dt = 1 / 30) => {
      const f = new Function('return ' + until),
        n = Math.max(1, Math.round(sec / dt));
      let k = 0;
      for (; k < n && !f(); k++) {
        T.step(dt);
        if (k % 6 === 5) await new Promise((r) => setTimeout(r, E.stat.want > 3 ? 20 : 0));
        // nothing is drawn between two pictures; what goes to the card would lie there by the gigabyte, and the browser dies of it
        if (++T.n % 45 === 0) (E.frame(0, C.t, C.d), E.renderer.getContext().finish());
      }
      return k * dt;
    };
    T.draw = async () => {
      for (let k = 0; k < 24 && (E.stat.want || !E.idle()); k++) {
        updateMods(0, E.camera.position);
        E.stream(E.camera.position, C.t);
        await new Promise((r) => setTimeout(r, 25));
      }
      for (let k = 0; k < 2; k++) (updateMods(k ? 0 : 0.0001, E.camera.position), E.frame(k ? 0 : 0.016, C.t, C.d));
    };
    await imp('tools/dev/missions/auto.js');
    window.story = B.mods.missions.story;
    const { W } = await imp('js/play/missions/world.js');
    window.W = W;
    W.clock = (h) => E.setHour(h);
    document.body.classList.replace('clean', 'rest');
  });
  const js = (s) => p.evaluate((s) => (0, eval)(`(async()=>{${s}})()`), s),
    cdp = await c.newCDPSession(p),
    shot = async (f) => {
      await p.evaluate(() => T.draw());
      await p.screenshot({ path: f, ...(f.endsWith('jpg') ? { type: 'jpeg', quality: 80 } : {}) });
    };
  // ---- what is held down, for real ----
  const held = new Set();
  const keys = async (want) => {
    for (const k of [...held]) if (!want.includes(k)) (await p.keyboard.up(k), held.delete(k));
    for (const k of want) if (!held.has(k)) (await p.keyboard.down(k), held.add(k));
  };
  let fingers = {};
  const thumbs = async (want) => {
    // want: { stick: [x, y] | null, button names: true }
    const next = {},
      H = p.viewportSize(),
      at = [H.width * 0.2, H.height - 130];
    if (want.stick) next.stick = { x: at[0] + want.stick[0] * 64, y: at[1] - want.stick[1] * 64, id: 1 };
    let id = 2;
    for (const n of want.names || []) {
      const q = await p.evaluate((n) => { const e = [...document.querySelectorAll('.pads button')].find((e) => e.offsetWidth && new RegExp(n, 'i').test(e.className + ' ' + e.getAttribute('aria-label') + ' ' + e.dataset.n)); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, n); // prettier-ignore
      if (q) next[n] = { ...q, id: id++ };
      else said.push('no button ' + n);
    }
    const all = (f) => Object.values(f).map(({ x, y, id }) => ({ x, y, id }));
    const gone = Object.keys(fingers).filter((k) => !next[k]);
    if (gone.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: all(Object.fromEntries(Object.entries(fingers).filter(([k]) => next[k]))) }); // prettier-ignore
    for (const k in next)
      if (!fingers[k]) {
        fingers = {
          ...Object.fromEntries(Object.entries(fingers).filter(([k]) => next[k])),
          [k]: k === 'stick' ? { x: at[0], y: at[1], id: 1 } : next[k],
        };
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: all(fingers) });
      }
    if (Object.keys(next).length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: all(next) });
    fingers = next;
  };
  const say = () => p.evaluate(() => { const r = story.run, u = r?.ui, m = window.W?.me ?? play.me; return { t: +T.t.toFixed(1), mode: play.mode, v: +(m?.v ?? 0).toFixed(1), at: m && [Math.round(m.E ?? 0), Math.round(m.N ?? 0)], offer: play.offer && (play.offer.en ?? play.offer.id), ...(r ? { i: r.i, do: r.step_?.do, over: r.over, goal: u.goal?.[1], line: u.line && `${u.line.who}: ${u.line.en}`, ask: u.ask?.of?.map((q) => q.en ?? q[1]), wide: u.wide } : {}) }; }); // prettier-ignore
  const film = async (sec, pre, every, each, until = 'false') => {
    const out = [];
    let n = 0;
    for (let t = 0; t < sec; t += every) {
      const f = `${pre}-${String(n++).padStart(3, '0')}.jpg`;
      await each(every);
      if (pre) (await shot(f), out.push(path.basename(f) + ' ' + JSON.stringify(await say())));
      if (await p.evaluate((u) => new Function('return ' + u)(), until)) break;
    }
    return out.join('\n') + '\n' + JSON.stringify(await say());
  };
  const plain = (s) => p.evaluate((s) => T.run(s), s);
  const DO = {
    js: ([s]) => js(s),
    say,
    shot: async ([f]) => (await shot(f), say()),
    async keys([k, s, pre], q) {
      const r = await (await keys(k.split(' ').filter(Boolean)), film(+s, pre, pre ? +(q.every ?? 1) : +s, plain));
      await keys([]);
      return r;
    },
    async thumbs([k, s, pre], q) {
      const w = k.split(' ').filter(Boolean),
        st = w.find((x) => x.includes(','));
      await thumbs({ stick: st && st.split(',').map(Number), names: w.filter((x) => !x.includes(',')) });
      const r = await film(+s, pre, pre ? +(q.every ?? 1) : +s, plain);
      await thumbs({});
      return r;
    },
    async tap([w]) {
      const q = await p.evaluate((w) => { let e = null; try { e = /^[.#[]/.test(w) && document.querySelector(w); } catch {} e ||= [...document.querySelectorAll('button, a, [role=button]')].filter((e) => e.offsetWidth && e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })).find((e) => (e.innerText + ' ' + (e.ariaLabel ?? '')).toLowerCase().includes(w.toLowerCase())); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, w); // prettier-ignore
      if (!q) return 'no such button: ' + w;
      if (o.phone) await p.touchscreen.tap(q.x, q.y);
      else await p.mouse.click(q.x, q.y);
      await plain(0.3);
      return say();
    },
    film: ([s, pre, u], q) => film(+s, pre, +(q.every ?? 1), plain, u),
    async follow([s, u, pre], q) {
      const go = async (sec) => {
        for (let t = 0; t < sec; t += 0.1, clock += 0.1) {
          const w = await p.evaluate(async (u) => {
            await T.run(0.1);
            const H = T.hand;
            return { m: H.move, run: H.run, use: H.use, offer: !!play.offer, steer: H.steer, gas: H.gas, back: H.back, mode: play.mode, ask: !!story.run?.ui.ask, end: new Function('return ' + u)() };
          }, u || 'false'); // prettier-ignore
          const wheel = w.steer !== undefined,
            x = wheel ? w.steer : w.m[0],
            y = wheel ? (w.gas > 0.2 ? 1 : 0) - (w.back > 0.15 ? 1 : 0) : w.m[1];
          if (o.phone) {
            const names = [];
            if (wheel && y > 0) names.push('gas');
            if (wheel && y < 0) names.push('back');
            if (w.run && !wheel) names.push('run');
            if (w.use && (w.offer || w.mode === 'drive') && clock - used > 3) (names.push('use'), (used = clock));
            await thumbs({ stick: Math.hypot(x, wheel ? 0 : y) > 0.1 ? [x, wheel ? 0 : y] : null, names });
          } else {
            const k = [];
            if (x < -0.2) k.push('KeyA');
            if (x > 0.2) k.push('KeyD');
            if (y > 0.3) k.push('KeyW');
            if (y < -0.3) k.push('KeyS');
            if (w.run) k.push('ShiftLeft');
            if (w.use && clock - used > 3) (k.push('KeyE'), (used = clock));
            await keys(k);
          }
          if (w.end) break;
        }
      };
      const r = await film(+s, pre, pre ? +(q.every ?? 2) : +s, go, u);
      await (o.phone ? thumbs({}) : keys([]));
      return r + '\n' + (await js('const l = AUTO.log.slice(T.shown ?? 0); T.shown = AUTO.log.length; return l.join("\\n")'));
    },
    async walk([id, marks, pre], q) {
      const M = marks.split(' ').map((m) => (m === '-' ? null : m.split(',').map(Number))),
        out = [];
      await js(`const { place } = await import(new URL('js/th/${id}/place.js', document.baseURI).href), { site } = await import(new URL('js/th/site.js', document.baseURI).href),
        F = await import(new URL('js/land/frame.js', document.baseURI).href); T.at = site(place); T.of = (x, z) => F.toScene(...T.at.toCountry(x, z)); T.is = () => T.at.toPlace(...F.toCountry(play.me.x, play.me.z));`);
      if (M[0]) {
        const [a, b] = [M[0], M[1] ?? [M[0][0], M[0][1] - 1]];
        await js(`const p = T.at.toCountry(${a[0]}, ${a[1]}), n = T.at.toCountry(${b[0]}, ${b[1]}); play.jump(...p, { mode: 'foot', yaw: Math.atan2(n[0] - p[0], n[1] - p[1]), look: 0, found: true });
          for (let i = 0; i < 40 && (play.mode !== 'foot' || i < 6); i++) (await T.run(0.5), await new Promise((r) => setTimeout(r, 300)));
          ${a[2] !== undefined ? `const [x, z] = T.of(${a[0]}, ${a[1]}); play.enter('foot', { x, z, y: ${a[2]}, yaw: Math.atan2(n[0] - p[0], n[1] - p[1]) });` : ''} await T.run(1);`);
      }
      let n = 0,
        next = 0,
        t = 0;
      const see = async (w) => (await shot(`${pre}-${String(n++).padStart(3, '0')}.jpg`), out.push(`${n - 1} ${t.toFixed(0)}s ${w}`));
      await see('start');
      for (const m of M.slice(1)) {
        let best = 1e9,
          stuck = 0;
        for (let k = 0; k < 900; k++) {
          const w = await p.evaluate(([x, z]) => {
            const [X, Z] = T.of(x, z), e = B.camera ?? E.camera, d = e.getWorldDirection(e.position.clone()), a = Math.atan2(X - play.me.x, -(Z - play.me.z)) - Math.atan2(d.x, -d.z);
            return { d: Math.hypot(X - play.me.x, Z - play.me.z), a, y: play.me.y, is: T.is().map((v) => +v.toFixed(1)), mode: play.mode };
          }, m); // prettier-ignore
          if (w.d < 0.7) {
            out.push(`   ${t.toFixed(0)}s at ${m} y ${w.y.toFixed(2)}`);
            break;
          }
          if (w.d < best - 0.15) ((best = w.d), (stuck = 0));
          else if ((stuck += 0.2) > 3) {
            await see(`HELD at ${w.is} y ${w.y.toFixed(2)}, ${w.d.toFixed(1)} m before ${m}, ${w.mode}`);
            break;
          }
          const c = [Math.sin(w.a), Math.cos(w.a)];
          if (o.phone) await thumbs({ stick: c, names: q.run ? ['run'] : [] });
          else await keys([c[0] > 0.38 && 'KeyD', c[0] < -0.38 && 'KeyA', c[1] > 0.38 && 'KeyW', c[1] < -0.38 && 'KeyS', q.run && 'ShiftLeft'].filter(Boolean));
          await plain(0.2);
          t += 0.2;
          if ((next -= 0.2) <= 0) ((next = +(q.every ?? 3)), await see(w.is + ' y ' + w.y.toFixed(1)));
        }
      }
      await (o.phone ? thumbs({}) : keys([]));
      await plain(1);
      await see('end');
      return out.join('\n');
    },
    async story([id, pre], q) {
      await js(
        `T.shown = 0; if (T.plain) T.step = T.plain; const from = ${+(q.from ?? 0)}; if (${JSON.stringify(id)} !== '-') { auto(from ? null : ${JSON.stringify(id)}, { pick: ${+(q.pick ?? 0)} }); if (from) { story.quit(); story.book.open = () => true; story.book.s.at = { id: ${JSON.stringify(id)}, i: from, v: {}, a: [], t: 0, r: 0 }; story.start(${JSON.stringify(id)}); } }`,
      );
      const log = [],
        fs = require('fs'),
        t1 = Date.now();
      let n = 0,
        was = '',
        next = 0;
      for (let t = 0; t < +(q.most ?? 900);) {
        const r = await DO.follow(['0.5', '', undefined], { every: 0.5 }).catch((e) => 'FAIL ' + e.message);
        t += 0.5;
        next -= 0.5;
        const v = await say(),
          key = [v.i, v.wide, v.line, v.over, !!v.ask].join('|');
        if (key !== was || next <= 0) {
          if (key !== was && v.wide) {
            await plain(0.4);
            t += 0.4;
          }
          was = key;
          next = v.wide || v.over ? +(q.dense ?? 1.5) : +(q.every ?? 8);
          const f = `${pre}-${String(n++).padStart(3, '0')}.jpg`;
          await shot(f);
          fs.appendFileSync(pre + '.log', path.basename(f) + ' ' + JSON.stringify(v) + '\n');
        }
        const more = r.split('\n').slice(2).join('\n').trim();
        if (more) fs.appendFileSync(pre + '.log', '   ' + more + '\n');
        if (said.length) fs.appendFileSync(pre + '.log', '!! ' + [...new Set(said.splice(0))].join('\n!! ') + '\n');
        if (!v.do || v.over === 'done' || (q.to && v.i > +q.to)) break;
      }
      fs.appendFileSync(pre + '.log', `END ${((Date.now() - t1) / 1000) | 0}s\n`);
      return 'done ' + n;
    },
  };
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        const { what, rest, o: q } = JSON.parse(s);
        // whatever is being played: over at once
        if (what === 'close') return (r.end('closed'), setTimeout(() => b.close().finally(() => process.exit()), 100));
        line = line.then(async () => {
          let v;
          try {
            v = await DO[what](rest, q);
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
