// The ledger: which missions there are, which can be played now, what has been given back. No page in here, so the tests can turn it.
import bangkok from './story/bangkok.js';
import north from './story/north.js';
import isan from './story/isan.js';
import east from './story/east.js';
import south from './story/south.js';
import end from './story/end.js';
import centreSide from './side/centre.js';
import northSide from './side/north.js';
import isanSide from './side/isan.js';
import coastSide from './side/coast.js';
import small from './side/small.js';
import { NEW } from './save.js';
export const MISSIONS = [...bangkok, ...north, ...isan, ...east, ...south, ...end, ...centreSide, ...northSide, ...isanSide, ...coastSide, ...small]; // prettier-ignore
export const mission = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
export const LINES = {
  bkk: { th: 'ชานชาลาศูนย์', en: 'Platform Zero' },
  north: { th: 'สายเหนือ', en: 'The Northern Line' },
  isan: { th: 'สายอีสาน', en: 'The North-Eastern Line' },
  east: { th: 'สายตะวันออก', en: 'The Eastern Line' },
  south: { th: 'สายใต้', en: 'The Southern Line' },
  end: { th: 'คืนนี้คืนใคร', en: 'Many Happy Returns' },
  side: { th: 'นอกสาย', en: 'Off the Lines' },
  small: { th: 'ของชิ้นเล็ก', en: 'Small Things' },
};
const RAILS = ['north', 'isan', 'east', 'south'];
export class Book {
  constructor(state = NEW(), keep = () => {}) {
    this.s = state;
    this.keep = keep;
  }
  get flags() {
    return this.s.flags;
  }
  get done() {
    return this.s.done;
  }
  /** how many of the four railway lines are finished */
  lines = () => RAILS.filter((l) => MISSIONS.every((m) => m.line !== l || this.s.done[m.id])).length;
  /** how many of the seventy-seven have gone home */
  returned = () => Object.keys(this.s.items).length;
  /** What still stands in the way: [] when it can be played */
  misses(m) {
    const why = (m.after ?? []).filter((id) => !this.s.done[id]);
    if ((m.need?.lines ?? 0) > this.lines()) why.push('lines');
    return why;
  }
  open = (m) => !!this.s.done[m.id] || !this.misses(m).length;
  /** All that could be begun now and has not been told yet, main line first; whatever somebody pointed out goes before that */
  next() {
    const L = MISSIONS.filter((m) => !this.s.done[m.id] && this.open(m)),
      rank = (m) => (m.id === this.s.track ? -1 : m.line === 'side' ? 1 : m.line === 'small' ? 2 : 0);
    return L.sort((a, b) => rank(a) - rank(b));
  }
  /** Why it cannot be played yet, in words, or false */
  locked(m) {
    const w = this.misses(m)[0];
    if (!w || this.s.done[m.id]) return false;
    if (w === 'lines')
      return {
        th: `จบ ${m.need.lines} สายก่อน (ตอนนี้ ${this.lines()})`,
        en: `After ${m.need.lines} of the four lines (${this.lines()} so far)`,
      };
    return { th: `ต่อจาก "${mission[w].name[0]}"`, en: `After “${mission[w].name[1]}”` };
  }
  left(run) {
    this.s.at = run;
    this.keep(this.s);
  }
  track(id) {
    this.s.track = id;
    this.keep(this.s);
  }
  /** The result card has come. -> { first, best }: rewards are for the first time, a third of the money for every other */
  finish(m, time) {
    const d = (this.s.done[m.id] ??= { n: 0, best: 0 }),
      first = !d.n,
      best = !d.best || time < d.best;
    d.n++;
    if (best) d.best = Math.floor(time); // the card cuts the seconds off too: both have to read alike
    this.s.at = null;
    if (this.s.track === m.id) this.s.track = m.then ?? null;
    if (first) {
      for (const i of m.items ?? []) this.s.items[i] = 1;
      this.gifts(m.gives);
    }
    this.keep(this.s);
    return { first, best: best && !first };
  }
  /** What can be written down here; money and vehicles are handed on by index.js */
  gifts(g = {}) {
    if (g.stamp) this.s.stamps[g.stamp] = 1;
    if (g.clue) this.s.flags['clue-' + g.clue] = true;
    for (const [k, v] of [['outfits', g.outfit], ['radio', g.radio]]) if (v && !this.s[k].includes(v)) this.s[k].push(v); // prettier-ignore
    if (g.track) this.s.track = g.track;
    this.keep(this.s);
  }
}
