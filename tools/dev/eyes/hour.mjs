// An hour of the game as somebody restless would play it: flies, lands, walks, takes a car, crashes, gets out, swims, begins stories and leaves them,
// opens everything, turns back. Real keys, mouse and fingers; dice with a seed, so that a fault can be looked for again.
//   node tools/dev/eyes/hour.mjs CHECKOUT NAME [--seed 1] [--minutes 60] [--phone] [--real 25] [--query "at=..."] [--port 8800]
//   --minutes: of the game's own clock, thirty pictures a second. --real: give up after so many minutes of ours. Only pictures of faults are drawn.
// Writes $THAI/shots/NAME/: report.json, report.md (sorted, worst first) and a picture of each kind of fault with its second. What it looks for by itself:
//   error     the page's own errors, and what it says on the console
//   popped / vanished   a vehicle nearer than 120 m, in the picture and with nothing in front of it, that was not there, or is no longer there
//   lost ride the vehicle one has left is gone though one is within 400 m
//   camera    the eye stands in something solid for a third of a second
//   moved     the player is somewhere else in one step: a way back after getting stuck, or something broken
//   stuck     somebody pushes for eight seconds and does not come a metre further
//   fell      under the ground, or falling for more than three seconds; nowhere: a place that is no number
//   words     cut off, out of the picture, or two pieces of the interface over each other
//   slow      a step of the page's own work over 150 ms (over 50 and 100 are counted), with what was going on
//   dead      after Escape, twice, and a press on the way out there is still no way to move
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire((process.env.NODE_PATH || execSync('npm root -g').toString().trim()) + '/x.js'),
  { chromium, devices } = require('playwright'),
  S = process.env.THAI || process.env.HOME + '/thai',
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  [co, name] = a,
  phone = a.includes('--phone'),
  seed = +opt('seed', 1),
  minutes = +opt('minutes', 60),
  real = +opt('real', 25) * 60e3,
  dir = `${S}/shots/${name}`,
  t0 = Date.now();
mkdirSync(dir, { recursive: true });
let s_ = (seed * 2654435761) >>> 0;
const rnd = () => {
    s_ = (s_ + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s_ ^ (s_ >>> 15), 1 | s_);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  some = (l) => l[Math.floor(rnd() * l.length)],
  between = (p, q) => p + (q - p) * rnd();
const found = [],
  done = []; // what was done, with the second
let now = 0;
const note = (k, msg, more = {}) => {
  const key = k + '|' + (more.key ?? msg.replace(/[\d.-]+/g, '#').slice(0, 90)),
    old = found.find((f) => f.key === key);
  if (old) return (old.n++, more.ms > old.ms && ((old.ms = more.ms), (old.msg = msg), (old.t = +now.toFixed(1))), old);
  const f = { ...more, key, k, n: 1, t: +now.toFixed(1), msg, after: done.slice(-6) };
  found.push(f);
  console.log(`${now.toFixed(0)}s ${k}: ${msg}`);
  return f;
};
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
  { defaultBrowserType, ...hand } = devices['iPhone 13'],
  x = await b.newContext(phone ? { ...hand, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } }),
  p = await x.newPage(),
  cdp = await x.newCDPSession(p);
p.setDefaultTimeout(60000);
p.on('pageerror', (e) => note('error', e.message.slice(0, 300), { stack: (e.stack || '').slice(0, 900) }));
p.on('console', (m) => m.type() === 'error' && note('error', 'console: ' + m.text().slice(0, 300), { from: m.location()?.url?.replace(/^.*?\/js\//, 'js/') })); // prettier-ignore
p.on('dialog', (d) => d.dismiss().catch(() => {}));
await p.route(/fonts\.googleapis/, (r) => r.fulfill({ status: 302, headers: { location: 'http://localhost:8800/work/fonts/kanit.css' } })); // prettier-ignore
await p.route(/\/js\/main\.js/, async (r) => {
  const res = await r.fetch(),
    code = await res.text(),
    blind = code.replace(
      'E.frame(dt, C.t, C.d);\n  };\n  if (still)',
      'if (!window.BLIND) E.frame(dt, C.t, C.d);\n  };\n  if (still)',
    );
  if (blind === code) throw new Error('js/main.js looks different now');
  r.fulfill({ response: res, body: blind });
});
// the page's clock goes by our steps; the browser's own for all that has a timer
await p.addInitScript(() => {
  const r = window.requestAnimationFrame.bind(window);
  let held = [],
    clock = 0;
  Object.assign(window, { BLIND: true, PLAY: Infinity, STEP: 0, MS: [] });
  window.requestAnimationFrame = (f) => (held.push(f), held.length === 1 && pump(), held.length);
  window.cancelAnimationFrame = () => {};
  const pump = () =>
    r((t) => {
      if (!window.TIMED) clock = t;
      else if (window.PLAY <= 0) return void setTimeout(pump, 10);
      else ((clock += 1000 / 30), window.PLAY--, window.STEP++);
      const list = held,
        a = performance.now();
      held = [];
      for (const f of list) f(clock);
      if (window.TIMED && window.LOOK) LOOK(performance.now() - a);
    });
  window.go = (n) => ((window.PLAY = n), new Promise((ok) => { const w = () => (window.PLAY <= 0 ? ok() : setTimeout(w, 4)); w(); })); // prettier-ignore
});
await p.goto(`http://localhost:${opt('port', 8800)}/${co}/index.html?${opt('query', '')}`);
await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done') || !document.querySelector('#load'), null, { timeout: 600000, polling: 200 }); // prettier-ignore
console.log(`up after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await p.waitForFunction(() => window.B?.mods?.play && window.B?.mods?.hud, null, { timeout: 300000, polling: 200 });
await p.evaluate(async () => {
  const at = (f) => import(new URL(f, document.baseURI).href),
    { play } = await at('js/play/index.js'),
    solid = await at('js/play/solid.js'),
    { toCountry } = await at('js/land/frame.js'),
    { E } = B,
    EV = [],
    say = (k, msg, more) => (EV.push({ k, msg, step: STEP, ...more }), (window.HALT = true)),
    near = (l, q, r) => l.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < r);
  Object.assign(window, { EV, play, solid });
  let was = null, // what stood round here a step ago
    cam = null,
    inWall = 0,
    under = 0,
    high = null,
    push = null,
    left = null,
    lastRide = null,
    quiet = 0,
    covered = false,
    by = '',
    put = null;
  const f3 = (v) => +v.toFixed(1),
    place = () => toCountry(play.me.x, play.me.z).map(Math.round);
  // every vehicle within 170 metres that can be seen at all, asked of the traffic itself
  const { Tr } = B,
    around = (c, me) => {
      const l = [],
        put = (id, x, z, y0, from) =>
          Math.hypot(x - c.x, z - c.z) < 170 &&
          l.push({ id, x, z, y0, from, hl: /mot|scoot|bike|cycle/.test(id.k ?? id.id) ? 1 : 2.3 });
      for (const v of Tr.sim.cars) if (v.rx !== undefined) put(v, (v.x + v.rx) / 2, -(v.y + v.ry) / 2, v.h, 'traffic'); // prettier-ignore
      for (const cell of Tr.parked.values()) if (cell[0] && Math.abs(cell[0].x - c.x) < 1900 && Math.abs(cell[0].z - c.z) < 1900) for (const v of cell) if (!v.taken) put(v, v.x, v.z, v.y || 0, 'parked'); // prettier-ignore
      for (const v of play.vehicles.stands) if (!v.driven) put(v, v.x, v.z, v.y, 'stand');
      // one that is drawn thin, or stands right here, is known all the same, but is not missed
      for (const q of l)
        q.dim = Math.max(q.id.fade || 0, q.id.quit || 0, q.id.thin || 0) >= 0.5 || Math.hypot(q.x - me.x, q.z - me.z) < 7;
      return l;
    };
  // who put it on the road or took it off: the places in the code
  const why = new WeakMap(),
    trace = () => (new Error().stack || '').split('\n').slice(3, 7).map((l) => l.trim().replace(/^at /, '').replace(/\(?http.*\/js\/(.*?):(\d+):\d+\)?/, '$1:$2')).join(' < '); // prettier-ignore
  for (const k of ['add', 'delete']) {
    const { cars } = Tr.sim,
      plain = cars[k];
    cars[k] = function (v) {
      if (k === 'add' || cars.has(v)) why.set(v, trace());
      return plain.call(this, v);
    };
  }
  // is it in the picture, near, and is nothing in front of it?
  const seen = (q, c, m) => {
    const dx = q.x - c.x,
      dy = q.y0 + 0.9 - c.y,
      dz = q.z - c.z,
      d = Math.hypot(dx, dy, dz),
      ahead = -(dx * m[8] + dy * m[9] + dz * m[10]),
      side = Math.abs(dx * m[0] + dy * m[1] + dz * m[2]),
      up = Math.abs(dx * m[4] + dy * m[5] + dz * m[6]),
      P = E.camera.projectionMatrix.elements;
    if (d > 120 || d < 4 || ahead < 2 || side * P[0] > ahead * 0.92 || up * P[5] > ahead * 0.92) return 0;
    const k = (d - q.hl - 1.5) / d;
    return solid.ray(c.x, c.y, c.z, c.x + dx * k, c.y + dy * k, c.z + dz * k, 0.1, true) > 0.99 ? d : 0;
  };
  window.LOOK = (ms) => {
    const { me } = play,
      c = E.camera.position,
      m = E.camera.matrixWorld.elements,
      { mode } = play;
    if (![me.x, me.y, me.z, c.x, c.y, c.z].every(Number.isFinite))
      return say('nowhere', `player ${me.x},${me.y},${me.z} eye ${c.x},${c.y},${c.z}`);
    // set somewhere else in one step, by the game itself
    const leap = put && put.mode === mode && mode !== 'map' ? Math.hypot(me.x - put.x, me.z - put.z) : 0;
    if (leap > 5)
      say('moved', `${leap.toFixed(0)} m in one step of ${ms.toFixed(0)} ms, ${mode}${by ? '; there stood ' + by : ''}`, {
        key: mode,
        leap,
      });
    if (ms > 500)
      say('slow', `${ms.toFixed(0)} ms in one step, ${mode}`, { key: 'over 500 ' + mode + (leap > 5 ? ' moved' : '') });
    if (ms > 50) MS.push([STEP, Math.round(ms), mode]);
    // what stands within a hand's breadth of the car, for the step after which it is somewhere else
    if (mode === 'drive' && STEP % 10 === 0) {
      const l = [],
        a = play.ride ?? {};
      play.vehicles.solids(me.x, me.z, 9, l);
      by = l.map((q) => `${q.from ?? '?'} ${q.k ?? q.id ?? ''} ${Math.hypot(q.x - me.x, q.z - me.z).toFixed(1)} m`).slice(0, 4).join(', ') + ` | ${f3(me.x)},${f3(me.y)},${f3(me.z)} head ${f3(me.yaw ?? a.heading ?? 0)}, ${a.speed === undefined ? '' : f3(a.speed) + ' m/s'} box ${solid.inside(me.x, me.z, 2.2, me.y + 0.3, 1).map((q) => q.what ?? q.kind ?? q.id ?? 'box').slice(0, 3)}`; // prettier-ignore
    }
    put = { x: me.x, z: me.z, mode };
    // a jump, a cut or another mode: everything is new, for a second
    if (leap > 5 || !cam || Math.hypot(c.x - cam.x, c.z - cam.z) > 6 || cam.mode !== mode || E.camera.fov < 8) ((quiet = 30), (was = null), (high = null), (push = null)); // prettier-ignore
    cam = { x: c.x, y: c.y, z: c.z, mode };
    // the map, a menu, a talk that waits for a press: what lies behind it is nobody's business
    if (STEP % 5 === 0) covered = !document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('#c,#hud,#touch') || !!document.querySelector('dialog[open]') || !!play.paused; // prettier-ignore
    if (covered) ((quiet = 10), (was = null), (push = null));
    window.COVERED = covered;
    const live = mode === 'map' || covered ? [] : around(c, me);
    if (quiet > 0) quiet--;
    else if (was) {
      const known = new Set(was.map((q) => q.o)),
        still = new Set(live.map((q) => q.id));
      for (const q of live)
        if (!q.dim && !known.has(q.id) && !near(was, q, 7)) {
          const d = seen(q, c, m);
          if (d) say('popped', `${q.id.id ?? q.id.k ?? '?'} ${(2 * q.hl).toFixed(1)} m long, ${d.toFixed(0)} m off, ${q.from ?? ''}`, { key: `${q.from}${d < 60 ? ' near' : ''} ${mode}`, d, where: [f3(q.x), f3(q.z)], why: why.get(q.id) }); // prettier-ignore
        }
      for (const q of was)
        if (!q.dim && !still.has(q.o) && !near(live, q, 7) && Math.hypot(q.x - me.x, q.z - me.z) > 9) {
          const d = seen(q, c, m);
          if (d) say('vanished', `${q.name} ${(2 * q.hl).toFixed(1)} m long, ${d.toFixed(0)} m off, ${q.from ?? ''}`, { key: `${q.from}${d < 60 ? ' near' : ''} ${mode}`, d, where: [f3(q.x), f3(q.z)], why: why.get(q.o) }); // prettier-ignore
        }
    }
    was = live.map((q) => ({ o: q.id, x: q.x, z: q.z, y0: q.y0, hl: q.hl, dim: q.dim, from: q.from, name: q.id.id ?? q.id.k }));
    // the vehicle one has left
    if (lastRide && !play.ride && mode === 'foot') left = { s: play.vehicles.stands.at(-1), name: lastRide };
    lastRide = mode === 'drive' ? (play.ride?.id ?? 'ride') : null;
    if (left?.s && mode === 'foot' && !play.vehicles.stands.includes(left.s)) {
      if (Math.hypot(left.s.x - me.x, left.s.z - me.z) < 400)
        say('lost ride', `${left.name}, left ${Math.hypot(left.s.x - me.x, left.s.z - me.z).toFixed(0)} m from here`);
      left = null;
    }
    if (mode === 'foot' || mode === 'drive') {
      const box = solid.inside(c.x, c.z, 0.04, c.y - 0.04, 0.08);
      if (box.length && ++inWall === 10) say('camera', `in ${box[0].what ?? box[0].kind ?? box[0].id ?? 'something'} at ${f3(c.x)},${f3(c.y)},${f3(c.z)}`, { key: mode + place().map((v) => Math.round(v / 40)) }); // prettier-ignore
      if (!box.length) inWall = 0;
      const low = solid.bare(me.x, me.z) - me.y;
      if (low > 3 && !solid.wet(me.x, me.z) && ++under === 45) say('fell', `${low.toFixed(1)} m under the land`);
      if (low < 3) under = 0;
      if (!high || me.y > high.y - 0.15 || solid.ground(me.x, me.z, me.y + 0.5).y > me.y - 0.4) high = { y: me.y, n: 0 };
      else if (++high.n === 90) say('fell', `falling for three seconds, ${(high.y - me.y).toFixed(0)} m by now`);
    }
    if (window.WANT && (mode === 'foot' || mode === 'drive') && !play.paused && !play.missions?.story?.run?.ui?.wide) {
      push ??= { x: me.x, z: me.z, n: 0 };
      if (Math.hypot(me.x - push.x, me.z - push.z) > 1) push = { x: me.x, z: me.z, n: 0 };
      else if (++push.n === (mode === 'foot' ? 900 : 240))
        // against a wall one turns round, sooner or later
        say('stuck', `${mode} ${play.ride?.id ?? ''}`, { key: mode + place().map((v) => Math.round(v / 30)) });
    } else push = null;
    if (STEP % 30 === 0) words();
  };
  // ---- what is written ----
  const shown = (e) => e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  let odd = new Map();
  function words() {
    const now = new Map(),
      W = innerWidth,
      H = innerHeight,
      parts = [];
    for (const e of document.querySelectorAll('body *')) {
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((n) => n.data.trim()).join(' '); // prettier-ignore
      if (
        !own ||
        /^(SCRIPT|STYLE|OPTION|NOSCRIPT)$/.test(e.tagName) ||
        !shown(e) ||
        e.closest('#names,#credit,[aria-hidden=true],.sr')
      )
        continue;
      const s = getComputedStyle(e),
        r = e.getBoundingClientRect();
      if (r.width < 3 || r.height < 3 || s.clip !== 'auto' || +s.opacity < 0.2) continue;
      const which = `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''} in ${e.parentElement?.className || e.parentElement?.id || e.parentElement?.tagName}`;
      if (e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible' && s.display !== 'inline' && !/auto|scroll/.test(s.overflowX)) now.set('cut off: ' + which, own); // prettier-ignore
      let scrolls = false;
      for (let q = e.parentElement; q; q = q.parentElement)
        if (/auto|scroll/.test(getComputedStyle(q).overflowX + getComputedStyle(q).overflowY)) scrolls = true;
      if (!scrolls && (r.left < -2 || r.right > W + 2 || r.top < -2 || r.bottom > H + 2) && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H) now.set('over the edge: ' + which, own); // prettier-ignore
      const top = document.elementFromPoint(
        Math.min(W - 1, Math.max(0, r.x + r.width / 2)),
        Math.min(H - 1, Math.max(0, r.y + r.height / 2)),
      );
      if (!scrolls && e.closest('#hud')) parts.push([which, own, r, e, top]);
    }
    // buttons that are a picture only: words may not stand on those either
    for (const e of document.querySelectorAll('#hud button'))
      if (!e.textContent.trim() && shown(e) && getComputedStyle(e).visibility === 'visible') parts.push([`button.${e.className.split(' ')[0]}`, e.ariaLabel ?? 'picture', e.getBoundingClientRect(), e, null]); // prettier-ignore
    for (let i = 0; i < parts.length; i++)
      for (let j = i + 1; j < parts.length; j++) {
        const [w1, t1, r, e] = parts[i],
          [w2, t2, q, g] = parts[j];
        if (e.contains(g) || g.contains(e)) continue;
        const w = Math.min(r.right, q.right) - Math.max(r.left, q.left),
          h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        if (!/[a-z]/i.test(t1 + t2) || (w1.startsWith('button.') && w2.startsWith('button.'))) continue;
        if (w > 6 && h > 5) now.set(`over each other: ${w1} / ${w2}`, `"${t1.slice(0, 40)}" "${t2.slice(0, 40)}"`);
      }
    // twice in a row, a second apart: what only passes by does not count
    for (const [k, t] of now) if (odd.has(k)) say('words', `${k}: "${t.slice(0, 80)}"`, { key: k });
    odd = now;
  }
  Object.assign(window, { TIMED: true, PLAY: 0, BLIND: true });
});
console.log(`on show after ${((Date.now() - t0) / 1000).toFixed(0)} s`);

// ---- hands ----
const fingers = {},
  touch = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(fingers).map(([id, [X, Y]]) => ({ x: X, y: Y, id: +id })) }); // prettier-ignore
let pics = 0;
async function picture(f) {
  if (f.pic || pics > 60) return;
  f.pic = `${String(pics++).padStart(2, '0')}-${f.k.replace(' ', '-')}.png`;
  try {
    await p.evaluate(() => ((window.BLIND = false), go(2)));
    await p.screenshot({ path: `${dir}/${f.pic}`, timeout: 90000, animations: 'allow' });
  } catch (e) {
    f.pic = 'none: ' + e.message.slice(0, 60);
  }
  await p.evaluate(() => (window.BLIND = true));
}
let before = 0;
/** so many seconds of the game, with what was found on the way */
async function run(s) {
  let left = Math.max(1, Math.round(s * 30));
  while (left > 0) {
    const n = Math.min(left, 15);
    const q = await p.evaluate(async (n) => {
      await go(n);
      const ev = EV.splice(0),
        [E, N] = [play.me.x, play.me.z].map(Math.round);
      return { ev, step: STEP, mode: play.mode, at: [E, Math.round(play.me.y), N], ride: play.ride?.id, ms: MS.splice(0), covered: !!window.COVERED, story: play.missions?.story?.run?.id ?? null }; // prettier-ignore
    }, n);
    left -= n;
    now = q.step / 30;
    slow.push(...q.ms);
    for (const m of q.ms) if (m[1] > 150) note('slow', `${m[1]} ms in one step, ${m[2]}`, { key: m[2] + ' ' + (done.at(-1) || '').split(' ')[1], ms: m[1] }); // prettier-ignore
    for (const { k, msg, key, step, ...more } of q.ev) {
      const f = note(k, msg, { ...(key && { key }), mode: q.mode, at: q.at, ride: q.ride, story: q.story, ...more });
      if (f.n === 1) await picture(f);
    }
    state = q;
  }
  before = now;
  return state;
}
let state = { mode: 'map' };
const slow = [];
const key = async (k, s = 0.1) => {
    done.push(`${now.toFixed(0)}s ${k}${s > 0.3 ? ' ' + s.toFixed(1) + ' s' : ''}`);
    await p.keyboard.down(k);
    await run(s);
    await p.keyboard.up(k);
    await run(0.07);
  },
  look = async (dx, dy) => {
    if (phone) {
      fingers[2] = [270, 300];
      await touch('touchStart');
      await run(0.04);
      for (let i = 1; i <= 4; i++)
        ((fingers[2] = [270 + (dx * i) / 8, 300 + (dy * i) / 8]), await touch('touchMove'), await run(0.04));
      delete fingers[2];
      await touch('touchEnd').catch(() => {});
      return;
    }
    await p.mouse.move(640, 330);
    await p.mouse.down();
    for (let i = 1; i <= 4; i++) (await p.mouse.move(640 + (dx * i) / 4, 330 + (dy * i) / 4), await run(0.04));
    await p.mouse.up();
  };
/** what can be pressed now, as somebody sees it */
const buttons = () =>
  p.evaluate(() =>
    [...document.querySelectorAll('button,[role=button],[role=option],[role=radio],summary,input[type=range]')]
      .filter((e) => e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) && !e.disabled)
      .map((e) => {
        const r = e.getBoundingClientRect(),
          X = r.x + r.width / 2,
          Y = r.y + r.height / 2,
          top = document.elementFromPoint(X, Y);
        return { X, Y, free: !!top && (e.contains(top) || top.contains(e)), says: (e.textContent || e.getAttribute('aria-label') || e.id || e.className).trim().replace(/\s+/g, ' ').slice(0, 40), id: e.id, cls: e.className }; // prettier-ignore
      })
      .filter((q) => q.free && q.X > 0 && q.Y > 0 && q.X < innerWidth && q.Y < innerHeight),
  );
const press = async (q) => {
  done.push(`${now.toFixed(0)}s press "${q.says}"`);
  if (phone) await p.touchscreen.tap(q.X, q.Y);
  else await p.mouse.click(q.X, q.Y);
  await run(0.4);
};
const want = (on) => p.evaluate((v) => (window.WANT = v), on);
const stick = async (dx, dy, s) => {
  fingers[1] = [88, 540];
  await touch('touchStart');
  await run(0.04);
  fingers[1] = [88 + dx * 46, 540 - dy * 46];
  await touch('touchMove');
  await run(s);
  delete fingers[1];
  await touch('touchEnd').catch(() => {});
};
const NO = /share|reload|start over|new game|erase|delete|reset|copy|credits|sources|github|download/i;
// ---- what somebody restless does ----
const acts = {
  async anyButton() {
    const l = (await buttons()).filter((q) => !NO.test(q.says));
    if (l.length) await press(some(l));
  },
  async twice() {
    const l = (await buttons()).filter((q) => !NO.test(q.says));
    if (!l.length) return;
    const q = some(l);
    await press(q);
    await press(q);
  },
  async begin() {
    const l = (await buttons()).filter((q) => /^(walk|drive|fly|play|start|go|continue|yes|take|begin)/i.test(q.says));
    if (l.length) (await press(some(l)), await run(6));
    else await acts.anyButton();
  },
  async walk() {
    await want(true);
    done.push(`${now.toFixed(0)}s walk`);
    const s = between(2, 14);
    if (phone) await stick(between(-0.4, 0.4), 1, s);
    else {
      const fast = rnd() < 0.5;
      if (fast) await p.keyboard.down('ShiftLeft');
      await p.keyboard.down('KeyW');
      for (let t = 0; t < s; t += 2) {
        await run(Math.min(2, s - t));
        if (rnd() < 0.5) await look(between(-160, 160), between(-30, 30));
        if (rnd() < 0.2) await p.keyboard.press('Space');
      }
      await p.keyboard.up('KeyW');
      if (fast) await p.keyboard.up('ShiftLeft');
    }
    await want(false);
  },
  turn: () => look(between(-420, 420), between(-60, 60)),
  async use() {
    if (!phone) return key('KeyE');
    const l = (await buttons()).filter((q) => /p-|h-ask|use/.test(q.cls));
    if (l.length) await press(some(l));
  },
  // to the nearest thing with wheels, or water, and in
  async ride() {
    done.push(`${now.toFixed(0)}s to a vehicle`);
    await want(true);
    for (let i = 0; i < 40 && state.mode === 'foot'; i++) {
      const q = await p.evaluate(() => {
        const l = [];
        play.vehicles.solids(play.me.x, play.me.z, 60, l);
        l.sort((a, b) => Math.hypot(a.x - play.me.x, a.z - play.me.z) - Math.hypot(b.x - play.me.x, b.z - play.me.z));
        const v = l.find((q) => q.from !== 'traffic') ?? l[0];
        if (!v) return null;
        const m = B.E.camera.matrixWorld.elements,
          off = Math.atan2(v.x - play.me.x, -(v.z - play.me.z)) - Math.atan2(-m[8], m[10]);
        return {
          d: Math.hypot(v.x - play.me.x, v.z - play.me.z) - v.hl,
          off: Math.atan2(Math.sin(off), Math.cos(off)),
          offer: !!play.offer,
        };
      });
      if (!q) break;
      if (q.offer) (await acts.use(), await run(2.5));
      else {
        if (Math.abs(q.off) > 0.15) await look(Math.max(-300, Math.min(300, q.off * 230)), 0);
        if (phone) await stick(0, 1, 0.6);
        else (await p.keyboard.down('KeyW'), await run(0.6), await p.keyboard.up('KeyW'));
      }
    }
    await want(false);
  },
  // gas, and the wheel now and then: what stands in the way gets hit
  async drive() {
    done.push(`${now.toFixed(0)}s drive`);
    await want(true);
    const s = between(5, 25);
    if (phone) {
      const pad = (await buttons()).find((q) => /p-gas/.test(q.cls)) ?? { X: 340, Y: 540 };
      fingers[3] = [pad.X, pad.Y];
      await touch('touchStart');
      for (let t = 0; t < s; t += 1.5) await stick(between(-1, 1) * (rnd() < 0.5 ? 1 : 0.3), 0, 1.5);
      delete fingers[3];
      await touch('touchEnd').catch(() => {});
    } else {
      await p.keyboard.down('KeyW');
      for (let t = 0; t < s; t += 1.5) {
        const k = some(['KeyA', 'KeyD', '', '', 'Space', 'KeyH']);
        if (k) await p.keyboard.down(k);
        await run(between(0.2, 1.1));
        if (k) await p.keyboard.up(k);
        await run(0.6);
      }
      await p.keyboard.up('KeyW');
      if (rnd() < 0.4) await key('KeyS', between(1, 4));
    }
    await want(false);
  },
  async fly() {
    done.push(`${now.toFixed(0)}s fly`);
    if (phone) return stick(between(-1, 1), between(-1, 1), between(2, 7));
    const k = some(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'Space']);
    await key(k, between(0.6, 5));
    await run(between(0.5, 4));
  },
  story: async () => {
    await key('KeyJ');
    await run(1);
    const l = (await buttons()).filter((q) => !NO.test(q.says));
    for (let i = 0; i < 2 && l.length; i++) await press(some(l));
    await run(4);
  },
  // twice Escape, map, photo, the camera, the light, a word: at the wrong moment too
  odd: async () =>
    key(some(['Escape', 'KeyM', 'KeyP', 'KeyV', 'KeyF', 'KeyT', 'KeyQ', 'KeyC', 'KeyR', 'Enter', 'Tab', 'Digit1', 'Digit2'])),
  // a talk goes on when somebody presses, and a menu has a way back
  async onward() {
    const l = (await buttons()).filter((q) => /go on|next|back to the game|close|continue|ok|start|begin|skip/i.test(q.says));
    if (l.length) await press(some(l));
    else if (phone) await press({ X: 195, Y: 400, says: 'the middle' });
    else await key(some(['Enter', 'KeyE', 'Escape']));
  },
  async away() {
    const l = (await buttons()).filter((q) => /back|close|leave|quit|skip|cancel|map|done|later|×|not now/i.test(q.says + q.cls));
    if (l.length && rnd() < 0.7) await press(some(l));
    else await key('Escape');
  },
  async wait() {
    done.push(`${now.toFixed(0)}s wait`);
    await run(between(2, 9));
  },
  async turnPhone() {
    if (!phone) return;
    const { width, height } = p.viewportSize();
    done.push(`${now.toFixed(0)}s turn the phone`);
    await p.setViewportSize({ width: height, height: width });
    await run(3);
  },
  async hidden() {
    done.push(`${now.toFixed(0)}s another tab`);
    await p.evaluate(() => dispatchEvent(new Event('blur')));
    await run(1);
    await p.evaluate(() => dispatchEvent(new Event('focus')));
  },
};
const PLAN = {
  map: { begin: 6, anyButton: 4, wait: 1, odd: 1, story: 1, away: 1 },
  foot: { walk: 7, turn: 2, use: 2, ride: 4, odd: 2, story: 1, anyButton: 1, away: 1, wait: 1, turnPhone: 0.4, hidden: 0.3 },
  drive: { drive: 9, turn: 1, use: 1.5, odd: 1.5, anyButton: 0.7, wait: 0.7, turnPhone: 0.3, away: 0.4 },
  fly: { fly: 8, odd: 1, use: 1.5, anyButton: 1.5, wait: 1, turn: 1, turnPhone: 0.3, away: 0.4 },
};
const COVER = { onward: 6, anyButton: 3, away: 3, odd: 1, wait: 0.5 };
let quietly = 0,
  was = '';
const times = {};
function save() {
  const over = (n) => slow.filter((q) => q[1] > n).length,
    rank = ['error', 'nowhere', 'dead', 'fell', 'lost ride', 'vanished', 'popped', 'camera', 'moved', 'stuck', 'words', 'slow'];
  found.sort((p, q) => rank.indexOf(p.k) - rank.indexOf(q.k) || q.n - p.n);
  const head = `seed ${seed}, ${phone ? 'phone' : 'computer'}, ${(now / 60).toFixed(1)} minutes of the game in ${((Date.now() - t0) / 60e3).toFixed(1)}; seconds in ${JSON.stringify(times)}; steps over 50 ms ${slow.length}, over 100 ${over(100)}, over 200 ${over(200)}, the longest ${Math.max(0, ...slow.map((q) => q[1]))}`; // prettier-ignore
  writeFileSync(`${dir}/report.json`, JSON.stringify({ seed, phone, minutes: now / 60, times, slow, found, done }, null, 1));
  writeFileSync(`${dir}/report.md`, `${head}\n\n| second | what | how often | said | where | picture | after |\n| --- | --- | --- | --- | --- | --- | --- |\n` + found.map((f) => `| ${f.t} | ${f.k} | ${f.n} | ${f.msg.replace(/[|\n]/g, ' ')} | ${f.mode ?? ''} ${f.at ?? ''} ${f.ride ?? ''} ${f.story ?? ''} | ${f.pic ?? ''} | ${f.after.slice(-3).join('; ')} ${f.why ?? ''} |`).join('\n') + '\n'); // prettier-ignore
  return head;
}
await run(1);
while (now < minutes * 60 && Date.now() - t0 < real) {
  const plan = state.covered && state.mode !== 'map' ? COVER : (PLAN[state.mode] ?? PLAN.map);
  let r = rnd() * Object.values(plan).reduce((q, v) => q + v, 0),
    what = 'wait';
  for (const k in plan) if ((r -= plan[k]) < 0) { what = k; break; } // prettier-ignore
  const from = now;
  try {
    await acts[what]();
    await run(0.2);
  } catch (e) {
    note('robot', `${what}: ${e.message.slice(0, 160)}`);
    for (const id in fingers) delete fingers[id];
    if (/closed|crashed/i.test(e.message)) break;
  }
  times[state.mode] = Math.round((times[state.mode] || 0) + now - from);
  // nobody can move: does everything lead out again?
  const spot = `${state.mode} ${state.at}`;
  if (spot === was && state.mode !== 'map' && what !== 'wait') quietly++;
  else quietly = 0;
  was = spot;
  if (quietly === 25) {
    for (let i = 0; i < 2; i++) await key('Escape');
    if (state.covered) await acts.onward();
    if (phone) await stick(0, 1, 2);
    else await key('KeyW', 2);
    if (`${state.mode} ${state.at}` === spot)
      await picture(note('dead', `25 things done and still at ${spot}`, { mode: state.mode, at: state.at, story: state.story }));
    quietly = 0;
  }
  if (done.length % 20 === 0) save();
}
console.log(save());
await b.close();
