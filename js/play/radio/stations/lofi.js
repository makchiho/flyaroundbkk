// For the hours after midnight: four chords on an old electric piano, drums as if from a worn record, a dulcimer thinking aloud, rain in
// the needle. It comes and goes in layers and asks for nothing.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder } from '../theory.js';
import { comp, bass } from '../hands.js';
export const slot = 196;
export const names = {
  titles: [['ร้านโจ๊กตีสาม', 'Congee at Three'], ['แอร์ดังเบาๆ', 'The Air Conditioner Hums'], ['อ่านหนังสือสอบ', 'Studying for the Exam'], ['ระเบียงห้อง 604', 'Balcony of 604'], ['ชาเย็นละลายน้ำแข็ง', 'Ice Melting in Tea'], ['แมวบนกันสาด', 'Cat on the Awning'], ['รถเมล์ว่าง', 'An Empty Bus'], ['ดอยหมอกบาง', 'Thin Mist on the Hill'], ['ผ้าห่มสองผืน', 'Two Blankets']],
  bands: [['ห้องเช่าชั้นสี่', 'Fourth Floor Rental'], ['ตู้เย็นเก่า', 'Old Fridge'], ['ไฟโต๊ะ', 'Desk Lamp'], ['นอนไม่หลับ', 'Sleepless']],
}; // prettier-ignore
export function compose(seed) {
  const s = new Song({
      seed,
      bpm: 76,
      human: 0.012,
      swing: 0.6,
      grid: 0.25,
      room: { t60: 1.2, wet: 0.32, dark: 0.5 },
      pump: 0.3,
      warm: 2,
      top: 9500,
      high: 3.5,
      mid: -2,
      low: 0,
      wow: 0.45,
      wide: 1.5,
    }),
    { r } = s,
    bpm = r.int(70, 82),
    key = 60 + r.int(-5, 4),
    c = chart(
      r.pick([
        'IIm9 | V13 | IM9 | VIm9',
        'IVM9 | IIIm7 | IIm9 | IM9',
        'VIm9 | IIm9 | V13 | IM9',
        'IM9 | IIIm7 | VIm9 | IVm6',
        'IVM9 | V13 | IIIm7 | VIm9',
        'IIm9 | bII9 | IM9 | IM9',
      ]),
      key,
    ),
    five = ladder(key, SCALE.five, 64, 88),
    voiceOf = r.pick(['khim', 'ranat', 'khlui', 'guitar']),
    cells = [
      [[0.5, 0.5], [1, 0.75], [1.75, 0.75], [2.5, 1.2]],
      [[0, 1], [1.5, 0.25], [1.75, 1.2], [3.25, 0.75]],
      [[0.75, 0.25], [1, 0.5], [1.5, 0.5], [2, 1.5]],
      [[1, 0.5], [1.5, 0.25], [1.75, 0.25], [2, 1.7]],
    ], // prettier-ignore
    tail = [[[0, 0.75], [0.75, 2.2]], [[0.5, 0.5], [1, 2.5]]], // prettier-ignore
    a = tune(r, {
      chords: c,
      form: 'ab',
      scale: SCALE.five,
      key,
      lo: voiceOf === 'guitar' ? 55 : 67,
      hi: voiceOf === 'guitar' ? 74 : 86,
      cells,
      tail,
    }),
    b = tune(r, {
      chords: c,
      form: 'cd',
      scale: SCALE.five,
      key,
      lo: voiceOf === 'guitar' ? 57 : 69,
      hi: voiceOf === 'guitar' ? 77 : 89,
      cells,
      tail,
    });
  s.echo = { sec: (60 / bpm) * 0.75, back: 0.3, wet: 0.35, dark: 0.7 };
  for (const [k, g, pan, room, echo] of [['epiano', 0.42, -0.1, 0.25, 0.05], [voiceOf, 0.32, 0.25, 0.35, 0.3], ['pad', 0.16, 0, 0.4, 0], ['choir', 0.12, 0.2, 0.6, 0.2], ['crackle', 0.16, 0, 0, 0]]) s.part(k, { g, pan, room, echo }); // prettier-ignore
  for (const [k, g, pan, room] of [['sub', 0.6, 0, 0], ['thud', 0.72, 0, 0.03], ['dusty', 0.5, 0.05, 0.18], ['rim', 0.2, 0.1, 0.25], ['hat', 0.28, 0.25, 0.05], ['shaker', 0.1, -0.35, 0.05]]) s.part(k, { g, pan, room, bus: 'beat' }); // prettier-ignore
  const kick = r.pick(['x------x--x-----', 'x--o------x-----', 'x------o-xx-----']),
    ep = r.pick([[[0, 1.9, 0.7], [2.25, 1.6, 0.5]], [[0, 1.4, 0.7], [1.75, 0.6, 0.45], [2.5, 1.4, 0.55]], [[0, 3.8, 0.7], [3.5, 0.4, 0.4]]]), // prettier-ignore
    low = r.pick([[[0, 1.6, 0, 0.9], [1.75, 0.5, 0, 0.6], [2.5, 1.2, '5', 0.7]], [[0, 2.2, 0, 0.9], [2.5, 0.7, 12, 0.55], [3.5, 0.4, 'n', 0.6]]]); // prettier-ignore
  s.tempo(0, bpm);
  // which layers in which four bars: keys, drums, bass, tune, pad, voice
  const plan = [
    { keys: 1 }, { keys: 1, hats: 1, low: 1 }, { keys: 1, drums: 1, low: 1 }, { keys: 1, drums: 1, low: 1, tune: a }, { keys: 1, drums: 1, low: 1, tune: b }, { keys: 1, drums: 1, low: 1, tune: a, pad: 1 },
    { keys: 1, pad: 1, voice: 1 }, { keys: 1, hats: 1, low: 1, voice: 1, pad: 1 }, { keys: 1, drums: 1, low: 1, tune: b, pad: 1 }, { keys: 1, drums: 1, low: 1, tune: a }, { drums: 1, low: 1, tune: b }, { keys: 1, drums: 1, low: 1, pad: 1, voice: 1 },
    { keys: 1, low: 1, tune: a }, { keys: 1 },
  ]; // prettier-ignore
  plan.forEach((p, i) => {
    const bar = i * 4;
    for (let k = 0; k < 4; k++) {
      if (p.keys) comp(s, 'epiano', bar + k, c, k, ep, { lo: 52, hi: 72 });
      if (p.low) bass(s, 'sub', bar + k, c, k, low, { lo: 31 });
      if (p.drums) {
        s.beat('thud', bar + k, kick, 0.9).beat(
          'dusty',
          bar + k,
          k === 3 && r.is(0.5) ? '----x-------x..o' : '----x-------x---',
          0.8,
        );
        s.beat('hat', bar + k, r.pick(['x.o.x.o.x.o.x.o.', 'x-o.x-o-x-o.x.o-', 'x.o-x.o-x.oox.o-']), 0.7);
      }
      if (p.hats) s.beat('hat', bar + k, 'x-o-x-o-x-o-x-o-', 0.6).beat('rim', bar + k, '----x-------x---', 0.6);
      if (p.pad) comp(s, 'pad', bar + k, c, k, [[0, 3.8, 0.5]], { lo: 57, hi: 76 });
    }
    if (p.tune)
      s.play(
        voiceOf,
        bar,
        p.tune.filter(() => r.is(0.93)),
        { v: 0.8 },
      );
    if (p.voice) s.sing('choir', bar, [0, 1].map((k) => ({ b: k * 8, d: 7, m: over(c, k * 8).tones[2] - (over(c, k * 8).tones[2] > 70 ? 12 : 0), v: 0.6, line: k, last: true })), { words: ['O', 'o'] }); // prettier-ignore
  });
  const bars = plan.length * 4,
    end = s.time(bars * 4);
  // ends on whatever chord is home, with a grace note of the dulcimer
  comp(s, 'epiano', bars, chart('IM9', key), 0, [[0, 5, 0.6]], { lo: 52, hi: 72 });
  s.note(voiceOf, bars, 0.75, 1, five.find((m) => m >= key + 7 + (voiceOf === 'guitar' ? 0 : 12)) ?? key + 19, 0.5);
  for (let t = 0; t < end + 3; t += 3.9) s.events.push({ inst: 'crackle', t, d: 4, m: 60, v: 0.8, k: r.int(0, 3) });
  return s.done(bars + 1, 2.5);
}
