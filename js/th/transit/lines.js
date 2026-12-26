// The lines of the country: their curves, stations and timetables. js/th/transit/data is written by pipeline/country/transit_rail.py.
// No drawing here, runs in Node: read(name) -> ArrayBuffer brings a file.
import { Course } from './course.js';
import { plan, each, departures, arrivals, where, ahead, LOOP } from './timetable.js';

// what runs, how fast, and where it stops
const upTo = (r) => (q) => q.rank <= r;
export const KINDS = {
  special: { id: 'special', top: 27, serves: upTo(1), th: 'ด่วนพิเศษ', en: 'Special Express' },
  rapid: { id: 'rapid', top: 25, serves: upTo(2), th: 'เร็ว', en: 'Rapid' },
  railcar: { id: 'railcar', top: 27, serves: upTo(2), th: 'ดีเซลราง', en: 'Railcar' },
  ordinary: { id: 'ordinary', top: 25, serves: upTo(3), th: 'ธรรมดา', en: 'Ordinary' },
  local: { id: 'local', top: 20, serves: upTo(5), th: 'ท้องถิ่น', en: 'Local' },
  freight: { id: 'freight', top: 24, serves: () => false, th: 'สินค้า', en: 'Goods' },
  metro: { id: 'metro', top: 21, serves: () => true, th: 'รถไฟฟ้า', en: 'Metro' },
  airport: { id: 'airport', top: 38, serves: () => true, th: 'แอร์พอร์ตลิงก์', en: 'Airport Link' },
};
const trunk = ['special', 'ordinary', 'freight', 'railcar', 'rapid', 'ordinary'],
  // the two lines to the north-east share a single track for long stretches: they take turns
  turns = (mine, which) => mine.flatMap((k) => (which ? [null, k] : [k, null]));
const RULES = {
  north: { H: 900, order: trunk, phase: 450 },
  ubon: { H: 900, order: turns(['special', 'ordinary', 'railcar', 'freight', 'rapid', 'ordinary'], 0), phase: 0 },
  nongkhai: { H: 900, order: turns(['ordinary', 'special', 'ordinary', 'rapid', 'freight', 'railcar'], 1), phase: 0 },
  south: { H: 900, order: trunk, phase: 100 },
  namtok: { H: 1200, order: ['ordinary', 'local', 'railcar'], phase: 200 },
  padang: { H: 1500, order: ['railcar', 'freight'], phase: 500 },
  buayai: { H: 1500, order: ['railcar', 'freight', 'ordinary'], phase: 300 },
  kantang: { H: 1500, order: ['railcar'], phase: 700 },
  nakhonsi: { H: 1200, order: ['railcar', 'ordinary'], phase: 400 },
  suphan: { H: 1800, order: ['railcar'], phase: 900 },
  east: { H: 900, order: ['ordinary', 'railcar'], phase: 0 },
  pattaya: { H: 900, order: ['railcar', 'freight', 'ordinary'], phase: 450 },
  mahachai: { H: 900, order: ['local'], phase: 60 },
  maeklong: { H: 1200, order: ['local'], phase: 0 },
};
// Places that others build by hand, and what is left to us there. s in metres of the line.
//   single: no loop at the far end; stop: where the middle of the train stands there; slow: [from, to, m/s]; bare: from here on only rails and trains, `low` metres above the ground;
//   rails: [from, to] where only rails and trains are ours, `high` metres above the sea;
//   plain: stations of which we lay the platforms and nothing else
const HANDS = {
  maeklong: { single: true, stop: 33897, slow: [[33400, 34000, 4]], bare: 33560, low: 0.1, gone: ['Mae Klong'] }, // prettier-ignore
  // at Hua Hin trains still stop on the ground before the old wooden station, and not on the viaduct beside it
  south: { plain: ['Hua Hin'], moved: { 'Hua Hin': 221250 }, level: [219710] },
  // the bridge at Kanchanaburi is modelled by hand: from here come only the rails, dead level, and trains at a walking pace
  // along `axis` (two points of its middle, metres of the country) the track is pulled straight, easing in and out over 60 m
  namtok: {
    rails: [119222, 119545],
    high: 32.25,
    slow: [[119200, 119560, 3]],
    axis: [-111067.7, 32395.96, -111211.01, 32107.27],
  },
};
const CITY = { bts: 210, mrt: 270, mono: 270, arl: 480 };

const smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
export class Line {
  constructor(meta) {
    Object.assign(this, meta); // id, th, en, kind, len, box, two, bridge, tunnel, shares
    this.hand = HANDS[meta.id] || {};
    const { moved, level } = this.hand;
    this.stations = meta.stations.map(([s, side, th, en, rank], i) => ({ s: moved?.[en] ?? s, side, th, en: en || th, rank, i, line: this })); // prettier-ignore
    if (level) this.bridge = meta.bridge.filter(([a]) => !level.includes(a));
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
  // takes over what a worker has read and worked out: { E, N, s, h, plan }, stations by their number
  take(d) {
    this.course = new Course(d.E, d.N, d.s, d.h);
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
  // the knots there lie far apart: between them come new ones, every 10 m, drawn towards the axis
  straighten([E0, N0, E1, N1], [a, b]) {
    const C = this.course,
      l = Math.hypot(E1 - E0, N1 - N0),
      e = (E1 - E0) / l,
      n = (N1 - N0) / l,
      K = [],
      p = [];
    for (let i = 0; i < C.n; i++) if (C.s[i] < a - 60 || C.s[i] > b + 60) K.push([C.s[i], C.E[i], C.N[i], C.h?.[i]]);
    for (let s = a - 60; s <= b + 60; s += 10) {
      const [E, N, , , h] = C.at(s, p),
        off = smooth((s - a + 60) / 60) * smooth((b + 60 - s) / 60) * ((E - E0) * n - (N - N0) * e);
      K.push([s, E - off * n, N + off * e, h]);
    }
    K.sort((q, r) => q[0] - r[0]);
    const row = (k) => Float64Array.from(K, (q) => q[k]);
    this.course = new Course(row(1), row(2), row(0), C.h && row(3));
  }
  async load(read) {
    return (this.asked ??= read(`rail-${this.id}.bin`).then((b) => {
      this.course = Course.fromFile(this.at, this.n, b);
      if (this.hand.axis) this.straighten(this.hand.axis, this.hand.rails);
      this.places();
      const R = RULES[this.id] || {
        H: CITY[this.kind],
        order: [this.kind === 'arl' ? 'airport' : 'metro'],
        phase: (this.id.length * 37) % 200,
      };
      const names = [...new Set(R.order.filter(Boolean))];
      this.plan = plan(this.course, this.stations, {
        top: 28,
        dwell: this.city ? 24 : 42,
        free: this.city,
        ends: this.city ? 60 : 200,
        ...R,
        ...this.ends(R.order),
        slow: this.hand.slow,
        single: this.hand.single,
        kinds: names.map((k) => KINDS[k]),
        order: R.order.map((k) => names.indexOf(k)),
      });
      this.lay();
      return this;
    }));
  }
  // where the middle of a train stands at either end: at the station, but with all of the train on the track
  ends(order) {
    const half = this.city ? 48 : order.length === 1 ? 40 : 115,
      put = (a, b, x) => {
        const q = this.stations.find((q) => Math.abs(q.s - x) <= 700);
        return Math.max(a, Math.min(b, q ? q.s : x));
      };
    return {
      from: this.from ?? put(half, 900, 0),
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
    for (const [a, b, d] of this.pairs) {
      if (s < a - 70) return 0;
      if (s <= b + 70) return d * smooth((s - a + 70) / 70) * smooth((b + 70 - s) / 70);
    }
    return 0;
  }
  // height of the rails above the ground on a viaduct, 0 on the ground. Ramps of 2.4 % lead up to it.
  raised(s) {
    if (!this.decks)
      this.decks = this.bridge
        .filter(([a, b, l]) => (this.city || b - a > 700) && l > 0)
        .map(([a, b, l]) => [a, b, this.city ? (this.kind === 'arl' ? 16 : 13) : 9.5]);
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
    return departures(this.plan, station.s, t, n).map((d) => ({ ...d, line: this, train: this.train(d.no, d.way) }));
  }
  arrivals(station, t, n) {
    return arrivals(this.plan, station.s, t, n).map((d) => ({ ...d, line: this }));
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
      stops = this.plan.meets,
      end = way > 0 ? stops[stops.length - 1].station : stops[0].station;
    return { id: `${this.id}:${no}:${way}`, kind, to: end };
  }
}
export async function readLines(read) {
  const { lines } = JSON.parse(new TextDecoder().decode(await read('rail.json')));
  const L = lines.map((m) => new Line(m));
  const by = Object.fromEntries(L.map((l) => [l.id, l]));
  // this one is walked from Saraburi, but its trains begin where it leaves the line to Ubon
  if (by.buayai) by.buayai.from = by.buayai.stations.find((q) => /แก่งคอย/.test(q.th))?.s ?? 0;
  return L;
}
