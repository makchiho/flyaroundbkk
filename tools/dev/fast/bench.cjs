// The page's own work while somebody walks, drives and flies: one minute each over Bangkok, a small town and a mountain road (docs/thailand/FAST.md).
//   node tools/dev/fast/bench.cjs URL [phone|desk|both] [--secs 60] [--only bangkok,drive] [--names] [--out FILE.json]
// URL: a packed page (node tools/build.mjs) for the numbers. --names: takes a profile as well and says which functions the time went to, all in all and in
// every task over 50 ms; for that the URL of an unpacked checkout, or the names are those of the packer. The profile itself costs time: its numbers are not
// for the table.
// --of 'th/houses|mod/signs' (with --names): the functions of these files, milliseconds a frame and the longest each ran at one stretch.
// --js "code": run in the page before the first way, to compare with something switched off:
//   --js "(await import(new URL('js/stretch.js', document.baseURI).href)).stretches.on = false" (unpacked checkout)
// --rung N: pins the ladder of settings (js/govern.js) to one rung, 0 the best. Left alone it goes its own way, and two runs that stood on different rungs
// cannot be compared; the row says where it stood. For two versions always with it.
// --mem: who held what, page and helpers, at the moment the process was largest (scripts, the room the browser keeps for them, arrays).
// --trace: a trace of the browser instead of a profile, and what lay in every task over 50 ms: collections, waits for the graphics process, pictures.
// GLES2::ReadPixels in it is the browser itself, which without a graphics card reads the finished canvas back: no fault of the page.
// The version that is online (branch main) knows no feet and no car: there --only bangkok,fly. Over Bangkok both fly 110 m high.
// This machine has no graphics card, so nothing is drawn from the beginning: every order to draw is counted and dropped. So are copies,
// clears and mipmaps, or the page would wait for a card of software that cannot keep up (numbers from before 28 December, 14:00 are with those waits). What is left is the page's own
// work, scripts and what they hand to the card. Triangles, calls and stretches (pieces of one call, WEBGL_multi_draw) are counted at the card's door:
// E.stat.tris counts whole shapes also where only the stretches in sight are drawn (js/stretch.js). frame: milliseconds of all that runs in a frame's callbacks, middle, slowest hundredth, slowest;
// Whether water is in sight is asked of the card, which says no here: reflections are not in these numbers (none of the ways runs along water).
// over 50: tasks longer than that, anywhere on the page's thread, and the longest. Triangles in millions and calls: middle and most of a frame.
const fs = require('fs'),
  path = require('path'),
  { chromium, devices } = require('playwright');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  flag = (k) => args.includes('--' + k) && !!args.splice(args.indexOf('--' + k), 1);
const SECS = +opt('secs', 60),
  ONLY = opt('only', '').split(',').filter(Boolean),
  OUT = opt('out', ''),
  JS = opt('js', ''),
  WAYS = JSON.parse(fs.readFileSync(opt('ways', path.join(__dirname, 'ways.json')))), // others: { place: { ref: [lon, lat], car, foot } }
  TASKS = +opt('tasks', 12), // --high N: who flies does so N metres above 0, for example 12, along a street as fast as a car
  // so many of the longest are told one by one
  NAMES = flag('names'),
  TRACE = flag('trace'), // (an environment variable of the same name prints where the traveller is)
  RUNG = opt('rung', ''),
  MEM = flag('mem'),
  OF = opt('of', ''),
  [url, who = 'both'] = args;
const REF = { bangkok: [100.5301, 13.7465], nan: [100.7705, 18.7755], 'doi suthep': [98.9216, 18.805] };
const DO = ['walk', 'drive', 'fly'];
const at = (L, q) => (L.length ? L[Math.min(L.length - 1, Math.floor(L.length * q))] : 0),
  up = (L) => [...L].sort((a, b) => a - b);

// in the page, before anything else
const before = () => {
  const R = (window.__fast = { on: false, still: true, frames: [], long: [], steer: null, tris: 0, calls: 0, bits: 0 });
  const count = (n, mode, times = 1) => {
    R.tris += (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0) * times;
    R.calls++;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      const last = R.frames.at(-1);
      if (R.on && last?.t !== t)
        try {
          R.steer?.(t); // whoever holds the wheel is not counted, and does not stop the page either
        } catch (e) {
          console.error('steer', e.message);
        }
      if (R.on && last?.t !== t) R.tris = R.calls = R.bits = 0;
      const a = performance.now();
      f(t);
      if (!R.on) return;
      const ms = performance.now() - a,
        { tris, calls, bits } = R;
      if (last?.t === t) Object.assign(last, { ms: last.ms + ms, tris, calls, bits });
      else R.frames.push({ t, at: a, ms, tris, calls, bits });
    });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (R.on) R.long.push([e.startTime, e.duration]);
  }).observe({ type: 'longtask', buffered: false });
  const G = WebGL2RenderingContext.prototype;
  // which argument is the number of corners, and which the number of copies
  const DRAW = {
    drawElements: [1],
    drawArrays: [2],
    drawElementsInstanced: [1, 4],
    drawArraysInstanced: [2, 3],
    drawRangeElements: [3],
  };
  for (const n in DRAW) {
    const was = G[n],
      [c, i] = DRAW[n];
    G[n] = function (...a) {
      count(a[c], a[0], i ? a[i] : 1);
      if (!R.still) was.apply(this, a);
    };
  }
  // Work of the card alone: a real one does it beside the page. The one made of software here needs 12 to 20 ms for the copy of the flying tuk-tuk's
  // smoothed picture, falls behind a little with every frame, and at some moment the page stood still for seconds until its queue was empty
  for (const n of [
    'blitFramebuffer',
    'generateMipmap',
    'clear',
    'clearBufferfv',
    'clearBufferiv',
    'clearBufferuiv',
    'clearBufferfi',
  ]) {
    const was = G[n];
    G[n] = function (...a) {
      if (!R.still) was.apply(this, a);
    };
  }
  // What the page reads back would be empty, and to the bird (js/bird/solid.js) empty means walls as high as the sky: far away and white, then
  const back = G.getBufferSubData;
  G.getBufferSubData = function (...a) {
    if (!R.still) return back.apply(this, a);
    new Uint8Array(a[2].buffer, a[2].byteOffset, a[2].byteLength).fill(255);
  };
  const ext = G.getExtension;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x && !x.__fast) {
      const P = Object.getPrototypeOf(x);
      if (!P.__fast)
        // corners and copies are lists there, each with where it begins; and how many entries
        for (const [k, c, i, n] of [
          ['multiDrawArraysWEBGL', 3, 0, 5],
          ['multiDrawElementsWEBGL', 1, 0, 6],
          ['multiDrawArraysInstancedWEBGL', 3, 5, 7],
          ['multiDrawElementsInstancedWEBGL', 1, 6, 8],
        ]) {
          const was = P[k];
          P[k] = function (...a) {
            const one = R.calls + 1;
            for (let q = 0; q < a[n]; q++) count(a[c][a[c + 1] + q], a[0], i ? a[i][a[i + 1] + q] : 1);
            R.calls = one;
            R.bits += a[n];
            if (!R.still) was.apply(this, a);
          };
        }
      P.__fast = true;
    }
    return x;
  };
};

// in the page: takes somebody along the way. The hands are the player's own: play.read fills play.input as the keys would
const begin = async ({ kind, line, ref, geo, high }) => {
  const R = window.__fast,
    { B } = window,
    old = !B.mods.play, // the city as it was before anybody could walk: only the bird
    play = B.mods.play?.play ?? { me: { y: 0 }, mode: 'fly' },
    { hypot, atan2, PI, min, max, abs } = Math,
    wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
    scene = (E, N) => {
      const [x, z] = B.ll(...ref); // the middle of the scene moves along
      return [x + E - geo[0], z - (N - geo[1])];
    };
  const P = [];
  for (let i = 0; i < line.length; i += 2) P.push([line[i], line[i + 1]]);
  const yaw0 = atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]);
  if (!old) await play.jump(P[0][0], P[0][1], { mode: 'foot', yaw: yaw0, found: true });
  for (let i = 0; i < 200 && !old && play.mode !== 'foot'; i++) await new Promise((r) => setTimeout(r, 300));
  R.go = false;
  const S = (R.state = { i: 1, back: 0, way: 0, top: 0, stuck: 0, was: null });
  const bird = B.mods.bird;
  if (kind === 'drive') {
    const [x, z] = scene(...P[0]);
    play.enter('drive', { ride: 'sedan', x, z, yaw: yaw0 });
    for (let i = 0; i < 200 && !play.ride; i++) await new Promise((r) => setTimeout(r, 200));
  }
  if (kind === 'fly') {
    if (old) {
      bird.enter({});
      const [x, z] = scene(...P[0]);
      bird.state.p.set(x, high, z);
      bird.state.yaw = -yaw0;
    } else play.enter('fly', { sudden: true });
    for (let i = 0; i < 100 && !bird.flying?.(); i++) await new Promise((r) => setTimeout(r, 200));
  }
  // the next point of the way that is further off than `ahead`
  const aim = (x, z, ahead) => {
    for (; S.i < P.length - 1; S.i++) {
      const [px, pz] = scene(...P[S.i]);
      if (hypot(px - x, pz - z) > ahead) break;
    }
    const [ax, az] = scene(...P[S.i]);
    return atan2(ax - x, -(az - z));
  };
  const read = play.read;
  let last = 0;
  const hands = (dt) => {
    read?.(dt);
    if (!R.go) return;
    const I = play.input,
      { me } = play;
    if (kind === 'walk' && play.mode === 'foot') {
      play.view.yaw = aim(me.x, me.z, 6);
      I.move[0] = 0;
      I.move[1] = 1;
      I.run = true;
    } else if (kind === 'drive' && play.mode === 'drive') {
      const v = hypot(me.vx, me.vz),
        off = wrap(aim(me.x, me.z, max(9, v * 0.9)) - me.yaw),
        want = abs(off) > 0.5 ? 6 : abs(off) > 0.2 ? 11 : 22; // metres a second
      I.steer = max(-1, min(1, off * 2.2));
      I.gas = v < want ? 1 : 0;
      I.back = v > want + 4 ? 1 : 0;
      I.brake = false;
    }
  };
  play.read = hands;
  R.steer = (t) => {
    const dt = min(0.1, (t - (last || t)) / 1000);
    last = t;
    if (play.read !== hands) play.read = hands;
    if (kind === 'fly') {
      const s = bird.state,
        a = aim(s.p.x, s.p.z, 60),
        low = B.E.landAt?.(s.p.x, s.p.z) ?? play.me.y;
      s.yaw += max(-0.7 * dt, min(0.7 * dt, wrap(-a - s.yaw)));
      s.v = 30;
      s.gam = 0;
      S.floor = low;
      s.p.y = max(s.p.y, (S.high ??= high || s.p.y + 60));
      if (high) s.p.y = high;
      if (!high && B.E.alt && B.E.alt() < 70) S.high += 25 * dt;
    }
    const q = kind === 'fly' ? bird.state.p : play.me;
    if (S.was && !(S.was.frame !== (S.was.frame = scene(0, 0)[0]))) {
      const l = hypot(q.x - S.was.x, q.z - S.was.z);
      if (l < 20) S.way += l;
      S.top = max(S.top, dt ? l / dt : 0);
      // against a wall, or at the end of a queue: set down thirty metres further on. (Bangkok's traffic stands, and this is about the road going by)
      S.stuck = l < (kind === 'drive' ? 3 : 0.4) * dt ? S.stuck + dt : 0;
      if (S.stuck > (kind === 'drive' ? 2.5 : 4) && kind !== 'fly') {
        S.stuck = 0;
        S.back++;
        let x = q.x,
          z = q.z,
          left = 30,
          yaw = 0;
        for (; left > 0 && S.i < P.length - 1;) {
          const [px, pz] = scene(...P[S.i]),
            d = hypot(px - x, pz - z);
          yaw = atan2(px - x, -(pz - z));
          const go = min(d, left);
          x += Math.sin(yaw) * go;
          z -= Math.cos(yaw) * go;
          left -= go;
          if (go === d) S.i++;
        }
        if (kind === 'drive' && play.ride?.put) play.ride.put(x, play.me.y + 0.3, z, PI / 2 - yaw);
        else if (kind === 'drive') play.enter('drive', { ride: 'sedan', x, z, yaw });
        else play.enter('foot', { x, z, yaw, again: true, sudden: true });
      }
    }
    S.was = { x: q.x, z: q.z, frame: scene(0, 0)[0] };
  };
  return { mode: play.mode, ride: play.ride?.id ?? null };
};

/** Functions of some files: all their time, and the longest one of them (with what it calls) ran without a break */
function longest(profile, from, files) {
  const node = new Map(profile.nodes.map((n) => [n.id, n])),
    above = new Map(),
    out = {};
  for (const n of profile.nodes) for (const c of n.children || []) above.set(c, n.id);
  let t = profile.startTime,
    run = {};
  profile.samples.forEach((id, i) => {
    t += profile.timeDeltas[i];
    if (t < from) return;
    const d = (profile.timeDeltas[i + 1] ?? 0) / 1000,
      now = {};
    for (let k = id; k !== undefined; k = above.get(k)) {
      const { functionName: f, url, lineNumber: l } = node.get(k).callFrame;
      if (!files.test(url)) continue;
      const q = `${f || '-'} ${url.replace(/^https?:\/\/[^/]+\/[^/]*\//, '').replace(/\?.*/, '')}:${l + 1}`;
      if (now[q]) continue;
      now[q] = (run[q] || 0) + d;
      const o = (out[q] ||= [0, 0]);
      o[0] += d;
      o[1] = Math.max(o[1], now[q]);
    }
    run = now;
  });
  return Object.entries(out);
}
/** Which functions the time went to: time in each and in what it calls, a function counted once a sample */
function told(profile, from, to, most) {
  const node = new Map(profile.nodes.map((n) => [n.id, n])),
    above = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) above.set(c, n.id);
  const name = (n) => {
      const { functionName: f, url, lineNumber: l } = n.callFrame,
        file = url.replace(/^https?:\/\/[^/]+\/[^/]*\//, '').replace(/\?.*/, '');
      return url ? `${f || '-'} ${file}:${l + 1}` : `(${(f || '-').replace(/[()]/g, '')})`;
    },
    own = {},
    all = {};
  let t = profile.startTime,
    sum = 0;
  profile.samples.forEach((id, i) => {
    t += profile.timeDeltas[i];
    if (t < from || t > to) return;
    const d = (profile.timeDeltas[i + 1] ?? 0) / 1000,
      first = name(node.get(id));
    if (first === '(idle)' || first === '(program)') return;
    sum += d;
    own[first] = (own[first] || 0) + d;
    const seen = new Set();
    for (let k = id; k !== undefined; k = above.get(k)) {
      const q = name(node.get(k));
      if (q[0] !== '(' && !seen.has(q)) (seen.add(q), (all[q] = (all[q] || 0) + d));
    }
  });
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, most); // prettier-ignore
  return { sum, own: top(own), all: top(all) };
}

/** Twice a second: what the page and each helper hold, nothing collected first -> the moment at which the process was largest */
async function holding(cdp) {
  const W = new Map(),
    asked = new Map();
  let id = 0,
    pids = [],
    rows = [],
    timer;
  cdp.on('Target.attachedToTarget', (e) => W.set(e.sessionId, e.targetInfo));
  cdp.on('Target.detachedFromTarget', (e) => W.delete(e.sessionId));
  cdp.on('Target.receivedMessageFromTarget', (e) => {
    const m = JSON.parse(e.message);
    asked.get(m.id)?.(m.result);
    asked.delete(m.id);
  });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const ask = (sessionId) =>
    new Promise((ok) => {
      const n = ++id;
      asked.set(n, ok);
      setTimeout(() => ok(null), 1500);
      const message = JSON.stringify({ id: n, method: 'Runtime.getHeapUsage' });
      cdp.send('Target.sendMessageToTarget', { sessionId, message }).catch(() => ok(null));
    });
  const rss = () => Math.max(0, ...pids.map((k) => { try { return +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${k}/status`, 'utf8'))[1] / 1024; } catch { return 0; } })); // prettier-ignore
  const look = async () => {
    const mb = rss(),
      own = await cdp.send('Runtime.getHeapUsage').catch(() => null),
      all = [...W],
      got = await Promise.all(all.map(([k]) => ask(k)));
    rows.push({ mb, own, helpers: all.map(([, t], i) => [t.title.replace(/^https?:.*\/js\//, ''), got[i]]) });
  };
  return {
    begin(mine) {
      pids = mine;
      rows = [];
      clearInterval(timer);
      timer = setInterval(look, 500);
    },
    told() {
      clearInterval(timer);
      if (!rows.length) return '';
      const top = rows.reduce((a, b) => (b.mb > a.mb ? b : a)),
        n = (h) =>
          h
            ? `${(h.usedSize / 1e6).toFixed(0)} (room ${(h.totalSize / 1e6).toFixed(0)}) + ${(h.backingStorageSize / 1e6).toFixed(0)}`
            : '?',
        size = (h) => (h ? h.totalSize + h.backingStorageSize : 0),
        L = [['page', top.own], ...top.helpers].sort((a, b) => size(b[1]) - size(a[1])),
        sum = L.reduce((a, [, h]) => a + size(h) / 1e6, 0);
      return `   at the highest, ${top.mb.toFixed(0)} MB (first ${rows[0].mb.toFixed(0)}, last ${rows.at(-1).mb.toFixed(0)}): scripts + arrays ${sum.toFixed(0)}, the rest is the browser's\n` + L.map(([k, h]) => `      ${k}: ${n(h)}`).join('\n'); // prettier-ignore
    },
  };
}
/** Starts a trace of the whole browser -> a function that ends it and hands over the events */
async function tracing(b) {
  const s = await b.newBrowserCDPSession(),
    all = [];
  s.on('Tracing.dataCollected', (m) => m.value.forEach((e) => all.push(e)));
  const categories = 'toplevel,devtools.timeline,disabled-by-default-devtools.timeline,v8,disabled-by-default-v8.gc,gpu,cc,loading,blink.user_timing,__metadata'; // prettier-ignore
  await s.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: categories.split(',') } }); // prettier-ignore
  return async () => {
    const done = new Promise((ok) => s.once('Tracing.tracingComplete', ok));
    await s.send('Tracing.end');
    await done;
    await s.detach();
    return all;
  };
}
/** Every task over 50 ms of the page's thread: what lay in it, by its own time, and what the other threads were busy with meanwhile */
function inTasks(events) {
  const names = new Map(events.filter((e) => e.name === 'thread_name').map((e) => [e.pid + '.' + e.tid, e.args.name])),
    kind = new Map(events.filter((e) => e.name === 'process_name').map((e) => [e.pid, e.args.name])),
    of = (e) => e.pid + '.' + e.tid,
    X = events.filter((e) => e.ph === 'X' && e.dur > 0),
    lines = [];
  // the page's thread is the one with the most frames asked for
  const n = {};
  for (const e of X) if (e.name === 'FireAnimationFrame') n[of(e)] = (n[of(e)] || 0) + 1;
  const main = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!main) return ['no frames in the trace, ' + events.length + ' events'];
  const mine = X.filter((e) => of(e) === main).sort((a, b) => a.ts - b.ts || b.dur - a.dur),
    start = mine[0].ts,
    say = (e) => {
      const d = e.args?.data ?? {},
        f = d.functionName || d.url?.split('/').slice(-2).join('/') || e.args?.type || e.args?.src_func || '';
      return e.name + (f ? ' ' + f : '');
    };
  // time in each, less what lies in it
  const own = (L, a, z) => {
    const out = {},
      open = [];
    for (const e of L) {
      const s = Math.max(a, e.ts),
        t = Math.min(z, e.ts + e.dur);
      if (t <= s) continue;
      while (open.length && open.at(-1).t <= s) open.pop();
      const k = say(e),
        d = (t - s) / 1000;
      out[k] = (out[k] || 0) + d;
      if (open.length) out[open.at(-1).k] -= Math.min(d, (open.at(-1).t - s) / 1000);
      open.push({ t, k });
    }
    return Object.entries(out).filter(([, v]) => v >= 3).sort((p, q) => q[1] - p[1]).slice(0, 7).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '); // prettier-ignore
  };
  const others = new Map();
  for (const e of X) if (of(e) !== main) (others.get(of(e)) || others.set(of(e), []).get(of(e))).push(e);
  for (const L of others.values()) L.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  let end = 0;
  for (const e of mine) {
    if (e.dur < 50e3 || e.ts < end) continue; // the outermost of what is nested
    end = e.ts + e.dur;
    const cpu = e.tdur === undefined ? '' : `, ${(e.tdur / 1000).toFixed(0)} of them at work`;
    lines.push(`${(e.dur / 1000).toFixed(0)} ms at ${((e.ts - start) / 1e6).toFixed(1)} s${cpu}: ${own(mine, e.ts, end)}`);
    for (const [k, L] of others) {
      const said = own(L, e.ts, end);
      if (said) lines.push(`      ${kind.get(+k.split('.')[0]) || ''} ${names.get(k) || k}: ${said}`);
    }
  }
  return lines;
}

(async () => {
  const { geo } = await import('../../../js/land/frame.js');
  const rows = [];
  for (const kindOf of who === 'both' ? ['phone', 'desk'] : [who]) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
    for (const [place, W] of Object.entries(WAYS)) {
      const names = ONLY.length ? DO.filter((d) => (ONLY.includes(d) || !ONLY.some((q) => DO.includes(q))) && (ONLY.includes(place) || !ONLY.some((q) => q in WAYS))) : DO; // prettier-ignore
      if (!names.length) continue;
      const c = await b.newContext(kindOf === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }), // prettier-ignore
        p = await c.newPage(),
        wrong = [];
      p.setDefaultTimeout(400e3);
      // what the page's own process holds, its helpers with it, the graphics side not; the highest since it was last asked for
      const mine = (await (await b.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id); // prettier-ignore
      let peak = 0;
      const look = setInterval(() => {
        for (const id of mine)
          try {
            peak = Math.max(peak, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${id}/status`, 'utf8'))?.[1] || 0) / 1024);
          } catch {} // it is gone
      }, 200);
      p.on('pageerror', (e) => wrong.push(e.message.slice(0, 160)));
      p.on('console', (m) => m.type() === 'error' && wrong.push(m.text().slice(0, 160)));
      await p.addInitScript(before);
      await p.goto(url, { waitUntil: 'commit' });
      await p.waitForFunction(() => (window.B?.mods?.play?.play?.jump || (window.B?.mods?.bird && !window.B.mods.play)) && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
      await p.evaluate((n) => {
        const g = window.B.gov,
          F = window.__fast;
        if (!g) return;
        const was = g.apply;
        F.rungs = [];
        g.apply = (r) => (F.on && F.rungs.push(r), was(r));
        if (n !== '') ((g.frame = () => {}), g.go(+n));
      }, RUNG);
      if (JS) await p.evaluate(`(async () => {${JS}})()`);
      const cdp = await c.newCDPSession(p);
      const mem = MEM && (await holding(cdp, p));
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
      for (const kind of names) {
        const on = await p.evaluate(begin, { kind, line: kind === 'walk' ? W.foot : W.car, ref: (W.ref || REF[place]), geo: geo(...(W.ref || REF[place])), high: +opt('high', place === 'bangkok' ? 110 : 0) }); // prettier-ignore
        // the arrival itself is another table: until everything stands, 45 s at the most
        await p.evaluate(async () => {
          const { E } = window.B,
            t = performance.now();
          for (let calm = 0; calm < 8 && performance.now() - t < 45000;) {
            await new Promise((r) => setTimeout(r, 250));
            calm = E.stat.want === 0 && (!E.idle || E.idle()) ? calm + 1 : 0;
          }
          window.__fast.go = true;
        });
        if (NAMES) await cdp.send('Profiler.start');
        const trace = TRACE && (await tracing(b));
        // 5 ms that nobody else spends: ties the clock of the profile to the clock of the page
        peak = 0;
        mem?.begin?.(mine);
        const t0 = await p.evaluate(() => {
          const R = window.__fast;
          R.frames.length = R.long.length = 0;
          const a = performance.now();
          (function __mark() {
            while (performance.now() - a < 5);
          })();
          if (window.B.gov) R.rungs = [window.B.gov.level];
          R.on = true;
          return a;
        });
        if (process.env.TRACE)
          for (let i = 0; i < SECS; i += 2) {
            await p.waitForTimeout(2000);
            console.log('  ', await p.evaluate(() => { const { play } = window.B.mods.play, { me, input: I } = play, S = window.__fast.state; return [play.mode, me.x, me.z, me.yaw, me.vx, me.vz, I.steer, I.gas, I.back, S.i, S.way, S.stuck, S.back].map((v) => (typeof v === 'number' ? +v.toFixed(2) : v)).join(' '); })); // prettier-ignore
          }
        else await p.waitForTimeout(SECS * 1000);
        const r = await p.evaluate(() => {
          const R = window.__fast,
            { frames, long, state } = R;
          R.on = false;
          R.steer = null;
          return { frames, long, rungs: R.rungs ?? [], state: { ...state }, mode: window.B.mods.play?.play.mode ?? 'fly' };
        });
        const mb = Math.round(peak);
        const held = mem && (await mem.told());
        const row = {
          mb,
          who: kindOf,
          place,
          kind,
          mode: r.mode,
          ride: on.ride,
          way: Math.round(r.state.way),
          back: r.state.back,
          rungs: r.rungs,
        };
        const ms = up(r.frames.map((f) => f.ms)),
          T = up(r.frames.map((f) => f.tris || 0)),
          K = up(r.frames.map((f) => f.calls || 0)),
          B = up(r.frames.map((f) => f.bits || 0)),
          L = r.long.filter((q) => q[1] >= 50);
        Object.assign(row, { frames: ms.length, mid: +at(ms, 0.5).toFixed(1), slow: +at(ms, 0.99).toFixed(1), worst: +at(ms, 1).toFixed(0), long: L.length, longest: Math.round(Math.max(0, ...L.map((q) => q[1]))), tris: [at(T, 0.5), at(T, 1)].map((v) => +(v / 1e6).toFixed(2)), calls: [at(K, 0.5), at(K, 1)], bits: [at(B, 0.5), at(B, 1)], wrong: [...new Set(wrong.splice(0))].slice(0, 40) }); // prettier-ignore
        rows.push(row);
        console.log(`${kindOf.padEnd(6)}${place.padEnd(11)}${kind.padEnd(6)} frame ${row.mid} / ${row.slow} / ${row.worst} ms, over 50: ${row.long} (longest ${row.longest}), ${row.tris.join(' / ')} M, ${row.calls.join(' / ')} calls, ${row.bits.join(' / ')} stretches, ${row.mb} MB, rung ${row.rungs.join(' > ')}; ${row.way} m in ${row.frames} frames, set down again ${row.back}${row.mode === { walk: 'foot', drive: 'drive', fly: 'fly' }[kind] ? '' : ', NOT ' + kind + ' but ' + row.mode}${row.wrong.length ? '\n   ' + row.wrong.join('\n   ') : ''}`); // prettier-ignore
        if (held) console.log(held);
        if (NAMES) {
          const { profile } = await cdp.send('Profiler.stop');
          const mark = profile.nodes.filter((n) => n.callFrame.functionName === '__mark').map((n) => n.id);
          let t = profile.startTime,
            zero = null;
          profile.samples.forEach((id, i) => ((t += profile.timeDeltas[i]), mark.includes(id) && (zero ??= t)));
          const clock = (v) => (zero ?? profile.startTime) + (v - t0) * 1000,
            whole = told(profile, clock(t0 + 5), Infinity, 45);
          row.names = { own: whole.own, all: whole.all, sum: whole.sum };
          const n = ms.length || 1;
          console.log(`   ${(whole.sum / n).toFixed(2)} ms a frame; in the function itself:`);
          for (const [k, v] of whole.own.slice(0, 18)) console.log(`   ${(v / n).toFixed(3).padStart(8)}  ${k}`);
          console.log('   and with all it calls:');
          for (const [k, v] of whole.all.slice(0, 40)) console.log(`   ${(v / n).toFixed(3).padStart(8)}  ${k}`);
          if (OF) {
            const L = longest(profile, clock(t0), new RegExp(OF));
            console.log(`   ${OF}: a frame, and the longest stretch`);
            for (const [k, v] of L.sort((a, b) => b[1][1] - a[1][1]).slice(0, 40)) console.log(`   ${(v[0] / n).toFixed(3).padStart(8)} ${v[1].toFixed(1).padStart(6)}  ${k}`); // prettier-ignore
          }
          row.tasks = L.sort((a, b) => b[1] - a[1])
            .slice(0, TASKS)
            .map(([a, d]) => {
              // prettier-ignore
              const q = told(profile, clock(a), clock(a + d), 14);
              return { at: +((a - t0) / 1000).toFixed(1), ms: Math.round(d), all: q.all.map(([k, v]) => [k, Math.round(v)]), own: q.own.slice(0, 5).map(([k, v]) => [k, Math.round(v)]) }; // prettier-ignore
            });
          for (const q of row.tasks) console.log(`   ${q.ms} ms at ${q.at} s: ${q.all.filter(([, v]) => v > 0.2 * q.ms).map(([k, v]) => `${k} ${v}`).join(' > ')} | itself: ${q.own.map(([k, v]) => `${k} ${v}`).join(', ')}`); // prettier-ignore
        }
        if (trace) for (const l of inTasks(await trace())) console.log('   ' + l);
        if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));
      }
      clearInterval(look);
      await c.close();
    }
    await b.close();
  }
  process.exit(0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
