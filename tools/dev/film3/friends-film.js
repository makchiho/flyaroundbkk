// after friends.js: from freeze() on the time of the game is that of the pictures, for the others too
const net0 = await at0('net.js'), { clock } = await import(new URL('js/play/online/clock.js', document.baseURI).href), step0 = net0.Net.prototype.step;
let mine = null;
net0.Net.prototype.step = function (...a) { if (this.clock === clock) mine = this; return step0.apply(this, a); };
// the height somebody stands or floats at
const level = (x, z, y) => Math.max(solid.wet(x, z) ?? -1e9, solid.ground(x, z, y).y);
window.freeze = () => {
  const friends = window.friends.splice(0); window.FR = friends;
  let vt = clock.now();
  clock.now = () => vt; clock.set = () => {};
  for (const l of mine.lines) l.ws.onclose = l.ws.onmessage = null;
  mine.step = (me, dt) => { mine.me = me; mine.watch(me, vt, dt); };
  const born = vt, me = play.me, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw);
  for (const f of friends) {
    if ((f.v ?? 0) > 2 || f.wing) { f.x = me.x + sn * f.ahead + cs * f.side; f.z = me.z - cs * f.ahead + sn * f.side; f.y = f.wing ? me.y + (f.up ?? 0) : level(f.x, f.z, me.y + 0.5); f.yaw = me.yaw + ((f.turn ?? 0) * Math.PI) / 180; }
    const o = mine.others.get(f.net.tag); if (o) o.track = new o.track.constructor();
  }
  const tell = (first) => { for (const f of friends) {
    const o = mine.others.get(f.net.tag); if (!o) continue;
    const [E, N] = toCountry(f.x, f.z), v = f.v ?? 0, act = words.ACTS.indexOf(f.act ?? '');
    o.heard = vt;
    o.track.add({ ...W.EMPTY, path: [], t: vt, E, N, y: f.y, yaw: f.yaw, vE: Math.sin(f.yaw) * v, vN: Math.cos(f.yaw) * v, vy: f.vy ?? 0, turn: f.ring ? f.turn : 0, pitch: f.pitch ?? 0, roll: f.roll ?? 0, mode: f.wing ? W.MODE.fly : f.kind ? W.MODE.drive : W.MODE.foot, bits: (f.wing ? W.BIT.engine : W.BIT.ground) | (f.night ? W.BIT.lights : 0), act: act < 0 ? 0 : act, age: (vt - born) / 1000 + (f.late ?? 0) }, vt, o.d);
  } };
  tell(); vt += 34; tell(); vt += 400; tell();
  window.TICK = (dt) => {
    vt += dt * 1000;
    for (const f of friends) { const v = f.v ?? 0; if (f.ring) f.yaw += v / f.ring * dt; f.x += Math.sin(f.yaw) * v * dt; f.z -= Math.cos(f.yaw) * v * dt; f.y += (f.vy ?? 0) * dt; if (v && !f.wing) f.y = level(f.x, f.z, f.y + 0.3); f.each?.(f, dt); }
    tell();
  };
  const s = T.step; T.step = (dt) => { TICK(dt); s(dt); };
  return friends.length + ' others, ' + mine.others.size + ' known';
};
