// The bars on the beach: drum and bass in the middle of the beat, guitar and organ on the other side of it, a melodica in an echo that has
// no end. Nobody hurries.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, gaps } from '../theory.js';
import { comp, bass, answer } from '../hands.js';
export const slot = 240;
export const names = {
  titles: [['เปลญวนใต้ต้นมะพร้าว', 'Hammock Under the Palms'], ['ไม่มีรองเท้า', 'No Shoes'], ['เรือหางยาวเที่ยวเย็น', 'Evening Longtail'], ['เกลือบนผิว', 'Salt on the Skin'], ['พรุ่งนี้ค่อยว่ากัน', 'Tomorrow Will Do'], ['น้ำขึ้นเดือนเพ็ญ', 'Full Moon Tide'], ['มอเตอร์ไซค์ริมหาด', 'Scooter by the Beach'], ['ฝนมาแล้วก็ไป', 'Rain Comes and Goes'], ['ปูลมวิ่ง', 'Ghost Crabs Running']],
  bands: [['วงกะลา', 'The Coconut Shells'], ['ทรายสะท้อน', 'Echo Sand'], ['วงเปลือกหอย', 'The Cowries'], ['คลื่นใหญ่ซาวด์', 'Big Swell Sound']],
}; // prettier-ignore
export function compose(seed) {
  const s = new Song({
      seed,
      bpm: 74,
      human: 0.009,
      swing: 0.57,
      grid: 0.25,
      room: { t60: 1.5, wet: 0.4, dark: 0.4 },
      warm: 1.5,
      high: 2.5,
      low: -0.5,
      mid: 0,
    }),
    { r } = s,
    bpm = r.int(72, 80),
    minor = r.is(0.5),
    key = (minor ? 57 : 60) + r.int(-3, 2),
    scale = minor ? SCALE.lai : SCALE.five,
    A = chart(
      minor
        ? r.pick(['Im | IVm | Im | bVII', 'Im | bVII | Im | bVII', 'Im | Im | IVm | Vm'])
        : r.pick(['I | IV | I | IV', 'I | V | VIm | IV', 'I | IIm | I | IIm']),
      key,
    ),
    B = chart(minor ? 'bVI | bVII | Im | Im' : r.pick(['IV | V | I | VIm', 'IIm | IIIm | IV | V']), key),
    lo = 48,
    cells = [
      [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1.2], [3.5, 0.5]],
      [[0, 0.5], [0.5, 0.5], [1, 1], [2.5, 0.5], [3, 0.75]],
      [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.75], [2.5, 0.5], [3, 1]],
    ], // prettier-ignore
    tail = [[[0, 0.5], [0.5, 0.5], [1, 1.8]], [[0.5, 0.5], [1, 0.5], [1.5, 1.4]]], // prettier-ignore
    verse = tune(r, { chords: A, form: 'abac', scale, key, lo, hi: lo + 15, cells, tail }),
    chorus = tune(r, { chords: B, form: 'dede', scale, key, lo: lo + 3, hi: lo + 18, cells, tail }),
    L = ladder(key, scale, 62, 82);
  s.echo = { sec: (60 / bpm) * 0.75, back: 0.56, wet: 0.5, dark: 0.55 };
  s.along = { man: 'melodica' };
  s.part('man', { g: 0.58, room: 0.25, echo: 0.22, bus: 'voice' }).part('choir', { g: 0.3, room: 0.45, echo: 0.2, bus: 'voice' });
  for (const [k, g, pan, room, echo] of [['cut', 0.4, 0.35, 0.12, 0.1], ['organ', 0.2, -0.35, 0.1, 0], ['melodica', 0.3, 0.1, 0.3, 0.55], ['epiano', 0.18, -0.2, 0.2, 0], ['lead', 0.2, 0.3, 0.2, 0.4]]) s.part(k, { g, pan, room, echo }); // prettier-ignore
  for (const [k, g, pan, room, echo] of [['sub', 0.72, 0, 0, 0], ['kick', 0.66, 0, 0.04, 0], ['rim', 0.34, 0.05, 0.3, 0.12], ['snare', 0.28, 0, 0.3, 0.2], ['hat', 0.15, 0.3, 0.04, 0], ['open', 0.12, 0.3, 0.05, 0], ['tom', 0.42, -0.1, 0.2, 0.15], ['conga', 0.24, -0.5, 0.15, 0], ['shaker', 0.1, 0.6, 0.05, 0], ['timbale', 0.24, -0.3, 0.3, 0.4], ['cowbell', 0.1, 0.5, 0.2, 0.3]]) s.part(k, { g, pan, room, echo, bus: 'beat' }); // prettier-ignore
  // the bass sings a riff of its own over the chords
  const riff = r.pick([
      [[[0, 0.7, 0, 0.95], [1, 0.45, 0, 0.7], [1.5, 0.45, 7, 0.8], [2, 0.9, 5, 0.8], [3, 0.45, 0, 0.7]], [[0, 0.7, 0, 0.95], [1.5, 0.45, -5, 0.8], [2, 0.45, -2, 0.75], [2.5, 1, 0, 0.8]]],
      [[[0.5, 0.45, 0, 0.85], [1, 0.45, 0, 0.7], [1.5, 0.9, 7, 0.85], [2.5, 0.45, 5, 0.7], [3, 0.8, 0, 0.8]], [[0, 0.45, 0, 0.9], [0.5, 0.45, 0, 0.6], [1, 0.9, 7, 0.8], [2.5, 0.45, 0, 0.7], [3, 0.45, -2, 0.75], [3.5, 0.4, -5, 0.7]]],
      [[[0, 1.4, 0, 0.95], [1.75, 0.2, 0, 0.55], [2, 0.7, 7, 0.8], [3, 0.7, 5, 0.75]], [[0, 0.7, 0, 0.9], [0.75, 0.2, 0, 0.55], [1, 0.7, 7, 0.8], [2, 1.5, 0, 0.8]]],
    ]), // prettier-ignore
    steppers = r.is(0.3);
  const band = (bar, c, k, { skank = 1, org = 1, drums = 1, low = 1, out = 0 } = {}) => {
    const e = out ? {} : undefined;
    if (drums) {
      s.beat('kick', bar, steppers ? 'x---x---x---x---' : '--------x-------', 0.95).beat(
        'rim',
        bar,
        r.is(0.2) ? '--------x-----o.' : '--------x-------',
        0.9,
      );
      s.beat('hat', bar, k % 4 === 3 ? 'o.x.o.x.o.x.o.--' : 'o.x.o.x.o.x.o.x.', 0.75).beat(
        'open',
        bar,
        k % 4 === 3 ? '--------------x-' : '----------------',
        0.8,
      );
      for (const [q, m, v] of [
        [1.5, 63, 0.6],
        [1.75, 63, 0.5],
        [3.25, 58, 0.6],
        [3.5, 58, 0.7],
      ])
        if (r.is(0.75)) s.note('conga', bar, q, 0.4, m, v);
    }
    // both of the 'and's: the guitar short, the organ in bubbles round it
    if (skank)
      (comp(
        s,
        'cut',
        bar,
        c,
        k,
        [
          [1, 0.2, 0.9, e],
          [3, 0.2, 0.95, e],
        ],
        { lo: 57, hi: 74, one: true },
      ),
        r.is(0.3) && comp(s, 'cut', bar, c, k, [[3.5, 0.12, 0.5]], { lo: 57, hi: 74, one: true }));
    if (org) comp(s, 'organ', bar, c, k, [[0.5, 0.22, 0.6, { kind: 'bubble' }], [1, 0.3, 0.9, { kind: 'bubble' }], [1.5, 0.22, 0.6, { kind: 'bubble' }], [2.5, 0.22, 0.6, { kind: 'bubble' }], [3, 0.3, 0.9, { kind: 'bubble' }], [3.5, 0.22, 0.6, { kind: 'bubble' }]], { lo: 57, hi: 73 }); // prettier-ignore
    if (low) bass(s, 'sub', bar, c, k, riff[k % 2], { lo: 32 });
  };
  // toms down the stairs, into the next line
  const roll = (bar) => {
    const k = r.int(0, 2);
    if (k === 0)
      for (const [b, m] of [
        [2.5, 68],
        [2.75, 68],
        [3, 64],
        [3.25, 64],
        [3.5, 58],
      ])
        s.note('tom', bar, b, 0.25, m, 0.8);
    else if (k === 1) for (const b of [3, 3.33, 3.67]) s.note('timbale', bar, b, 0.3, 60, 0.7);
    else s.note('snare', bar, 3.5, 0.25, 60, 0.8).note('snare', bar, 3.75, 0.25, 60, 0.9);
  };
  let bar = 0;
  s.tempo(0, bpm);
  const eight = (c, how, f) => {
      for (let k = 0; k < 8; k++) band(bar + k, c, k % c.bars, how(k));
      f?.();
      roll(bar + 7);
      bar += 8;
    },
    sing = (n) =>
      eight(A, (k) => ({ org: n > 1 || k > 3 }), () => {
        s.sing('man', bar, verse, { v: 0.95 });
        answer(s, 'melodica', bar, gaps(verse, 32, 1.6), A, L, { v: 0.7, step: 0.5, chance: 0.6 });
      }), // prettier-ignore
    refrain = () =>
      eight(B, () => ({}), () => {
        s.sing('man', bar, chorus);
        const two = s.second(chorus, ladder(key, scale, 40, 84), (b) => over(B, b), -2);
        s.sing('choir', bar, two.map((n) => ({ ...n, m: n.m + (n.m < 57 ? 12 : 0) })), { words: ['o', 'a', 'o', 'O'] });
      }); // prettier-ignore
  // a roll and in: bass and drums, then the others one by one
  for (const [b, m] of [
    [3, 66],
    [3.25, 66],
    [3.5, 62],
    [3.75, 58],
  ])
    s.note('tom', 0, b, 0.25, m, 0.85);
  bar = 1;
  for (let k = 0; k < 4; k++) band(bar + k, A, k, { skank: k > 1, org: 0 });
  s.play('melodica', bar, tune(r, { chords: A, form: 'xy', scale, key, lo: 64, hi: 81, cells, tail }), { v: 0.9 });
  bar += 4;
  sing(1);
  refrain();
  sing(2);
  refrain();
  // dub: now this one drops out, now that one, and what was last struck goes on in the echo
  const plan = r.shuffle([{ skank: 0, org: 0 }, { low: 0 }, { drums: 0, org: 0 }, { low: 0, org: 0 }]);
  eight(A, (k) => (k % 2 ? {} : plan[k >> 1]), () => {
    for (let k = 1; k < 8; k += 2) comp(s, 'melodica', bar + k, A, k % A.bars, [[1, 0.25, 0.9]], { lo: 60, hi: 76 });
    s.play('melodica', bar + 1, tune(r, { chords: A, form: 'zyz', scale, key, lo: 62, hi: 82, cells, tail }), { v: 0.85 });
    s.note('timbale', bar + 2, 0, 0.3, 62, 0.9).note('timbale', bar + 6, 0, 0.3, 57, 0.9).note('snare', bar + 4, 2, 0.3, 60, 0.9);
  }); // prettier-ignore
  refrain();
  sing(2);
  refrain();
  // the last chord on the third beat, and the echo carries it out to sea
  comp(s, 'cut', bar, A, 0, [[0, 0.3, 1]], { lo: 57, hi: 74, one: true });
  comp(s, 'organ', bar, A, 0, [[0, 3, 0.7]], { lo: 57, hi: 73 });
  comp(s, 'melodica', bar, A, 0, [[0.5, 0.3, 0.9]], { lo: 62, hi: 78 });
  bass(s, 'sub', bar, A, 0, [[0, 3, 0, 0.9]], { lo: 32 });
  s.note('kick', bar, 0, 0.5, 60, 1).note('timbale', bar, 2, 0.3, 60, 0.8);
  return s.done(bar + 1, 3.5);
}
