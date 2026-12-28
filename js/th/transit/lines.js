// The lines of the country: their curves, stations and timetables. js/th/transit/data is written by pipeline/country/transit_rail.py.
// No drawing here, runs in Node: read(name) -> ArrayBuffer brings a file.
import { Course } from './course.js';
import { plan, given, each, departures, arrivals, where, ahead, stay, since, LOOP } from './timetable.js';

// what runs, how fast, and where it stops
const upTo = (r) => (q) => q.rank <= r;
export const KINDS = {
  special: { id: 'special', top: 27, serves: upTo(1), th: 'ด่วนพิเศษ', en: 'Special Express' },
  rapid: { id: 'rapid', top: 25, serves: upTo(2), th: 'เร็ว', en: 'Rapid' },
  railcar: { id: 'railcar', top: 27, serves: upTo(2), th: 'ดีเซลราง', en: 'Railcar' },
  ordinary: { id: 'ordinary', top: 25, serves: upTo(3), th: 'ธรรมดา', en: 'Ordinary' },
  local: { id: 'local', top: 20, serves: upTo(5), th: 'ท้องถิ่น', en: 'Local' },
  excursion: { id: 'excursion', top: 24, serves: upTo(1), th: 'รถไฟลอยน้ำ', en: 'Floating Train' },
  freight: { id: 'freight', top: 24, serves: () => false, th: 'สินค้า', en: 'Goods' },
  metro: { id: 'metro', top: 21, serves: () => true, th: 'รถไฟฟ้า', en: 'Metro' },
  airport: { id: 'airport', top: 38, serves: () => true, th: 'แอร์พอร์ตลิงก์', en: 'Airport Link' },
};
const trunk = ['special', 'ordinary', 'freight', 'railcar', 'rapid', 'ordinary'],
  // the two lines to the north-east share a single track for long stretches: they take turns
  turns = (mine, which) => mine.flatMap((k) => (which ? [null, k] : [k, null]));
const RULES = {
  north: { H: 900, order: trunk, phase: 450 },
  // two of its turns belong to the trains to the Pa Sak lake
  ubon: { H: 900, order: turns(['special', 'ordinary', 'railcar', null, null, 'ordinary'], 0), phase: 0 },
  pasak: { H: 900, order: [null, null, null, null, null, null, 'excursion', null, 'railcar', null, null, null], phase: 0 },
  nongkhai: { H: 900, order: turns(['ordinary', 'special', 'ordinary', 'rapid', 'freight', 'railcar'], 1), phase: 0 },
  south: { H: 900, order: trunk, phase: 100 },
  namtok: { H: 1800, order: ['ordinary', 'local', 'railcar'], phase: 450 }, // twice the beat of the south, on whose rails it leaves Bangkok
  padang: { H: 1500, ends: 90, order: ['railcar', 'freight'], phase: 425 },
  buayai: { H: 1800, order: ['railcar', 'freight', 'ordinary'], phase: 900 }, // a quarter of an hour after the train from Bangkok comes to Suranarai
  kantang: { H: 1500, order: ['railcar'], phase: 700 },
  nakhonsi: { H: 1200, order: ['railcar', 'ordinary'], phase: 400 },
  suphan: { H: 1800, order: ['railcar'], phase: 900 },
  east: { H: 900, order: ['ordinary', 'railcar'], phase: 0 },
  pattaya: { H: 900, order: ['railcar', 'freight', 'ordinary'], phase: 450 },
  mahachai: { H: 900, order: ['local'], phase: 61 },
  maeklong: { H: 1200, order: ['local'], phase: 0 },
};
// Places that others build by hand, and what is left to us there. s in metres of the line.
//   single: no loop at the far end; stop: where the middle of the train stands there; slow: [from, to, m/s]; bare: from here on only rails and trains, `low` metres above the ground;
//   rails: [from, to] where only rails and trains are ours, `high` metres above the sea;
//   straight: [from, to, a point, another, blend]: dead straight there along the line through two points of the country, easing in and out over so many metres;
//   first: where the middle of a train stands at the beginning of the line;
//   hall: { at: a station in a hall built by hand that has its own platforms, up to `to` metres of the line; apart: how far its tracks lie from the middle there; half: how far ours go to either side of the station; many: people who wait }
//     theirs: [from, to] of the platforms that somebody else has built, metres from the station: people wait there; rise: their height above the rails
//   slab: [[metres of the line, height], ...]: the deck of a viaduct in Bangkok, which the pipeline builds with those of the city trains (transit_decks.mjs);
//     roof: up to here somebody else has laid the rails
//     lifts: { station: [[side (1: right of the line), metres along the platform, metres behind it (below 0: inside it)], ...] }: from the street up to it
//   halt: [from, to] where the deck of a bridge is wider and has a rail, for a train stops there and people get off
//   gone: stations of which we build nothing
//   plain: stations of which we lay the platforms and nothing else
export const LAKE = 57250; // where the floating train stands on the water, metres on the line to Bua Yai
const HUA = {
  // the bay at the left of the old terminus (js/th/hua-lamphong): 6.7 m between two platforms, 10.85 m beside the middle of the hall
  straight: [0, 82, [-1507.596, -577.535], [-1495.475, -496.436], 60],
  hall: { at: 'Bangkok', to: 73, apart: 1.75, half: 190, many: 26 },
  plain: ['Bangkok'],
};
// The new central station (js/lm/aphiwat): all lines that begin there leave from tracks 6 and 7 of its lower deck, on the viaduct from the first metre.
const APHIWAT = {
  straight: [0, 273, [1144.15, 6576.148], [1241.789, 6827.875], 90],
  hall: { at: 'Krung Thep Aphiwat', theirs: [-20, 250], half: 250, apart: 2, rise: 0.95, many: 30 },
  gone: ['Krung Thep Aphiwat'],
  // the viaduct to the north: over the roads at the northern bus station and at Lak Si it is as high as in truth, lower at the airport, down before Rangsit
  slab: [
    [0, 9.5],
    [1000, 9.5],
    [1750, 19],
    [12400, 19],
    [12900, 12.5],
    [16350, 12.5],
    [17050, 0],
  ],
  roof: 272,
  lifts: {
    Chatuchak: [[1, -1, 1.5], [-1, -51, 5]],
    'Wat Samian Nari': [[1, -1, 1.5], [-1, -1, 5]],
    'Bang Khen': [[1, -1, 1.5], [-1, 45, 3]],
    'Thung Song Hong': [[1, -1, 1.5], [-1, -1, 3]],
    'Lak Si': [[1, -1, 1.5], [-1, 45, 3]],
    'Kan Kheha': [[1, -1, 3], [-1, 3, 3]],
    'Don Muang': [[1, -4.5, -4], [-1, -4.5, -2.35]],
  }, // prettier-ignore
};
const HANDS = {
  // at the old terminus the longest train stands with its engine three metres from the buffers
  east: { first: 97, ...HUA },
  pattaya: { first: 106, ...HUA },
  // the long bridges of the lake lie low over the water; where trains from Bangkok pass each other
  buayai: { low: 1.3, halt: [LAKE - 120, LAKE + 120], loops: [15540, 28525, 64100, 74910], gone: ['Pa Sak Lake'] },
  silom: { tail: 220 }, // beyond National Stadium trains turn on the end of the viaduct
  maeklong: { single: true, stop: 33897, slow: [[33400, 34000, 4]], bare: 33560, low: 0.1, gone: ['Mae Klong'] }, // prettier-ignore
  // the hall at the end is js/th/mahachai
  mahachai: { single: true, stop: 31013, slow: [[30800, 31035, 4]], bare: 30981, low: 0.1, gone: ['Maha Chai'] },
  // at Hua Hin trains still stop on the ground before the old wooden station, and not on the viaduct beside it
  // over the river at Bang Son, and down again beyond the third big road
  south: {
    lifts: { 'Bang Son': [[-1, 45, 0.25], [1, 45, 0.25]] }, // prettier-ignore
    slab: [
      [0, 9.5],
      [2800, 9.5],
      [3050, 12.5],
      [7850, 12.5],
      [8500, 0],
    ],
    plain: ['Hua Hin'],
    moved: { 'Hua Hin': 221250 },
    level: [219710],
  },
  // the bridge at Kanchanaburi is modelled by hand: from here come only the rails, dead level, and trains at a walking pace
  namtok: {
    rails: [119222, 119545],
    never: [
      [119222, 119545],
      [173180, 173730],
    ], // neither on the bridge nor on the viaducts of Tham Krasae // prettier-ignore
    high: 32.25,
    slow: [[119200, 119560, 3]],
    straight: [119222, 119545, [-111067.701, 32395.958], [-111211.007, 32107.27], 60],
  },
};
// Where lines lie on the very same rails beyond what the file says (`shares`): from, to, whose rails they are, how many metres further on it
// that is. Checked by tools/test/transit-same.mjs.
const SAME = {
  // the first metres at Hua Lamphong, Hat Yai and Thung Song
  south: [[0, 272, 'north', 0]],
  padang: [[0, 480, 'south', 936486.1]],
  kantang: [[0, 300, 'south', 764885.6]],
  nongkhai: [[171450, 171700, 'ubon', 0], [172600, 260100, 'ubon', 1.95]],
  buayai: [[1000, 11000, 'ubon', 105487.2]],
  pasak: [[116480, 1e9, 'buayai', -105487.2]],
  namtok: [[6300, 62750, 'south', 9169.3]],
  pattaya: [[15300, 15500, 'east', 0], [18900, 19950, 'east', 0.15], [23000, 23450, 'east', 0.1], [24050, 24300, 'east', 0.2], [24700, 26500, 'east', 0.3], [27300, 27750, 'east', 0.1], [31050, 60950, 'east', -0.65]],
}; // prettier-ignore
// The floating train: from Bangkok on the rails to the north-east as far as Kaeng Khoi, then over the lake behind the Pa Sak dam, where it stands
// on the water for twenty minutes, to Khok Salung and back. In its shadow, half an hour later, a local train as far as Suranarai, where the trains
// to Bua Yai begin. Both have the single track over the lake for themselves.
const JOIN = { id: 'pasak', of: ['ubon', 'buayai'], leave: 116480, shift: 105487.2, end: 75600 };
// where they are at which half turn, so that all find a second track where they pass each other: tools/test/transit-lake.mjs
const FLOAT = [{ 'Ban Chong Tai': 24, 'Khao Hin Dat': 26, 'Khok Salung': 36 }, { 'Ban Chong Tai': 24, 'Khao Hin Dat': 26, 'Khok Salung': 34, Suranarai: 36 }]; // prettier-ignore
function join([a, b]) {
  const { id, leave, shift, end } = JOIN,
    cut = (k) => [
      ...(a[k] ?? []).filter((q) => q[0] < leave).map((q) => [q[0], Math.min(q[1], leave), ...q.slice(2)]),
      ...(b[k] ?? []).filter((q) => q[1] > leave - shift && q[0] < end).map((q) => [Math.max(leave, q[0] + shift), Math.min(end, q[1]) + shift, ...q.slice(2)]),
    ]; // prettier-ignore
  return {
    id,
    th: 'รถไฟลอยน้ำ เขื่อนป่าสัก',
    en: 'Pa Sak Lake Line',
    kind: 'srt',
    joined: true,
    at: a.at,
    len: end + shift,
    box: a.box.map((x, i) => (i < 2 ? Math.min : Math.max)(x, b.box[i])),
    two: cut('two'),
    bridge: cut('bridge'),
    tunnel: cut('tunnel'),
    shares: ['ubon', leave + 5],
    stations: [
      ...a.stations.filter((q) => q[0] < leave),
      ...b.stations.filter((q) => q[0] > leave - shift && q[0] < end).map((q) => [q[0] + shift, ...q.slice(1)]),
    ],
  };
}
const CITY = { bts: 210, mrt: 270, mono: 270, arl: 480 };

const CROSS = 90; // metres a train takes from one track to the other
const smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
// height of a viaduct at x between the places [metre, height] it is given at. Asked very often: nothing is made anew here
const slabAt = (S, x) => {
  let i = 1;
  while (i < S.length - 1 && x > S[i][0]) i++;
  const A = S[i - 1],
    B = S[i];
  return A[1] + (B[1] - A[1]) * Math.max(0, Math.min(1, (x - A[0]) / (B[0] - A[0])));
};
export class Line {
  constructor(meta) {
    Object.assign(this, meta); // id, th, en, kind, len, box, two, bridge, tunnel, shares
    this.hand = { ...(meta.stations[0][3] === APHIWAT.hall.at && APHIWAT), ...HANDS[meta.id] };
    const { moved, level } = this.hand;
    this.stations = meta.stations.map(([s, side, th, en, rank], i) => ({ s: moved?.[en] ?? s, side, th, en: en || th, rank, i, line: this })); // prettier-ignore
    if (level) this.bridge = meta.bridge.filter(([a]) => !level.includes(a));
    // what the map takes for a tunnel is the roof of the hall
    if (this.hand.slab) this.tunnel = meta.tunnel?.filter(([a]) => a > 600);
    if (this.hand.slab) this.bridge = this.bridge.filter(([a]) => a > 600);
    this.city = !['srt', 'local'].includes(meta.kind);
    this.gauge = this.city && meta.kind !== 'mono' ? 1.435 : 1;
    // timber viaducts along the cliff above the Khwae Noi
    if (meta.id === 'namtok') {
      this.trestles = [[173180, 173470], [173540, 173730]]; // prettier-ignore
      this.arched = [119200, 119500]; // the bridge at Kanchanaburi with its curved trusses
    }
    this.course = null;
    this.plan = null;
    this.asked = null;
  }
  /** what each table of the plan is: 'special', 'freight', ... */
  get runs() {
    return [...new Set((RULES[this.id]?.order ?? []).filter(Boolean))];
  }
  // whose rails these are, if not its own: [line, metres on it, the stretch], else null
  same(s) {
    if (this.on) for (const q of this.on) if (s >= q[0] && s < q[1]) return [q[2], s + q[3], q];
    return null;
  }
  // all lines on these rails, itself first: [[line, metres on it]]
  kin(s) {
    const root = (l, x) => {
      for (let q; (q = l.same(x));) [l, x] = q;
      return [l, x];
    };
    const [me, at] = root(this, s),
      out = [[this, s]];
    for (const l of this.all || [])
      for (const x of new Set([at, ...(l.on || []).map((q) => at - q[3])])) {
        if (l === this || x < 0 || x > l.len || out.some((o) => o[0] === l)) continue;
        const [r, y] = root(l, x);
        if (r === me && Math.abs(y - at) < 8) out.push([l, x]);
      }
    return out;
  }
  // takes over what a worker has read and worked out: { E, N, s, h, plan }, stations by their number
  take(d) {
    this.course = new Course(d.E, d.N, d.s, d.h);
    if (d.grid) this.course.grid = d.grid;
    const st = (i) => (i === null ? null : this.stations[i]);
    this.plan = d.plan;
    for (const m of d.plan.meets) m.station = st(m.station);
    for (const t of d.plan.tables) for (const q of t.stops) q.station = st(q.station);
    this.places();
    this.lay();
    return this;
  }
  places() {
    const p = [0, 0, 0, 0, 0];
    for (const q of this.stations) {
      this.course.at(q.s, p);
      [q.E, q.N] = p;
    }
  }
  // only where it runs, without its timetable
  curve(read) {
    if (this.joined)
      return (this.drawn ??= Promise.all(this.from2.map((l) => l.curve(read))).then(() => {
        const [a, b] = this.from2.map((l) => l.course),
          i = a.s.findIndex((s) => s > JOIN.leave),
          j = b.s.findIndex((s) => s > JOIN.leave - JOIN.shift + 1),
          k = b.s.findIndex((s) => s >= JOIN.end),
          put = (n, d = 0) => Float64Array.from([...a[n].subarray(0, i), ...b[n].subarray(j, k + 1).map((x) => x + d)]);
        this.course = new Course(put('E'), put('N'), put('s', JOIN.shift));
        this.len = this.course.len;
      }));
    return (this.drawn ??= read(`rail-${this.id}.bin`).then((b) => {
      this.course = Course.fromFile(this.at, this.n, b);
      if (this.hand.straight) this.course = this.course.straightened(...this.hand.straight);
    }));
  }
  async load(read) {
    if (this.joined) await this.from2[0].load(read);
    return (this.asked ??= this.curve(read).then(() => {
      this.places();
      if (this.joined) {
        this.plan = this.between(this.from2[0].plan);
        this.lay();
        return this;
      }
      const R = RULES[this.id] || {
        H: CITY[this.kind],
        order: [this.kind === 'arl' ? 'airport' : 'metro'],
        phase: (this.id.length * 37) % 200,
      };
      const names = [...new Set(R.order.filter(Boolean))];
      this.plan = plan(this.course, this.stations, {
        top: 28,
        dwell: this.city ? 24 : 42,
        pull: this.city ? 0.9 : undefined,
        side: this.city ? 0.9 : undefined,
        free: this.city,
        ends: this.city ? 60 : 200,
        ...R,
        ...this.ends(R.order),
        slow: this.hand.slow,
        never: this.hand.never,
        single: this.hand.single,
        kinds: names.map((k) => KINDS[k]),
        order: R.order.map((k) => names.indexOf(k)),
      });
      this.lay();
      return this;
    }));
  }
  // the floating train: with the others to Kaeng Khoi, where it leaves them
  between({ meets }) {
    const R = RULES.pasak,
      names = R.order.filter(Boolean),
      kinds = names.map((k) => KINDS[k]),
      by = meets.filter((m) => m.s < JOIN.leave + 900),
      lists = FLOAT.map((at, i) => {
        const L = by.map((m, n) => ({ s: m.s, meet: m.n, dwell: n ? 42 : 200, station: this.stations.find((q) => q.en === m.station?.en) ?? null })); // prettier-ignore
        for (const q of this.stations) {
          const n = at[q.en] ?? null,
            far = q.s > JOIN.leave + 900,
            end = n === 36;
          if (L.some((p) => p.station === q) || q.s < L[0].s + 700) continue;
          if (n !== null) L.push({ s: q.s, meet: n, dwell: end ? 500 : 42, station: q });
          else if (i === 0 && q.en === 'Pa Sak Lake') L.push({ s: q.s, meet: null, dwell: 1200, station: q });
          else if (i === 0 ? q.rank <= 1 || q.en === 'Pasak Jolasid Dam' : q.rank <= (far ? 5 : 1)) L.push({ s: q.s, meet: null, dwell: 34, station: q }); // prettier-ignore
        }
        L.sort((a, b) => a.s - b.s);
        return L.slice(0, L.findIndex((q) => q.meet === 36) + 1);
      });
    return given(this.course, kinds, lists, {
      H: R.H,
      top: 28,
      phase: R.phase,
      back: 36,
      order: R.order.map((k) => names.indexOf(k)),
    });
  }
  // where the middle of a train stands at either end: at the station, but with all of the train on the track
  ends(order) {
    // in the city the platforms are where they are, and the rails go on behind them
    if (this.city) {
      const L = this.stations;
      return { tail: this.hand.tail, from: L[0].s - (this.hand.tail ?? 0), to: this.len - L[L.length - 1].s };
    }
    const half = order.length === 1 ? 64 : 154,
      put = (a, b, x) => {
        const q = this.stations.find((q) => Math.abs(q.s - x) <= 700);
        return Math.max(a, Math.min(b, q ? q.s : x));
      };
    return {
      from: this.from ?? this.hand.first ?? put(half, 900, 0),
      to: this.len - (this.hand.stop ?? put(this.len - 900, this.len - half, this.len)),
    };
  }
  // The second track: spans [from, to] where there are two, ends included in the easing. Where trains meet on a single track there is a loop.
  lay() {
    const L = this.two.map(([a, b]) => [a, b, this.city ? 2.05 : 2.1]);
    if (!this.city)
      for (const m of this.plan.meets) {
        if (m.end && m.n && this.hand.single) continue;
        const a = m.s - LOOP / 2 - (m.end ? 300 : 0),
          b = m.s + LOOP / 2 + (m.end ? 300 : 0);
        L.push([a, b, 2.1]);
      }
    for (const s of this.hand.loops ?? []) L.push([s - LOOP / 2, s + LOOP / 2, 2.1]);
    L.sort((a, b) => a[0] - b[0]);
    this.pairs = [];
    for (const q of L) {
      const p = this.pairs[this.pairs.length - 1];
      // two loops with less than 250 m between them are one
      if (p && q[0] < p[1] + 250) p[1] = Math.max(p[1], q[1]);
      else this.pairs.push([...q]);
    }
  }
  // how far each of the two tracks lies from the middle: 0 on single track
  apart(s) {
    const o = this.on && this.same(s),
      H = this.hand.hall;
    if (o && o[0].pairs) return o[0].apart(o[1]);
    for (const [a, b, wide] of this.pairs) {
      const d = H?.to && s < H.to + 60 ? H.apart + (wide - H.apart) * smooth((s - H.to) / 60) : wide;
      if (s < a - 70) return 0;
      if (s <= b + 70) return d * smooth((s - a + 70) / 70) * smooth((b + 70 - s) / 70);
    }
    return 0;
  }
  // height of the rails above the ground on a viaduct, 0 on the ground. Ramps of 2.4 % lead up to it.
  raised(s) {
    const S = this.hand.slab;
    if (S && s < S[S.length - 1][0] + 60) {
      // straight from place to place, the corners rounded off over 120 m
      let h = 0;
      for (let k = -3; k <= 3; k++) h += slabAt(S, s + k * 20) / 7;
      return h;
    }
    if (!this.decks)
      this.decks = this.bridge
        .filter(([a, b, l]) => (this.city || b - a > 700) && l > 0)
        .map(([a, b, l]) => [a, b, this.city ? (this.kind === 'arl' ? 16 : 13) : (this.hand.low ?? 9.5)]);
    let h = 0;
    for (const [a, b, y] of this.decks) {
      const r = y / 0.024;
      if (s > a - r && s < b + r) h = Math.max(h, y * smooth((s - a + r) / r) * smooth((b + r - s) / r));
    }
    return h;
  }
  // f(no, way, kind, s, v, a) for every train between a and b at clock time t
  each(t, a, b, f) {
    if (this.plan) each(this.plan, t, a, b, f);
  }
  departures(station, t, n) {
    return departures(this.plan, station.s, t, n)
      .map((d) => ({ ...d, line: this, train: this.train(d.no, d.way) }))
      .filter((d) => d.train.to !== station);
  }
  arrivals(station, t, n) {
    return arrivals(this.plan, station.s, t, n).map((d) => ({ ...d, line: this }));
  }
  /** the two tracks of a line through the city, from data/decks.json */
  tracks(d) {
    this.rails = d;
    // where trains that turn change over to the other track: the last place before the station at which the two lie side by side
    const S = this.stations,
      from = (s, k) => {
        for (let q = 55; q < 900; q += 10) if (this.lie(s + k * q, 1)[0] - this.lie(s + k * q, -1)[0] < 5.6 && this.lie(s + k * (q + CROSS), 1)[0] - this.lie(s + k * (q + CROSS), -1)[0] < 5.6) return q; // prettier-ignore
        return 60;
      };
    this.over = [from(S[0].s, 1), from(S[S.length - 1].s, -1)];
  }
  // [metres to the left of the course, height above the street, or -1 under it] of the track for that way
  lie(s, way) {
    const { step, l, r, h, hr } = this.rails,
      q = Math.max(0, Math.min(l.length - 1.001, s / step)),
      i = Math.floor(q),
      f = q - i,
      at = (A) => (A[i] + (A[i + 1] - A[i]) * f) / 100,
      H = way < 0 && hr ? hr : h;
    return [at(way > 0 ? l : r), H[i] < 0 || H[i + 1] < 0 ? -1 : at(H)];
  }
  /** do the rails there belong to the viaduct made by hand? */
  made(s) {
    return (this.rails.own ?? []).some(([a, b]) => s > a && s < b);
  }
  /** the same for one train: at the end of the line it comes in on the track on which it will leave */
  track(s, way) {
    const a = this.lie(s, way),
      S = this.stations,
      tail = this.hand.tail;
    let far = 1e9;
    if (way > 0) far = S[S.length - 1].s - s - this.over[1];
    else if (!tail) far = s - S[0].s - this.over[0];
    // or, where it turns behind the station, it changes over when it comes back
    if (tail && way > 0 && s < S[0].s) far = s - S[0].s + tail - 45;
    if (far > CROSS) return a;
    const b = this.lie(s, -way),
      m = smooth((CROSS - far) / CROSS);
    return [a[0] + (b[0] - a[0]) * m, a[1] < 0 ? -1 : a[1] + (b[1] - a[1]) * m];
  }
  /** on which side of a train that way the platform is: 1 right, -1 left, as everywhere that has one on either side of the tracks */
  doors(q, way) {
    if (q.en === 'Siam') return (this.id === 'silom' ? -1 : 1) * way; // one platform between the two lines, on both floors
    const S = this.stations,
      over = q === S[S.length - 1] ? way > 0 : q === S[0] && !this.hand.tail && way < 0; // it stands on the track of the others
    return (q.island ? 1 : -1) * (over ? -1 : 1);
  }
  stay(no, way, t) {
    return stay(this.plan, no, way, t);
  }
  since(q, way, t, m, first) {
    return since(this.plan, q.s, way, t, m, first);
  }
  where(no, way, t, out) {
    return where(this.plan, no, way, t, out);
  }
  ahead(no, way, t) {
    return ahead(this.plan, no, way, t).filter((q) => q.station);
  }
  kindOf(no) {
    const m = this.plan.order.length;
    return this.plan.tables[this.plan.order[((no % m) + m) % m]].id;
  }
  train(no, way) {
    const kind = this.kindOf(no),
      stops = this.joined ? this.plan.tables.find((T) => T.id === kind).stops : this.plan.meets,
      end = (way > 0 ? stops[stops.length - 1].station : stops[0].station) ?? (this.city ? this.stations[0] : null);
    return { id: `${this.id}:${no}:${way}`, kind, to: end };
  }
}
export async function readLines(read) {
  const { lines } = JSON.parse(new TextDecoder().decode(await read('rail.json')));
  // trains of the city stop in the middle of the hall, whatever the map says (pipeline/country/transit_decks.mjs)
  const stops = JSON.parse(new TextDecoder().decode(await read('stops.json')));
  for (const m of lines) stops[m.id]?.forEach((s, i) => s !== null && (m.stations[i][0] = s));
  const by_ = (id) => lines.find((m) => m.id === id);
  by_('buayai')?.stations.push([LAKE, -1, 'กลางเขื่อนป่าสัก', 'Pa Sak Lake', 9]);
  by_('buayai')?.stations.sort((a, b) => a[0] - b[0]);
  const parts = JOIN.of.map(by_);
  const L = lines.concat(parts.every(Boolean) ? join(parts) : []).map((m) => new Line(m));
  // [metres along the line, angle to it in degrees, width, rank 0 path .. 5 main road], see pipeline/country/transit_cross.py
  const cross = JSON.parse(new TextDecoder().decode(await read('cross.json')));
  for (const l of L) l.cross = cross[l.id] || [];
  const by = Object.fromEntries(L.map((l) => [l.id, l]));
  // what two lines have in common they cross in common; the owner comes first in the list
  for (const l of L) if (l.shares) l.cross = [...by[l.shares[0]].cross.filter(([s]) => s < l.shares[1]), ...l.cross];
  for (const l of L) {
    l.all = L;
    const on = [...(l.shares ? [[0, l.shares[1] - 5, l.shares[0], 0]] : []), ...(SAME[l.id] || [])];
    if (on.length) l.on = on.map(([a, b, id, d]) => [a, b, by[id], d]);
  }
  if (by.pasak) {
    by.pasak.from2 = JOIN.of.map((id) => by[id]);
    by.pasak.cross.push(...by.buayai.cross.filter(([s]) => s > JOIN.leave - JOIN.shift && s < JOIN.end).map(([s, ...q]) => [s + JOIN.shift, ...q])); // prettier-ignore
  }
  // this one is walked from Saraburi, but its trains begin where those from Bangkok end
  if (by.buayai) by.buayai.from = by.buayai.stations.find((q) => q.en === 'Suranarai')?.s ?? 0;
  // and at Thung Song the railcar to Kantang waits on its own rails, just beyond the points, or it would stand in the way of the south
  if (by.kantang) ((by.kantang.from = 470), (by.kantang.stations[0].rank = 9));
  return L;
}
