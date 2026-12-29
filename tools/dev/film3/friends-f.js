// Other players inside the whole game, for tools/dev/play.js: each has a line of its own to the server on this machine, as somebody at another
// computer would, but stands where this page finds ground. `still` leaves the other players out unless the address asks for them:
//   node ~/thai/tools/play.js online /abs/out.png --at lon,lat,yaw --blocks '&online=8791' --js "$(cat tools/dev/online/friends.js)" \
//     "js=return friend({side:1.2,ahead:2,act:'wave',say:0}); js=return together(); shot"
// friend({ ahead, side, turn, kind: 'tuktuk' (or 'plane', 'balloon' ... with up: metres), v, act, say, night, riders, name, seat }) metres and degrees from the player; v: m/s straight on.
// crowd(n, r): so many about, walking and driving in rings. together(): waits until all are there and tells what they cost.
const at0 = (f) => import(new URL('js/play/online/' + f, document.baseURI).href),
  [{ Net }, W, words, craft] = await Promise.all([at0('net.js'), at0('wire.js'), at0('words.js'), at0('craft.js')]),
  specs = await import(new URL('js/play/vehicles-specs.js', document.baseURI).href),
  { toCountry } = await import(new URL('js/land/frame.js', document.baseURI).href),
  cars = await import(new URL('js/play/vehicles.js', document.baseURI).href),
  friends = (window.friends = []),
  look0 = [1, 2, 3, 4, 5, 6];
window.friend = (o = {}) => {
  if (!play.online?.met) play.online?.meet(); // as if the button had been pressed
  const i = friends.length,
    me = play.me,
    yaw = me.yaw,
    [s, c] = [Math.sin(yaw), Math.cos(yaw)],
    wing = craft.KINDS.indexOf(o.kind),
    kind = o.kind === 'flying' ? 254 : wing >= 0 ? craft.FIRST + wing : o.kind ? specs.LIST.indexOf(o.kind) : 255;
  if (kind < 0) throw new Error('no such vehicle: ' + specs.LIST.join(' '));
  let off = (i % 7) * 700 - 2000;
  const f = {
    ...o,
    x: me.x + s * (o.ahead ?? 0) + c * (o.side ?? 0),
    z: me.z - c * (o.ahead ?? 0) + s * (o.side ?? 0),
    y: me.y,
    yaw: yaw + ((o.turn ?? 0) * Math.PI) / 180,
    from: Date.now() + off,
    net: new Net({
      url: 'ws://127.0.0.1:' + new URLSearchParams(location.search).get('online'),
      clock: { now: () => Date.now() + off, set: (t) => (off = t - Date.now()) },
      secret: crypto.getRandomValues(new Uint8Array(16)),
      look: { name: o.name ?? [i % 8, (i * 3) % 8, 7 + i], lang: i & 1 ? 'th' : 'en', riders: o.riders ?? 0, kind, colour: o.colour ?? 0x2f6fb0, variant: o.variant ?? i % 3, tone: o.tone ?? i % 6, seed: ((i * 37) % 97) / 97, look: o.look ?? look0.map((v) => (v * (i + 1)) % 5) }, // prettier-ignore
    }),
  };
  f.wing = wing >= 0 || o.kind === 'flying';
  f.y = solid.ground(f.x, f.z, me.y).y + (o.up ?? 0);
  const [E, N] = toCountry(f.x, f.z);
  f.net.join({ E, N, code: (play.online?.room?.code ?? '').replace('-', ''), open: !!play.online?.room?.open }); // into my room, if I am in one
  friends.push(f);
  return f.net.look.name.join() + ' at ' + [f.x, f.y, f.z].map((v) => v.toFixed(1));
};
let before = performance.now();
setInterval(() => {
  const t = performance.now(),
    dt = Math.min(0.1, (t - before) / 1000);
  before = t;
  for (const f of friends) {
    const now = f.net.clock.now(),
      act = words.ACTS.indexOf(f.act ?? '');
    let v = f.v ?? 0;
    if (f.ring) {
      f.yaw += (v / f.ring) * dt;
      f.turn = v / f.ring;
    }
    f.x += Math.sin(f.yaw) * v * dt;
    f.z -= Math.cos(f.yaw) * v * dt;
    if (v && !f.wing) f.y = solid.ground(f.x, f.z, f.y + 0.3).y;
    const [E, N] = toCountry(f.x, f.z);
    f.net.step({ ...W.EMPTY, t: now, E, N, y: f.y, yaw: f.yaw, vE: Math.sin(f.yaw) * v, vN: Math.cos(f.yaw) * v, turn: f.ring ? f.turn : 0, mode: f.net.riding ? W.MODE.sit : f.wing ? W.MODE.fly : f.kind ? W.MODE.drive : W.MODE.foot, roll: f.roll ?? 0, pitch: f.pitch ?? 0, bits: (f.wing ? W.BIT.engine : W.BIT.ground) | (f.night ? W.BIT.lights : 0), act: act > 0 ? act : 0, age: act > 0 ? ((now - f.from) / 1000) % 6 : 0 }, dt); // prettier-ignore
  }
}, 40);
window.crowd = (n, r = 40) => {
  for (let i = 0; i < n; i++) {
    const w = i * 2.4,
      d = 4 + Math.sqrt((i + 0.5) / n) * r,
      car = i % 5 > 2;
    friend({ ahead: Math.cos(w) * d, side: Math.sin(w) * d, turn: w * 57.3 + 90, kind: car ? ['scooter', 'tuktuk', 'sedan'][i % 3] : 0, v: car ? 5 : 1.3 }); // prettier-ignore
    friends[friends.length - 1].ring = car ? 25 : 6;
  }
  return n;
};
window.together = async (seconds = 0) => {
  const o = play.online;
  if (!o) throw new Error('no other players: --blocks "&online=8791"?');
  const t0 = performance.now();
  while (performance.now() - t0 < 40e3 && (o.near.length < friends.length || performance.now() - t0 < seconds * 1000)) {
    T.step(1 / 60);
    await new Promise((r) => setTimeout(r, 16));
  }
  for (const f of friends) if (f.say !== undefined) f.net.say(f.say);
  await new Promise((r) => setTimeout(r, 200));
  T.step(1 / 60);
  return {
    state: o.state,
    near: o.near.map((p) => [p.name.en, +p.d.toFixed(1), p.vehicle, p.seen, p.say]).slice(0, 8),
    n: o.near.length,
    levels: o.levels,
  };
};
// what they cost this page: milliseconds of the main thread for each picture, and what one of them hears and says
window.cost = async (seconds = 12) => {
  const m = B.mods.online,
    ms = [],
    a = friends[0].net,
    was = { ...a };
  let t0 = performance.now(),
    last = t0;
  const from = t0;
  while (last - from < seconds * 1000) {
    await new Promise((r) => setTimeout(r, 16));
    t0 = performance.now();
    m.update((t0 - last) / 1000, B.E.camera.position);
    ms.push(performance.now() - t0);
    last = t0;
  }
  ms.sort((x, y) => x - y);
  const s = (last - from) / 1000,
    f = (v) => +v.toFixed(2);
  return { players: play.online.near.length, pictures: ms.length, middle: f(ms[ms.length >> 1]), mean: f(ms.reduce((x, y) => x + y, 0) / ms.length), worst5: f(ms[Math.floor(ms.length * 0.95)]), hears: { msgs: f((a.msgsIn - was.msgsIn) / s), bytes: Math.round((a.bytesIn - was.bytesIn) / s) }, says: { msgs: f((a.msgsOut - was.msgsOut) / s), bytes: Math.round((a.bytesOut - was.bytesOut) / s) }, levels: { ...play.online.levels } }; // prettier-ignore
};
// names, bubbles and the rest of the interface: needs --blocks '&online=8791&hud', or it is not there at all
window.names = async () => {
  const { kept } = await import(new URL('js/play/hud/save.js', document.baseURI).href);
  for (const m of ['foot', 'drive']) kept.told['how-' + m + '-keys'] = 1;
  document.getElementById('hud').classList.add('shown');
  return !!play.online.near.length;
};
// friend number i takes a seat of friend number j
window.seat = async (i, j, n = 1) => {
  const f = friends[i],
    host = [...f.net.others.values()].find((o) => o.tag === friends[j].net.tag);
  if (!host) return 'does not see them';
  f.net.ask(host, n);
  for (let k = 0; k < 40 && !f.net.riding; k++) await new Promise((r) => setTimeout(r, 50));
  return !!f.net.riding;
};
// I take a seat of friend number i
window.ridewith = async (i) => {
  const o = play.online.near.find((q) => q.id === friends[i].net.tag),
    ok = play.online.sit(o?.id);
  for (let k = 0; k < 60 && play.mode !== 'guest'; k++) {
    T.step(1 / 60);
    await new Promise((r) => setTimeout(r, 50));
  }
  return [ok, play.mode, play.ride?.id];
};
// to the nearest road, looking along it (back: the other way), so many metres from its middle
window.road = (back = false, off = 0) => {
  const r = cars.room('scooter', play.me.x, play.me.z, null),
    yaw = Math.PI / 2 - r.a + (back ? Math.PI : 0);
  play.enter('foot', { x: r.x + Math.cos(yaw) * off, z: r.z + Math.sin(yaw) * off, y: r.y, yaw });
  return [r.x, r.y, r.z, (yaw * 57.3) % 360].map((v) => +v.toFixed(1));
};
