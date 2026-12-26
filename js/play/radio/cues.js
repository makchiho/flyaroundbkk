// Small musical signs of the game, a few seconds each, played by the band of the radio.
//   cue('province', region) the colours of the region one enters; 'mission', 'won', 'failed', 'stamp'  -> { ch: [left, right], gain }
import { loudness, peak } from '../../sound/dsp.js';
import { Player } from './mix.js';
import { Song } from './song.js';
import { SCALE, ladder } from './theory.js';
const REGION = {
  // who plays, on which scale, over which drum
  north: { by: ['khim', 'saw'], scale: SCALE.five, key: 65, hit: 'mong' },
  isan: { by: ['phin', 'khaen'], scale: SCALE.lai, key: 69, hit: 'long' },
  central: { by: ['ranat', 'khong'], scale: SCALE.thai, key: 67, hit: 'taphon' },
  east: { by: ['guitar', 'khlui'], scale: SCALE.five, key: 67, hit: 'mong' },
  west: { by: ['khlui', 'khim'], scale: SCALE.five, key: 64, hit: 'mong' },
  south: { by: ['pi', 'violin'], scale: SCALE.major, key: 62, hit: 'thap' },
};
/* prettier-ignore */
const CUES = {
  // a rising line that opens, the second instrument an octave below, a gong
  province(s, q) {
    const L = ladder(q.key, q.scale, q.key - 1, q.key + 25), five = q.scale.length;
    s.bpm = 92; s.speeds = [[0, 92]];
    for (const [b, d, i, v] of [[0, 0.5, 0, 0.6], [0.5, 0.5, 2, 0.65], [1, 0.5, 3, 0.7], [1.5, 1, five === 7 ? 4 : 4, 0.75], [2.5, 0.5, 3, 0.65], [3, 3, five, 0.8]]) {
      s.note(q.by[0], 0, b, d, L[i], v);
      if (b >= 1) s.note(q.by[1], 0, b, d, L[i] - 12 + (q.by[1] === 'khlui' ? 24 : 0), v * 0.7);
    }
    s.note(q.hit, 0, 0, 1, 60, 0.5).note(q.hit, 0, 3, 1, 60, 0.8).note('ching', 0, 3, 2, 60, 0.4);
    s.note('strings', 0, 1, 5, L[0] - 12, 0.4).note('strings', 0, 1, 5, L[0] - 5, 0.35);
    return 1.8;
  },
  mission(s) {
    s.speeds = [[0, 120]];
    for (const [b, m] of [[0, 57], [0.75, 57], [1, 60], [1.5, 62], [2, 64]]) s.note('guitar', 0, b, b === 2 ? 2 : 0.5, m, 0.8).note('sub', 0, b, b === 2 ? 1.5 : 0.4, m - 24, 0.7);
    s.note('kick', 0, 0, 1, 60, 0.8).note('kick', 0, 2, 1, 60, 0.9).note('krap', 0, 1, 1, 60, 0.6).note('strings', 0, 2, 2, 64, 0.5).note('strings', 0, 2, 2, 69, 0.45);
    return 1.4;
  },
  won(s) {
    s.speeds = [[0, 126]];
    for (const [b, d, m] of [[0, 0.4, 67], [0.5, 0.4, 72], [1, 0.4, 74], [1.5, 0.9, 76], [2.5, 0.4, 74], [3, 3, 79]]) s.note('ranat', 0, b, d, m, 0.75).note('brass', 0, b, d, m - 12, 0.6);
    [60, 64, 67, 72].forEach((m) => s.note('strings', 0, 3, 3, m, 0.5));
    for (let i = 0; i < 8; i++) s.note('ranat', 0, 3 + i * 0.125, 0.12, 79 + (i % 2 ? 5 : 0), 0.5);
    s.note('snare', 0, 2.5, 0.25, 60, 0.5).note('snare', 0, 2.75, 0.25, 60, 0.6).note('kick', 0, 3, 1, 60, 0.9).note('crash', 0, 3, 3, 60, 0.6).note('mong', 0, 3, 2, 60, 0.6);
    return 1.7;
  },
  failed(s) {
    s.speeds = [[0, 84]];
    for (const [b, d, m] of [[0, 0.7, 64], [0.75, 0.7, 62], [1.5, 0.7, 60], [2.25, 2.5, 57]]) s.note('saw', 0, b, d, m, 0.65).note('epiano', 0, b, d, m - 12, 0.5);
    s.note('taphon', 0, 2.25, 1, 60, 0.6);
    return 1.4;
  },
  stamp(s) {
    s.speeds = [[0, 120]];
    s.note('ranat', 0, 0, 0.3, 79, 0.6).note('ranat', 0, 0.25, 0.3, 84, 0.65).note('ching', 0, 0.5, 1, 60, 0.5).note('bell', 0, 0.5, 1.5, 91, 0.45);
    return 1;
  },
};
const AT = { province: -25, mission: -24, won: -22.5, failed: -26, stamp: -27 }; // LUFS
export function cue(name, region, sr) {
  const q = REGION[region] || REGION.central,
    s = new Song({ seed: 5, bpm: 100, human: 0.004, room: { t60: 1.8, wet: 0.5, dark: 0.3 }, warm: 1.1, high: -3 });
  for (const k of [
    'ranat',
    'khong',
    'khim',
    'saw',
    'khaen',
    'phin',
    'guitar',
    'khlui',
    'pi',
    'violin',
    'epiano',
    'brass',
    'bell',
  ])
    s.part(k, { g: 0.4, room: 0.5, pan: k === q.by[1] ? 0.25 : -0.1 });
  s.part('strings', { g: 0.2, room: 0.6 });
  for (const k of ['ching', 'mong', 'long', 'taphon', 'thap', 'kick', 'snare', 'crash', 'krap', 'sub'])
    s.part(k, { g: 0.32, room: 0.4 });
  const tail = (CUES[name] || CUES.stamp)(s, q);
  const last = Math.max(...s.events.map((e) => e.t + e.d));
  s.done(0, last + tail);
  const p = new Player(sr);
  p.add(s, 0);
  // the hand on the level has no business in something so short
  p.desk.gain = 1;
  const ch = p.next(Math.ceil(s.sec * sr));
  const n = ch[0].length,
    f = Math.min(n, sr * 0.6);
  for (const d of ch) for (let i = 0; i < f; i++) d[n - 1 - i] *= (i / f) ** 1.5;
  // all equally loud, and softer than the radio: a sign, no fanfare
  const g = Math.min(10 ** ((AT[name] ?? -25) / 20 - loudness(ch, sr) / 20), 0.45 / peak(...ch));
  return { ch, gain: g };
}
