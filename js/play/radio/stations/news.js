// News and roads, on the minute: pips, a fanfare of the station, two voices that take turns over a pulse, somebody on the telephone from
// a road that does not move, the weather with a little bell. Not a word of it means anything; one knows at once what it is.
import { Song } from '../song.js';
import { chart } from '../theory.js';
import { comp, bass } from '../hands.js';
export const slot = 120;
export const names = {
  titles: [['ข่าวต้นชั่วโมง', 'Headlines'], ['จราจรยามนี้', 'The Roads Right Now'], ['พยากรณ์อากาศ', 'The Weather'], ['สายด่วนผู้ฟัง', 'Listeners on the Line'], ['ราคาพืชผลวันนี้', 'Crop Prices Today']],
  bands: [['ทีมข่าวทันทาง', 'The Newsroom']],
}; // prettier-ignore
export const talk = () => null; // the whole slot is talk
export function compose(seed) {
  const s = new Song({
      seed,
      bpm: 120,
      human: 0.002,
      room: { t60: 0.8, wet: 0.3, dark: 0.3 },
      echo: { sec: 0.25, back: 0.2, wet: 0.3, dark: 0.5 },
      warm: 1.4,
      high: 1,
      duck: 0.45,
    }),
    { r } = s,
    key = 57 + r.int(-2, 2),
    c = chart('Im | bVI | bVII | Im', key);
  for (const [k, g, pan, room, echo] of [['pip', 0.24, 0, 0, 0], ['talk', 0.58, 0, 0.03, 0], ['brass', 0.34, 0.15, 0.35, 0.1], ['strings', 0.2, -0.1, 0.4, 0], ['bell', 0.2, 0.3, 0.4, 0.3], ['epiano', 0.18, -0.3, 0.2, 0.1], ['synth', 0.08, 0.35, 0.2, 0.3], ['whoosh', 0.14, 0, 0.3, 0]]) s.part(k, { g, pan, room, echo, bus: k === 'talk' ? 'voice' : 'music' }); // prettier-ignore
  for (const [k, g, pan] of [['sub', 0.55, 0], ['kick', 0.4, 0], ['boom', 0.5, 0], ['hat', 0.08, 0.3], ['rim', 0.1, -0.3], ['crash', 0.2, -0.3], ['snare', 0.28, 0]]) s.part(k, { g, pan, room: 0.15, bus: 'beat' }); // prettier-ignore
  const at = (inst, t, d, m = 60, v = 0.8, more) => s.events.push({ inst, t, d, m, v, ...more }),
    bar = (t) => t / 2; // two seconds each
  // five short, one long
  for (let i = 0; i < 6; i++) at('pip', i, i === 5 ? 0.55 : 0.1, 60, 0.7);
  // the sign: three bars
  const sign = (b, short) => {
    comp(
      s,
      'brass',
      b,
      c,
      0,
      [
        [0, 0.4, 0.95],
        [0.75, 0.2, 0.8],
        [1, 0.4, 0.9],
        [2, 0.4, 0.85],
        [2.5, 1.3, 1],
      ],
      { lo: 57, hi: 74 },
    );
    if (!short)
      comp(
        s,
        'brass',
        b + 1,
        c,
        1,
        [
          [0, 0.9, 0.9],
          [1, 0.9, 0.9],
          [2, 1.8, 1],
        ],
        { lo: 57, hi: 76 },
      );
    const e = short ? b + 1 : b + 2;
    comp(s, 'brass', e, chart('I', key), 0, [[0, 2.5, 1]], { lo: 57, hi: 76 });
    comp(s, 'strings', b, c, 0, [[0, short ? 4 : 8, 0.7]], { lo: 60, hi: 79 });
    [12, 16, 19, 24].forEach((m, i) => s.note('bell', e, i * 0.25, 1, key + 12 + m, 0.8));
    s.note('boom', b, 0, 1, 60, 1)
      .note('crash', e, 0, 3, 60, 0.8)
      .note('boom', e, 0, 1, 60, 1)
      .beat('snare', b, 'x--xx---x-x-xxxx', 0.6);
  };
  sign(3);
  // the pulse under the voices: a tick, a low string, now and then a chord
  const bed = (t0, t1, lively) => {
    for (let b = Math.ceil(bar(t0)); b < bar(t1); b++) {
      s.beat('hat', b, 'x-o-x-o-x-o-x-o-', 0.5);
      bass(s, 'sub', b, c, (b >> 1) % 4, [
        [0, 0.3, 0, 0.7],
        [0.5, 0.3, 0, 0.5],
        [1, 0.3, 0, 0.6],
        [1.5, 0.3, 0, 0.5],
        [2, 0.3, 0, 0.6],
        [2.5, 0.3, 12, 0.5],
        [3, 0.3, 0, 0.6],
        [3.5, 0.3, 7, 0.5],
      ]);
      if (lively)
        (s.beat('kick', b, 'x-------x-------', 0.6).beat('rim', b, '----x--x----x-x-', 0.5),
          comp(
            s,
            'epiano',
            b,
            c,
            (b >> 1) % 4,
            [
              [0, 0.4, 0.5],
              [1.5, 0.4, 0.5],
            ],
            { lo: 57, hi: 74 },
          ));
      else if (b % 2 === 0) comp(s, 'strings', b, c, (b >> 1) % 4, [[0, 7.6, 0.3]], { lo: 57, hi: 74 });
    }
  };
  const say = (t0, t1, who, mood, more) => {
    let t = t0;
    while (t < t1 - 1.4) {
      const d = Math.min(t1 - t, r.to(3, 6));
      at('talk', t, d, 0, 1, { notes: [], who, mood, k: r.int(1, 1e6), ...more });
      t += d + r.to(0.12, 0.4);
    }
  };
  const sting = (t) => {
    s.note('bell', bar(t), 0, 1, key + 24, 0.8)
      .note('bell', bar(t), 0.25, 1, key + 31, 0.8)
      .note('boom', bar(t), 0, 1, 60, 0.7);
    at('whoosh', t - 0.5, 0.9);
  };
  const [one, two] = r.shuffle(['woman', 'man']);
  bed(12, 50, false);
  say(12.4, 24.5, one, 0.55);
  sting(26);
  say(26.8, 37.5, two, 0.5);
  sting(38);
  say(38.8, 49.5, one, 0.55);
  // the roads
  sign(25, true);
  bed(54, 86, true);
  say(54.4, 60.5, two, 0.8, { pace: 1.1 });
  say(61, 69, 'man', 0.9, { phone: 1, pace: 1.15 });
  say(69.6, 72, two, 0.8, { pace: 1.1 });
  say(72.4, 80, r.pick(['woman', 'man']), 0.7, { phone: 1, pace: 1.05 });
  say(80.5, 85.5, two, 0.8, { pace: 1.1 });
  // the weather: softer, a bell for every region
  for (let i = 0; i < 6; i++) s.note('bell', 44 + i * 2, 0, 1.5, key + 24 + [0, 7, 3, 10, 5, 12][i], 0.6);
  bed(88, 112, false);
  say(88.6, 111, one, 0.35);
  sign(56, true);
  s.events.sort((a, b) => a.t - b.t);
  s.sec = 120;
  return s;
}
