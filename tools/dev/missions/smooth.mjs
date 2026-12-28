// How smoothly a story runs, scene by scene: a robot (auto.js) plays it to the card in real time, every order to draw is dropped as in tools/dev/fast/bench.cjs,
// and the page's own milliseconds of every frame are kept with the step and the line that were on.
//   NODE_PATH=$(npm root -g) node tools/dev/missions/smooth.mjs URL bkk/stool,bkk/camera [phone|desk] [--most 1200] [--from 3] [--all] [--who]
// Told of every scene: how long the curtain was down before it, frames, the middle one, how many over 16 and 33 ms, the slowest three and what was
// on: `c` after it: within 0.3 s of a cut. Limits (docs/thailand/PLAY.md): 16 ms in a scene, 33 at a cut. --all: the steps between the scenes too.
// --from N: begins at step N, as if one had left there. --who: with a profile, which functions the slowest frames of scenes went to (an unpacked page);
// that costs time itself, so its numbers are not for a table. What is made ready beside the page (workers, the card) is not in here.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium, devices } = createRequire(process.env.NODE_PATH + '/x.js')('playwright'),
  args = process.argv.slice(2),
  flag = (k) => args.includes('--' + k) && !!args.splice(args.indexOf('--' + k), 1),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  MOST = +opt('most', 1200),
  FROM = +opt('from', 0),
  ALL = flag('all'),
  WHO = flag('who'),
  [url, ids = 'bkk/stool', kind = 'phone'] = args;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
  { defaultBrowserType, ...phone } = devices['iPhone 14'];
const before = () => {
  const R = (window.SM = { frames: [], tag: null });
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      let last = R.frames.at(-1);
      if (last?.t !== t) {
        const g = R.tag?.() ?? null;
        R.frames.push((last = R.now = { t, at: performance.now(), ms: 0, prog: 0, up: 0, big: 0, ...g }));
      }
      const a = performance.now();
      f(t);
      last.ms += performance.now() - a;
    });
  R.long = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) R.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask' }); // prettier-ignore
  const G = WebGL2RenderingContext.prototype,
    none = () => {};
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'blitFramebuffer', 'generateMipmap', 'clear', 'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi']) G[n] = none; // prettier-ignore
  G.getBufferSubData = (...a) => new Uint8Array(a[2].buffer, a[2].byteOffset, a[2].byteLength).fill(255);
  // what makes a real card stop: programs linked, bytes handed over, and the largest piece of them
  const link = G.linkProgram;
  G.linkProgram = function (p) {
    if (R.now) R.now.prog++;
    return link.call(this, p);
  };
  for (const n of [
    'bufferData',
    'bufferSubData',
    'texImage2D',
    'texSubImage2D',
    'texImage3D',
    'texSubImage3D',
    'compressedTexImage2D',
    'compressedTexSubImage2D',
    'compressedTexSubImage3D',
  ]) {
    // prettier-ignore
    const was = G[n];
    G[n] = function (...a) {
      const f = R.now,
        o = a.findLast((v) => v && typeof v === 'object'),
        size = !o ? 0 : (o.byteLength ?? (o.width ? o.width * o.height * 4 : 0));
      if (f && size)
        ((f.up += size),
          size > f.big &&
            ((f.big = size), (f.bigger = `${n} ${o.width ? o.width + 'x' + o.height : ((size / 1024) | 0) + 'k'}`)));
      return was.apply(this, a);
    };
  }
  const ext = G.getExtension;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x) for (const k in x) if (/^multiDraw/.test(k)) Object.getPrototypeOf(x)[k] = none;
    return x;
  };
};
const at = (L, q) => (L.length ? L[Math.min(L.length - 1, Math.floor(L.length * q))] : 0),
  r1 = (v) => Math.round(v * 10) / 10,
  mb = (v) => (v / 1048576).toFixed(1);
for (const id of ids.split(',')) {
  const x = await b.newContext(kind === 'phone' ? { ...phone, locale: 'en-GB' } : { viewport: { width: 1600, height: 900 }, locale: 'en-GB' }), // prettier-ignore
    p = await x.newPage(),
    cdp = await x.newCDPSession(p);
  p.setDefaultTimeout(200000);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && console.log('CONSOLE', m.text().slice(0, 300)));
  await p.addInitScript(before);
  await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForSelector('#load.done', { state: 'attached' });
  await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelector('#go [data-go=walk]').click());
  await p.waitForTimeout(12000);
  const robot = readFileSync(new URL('./auto.js', import.meta.url), 'utf8')
    .replace(/^import\(.*$/gm, '')
    .replace(
      'let guide = null,\n  toScene = (E, N) => [E, -N];',
      'const { toScene } = B.mods.play; let guide = play.way ?? null;',
    )
    .replace('export function auto', 'function auto');
  if (WHO) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 400 });
    await cdp.send('Profiler.start');
  }
  await p.evaluate(
    async ([robot, id, from]) => {
      const m = B.mods.play;
      (function setsTheClock() {
        window.MARK = performance.now();
        while (performance.now() < MARK + 8);
      })();
      if (B.gov) B.gov.frame = () => {};
      Object.assign(window, { play: m.play, solid: m.solid, camera: m.camera, T: { t: 0, hand: { move: [0, 0], look: [0, 0] }, step: (dt) => (T.t += dt) } }); // prettier-ignore
      for (const o of Object.values(B.mods)) if (o?.hud?.way) play.way = o.hud.way;
      B.mods.missions ??= { story: play.story };
      if (from) ((play.story.book.open = () => true), (play.story.book.s.at = { id, i: from, v: {}, a: [], t: 0 }));
      if (!play.story.start(id, { again: !from })) throw new Error('did not begin');
      (0, eval)(robot);
      auto(null, {});
      let last = performance.now();
      play.read = () => {
        const now = performance.now(),
          { hand } = T,
          i = play.input;
        T.step(Math.min(0.1, (now - last) / 1000));
        last = now;
        for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
        i.move = [...hand.move];
        i.look = [...hand.look];
        i.steer = hand.steer ?? hand.move[0];
        i.gas = hand.gas ?? Math.max(0, hand.move[1]);
        i.back = hand.back ?? Math.max(0, -hand.move[1]);
      };
      const dark = document.querySelector('#curtain');
      SM.tag = () => {
        const r = play.story.run;
        if (!r) return null;
        const s = r.step_,
          st = r.W.stage;
        const c = B.E.camera,
          them = {};
        if (st) for (const k of st.cast) { const q = r.W.where(k)?.api?.person; if (q) them[k] = [q.x, q.y, q.z, q.yaw]; } // prettier-ignore
        if (st) them.you = [play.me.x, play.me.y, play.me.z, play.me.yaw];
        return {
          shot: st?.shot,
          eye: st && [c.position.x, c.position.y, c.position.z, c.rotation.x, c.rotation.y, c.fov],
          them,
          i: r.i,
          do: s?.do,
          wide: !!r.ui.wide,
          n: r.ui.line?.n ?? -1,
          cut: st ? st.t : 9,
          dark: +dark.style.opacity,
          over: r.over,
        };
      };
      SM.frames.length = SM.long.length = 0;
    },
    [robot, id, FROM],
  );
  const began = Date.now();
  let end = '';
  for (;;) {
    await p.waitForTimeout(1000);
    const o = await p.evaluate(() => play.story.run?.over ?? (play.story.run ? '' : 'gone'));
    if (o || Date.now() - began > MOST * 1000) {
      end = o || 'time is up';
      break;
    }
  }
  await p.waitForTimeout(1500);
  const { frames, long, log, mark } = await p.evaluate(() => ({ frames: SM.frames, long: SM.long, log: AUTO.log, mark: MARK }));
  // a piece of work outside of the frames' own callbacks holds the next picture up just as well
  for (const f of frames) f.own = f.ms;
  for (const [t, d] of long) {
    let lo = 0,
      hi = frames.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (frames[m].at <= t + d) lo = m;
      else hi = m - 1;
    }
    if (frames[lo]) frames[lo].ms = Math.max(frames[lo].ms, d);
  }
  console.log(
    `\n${id}, ${kind}: ${end} after ${((Date.now() - began) / 1000) | 0} s, ${log.filter((l) => /lifted/.test(l)).length} lifts`,
  );
  console.log(
    'step | dark s | frames | middle | 1/100 | >16 | >33 | programs | MB up, most in a frame | slowest: ms @line, s after the cut',
  );
  const groups = [];
  let g = null,
    dark = 0;
  frames.forEach((f, k) => {
    if (f.i === undefined) return;
    if (f.dark > 0.99) return void ((dark += Math.min(1, (f.at - (frames[k - 1]?.at ?? f.at)) / 1000)), (g = null));
    const key = f.i + (f.wide ? 'w' : '');
    if (!g || g.key !== key) (groups.push((g = { key, i: f.i, do: f.do, wide: f.wide, L: [], dark })), (dark = 0));
    g.L.push(f);
  });
  const worst = [];
  let bad = 0;
  for (const g of groups) {
    if (!g.wide && !ALL) continue;
    const ms = g.L.map((f) => f.ms).sort((a, b) => a - b),
      top = [...g.L].sort((a, b) => b.ms - a.ms).slice(0, 4);
    if (g.wide) {
      worst.push(...top.filter((f) => f.ms > 25));
      bad += g.L.filter((f) => f.ms > (f.cut < 0.3 ? 33 : 16)).length;
    }
    console.log(`#${g.i} ${g.do}${g.wide ? '' : ' (play)'} | ${r1(g.dark)} | ${ms.length} | ${r1(at(ms, 0.5))} | ${r1(at(ms, 0.99))} | ${ms.filter((v) => v > 16).length} | ${ms.filter((v) => v > 33).length} | ${g.L.reduce((a, f) => a + f.prog, 0)} | ${mb(g.L.reduce((a, f) => a + f.up, 0))}, ${mb(Math.max(...g.L.map((f) => f.up)))} | ${top.filter((f) => f.ms > 16).map((f) => `${f.ms | 0}${f.ms > f.own + 5 ? `(${f.own | 0})` : ''} @${f.n} ${f.cut < 0.3 ? 'c' : r1(f.cut)}`).join(', ')}`); // prettier-ignore
  }
  console.log(`over the limit in scenes: ${bad}`);
  // programs and large pieces while one watches
  const seen = {};
  for (const f of frames) {
    if (!f.wide || f.dark >= 1) continue;
    if (f.prog) console.log(`  #${f.i} line ${f.n} ${r1(f.cut)} s: ${f.prog} programs`);
    if (f.big > 262144) (seen[`#${f.i} ${f.bigger}`] ??= []).push(f);
  }
  for (const [k, L] of Object.entries(seen)) console.log(`  ${k}: ${L.length} times, from line ${L[0].n} ${r1(L[0].cut)} s`);
  // the camera and the people within a shot: whatever leaps from one picture to the next
  const leaps = {};
  for (let k = 1; k < frames.length; k++) {
    const [a, b_] = [frames[k - 1], frames[k]];
    if (!b_.wide || !a.eye || !b_.eye || b_.dark > 0.9) continue;
    const dt = Math.max(0.016, (b_.at - a.at) / 1000),
      note = (what, v) => (leaps[`#${b_.i} line ${b_.n} ${b_.shot?.join?.(' ').slice(0, 40)}: ${what}`] ??= []).push(v);
    // the picture belongs to the frame before the tag was taken
    if (a.cut > 0.06 && b_.cut > a.cut && frames[k - 2]?.cut < a.cut) {
      const d = Math.hypot(...[0, 1, 2].map((q) => b_.eye[q] - a.eye[q])),
        w = Math.max(Math.abs(b_.eye[3] - a.eye[3]), Math.abs(((b_.eye[4] - a.eye[4] + 9.4248) % 6.2832) - 3.1416));
      if (d > 0.03 + 3 * dt && !/crane|after|by|toward/.test(b_.shot?.[0])) note('camera m', d);
      if (w > 0.012 + 0.35 * dt && !/by|after/.test(b_.shot?.[0])) note('camera rad', w);
      if (Math.abs(b_.eye[5] - a.eye[5]) > 0.8) note('lens deg', Math.abs(b_.eye[5] - a.eye[5]));
    }
    if (b_.cut > a.cut)
      for (const id in b_.them) {
        const [p, q] = [a.them?.[id], b_.them[id]];
        if (!p) continue;
        const d = Math.hypot(q[0] - p[0], q[2] - p[2]);
        if (d > 0.05 + 3 * dt) note(id + ' m', d);
        if (Math.abs(q[1] - p[1]) > 0.04 + 1.5 * dt) note(id + ' up m', Math.abs(q[1] - p[1]));
        if (Math.abs(((q[3] - p[3] + 9.4248) % 6.2832) - 3.1416) > 0.1 + 4 * dt) note(id + ' turn', Math.abs(q[3] - p[3]));
      }
  }
  for (const [k, L] of Object.entries(leaps)) console.log(`  LEAP ${k}: ${L.length} times, most ${Math.max(...L).toFixed(2)}`);
  if (WHO) {
    const { profile } = await cdp.send('Profiler.stop'),
      id = new Map(profile.nodes.map((n) => [n.id, n])),
      short = (u) => u.replace(/^.*\/(js|lib)\//, '$1/').replace(/\?.*/, '');
    for (const n of profile.nodes) for (const c of n.children || []) id.get(c).up = n;
    let t = profile.startTime,
      zero = 0;
    const T_ = profile.samples.map((s, i) => ((t += profile.timeDeltas[i]), !zero && id.get(s).callFrame.functionName === 'setsTheClock' && (zero = t), t)); // prettier-ignore
    // all frames of all scenes together: what each function takes of one, with what it calls
    const W_ = frames.filter((f) => f.wide && f.dark < 1),
      sum = {},
      self = {};
    let q = 0;
    profile.samples.forEach((s, i) => {
      const at_ = mark + (T_[i] - zero) / 1000;
      while (q < W_.length - 1 && W_[q].at + W_[q].own < at_) q++;
      if (!W_[q] || at_ < W_[q].at || at_ > W_[q].at + W_[q].own) return;
      const ms = (profile.timeDeltas[i + 1] ?? 0) / 1000 / W_.length,
        had = new Set();
      for (let n = id.get(s); n; n = n.up) {
        const c = n.callFrame,
          k = c.url ? `${c.functionName || '-'} ${short(c.url)}:${c.lineNumber + 1}` : c.functionName;
        if (!had.size) self[k] = (self[k] || 0) + ms;
        if (!had.has(k)) (had.add(k), (sum[k] = (sum[k] || 0) + ms));
      }
    });
    const list_ = (o, n) => Object.entries(o).filter(([k]) => !/^\((root|idle)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).forEach(([k, v]) => console.log(`      ${v.toFixed(2)}  ${k}`)); // prettier-ignore
    console.log(`  a frame of a scene (${W_.length}), ms, with what is called:`);
    list_(sum, 60);
    console.log('  itself:');
    list_(self, 25);
    worst.sort((a, b) => b.ms - a.ms);
    for (const f of worst.slice(0, 16)) {
      const a = zero + (f.at - mark) * 1000 - (f.ms - f.own) * 1000 - 1000,
        z = zero + (f.at + f.own - mark) * 1000 + 1000,
        all = {};
      profile.samples.forEach((s, i) => {
        if (T_[i] < a || T_[i] > z) return;
        const seen = new Set();
        for (let n = id.get(s); n; n = n.up) {
          const c = n.callFrame,
            k = c.url ? `${c.functionName || '-'} ${short(c.url)}:${c.lineNumber + 1}` : c.functionName;
          if (!seen.has(k)) (seen.add(k), (all[k] = (all[k] || 0) + (profile.timeDeltas[i + 1] ?? 0) / 1000));
        }
      });
      console.log(`  ${f.ms | 0} ms (${f.own | 0} in the frame) #${f.i} line ${f.n}, ${r1(f.cut)} s after the cut`);
      for (const [k, v] of Object.entries(all).filter(([k]) => !/^\((root|idle)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14)) if (v > f.ms * 0.12) console.log(`      ${v.toFixed(0)}  ${k}`); // prettier-ignore
    }
  }
  await x.close();
}
await b.close();
