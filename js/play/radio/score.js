// The music under the story: when a mission asks for a mood, this writes pieces for it as long as the mood lasts, one after the other and
// each a little different, with rests between the quiet ones. And the tunes of the kitchen, the brush and the stage, where the player has
// to press in time: there every note that is asked for is played, exactly when it is due.
//   MOODS                          name -> recipe; what is not in it has no music
//   piece(mood, n)                 -> song
//   rhythm(tune, { bpm, beats: [[beat, key], ...], rounds }) -> song; four beats of counting in, then the same bars again and a little faster
//   new Score({ mood | tune, how }, rate, run, start)   .next() -> half a second, as from a station
import { hash } from '../../sound/dsp.js';
import { Player } from './mix.js';
import { Song } from './song.js';
import { SCALE, chart, over, tune, voice } from './theory.js';
import { comp, bass, fill } from './hands.js';
const CHORDS = {
  warm: ['IM9 | VIm9 | IVM9 | V7s', 'IVM9 | IM9 | IIm9 | V7s', 'IM9 | IIIm7 | IVM9 | IVm6'],
  open: ['Iadd | IVadd | VIm7 | IVadd', 'Iadd | Iadd | IVadd | V7s', 'IVadd | Iadd | V7s | VIm7'],
  bright: ['I | IV | VIm7 | V7s', 'I | V | VIm7 | IV', 'IV | V7s | I | VIm7'],
  dark: ['Im9 | bVIM7 | IVm7 | Im9', 'Im7 | IVm7 | bVIM7 | Vm7'],
  brave: ['Im7 | bVIM7 | bIII | bVII', 'Im7 | bVII | bVIM7 | bVII', 'Im7 | bIII | IVm7 | bVII'],
  drone: ['I5 | I5 | I5 | bVII', 'I5 | I5 | bVII | I5'],
  east: ['I | I | bII | I', 'I | bII | I | bII'],
};
// feel, key, beats a minute, chords, scale, who has the tune, who runs below it, and for some: drum, soft
const m = (feel, key, bpm, chords, scale, lead, run, more) => ({ feel, key, bpm, chords, scale, lead, run, ...more });
/* prettier-ignore */
export const MOODS = {
  // little happens, somebody thinks
  quiet: m('still', 62, 66, 'warm', 'five', 'khim', 'epiano'), home: m('still', 65, 72, 'warm', 'five', 'guitar', 'epiano'), dusk: m('still', 60, 64, 'warm', 'five', 'khlui', 'guitar'),
  dawn: m('still', 67, 70, 'open', 'five', 'khlui', 'khim'), garden: m('still', 64, 72, 'open', 'five', 'khim', 'guitar'), lotus: m('still', 65, 66, 'open', 'five', 'khim', 'epiano'),
  lake: m('still', 62, 66, 'open', 'five', 'khlui', 'guitar'), light: m('still', 60, 68, 'warm', 'five', 'bell', 'epiano'), stars: m('still', 58, 60, 'warm', 'five', 'bell', 'pad'),
  wonder: m('still', 63, 74, 'open', 'five', 'violin', 'khim'), krathong: m('still', 60, 70, 'open', 'five', 'ranat', 'khim'), bell: m('still', 57, 56, 'open', 'five', 'khlui', 'pad'),
  fog: m('still', 57, 58, 'dark', 'lai', 'khlui', 'epiano'), 'night-train': m('still', 57, 76, 'dark', 'lai', 'saw', 'epiano', { drum: 'rail' }), 'relay-end': m('still', 65, 72, 'warm', 'five', 'violin', 'epiano'),
  // on the way
  drive: m('move', 64, 104, 'bright', 'five', 'guitar', 'cut'), 'dawn-drive': m('move', 67, 96, 'open', 'five', 'khlui', 'guitar'), errand: m('move', 65, 108, 'bright', 'five', 'ranat', 'cut', { swing: 0.6 }),
  city: m('move', 60, 100, 'warm', 'five', 'epiano', 'cut'), market: m('move', 62, 112, 'bright', 'five', 'ranat', 'guitar', { swing: 0.6 }), river: m('move', 62, 88, 'open', 'five', 'khlui', 'guitar'),
  sea: m('move', 65, 92, 'bright', 'five', 'melodica', 'guitar'), mek: m('move', 63, 98, 'warm', 'five', 'khim', 'cut'), mountain: m('move', 65, 92, 'open', 'five', 'saw', 'khim'),
  fly: m('move', 67, 96, 'open', 'five', 'violin', 'khim'), kite: m('move', 64, 100, 'open', 'five', 'khlui', 'guitar'), kolae: m('move', 62, 94, 'east', 'east', 'violin', 'accordion', { drum: 'thap' }),
  baba: m('move', 60, 96, 'warm', 'five', 'accordion', 'guitar', { swing: 0.6 }), monkey: m('move', 64, 116, 'bright', 'five', 'ranat', 'cut', { swing: 0.62 }), 'train-pass': m('move', 60, 108, 'open', 'five', 'guitar', 'cut', { drum: 'rail' }),
  finale: m('move', 62, 104, 'open', 'five', 'violin', 'khim', { drum: 'big' }),
  // quick, now
  chase: m('push', 57, 138, 'brave', 'lai', 'lead', 'strings'), race: m('push', 62, 144, 'brave', 'lai', 'phin', 'strings'), rival: m('push', 59, 132, 'brave', 'lai', 'brass', 'cut'),
  'river-race': m('push', 60, 140, 'brave', 'lai', 'pi', 'strings', { drum: 'long' }), 'night-chase': m('push', 55, 132, 'brave', 'lai', 'synth', 'strings'), relay: m('push', 62, 136, 'brave', 'lai', 'phin', 'cut'),
  launch: m('push', 64, 140, 'brave', 'lai', 'phin', 'khaen', { drum: 'long' }), storm: m('push', 55, 126, 'brave', 'lai', 'brass', 'strings'),
  // soft shoes, dark woods
  sneak: m('tense', 57, 92, 'dark', 'lai', 'guitar', 'pad'), ghosts: m('tense', 55, 76, 'dark', 'lai', 'khlui', 'pad'), forest: m('tense', 57, 80, 'dark', 'lai', 'khlui', 'pad'),
  naga: m('tense', 52, 76, 'drone', 'lai', 'khaen', 'pad'), nang: m('tense', 57, 84, 'east', 'east', 'pi', 'pad', { drum: 'thap' }),
  // the stages of the country
  morlam: m('dance', 57, 118, 'drone', 'lai', 'phin', 'khaen', { drum: 'long' }), khaen: m('still', 57, 70, 'drone', 'lai', 'khaen', 'pad'), likay: m('dance', 60, 104, 'bright', 'five', 'ranat', 'khim', { drum: 'taphon' }),
  nora: m('dance', 62, 112, 'east', 'east', 'pi', 'accordion', { drum: 'thap' }), drums: m('dance', 60, 108, 'drone', 'lai', 'phin', 'pad', { drum: 'long' }),
};
const HIGH = new Set(['khim', 'khlui', 'ranat', 'bell', 'violin', 'pi', 'epiano']);
/* prettier-ignore */
const CELLS = {
  still: [[[0, 1.5], [1.5, 0.5], [2, 1.8]], [[0.5, 0.5], [1, 1], [2, 1.6]], [[0, 2], [2, 1], [3, 0.9]], [[1, 0.5], [1.5, 0.5], [2, 1.8]]],
  move: [[[0, 0.5], [0.5, 0.5], [1, 1], [2.5, 0.5], [3, 0.9]], [[0, 1], [1, 0.5], [1.5, 1], [2.5, 1.3]], [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]]],
  push: [[[0, 0.5], [0.75, 0.25], [1, 0.5], [2, 0.5], [2.75, 0.25], [3, 0.9]], [[0, 1.5], [1.5, 0.5], [2, 1], [3, 0.9]], [[0, 0.25], [0.25, 0.25], [0.5, 0.5], [1.5, 0.5], [2, 1.5]]],
  tense: [[[0, 0.5], [2.5, 1.4]], [[1, 2.5]], [[0.5, 0.25], [0.75, 0.25], [1, 2]]],
};
CELLS.dance = CELLS.push;
/* prettier-ignore */
const TAIL = { still: [[[0, 3]], [[0, 1], [1, 2.6]]], move: [[[0, 0.5], [0.5, 2.8]], [[0, 1], [1, 2]]], push: [[[0, 0.5], [0.5, 0.5], [1, 2.4]], [[0, 3]]], tense: [[[0, 3.5]], [[1, 2.5]]], dance: [[[0, 0.5], [0.5, 0.5], [1, 2.4]]] };
/* prettier-ignore */
const HANDS = {
  move: { shaker: 'x.o.x.o.x.o.x.oo', krap: '----x-------x---', kick: 'x-----x-x-------', conga: '--o--ox---o--ox-' },
  push: { kick: 'x---x---x---x---', snare: '----x-------x---', hat: 'x.ooxo.ox.ooxoox', tom: '----------x--xx-' },
  dance: { ching: 'x-------o-------', kick: 'x---x---x---x---', hat: '--x---x---x---x-' },
  tense: { rim: '------x-------.-' },
};
/* prettier-ignore */
const SKIN = {
  long: { long: 'x--ox-o-x--ox-oo' }, thap: { thap: 'x-ox-ox-x-oxx-o-', mong: 'x-------o-------' }, taphon: { taphon: 'x---o-x---x-o-x-', chap: '--x---x---x---x-' },
  rail: { dusty: 'o-o-----o-o-----', shaker: '.-.-.-.-.-.-.-.-' }, big: { tom: 'x-------x--x--x-', tambourine: '--x---x---x---x-' },
};
// the chord as a figure that runs up and down
function figure(s, inst, bar, c, k, { step = 0.5, lo = 55, hi = 79, v = 0.5, shape = [0, 1, 2, 3, 2, 1], ring = 1.6 }) {
  const n = Math.round(4 / step);
  let was = null;
  for (let i = 0; i < n; i++) {
    const t = voice(over(c, k * 4 + i * step).tones, was, lo, hi),
      j = shape[(i + (k % 2) * n) % shape.length];
    was = t;
    s.note(inst, bar, i * step, step * ring, t[j % t.length] + (j >= t.length ? 12 : 0), v * (i % 4 === 0 ? 1 : 0.78));
  }
}
export function piece(name, n = 0) {
  const q = MOODS[name],
    f = q.feel,
    s = new Song({
      seed: hash('score', name, n),
      bpm: q.bpm,
      swing: q.swing ?? 0.5,
      grid: 0.5,
      human: f === 'push' ? 0.004 : 0.011,
      room: { t60: f === 'still' || f === 'tense' ? 2.4 : 1.5, wet: 0.5, dark: 0.4 },
      warm: 1.2,
      mid: f === 'push' || f === 'dance' ? 1 : -1.5,
      low: f === 'push' || f === 'dance' ? -2 : -0.5,
      high: f === 'push' ? 2 : f === 'still' ? -1.5 : 0,
      wide: 1.5,
      gain: { still: 0.6, tense: 0.6, move: 0.8, push: 1, dance: 0.9 }[f],
    }),
    { r } = s,
    key = q.key + r.pick([0, 0, 2, -2]),
    c = chart(r.pick(CHORDS[q.chords]), key),
    d = chart(r.pick(CHORDS[q.chords]), key),
    scale = SCALE[q.scale],
    up = HIGH.has(q.lead) ? 12 : 0,
    line = (chords, form) =>
      tune(r, { chords, form, scale, key, lo: key - 5 + up, hi: key + 13 + up, cells: CELLS[f], tail: TAIL[f], wide: f === 'still' ? 0.8 : 1 }), // prettier-ignore
    a = line(c, 'ab'),
    b = line(d, 'cD'),
    beat = (60 / q.bpm) * 0.75;
  s.echo = { sec: beat, back: 0.32, wet: 0.35, dark: 0.6 };
  const soft = f === 'still' || f === 'tense';
  s.part(q.run, { g: q.run === 'pad' ? 0.3 : 0.26, pan: -0.3, room: 0.35, echo: soft ? 0.2 : 0.05 });
  s.part(q.lead, {
    g: { khaen: 0.24, pi: 0.24, brass: 0.26, lead: 0.24, synth: 0.26 }[q.lead] ?? 0.36,
    pan: 0.18,
    room: 0.45,
    echo: 0.25,
  });
  s.part('strings', { g: 0.24, pan: -0.1, room: 0.5 })
    .part('pad', { g: 0.26, room: 0.4 })
    .part('sub', { g: { push: 0.26, dance: 0.32, move: 0.36 }[f] ?? 0.42, room: 0, bus: 'beat' });
  for (const [k, g, pan] of [['kick', f === 'push' ? 0.42 : 0.46, 0], ['snare', 0.24, 0.05], ['hat', 0.13, 0.35], ['tom', 0.36, -0.2], ['shaker', 0.12, 0.4], ['krap', 0.16, -0.35], ['conga', 0.24, -0.3], ['ching', 0.12, 0.5], ['rim', 0.2, 0.3], ['long', 0.32, 0.1], ['thap', 0.4, 0.1], ['mong', 0.22, -0.4], ['taphon', 0.4, 0.1], ['chap', 0.14, 0.4], ['dusty', 0.24, 0.1], ['tambourine', 0.12, 0.4], ['crash', 0.18, -0.4], ['whoosh', 0.16, 0]]) s.part(k, { g, pan, room: soft ? 0.4 : 0.15, bus: 'beat' }); // prettier-ignore
  // what sounds in each four bars: run, low, hands (1 half, 2 all), tune (1 the first, 2 the second), wide: strings or pad
  /* prettier-ignore */
  const plan = {
    still: [{ run: 1 }, { run: 1, wide: 1 }, { run: 1, wide: 1, tune: 1 }, { run: 1, low: 1, wide: 1, tune: 2, other: 1 }, { wide: 1, other: 1 }, { run: 1, low: 1, wide: 1, tune: 1 }],
    move: [{ run: 1, hands: 1 }, { run: 1, low: 1, hands: 2, tune: 1 }, { run: 1, low: 1, hands: 2, tune: 1, wide: 1 }, { run: 1, low: 1, hands: 2, tune: 2, wide: 1, other: 1 }, { run: 1, hands: 1, other: 1, wide: 1 }, { run: 1, low: 1, hands: 2, tune: 1 }, { run: 1, low: 1, hands: 2, tune: 2, wide: 1, other: 1 }],
    push: [{ run: 1, low: 1, hands: 1 }, { run: 1, low: 1, hands: 2 }, { run: 1, low: 1, hands: 2, tune: 1 }, { run: 1, low: 1, hands: 2, tune: 2, wide: 1, other: 1 }, { run: 1, low: 1, hands: 1 }, { run: 1, low: 1, hands: 2, tune: 1, wide: 1 }, { run: 1, low: 1, hands: 2, tune: 2, wide: 1, other: 1 }, { low: 1, hands: 2, tune: 1 }],
    tense: [{ low: 1 }, { low: 1, hands: 2, wide: 1 }, { low: 1, hands: 2, wide: 1, tune: 1 }, { low: 1, wide: 1, other: 1 }, { low: 1, hands: 2, wide: 1, tune: 2, other: 1 }, { hands: 2, low: 1 }],
    dance: [{ run: 1, hands: 1 }, { run: 1, low: 1, hands: 2, tune: 1 }, { run: 1, low: 1, hands: 2, tune: 2, other: 1 }, { run: 1, low: 1, hands: 2, tune: 1 }, { hands: 2 }, { run: 1, low: 1, hands: 2, tune: 2, other: 1 }, { run: 1, low: 1, hands: 2, tune: 1 }],
  }[f];
  const hands = { ...HANDS[f], ...SKIN[q.drum] };
  if (q.drum === 'long' || q.drum === 'thap' || q.drum === 'taphon') delete hands.conga;
  const shape = r.pick([[0, 1, 2, 3, 2, 1], [0, 2, 1, 3], [0, 1, 2, 1, 3, 1, 2, 1], [3, 1, 2, 0]]), // prettier-ignore
    low = { still: [[0, 3.6, 0, 0.6]], move: [[0, 1.3, 0, 0.8], [1.5, 0.5, 0, 0.55], [2, 1, '5', 0.7], [3.5, 0.45, 'n', 0.5]], push: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t) => [t, 0.4, t === 3.5 ? 'n' : t === 1.5 ? 12 : 0, t % 1 ? 0.6 : 0.85]), tense: [[0, 0.5, 0, 0.75], [0.75, 0.5, 0, 0.45]], dance: [[0, 0.8, 0, 0.85], [1, 0.8, '5', 0.7], [2, 0.8, 0, 0.8], [3, 0.8, '5', 0.7]] }[f]; // prettier-ignore
  plan.forEach((p, i) => {
    const h = p.other ? d : c;
    for (let k = 0; k < 4; k++) {
      const bar = i * 4 + k;
      if (p.run) {
        if (q.run === 'pad' || q.run === 'khaen' || q.run === 'accordion')
          comp(s, q.run, bar, h, k, f === 'dance' || f === 'push' ? [[0, 0.7, 0.5], [1, 0.4, 0.4], [1.5, 0.4, 0.45], [2.5, 0.4, 0.5], [3, 0.7, 0.45]] : [[0, 3.9, 0.5]], { lo: 55, hi: 74 }); // prettier-ignore
        else if (q.run === 'cut')
          comp(s, 'cut', bar, h, k, [[0.5, 0.2, 0.5], [1, 0.3, 0.65], [1.75, 0.2, 0.4], [2.5, 0.2, 0.5], [3, 0.3, 0.65]], { lo: 58, hi: 76 }); // prettier-ignore
        else if (q.run === 'strings') figure(s, 'strings', bar, h, k, { step: 0.5, lo: 50, hi: 69, v: 0.75, shape, ring: 0.45 });
        else figure(s, q.run, bar, h, k, { shape, v: f === 'still' ? 0.42 : 0.5, lo: q.run === 'epiano' ? 52 : 57, hi: 79 });
      }
      if (p.low) bass(s, 'sub', bar, h, k, low, { lo: 31 });
      if (p.hands)
        for (const [w, pat] of Object.entries(hands))
          if (p.hands === 2 || !['kick', 'snare', 'tom'].includes(w))
            s.beat(w, bar, pat, w === 'hat' || w === 'shaker' ? 0.55 : 0.75);
      if (p.wide) comp(s, f === 'still' || f === 'tense' ? 'pad' : 'strings', bar, h, k, [[0, 3.95, 0.45]], { lo: 57, hi: 77 });
    }
    if (p.tune) s.play(q.lead, i * 4, p.tune === 2 ? b : a, { v: 0.75, legato: f === 'push' ? 0.8 : 0.95 });
    // the last bar before something new
    if (f === 'push' && p.hands === 2 && i + 1 < plan.length && i % 2) fill(s, i * 4 + 3, { beats: 2, v: 0.6, crash: false });
    if (f === 'tense' && r.is(0.6)) s.note('whoosh', i * 4 + 3, 2, 2, 60, 0.4);
  });
  const bars = plan.length * 4;
  comp(s, soft ? 'pad' : 'strings', bars, c, 0, [[0, 3.5, 0.4]], { lo: 55, hi: 74 });
  bass(s, 'sub', bars, c, 0, [[0, 2.5, 0, 0.6]], { lo: 31 });
  // where the next piece may begin: at once when it is urgent, after some breaths when not
  s.rest =
    f === 'push' || f === 'dance' ? s.time(bars * 4) : s.time(bars * 4) + (60 / q.bpm) * 4 + (soft ? r.to(7, 16) : r.to(2, 5));
  return s.done(bars, 4);
}
// who plays what is to be pressed, who beats time, on which notes the four keys lie
/* prettier-ignore */
const TUNES = {
  cook: { by: 'ranat', drum: 'krap', scale: 'five', key: 72, low: 'sub' }, paint: { by: 'khim', drum: 'rim', scale: 'five', key: 67, pad: 1 }, match: { by: 'brass', drum: 'kick', scale: 'lai', key: 60, low: 'sub', also: 'snare' },
  nora: { by: 'pi', drum: 'thap', scale: 'east', key: 62, low: 'mong' }, krathong: { by: 'ranat', drum: 'ching', scale: 'five', key: 67, pad: 1 }, khaen: { by: 'khaen', drum: 'long', scale: 'lai', key: 62 },
  flute: { by: 'khlui', drum: 'rim', scale: 'five', key: 72, pad: 1 }, drums: { by: 'long', drum: 'ching', scale: 'lai', key: 60, low: 'mong' },
};
const KEYS = { left: 0, up: 3, right: 2, use: 5 };
export function rhythm(name, { bpm = 96, beats = [], rounds = 1 } = {}) {
  const q = TUNES[name] || TUNES.cook,
    s = new Song({ seed: hash(name), bpm: 60, human: 0, room: { t60: 1.3, wet: 0.4 }, warm: 1.2, mid: -1 }),
    five = SCALE[q.scale],
    bars = Math.ceil((beats.length ? beats[beats.length - 1][0] : 0) + 1.01);
  s.part(q.by, { g: { long: 0.6, khaen: 0.32, pi: 0.34, brass: 0.36 }[q.by] ?? 0.5, room: 0.3 }).part(q.drum, {
    g: 0.34,
    pan: 0.2,
    room: 0.15,
  });
  if (q.low) s.part(q.low, { g: 0.42, room: 0 });
  if (q.also) s.part(q.also, { g: 0.24, room: 0.15 });
  s.part('pad', { g: 0.2, room: 0.4 }).part('krap', { g: 0.4, room: 0.1 });
  // one beat of this song is one second: the times are those of the mission
  let one = 60 / bpm;
  const lead = 4 * one;
  for (let i = 0; i < 4; i++) s.note('krap', 0, i * one, 0.2, 60, i ? 0.6 : 0.85);
  let at = lead;
  for (let k = 0; k < rounds; k++) {
    for (let i = 0; i < bars; i++) {
      s.note(q.drum, 0, at + i * one, 0.3, 60, i % 4 ? 0.5 : 0.75);
      if (q.low && i % 2 === 0)
        s.note(q.low, 0, at + i * one, one * 1.2, q.key - (q.low === 'sub' ? 36 : 0) + (i % 8 === 4 ? 7 : 0), 0.7);
      if (q.also && i % 2) s.note(q.also, 0, at + i * one, 0.3, 60, 0.5);
    }
    if (q.pad) for (const t of [0, 7]) s.note('pad', 0, at, bars * one, q.key - 12 + t, 0.45);
    beats.forEach(([b, key], i) => {
      const next = beats[i + 1]?.[0] ?? b + 1,
        n = (KEYS[key] ?? 0) % five.length;
      s.note(
        q.by,
        0,
        at + b * one,
        Math.min(1.2, next - b) * one * 0.9,
        q.key + five[n] + (KEYS[key] >= five.length ? 12 : 0),
        0.85,
        { edge: n % 2 },
      );
    });
    at += bars * one;
    one *= 0.93;
  }
  s.rest = Infinity;
  return s.done(0, at + 1.6);
}
export const tunes = Object.keys(TUNES);
export class Score {
  constructor({ mood, tune: t, how, from = 0 }, rate, run, start = 0) {
    Object.assign(this, { mood: MOODS[mood] ? mood : 'quiet', rate, run, start, n: from });
    this.player = new Player(rate);
    this.at = 0; // seconds at which the next piece begins
    if (t) {
      this.player.add(rhythm(t, how), 0);
      this.at = Infinity;
      this.player.desk.gain = 1;
    }
  }
  next() {
    const n = this.rate >> 1,
      time = this.player.desk.at / this.rate;
    if (time > this.at - 3) {
      const s = piece(this.mood, this.n++);
      this.player.add(s, Math.max(0, Math.round((this.at - time) * this.rate)));
      this.at += s.rest;
    }
    return { radio: this.run, n, time: this.start + time, ch: this.player.next(n), song: null };
  }
}
