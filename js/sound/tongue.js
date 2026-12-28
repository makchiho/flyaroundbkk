// Who speaks to the player, in the street and in the stories. The words are on the screen and the lips move for a certain time; the voice,
// which says nothing anybody could know, begins and ends with the lips, breaks off when the line is skipped, and is the same person's each time.
//   new Tongue(desk)   .follow(line, now, head, next)   every frame; line: what the story shows ({ who, th, en, t, of, n, side }) or null,
//                                                 head(who) -> [x, y, z] or null; next: the line after it, [who, th, en, { wait }], made ready meanwhile
//                      .say(at, person, secs, mood)   somebody in the street: { sex, age, seed }
//                      .hush()                    not another word
import { dice } from '../play/online/clock.js';
import { SPANS } from './bank/pace.js';
const { min, max, abs, floor } = Math,
  HELD = 0.35; // seconds without a tick of the line: somebody has stopped the game
/** seconds the lips move on a line of a story: js/play/missions/world.js, spoken(). Never longer than the line stands */
export const lips = ({ en, of = 99 }) => min(1 + en.length * 0.04, max(0.5, of - 0.1));
/** in brackets stands what somebody does, not what they say */
export const spoken = (line) => !/^\s*[(（[]/.test(line.en);
const number = (word) => [...String(word)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7);
/** the voice of a person: { name, pitch }. The old speak lower and the young higher, and nobody quite like the next */
export function voiceOf({ sex, age = 35, seed = 0.4 } = {}) {
  const years = age === 'child' ? 8 : age === 'old' ? 70 : +age || 35,
    kind = years < 13 ? 'child' : /^(f|she|woman|w|girl)/.test(String(sex)) ? 'woman' : 'man',
    own = 0.93 + 0.14 * dice(floor(seed * 1e5), 17);
  return { name: 'say.' + kind, pitch: own * (years > 60 ? 0.94 : years > 12 && years < 22 ? 1.06 : 1) };
}
/** the piece that comes nearest to so many seconds, and how fast it has to go to fit: { k, pitch } */
export function fitting(secs, pitch, turn = 0) {
  let best = 0;
  SPANS.forEach((s, i) => abs(Math.log(s / pitch / secs)) < abs(Math.log(SPANS[best] / pitch / secs)) && (best = i));
  // a voice may hurry by a twentieth before it is somebody else's
  return { k: best * 2 + (turn % 2), pitch: pitch * min(1.05, max(0.95, SPANS[best] / pitch / secs)) };
}
const MOOD = { shout: 1.5, happy: 1.1, soft: 0.7, sad: 0.65 },
  BEAST = { dog: 'dog.whine', goat: 'goat', macaque: 'monkey.chatter' };
export class Tongue {
  constructor(desk) {
    Object.assign(this, { desk, turn: 0, now: null, key: null, last: 0, tick: 0, cast: null });
  }
  hush(sec = 0.07) {
    this.now?.stop?.(sec);
    this.now = null;
  }
  speak(at, who, secs, how = {}, turn = this.turn++) {
    this.hush();
    const { name, pitch } = voiceOf(who),
      p = fitting(secs, pitch, turn),
      // one that is made only now comes late, but ends when the lips do
      shot = this.desk.shot(name, { ...at, k: p.k, pitch: p.pitch, vary: 0, bus: 'voices', patience: secs * 0.5, ...how });
    clearTimeout(this.close);
    this.close = setTimeout(() => shot?.stop?.(0.1), secs * 1000 + 120);
    return (this.now = shot);
  }
  say(at, who, secs = 2, mood = 'plain') {
    if (at) this.speak({ x: at[0], y: at[1], z: at[2] }, who, secs, { gain: MOOD[mood] ?? 1 });
  }
  person(who) {
    const c = this.cast?.[who];
    return who === 'you' ? (this.you ?? {}) : { sex: c?.look?.body ?? 'man', age: c?.age, seed: number(who) / 99991 };
  }
  // the voice of the line that comes next, while there is time
  prepare([who, , en, o = {}], n) {
    const key = n + who + en;
    if (key === this.ready || !who || this.cast[who]?.animal || !spoken({ en })) return;
    this.ready = key;
    const { name, pitch } = voiceOf(this.person(who));
    this.desk.fetch?.(name, fitting(lips({ en, of: o.wait }), pitch, n).k);
  }
  follow(line, now, head, next) {
    // who the people of the stories are, is fetched with the first word any of them says; that one may come a moment late
    if (!this.cast && (line || next)) {
      this.cast = {};
      import('../play/missions/cast.js').then((m) => (this.cast = m.CAST)).catch(() => {});
    }
    const known = this.cast && Object.keys(this.cast).length;
    if (next && known) this.prepare(next, line ? line.n + 1 : 0);
    if (!line) {
      if (this.key) this.hush();
      this.key = null;
      return;
    }
    const key = [line.side, line.n, line.who, line.en].join('|');
    if (key === this.key) {
      // the clock of the line stands still: so does the voice
      if (line.t !== this.tick) ((this.tick = line.t), (this.last = now));
      else if (this.now && now - this.last > HELD) this.hush();
      return;
    }
    if (!known && line.who !== 'you' && line.t < 0.5) return;
    Object.assign(this, { key, tick: line.t, last: now });
    this.hush();
    if (!line.who || !spoken(line)) return;
    const beast = this.cast?.[line.who]?.animal,
      far = line.side === 'radio',
      p = far ? null : head(line.who),
      secs = lips(line) - line.t,
      place = p ? { x: p[0], y: p[1], z: p[2] } : {},
      how = { gain: (MOOD[line.on?.mood] ?? 1) * (p ? 1 : 0.4) };
    if (secs < 0.35) return;
    if (far) how.cut = 2700; // out of a small loudspeaker
    // in a scene the street steps back a little: one watches somebody speak
    if (line.side === 'scene') this.desk.duck?.(0.5, secs, ['world', 'vehicles']);
    if (!beast) this.speak(place, this.person(line.who), secs, how, line.n);
    else if (BEAST[beast]) this.now = this.desk.shot(BEAST[beast], { ...place, ...how, bus: 'voices' });
  }
}
