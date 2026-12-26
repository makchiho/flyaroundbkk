// The city after ten: electric piano in ninths, a bass that dances in sixteenths, a snare with the room shut behind it, and a refrain that
// climbs a step the last time round.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, gaps } from '../theory.js';
import { comp, bass, fill, answer } from '../hands.js';
export const slot = 188;
export const names = {
  titles: [['ไฟเหลืองบนถนนเปียก', 'Yellow Lights, Wet Road'], ['สองทุ่มที่สยามฝั่งโน้น', 'Eight at Night Across Town'], ['ขับไปไม่มีที่หมาย', 'Driving Nowhere'], ['รถไฟฟ้าขบวนสุดท้าย', 'The Last Skytrain'], ['ดาดฟ้าชั้นสามสิบ', 'Thirtieth Floor Roof'], ['เทปม้วนเก่า', 'An Old Cassette'], ['สระว่ายน้ำตอนเที่ยงคืน', 'Midnight Pool'], ['โทรหาฉันหน่อย', 'Call Me Sometime'], ['ลมทะเลในเมือง', 'Sea Wind Downtown'], ['นีออนสีชมพู', 'Pink Neon']],
  bands: [['พัดลมเพดาน', 'Ceiling Fan'], ['โซดามะนาว', 'Lime Soda'], ['วินมอเตอร์ไซค์', 'Motorcycle Rank'], ['กันสาดสีฟ้า', 'Blue Awning']],
}; // prettier-ignore
export function compose(seed) {
  const s = new Song({
      seed,
      bpm: 108,
      human: 0.004,
      swing: 0.53,
      grid: 0.25,
      room: { t60: 1.8, wet: 0.45, dark: 0.22 },
      low: 2.5,
      mid: -3.5,
      pump: 0.16,
      warm: 1.4,
      high: 1.5,
    }),
    { r } = s,
    bpm = r.int(100, 116),
    key = 60 + r.int(-4, 3),
    V = r.pick(['IM9 | VIm9 | IIm9 | 7s', 'IM9 | IIIm7 | IVM9 | 7s', 'VIm9 | IIm9 | IIIm7 | IVM9']).replace('7s', 'V7s'),
    C = r.pick([
      'IVM7 | V7 | IIIm7 | VIm9 | IIm9 | V7s | IM9 | I9',
      'IVM9 | IIIm7 VI7 | IIm9 | V7s V7 | IVM7 | V | IIIm7 VIm9 | IIm9 V7s',
    ]),
    P = 'IIm9 | IIIm7 | IVM9 | V7s V7',
    X = r.pick(['bVIM7 | bVII | IIIm7 | VI7b9 | IIm9 | IIm9 | V7s | V7', 'IVm6 | bVII9 | IM7 | IM7 | IIm9 | II9 | V7s | V7b9']),
    who = r.pick(['woman', 'woman', 'man']),
    lo = who === 'woman' ? 59 : 49,
    lead = r.pick(['sax', 'synth', 'lead']),
    vc = [
      [[0, 0.5], [0.5, 0.5], [1, 0.75], [1.75, 0.75], [2.5, 0.5], [3, 1]],
      [[0.5, 0.5], [1, 0.5], [1.5, 0.25], [1.75, 0.75], [2.5, 1], [3.5, 0.5]],
      [[0, 0.75], [0.75, 0.75], [1.5, 1], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
    ], // prettier-ignore
    vt = [[[0, 0.75], [0.75, 0.75], [1.5, 1.6]], [[0, 0.5], [0.5, 0.75], [1.25, 1.9]]], // prettier-ignore
    cc = [
      [[0, 1.5], [1.5, 1], [2.5, 0.5], [3, 1]],
      [[0, 0.75], [0.75, 0.75], [1.5, 1.5], [3, 0.5], [3.5, 0.5]],
      [[0, 1], [1, 0.5], [1.5, 1.5], [3, 1]],
    ], // prettier-ignore
    ct = [[[0, 0.75], [0.75, 2.4]], [[0, 1.5], [1.5, 2]]], // prettier-ignore
    part = (text, form, cells, tail, up, k = key) => {
      const chords = chart(text, k),
        t = { chords, form, scale: SCALE.major, key: k, lo: lo + up, hi: lo + 17 + up, cells, tail };
      return [chords, t];
    },
    [vC, vT] = part(V, 'abac', vc, vt, 0),
    [cC, cT] = part(C, 'dedf', cc, ct, 4),
    [pC, pT] = part(P, 'gh', vc, cc, 2),
    [xC, xT] = part(X, 'iJ', cc, ct, 3),
    verse = tune(r, vT),
    chorus = tune(r, cT),
    pre = tune(r, pT),
    hook = tune(r, { ...cT, lo: 67, hi: 86, form: 'kl', cells: [...vc, ...cc] });
  s.echo = { sec: (60 / bpm) * 0.75, back: 0.32, wet: 0.4, dark: 0.45 };
  s.along = { woman: 'khlui', man: 'melodica' };
  s.part('khlui', { g: 0.2, room: 0.4, echo: 0.1 }).part('melodica', { g: 0.18, room: 0.4, echo: 0.1 });
  s.part(who, { g: 0.54, room: 0.34, echo: 0.2, bus: 'voice' }).part('choir', { g: 0.26, room: 0.5, echo: 0.15, bus: 'voice' });
  for (const [k, g, pan, room, echo] of [['epiano', 0.33, -0.15, 0.2, 0.05], ['strings', 0.16, 0.1, 0.4, 0], ['brass', 0.24, 0.3, 0.3, 0], ['cut', 0.21, 0.55, 0.12, 0.12], [lead, 0.33, 0, 0.35, 0.3], ['pad', 0.13, 0, 0.4, 0], ['bell', 0.13, -0.5, 0.4, 0.2]]) s.part(k, { g, pan, room, echo }); // prettier-ignore
  for (const [k, g, pan, room] of [['slap', 0.7, 0, 0], ['kick', 0.8, 0, 0.03], ['gated', 0.36, 0, 0.15], ['clap', 0.13, 0.1, 0.25], ['hat', 0.17, 0.3, 0.03], ['open', 0.14, 0.3, 0.05], ['crash', 0.2, -0.35, 0.2], ['tom', 0.42, 0.1, 0.3], ['shaker', 0.1, -0.5, 0.05], ['tambourine', 0.12, -0.5, 0.1]]) s.part(k, { g, pan, room, bus: 'beat' }); // prettier-ignore

  const kicks = r.pick(['x-----x-x-----x-', 'x--x----x-x-----', 'x-----xx--x-----']),
    riff = r.pick([
      [[0, 0.4, 0, 0.95], [0.75, 0.2, 12, 0.6, { pop: 1 }], [1.5, 0.4, 0, 0.75], [2, 0.2, 12, 0.7, { pop: 1 }], [2.5, 0.4, 0, 0.85], [3.25, 0.2, 7, 0.6], [3.5, 0.4, 'n', 0.7]],
      [[0, 0.7, 0, 0.95], [1, 0.2, 0, 0.5], [1.25, 0.2, 12, 0.7, { pop: 1 }], [1.75, 0.6, 0, 0.8], [2.5, 0.3, 10, 0.65], [2.75, 0.2, 12, 0.7, { pop: 1 }], [3.25, 0.6, 'n', 0.75]],
      [[0, 0.45, 0, 0.95], [0.5, 0.2, 0, 0.55], [1, 0.45, 12, 0.7, { pop: 1 }], [1.75, 0.7, 0, 0.8], [2.75, 0.2, '5', 0.6], [3, 0.45, 12, 0.7, { pop: 1 }], [3.5, 0.45, 'n', 0.7]],
    ]), // prettier-ignore
    ep = r.pick([[[0, 1.4, 0.75], [1.75, 0.6, 0.6], [2.5, 1.3, 0.65]], [[0, 0.7, 0.75], [0.75, 0.6, 0.6], [1.75, 1.2, 0.65], [3.25, 0.6, 0.55]], [[0.5, 0.9, 0.65], [1.5, 0.9, 0.7], [2.75, 1.1, 0.65]]]), // prettier-ignore
    scratch = [[0.5, 0.12, 0.5], [0.75, 0.2, 0.8, { up: 1 }], [1.5, 0.12, 0.5], [1.75, 0.2, 0.8, { up: 1 }], [2.5, 0.12, 0.5], [2.75, 0.2, 0.85, { up: 1 }], [3.25, 0.12, 0.45], [3.5, 0.2, 0.7]]; // prettier-ignore
  const band = (bar, c, k, size) => {
    s.beat('kick', bar, kicks, 0.9).beat('gated', bar, '----x-------x---', 0.85);
    s.beat('hat', bar, size > 1 ? 'x.o.x.o.x.o.x.oo' : 'x-o-x-o-x-o-x-o-', 0.75);
    if (size > 1)
      s.beat('open', bar, '--------------x-', 0.7)
        .beat('clap', bar, '----x-------x---', 0.8)
        .beat('tambourine', bar, '--x---x---x---x-', 0.7);
    else s.beat('shaker', bar, 'o.x.o.x.o.x.o.x.', 0.6);
    bass(s, 'slap', bar, c, k, riff);
    // two chords in a bar are struck where they change
    const two = c.filter((q) => q.bar === k).length > 1;
    comp(
      s,
      'epiano',
      bar,
      c,
      k,
      two
        ? [
            [0, 1.8, 0.75],
            [2, 1.8, 0.7],
          ]
        : ep,
      { lo: 53, hi: 72 },
    );
    comp(s, 'cut', bar, c, k, scratch, { lo: 57, hi: 75, one: true, v: size > 1 ? 1 : 0.7 });
  };
  const hold = (bar, c, inst, v, lo2, hi2) =>
    c.forEach((q) => comp(s, inst, bar + q.bar, c, q.bar, [[q.beat, q.len * 0.97, v]], { lo: lo2, hi: hi2 }));
  let bar = 0;
  const go = (c, n, size) => {
    for (let k = 0; k < n; k++) band(bar + k, c, k % c.bars, size);
  };
  // the tune before the singer: over the refrain, half as long
  const intro = (n) => {
    go(cC, n, 2);
    hold(bar, cC, 'strings', 0.55, 60, 79);
    for (let k = 0; k < n; k += 4)
      s.play(
        lead,
        bar + k,
        hook.map((q) => ({ ...q, m: q.m })),
        { v: 0.95 },
      );
    fill(s, bar + n - 1, { snare: 'gated' });
    bar += n;
  };
  const sing = (n) => {
    go(vC, 8, 1);
    if (n > 1) (hold(bar, vC, 'pad', 0.5, 57, 74), hold(bar + 4, vC, 'pad', 0.5, 57, 74));
    s.sing(who, bar, verse, { v: 0.92 });
    answer(s, 'bell', bar, gaps(verse, 32, 1.5), vC, ladder(key, SCALE.five, 72, 91), { v: 0.6, chance: 0.6 });
    bar += 8;
    go(pC, 4, 1);
    hold(bar, pC, 'strings', 0.6, 60, 79);
    s.sing(who, bar, pre);
    fill(s, bar + 3, { snare: 'gated', beats: r.pick([1, 2]) });
    bar += 4;
  };
  const refrain = (up = 0) => {
    const c = up ? chart(C, key + up) : cC,
      t = chorus.map((n) => ({ ...n, m: n.m + up })),
      L = ladder(key + up, SCALE.major, 50, 84);
    go(c, 8, 2);
    hold(bar, c, 'strings', 0.7, 62, 81);
    s.sing(who, bar, t, { v: 1.05 });
    s.sing(
      'choir',
      bar,
      s.second(t, L, (b) => over(c, b), 2).map((n) => ({ ...n, m: n.m + (who === 'man' ? 12 : 0) })),
      { words: ['a', 'O', 'a', 'o'] },
    );
    for (const k of [1, 3, 5])
      comp(
        s,
        'brass',
        bar + k,
        c,
        k,
        [
          [2.5, 0.2, 0.8],
          [3, 0.2, 0.7],
          [3.5, 0.45, 0.95],
        ],
        { lo: 60, hi: 77 },
      );
    fill(s, bar + 7, { snare: 'gated', beats: r.pick([1, 2, 2]) });
    bar += 8;
  };
  s.tempo(0, bpm);
  intro(8);
  sing(1);
  refrain();
  intro(4);
  sing(2);
  refrain();
  // the middle: the drums thin out, other chords, and a solo that leads back
  for (let k = 0; k < 8; k++) {
    if (k < 4) {
      s.beat('kick', bar + k, 'x-------x-------', 0.8).beat('hat', bar + k, 'x-o-x-o-x-o-x-o-', 0.6);
      bass(s, 'slap', bar + k, xC, k, [[0, 3.6, 0, 0.8]]);
      comp(s, 'epiano', bar + k, xC, k, [[0, 3.8, 0.7]], { lo: 55, hi: 74 });
    } else band(bar + k, xC, k, 2);
  }
  hold(bar, xC, 'pad', 0.8, 57, 76);
  s.play(lead, bar, tune(r, { ...xT, lo: 64, hi: 88, cells: [...vc, ...cc], tail: ct, wide: 1.2 }), { v: 1 });
  s.play(
    lead,
    bar + 4,
    tune(r, { ...xT, chords: chart(X.split('|').slice(4).join('|'), key), form: 'mN', lo: 66, hi: 90, cells: vc, tail: ct }),
    { v: 1 },
  );
  fill(s, bar + 7, { snare: 'gated', beats: 4 });
  bar += 8;
  refrain();
  const lift = r.pick([1, 2]);
  refrain(lift);
  // out on the first chord
  const last = chart('IM9', key + lift);
  comp(s, 'epiano', bar, last, 0, [[0, 6, 0.8]], { lo: 55, hi: 74 });
  comp(s, 'strings', bar, last, 0, [[0, 6, 0.6]], { lo: 62, hi: 81 });
  bass(s, 'slap', bar, last, 0, [[0, 5, 0, 0.9]]);
  s.note(lead, bar, 0.5, 0.5, key + lift + 14, 0.8)
    .note(lead, bar, 1, 0.5, key + lift + 16, 0.8)
    .note(lead, bar, 1.5, 4, key + lift + 19, 0.85);
  return s.done(bar + 2, 2.5);
}
