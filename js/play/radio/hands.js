// What players do with their hands in many kinds of music: comping, bass lines, fills, turnarounds. s: a Song, c: a chart of chords.
import { over, voice, ladder, run, closest } from './theory.js';
/** chords in a rhythm [[beat, length, loudness, more]]; one: the whole chord is a single event with `also` (khaen, damped guitar) */
export function comp(s, inst, bar, c, cbar, rhythm, { lo = 55, hi = 74, one = false, v = 1 } = {}) {
  const hands = (s.hands ??= {}),
    h = (hands[inst] ??= {});
  for (const [b, len, loud, more] of rhythm) {
    const q = over(c, cbar * s.beats + b, s.beats);
    if (h.name !== q.name || h.root !== q.root)
      Object.assign(h, { name: q.name, root: q.root, tones: voice(q.tones, h.tones, lo, hi) });
    if (one) s.note(inst, bar, b, len, h.tones[0], loud * v, { also: h.tones.slice(1).map((t) => t - h.tones[0]), ...more });
    else
      h.tones.forEach((m, i) =>
        s.note(inst, bar, b + (i * 0.004 * s.bpm) / 60, len, m, loud * v * (i === h.tones.length - 1 ? 1 : 0.85), more),
      );
  }
}
/** a bass bar: [[beat, length, what, loudness, more]]; what: semitones over the root, 'n' = a half step below the next root, '5' the fifth below or above */
export function bass(s, inst, bar, c, cbar, line, { lo = 33, v = 1 } = {}) {
  const low = (m) => {
    while (m >= lo + 12) m -= 12;
    while (m < lo) m += 12;
    return m;
  };
  for (const [b, len, what, loud = 0.8, more] of line) {
    const q = over(c, cbar * s.beats + b, s.beats),
      root = low(q.root);
    let m = root + (typeof what === 'number' ? what : 0);
    if (what === 'n') {
      const n = low(over(c, (cbar * s.beats + q.beat + q.len + 0.01) % (c.bars * s.beats), s.beats).root);
      m = n + (n > root ? -1 : 1);
    } else if (what === '5') m = root + (root + 7 > lo + 14 ? -5 : 7);
    s.note(inst, bar, b, len, m, loud * v, more);
  }
}
/** a fill of the drums in the last beats of a bar, never quite the same */
export function fill(s, bar, { snare = 'snare', beats = 2, toms = true, crash = true, v = 0.85 } = {}) {
  const r = s.r,
    from = s.beats - beats,
    n = beats * 4,
    kind = r.int(0, 3);
  for (let i = 0; i < n; i++) {
    const q = i / n,
      loud = v * (0.6 + 0.45 * q),
      b = from + i / 4;
    if (kind === 0) s.note(toms && q > 0.35 ? 'tom' : snare, bar, b, 0.25, 67 - 12 * q, loud);
    else if (kind === 1) (i % 4 !== 1 || q > 0.6) && s.note(snare, bar, b, 0.25, 60, loud);
    else if (kind === 2) i % 3 !== 1 && s.note(toms && i % 6 > 2 ? 'tom' : snare, bar, b, 0.25, 65 - 9 * q, loud);
    else i % 2 === 0 && s.note(toms ? 'tom' : snare, bar, b, 0.5, 66 - 10 * q, loud);
  }
  if (crash) s.note('crash', bar + 1, 0, 2, 60, 0.75).note('kick', bar + 1, 0, 0.5, 60, 0.9);
}
/** quick runs through a scale in the silences of a singer: spaces from theory.gaps */
export function answer(s, inst, bar, spaces, c, L, { v = 0.7, step = 0.25, chance = 1, more } = {}) {
  const r = s.r;
  let from = L[Math.floor(L.length / 2)];
  for (const [b, len] of spaces) {
    if (!r.is(chance)) continue;
    const n = Math.min(8, Math.floor((len - 0.25) / step / 4) * 4);
    if (n < 4) continue;
    const t = over(c, b + len - 0.01, s.beats).tones,
      goal = closest(L, closest(L, from) + r.int(-3, 3) * 2),
      home = L.filter((m) => t.some((x) => Math.abs((((m - x) % 12) + 12) % 12) < 0.3)),
      notes = run(r, L, from, home.length ? closest(home, goal) : goal, n),
      at = b + len - n * step - (len - n * step > 0.5 ? 0.5 : 0);
    notes.forEach((m, i) =>
      s.note(inst, bar, at + i * step, i === n - 1 ? step * 2.5 : step * 0.95, m, v * (i % 2 ? 0.8 : 1), more),
    );
    from = notes[n - 1];
  }
}
export { ladder };
