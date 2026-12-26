// The real city in a real browser with the sound on, and a tape on what leaves the desk. The game runs at the speed of life, pictures are not
// drawn (without a graphics card they would hold up everything), so what is on the tape is what a player hears.
//   node tools/dev/sound/live.mjs open [port] ["&w=rain"] &     opens the page (a minute) and keeps it; port 8811 if nothing is said
//   node tools/dev/sound/live.mjs NAME '{...}' [port]           records one scene to $W/live-NAME.wav and prints what was heard
//   node tools/dev/sound/live.mjs reload [port]                 after a change of the code        ... quit [port]
// A scene: { at: [lon, lat, yaw] or en: [E, N, yaw], mode: 'foot', how: {}, hour: 21, sec: 25, warm: 8, js: 'code before the tape runs',
//   'auto=12' drives by itself along the street at 12 m/s;   do: [[seconds, 'w run'], [2, 'gas=1 steer=0.2 horn']] }     what the hands do from the first moment of the tape, words as in play.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const W = (process.env.THAI || process.env.HOME + '/thai') + '/work/sound',
  [what, ...rest] = process.argv.slice(2),
  port = +(rest.find((a) => /^\d{4,5}$/.test(a)) || 8811);

// ---- what runs in the page ----
async function prepare() {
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
  // keeps to the left half of the street and to so many metres a second
  const pilot = (i, want) => {
    const { x, z, yaw, vx, vz } = play.me,
      v = Math.hypot(vx, vz),
      f = [Math.sin(yaw), -Math.cos(yaw)],
      s = solid.street(x + f[0] * (6 + v * 0.7), z + f[1] * (6 + v * 0.7), 20);
    if (!s) return;
    const k = Math.sign(s.dx * f[0] + s.dz * f[1]) || 1,
      off = Math.min(s.half * 0.5, 4),
      tx = s.x + s.dz * k * off + s.dx * k * 3,
      tz = s.z - s.dx * k * off + s.dz * k * 3,
      e = Math.atan2(tx - x, -(tz - z)) - yaw;
    i.steer = Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 1.6));
    i.move = [i.steer, 0];
    i.gas = v < want ? 1 : 0;
    i.brake = v > want + 4;
  };
  const L = (window.L = { hand, ms: 0, own: 0, n: 0, worst: 0, late: 0, script: null, t: 0, bad: [] });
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
  setInterval(step, 25);
  // the tape
  if (!(await sound.on())) throw Error('no sound: ' + sound.failed);
  const code = `registerProcessor('tape',class extends AudioWorkletProcessor{constructor(){super();this.b=[];this.on=false;this.port.onmessage=(e)=>{this.on=e.data}}
    process([i]){if(this.on){const l=i[0]||new Float32Array(128),r=i[1]||l;this.b.push(l.slice(),r.slice());if(this.b.length>=128){this.port.postMessage(this.b);this.b=[]}}return true}})`;
  await desk.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  const tape = new AudioWorkletNode(desk.ctx, 'tape', { outputChannelCount: [2] }),
    mute = desk.ctx.createGain();
  mute.gain.value = 0;
  desk.an.connect(tape).connect(mute).connect(desk.ctx.destination);
  tape.port.onmessage = ({ data }) => L.reel.push(...data);
  L.reel = [];
  L.heard = {};
  desk.count.tell = (name, loud) => {
    const q = (L.heard[name] ??= [0, 0]);
    q[0]++;
    q[1] = Math.max(q[1], loud);
  };
  L.scene = async (s) => {
    const secs = s.sec ?? 25;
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
    if (s.mode === 'drive') {
      // onto the left lane, along the street
      const q = solid.street(play.me.x, play.me.z, 80),
        k = s.turn ? -1 : 1;
      if (q) play.enter('drive', { ...how, again: true, x: q.x + q.dz * k * q.half * 0.5, z: q.z - q.dx * k * q.half * 0.5, yaw: Math.atan2(q.dx * k, -q.dz * k) }); // prettier-ignore
      await wait(1500);
    }
    if (s.js) s.out = await (0, eval)(`(async()=>{${s.js}})()`);
    await wait((s.warm ?? 8) * 1000);
    Object.assign(L, { ms: 0, n: 0, worst: 0, late: 0, reel: [], heard: {} });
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
      out = new Int16Array(n * 256);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 128; j++)
        for (let c = 0; c < 2; c++) out[(i * 128 + j) * 2 + c] = Math.max(-1, Math.min(1, L.reel[i * 2 + c][j])) * 32767;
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
        MB: Math.round(desk.count.bytes / 1e6),
        heard: Object.fromEntries(Object.entries(L.heard).sort((a, b) => b[1][1] - a[1][1]).map(([k, q]) => [k, `${q[0]}x ${(20 * Math.log10(q[1] || 1e-9)).toFixed(0)}`])), // prettier-ignore
        frame: { ms: +(L.ms / L.n).toFixed(2), worst: Math.round(L.worst), late: L.late, fps: Math.round(L.n / secs) },
        bad: L.bad,
      },
    };
  };
  return { mode: play.mode, jump: !!play.jump, rate: desk.ctx.sampleRate };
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
    await p.goto(`http://localhost:8800/sound/index.html?still&n=1&lite${more}&at=${at},160,0,25`);
    await p.waitForFunction(() => document.title === 'ready');
    console.log('city up after', Math.round((Date.now() - t) / 1000), 's', JSON.stringify(await p.evaluate(prepare)));
  };
  let ready = load().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
  http
    .createServer(async (q, r) => {
      let s = '';
      for await (const d of q) s += d;
      try {
        await ready;
        if (q.url === '/quit') return (r.end('bye'), await b.close(), process.exit(0));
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
