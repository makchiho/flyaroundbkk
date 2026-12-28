// A hall: one object that passes on between players near each other what they send. Several areas of the country and all private rooms share
// one as long as there are few players. It has no timers: it only runs when a message comes in and may sleep in between without anybody
// losing the connection. What it has to know after waking is kept with each connection; nothing about players is ever stored.
import { DurableObject } from 'cloudflare:workers';
import { M, BYE, MODE, MODES, OPS, GAMES, KNOWS, VERSION, HIDDEN, MOST, FLAG, AT_TIME, AREA, LAND, In, Out, readMove, readLook, readPlay, areaOf, areaKey } from '../js/play/online/wire.js'; // prettier-ignore
import { FIRST, SECOND, goodNumber, PHRASES, ACTS } from '../js/play/online/words.js';
import { limits, today, midnight, RATES, LONG, PATIENCE, SIGHT, HIGH, EDGE, OFTEN, FRIENDS, SEAM, TOP } from './limits.js';
const VEHICLES = new Set([MODE.drive, MODE.boat, MODE.fly]),
  SEATS = 7; // beside the driver
// a short name for a page that lasts as long as its tab: the page keeps a secret of 16 bytes, everybody sees this number made from it
const tagOf = (b) => {
  let h = 0x811c9dc5,
    g = 0x9e3779b9;
  for (const x of b) {
    h = Math.imul(h ^ x, 0x01000193);
    g = Math.imul(g ^ (h >>> 7) ^ x, 0x85ebca6b);
  }
  return (h ^ (g >>> 13) ^ g) >>> 0;
};
// Whom somebody has hidden is remembered on that device only, as a mark made of both devices' secrets (HalfSipHash-2-4, the hidden one's is the
// key). It says nothing to anybody, differs for everyone who hides the same person, and only here, where both are connected, can it be told whose it is
export function markOf(mine, theirs) {
  const u = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24),
    rot = (x, n) => (x << n) | (x >>> (32 - n)),
    [k0, k1] = [u(theirs, 0), u(theirs, 4)];
  let [a, b, c, d] = [k0, k1, 0x6c796765 ^ k0, 0x74656462 ^ k1];
  const round = (n) => {
    while (n--) {
      a = (a + b) | 0;
      b = rot(b, 5) ^ a;
      a = rot(a, 16);
      c = (c + d) | 0;
      d = rot(d, 8) ^ c;
      a = (a + d) | 0;
      d = rot(d, 7) ^ a;
      c = (c + b) | 0;
      b = rot(b, 13) ^ c;
      c = rot(c, 16);
    }
  };
  for (const m of [u(mine, 0), u(mine, 4), 8 << 24]) {
    d ^= m;
    round(2);
    a ^= m;
  }
  c ^= 0xff;
  round(4);
  return (b ^ d) >>> 0;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
class Bucket {
  constructor([burst, rate]) {
    this.burst = this.left = burst;
    this.rate = rate / 1000;
    this.at = 0;
  }
  take(now) {
    this.left = Math.min(this.burst, this.left + (now - this.at) * this.rate);
    this.at = now;
    return this.left >= 1 ? (this.left--, true) : false;
  }
}
class Player {
  slot = 0; // its number in this hall, 0 until it has said hello
  tag = 0;
  key = null; // its secret
  dev = null; // that of its device, which nobody else is ever told: only for markOf
  look = null; // as it came in: name, clothes, vehicle (wire.js, writeLook)
  riders = 0;
  body = null; // its last movement, as it came in
  E = 0;
  N = 0;
  y = 0;
  vE = 0;
  vN = 0;
  t = 0; // when that came
  mode = 0;
  act = 0;
  bits = 0;
  host = 0; // on whose seat, and which
  seat = 0;
  no = []; // marks of those it does not want to meet
  apart = new WeakMap(); // player -> have I hidden them; worked out once
  known = new Map(); // whom its page has been told about: player -> when last
  faults = 0;
  fault = 0;
  msgs = 0; // since the last report
  sum = 0; // since it came
  awake = 0;
  saved = 0;
  linked = new Map(); // seams it has been told of
  rate = {};
  constructor(ws, into) {
    this.ws = ws;
    Object.assign(this, into); // { hall, code, open, area, from, since }
    this.world = this.code && !this.open ? this.code : '';
  }
  may(what, now) {
    return (this.rate[what] ??= new Bucket(RATES[what])).take(now);
  }
  send(o) {
    try {
      this.ws.send(o instanceof Out ? o.b.subarray(0, o.n) : o);
    } catch {
      // it is hanging up; webSocketClose follows
    }
  }
}
const KEEP = ['slot', 'tag', 'key', 'dev', 'look', 'riders', 'body', 'E', 'N', 'y', 'vE', 'vN', 't', 'mode', 'act', 'bits', 'host', 'seat', 'no', 'msgs', 'sum', 'awake', 'hall', 'code', 'open', 'area', 'from', 'since']; // prettier-ignore
export class Hall extends DurableObject {
  all = new Map(); // connection -> Player
  slots = [];
  pace = 1;
  players = 0; // everywhere
  map = null; // which hall carries which area, when there are several
  told = Date.now(); // the last report
  left = 0; // players gone since
  spare = { msgs: 0, awake: 0 }; // counted for connections that are gone
  constructor(ctx, env) {
    super(ctx, env);
    this.L = limits(env);
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a) this.enter(new Player(ws, Object.fromEntries(KEEP.map((k, i) => [k, a[i]]))));
    }
    this.woke = this.all.size > 0;
    this.last = 0;
    Object.assign(this.spare, ctx.storage.kv.get('owed'));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q'));
  }
  enter(p) {
    this.all.set(p.ws, p);
    if (p.slot) this.slots[p.slot] = p;
  }
  save(p, now) {
    p.saved = now;
    p.ws.serializeAttachment(KEEP.map((k) => p[k]));
  }
  // how long this object was or may have been awake since the last event: ten seconds after the last one it goes to sleep
  passed(p, now) {
    const s = this.last ? Math.min(10, Math.max(0, now - this.last) / 1000) : 10;
    this.last = now;
    if (p) p.awake += s;
    else this.spare.awake += s;
  }
  // has one of them hidden the other?
  hid(p, q) {
    if (!p.no.length) return false;
    let h = p.apart.get(q);
    if (h === undefined) p.apart.set(q, (h = p.no.includes(markOf(p.dev, q.dev))));
    return h;
  }
  apart = (p, q) => this.hid(p, q) || this.hid(q, p);
  // how far away strangers are told of somebody
  sight(p) {
    return (p.host ? this.slots[p.host]?.mode : p.mode) === MODE.fly ? HIGH : SIGHT;
  }
  *here(world) {
    for (const p of this.all.values()) if (p.slot && p.world === world) yield p;
  }

  // ---- coming and going ----
  async fetch(request) {
    const now = Date.now(),
      into = JSON.parse(request.headers.get('x-in')),
      [page, ws] = Object.values(new WebSocketPair());
    this.pace = into.pace;
    this.passed(null, now);
    this.ctx.acceptWebSocket(ws);
    const p = new Player(ws, { ...into, since: now }),
      from = [...this.all.values()].filter((q) => q.from === p.from).length,
      room = p.code ? [...this.all.values()].filter((q) => q.code === p.code).length : 0;
    if (this.all.size >= this.L.hall * 1.3 || room >= this.L.room || from >= this.L.address) ws.close(BYE.full);
    else {
      this.enter(p);
      this.save(p, now);
    }
    this.sweep(now);
    return new Response(null, { status: 101, webSocket: page });
  }
  // connections that never said hello, and those whose page has long been silent
  sweep(now) {
    if (now - (this.swept ?? 0) < 15000) return;
    this.swept = now;
    for (const p of [...this.all.values()]) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(p.ws)?.getTime() ?? 0;
      if (p.slot ? now - Math.max(p.t, ping, p.since) > 150e3 : now - p.since > 15000) this.bye(p, BYE.idle);
    }
  }
  bye(p, why, text = '') {
    this.gone(p);
    try {
      p.ws.close(why, text);
    } catch {
      // gone already
    }
  }
  gone(p) {
    if (!this.all.delete(p.ws)) return;
    this.spare.msgs += p.msgs;
    this.spare.awake += p.awake;
    this.left++;
    if (!p.slot) return;
    this.free(p);
    delete this.slots[p.slot];
    for (const q of this.all.values()) this.lose(q, p);
  }
  webSocketClose(ws, code, reason, clean) {
    const p = this.all.get(ws),
      now = Date.now();
    this.passed(null, now);
    if (p) this.gone(p);
    try {
      ws.close(code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code) ? code : 1000);
    } catch {
      // closed from both sides
    }
    this.owe();
    return this.report(now);
  }
  webSocketError(ws) {
    const p = this.all.get(ws);
    if (p) (this.gone(p), this.owe());
  }
  // what gone players have cost must not be forgotten when the object sleeps before it has told the gate
  owe() {
    this.ctx.storage.kv.put('owed', this.spare);
  }

  // ---- telling the gate ----
  sum(now) {
    const areas = {},
      rooms = new Set();
    let msgs = this.spare.msgs,
      n = 0;
    for (const p of this.all.values()) {
      msgs += p.msgs;
      if (!p.slot) continue;
      n++;
      if (p.code) rooms.add(p.code);
      else {
        const k = areaKey(areaOf(p.E, p.N));
        areas[k] = (areas[k] ?? 0) + 1;
      }
    }
    return { msgs, n, areas, rooms: [...rooms] };
  }
  take(now) {
    const s = this.sum(now);
    s.awake = this.spare.awake;
    s.msgs += Math.round((s.n * (now - this.told)) / 40000); // signs of life are answered without this object, but may count as well
    for (const p of this.all.values()) {
      s.awake += p.awake;
      p.msgs = p.awake = 0;
      this.save(p, now);
    }
    this.spare = { msgs: 0, awake: 0 };
    this.ctx.storage.kv.delete('owed');
    this.told = now;
    this.left = 0;
    return s;
  }
  // the gate asks
  tell() {
    return this.take(Date.now());
  }
  async report(now) {
    let msgs = this.spare.msgs;
    for (const p of this.all.values()) msgs += p.msgs;
    const name = this.name ?? [...this.all.values()][0]?.hall;
    if (name) this.name = name;
    if (this.telling || !name) return;
    if (msgs < this.L.report && this.left < 5 && !(this.left && !this.all.size) && !(this.woke && this.pace === 1 && now - this.told > 6e5)) return; // prettier-ignore
    this.woke = false;
    this.telling = true;
    const r = { hall: name, ...this.take(now) };
    try {
      const a = await this.env.GATE.getByName('gate').report(r);
      if (a.shut) {
        const until = String(midnight(now));
        for (const p of [...this.all.values()]) this.bye(p, BYE.day, until);
        return;
      }
      const news = a.pace !== this.pace || Math.abs(a.players - this.players) > this.players * 0.1;
      this.pace = a.pace;
      this.players = a.players;
      this.map = a.map;
      if (news) for (const p of this.all.values()) if (p.slot) p.send(this.news());
    } catch {
      this.spare.msgs += r.msgs; // counted next time
      this.spare.awake += r.awake;
      this.owe();
    } finally {
      this.telling = false;
    }
  }
  news = () =>
    new Out(8)
      .u8(M.NEWS)
      .u8(Math.round(this.pace * 100))
      .u16(Math.max(this.players, this.all.size));

  // ---- what comes in ----
  webSocketMessage(ws, data) {
    const now = Date.now(),
      p = this.all.get(ws);
    if (!p) return ws.close(BYE.idle);
    if (this.env.OPEN === 'no') return this.bye(p, BYE.day, String(now + 3600e3)); // closed by hand: those inside go as well
    this.passed(p, now);
    p.msgs++;
    p.sum++;
    if (!p.may('any', now) || p.sum > LONG[0] + (LONG[1] * (now - p.since)) / 1000) this.fault(p, now, 1);
    else if (typeof data === 'string') this.fault(p, now, data === 'p' ? 0 : 5);
    else if (data.byteLength > MOST || !data.byteLength) this.fault(p, now, 10);
    else {
      try {
        this.hear(p, new Uint8Array(data), now);
      } catch (e) {
        if (!(e instanceof RangeError)) console.error(e.stack);
        this.fault(p, now, 4);
      }
    }
    this.sweep(now);
    return this.report(now);
  }
  fault(p, now, n) {
    p.faults = Math.max(0, p.faults - (now - p.fault) / 2000) + n;
    p.fault = now;
    if (p.faults > PATIENCE) this.bye(p, BYE.flood);
  }
  hear(p, b, now) {
    const r = new In(b, 1),
      what = b[0];
    if (!p.slot) return what === M.HELLO ? this.hello(p, r, now) : this.fault(p, now, 4);
    const q = () => {
      const o = this.slots[r.u8()];
      return o && o !== p && o.world === p.world ? o : null;
    };
    if (what === M.MOVE) return this.move(p, b.subarray(1), now);
    if (what === M.HIDE) {
      if (r.left % 4 || p.body) return this.fault(p, now, 4); // only at the very beginning, before it is anywhere
      while (r.left) p.no.push(r.u32());
      p.no = p.no.slice(-HIDDEN);
      p.apart = new WeakMap();
      return this.save(p, now);
    }
    if (what === M.VISIT) {
      // only within a room: not even the question reaches a stranger
      const o = q(),
        w = r.u8();
      if (w > 2 || r.left) return this.fault(p, now, 2);
      if (o && p.may('visit', now) && p.code && p.code === o.code && !this.apart(p, o))
        o.send(new Out(4).u8(M.VISIT).u8(p.slot).u8(w));
      return;
    }
    if (what === M.TIME) return p.send(new Out(16).u8(M.TIME).u32(r.u32()).f64(now));
    if (what === M.LOOK) return p.may('look', now) && this.look(p, r, now);
    if (what === M.SAY) {
      const n = r.u8();
      if (n >= PHRASES.length) return this.fault(p, now, 2);
      if (p.may('say', now)) this.pass(p, new Out(4).u8(M.SAY).u8(p.slot).u8(n), 300);
      return;
    }
    if (what === M.ASK) {
      const h = q(),
        seat = r.u8();
      if (p.may('ask', now)) this.ask(p, h, seat, now);
      return;
    }
    if (what === M.OFF) {
      const n = r.u8();
      if (!n || n === p.slot) this.free(p, true);
      else if (this.slots[n]?.host === p.slot) this.free(this.slots[n], true);
      return;
    }
    if (what === M.BUMP) {
      const o = q(),
        x = r.i8(),
        z = r.i8(),
        along = r.i8(),
        side = r.i8();
      if (!o || !p.may('bump', now)) return;
      const a = this.where(p, now),
        c = this.where(o, now);
      // only whoever is really there and moves can push, and never hard
      if (Math.hypot(a.E - c.E, a.N - c.N) > 25 || this.apart(p, o) || Math.hypot(x, z) > 60) return;
      return o.send(new Out(6).u8(M.BUMP).u8(p.slot).i8(x).i8(z).i8(along).i8(side));
    }
    if (what === M.PLAY) {
      const g = readPlay(r, now);
      if (g.op >= OPS.length || g.game >= GAMES.length || !inside(g.E, g.N, 0) || r.left) return this.fault(p, now, 3);
      // an evening and a story are for the friends of the room, however near a stranger stands
      const within = ['evening', 'story'].includes(GAMES[g.game]) ? -1 : g.op ? SIGHT : 400;
      if (p.may('play', now)) this.pass(p, new Out(32).u8(M.PLAY).u8(p.slot).bytes(b.subarray(1)), within);
      return;
    }
    if (what === M.BLOCK) {
      const all = b[1] === 0,
        o = q();
      if (all) ((p.no = []), (p.apart = new WeakMap()), p.body && this.spread(p, true, now), this.save(p, now));
      else if (o) this.block(p, o, now);
      return;
    }
    this.fault(p, now, 4);
  }
  hello(p, r, now) {
    const version = r.u8(),
      key = r.bytes(16),
      dev = r.bytes(8),
      look = r.b.subarray(r.n);
    if (version !== VERSION) return this.bye(p, BYE.version);
    this.dress(p, new In(look));
    let tag = tagOf(key) || 1;
    for (const q of [...this.all.values()]) {
      if (q === p || !q.slot || q.tag !== tag) continue;
      if (same(q.key, key))
        this.bye(q, BYE.twice); // the same page, back over another line
      else tag = (tag + 1 + p.from) >>> 0 || 1;
    }
    let slot = 1;
    while (this.slots[slot]) slot++;
    if (slot > 250) return this.bye(p, BYE.full);
    const [a, b] = p.area.split(',').map(Number);
    Object.assign(p, { key, dev, tag, slot, E: (a + 0.5) * AREA, N: (b + 0.5) * AREA });
    this.slots[slot] = p;
    this.players = Math.max(this.players, this.all.size);
    p.send(new Out(32).u8(M.WELCOME).u8(VERSION).u8(slot).u32(tag).f64(now).u16(this.players).u8(Math.round(this.pace * 100)).u16(+p.hall.slice(1)).u8((this.env.WORLD === 'yes' ? KNOWS.world : 0) | KNOWS.evening | KNOWS.story)); // prettier-ignore
    this.save(p, now);
  }
  dress(p, r) {
    const from = r.n,
      w = readLook(r);
    if (r.left || w.name[0] >= Math.max(200, FIRST.length) || w.name[1] >= Math.max(200, SECOND.length) || !goodNumber(w.name[2])) throw new RangeError('look'); // prettier-ignore
    p.look = r.b.slice(from, r.n);
    p.riders = w.riders;
  }
  look(p, r, now) {
    this.dress(p, new In(r.b.subarray(r.n)));
    const o = this.lookOf(p);
    for (const q of this.all.values()) if (q.known.has(p)) q.send(o);
    this.save(p, now);
  }
  lookOf = (p) =>
    new Out(48)
      .u8(M.LOOK)
      .u8(p.slot)
      .u32(p.tag)
      .u8(p.code ? 1 : 0)
      .bytes(p.look);

  // ---- who sees whom ----
  // where somebody is now, as well as can be told
  where(p, now) {
    const h = p.host ? this.slots[p.host] : null;
    if (h) return this.where(h, now);
    const s = Math.min(3, (now - p.t) / 1000);
    return { E: p.E + p.vE * s, N: p.N + p.vN * s };
  }
  move(p, b, now) {
    const r = new In(b),
      s = readMove(r, now);
    if (r.left || s.mode >= MODES.length || s.act >= Math.max(64, ACTS.length)) return this.fault(p, now, 2);
    let jump = s.jump,
      body = b.slice();
    if (Math.abs(s.t - now) > 4000 || s.t > now + 400) {
      // its clock is wrong: what counts is when it came in
      const t = ((Math.round(now) % 2 ** 24) + 2 ** 24) % 2 ** 24;
      body.set([t >>> 16, (t >>> 8) & 255, t & 255], AT_TIME);
    }
    if (s.seat) {
      if (!p.host || p.host !== s.seat.host || p.seat !== s.seat.seat) return this.fault(p, now, 0.5);
    } else {
      const top = TOP[s.mode] ?? 0,
        far = Math.hypot(s.E - p.E, s.N - p.N),
        dt = Math.min(60, Math.max(0, now - p.t) / 1000);
      if (!inside(s.E, s.N, s.y) || Math.hypot(s.vE, s.vN) > top * 1.1) return this.fault(p, now, 2);
      // nobody gets further than one can; whoever says that he was put somewhere else may be, now and then
      if (p.body && !jump && far > Math.max(top, TOP[p.mode] ?? 0) * (dt + 1) * 1.2 + 15) jump = true;
      if (jump && p.body && far > 40 && !p.may('jump', now)) return this.fault(p, now, 1);
      if (jump) body[0] |= FLAG.JUMP;
      if (p.host) this.free(p, true); // it stands on its own feet again
      Object.assign(p, { E: s.E, N: s.N, y: s.y, vE: s.rest ? 0 : s.vE, vN: s.rest ? 0 : s.vN });
    }
    const news = !p.body || s.rest || jump || s.mode !== p.mode || s.act !== p.act || ((s.bits ^ p.bits) & ~256) !== 0;
    if (!VEHICLES.has(s.mode) && VEHICLES.has(p.mode)) for (const q of [...this.all.values()]) if (q.host === p.slot) this.free(q, true); // prettier-ignore
    Object.assign(p, { mode: s.mode, act: s.act, bits: s.bits, body, t: now });
    this.spread(p, news, now);
    if (this.map && !p.code) this.seams(p, now);
    if (news || now - p.saved > 1000) this.save(p, now);
  }
  spread(p, news, now) {
    const a = this.where(p, now),
      back = new Out(4096); // what p has to be told in turn
    back.u8(M.MOVE);
    const mine = new Out(MOST + 8).u8(M.MOVE).u8(p.slot).bytes(p.body);
    for (const q of this.here(p.world)) {
      if (q === p || !q.body) continue;
      const c = this.where(q, now),
        d = Math.hypot(a.E - c.E, a.N - c.N),
        friends = !!p.code && p.code === q.code,
        since = q.known.get(p),
        apart = this.apart(p, q),
        // may a be told of b? Each way by itself: a plane is seen from further away than whoever walks below it
        sees = (a, b) => !apart && (friends || d < this.sight(b) * (a.known.has(b) ? EDGE : 1));
      if (!sees(p, q)) this.lose(p, q);
      if (!sees(q, p)) this.lose(q, p);
      else if (since === undefined) this.meet(q, p, now, mine);
      else {
        const wait = friends && d > 3000 ? FRIENDS : OFTEN.find((o) => d < o[0])[1];
        if (now - since >= wait || (news && d < 3000) || p.body[0] & (FLAG.REST | FLAG.JUMP)) {
          q.known.set(p, now);
          q.send(mine);
        }
      }
      if (!p.known.has(q) && sees(p, q)) {
        p.known.set(q, now);
        p.send(this.lookOf(q));
        if (back.n + q.body.length > 4000) continue;
        back.u8(q.slot).bytes(q.body);
        if (q.host) p.send(this.seatOf(q));
      }
    }
    if (back.n > 1) p.send(back);
  }
  // q is told about p for the first time
  meet(q, p, now, move) {
    q.known.set(p, now);
    q.send(this.lookOf(p));
    q.send(move);
    if (p.host) q.send(this.seatOf(p));
  }
  lose(q, p) {
    if (q.known.delete(p)) q.send(new Out(4).u8(M.GONE).u8(p.slot));
  }
  pass(p, o, within) {
    const now = Date.now(),
      a = this.where(p, now);
    for (const q of this.here(p.world)) {
      if (q === p || this.apart(p, q)) continue;
      const c = this.where(q, now);
      if (!(p.code && p.code === q.code) && Math.hypot(a.E - c.E, a.N - c.N) > within) continue;
      if (!q.known.has(p)) {
        if (!p.body) continue;
        this.meet(q, p, now, new Out(MOST + 8).u8(M.MOVE).u8(p.slot).bytes(p.body));
      }
      q.send(o);
    }
  }
  block(p, q, now) {
    const mark = markOf(p.dev, q.dev);
    p.no = [...p.no.filter((t) => t !== mark), mark].slice(-HIDDEN);
    p.apart = new WeakMap();
    p.send(new Out(8).u8(M.HIDE).u32(mark)); // for the device to remember
    if (q.host === p.slot) this.free(q, true);
    if (p.host === q.slot) this.free(p, true);
    this.lose(p, q);
    this.lose(q, p);
    this.save(p, now);
  }

  // ---- seats ----
  ask(p, h, seat, now) {
    const no = (why) =>
      p.send(
        new Out(4)
          .u8(M.ANSWER)
          .u8(h?.slot ?? 0)
          .u8(why),
      );
    if (!h || this.apart(p, h) || !h.body) return no(4);
    const a = this.where(p, now),
      c = this.where(h, now);
    if (!VEHICLES.has(h.mode) || h.host || seat < 1 || seat > SEATS) return no(1);
    if (Math.hypot(a.E - c.E, a.N - c.N) > 20) return no(2);
    if (h.riders === 2 || (h.riders === 1 && !(p.code && p.code === h.code))) return no(5);
    for (const q of this.all.values()) if (q !== p && q.host === h.slot && q.seat === seat) return no(3);
    for (const q of [...this.all.values()]) if (q.host === p.slot) this.free(q, true); // nobody sits on a passenger
    Object.assign(p, { host: h.slot, seat });
    no(0);
    this.tellSeat(p, this.seatOf(p));
    this.save(p, now);
  }
  seatOf = (p) => new Out(4).u8(M.SEAT).u8(p.slot).u8(p.host).u8(p.seat);
  tellSeat(p, o) {
    p.send(o);
    for (const q of this.all.values()) if (q.known.has(p)) q.send(o);
  }
  // gets off, or everybody does when the driver leaves
  free(p, now = false) {
    const h = this.slots[p.host];
    if (p.host) {
      if (h) Object.assign(p, { E: h.E, N: h.N, y: h.y, vE: 0, vN: 0, t: h.t });
      p.host = p.seat = 0;
      this.tellSeat(p, this.seatOf(p));
      if (now) this.save(p, Date.now());
    }
    if (p.slot) for (const q of this.all.values()) if (q.host === p.slot) this.free(q, true);
  }

  // ---- between two halls ----
  // near the edge of what this hall carries, the page is told to talk to the next one as well, and well beyond it to leave this one
  seams(p, now) {
    let mine = false;
    for (const ahead of [0, 10])
      for (const [x, y] of [
        [0, 0],
        [SEAM, SEAM],
        [SEAM, -SEAM],
        [-SEAM, SEAM],
        [-SEAM, -SEAM],
      ]) {
        // prettier-ignore
        const area = areaOf(p.E + p.vE * ahead + x, p.N + p.vN * ahead + y),
          halls = this.map[areaKey(area)];
        if (!halls || halls.includes(p.hall)) mine = true;
        else if (now - (p.linked.get(halls[0]) ?? 0) > 30000) {
          p.linked.set(halls[0], now);
          p.send(new Out(8).u8(M.LINK).i16(area[0]).i16(area[1]).u16(+halls[0].slice(1)));
        }
      }
    if (mine) p.out = 0;
    else if (now - (p.out ||= now) > 6000) this.bye(p, BYE.moved);
  }

  // for the tests on one's own machine
  peek(todo) {
    if (todo === 'forget') {
      // as after a sleep: everything has to come back from what is kept with the connections
      const now = Date.now();
      for (const p of this.all.values()) this.save(p, now);
      this.all = new Map();
      this.slots = [];
      for (const ws of this.ctx.getWebSockets()) {
        const a = ws.deserializeAttachment();
        if (a) this.enter(new Player(ws, Object.fromEntries(KEEP.map((k, i) => [k, a[i]]))));
      }
    }
    const s = this.sum(Date.now());
    return { ...s, awake: this.spare.awake + [...this.all.values()].reduce((a, p) => a + p.awake, 0), born: this.born ??= Date.now(), sockets: this.ctx.getWebSockets().length, day: today(Date.now()), pace: this.pace }; // prettier-ignore
  }
}
const inside = (E, N, y) => E > LAND.E0 && E < LAND.E1 && N > LAND.N0 && N < LAND.N1 && y > LAND.y0 && y < LAND.y1;
