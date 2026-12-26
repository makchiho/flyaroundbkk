// The gate: one object that knows how many are in, which hall carries which part of the country, and what the day has cost so far.
// It is asked once for each connection and told by the halls once in a thousand messages. Nothing about any person passes through here.
import { DurableObject } from 'cloudflare:workers';
import { limits, today, midnight } from './limits.js';
export class Gate extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.L = limits(env);
    this.s = ctx.storage.kv.get('s') ?? { day: 0, units: 0, awake: 0, visits: 0, halls: {}, rooms: {}, salt: '' };
    this.asked = 0;
    this.last = 0;
  }
  // how long this object itself was or may have been awake, as the halls count it
  passed(now) {
    this.s.awake += this.last ? Math.min(10, Math.max(0, now - this.last) / 1000) : 10;
    this.last = now;
  }
  roll(now) {
    const day = today(now);
    if (day !== this.s.day) {
      Object.assign(this.s, { day, units: 0, awake: 0, visits: 0, salt: crypto.randomUUID() });
      this.spent = false;
    }
  }
  over = () => this.s.units >= this.L.units || this.s.awake >= this.L.awake || this.s.visits >= this.L.visits;
  // how often pages may speak: full until half of the day's share is gone, then less and less
  pace() {
    const used = Math.max(this.s.units / this.L.units, this.s.awake / this.L.awake / 1.4);
    return used < 0.5 ? 1 : used < 0.75 ? 0.7 : used < 0.9 ? 0.5 : 0.35;
  }
  save = () => this.ctx.storage.kv.put('s', this.s);
  count = () => Object.values(this.s.halls).reduce((a, h) => a + h.n, 0);
  // what a day costs so far, for the tests
  day() {
    return { ...this.s, salt: undefined };
  }

  // ask: { area: 'a,b', code, open }: where to, and with whom. -> { hall, pace, salt, day } or { no: 'full' | 'day', until }
  async admit({ area, code, open }) {
    const now = Date.now(),
      s = this.s;
    this.roll(now);
    this.passed(now);
    if (this.over()) return { no: 'day', until: midnight(now) };
    s.units += 2; // this question, and the connection to the hall
    s.visits++;
    const find = () => (this.count() >= this.L.players ? null : code ? this.forRoom(code, open, now) : this.forArea(area));
    let hall = find();
    if (!hall && (await this.recount(now))) hall = find();
    if (!hall) {
      this.save();
      return { no: 'full' };
    }
    const h = (s.halls[hall] ??= { n: 0, seen: now, areas: {} });
    h.n++;
    h.seen = now;
    if (!code) h.areas[area] = (h.areas[area] ?? 0) + 1;
    this.save();
    return { hall, pace: this.pace(), salt: s.salt, day: s.day };
  }
  forRoom(code, open, now) {
    const { rooms, halls } = this.s;
    for (const c in rooms) if (now - rooms[c].seen > 6 * 3600e3) delete rooms[c];
    let r = rooms[code];
    if (!r || !(halls[r.hall]?.n < this.L.hall * 1.2)) {
      const hall = this.emptiest();
      if (!hall) return null;
      r = rooms[code] = { hall };
    }
    r.seen = now;
    return r.hall;
  }
  forArea(area) {
    const { halls } = this.s,
      room = (k) => halls[k].n < this.L.hall,
      best = (L) => L.sort((a, b) => halls[b].n - halls[a].n)[0],
      names = Object.keys(halls),
      here = names.filter((k) => area in halls[k].areas && room(k));
    if (here.length) return best(here);
    const [a, b] = area.split(',').map(Number),
      next = names.filter((k) => halls[k].n < this.L.fill && Object.keys(halls[k].areas).some((q) => Math.max(Math.abs(q.split(',')[0] - a), Math.abs(q.split(',')[1] - b)) <= 1)); // prettier-ignore
    // quiet areas share one hall, so that few objects are awake
    return next.length ? best(next) : best(names.filter((k) => halls[k].n < this.L.fill)) || this.another() || best(names.filter(room)); // prettier-ignore
  }
  emptiest() {
    const { halls } = this.s,
      names = Object.keys(halls).filter((k) => halls[k].n < this.L.fill);
    return names.sort((a, b) => halls[b].n - halls[a].n)[0] || this.another() || Object.keys(halls).find((k) => halls[k].n < this.L.hall); // prettier-ignore
  }
  another() {
    for (let i = 0; i < this.L.halls; i++) if (!this.s.halls['h' + i]) return 'h' + i;
    return null;
  }
  // before anybody is turned away: are they all still there?
  async recount(now) {
    if (now - this.asked < 20000) return false;
    this.asked = now;
    for (const k of Object.keys(this.s.halls)) {
      this.s.units++;
      try {
        this.take(k, await this.env.HALL.getByName(k).tell(), now);
      } catch {
        // it answers another time
      }
    }
    return true;
  }
  take(name, r, now) {
    const s = this.s;
    s.units += r.msgs / 20;
    s.awake += r.awake;
    if (r.n > 0) s.halls[name] = { n: r.n, seen: now, areas: r.areas };
    else delete s.halls[name];
    for (const c of r.rooms) if (s.rooms[c]) s.rooms[c].seen = now;
  }
  // from a hall: { hall, msgs, awake, n, areas: { area: players }, rooms: [code] }
  async report(r) {
    const now = Date.now();
    this.roll(now);
    this.passed(now);
    this.s.units += 1;
    this.take(r.hall, r, now);
    this.save();
    const names = Object.keys(this.s.halls);
    let map = null;
    if (names.length > 1) {
      map = {};
      for (const k of names) for (const a in this.s.halls[k].areas) (map[a] ??= []).push(k);
    }
    return { pace: this.pace(), shut: this.over(), players: this.count(), map };
  }
}
