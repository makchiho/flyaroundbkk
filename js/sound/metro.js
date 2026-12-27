// The electric trains of the city: motors that whine, wheels on a viaduct, and what happens at a platform. It knows nothing of timetables; who
// has trains gives them as rows, twice a second (Bangkok's own: list() in js/rail/train.js; the lines of js/th/transit can do the same):
//   { id, x, y, z,             the middle of the train in the scene, y at the rails
//     v, half,                 metres a second; half its length
//     due | since,             seconds until it stops at the next platform, or since it stopped there
//     mine,                    it carries the player
//     dwell, at: [x, y, z] }   how long it stands there, and where that platform is
//   .shut                    how far the train one sits in keeps the street outside: 0 not in one, less while its doors stand open
//   sings(v) -> hertz                     the note of the motors
//   calls(row) -> [[seconds from now, name, 'platform' | 'train', gain, k], ...]   what is heard at a platform, in the order of time
//   new Metro(desk)   .look(ear, rows, t)  twice a second   .move(dt) in between   .shift(dx, dz)
const { hypot, abs, max, min } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  AHEAD = 0.6, // seconds: the next look comes after half a second
  FAR = 420;
// An inverter feeds the motors with so many pulses to every turn of the field, and with fewer the faster they turn: so the note climbs, falls
// back and climbs again. As it starts, and in the last metres, it is one held note.
const PULSES = [
    [4.9, 27],
    [8.6, 15],
    [14.4, 9],
    [99, 5],
  ],
  FIELD = 6.3; // turns of the field a second, for every metre a second
export const sings = (v) => (v < 3 ? 510 : v * FIELD * PULSES.find(([to]) => v < to)[1]);
export function calls({ due, since, dwell = 20, id = 0 }) {
  const come = due ?? -since,
    no = [...String(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0); // a voice for every train
  return [
    [come - 14, 'metro.chime', 'platform', 1, 0],
    [come - 12, 'station.speaker', 'platform', 1, no],
    // its last metre, the brakes let go of their air
    [come + 0.2, 'rail.hiss', 'train', 0.35, no],
    [come + 0.8, 'metro.tone', 'train', 1, 0],
    [come + 1, 'doors.slide', 'train', 2, no],
    [come + dwell - 6, 'metro.tone', 'train', 1, 1],
    [come + dwell - 3.6, 'doors.slide', 'train', 2, no + 1],
  ];
}
// In the train there is no platform to hear, but a voice under the ceiling that says what comes next, and says it before one is there
export const aboard = (row) => {
  const all = calls(row).filter(([, , where]) => where === 'train');
  if (row.due !== undefined)
    all.unshift([row.due - 11, 'metro.chime', 'ceiling', 0.4, 0], [row.due - 9, 'station.speaker', 'ceiling', 0.7, all[0][4]]);
  return all.map(([at, name, where, gain, k]) => [
    at,
    name,
    where,
    name === 'rail.hiss' ? 0.14 : name === 'doors.slide' ? 1.1 : gain,
    k,
  ]);
};
// what a train is made of, heard from outside and from a seat
const LOOPS = [
    ['metro.whine', {}],
    ['metro.wheels', {}],
  ],
  INSIDE = [
    ['metro.whine', { bus: 'own', cut: 900 }],
    ['metro.wheels', { bus: 'own', cut: 650 }],
    ['metro.air', { bus: 'own' }],
    // another one that goes by a hand's breadth from the glass
    ['metro.wheels', { bus: 'own', cut: 1900, slow: 0.12 }],
  ];
export class Metro {
  constructor(desk, most = () => 2) {
    Object.assign(this, { desk, most, here: new Map(), from: null, shut: 0 });
  }
  look(ear, rows, t) {
    const from = (this.from ?? t) - t,
      near = [];
    this.from = t + AHEAD;
    this.shut = 0;
    for (const q of rows) {
      const h = this.here.get(q.id),
        d = hypot(q.x - ear.x, q.y - ear.y, q.z - ear.z),
        mine = !!q.mine;
      // (its doors stand open from one second after the stop until three and a half before it leaves)
      if (mine) this.shut = q.since > 1.5 && q.since < (q.dwell ?? 20) - 4 ? 0.45 : 0.85;
      if (d < FAR + q.half) near.push({ d: mine ? -1 : d * (h ? 0.8 : 1), q, mine });
      // (the clock has leapt: nothing is made up for)
      if (from < -4 || from > AHEAD + 0.1 || !q.at || hypot(q.at[0] - ear.x, q.at[2] - ear.z) > 220) continue;
      for (const [at, name, where, gain, k] of (mine ? aboard : calls)(q))
        if (at >= from && at < AHEAD) {
          const [x, y, z] = where === 'platform' ? q.at : this.nearest(ear, h ?? q);
          const spot = where === 'ceiling' ? {} : { x, y: y + (where === 'platform' ? 4 : 2), z };
          this.desk.shot(name, { ...spot, gain, k, delay: max(0, at), patience: 2, ...(mine && { bus: 'own' }) });
        }
    }
    const keep = new Set();
    for (const { q, mine } of near.sort((a, b) => a.d - b.d).slice(0, this.most())) {
      keep.add(q.id);
      this.hear(q, t, mine);
    }
    for (const [id, h] of this.here)
      if (!keep.has(id)) {
        h.loops.forEach((l) => l.stop(1));
        this.here.delete(id);
      }
  }
  hear(q, t, mine) {
    let h = this.here.get(q.id);
    if (h && h.mine !== mine) {
      h.loops.forEach((l) => l.stop(0.6));
      h.loops = this.voices(mine, q);
      h.mine = mine;
    }
    if (!h) {
      h = { loops: this.voices(mine, q), mine, t, v: q.v, a: 0, ux: 0, uz: 0 };
      this.here.set(q.id, h);
    }
    const dt = t - h.t;
    if (dt > 0.05) {
      const dx = q.x - h.x0,
        dz = q.z - h.z0,
        gone = hypot(dx, dz);
      h.a = dt < 3 ? cl((q.v - h.v0) / dt, -2, 2) : 0;
      if (gone > 0.5 && gone < 100) [h.ux, h.uz] = [dx / gone, dz / gone];
    }
    Object.assign(h, { x: q.x, y: q.y, z: q.z, v: q.v, half: q.half, t, x0: q.x, z0: q.z, v0: q.v });
    this.move(0);
  }
  voices(mine, { x, y, z }) {
    return (mine ? INSIDE : LOOPS).map(
      ([name, how]) => new this.desk.Loop(name, { ...how, gain: 0, rise: mine ? 0.5 : 0.35, ...(!mine && { x, y, z }) }),
    );
  }
  // the point of a train that is nearest to the ear
  nearest(ear, h) {
    const s = cl((ear.x - h.x) * (h.ux ?? 0) + (ear.z - h.z) * (h.uz ?? 0), -h.half, h.half);
    return [h.x + (h.ux ?? 0) * s, h.y, h.z + (h.uz ?? 0) * s];
  }
  move(dt) {
    let beside = 0;
    for (const h of this.here.values()) {
      h.v = max(0, h.v + h.a * dt);
      h.x += h.ux * h.v * dt;
      h.z += h.uz * h.v * dt;
      const [x, y, z] = this.nearest(this.desk.ear, h),
        // they work when it pulls and when it brakes, and nearly rest as it rolls
        works = cl(abs(h.a) * 1.2) * cl(h.v * 2);
      if (h.mine) {
        h.loops[0].set({ gain: 0.42 * works, pitch: sings(h.v) / 510 });
        h.loops[1].set({ gain: 0.04 + 1.5 * cl(h.v / 19) ** 0.9, pitch: 0.7 + 0.5 * cl(h.v / 22) });
        h.loops[2].set({ gain: 0.75 });
        continue;
      }
      // it is as long as it is: the rush stands while its cars go by, and is gone at a stroke
      const e = this.desk.ear;
      beside = max(beside, cl((14 - hypot(x - e.x, z - e.z)) / 7) * cl((14 - abs(y - e.y)) / 7) * cl(h.v / 14));
      h.loops[0].set({ x, y, z, gain: (0.12 + 0.88 * works) * cl(h.v * 2), pitch: sings(h.v) / 510 });
      // standing, there is still the air of its cooling
      h.loops[1].set({ x, y, z, gain: 0.1 + 0.9 * cl(h.v / 19) ** 0.9, pitch: 0.7 + 0.5 * cl(h.v / 22) });
    }
    for (const h of this.here.values()) if (h.mine) h.loops[3].set({ gain: 2.6 * beside, pitch: 1.25 });
  }
  shift(dx, dz) {
    for (const h of this.here.values()) Object.assign(h, { x: h.x + dx, z: h.z + dz, x0: h.x0 + dx, z0: h.z0 + dz });
  }
}
