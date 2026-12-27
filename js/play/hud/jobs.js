// The small jobs: a ride for somebody, supper while it is hot, a road against the clock, stamps, postcards. No page and no city in here, so it
// also runs in Node (tools/test/jobs.mjs); what it needs of the world is handed to it:
//
//   world = { me: { E, N, speed, by }, hour(), sky(), random(),
//             lead(E, N, name), stop(), say(words, sec), pay(baht, why), tell(event, about), done(slip),
//             near(E, N, r, n) -> places, snap(E, N) -> { E, N, name } on a road, route(from, to, by) -> { length, seconds, line } }
//
// A job is { id, kind, title, about, pay, steps, ... }. Its steps are done one after the other:
//   { at: [E, N], name, r, stop, words, limit, mark }  be there; stop: and stand still; limit: seconds, told by the clock
//   { sit: ['tuktuk', ...], words }                    be in one of these vehicles
//   { wait: seconds, words }
// each may have start(job) and end(job). After the last one finish(job) says what it was worth. More kinds: jobs.add(kind).
import { RIDERS, REMARKS, FOOD, BROUGHT, TRIALS, CARDS } from './jobs-data.js';
import { FAMOUS } from './thailand.js';
import { geo } from '../../land/frame.js';
const { max, min, round, abs, hypot, atan2, atan, PI, ceil } = Math,
  cl = (x, a, b) => max(a, min(b, x));
export const TAXI = ['car', 'taxi', 'tuktuk', 'pickup', 'van', 'songthaew'];
export const LIGHT = ['scooter', 'bike', 'motorbike', 'cycle', 'bicycle'];

/** What the meter of a taxi shows: baht for so many metres and so many seconds of standing */
export function meter(metres, standing = 0) {
  const km = metres / 1000,
    // up to so many kilometres, baht for each of them
    steps = [[1, 0], [10, 6.5], [20, 7], [40, 8], [60, 8.5], [80, 9], [1e9, 10.5]]; // prettier-ignore
  let b = 35,
    from = 0;
  for (const [to, each] of steps) {
    b += max(0, min(km, to) - from) * each;
    from = to;
  }
  return Math.floor((b + (standing / 60) * 3) / 2) * 2 + 1; // the meter only knows odd numbers
}
/** What a tuk-tuk asks for the same way */
export const agreed = (metres) => max(40, ceil((30 + metres * 0.016) / 10) * 10);

const fill = (l, to) => {
  const [en, th] = Array.isArray(to) ? to : [to.en || to.th, to.th || to.en];
  return [l[0].replaceAll('{to}', en), l[1].replaceAll('{to}', th)];
};
const names = (p) => [p.name || p.en || p.th, p.th || p.name || p.en];

export class Jobs {
  constructor(world) {
    this.w = world;
    this.kinds = [];
    this.waiting = []; // jobs that can be had round here: drive up to one and stop, and it begins
    this.now = null;
    this.due = 0;
    this.round = 0;
    this.still = 0;
  }
  /** kind = { id, make(world) -> Promise of a job or null, most: how many at a time } */
  add(kind) {
    this.kinds.push(kind);
  }
  pick(list) {
    return list[(this.w.random() * list.length) | 0];
  }
  // ---- what is on offer ----
  async look() {
    if (this.busy) return;
    this.busy = true;
    const n = this.round,
      { E, N } = this.w.me;
    this.waiting = this.waiting.filter((j) => j.far === undefined || hypot(j.from.E - E, j.from.N - N) < (j.reach || 2200));
    try {
      for (const k of this.kinds) {
        const have = this.waiting.filter((j) => j.kind === k.id).length;
        if (have >= (k.most || 2)) continue;
        const j = await k.make(this.w, this);
        if (n !== this.round || this.now) break;
        if (j && !this.waiting.some((q) => hypot(q.from.E - j.from.E, q.from.N - j.from.N) < 60)) {
          j.kind = k.id;
          j.far = 0;
          this.waiting.push(j);
        }
      }
    } catch (e) {
      this.wrong = e; // no places here yet; asked again later
    }
    this.busy = false;
  }
  // ---- doing one ----
  start(j) {
    if (this.now) this.quit();
    this.round++;
    this.waiting = this.waiting.filter((q) => q !== j);
    Object.assign(j, { step: -1, t: 0, bumps: 0, hurt: 0, fast: 0, stood: 0, said: 0 });
    this.now = j;
    this.w.tell('begin', j);
    this.next();
  }
  next() {
    const j = this.now;
    j.steps[j.step]?.end?.(j, this);
    if (this.now !== j) return;
    const s = j.steps[++j.step];
    if (!s) return this.finish();
    if (j.left != null) j.spare = j.left; // what was left of the time when it was done
    j.left = s.limit ?? null;
    j.held = 0;
    if (s.at) this.w.lead(s.at[0], s.at[1], s.name, s);
    s.start?.(j, this);
  }
  finish() {
    const j = this.now;
    this.now = null;
    this.round++;
    this.due = 6;
    this.w.stop();
    const slip = j.finish?.(j, this) || null;
    this.w.tell('end', j, slip);
    if (slip) this.w.done(slip, j);
  }
  quit() {
    const j = this.now;
    if (!j) return;
    this.now = null;
    this.round++;
    this.due = 8;
    this.w.stop();
    this.w.tell('quit', j);
  }
  /** Something was hit, p: how hard, 0..1 */
  bump(p) {
    const j = this.now;
    if (!j || p < 0.12) return;
    j.bumps++;
    j.hurt += p;
    j.onBump?.(j, p, this);
  }
  tick(dt) {
    const { E, N, speed, by } = this.w.me,
      j = this.now;
    this.still = speed < 0.9 ? this.still + dt : 0;
    if (!j) {
      if ((this.due -= dt) < 0) {
        this.due = 9;
        // three times in one place is enough: looking takes a helper and its memory
        if (!this.from || hypot(this.from[0] - E, this.from[1] - N) > 120) ((this.from = [E, N]), (this.tries = 0));
        if (this.tries++ < 3) this.look();
      }
      for (const q of this.waiting)
        if (q.sits.includes(by) && hypot(q.from.E - E, q.from.N - N) < 15 && this.still > 0.7) return this.start(q);
      return;
    }
    const s = j.steps[j.step];
    j.t += dt;
    if (j.riding && speed < 1.7) j.stood += dt;
    if (j.left !== null) j.left -= dt;
    j.tick?.(j, dt, this);
    if (this.now !== j) return;
    if (s.at) {
      const d = hypot(s.at[0] - E, s.at[1] - N);
      j.away = d;
      if (d < (s.r || 16) && (!s.stop || this.still > 0.6)) return this.next();
    } else if (s.sit) {
      if (s.sit.includes(by)) return this.next();
    } else if (s.wait !== undefined && (j.held += dt) >= s.wait) return this.next();
  }
}

// ---- somebody wants to go somewhere ----
const inHours = ([a, b], h) => (a <= b ? h >= a && h < b : h >= a || h < b);
/** A place on a road near where the player is, not in sight, and one to go to */
async function endsOf(w, { from, to }) {
  const A = known((await w.near(w.me.E, w.me.N, from[1], 200)).filter((p) => hypot(p.E - w.me.E, p.N - w.me.N) > from[0]));
  if (!A.length) return null;
  const a = A[(w.random() * A.length) | 0],
    B = known((await w.near(a.E, a.N, to[1], 300)).filter((p) => hypot(p.E - a.E, p.N - a.N) > to[0]));
  if (!B.length) return null;
  const b = B[(w.random() ** 1.6 * B.length) | 0],
    [p, q] = await Promise.all([w.snap(a.E, a.N), w.snap(b.E, b.N)]);
  if (!p || !q) return null;
  const r = await w.route([p.E, p.N], [q.E, q.N], w.me.by),
    straight = hypot(p.E - q.E, p.N - q.N);
  // not round the whole town to the other bank of the river
  if (!r || r.length < to[0] * 0.8 || r.length > straight * 2.4 + 1200) return null;
  return { from: { ...a, E: p.E, N: p.N }, to: { ...b, E: q.E, N: q.N }, length: r.length, seconds: r.seconds };
}
/** Of these places the ones people ask for: temples, markets, stations before offices, and with a name in both languages */
function known(L) {
  const both = L.filter((p) => p.name && p.th && p.th !== p.name && /[a-z]/i.test(p.name) && !/^(ubosot|vihara|viharn?|gate|car ?park|toilets?|bldg|building)\b/i.test(p.name)), // prettier-ignore
    good = both.filter((p) => p.kind !== 'h');
  return good.length > 5 ? good : both.length > 5 ? both : L;
}
export const rides = {
  id: 'ride',
  most: 2,
  async make(w, J) {
    if (!TAXI.includes(w.me.by) && w.me.by !== 'foot') return null;
    const way = await endsOf(w, { from: [110, 900], to: [900, 5200] });
    if (!way) return null;
    const h = w.hour(),
      who = J.pick(RIDERS.filter((r) => inHours(r.hours, h)).concat(RIDERS.filter((r) => r.id === 'packers')));
    return ride(way, who, w.me.by === 'tuktuk');
  },
};
/** way: { from, to, length, seconds }; who: one of RIDERS; asked: baht, where a price has been agreed already */
export function ride(way, who, tuk, asked) {
  const to = names(way.to),
    from = names(way.from),
    price = asked || (tuk ? agreed(way.length) : meter(way.length, way.seconds * 0.12)),
    due = way.seconds * (who.haste ? 1.15 : 1.6) + 45;
  return {
    title: who.who,
    about: [`From ${from[0]} to ${to[0]}`, `จาก${from[1]}ไป${to[1]}`],
    pay: [tuk ? `฿${price}` : `about ฿${price}`, tuk ? `฿${price}` : `ราว ฿${price}`],
    from: way.from,
    to: way.to,
    length: way.length,
    who,
    sits: TAXI,
    steps: [
      { sit: TAXI, words: ['You need a tuk-tuk or a car', 'ต้องมีตุ๊กตุ๊กหรือรถ'] },
      {
        at: [way.from.E, way.from.N],
        name: from,
        stop: true,
        r: 15,
        words: [`Pick them up at ${from[0]}`, `ไปรับที่${from[1]}`],
        mark: 'job',
      },
      { wait: 1.8, words: ['Getting in', 'กำลังขึ้นรถ'], start: (j, J) => (J.w.tell('board', j), J.w.say(fill(who.in, to), 6)) },
      {
        at: [way.to.E, way.to.N],
        name: to,
        stop: true,
        r: 17,
        words: [`To ${to[0]}`, `ไป${to[1]}`],
        limit: who.haste ? due : undefined,
        start: (j) => (j.riding = j.t),
      },
      {
        wait: 1.2,
        words: ['Getting out', 'กำลังลงรถ'],
        start: (j, J) => ((j.took = j.t - j.riding), (j.riding = 0), J.w.tell('alight', j)),
      },
    ],
    onBump(j, p, J) {
      if (!j.riding || j.t - j.said < 7) return;
      j.said = j.t;
      J.w.say(J.pick(REMARKS.bump), 4);
    },
    tick(j, dt, J) {
      // a word now and then: about the speed, the weather, the hour
      if (!j.riding) return;
      const v = J.w.me.speed,
        on = j.t - j.riding;
      j.fast = v > 24 ? j.fast + dt : max(0, j.fast - dt);
      if (j.t - j.said < 24 || on < 14) return;
      const say = (k) => ((j.said = j.t), (j.told = (j.told || '') + k), J.w.say(J.pick(REMARKS[k]), 5));
      if (j.fast > 3 && !who.haste) return say('fast');
      if (J.still > 25) return say('slow');
      if ((j.told || '').length > 14) return;
      const h = J.w.hour();
      if (/rain|storm/.test(J.w.sky()) && !/rain/.test(j.told)) return say('rain');
      if ((h > 21 || h < 4) && !/night/.test(j.told)) return say('night');
      if (!/half/.test(j.told)) return say('half');
    },
    finish(j, J) {
      const fare = tuk || asked ? price : meter(way.length, j.stood),
        late = who.haste && j.spare < 0,
        mood = 1 - j.hurt * (who.care ? 0.6 : 0.32) - (late ? 0.4 : 0) - max(0, (j.took - due) / due) * 0.4,
        tip = mood > 0.85 ? round((fare * (0.18 + J.w.random() * 0.22)) / 5) * 5 + (who.haste ? 20 : 0) : mood > 0.55 ? 5 : 0,
        k = mood > 0.85 ? 'good' : mood > 0.35 ? 'fair' : 'poor';
      J.w.say(J.pick(REMARKS[k]), 5);
      return {
        title: to,
        rows: [[tuk ? ['Fare', 'ค่าโดยสาร'] : ['Meter', 'มิเตอร์'], fare], tip && [['Tip', 'ทิป'], tip]].filter(Boolean),
        metres: way.length,
        seconds: j.took,
        pay: fare + tip,
        good: k === 'good',
      };
    },
  };
}

// ---- something has to be brought while it is hot ----
export const deliveries = {
  id: 'food',
  most: 2,
  async make(w, J) {
    if (!LIGHT.includes(w.me.by) && w.me.by !== 'foot') return null;
    const way = await endsOf(w, { from: [90, 700], to: [600, 3200] });
    return way && delivery(way, J.pick(FOOD));
  },
};
export function delivery(way, food) {
  const to = names(way.to),
    from = names(way.from),
    pay = max(30, round((22 + way.length * 0.011) / 5) * 5),
    due = round(way.seconds * (food.haste ? 1.1 : 1.35) + 40);
  return {
    title: food.dish,
    about: [`From ${from[0]} to ${to[0]}. ${food.note[0]}`, `จาก${from[1]}ไป${to[1]} ${food.note[1]}`],
    pay: [`฿${pay} and a tip`, `฿${pay} กับทิป`],
    from: way.from,
    to: way.to,
    length: way.length,
    food,
    sits: LIGHT,
    whole: 1, // how much of it is still where it belongs
    steps: [
      { sit: LIGHT, words: ['You need a scooter or a bicycle', 'ต้องมีสกู๊ตเตอร์หรือจักรยาน'] },
      {
        at: [way.from.E, way.from.N],
        name: from,
        stop: true,
        r: 14,
        words: [`Fetch it at ${from[0]}`, `ไปรับที่${from[1]}`],
        mark: 'job',
      },
      { wait: 1.6, words: ['Packing', 'กำลังห่อ'], start: (j, J) => (J.w.tell('load', j), J.w.say(food.note, 5)) },
      {
        at: [way.to.E, way.to.N],
        name: to,
        stop: true,
        r: 15,
        words: [`To ${to[0]}`, `ไป${to[1]}`],
        limit: due,
        start: (j) => (j.riding = j.t),
      },
      {
        wait: 0.8,
        words: ['Handing it over', 'กำลังส่งของ'],
        start: (j, J) => ((j.took = j.t - j.riding), (j.riding = 0), J.w.tell('unload', j)),
      },
    ],
    onBump(j, p, J) {
      if (!j.riding) return;
      j.whole = max(0, j.whole - p * food.soft * 0.45);
      if (food.soft > 0.4 && p > 0.3 && j.t - j.said > 6)
        ((j.said = j.t), J.w.say(['Careful, some food spilt.', 'ระวัง อาหารหกแล้ว'], 3));
    },
    finish(j, J) {
      const late = max(0, -j.spare),
        cold = cl(late / due, 0, 1),
        tip = late > 0 ? 0 : round((8 + 24 * cl(j.spare / due, 0, 0.5) * 2) / 5) * 5,
        k = cold > 0.6 ? 'late' : j.whole < 0.6 ? 'spilt' : late === 0 && j.whole > 0.9 ? 'good' : 'fair',
        got = round(pay * (1 - cold * 0.6) * (0.5 + 0.5 * j.whole));
      J.w.say(J.pick(BROUGHT[k]), 5);
      return {
        title: food.dish,
        rows: [[['Delivery', 'ค่าส่ง'], got], tip && j.whole > 0.6 && [['Tip', 'ทิป'], tip]].filter(Boolean),
        metres: way.length,
        seconds: j.took,
        pay: got + (j.whole > 0.6 ? tip : 0),
        good: k === 'good',
      };
    },
  };
}

// ---- a road against the clock ----
/** d: one of TRIALS; way: the route along it; best: seconds, if it has been driven before */
export function trial(d, way, best) {
  const n = cl(round(way.length / 700), 4, 24),
    L = way.line,
    G = [];
  let need = way.length / n,
    run = 0;
  for (let i = 2; i < L.length && G.length < n - 1; i += 2) {
    const l = hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]);
    while (run + l >= need && G.length < n - 1) {
      const f = (need - run) / l;
      G.push([L[i - 2] + (L[i] - L[i - 2]) * f, L[i - 1] + (L[i + 1] - L[i - 1]) * f]);
      need += way.length / n;
    }
    run += l;
  }
  G.push([L.at(-2), L.at(-1)]);
  const marks = { gold: round(way.seconds * 0.62), silver: round(way.seconds * 0.76), bronze: round(way.seconds * 0.95) };
  return {
    id: d.id,
    title: d.title,
    about: d.about,
    from: { E: L[0], N: L[1] },
    line: L,
    marks,
    best,
    sits: [...TAXI, ...LIGHT],
    clock: 'up',
    steps: [
      { sit: [...TAXI, ...LIGHT], words: ['Get into a car, tuk-tuk or scooter', 'หารถสักคัน'] },
      { at: [L[0], L[1]], name: d.title, stop: true, r: 20, words: ['To the start', 'ไปที่จุดเริ่ม'], mark: 'job' },
      { wait: 1, words: ['Three', 'สาม'], count: 3 },
      { wait: 1, words: ['Two', 'สอง'], count: 2 },
      { wait: 1, words: ['One', 'หนึ่ง'], count: 1 },
      ...G.map((g, i) => ({
        at: g,
        r: 24,
        gate: i + 1,
        of: n,
        words: [`Gate ${i + 1} of ${n}`, `ด่านที่ ${i + 1} จาก ${n}`],
        start: i ? undefined : (j) => (j.riding = j.t),
      })),
    ],
    finish(j) {
      const s = j.t - j.riding,
        medal = s <= marks.gold ? 'gold' : s <= marks.silver ? 'silver' : s <= marks.bronze ? 'bronze' : '',
        first = !best || s < best;
      return {
        title: d.title,
        time: s,
        best: first ? s : best,
        record: first,
        medal,
        rows: medal
          ? [
              [
                { gold: ['Gold', 'ทอง'], silver: ['Silver', 'เงิน'], bronze: ['Bronze', 'ทองแดง'] }[medal],
                { gold: 300, silver: 180, bronze: 90 }[medal],
              ],
            ]
          : [],
        pay: { gold: 300, silver: 180, bronze: 90 }[medal] || 0,
        good: !!medal,
      };
    },
  };
}
export const trials = TRIALS.map((d) => ({ ...d, points: d.via.map(([lon, lat]) => geo(lon, lat)) }));
/** Finds the road of a trial through all its points -> { line, length, seconds } or null */
export async function course(d, route) {
  const out = { line: [], length: 0, seconds: 0 };
  for (let i = 1; i < d.points.length; i++) {
    const r = await route(d.points[i - 1], d.points[i], d.by || 'car');
    if (!r) return null;
    out.line.push(...(i > 1 ? r.line.subarray(2) : r.line));
    out.length += r.length;
    out.seconds += r.seconds;
  }
  return out;
}

// ---- stamps ----
const sights = FAMOUS.map(([id, en, th, lon, lat, kind, size]) => {
  const [E, N] = geo(lon, lat);
  return { id, name: en, th, E, N, kind, r: cl(size * 0.6, 60, 2500) };
});
/** The famous place one stands in, the smallest first, or null */
export function sightAt(E, N) {
  let best = null;
  for (const p of sights) if (abs(p.E - E) < p.r && hypot(p.E - E, p.N - N) < p.r && (!best || p.r < best.r)) best = p;
  return best;
}

// ---- postcards ----
export const cards = CARDS.map((c) => {
  const p = sights.find((q) => q.id === c.of);
  return { ...c, id: c.of, E: p.E, N: p.N, name: [p.name, p.th] };
});
/**
 * Is a picture taken from here one of the postcards? shot = { E, N, y: metres above the ground, yaw, pit (radians), fov (degrees), aspect, hour }
 * -> { card, ok, why }: why = 'hour' | 'far' | 'near' | 'aim' when it nearly is; null when it is nothing like it
 */
export function judge(shot) {
  let nearly = null;
  for (const c of cards) {
    const dE = c.E - shot.E,
      dN = c.N - shot.N,
      d = hypot(dE, dN);
    if (d > c.from[1] * 1.6) continue;
    let turn = atan2(dE, dN) - shot.yaw;
    turn -= 2 * PI * round(turn / (2 * PI));
    const wide = atan(Math.tan((shot.fov * PI) / 360) * (shot.aspect || 1.6)),
      up = atan2(c.high - shot.y, max(d, 1)) - shot.pit,
      close = d < 25, // in the middle of it every direction will do
      aimed = close || (abs(turn) < wide * 0.75 && abs(up) < (shot.fov * PI) / 360);
    let why = '';
    if (!aimed) why = 'aim';
    else if (d < c.from[0]) why = 'near';
    else if (d > c.from[1]) why = 'far';
    else if (c.look !== undefined && abs((((shot.yaw * 180) / PI - c.look + 540) % 360) - 180) > 50) why = 'side';
    else if (c.hours && !inHours(c.hours, shot.hour)) why = 'hour';
    if (!why) return { card: c, ok: true };
    if (why !== 'aim') nearly = { card: c, ok: false, why };
  }
  return nearly;
}
