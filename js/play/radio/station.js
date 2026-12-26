// A station on the air. What it plays is a function of the clock alone: time is cut into slots, slot n of station k is always the same
// song, made up from the numbers k and n; what is left of the slot belongs to the voice of the station and its sign.
//   new Station(which, rate, time, run)   time: clock.time() at which one tunes in
//   .next()                               the next half second: { radio: run, n, time, ch: [left, right], song: { th, title, by, byTh, talk } }
//   programme(which, n)                   -> { song, talk, info }, sheets of music (song.js)
import { hash, dice } from '../../sound/dsp.js';
import { Player } from './mix.js';
import { list } from './list.js';
import { talkOver } from './host.js';
import * as molam from './stations/molam.js';
import * as lukthung from './stations/lukthung.js';
import * as citypop from './stations/citypop.js';
import * as reggae from './stations/reggae.js';
import * as piphat from './stations/piphat.js';
import * as lofi from './stations/lofi.js';
import * as southern from './stations/southern.js';
import * as news from './stations/news.js';
export const makers = { molam, lukthung, citypop, reggae, piphat, lofi, southern, news };
export const slotOf = (which) => makers[list[which].id].slot;
export function programme(which, n) {
  const { id } = list[which],
    m = makers[id],
    r = dice(hash(id, n)),
    song = m.compose(hash(id, n, 'song'), n),
    // a band that knows how long it has: a little quicker or slower, so that some seconds are left for a word
    fit = m.talk ? 1 : Math.max(0.9, Math.min(1.09, (m.slot - r.to(11, 17)) / song.sec)),
    // the same title does not come twice within a dozen songs
    t = m.names.titles[(((n * 7 + r.int(0, 1)) % m.names.titles.length) + m.names.titles.length) % m.names.titles.length],
    b = r.pick(m.names.bands);
  song.stretch(fit);
  const talk = m.talk ? m.talk(r, song, m.slot) : talkOver(id, r, song.sec, m.slot);
  return { song, talk, info: { th: t[0], title: t[1], byTh: b[0], by: b[1] } };
}
export class Station {
  constructor(which, rate, time, run) {
    Object.assign(this, { which, rate, run, time, slot: slotOf(which) });
    this.player = new Player(rate);
    this.n = Math.floor(time / this.slot);
    this.start = time;
    this.info = [];
    this.load(this.n);
  }
  load(n) {
    const p = programme(this.which, n),
      from = Math.round((n * this.slot - this.start) * this.rate) - this.player.desk.at;
    this.player.add(p.song, from);
    if (p.talk) this.player.add(p.talk.song, from + Math.round(p.talk.at * this.rate));
    this.info.push({ from: n * this.slot, to: n * this.slot + (p.talk && !p.talk.whole ? p.song.sec : this.slot), ...p.info });
    this.info = this.info.slice(-2);
    this.n = n;
  }
  next() {
    const n = this.rate >> 1,
      time = this.start + this.player.desk.at / this.rate;
    // the next song is written some seconds ahead, in one of the quiet moments
    if (time > (this.n + 1) * this.slot - 6) this.load(this.n + 1);
    const ch = this.player.next(n),
      i = this.info.find((q) => time >= q.from && time < q.from + this.slot) || this.info[0];
    return { radio: this.run, n, time, ch, song: { th: i.th, title: i.title, byTh: i.byTh, by: i.by, talk: time > i.to } };
  }
}
