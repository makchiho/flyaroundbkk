// Does any vehicle come or go while one looks? The whole game in Node (tools/dev/walk/ingame.mjs), played for some minutes on foot and at the wheel, and
// every vehicle of every picture set against the one before.
//   node tools/dev/drive/watch.mjs yaowarat|siam|country|express|chiangmai|lon,lat,yaw [minutes 4] [near 150] [--all] [--phone]
// Counts who appeared, vanished, leapt or faded within `near` metres and inside the picture, and says from which line of the code; seen: nothing solid
// stands between. --all: also those outside the picture (they come back wrong when one turns round). Ends with 1 when there was one that is seen.
const PLACES = {
    yaowarat: ['100.5098,13.7405', 30, 4.4],
    siam: ['100.5335,13.7457', 90, 3],
    country: ['100.0620,14.0180', 0, 5.5],
    express: ['100.5480,13.7440', 0, 0.5],
    chiangmai: ['98.9868,18.7883', 180, 4.4],
  },
  args = process.argv.slice(2),
  ALL = args.includes('--all'),
  PHONE = args.includes('--phone'), // sees less far, and has half as many cars
  [where = 'siam', mins = 4, near = 150] = args.filter((a) => a[0] !== '-'),
  [at, yaw, cls] = PLACES[where] || [where.split(',').slice(0, 2).join(','), +where.split(',')[2] || 0, 4.4];
process.argv.splice(2, 99, `${at},${yaw}`);
if (where === 'chiangmai') process.env.OPEN = '100.5335,13.7457';
globalThis.STAY = true;
await import('../walk/ingame.mjs');
const { E, C, play, solid, O, wait, step } = globalThis,
  { Tr } = globalThis.B,
  { readFileSync } = await import('node:fs'),
  river = await import('../../../js/traffic/river.js'),
  NEAR = +near,
  say = (...a) => console.log(...a);
// the driver of stage.js, with the steps of this one
const w = globalThis.window;
globalThis.hand = {};
(0, eval)(readFileSync(new URL('stage.js', import.meta.url), 'utf8'));
for (const k of ['pilot', 'onLane']) globalThis[k] ??= w[k];
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: undefined, gas: undefined, back: undefined, kind: 'keys' }, globalThis.hand); // prettier-ignore

// ---- who is there, and who took it away ----
const why = new WeakMap(),
  from = () =>
    new Error().stack
      .split('\n')
      .slice(3, 7)
      .map((l) => l.match(/at (?:Module\.)?(\S+) .*\/js\/(\S+):(\d+):\d+/) || l.match(/(at) .*\/js\/(\S+):(\d+):\d+/))
      .filter(Boolean)
      .map((m) => `${m[1]}@${m[2].replace('traffic/', '')}:${m[3]}`)
      .slice(0, 3)
      .join(' < '),
  { cars } = Tr.sim;
for (const f of ['add', 'delete']) {
  const plain = cars[f];
  cars[f] = function (v) {
    why.set(v, from());
    return plain.call(this, v);
  };
}
const V = { x: 0, y: 0, z: 0 },
  eye = E.camera.position,
  m4 = E.camera.projectionMatrix.clone(),
  clip = (x, y, z, r) => {
    const e = m4.elements,
      wv = e[3] * x + e[7] * y + e[11] * z + e[15],
      cx = e[0] * x + e[4] * y + e[8] * z + e[12],
      cy = e[1] * x + e[5] * y + e[9] * z + e[13];
    return wv > 0.1 && Math.abs(cx) < wv + r && Math.abs(cy) < wv + r;
  },
  seen = (o) => {
    const t = solid.ray(eye.x, eye.y, eye.z, o.X - O.x, o.y + 1.2, o.Z - O.z, 0.05, true);
    return !(t < 0.97);
  };
let was = new Map(),
  t = 0,
  doing = '',
  before = null;
const events = [],
  put = (o, kind, v, how) => {
    const d = Math.hypot(o.X - O.x - eye.x, o.Z - O.z - eye.z),
      cone = clip(o.X - O.x, o.y + 0.8, o.Z - O.z, 0.4);
    if (d > NEAR || (!cone && !ALL)) return;
    events.push({
      t: +t.toFixed(1),
      doing,
      what: o.what,
      kind,
      d: Math.round(d),
      cone,
      seen: cone && seen(o),
      how: how ?? why.get(v) ?? '',
    });
  };
function look(dt) {
  t += dt;
  m4.multiplyMatrices(E.camera.projectionMatrix, E.camera.matrixWorldInverse.copy(E.camera.matrixWorld).invert());
  const now = new Map(),
    put1 = (v, what, x, y, z, gone, speed, c) =>
      now.set(v, { what, X: x + O.x, y, Z: z + O.z, gone, speed, lane: c?.lane, at: c?.p });
  for (const v of cars)
    if (!v.own) put1(v, 'car', (v.x + v.rx) / 2, v.h, -(v.y + v.ry) / 2, Math.max(v.fade || 0, v.quit || 0), v.v, v);
  for (const P of Tr.parked.values()) for (const v of P) put1(v, 'parked', v.x, v.y ?? eye.y - 1.5, v.z, 0, 0);
  for (const s of play.vehicles.stands) {
    const own = s.driven ? play.me : s; // (the stand itself learns where it is when one gets out)
    put1(s, s.driven ? 'mine' : 'stand', own.x, own.y, own.z, 0, Math.hypot(s.vx || 0, s.vz || 0, s.driven ? 20 : 0));
  }
  for (const b of river.boats || []) if (b.at) put1(b, 'boat', b.at[0], 0, -b.at[1], 0, b.v);
  const cut = before && Math.hypot(eye.x + O.x - before[0], eye.z + O.z - before[1]) > 6; // the eye was put elsewhere: another picture altogether
  before = [eye.x + O.x, eye.z + O.z];
  if (was.size && !cut) {
    const come = [];
    for (const [v, o] of now) {
      const p = was.get(v);
      if (!p) come.push([v, o]);
      else {
        const l = Math.hypot(o.X - p.X, o.Z - p.Z);
        if (o.what !== 'mine' && o.speed < 45 && l > Math.max(o.speed, p.speed) * dt * 3 + 1.2)
          put(
            o,
            'leapt ' + l.toFixed(1),
            v,
            `from ${p.X.toFixed(1)},${p.Z.toFixed(1)} to ${o.X.toFixed(1)},${o.Z.toFixed(1)} v ${o.speed.toFixed(1)} ${o.lane ? `${v.k} ${v.p.toFixed(1)} of ${v.lane.way.len.toFixed(1)}, was ${p.at?.toFixed(1)} on ${p.lane === v.lane ? 'the same' : 'one of ' + p.lane?.way.len.toFixed(1)}, eased ${v.ed.toFixed(1)}/${v.el.toFixed(1)}, ${v.ex.toFixed(1)},${v.ey.toFixed(1)}, off ${v.off.toFixed(1)}` : ''}`,
          );
        if (o.gone > 0 && !p.gone) put(o, 'fades', v, 'quit or fade');
      }
    }
    for (const [v, o] of was) {
      if (now.has(v) || o.gone > 0.9) continue;
      // the same one under another name: taken, left, hailed, driven on
      const i = come.findIndex(([, q]) => Math.hypot(q.X - o.X, q.Z - o.Z) < 2.2);
      if (i >= 0) come.splice(i, 1);
      else put(o, 'vanished', v, o.what === 'car' ? undefined : 'list of ' + o.what);
    }
    for (const [v, o] of come) put(o, 'appeared', v, o.what === 'car' ? undefined : 'list of ' + o.what);
  }
  was = now;
}
const tick = (dt) => {
  step(dt);
  look(dt);
};
globalThis.tick = w.tick = tick;
const go = async (secs, keys = {}, each) => {
  Object.assign(globalThis.hand, keys);
  for (let k = 0; k < Math.round(secs * 30); k++) {
    each?.(k);
    tick(1 / 30);
    for (const o of ['use', 'view', 'reset', 'jump']) delete globalThis.hand[o];
    if (k % 6 === 5) await wait(0);
  }
  for (const o in globalThis.hand) delete globalThis.hand[o];
};
globalThis.go = w.go = go;
globalThis.state = w.state = () => ({ mode: play.mode, at: [play.me.x, play.me.y, play.me.z].map(Math.round) });
const act = async (name, f) => {
    doing = name;
    const n = events.length;
    try {
      const r = await f();
      say(
        name.padEnd(24),
        `${t.toFixed(0)} s, ${cars.size} cars, ${events.length - n} events`,
        r ? JSON.stringify(r).slice(0, 260) : '',
      );
    } catch (e) {
      say(name, 'FAILED', e.stack.split('\n').slice(0, 3).join(' '));
    }
  },
  spin = (deg) => ({ look: [(deg * Math.PI) / 180 / 30, 0] }); // a second of it
for (let k = 0; k < 6; k++) (await globalThis.settle(1500), await go(0.5));
if (PHONE) (Object.assign(E.Q, { near: 900 }), await go(4));
events.length = 0;
const until = +mins * 60;
for (let round = 0; t < until; round++) {
  await act('stand', () => go(12));
  await act('turn round quickly', async () => {
    for (const a of [180, 180, -270, 90]) (await go(0.5, spin(a * 2)), await go(1.5));
  });
  await act('walk', () => go(15, { move: [0, 1] }));
  await act('run', () => go(15, { move: [0, 1], run: true }));
  await act('pause', async () => {
    play.paused = true;
    await go(4);
    play.paused = false;
    await go(2);
  });
  await act('map and back', async () => {
    const me = { x: play.me.x, z: play.me.z, yaw: play.me.yaw };
    play.enter('map');
    await go(5);
    play.enter('foot', me);
    await go(4);
  });
  await act('at the wheel', async () => {
    const quiet = events.length,
      r = await globalThis.onLane(['sedan', 'tuktuk', 'scooter'][round % 3], cls);
    events.length = quiet; // it has put the car there itself
    if (r === 'no lane') return r;
    return globalThis.pilot(Math.min(75, until / 3), round % 2 ? 40 : 70, { cls });
  });
  await act('full speed into them', async () => {
    let n = 0;
    play.on('bump', () => n++);
    for (let k = 0; k < 4; k++) {
      await go(5, { gas: 1, steer: [0.1, -0.1, 0.05, 0][k] });
      await go(1.5, { back: 1, steer: 0.5 });
    }
    return { bumps: n, hurt: play.vehicles.stands.filter((s) => s.hurt).length };
  });
  await act('out, and look back', async () => {
    await go(2, { back: 1 });
    await go(1, { use: true });
    await go(3);
    await go(1, spin(180));
    await go(8, { move: [0, 1] });
    return play.mode;
  });
}
// a scene in the street: the camera is elsewhere for ten seconds, and back
await act('a scene', async () => {
  if (play.mode !== 'foot') play.enter('foot', { x: play.me.x, z: play.me.z });
  await go(3);
  const { herd } = (await import('../../../js/play/missions/world.js')).W,
    old = new Set([...cars].filter((v) => Math.hypot(v.x - play.me.x, v.y + play.me.z) < 60)),
    { W } = await import('../../../js/play/missions/world.js');
  herd([{ kind: 'dog', scale: 1, from: [-9, 13], to: [9, 13], v: 1 }]);
  await go(1);
  herd.go([[0, 0, [2, 1, 1.6], 45, 1]]);
  const on = !!W.stage;
  await go(10);
  W.scene(null);
  await go(8);
  return { on, before: old.size, still: [...old].filter((v) => cars.has(v)).length };
});
const sum = new Map();
for (const e of events) {
  const k = `${e.what} ${e.kind.split(' ')[0]} [${e.doing}] ${e.how}`,
    s = sum.get(k) || { n: 0, cone: 0, seen: 0, near: 1e9 };
  s.n++;
  s.cone += e.cone;
  s.seen += e.seen;
  if (e.seen || !s.seen) s.near = Math.min(s.near, e.d);
  sum.set(k, s);
}
say(`\n${where}: ${(t / 60).toFixed(1)} minutes; within ${NEAR} m ${events.length} came or went, ${events.filter((e) => e.cone).length} in the picture, ${events.filter((e) => e.seen).length} of them seen`); // prettier-ignore
for (const [k, s] of [...sum].sort((a, b) => b[1].seen - a[1].seen || b[1].n - a[1].n).slice(0, 40)) say(String(s.seen).padStart(4), 'seen', String(s.cone).padStart(4), 'in view, nearest', s.near, k); // prettier-ignore
process.exit(events.some((e) => e.seen) ? 1 : 0);
