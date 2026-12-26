// Who speaks between the songs: a voice without words over the last bars, and the sign of the station, a handful of notes in its own colours.
import { Song } from './song.js';
/* prettier-ignore */
const SIGN = {
  molam: { who: 'man', mood: 0.95, bpm: 132, notes: [[0, 0.5, 69], [0.5, 0.25, 72], [0.75, 0.25, 74], [1, 0.5, 76], [1.5, 0.5, 74], [2, 1.5, 81]], by: ['khaen', 'phin'], hit: 'kick', sung: [[2, 1.6, 69]] },
  lukthung: { who: 'woman', mood: 0.8, bpm: 104, notes: [[0, 0.5, 67], [0.5, 0.5, 72], [1, 0.5, 74], [1.5, 0.5, 76], [2, 2, 79]], by: ['brass', 'accordion'], hit: 'snare', sung: [[1, 0.5, 72], [1.5, 0.5, 74], [2, 2, 76]] },
  citypop: { who: 'woman', mood: 0.6, bpm: 108, notes: [[0, 0.5, 71], [0.5, 0.5, 74], [1, 0.75, 78], [1.75, 0.25, 76], [2, 2.5, 81]], by: ['epiano', 'synth'], hit: 'gated', sung: [[0, 1, 71], [1, 1, 74], [2, 2.5, 78]] },
  reggae: { who: 'man', mood: 0.35, bpm: 76, notes: [[0, 0.5, 64], [0.5, 0.5, 67], [1, 1, 71], [2, 2, 69]], by: ['melodica', 'cut'], hit: 'rim', sung: [[1, 0.9, 64], [2, 2, 69]] },
  piphat: { who: 'woman', mood: 0.3, bpm: 66, notes: [[0, 0.5, 72], [0.5, 0.5, 73.714], [1, 0.5, 75.43], [1.5, 0.5, 78.857], [2, 2, 80.57]], by: ['khong', 'ranat'], hit: 'ching', sung: [] },
  lofi: { who: 'woman', mood: 0.15, bpm: 74, notes: [[0, 0.75, 76], [0.75, 0.75, 74], [1.5, 0.5, 71], [2, 2, 69]], by: ['epiano', 'khim'], hit: 'thud', sung: [] },
  baba: { who: 'man', mood: 0.3, bpm: 96, notes: [[0, 0.5, 69], [0.5, 0.5, 72], [1, 0.5, 71], [1.5, 0.5, 74], [2, 2, 76]], by: ['accordion', 'violin'], hit: 'cup', sung: [] },
  'i-saew': { who: 'woman', mood: 0.85, bpm: 116, notes: [[0, 0.5, 74], [0.5, 0.5, 72.286], [1, 0.5, 69], [1.5, 0.5, 72.286], [2, 2, 74]], by: ['saw', 'ranat'], hit: 'taphon', sung: [[1, 0.9, 69], [2, 2, 74]] },
  southern: { who: 'man', mood: 0.8, bpm: 126, notes: [[0, 0.5, 69], [0.5, 0.5, 71], [1, 0.5, 74], [1.5, 0.5, 71], [2, 2, 76]], by: ['pi', 'pi'], hit: 'thap', sung: [] },
};
/** what fills the slot from the end of a song on: { at, song }, seconds from the beginning of the slot */
export function talkOver(id, r, song, slot) {
  const q = SIGN[id],
    // the voice comes in on the last note, not after a silence
    last = song.events.reduce(
      (t, e) => (e.inst === 'air' || e.inst === 'crackle' ? t : Math.max(t, e.t + Math.min(e.d, 1.2))),
      0,
    ),
    at = Math.min(song.sec - 2.2, last - 1.1),
    left = slot - at,
    s = new Song({ seed: r.int(1, 1e6), bpm: q.bpm, human: 0.004 });
  s.over = true;
  // no louder than the song was (measured over the seam: a voice alone is lifted by the hand on the level)
  s.part('talk', { g: 0.23, room: 0.05, bus: 'voice' })
    .part('choir', { g: 0.25, room: 0.5, echo: 0.2, bus: 'voice' })
    .part('whoosh', { g: 0.07, room: 0.2 });
  for (const k of new Set(q.by)) s.part(k, { g: 0.27, room: 0.45, echo: 0.25 });
  s.part(q.hit, { g: 0.28, room: 0.4 }).part('bell', { g: 0.11, room: 0.6 });
  const beat = 60 / q.bpm,
    sign = (q.notes.at(-1)[0] + q.notes.at(-1)[1]) * beat + 1.2,
    t0 = left - sign - 0.4, // the sign closes the slot and rolls out the carpet for the next song
    say = (t, d, who = q.who, mood = q.mood) =>
      d > 1.2 && s.events.push({ inst: 'talk', t, d: Math.min(d, 7), m: 0, v: 1, notes: [], who, mood, k: r.int(1, 1e6) });
  // one breath after the other, none longer than the rings of the desk hold
  let t = 1.4;
  while (t < t0 - 1.5) {
    const d = Math.min(t0 - 0.3 - t, r.to(2.6, 5.5));
    say(t, d);
    t += d + r.to(0.15, 0.45);
  }
  s.events.push({ inst: 'whoosh', t: Math.max(0, t0 - 0.55), d: 0.9, m: 60, v: 0.8 });
  const put = (inst, b, d, m, v) => s.events.push({ inst, t: t0 + b * beat, d: d * beat, m, v });
  for (const [b, d, m] of q.notes) q.by.forEach((inst, i) => put(inst, b, d, m - (i ? 12 : 0), 0.85));
  put(q.hit, q.notes.at(-1)[0], 0.5, 60, 0.9);
  put('bell', q.notes.at(-1)[0], 1.5, q.notes.at(-1)[2] + 12, 0.6);
  if (q.sung.length) s.events.push({ inst: 'choir', t: t0 - 0.05, d: 5 * beat, m: 69, v: 1, notes: q.sung.map(([b, d, m], i) => ({ t: b * beat + 0.05, d: d * beat * 0.95, m, v: 0.8, vowel: 'aOa'[i % 3], on: 'l' })) }); // prettier-ignore
  s.events.sort((a, b) => a.t - b.t);
  s.sec = left + 1.5;
  return { at, song: s };
}
