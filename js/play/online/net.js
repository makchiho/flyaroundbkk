// The connection to the other players: who is there, where they are, what they say. No picture and no page in here, so that the tests and the
// bots (server/bots.mjs) use the very same code. The game talks to index.js, not to this.
import { M, BYE, KNOWS, VERSION, HIDDEN, AREA, In, Out, readMove, writeMove, moveLength, writeLook, readLook, writePlay, readPlay, areaOf } from './wire.js'; // prettier-ignore
import { Teller, Track } from './track.js';
const steady = () => performance.now(),
  QUIET = 12000, // ms without a word from the server while somebody is in sight: it is asked for a sign of life (which it gives without waking up)
  SLOW = 18000, // then the line is slow, and the player is told
  DEAD = 45000, // and then it is given up and another one opened
  ALIVE = 40000, // ms without a word after which a sign of life is due
  PAUSES = [1000, 2000, 5000, 10000, 20000, 40000, 60000]; // between tries when the server does not answer

// somebody else
export class Other {
  look = null; // name, lang, riders, kind and colour of the vehicle, clothes (wire.js, readLook)
  friend = false; // in the same private room
  track = new Track();
  s = null; // how to show it now: a state with E, N, y, yaw, vE, vN, vy, mode, bits, act, age, pitch, roll ...
  d = Infinity; // metres from me
  heard = 0;
  host = null; // on whose seat: another Other, 'me' or null
  seat = 0;
  lines = new Map(); // line -> its number there
  constructor(tag) {
    this.tag = tag;
  }
}
// one connection to one hall
class Line {
  slot = 0;
  hall = -1;
  slots = [];
  spoke = 0;
  constructor(net, area) {
    this.net = net;
    this.area = area;
    const q = `v=${VERSION}&a=${area.join()}` + (net.code ? `&r=${net.code}${net.open ? '&o=1' : ''}` : '');
    this.asked = steady();
    this.ws = net.socket(`${net.url}/play?${q}`);
    this.ws.binaryType = 'arraybuffer';
    this.ws.onopen = () => {
      this.asked = steady();
      const o = new Out().u8(M.HELLO).u8(VERSION).bytes(net.secret).bytes(net.device);
      this.send(writeLook(o, net.look));
      for (let i = 0; i < net.hidden.length; i += 32)
        this.send(net.hidden.slice(i, i + 32).reduce((o, m) => o.u32(m), new Out().u8(M.HIDE)));
    };
    this.heard = steady();
    this.ws.onmessage = (e) => {
      this.heard = steady();
      if (typeof e.data === 'string') return;
      net.bytesIn += e.data.byteLength;
      net.msgsIn++;
      try {
        net.hear(this, new Uint8Array(e.data));
      } catch (err) {
        console.warn('online', err.message); // a message from another version: leave it
      }
    };
    this.ws.onclose = (e) => net.closed(this, e.code, e.reason);
    this.ws.onerror = () => {}; // onclose follows
    this.late = setTimeout(() => !this.slot && this.ws.close(), 12000);
  }
  send(o) {
    if (this.ws.readyState !== 1) return;
    // a line that has not moved for a while: what is old by then is not worth sending
    if (this.ws.bufferedAmount > 4000 && o.b?.[0] === M.MOVE) return;
    this.spoke = steady();
    this.net.msgsOut++;
    this.net.bytesOut += o.n;
    this.ws.send(o.b.subarray(0, o.n));
  }
}
export class Net {
  state = 'alone'; // 'alone' | 'joining' | 'on' | 'full' | 'closed' (for today) | 'down' | 'old' (the page has to be loaded anew) | 'rooms' (there are only rooms)
  others = new Map(); // tag -> Other
  tag = 0;
  players = 0; // in the whole world
  pace = 1;
  code = '';
  open = false;
  world = false; // is there an open world at all, or only rooms
  riding = null; // { on: Other, seat }
  lines = new Set();
  teller = new Teller();
  want = false;
  tries = 0;
  retry = 0; // when to try again, steady clock
  msgsIn = 0;
  msgsOut = 0;
  bytesIn = 0;
  bytesOut = 0;
  ears = {};
  pings = [];
  near = { d: Infinity, n: 0, pace: 1 };
  slow = false; // nothing has come for a while though somebody is there
  lazy = 0; // seconds between two looks at the others: none in the game, for bots by the hundred half a second
  wait = 0;
  // device: a secret like that of the tab, but it stays, and only the server sees it; hidden: the marks of whom this device has hidden (server/hall.js)
  // clock: clock.js or something like it; socket: makes a WebSocket
  constructor({
    url,
    clock,
    secret,
    device = crypto.getRandomValues(new Uint8Array(8)),
    hidden = [],
    look,
    socket = (u) => new WebSocket(u),
  }) {
    Object.assign(this, { url, clock, secret, device, hidden, look, socket });
  }
  on(event, f) {
    (this.ears[event] ??= []).push(f);
  }
  tell(event, ...a) {
    for (const f of this.ears[event] ?? []) f(...a);
  }
  set(state) {
    if (state === this.state) return;
    const was = this.state;
    this.state = state;
    if (state !== 'on') this.slow = false;
    this.tell('state', state, was);
  }
  // ---- coming and going ----
  join({ E, N, code = '', open = false }) {
    if (this.want && code === this.code && open === this.open) return;
    this.leave();
    Object.assign(this, { want: true, code, open, me: { E, N }, tries: 0, retry: 0 });
    this.set('joining');
    this.call();
  }
  leave() {
    this.want = false;
    for (const l of [...this.lines]) this.drop(l, true);
    this.teller.reset();
    this.set('alone');
  }
  call(area = areaOf(this.me.E, this.me.N)) {
    try {
      this.lines.add(new Line(this, area));
    } catch {
      // a browser or a network that allows no such connection at all: alone, and asked again only now and then
      this.retry = steady() + 300e3;
      this.set('down');
    }
  }
  drop(l, hang) {
    clearTimeout(l.late);
    this.lines.delete(l);
    if (hang) {
      l.ws.onclose = l.ws.onmessage = null;
      if (l.ws.readyState < 2) l.ws.close(1000);
    }
    for (const o of l.slots) if (o) this.lose(l, o);
    if (!this.lines.size && this.riding) this.unseat();
  }
  closed(l, code, reason) {
    const was = l.slot;
    this.drop(l);
    if (!this.want || code === BYE.moved || [...this.lines].some((x) => x.slot)) return;
    this.teller.reset();
    const now = steady(),
      any = (a, b) => now + a + Math.random() * (b - a);
    if (code === BYE.version) {
      this.want = false;
      return this.set('old');
    }
    if (code === BYE.rooms) {
      this.want = false;
      return this.set('rooms');
    }
    if (code === BYE.day) {
      const wait = Math.max(60e3, +reason - this.clock.now() || 0);
      this.retry = any(wait + 5e3, wait + 600e3);
      return this.set('closed');
    }
    if (code === BYE.full) {
      this.tries++;
      this.retry = any(60e3, 120e3) * 1 + Math.min(8, this.tries) * 30e3;
      return this.set('full');
    }
    if (code === BYE.twice) {
      // the same tab twice (they can be copied): this one becomes somebody else, once
      this.secret = crypto.getRandomValues(new Uint8Array(16));
      this.retry = any(1000, 3000);
      return this.set('joining');
    }
    if (code === BYE.flood || code === BYE.bad) {
      this.retry = any(60e3, 180e3);
      return this.set('down');
    }
    if (was) this.tries = 0;
    const p = PAUSES[Math.min(this.tries++, PAUSES.length - 1)] * (this.tries > 12 ? 5 : 1);
    this.retry = any(p * 0.5, p * 1.5);
    this.set(was ? 'joining' : 'down');
  }
  lose(l, o) {
    const n = o.lines.get(l);
    if (n === undefined) return;
    o.lines.delete(l);
    if (l.slots[n] === o) l.slots[n] = undefined;
    if (o.lines.size) return;
    this.others.delete(o.tag);
    this.shoves.delete(o);
    for (const x of this.others.values()) if (x.host === o) x.host = null;
    if (this.riding?.on === o) this.unseat();
    this.tell('leave', o);
  }
  // Not heard of for too long: not drawn any more. But the server takes them for known and will not introduce them again, so who they are is kept for
  // the moment they are heard again
  miss(l, o) {
    const n = o.lines.get(l),
      { tag, look, friend } = o;
    this.lose(l, o);
    if (n !== undefined) (l.away ??= [])[n] = { tag, look, friend };
  }
  again(l, n) {
    const q = l.away?.[n];
    if (!q?.look) return null;
    const fresh = !this.others.has(q.tag),
      o = Object.assign(this.who(l, n, q.tag), { look: q.look, friend: q.friend });
    if (fresh) this.tell('join', o);
    return o;
  }
  // ---- what comes in ----
  who(l, slot, tag) {
    let o = this.others.get(tag);
    const old = l.slots[slot];
    if (old && old !== o) this.lose(l, old);
    if (l.away) l.away[slot] = undefined;
    if (!o) this.others.set(tag, (o = new Other(tag)));
    l.slots[slot] = o;
    o.lines.set(l, slot);
    return o;
  }
  hear(l, b) {
    const r = new In(b),
      what = r.u8(),
      now = this.clock.now();
    if (what === M.MOVE) {
      while (r.left) {
        const slot = r.u8(),
          o = l.slots[slot] ?? this.again(l, slot),
          n = moveLength(b, r.n);
        if (o) {
          const s = readMove(new In(b.subarray(r.n, r.n + n)), now);
          o.heard = now;
          if (!s.seat) o.track.add(s, now, o.d);
          else if (o.track.L.length)
            Object.assign(o.track.L[o.track.L.length - 1], { yaw: s.yaw, act: s.act, age: s.age, bits: s.bits, mode: s.mode, t: s.t, rest: true }); // prettier-ignore
          else o.track.add({ ...s, rest: true }, now, o.d);
        }
        r.bytes(n);
      }
    } else if (what === M.LOOK) {
      const slot = r.u8(),
        tag = r.u32(),
        friend = r.u8() & 1,
        look = readLook(r),
        fresh = !this.others.has(tag),
        o = this.who(l, slot, tag);
      o.look = look;
      o.friend = !!friend && !!this.code;
      this.tell(fresh ? 'join' : 'look', o);
    } else if (what === M.WELCOME) {
      if (r.u8() !== VERSION) return;
      l.slot = r.u8();
      this.tag = r.u32();
      const t = r.f64();
      this.players = r.u16();
      this.pace = r.u8() / 100;
      l.hall = r.u16();
      const knows = r.u8();
      this.world = !!(knows & KNOWS.world);
      this.stories = !!(knows & KNOWS.story);
      this.evenings = !!(knows & KNOWS.evening); // an older server would take the word for a fault of ours
      clearTimeout(l.late);
      // the same hall twice: the older line goes, the server has seen to it
      this.stamp(t, steady() - l.asked);
      this.teller.reset();
      this.tries = 0;
      this.pings = [200, 700, 1500, 4000, 10000].map((d) => steady() + d);
      this.set('on');
    } else if (what === M.TIME) {
      const sent = r.u32();
      this.stamp(r.f64(), (Math.round(steady()) - sent) >>> 0);
    } else if (what === M.GONE) {
      const slot = r.u8(),
        o = l.slots[slot];
      if (o) this.lose(l, o);
      if (l.away) l.away[slot] = undefined;
    } else if (what === M.SAY) {
      const o = l.slots[r.u8()],
        n = r.u8();
      if (o) this.tell('say', o, n);
    } else if (what === M.SEAT) {
      const n = r.u8(),
        host = r.u8(),
        seat = r.u8();
      if (n === l.slot) {
        if (!host) return this.riding && this.unseat();
        const on = l.slots[host];
        if (!on) return;
        this.riding = { on, seat };
        this.tell('seat', 'me', on, seat);
      } else {
        const o = l.slots[n];
        if (!o) return;
        const was = o.host;
        o.host = !host ? null : host === l.slot ? 'me' : (l.slots[host] ?? null);
        o.seat = seat;
        if (was !== o.host) this.tell('seat', o, o.host, seat);
      }
    } else if (what === M.ANSWER) {
      r.u8();
      this.tell('answer', r.u8());
    } else if (what === M.BUMP) {
      const o = l.slots[r.u8()];
      if (o) this.tell('bump', o, r.i8() / 4, r.i8() / 4, r.i8() / 100, r.i8() / 100);
    } else if (what === M.PLAY) {
      const o = l.slots[r.u8()];
      if (o) this.tell('play', o, readPlay(r, now));
    } else if (what === M.HIDE) {
      const mark = r.u32();
      this.hidden = [...this.hidden.filter((m) => m !== mark), mark].slice(-HIDDEN);
      this.tell('hidden', this.hidden);
    } else if (what === M.VISIT) {
      const o = l.slots[r.u8()],
        w = r.u8();
      if (o?.friend) this.tell('visit', o, w);
    } else if (what === M.NEWS) {
      this.pace = r.u8() / 100;
      this.players = r.u16();
      this.tell('news');
    } else if (what === M.LINK) {
      const area = [r.i16(), r.i16()],
        hall = r.u16();
      if (this.lines.size < 3 && ![...this.lines].some((x) => x.hall === hall || x.area.join() === area.join())) this.call(area);
    }
  }
  // the clock of the server, from an answer that took so long
  stamp(server, took) {
    if (took > 4000) return;
    const at = steady(),
      off = server + took / 2 - at;
    this.stamps = [...(this.stamps ?? []).filter((s) => at - s.at < 900e3), { at, off, took }].slice(-12);
    const best = this.stamps.reduce((a, s) => (s.took + (at - s.at) / 5000 < a.took + (at - a.at) / 5000 ? s : a));
    this.took = best.took;
    this.clock.set(steady() + best.off, best.took / 2, 'world');
  }
  unseat() {
    const on = this.riding?.on;
    this.riding = null;
    this.teller.reset();
    this.tell('seat', 'me', null, 0, on);
  }
  // ---- what goes out ----
  all(o) {
    for (const l of this.lines) if (l.slot) l.send(o);
  }
  // over the line on which somebody can be reached, with its number there
  to(o, f) {
    for (const [l, n] of o.lines) if (l.slot) return (l.send(f(n)), true);
    return false;
  }
  dress(look) {
    this.look = look;
    this.all(writeLook(new Out().u8(M.LOOK), look));
  }
  say = (n) => this.all(new Out().u8(M.SAY).u8(n));
  ask = (o, seat) => this.to(o, (n) => new Out().u8(M.ASK).u8(n).u8(seat));
  off = (o) => (o ? this.to(o, (n) => new Out().u8(M.OFF).u8(n)) : this.all(new Out().u8(M.OFF).u8(0)));
  // Two vehicles that lean on each other touch in every picture. The first push goes at once, what follows is added up and told now and then: a
  // message for each would be more than the server lets anybody send (server/limits.js), and it would hang up in the middle of a race
  shoves = new Map(); // Other -> what it has not been told yet
  shoved = -1e9;
  // along, side: where on their vehicle, -1 .. 1 of its half length and half width (from tail to nose, from left to right)
  bump(o, x, z, along = 0, side = 0) {
    const w = this.shoves.get(o) ?? [0, 0];
    this.shoves.set(o, [w[0] + x, w[1] + z, along, side]);
    this.shove(steady());
  }
  shove(t) {
    if (!this.shoves.size || t - this.shoved < 600) return;
    this.shoved = t;
    const [o, [x, z, along, side]] = this.shoves.entries().next().value,
      q = (v) => Math.round(Math.max(-15, Math.min(15, v)) * 4),
      c = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 100);
    this.shoves.delete(o);
    if (q(x) || q(z)) this.to(o, (n) => new Out().u8(M.BUMP).u8(n).i8(q(x)).i8(q(z)).i8(c(along)).i8(c(side)));
  }
  play = (p) => this.all(writePlay(new Out().u8(M.PLAY), p));
  block = (o) => this.to(o, (n) => new Out().u8(M.BLOCK).u8(n));
  visit = (o, w = 0) => this.to(o, (n) => new Out().u8(M.VISIT).u8(n).u8(w));
  forgive = () => ((this.hidden = []), this.all(new Out().u8(M.BLOCK).u8(0)));

  // Once a frame. me: a state (wire.js) of mine, dt in seconds
  step(me, dt) {
    if (!this.want) return;
    const t = steady(),
      now = this.clock.now();
    this.me = me;
    // while the page itself stood still nothing could be heard: that is not the line's fault
    if (t - (this.stepped ?? t) > 1000) for (const l of this.lines) l.heard += t - this.stepped;
    this.stepped = t;
    this.shove(t);
    if (!this.lines.size && t > this.retry) this.call();
    if (this.pings.length && t > this.pings[0]) {
      this.pings.shift();
      // asked while everything was still loading, the time is not worth much: again soon, and then less and less often
      this.poor = this.took > 250 ? Math.min(240e3, (this.poor || 5000) * 2) : 0;
      this.pings.length || this.pings.push(t + (this.poor || 240e3));
      const l = [...this.lines].find((x) => x.slot);
      l?.send(new Out().u8(M.TIME).u32(Math.round(t) >>> 0));
    }
    this.wait += dt;
    if (this.wait >= this.lazy) (this.watch(me, now, this.wait), (this.wait = 0));
    if (![...this.lines].some((l) => l.slot)) return;
    // whoever has not been heard of for long is taken away: that does not mean that the line is well again
    const some = this.others.size || this.slow;
    let quiet = some ? Infinity : 0;
    for (const l of [...this.lines]) {
      if (!l.slot || !some) continue;
      const q = t - l.heard;
      quiet = Math.min(quiet, q);
      if (q > QUIET && t - (l.poked ?? 0) > QUIET && l.ws.readyState === 1) ((l.poked = l.spoke = t), l.ws.send('p'));
      if (q > DEAD) {
        l.ws.onclose = l.ws.onmessage = null; // it would only say so in a minute
        l.ws.close();
        this.closed(l, 1006);
      }
    }
    if (this.slow !== quiet > SLOW && quiet < Infinity) this.tell('slow', (this.slow = quiet > SLOW));
    if (![...this.lines].some((l) => l.slot)) return;
    const s = this.teller.step(now, this.riding ? { ...me, seat: this.riding } : me, this.near);
    for (const l of this.lines) {
      if (!l.slot) continue;
      if (s) {
        const host = s.seat ? s.seat.on.lines.get(l) : 0;
        if (s.seat && host === undefined) continue;
        l.send(writeMove(new Out().u8(M.MOVE), s.seat ? { ...s, seat: { host, seat: s.seat.seat } } : s));
      }
      if (t - l.spoke > ALIVE && l.ws.readyState === 1) {
        l.spoke = t;
        this.msgsOut++;
        l.ws.send('p');
      }
    }
  }
  // where everybody else is just now
  watch(me, now, dt) {
    let d = Infinity,
      n = 0;
    for (const o of this.others.values()) {
      const s = o.host ? null : o.track.step(now, dt, o.d);
      if (s) o.s = s;
      else if (o.host && o.s) {
        // carried along: only what it does there is its own
        const l = o.track.L[o.track.L.length - 1];
        if (l)
          Object.assign(o.s, { mode: l.mode, bits: l.bits, act: l.act, age: l.act ? l.age + Math.max(0, now - l.t) / 1000 : 0 });
      }
      if (!o.s) continue;
      // on a deck or in a train: where it is drawn just now, for what they last said is behind by as much as it has run since (others.js)
      const p = o.host === 'me' ? me : o.host ? o.host.s : (o.s.on && o.deck) || o.track.place(now);
      if (!p) continue;
      o.d = Math.hypot(p.E - me.E, p.N - me.N, (p.y - me.y) * 0.5);
      // who sits with me sees me from very near, but sees what I see and needs no more than that
      d = Math.min(d, o.host === 'me' ? 12 : o.d);
      if (o.d < 60) n++;
      // moving, but not heard of for long: it left unseen
      const moving = o.track.L.length && !o.track.L[o.track.L.length - 1].rest;
      if (moving && now - o.heard > (o.d < 2000 ? 25e3 : 90e3)) for (const l of [...o.lines.keys()]) this.miss(l, o);
    }
    Object.assign(this.near, { d, n, pace: this.pace });
  }
}
export { AREA };
