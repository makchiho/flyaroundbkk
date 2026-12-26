// A station on the air. What it plays is a function of the clock alone: time is cut into slots, slot n of station k is always the same
// song, made up from the numbers k and n; what is left of the slot belongs to the voice of the station and its sign.
//   new Station(which, rate, time, run)   time: clock.time() at which one tunes in
//   .next()                               the next half second: { radio: run, n, time, ch: [left, right], song: { th, title, by, byTh, talk } }
//   programme(which, n)                   -> { song, talk, info }, sheets of music (song.js)
// A sheet may bring its own title (song.title: [th, en], song.by) and captions that change on the way (song.lines: [[seconds, th, en], ...]).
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
import * as lost from './stations/lost.js';
import * as found from './stations/found.js';
import * as forest from './stations/forest.js';
import * as morlam from './stations/morlam.js';
import * as baba from './stations/baba.js';
import * as isaew from './stations/isaew.js';
import * as khaen from './stations/khaen.js';
export const makers = {
  ...{ molam, lukthung, citypop, reggae, piphat, lofi, southern, news },
  ...{ 77.7: lost, '77.7-live': found, forest, morlam, baba, 'i-saew': isaew, khaen }, // the gifts of the stories
};
export const slotOf = (which) => makers[list[which].id].slot;
export function programme(which, n) {
  const { id } = list[which],
    m = makers[id],
    r = dice(hash(id, n)),
    song = m.compose(hash(id, n, 'song'), n),
    // a band that knows how long it has: a little quicker or slower, so that some seconds are left for a word
    fit = m.talk ? 1 : Math.max(0.9, Math.min(1.09, (m.slot - r.to(11, 17)) / song.sec)),
    // the same title does not come twice within a dozen songs
    t =
      song.title ||
      m.names.titles[(((n * 7 + r.int(0, 1)) % m.names.titles.length) + m.names.titles.length) % m.names.titles.length],
    b = song.by || r.pick(m.names.bands);
  song.stretch(fit);
  const talk = m.talk ? m.talk(r, song, m.slot) : talkOver(id, r, song, m.slot);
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
    const t0 = n * this.slot,
      to = t0 + (p.talk && !p.talk.whole ? p.song.sec : this.slot);
    // the latest first, so that one finds the caption that holds
    this.info = [{ from: t0, to, ...p.info }, ...this.info.slice(0, 9)];
    for (const [sec, th, title] of p.song.lines || []) this.info.unshift({ from: t0 + sec, to, ...p.info, th, title });
    this.n = n;
  }
  next() {
    const n = this.rate >> 1,
      time = this.start + this.player.desk.at / this.rate;
    // the next song is written some seconds ahead, in one of the quiet moments
    if (time > (this.n + 1) * this.slot - 6) this.load(this.n + 1);
    const ch = this.player.next(n),
      i = this.info.find((q) => time >= q.from) || this.info[this.info.length - 1];
    return { radio: this.run, n, time, ch, song: { th: i.th, title: i.title, byTh: i.byTh, by: i.by, talk: time > i.to } };
  }
}
