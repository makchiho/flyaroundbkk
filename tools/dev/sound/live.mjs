// The real city in a real browser with the sound on, and a tape on what leaves the desk. The game runs at the speed of life, pictures are not
// drawn (without a graphics card they would hold up everything), so what is on the tape is what a player hears.
//   node tools/dev/sound/live.mjs open [port] ["&w=rain"] &     opens the page (a minute) and keeps it; port 8811 if nothing is said
//   node tools/dev/sound/live.mjs NAME '{...}' [port]           records one scene to $W/live-NAME.wav and prints what was heard
//   node tools/dev/sound/live.mjs cost [port]                   what the sound costs now, 25 s      ... stack [port]   where the page is busy
//   node tools/dev/sound/live.mjs steps [port]                  what it takes of single frames, 25 s: milliseconds of its update (middle, slowest hundredth, worst),
//                                                               by what it calls; all that took more than 1 ms beside it; audio nodes made a second.
//                                                               ISOLATED=8801 before 'open': the page from a server that isolates it, else the clock counts in tenths
//   node tools/dev/sound/live.mjs trace [port]                  which audio nodes take how much of a core
//   PHONE=1 before 'open'  the desk of a phone (fewer voices) instead of that of a laptop
//   node tools/dev/sound/live.mjs reload [port]                 after a change of the code        ... quit [port]
// A scene: { at: [lon, lat, yaw] or en: [E, N, yaw], mode: 'foot', how: {}, hour: 21, sec: 25, warm: 8, js: 'code before the tape runs',
//   free: true for a boat, which wants no lane;   'auto=12' drives by itself along the street at 12 m/s;   do: [[seconds, 'w run'], [2, 'gas=1 steer=0.2 horn']] }     what the hands do from the first moment of the tape, words as in play.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const W = (process.env.THAI || process.env.HOME + '/thai') + '/work/sound',
  [what, ...rest] = process.argv.slice(2),
  port = +(rest.find((a) => /^\d{4,5}$/.test(a)) || 8811);

// ---- what runs in the page ----
async function prepare(PHONE) {
  const get = (p) => import(new URL(p, document.baseURI).href),
    m = await get('js/play/index.js'),
    [{ updateMods }, sound, desk, frame, { clock }] = await Promise.all(
      ['js/mods.js', 'js/mod/sound.js', 'js/sound/mixer.js', 'js/land/frame.js', 'js/play/online/clock.js'].map(get),
    ),
    { play, walk, solid, camera } = m,
    { E, C, Tr } = B,
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Object.assign(window, { E, C, Tr, play, walk, solid, camera, sound, desk, frame, clock, get });
  const hand = { move: [0, 0], look: [0, 0] },
    once = new Set();
  play.read = () => {
    const i = play.input;
    for (const k of ['run', 'brake', 'horn']) i[k] = !!hand[k];
    for (const k of ['jump', 'use', 'lights', 'view', 'reset']) i[k] = once.delete(k);
    i.move = [...hand.move];
    i.look = [0, 0];
    i.steer = hand.steer ?? hand.move[0];
    i.gas = hand.gas ?? Math.max(0, hand.move[1]);
    i.back = hand.back ?? Math.max(0, -hand.move[1]);
    i.kind = 'keys';
    if (hand.auto) pilot(i, hand.auto);
  };
  // somebody who drives: along the lanes of the traffic, slower in bends, not into whoever is in front (as in tools/dev/drive/stage.js)
  const net = await get('js/traffic/net.js'),
    { hypot, atan2, min, max, abs, sin, cos, PI } = Math,
    wrap = (q) => q - 2 * PI * Math.round(q / 2 / PI),
    fits = (w) => w.lanes.some((l) => !l.moto) && w.e.c < 3.5,
    on = (w, p) => {
      const l = w.lanes.filter((l) => !l.moto);
      return net.at(w, max(0.1, min(w.len - 0.1, p)), l[l.length >> 1].o, [0, 0, 0, 0]);
    },
    after = (w) => (w.to.out || []).filter((q) => q.e !== w.e && fits(q)).sort((a, b) => abs(turn(w, a)) - abs(turn(w, b)))[0],
    dir = (w, p) => ((a, b) => atan2(b[0] - a[0], b[1] - a[1]))(on(w, p), on(w, p + 2)),
    turn = (a, b) => wrap(dir(b, 1) - dir(a, a.len - 4));
  // the nearest lane: [way, metres along it]
  const lane = (free = 0) => {
    let best = 1e9,
      out = null;
    for (const l of net.edges.values())
      for (const e of l)
        for (const w of e.ways)
          if (fits(w) && w.len > 25)
            for (let s = 4; s < w.len - 10; s += 4) {
              const q = on(w, s),
                d = hypot(q[0] - play.me.x, q[1] + play.me.z) + (free ? 0 : 6 * abs(wrap(dir(w, s) - play.me.yaw)));
              if (d < best) ((best = d), (out = [w, s]));
            }
    return out;
  };
  let way = null;
  const pilot = (i, want) => {
    const { me } = play,
      v = hypot(me.vx, me.vz);
    way ??= lane();
    if (!way) return;
    let [w, p] = way,
      best = 1e9;
    for (let s = p - 3, p0 = p; s < p0 + 10; s += 0.5) {
      const a = on(w, s),
        d = hypot(a[0] - me.x, a[1] + me.z);
      if (d < best) ((best = d), (p = s));
    }
    const next = after(w);
    if (p > w.len - 6) {
      if (!next) return void (way = lane());
      [w, p] = [next, 0];
    }
    way = [w, p];
    const see = (d) => (p + d < w.len || !next || next === w ? on(w, p + d) : on(next, p + d - w.len)),
      to = (a) => wrap(atan2(a[0] - me.x, a[1] + me.z) - me.yaw),
      a = see(5 + v * 0.55),
      bend = abs(to(see((5 + v * 0.55) * 2.2)));
    let vt = want / (1 + bend * 3.2);
    const c = sin(me.yaw),
      s = -cos(me.yaw);
    for (const b of play.vehicles.solids(me.x, me.z, 40)) {
      const x = b.x - me.x,
        z = b.z - me.z,
        u = x * c + z * s;
      if (u > 1 && abs(z * c - x * s) < b.hw + 0.8) vt = min(vt, max(0, (u - b.hl - 4) * 0.6));
    }
    i.steer = max(-1, min(1, to(a) * 2.2));
    i.move = [0, 0];
    i.gas = v < vt ? min(1, (vt - v) * 0.6 + 0.15) : 0;
    i.back = v > vt + 1 ? min(1, (v - vt) * 0.25) : 0;
  };
  const L = (window.L = { no: 0, hand, ms: 0, own: 0, n: 0, worst: 0, late: 0, script: null, t: 0, bad: [] });
  const say = console.error;
  console.error = (...a) => (L.bad.push(a.join(' ').slice(0, 300)), say(...a));
  // the sound's own share of the time: its update is one of the parts
  L.hands = (words) => {
    Object.assign(hand, {
      move: [0, 0],
      run: false,
      brake: false,
      horn: false,
      steer: undefined,
      gas: undefined,
      back: undefined,
      auto: 0,
    });
    for (const w of words.split(/\s+/).filter(Boolean)) {
      const [k, v] = w.split('='),
        n = v === undefined ? 1 : +v;
      if (k === 'w') hand.move[1] = 1;
      else if (k === 's') hand.move[1] = -1;
      else if (k === 'a') hand.move[0] = -1;
      else if (k === 'd') hand.move[0] = 1;
      else if (k === 'yaw') camera.view.yaw = (n * Math.PI) / 180;
      else if (/^(steer|gas|back|auto)$/.test(k)) hand[k] = n;
      else if (/^(run|brake|horn)$/.test(k)) hand[k] = true;
      else once.add(k);
    }
  };
  // what the sound takes of every single frame, and whatever else it does on the page's own time
  const { mods } = await get('js/mods.js'),
    { hooks } = await get('js/hooks.js'),
    T = (L.took = { update: [], other: {}, slow: [] }),
    timed = (what, f) =>
      function (...a) {
        const t = performance.now(),
          out = f.apply(this, a),
          ms = performance.now() - t;
        if (what === 'update') T.update.push(ms);
        else {
          const q = (T.other[what] ??= [0, 0, 0]);
          ((q[0] += ms), (q[1] = Math.max(q[1], ms)), q[2]++);
        }
        if (ms > 1) T.slow.push(`${((t - T.from) / 1000).toFixed(1)}s ${what} ${ms.toFixed(1)}`);
        return out;
      },
    update = timed('update', sound.update);
  mods.sound = new Proxy({}, { get: (_, k) => (k === 'update' ? update : sound[k]), has: (_, k) => k in sound });
  // each of those who take turns, by the beginning of what it does
  for (const q of sound.probe.rota?.all ?? [])
    q.job = timed('turn: ' + String(q.job).replace(/\s+/g, ' ').replace(/^\(\w*\) => [{(]*\s*/, '').slice(0, 34), q.job); // prettier-ignore
  hooks.cell.forEach((f, i) => /houses\.set/.test(f) && (hooks.cell[i] = timed('a cell of the map', f)));
  const setter = (C, k) => {
    const d = Object.getOwnPropertyDescriptor(C.prototype, k);
    Object.defineProperty(C.prototype, k, { ...d, set: timed(`${C.name}.${k}`, d.set) });
  };
  setter(ConvolverNode, 'buffer');
  setter(AudioBufferSourceNode, 'buffer');
  AudioBuffer.prototype.copyToChannel = timed('copyToChannel', AudioBuffer.prototype.copyToChannel);
  BaseAudioContext.prototype.createBuffer = timed('createBuffer', BaseAudioContext.prototype.createBuffer);
  let last = performance.now();
  const step = () => {
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    if (now - last > 150) L.late++;
    last = now;
    if (L.script && L.script.length) {
      if (L.t <= 0) ((L.t = L.script[0][0]), L.hands(L.script[0][1]));
      if ((L.t -= dt) <= 0) (L.script.shift(), L.script.length || L.hands(''));
    }
    updateMods(dt, E.camera.position);
    C.update(dt);
    E.stream(E.camera.position, C.t);
    Tr.update(dt, E.camera.position);
    E.camera.updateMatrixWorld();
    const ms = performance.now() - now;
    L.ms += ms;
    L.n++;
    L.worst = Math.max(L.worst, ms);
  };
  // Nothing is ever shown here, so nothing makes the page wait for the card: the shadows of the animals, drawn anew at every step, piled up in
  // the software driver until the page stood still for minutes. They are left out
  const draw = E.renderer.render;
  E.renderer.render = function (...a) {
    if (!new Error().stack.includes('animals/show.js')) return draw.apply(this, a);
  };
  setInterval(step, 25);
  // the tape
  // the page is a light one, for a phone; the desk shall be that of a laptop all the same, unless PHONE=1 says otherwise
  const near = E.Q.near;
  if (!PHONE) E.Q.near = 3200;
  const does = await sound.on();
  E.Q.near = near;
  if (!does) throw Error('no sound: ' + sound.failed);
  const code = `registerProcessor('tape',class extends AudioWorkletProcessor{constructor(){super();this.b=[];this.on=false;this.port.onmessage=(e)=>{this.on=e.data}}
    process([i],[o]){if(this.on){const n=o[0].length;const l=i[0]||new Float32Array(n),r=i[1]||l;this.b.push(l.slice(),r.slice());if(this.b.length>=64){this.port.postMessage(this.b);this.b=[]}}return true}})`;
  await desk.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  const tape = new AudioWorkletNode(desk.ctx, 'tape', { outputChannelCount: [2] }),
    mute = desk.ctx.createGain();
  mute.gain.value = 0;
  L.tape = (on) => (on ? desk.an.connect(tape) : desk.an.disconnect(tape));
  desk.an.connect(tape).connect(mute).connect(desk.ctx.destination);
  tape.port.onmessage = ({ data }) => L.reel.push(...data);
  L.reel = [];
  L.heard = {};
  desk.count.tell = (name, loud, v) => {
    const q = (L.heard[name] ??= [0, 0]);
    q[0]++;
    L.when?.push(
      `${((performance.now() - L.from) / 1000).toFixed(1)} ${name} ${(20 * Math.log10(loud || 1e-9)).toFixed(0)}${v?.shut > 0.5 ? ' (behind a wall)' : ''}`,
    );
    q[1] = Math.max(q[1], loud);
  };
  L.scene = async (s) => {
    const secs = s.sec ?? 25;
    L.no++;
    L.script = null;
    L.hands('');
    L.bad = [];
    sound.radio.off();
    if (s.hour !== undefined) E.setHour(s.hour);
    let how = { ...s.how };
    if (s.en || s.at) {
      const p = s.en ?? s.at,
        [ee, nn] = s.en ? p : [frame.O.x + B.ll(p[0], p[1])[0], -(frame.O.z + B.ll(p[0], p[1])[1])];
      if (play.mode !== 'map') play.enter('map');
      const [x, z] = frame.toScene(ee, nn);
      C.t.set(x, 0, z);
      if (play.jump)
        await play.jump(ee, nn, { mode: s.mode || 'foot', ...(p[2] !== undefined && { yaw: (p[2] * Math.PI) / 180 }), ...how });
      else play.enter(s.mode || 'foot', { x, z, ...how });
    } else if (s.mode) play.enter(s.mode, how);
    // until it has all come and the player stands
    for (let k = 0; k < 160; k++) {
      await wait(150);
      if (k > 8 && !E.stat.want && E.idle() && (play.mode !== 'foot' || walk.body.time > 0)) break;
    }
    if (s.mode === 'drive' && !s.free) {
      // onto the nearest lane of the traffic
      let q = null;
      for (let k = 0; k < 40 && !(q = lane(1)); k++) await wait(300);
      if (q) {
        const a = on(...q);
        way = q;
        play.enter('drive', { ...how, again: true, x: a[0], z: -a[1], y: a[2] + 0.05, yaw: dir(...q) });
      }
      await wait(1500);
    }
    if (s.js) s.out = await (0, eval)(`(async()=>{${s.js}})()`);
    await wait((s.warm ?? 8) * 1000);
    Object.assign(L, { ms: 0, n: 0, worst: 0, late: 0, reel: [], heard: {}, when: [], from: performance.now() });
    const from = { x: play.me.x, z: play.me.z },
      c0 = desk.ctx.currentTime,
      p0 = performance.now(),
      seen = [];
    tape.port.postMessage(true);
    L.script = s.do ? s.do.map((q) => [...q]) : null;
    L.t = 0;
    for (let k = 0; k < secs; k++) {
      await wait(1000);
      seen.push({ v: +Math.hypot(play.me.vx, play.me.vz).toFixed(1), ...desk.count, tell: undefined });
    }
    tape.port.postMessage(false);
    await wait(100);
    const n = L.reel.length / 2,
      Q = L.reel[0]?.length ?? 128,
      out = new Int16Array(n * Q * 2);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < Q; j++)
        for (let c = 0; c < 2; c++) out[(i * Q + j) * 2 + c] = Math.max(-1, Math.min(1, L.reel[i * 2 + c][j])) * 32767;
    L.reel = [];
    const b = new Uint8Array(out.buffer);
    let str = '';
    for (let i = 0; i < b.length; i += 32768) str += String.fromCharCode(...b.subarray(i, i + 32768));
    const w = sound.probe.world || {},
      f = (o) =>
        Object.fromEntries(
          Object.entries(o || {})
            .filter((e) => e[1] > 0.01)
            .map(([k, v]) => [k, +v.toFixed(2)]),
        );
    return {
      pcm: btoa(str),
      rate: desk.ctx.sampleRate,
      info: {
        out: s.out,
        mode: play.mode + (play.mode === 'foot' ? ':' + walk.body.mode : ''),
        ride: play.ride?.id,
        kind: solid.ground(play.me.x, play.me.z, play.me.y).kind,
        gone: Math.round(Math.hypot(play.me.x - from.x, play.me.z - from.z)),
        speeds: seen.map((q) => q.v).join(' '),
        clock: +((desk.ctx.currentTime - c0) / ((performance.now() - p0) / 1000)).toFixed(3),
        world: {
          room: w.room,
          region: w.region,
          hour: w.hour,
          town: +(w.town ?? 0).toFixed(2),
          road: +(w.road ?? 0).toFixed(2),
          trees: +(w.trees ?? 0).toFixed(2),
          wind: +(w.wind ?? 0).toFixed(2),
          sea: Math.round(w.sea),
          near: f(w.near),
        },
        beds: f(sound.probe.level),
        most: Object.fromEntries(['shots', 'loops', 'engines', 'beds'].map((k) => [k, Math.max(...seen.map((q) => q[k]))])),
        dropped: desk.count.dropped,
        MB: +(desk.count.bytes / 1e6).toFixed(1),
        mostMB: +(Math.max(...seen.map((q) => q.bytes)) / 1e6).toFixed(1),
        stock: desk
          .stock()
          .slice(0, 14)
          .map((q) => q.join(' '))
          .join(', '),
        heard: Object.fromEntries(Object.entries(L.heard).sort((a, b) => b[1][1] - a[1][1]).map(([k, q]) => [k, `${q[0]}x ${(20 * Math.log10(q[1] || 1e-9)).toFixed(0)}`])), // prettier-ignore
        when: L.when.filter((w) => !/bird|talk|indicator/.test(w)).join(', '),
        frame: { ms: +(L.ms / L.n).toFixed(2), worst: Math.round(L.worst), late: L.late, fps: Math.round(L.n / secs) },
        bad: L.bad,
      },
    };
  };
  return { mode: play.mode, jump: !!play.jump, rate: desk.ctx.sampleRate };
}

// what the sound costs, in per cent of one core: the main thread by a profile, the other threads by the clock of the system
async function cost(p, sec) {
  const threads = () => {
      const T = {};
      for (const pid of fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)))
        try {
          if (!fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('--type=')) continue;
          for (const t of fs.readdirSync(`/proc/${pid}/task`)) {
            const s = fs.readFileSync(`/proc/${pid}/task/${t}/stat`, 'utf8'),
              name = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')),
              f = s.slice(s.lastIndexOf(')') + 2).split(' ');
            if (/audio|worker|worklet/i.test(name)) T[`${name} ${t}`] = +f[11] + +f[12];
          }
        } catch {} // it has ended meanwhile
      return T;
    },
    c = await p.context().newCDPSession(p);
  await c.send('Profiler.enable');
  await c.send('Profiler.setSamplingInterval', { interval: 500 });
  const a = threads();
  await c.send('Profiler.start');
  await new Promise((f) => setTimeout(f, sec * 1000));
  const { profile } = await c.send('Profiler.stop'),
    b = threads(),
    own = {},
    N = new Map(profile.nodes.map((n) => [n.id, n])),
    up = new Map(profile.nodes.flatMap((n) => (n.children || []).map((k) => [k, n.id])));
  await c.detach();
  // whatever is called from the file of the sound belongs to the sound
  const mine = new Map(),
    of = (id) => {
      if (!mine.has(id)) mine.set(id, /js\/(mod\/sound|sound\/|play\/radio)/.test(N.get(id).callFrame.url) ? N.get(id).callFrame.functionName : up.has(id) ? of(up.get(id)) : null); // prettier-ignore
      return mine.get(id);
    };
  profile.samples.forEach((id, i) => {
    const f = of(id);
    if (f !== null) own[f] = (own[f] || 0) + profile.timeDeltas[i] / 1e4 / sec;
  });
  const list = (o) => Object.fromEntries(Object.entries(o).filter((e) => e[1] > 0.05).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => [k, +v.toFixed(2)])); // prettier-ignore
  return {
    main: +Object.values(own)
      .reduce((x, y) => x + y, 0)
      .toFixed(2),
    by: list(own),
    threads: list(Object.fromEntries(Object.keys(b).map((k) => [k, (b[k] - (a[k] ?? 0)) / sec]))), // a tick is a hundredth of a second
  };
}
// single frames: how long the sound's update takes, and which of the functions it calls takes how much of it
async function steps(p, sec) {
  const c = await p.context().newCDPSession(p),
    made = () => p.evaluate(() => Object.fromEntries(Object.entries(NODES).map(([k, s]) => [k, s.size])));
  await c.send('Profiler.enable');
  await c.send('Profiler.setSamplingInterval', { interval: 100 });
  const a = await made();
  // since the page was opened, or since the last time: the arrival is in it
  const sums = (took) => Object.fromEntries(Object.entries(took.other).map(([k, [sum, most, n]]) => [k, `${n}x, ${sum.toFixed(1)} ms in all, at most ${most.toFixed(2)}`])), // prettier-ignore
    came = await p.evaluate(() => L.took),
    arriving = { ...sums(came), 'update at most': +came.update.reduce((x, y) => Math.max(x, y), 0).toFixed(2) };
  await p.evaluate(() => Object.assign(L.took, { update: [], other: {}, slow: [], from: performance.now() }));
  await new Promise((f) => setTimeout(f, sec * 1000));
  const took = await p.evaluate(() => ({ ...L.took, isolated: crossOriginIsolated, count: { ...desk.count, tell: undefined } })),
    b = await made();
  // the profile afterwards: it makes everything slower
  await c.send('Profiler.start');
  await new Promise((f) => setTimeout(f, 15000));
  const { profile } = await c.send('Profiler.stop'),
    N = new Map(profile.nodes.map((n) => [n.id, n])),
    up = new Map(profile.nodes.flatMap((n) => (n.children || []).map((k) => [k, n.id]))),
    share = {};
  await c.detach();
  profile.samples.forEach((id, i) => {
    const way = [];
    for (let q = id; q; q = up.get(q)) way.push(N.get(q).callFrame);
    const top = way.findLastIndex((f) => f.functionName === 'update' && /js\/mod\/sound/.test(f.url));
    if (top < 0) return;
    for (const depth of [1, 2]) {
      const n = way.slice(Math.max(0, top - depth), top).reverse().map((f) => f.functionName || '?').join(' > ') || '(itself)'; // prettier-ignore
      if (way[top - depth]) share[n] = (share[n] || 0) + profile.timeDeltas[i];
    }
  });
  const ms = took.update.sort((x, y) => x - y),
    at = (q) => +(ms[Math.min(ms.length - 1, Math.floor(ms.length * q))] ?? 0).toFixed(3),
    all = Object.values(share).reduce((x, y) => x + y, 0) || 1;
  return {
    update: { frames: ms.length, mean: +(ms.reduce((x, y) => x + y, 0) / ms.length).toFixed(3), middle: at(0.5), p90: at(0.9), p99: at(0.99), worst: at(1) },
arriving,
    beside: sums(took),
    'slow arriving': came.slow.filter((q) => +q.split(' ').at(-1) > 4).join(', '),
    slow: took.slow.join(', '),
    clock: took.isolated ? 'fine' : 'only tenths of a millisecond',
    'made a second': Object.fromEntries(Object.entries(b).map(([k, n]) => [k, +((n - (a[k] ?? 0)) / sec).toFixed(1)]).filter((e) => e[1])),
    count: took.count,
    'ms a second': Object.fromEntries(Object.entries(share).sort((x, y) => y[1] - x[1]).slice(0, 34).map(([k, v]) => [k, +(v / 1000 / 15).toFixed(2)])),
  }; // prettier-ignore
}
// which kinds of audio nodes take how much of a core, by the browser's own account
async function trace(p, sec) {
  const c = await p.context().browser().newBrowserCDPSession(),
    all = [];
  c.on('Tracing.dataCollected', ({ value }) => all.push(...value));
  await c.send('Tracing.start', {
    transferMode: 'ReportEvents',
    traceConfig: {
      includedCategories: [
        'webaudio',
        'audio-worklet',
        'disabled-by-default-webaudio.audionode',
        'disabled-by-default-audio-worklet',
      ],
    },
  });
  await new Promise((f) => setTimeout(f, sec * 1000));
  const end = new Promise((f) => c.once('Tracing.tracingComplete', f));
  await c.send('Tracing.end');
  await end;
  // the time of each step without the steps inside it; a node that waits for others is not to blame for them
  const o = {},
    open = {};
  const put = (e, us) => {
    const kind = e.args?.['node type'] ?? e.args?.type ?? '',
      n = `${e.name} ${kind}`;
    (o[n] ??= [0, 0])[0] += us / 1e4 / sec;
    o[n][1]++;
  };
  all.sort((a, b) => a.ts - b.ts || (b.dur ?? 0) - (a.dur ?? 0));
  for (const e of all) {
    if (e.ph !== 'X') continue;
    const S = (open[e.tid] ??= []);
    while (S.length && S.at(-1).ts + S.at(-1).dur <= e.ts) put(S.at(-1), S.pop().own);
    e.own = e.dur ?? 0;
    if (S.length) S.at(-1).own -= e.own;
    S.push(e);
  }
  for (const S of Object.values(open)) for (const e of S) put(e, e.own);
  if (process.env.RAW) o['example ' + JSON.stringify(all.find((e) => /IfNecessary/.test(e.name)))] = [99, 1];
  return Object.entries(o).sort((a, b) => b[1][0] - a[1][0]).slice(0, 30).map(([k, [t, n]]) => `${t.toFixed(2)} % ${k} ${Math.round(n / sec)}/s`); // prettier-ignore
}
if (what === 'open') {
  const { chromium } = createRequire(import.meta.url)('playwright'),
    more = rest.find((a) => a.startsWith('&')) || '',
    at = rest.find((a) => /^[\d.]+,[\d.]+$/.test(a)) || '100.5095,13.7408';
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--autoplay-policy=no-user-gesture-required',
      ],
    }),
    p = await b.newPage({ viewport: { width: 320, height: 180 } });
  p.setDefaultTimeout(400000);
  // every node of the audio graph that was ever made, by kind, to see what is still there and to take things away one by one
  await p.addInitScript(() => {
    window.NODES = {};
    const book = (k, n) => ((NODES[k] ??= new Set()).add(new WeakRef(n)), n);
    for (const k of [
      'Gain',
      'BiquadFilter',
      'Panner',
      'StereoPanner',
      'Convolver',
      'BufferSource',
      'Analyser',
      'Delay',
      'ConstantSource',
      'ChannelSplitter',
      'ChannelMerger',
    ]) {
      // prettier-ignore
      const was = BaseAudioContext.prototype['create' + k];
      BaseAudioContext.prototype['create' + k] = function (...a) {
        return book(k, was.apply(this, a));
      };
    }
    window.AudioWorkletNode = class extends AudioWorkletNode {
      constructor(c, name, o) {
        super(c, name, o);
        book(name, this);
      }
    };
    window.nodes = (k) => [...(NODES[k] || [])].map((r) => r.deref()).filter(Boolean);
  });
  let n = 0;
  p.on('pageerror', (e) =>
    console.log('PAGEERROR', e.message.slice(0, 300), (e.stack || '').split('\n').slice(1, 3).join(' | ')),
  );
  p.on(
    'console',
    (m) =>
      ['error', 'warning'].includes(m.type()) &&
      !/GPU stall/.test(m.text()) &&
      n++ < 40 &&
      console.log('CONSOLE', m.text().slice(0, 300)),
  );
  const load = async () => {
    const t = Date.now();
    await p.goto(`http://localhost:${process.env.ISOLATED || 8800}/sound/index.html?still&n=1&lite${more}&at=${at},160,0,25`);
    await p.waitForFunction(() => document.title === 'ready');
    console.log(
      'city up after',
      Math.round((Date.now() - t) / 1000),
      's',
      JSON.stringify(await p.evaluate(prepare, !!process.env.PHONE)),
    );
  };
  let ready = load().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
  http
    .createServer(async (q, r) => {
      let s = '';
      for await (const d of q) s += d;
      try {
        await ready;
        if (q.url === '/quit') return (r.end('bye'), await b.close(), process.exit(0));
        if (q.url === '/stack') {
          const c = await p.context().newCDPSession(p);
          const hit = new Promise((f) => c.once('Debugger.paused', f));
          await c.send('Debugger.enable');
          await c.send('Debugger.pause');
          const s = (await hit).callFrames
            .map((k) => k.functionName + ' ' + k.url.split('/').slice(-3).join('/') + ':' + (k.location.lineNumber + 1))
            .join('\n');
          return (await c.send('Debugger.resume'), await c.detach(), r.end(s));
        }
        if (q.url === '/steps') return r.end(JSON.stringify(await steps(p, 25)));
        if (q.url === '/trace') return r.end(JSON.stringify(await trace(p, +q.headers.sec || 4)));
        if (q.url === '/cost') {
          // what it costs without the tape
          await p.evaluate(() => L.tape(false));
          const c = await cost(p, 25);
          await p.evaluate(() => L.tape(true));
          return r.end(JSON.stringify(c));
        }
        if (q.url === '/reload') return (await (ready = load()), r.end('fresh'));
        const { pcm, rate, info } = await p.evaluate((s) => L.scene(s), JSON.parse(s)),
          raw = Buffer.from(pcm, 'base64'),
          h = Buffer.alloc(44);
        h.write('RIFF', 0), h.writeUInt32LE(36 + raw.length, 4), h.write('WAVEfmt ', 8), h.writeUInt32LE(16, 16), h.writeUInt16LE(1, 20), h.writeUInt16LE(2, 22); // prettier-ignore
        h.writeUInt32LE(rate, 24), h.writeUInt32LE(rate * 4, 28), h.writeUInt16LE(4, 32), h.writeUInt16LE(16, 34), h.write('data', 36), h.writeUInt32LE(raw.length, 40); // prettier-ignore
        fs.writeFileSync(path.join(W, `live-${q.url.slice(1)}.wav`), Buffer.concat([h, raw]));
        r.end(JSON.stringify(info));
      } catch (e) {
        r.end('FAIL ' + (e.stack || e).slice(0, 700));
      }
    })
    .listen(port, '127.0.0.1');
} else {
  const body = rest.find((a) => a.startsWith('{')) || '{}';
  const q = http.request({ port, host: '127.0.0.1', method: 'POST', path: '/' + what }, async (r) => {
    let s = '';
    for await (const d of r) s += d;
    try {
      for (const [k, v] of Object.entries(JSON.parse(s))) console.log(`  ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
    } catch {
      console.log(s);
    }
  });
  q.on('error', (e) => (console.log('nobody there:', e.message), process.exit(1)));
  q.end(body);
}
