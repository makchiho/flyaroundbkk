// What passes by or stands along the road and makes a noise of its own: the trains, ships and aeroplanes of the timetable (js/th/transit/)
// and the stands, shops and pumps (js/th/roadside/, through hooks.stalls). js/mod/sound.js calls these a few times a second.
//   new Passers(desk, toCountry, toScene)   .look(ear, t, passing)  twice a second: who is near     .move(dt)  in between: they go on
//   new Stands(desk)                        .look(ear, stalls, on foot?)      .call(t0, t1)
import { strikes } from './standing.js';
const { min, max, hypot, floor, abs } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x));
// how far each is heard, how many at a time
const RANGE = { train: 1300, boat: 520, plane: 6000 },
  MOST = { train: 2, boat: 2, plane: 2 };
const VOICE = {
  train: (at) => ({
    motor: ['loco', { ...at, ref: 9, reach: 1300, own: false }],
    loops: [['rail.joints', { ...at, reach: 520 }], ['rail.squeal', { ...at, gain: 0 }]], // prettier-ignore
  }),
  // on board: the floor, the windows that rattle, the fans under the ceiling; the engine is somewhere in front
  mine: (at) => ({
    motor: ['loco', { ...at, ref: 9, reach: 1300, own: false, gain: 0.6 }],
    loops: [['rail.aboard', { bus: 'own', gain: 0 }], ['rail.squeal', { bus: 'own', gain: 0 }], ['rail.fans', { bus: 'own', gain: 0.8 }], ['crowd.hall', { bus: 'own', gain: 0.25 }]], // prettier-ignore
  }),
  // at a window behind the wing: the engine through the wall, the wheels on the runway, the air of the cabin
  cabin: () => ({
    loops: [['plane.jet', { bus: 'own', gain: 0 }], ['rail.aboard', { bus: 'own', gain: 0 }], ['rail.fans', { bus: 'own', gain: 0.5 }], ['crowd.hall', { bus: 'own', gain: 0.12 }]], // prettier-ignore
  }),
  boat: (at, line) => ({
    motor: [{ speed: 'speedboat', tail: 'longtail' }[line.trade?.model] ?? 'ferry', { ...at, ref: line.trade?.model === 'tail' ? 20 : 7, reach: 520, own: false }], // prettier-ignore
    loops: [],
  }),
  plane: (at, line, w) => ({ loops: [[w.kind === 'p' ? 'plane.prop' : 'plane.jet', { ...at, gain: 0 }]] }),
};
// which way a train points, also while it stands: [x, z] of its head's direction in the scene
const A = [0, 0, 0, 0, 0];
const points = (line, s, way) => (line.course.at(s, A), [A[2] * way, -A[3] * way]);
export class Passers {
  constructor(desk, toCountry, toScene) {
    Object.assign(this, { desk, toCountry, toScene, here: new Map() });
  }
  // mine: the key of the train that carries the player, if one does
  look(ear, t, passing, mine = null) {
    const near = { train: [], boat: [], plane: [] },
      [E, N] = this.toCountry(ear.x, ear.z);
    passing(E, N, 6000, t, (what, line, no, way, w) => {
      // the electric trains of the city are heard in js/sound/metro.js
      if (!near[what] || w.E === undefined || (what === 'train' && line?.city)) return;
      const [x, z] = this.toScene(w.E, w.N),
        y = (w.h ?? 0) + 2,
        d = hypot(x - ear.x, y - ear.y, z - ear.z),
        // a boat that turns round at its last pier is still the same boat
        key = `${what}:${line?.id ?? ''}:${no}:${what === 'boat' ? '' : way}${what !== 'boat' && line && mine === `${line.id}:${no}:${way}` ? ':mine' : ''}`;
      if (d < RANGE[what])
        near[what].push({ d: d * (this.here.has(key) ? 0.8 : 1), key, what, line, no, way, x, y, z, w: { ...w } });
    });
    const keep = new Set();
    for (const what in near)
      for (const q of near[what].sort((a, b) => a.d - b.d).slice(0, MOST[what])) {
        keep.add(q.key);
        this.hear(q, t);
      }
    for (const [key, q] of this.here)
      if (!keep.has(key)) {
        q.motor?.stop(1.5);
        q.loops.forEach((l) => l.stop(1.5));
        this.here.delete(key);
      }
  }
  hear(q, t) {
    const { desk } = this,
      { x, y, z, w } = q,
      at = { x, y, z },
      v = Math.abs(w.v ?? 0);
    let h = this.here.get(q.key);
    if (!h) {
      const { motor, loops } = VOICE[q.key.endsWith(':mine') ? (q.what === 'plane' ? 'cabin' : 'mine') : q.what](at, q.line, w);
      h = {
        ...at,
        vx: 0,
        vy: 0,
        vz: 0,
        t,
        v,
        own: q.key.endsWith(':mine'),
        long: w.long ?? 0,
        motor: motor && new desk.Motor(...motor),
        loops: loops.map((l) => new desk.Loop(...l)),
      };
      this.here.set(q.key, h);
    }
    const dt = t - h.t,
      gone = hypot(x - h.x, z - h.z);
    // the way it goes, from the last place to this one; a jump is a new timetable, not a journey
    if (dt > 0.05 && gone < 400 * dt)
      Object.assign(h, { vx: (x - h.x0) / dt || 0, vy: (y - h.y0) / dt || 0, vz: (z - h.z0) / dt || 0 });
    const a = dt > 0.05 ? (v - h.v) / dt : 0;
    Object.assign(h, at, { x0: x, y0: y, z0: z, t });
    if (q.what === 'train') {
      h.head = points(q.line, w.s, q.way);
      h.motor.set({
        rpm: 420 + 620 * cl(v / 24 + max(0, a) * 0.8),
        load: cl(0.15 + a * 1.6 + v / 60),
        speed: 0,
        gain: h.own ? 0.6 : 1.9 - 0.9 * cl(v / 8),
      }); // its wheels are the loops; it idles louder than its load says
      h.loops[0].set({ gain: cl(v / 16) ** 0.7, pitch: cl(v / 17, 0.35, 1.7) });
      // the brakes: a scrape, and only in the last metres the squeal, which swells, sinks and breaks off
      const press = a < -0.15 && v > 0.15 ? cl((4.2 - v) / 2.4) : 0;
      h.loops[1].set({ gain: press * (0.45 + 0.35 * Math.sin(v * 5.1) + 0.2 * Math.sin(v * 13.7)) * (h.own ? 0.25 : 0.8), pitch: 0.78 + 0.07 * v + 0.015 * Math.sin(v * 9) }); // prettier-ignore
    } else if (q.what === 'boat') {
      const top = q.line.trade?.top ?? 10,
        run = cl(v / top);
      // a small boat that lies at its pier for longer has the engine off, on a ship only the lighting set runs
      h.lies = v < 0.1 ? (h.lies ?? 24) + max(0, dt) : 0;
      const small = q.line.trade?.model;
      h.motor.set(small === 'tail' ? { rpm: 900 + 1900 * run, load: 0.15 + 0.45 * run, speed: v, surface: 'water', gain: cl((12 - h.lies) / 3) } : small === 'speed' ? { rpm: 850 + 3300 * run, load: 0.2 + 0.6 * run, speed: v, surface: 'water', gain: cl((12 - h.lies) / 3) } : { rpm: 380 + 430 * run, load: 0.25 + 0.5 * run, speed: v, surface: 'water', gain: cl((24 - h.lies) / 6, 0.12) }); // prettier-ignore
      if (h.v < 0.25 && v >= 0.25 && small !== 'tail')
        desk.shot(top > 6 && top < 15 ? 'horn.ship' : 'horn.boat', { ...at, last: 1.8, patience: 2, gain: 0.5 });
    } else if (h.own) {
      const run = cl(w.run ?? 0.6),
        rolls = abs(h.vy) < 0.3 && w.gear ? cl(v / 40) : 0;
      h.loops[0].set({ gain: 0.25 + 0.5 * run + 0.25 * cl(w.brake ?? 0), pitch: 0.62 + 0.3 * run });
      h.loops[1].set({ gain: 0.8 * rolls ** 0.7, pitch: 0.5 + 0.8 * rolls });
      h.loops[2].set({ gain: 0.45 + 0.4 * cl(v / 80), pitch: 0.8 });
    } else h.loops[0].set({ gain: 0.12 + 0.88 * cl(w.run ?? 0.6), pitch: 0.8 + 0.3 * cl(w.run ?? 0.6) });
    h.v = v;
    this.move(0);
  }
  move(dt) {
    for (const h of this.here.values()) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.z += h.vz * dt;
      // a train is a line: its wheels are heard where it is nearest, its engine at the head of it
      const v = hypot(h.vx, h.vz),
        half = h.head ? h.long / 2 : 0,
        [ux, uz] = h.head ?? [h.vx / (v || 1), h.vz / (v || 1)],
        { ear } = this.desk,
        s = cl((ear.x - h.x) * ux + (ear.z - h.z) * uz, -half, half);
      h.motor?.set({ x: h.x + ux * half, y: h.y, z: h.z + uz * half });
      if (!h.own) h.loops.forEach((l) => l.set({ x: h.x + ux * s, y: h.y, z: h.z + uz * s }));
    }
  }
  // the scene has a new origin: they are found again at the next look
  shift(dx, dz) {
    for (const h of this.here.values()) Object.assign(h, { x: h.x + dx, z: h.z + dz, x0: h.x0 + dx, z0: h.z0 + dz });
  }
}
// what a stand of each trade sounds like: [what goes on, how loud], and [what is done again and again, every so many seconds, how loud]
const fry = (g) => ({ on: ['fry', g] });
/* prettier-ignore */
const TRADE = {
  grill: fry(0.55), balls: fry(0.45), fried: fry(0.9), squid: fry(0.6), roti: fry(0.7), insects: fry(0.5), noodle: { on: ['fry', 0.25], do: ['wok.clank', 8, 0.6] }, curry: { do: ['wok.clank', 14, 0.5] },
  somtam: { do: ['mortar', 6, 0.9] }, fruitcart: { do: ['knife', 7, 0.8] }, fruit: { do: ['vendor.call', 34, 0.7] }, coconut: { do: ['knife', 13, 1.1] }, veg: { do: ['vendor.call', 41, 0.6] }, fish: { do: ['knife', 9, 1] },
  drinks: { do: ['bottles', 17, 0.6] }, bottles: { do: ['bottles', 26, 0.5] }, clothes: { do: ['vendor.call', 47, 0.6] }, shop: { on: ['aircon', 0.8], do: ['shop.door', 38, 0.7] }, taxi: { do: ['talk.man', 14, 0.6] },
  coffee: { do: ['bottles', 21, 0.4] }, porridge: { on: ['pot.simmer', 1], do: ['ladle.pot', 11, 0.8] }, dough: { on: ['fry', 0.9], do: ['wok.clank', 19, 0.3] }, oldcoffee: { on: ['radio.news', 1], do: ['glass.stir', 9, 0.9] }, trinkets: { do: ['talk.woman', 25, 0.6] },
};
// how a cart makes itself known to somebody who comes by on foot, from so many metres on: the noodle cook beats two pieces of bamboo
const HAIL = { noodle: ['bamboo.clack', 32, 4.2] },
  AGAIN = 240; // seconds until the same cart does it once more
const keyOf = (s) => s.id + s.sells; // a cart can have another trade in the morning
export class Stands {
  constructor(desk) {
    Object.assign(this, { desk, on: new Map(), busy: [], hailed: new Map(), quiet: 0 });
  }
  look(ear, stalls, afoot = false) {
    const all = (stalls?.near(ear.x, ear.z, 42) ?? []).filter((s) => TRADE[s.sells] && abs(ear.y - s.y) < 60 && stalls.isOpen(s));
    this.busy = all.filter((s) => TRADE[s.sells].do).slice(0, 6);
    if (afoot) this.hail(ear, all);
    // two pans at a time are plenty
    const steady = all.filter((s) => TRADE[s.sells].on).slice(0, 2);
    for (const s of steady) {
      const [name, gain] = TRADE[s.sells].on;
      if (!this.on.has(keyOf(s)))
        this.on.set(keyOf(s), new this.desk.Loop(name, { x: s.x, y: s.y + 0.9, z: s.z, gain, rise: 0.8, k: floor(s.x) & 7 }));
      this.on.get(keyOf(s)).set({ x: s.x, y: s.y + 0.9, z: s.z });
    }
    for (const [id, l] of this.on)
      if (!steady.some((s) => keyOf(s) === id)) {
        l.stop(1);
        this.on.delete(id);
      }
  }
  hail(ear, all) {
    const now = this.desk.ctx.currentTime;
    for (const s of all) {
      const [name, far, gain] = HAIL[s.sells] ?? [];
      if (!name || now < this.quiet || hypot(s.x - ear.x, s.z - ear.z) > far || now - (this.hailed.get(s.id) ?? -1e9) < AGAIN)
        continue;
      this.hailed.set(s.id, now);
      this.quiet = now + 25;
      // they look up first; and once more, for whoever has not noticed
      for (const [k, delay] of [1.2, 4.6].entries())
        this.desk.shot(name, { x: s.x, y: s.y + 1.2, z: s.z, gain, k: k + (floor(abs(s.x)) & 1), delay, patience: 3 });
    }
  }
  call(t0, t1) {
    for (const s of this.busy) {
      const [name, every, gain] = TRADE[s.sells].do,
        [E, N] = s.id.split('_').map(Number);
      for (const n of strikes(((E * 31 + N * 17) >>> 0) % 99991, every, t0, t1))
        this.desk.shot(name, { x: s.x, y: s.y + 1.1, z: s.z, gain, k: n + (E & 7) });
    }
  }
}
