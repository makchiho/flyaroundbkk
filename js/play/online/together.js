// Things to do together: go to a place, race there, be driven there as a taxi's guest, follow each other, take a photo at the same moment. There
// is no referee on the server: everybody hears the same few messages, checks them against what it sees itself and comes to the same result.
// No picture and no page, so it runs in Node as well (server/test.mjs).
//
// An offer goes to all who are near and to the friends of one's room. A game is { id, game, by: Other or 'me', E, N, x, state: 'offer' | 'on' |
// 'over', with: Set of Others, inn: am I in it, t0: when it starts (shared clock), results: [{ who, t }], driver }
import { GAMES, OPS } from './wire.js';
const { hypot, round, random } = Math,
  OP = Object.fromEntries(OPS.map((o, i) => [o, i])),
  G = Object.fromEntries(GAMES.map((g, i) => [g, i])),
  LAST = { goal: 45e3, race: 60e3, taxi: 120e3, photo: 15e3, convoy: 60e3, evening: 3 * 3600e3, story: 3 * 3600e3 }, // ms an offer stands
  LEAD = { race: 6000, photo: 10000 }, // ms from the start being given to the moment itself
  ATONCE = new Set(['convoy', 'goal', 'story']), // these have no start: they are on for whoever has said yes, until they are there or leave
  FRIENDS = new Set(['evening', 'story']), // these go on beside the games, one of each, and only friends hear of them
  BREAK = 30e3, // ms somebody may be cut off and still be in the game
  THERE = 30, // metres from the finish that count as there
  FASTEST = 110; // m/s: whoever says to have been quicker than that is not believed
/** What a taxi takes for the way, in baht: both sides work it out by themselves, so nobody has to be believed */
export const fare = (metres) => round((40 + metres * 0.016) / 5) * 5;
export class Together {
  games = new Map();
  me = { E: 1e9, N: 1e9 }; // where I am
  heard = new Map(); // from whom the last offer came, and when
  // fits(o): may they take me somewhere? Asked when somebody wants to be my taxi
  constructor({ net, clock, tell, fits = () => true }) {
    Object.assign(this, { net, clock, tell, fits });
    net.on('play', (o, p) => this.hear(o, p));
    net.on('leave', (o) => this.gone(o));
    net.on('join', (o) => this.back(o));
  }
  send(op, g, more = {}) {
    this.net.play({
      op: OP[op],
      game: G[g.game],
      id: g.id,
      E: g.E,
      N: g.N,
      t: g.t0 || this.clock.now(),
      x: g.x,
      n: g.n,
      ...more,
    });
  }
  mine = () => [...this.games.values()].find((g) => g.inn && g.state !== 'over' && !FRIENDS.has(g.game));
  // the evening of a festival (js/th/lanna/evening.js): { game: 'evening', x: which one }
  // a story for two (js/play/missions/guest.js): { game: 'story', x: where it stands, a number only that file reads, n: which list of stories it is from }.
  // It belongs to the one who drives; the others only see it, so it goes on without them
  of = (game) => [...this.games.values()].find((g) => g.inn && g.state !== 'over' && g.game === game);
  evening = () => this.of('evening');
  lane = (game) => (FRIENDS.has(game) ? this.of(game) : this.mine());
  knew = new Set(); // evenings I have been asked to: nobody is asked twice, not even when the friend was cut off meanwhile
  /** the offer once more, for a friend who has come later: whoever has heard it already is not asked again */
  again = (g) => g.by === 'me' && g.state !== 'over' && this.send('offer', g);
  /** a word within a story: from the driver where it stands, from the friend what they have answered (n) and to which step (x) */
  mark = (g, x, n = 0) => this.send('mark', g, { x, n });
  key = (o, id) => (o === 'me' ? 'me' : o.tag) + ':' + id;
  // ---- what I do ----
  offer(game, { E, N, x = 0, n = 0 }, me) {
    const was = this.lane(game);
    if (was) this.leave(was);
    const g = { game, id: 1 + ((random() * 65000) | 0), by: 'me', E, N, x, n, from: { E: me.E, N: me.N }, state: 'offer', with: new Set(), inn: true, t0: 0, results: [], made: this.clock.now() }; // prettier-ignore
    this.games.set(this.key('me', g.id), g);
    this.send('offer', g);
    if (game === 'photo') this.start(g);
    this.tell('made', g);
    return g;
  }
  join(g) {
    if (g.state === 'over' || g.by === 'me' || (g.state === 'on' && g.game !== 'photo' && !ATONCE.has(g.game))) return false;
    const was = this.lane(g.game);
    if (was && was !== g) this.leave(was);
    g.inn = true;
    if (ATONCE.has(g.game)) g.state = 'on';
    this.send('join', g, { x: g.by.tag });
    this.tell('joined', g, 'me');
    return true;
  }
  leave(g) {
    if (!g.inn) return;
    this.send(g.by === 'me' ? 'stop' : 'leave', g, { x: g.by === 'me' ? g.x : g.by.tag });
    g.inn = false;
    this.end(g, 'left');
  }
  start(g) {
    if (g.by !== 'me' || g.state !== 'offer') return;
    g.t0 = this.clock.now() + (LEAD[g.game] ?? 0);
    g.state = 'on';
    this.send('start', g, { t: g.t0, x: g.driver ? g.driver.tag : g.x });
    this.tell('start', g);
  }
  end(g, why) {
    if (g.state === 'over') return;
    g.state = 'over';
    g.over = this.clock.now();
    this.tell('over', g, why);
  }
  // ---- what the others say ----
  hear(o, p) {
    const op = OPS[p.op],
      game = GAMES[p.game],
      now = this.clock.now();
    if (!op || !game) return; // from a newer page
    if (
      FRIENDS.has(game) &&
      (!o.friend ||
        op === 'start' ||
        (op === 'offer' &&
          ((game === 'evening' && p.x > 1) || this.games.has(this.key(o, p.id)) || this.knew.has(this.key(o, p.id)))))
    )
      return;
    if (op === 'offer') {
      // not more than one in ten seconds from the same person, whatever the page of that person does
      if (now - (this.heard.get(o.tag) ?? 0) < 10e3) return;
      this.heard.set(o.tag, now);
      const g = { game, id: p.id, by: o, E: p.E, N: p.N, x: p.x, n: p.n, from: { E: o.s?.E ?? p.E, N: o.s?.N ?? p.N }, state: 'offer', with: new Set([o]), inn: false, t0: 0, results: [], made: now }; // prettier-ignore
      for (const q of [...this.games.values()])
        if (q.by === o && !q.inn && (FRIENDS.has(q.game) || FRIENDS.has(game) ? q.game === game : true))
          this.games.delete(this.key(o, q.id));
      this.games.set(this.key(o, p.id), g);
      return this.tell('offer', g);
    }
    // whose game: of the one who speaks, mine, or that of a third
    const own = this.games.get(this.key(o, p.id)),
      g = own?.game === game ? own : [...this.games.values()].find((q) => q.id === p.id && q.game === game && (q.by === 'me' || p.x === q.by.tag || q.with.has(o))); // prettier-ignore
    if (!g || g.state === 'over') return;
    if (op === 'join') {
      if (g.game === 'taxi' && g.by === 'me' && (g.driver || !this.fits(o))) return; // somebody else was faster, or it is a stranger
      if (g.with.has(o)) return;
      g.with.add(o);
      if (g.by === 'me' && ATONCE.has(g.game)) g.state = 'on';
      // told once, however often somebody comes and goes
      if (!(g.ever ??= new Set()).has(o.tag)) (g.ever.add(o.tag), this.tell('joined', g, o));
      if (g.game === 'taxi' && g.by === 'me') {
        g.driver = o;
        this.start(g);
      }
    } else if (op === 'mark') {
      if (g.game === 'story' && g.inn && (g.by === o || (g.by === 'me' && g.with.has(o)))) this.tell('mark', g, o, p);
    } else if (op === 'leave') {
      g.with.delete(o);
      this.tell('left', g, o);
      this.full(g);
      if (g.driver === o || (g.by === 'me' && g.state === 'on' && !g.with.size && g.game !== 'story')) this.end(g, 'alone');
    } else if (op === 'start' && g.by === o && g.state === 'offer') {
      // the moment has to lie ahead, but not far
      if (LEAD[game] && (p.t < now - 3000 || p.t > now + 15e3)) return;
      g.state = 'on';
      g.t0 = p.t;
      if (game === 'taxi') {
        if (p.x !== this.net.tag) return this.games.delete(this.key(o, g.id)), g.inn && ((g.inn = false), this.end(g, 'taken')); // prettier-ignore
        g.driver = 'me';
      }
      if (g.inn || game === 'photo') this.tell('start', g);
      else g.state = 'over';
    } else if (op === 'done' && g.state === 'on') {
      if (game === 'race') this.result(g, o, p.t);
      // paid is only who has really driven there
      if (game === 'taxi' && g.by === o && g.driver === 'me')
        this.end(g, hypot(this.me.E - g.E, this.me.N - g.N) < 250 ? 'there' : 'gone');
    } else if (op === 'stop' && g.by === o) this.end(g, 'stopped');
  }
  result(g, who, t) {
    if (g.results.some((r) => r.who === who)) return;
    const s = (t - g.t0) / 1000,
      now = this.clock.now();
    if (who !== 'me') {
      const at = who.track.place(now) ?? who.s;
      if (s * FASTEST < hypot(g.E - g.from.E, g.N - g.from.N) - 400 || Math.abs(t - now) > 6000) return;
      if (at && hypot(at.E - g.E, at.N - g.N) > 400) return; // it is nowhere near
    }
    g.results.push({ who, t: s });
    g.results.sort((a, b) => a.t - b.t);
    this.tell('result', g, who, g.results.findIndex((r) => r.who === who) + 1);
    this.full(g);
  }
  // Somebody is not there any more, or I have lost the line myself, and then it is everybody at once. A tunnel or a change of network is over in
  // some seconds: whoever is back by then is still in the game
  gone(o) {
    for (const g of this.games.values()) {
      if (g.state === 'over' || !(g.with.has(o) || g.by === o || g.driver === o)) continue;
      if (g.inn) (g.lost ??= new Map()).set(o.tag, { o, till: this.clock.now() + BREAK });
      else this.out(g, o);
    }
  }
  out(g, o) {
    g.with.delete(o);
    if (g.by === o || g.driver === o) return g.inn ? this.end(g, 'gone') : (g.state = 'over');
    this.full(g);
  }
  // the same person is another object after the break
  back(o) {
    for (const g of this.games.values()) {
      const was = g.lost?.get(o.tag)?.o;
      if (!was) continue;
      g.lost.delete(o.tag);
      if (g.state === 'over') continue;
      if (g.with.delete(was)) g.with.add(o);
      for (const k of ['by', 'driver']) if (g[k] === was) g[k] = o;
      for (const r of g.results) if (r.who === was) r.who = o;
    }
  }
  /** has everybody who is still in it arrived? */
  full(g) {
    if (
      g.game === 'race' &&
      g.state === 'on' &&
      g.results.length &&
      g.results.some((r) => r.who === 'me') &&
      [...g.with].every((o) => g.results.some((r) => r.who === o))
    )
      this.end(g, 'done');
  }
  // once a frame. me: my state (wire.js); riding: the Other on whose seat I sit
  step(me, riding) {
    const now = this.clock.now();
    this.me = me;
    for (const [k, g] of this.games) {
      if (g.state === 'over') {
        if (!g.over || now - g.over > 60e3) this.games.delete(k);
        continue;
      }
      for (const [tag, l] of g.lost ?? []) if (now > l.till) (g.lost.delete(tag), this.out(g, l.o));
      if (g.state === 'over') continue;
      if (g.state === 'offer') {
        if (now - g.made > LAST[g.game]) this.end(g, 'late');
        continue;
      }
      const left = hypot(me.E - g.E, me.N - g.N);
      if (g.game === 'race' && g.inn) {
        const s = Math.ceil((g.t0 - now) / 1000);
        if (s !== g.count && s <= 5 && s >= 0) this.tell('count', g, (g.count = s));
        if (now > g.t0 && left < THERE && !g.results.some((r) => r.who === 'me')) {
          this.send('done', g, { t: now, x: g.by === 'me' ? 0 : g.by.tag });
          this.result(g, 'me', now);
        }
        if (now - g.t0 > 45 * 60e3) this.end(g, 'late');
      } else if (g.game === 'taxi' && g.by === 'me') {
        if (riding && riding === g.driver) {
          g.sat = true;
          if (left < 80 && hypot(riding.s?.vE ?? 0, riding.s?.vN ?? 0) < 2) {
            this.send('done', g, { t: now, x: g.driver.tag });
            this.end(g, 'there');
          }
        }
        if (now - g.t0 > 60 * 60e3) this.end(g, 'late');
      } else if (g.game === 'photo') {
        const s = Math.ceil((g.t0 - now) / 1000);
        if (s !== g.count && s <= 5 && s >= 0) this.tell('count', g, (g.count = s));
        if (now > g.t0) this.end(g, 'now');
      } else if (g.game === 'convoy' && g.by !== 'me' && g.by.s) {
        g.E = g.by.s.E; // the goal is whoever leads
        g.N = g.by.s.N;
      } else if (g.game === 'goal' && left < 60) this.end(g, 'there');
    }
  }
}
export const paid = (g) => fare(hypot(g.E - g.from.E, g.N - g.from.N));
