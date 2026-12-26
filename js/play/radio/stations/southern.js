// The deep south. Two kinds of music in turn: the nora, where a pair of goblet drums talks, the oboe goes round without a breath and the
// gongs count; and the rong ngeng of the coast, a violin that dances over frame drums and a big gong, in three against two.
import { Song } from '../song.js';
import { SCALE, chart, over, tune, ladder, run, closest, gaps } from '../theory.js';
import { comp, answer } from '../hands.js';
export const slot = 200;
export const names = {
  titles: [['เทริดเงาจันทร์', 'Headdress in Moonlight'], ['ทับคู่หน้าโรง', 'Twin Drums Before the Hall'], ['ชายหาดยามแห่', 'Procession on the Shore'], ['เรือกอและออกเล', 'Painted Boats Put Out'], ['ลมมรสุม', 'Monsoon Wind'], ['เต้นรำใต้ต้นสน', 'Dance Beneath the Casuarinas'], ['ลูกปัดร้อยสี', 'Beads of a Hundred Colours'], ['คืนงานวัดใต้', 'Temple Fair in the South']],
  bands: [['คณะทับทอง', 'The Golden Thap'], ['วงชายเล', 'The Shore People'], ['คณะลูกปัดแก้ว', 'Glass Bead Troupe'], ['วงใบสน', 'The Casuarina Band']],
}; // prettier-ignore
export const compose = (seed, n = seed) => (n % 2 ? dance(seed) : nora(seed));
function nora(seed) {
  const s = new Song({
      seed,
      bpm: 112,
      human: 0.007,
      room: { t60: 1.3, wet: 0.45, dark: 0.35 },
      warm: 1.4,
      high: 0.5,
      duck: 0.1,
    }),
    { r } = s,
    key = 64 + r.int(-2, 3),
    scale = [0, 12 / 7, 24 / 7, 7, 60 / 7],
    c = chart('5 | 5'.replace(/5/g, 'I5'), key),
    L = ladder(key, scale, 60, 86);
  for (const [k, g, pan, room] of [['pi', 0.3, 0.12, 0.45], ['thap', 0.42, -0.25, 0.2], ['long', 0.5, 0.2, 0.25], ['mong', 0.3, 0.45, 0.4], ['ching', 0.16, -0.45, 0.3], ['chap', 0.16, -0.45, 0.2], ['krap', 0.15, 0.6, 0.2], ['chab', 0.13, 0.35, 0.3], ['man', 0.55, 0, 0.4], ['choir', 0.3, 0.1, 0.5]]) s.part(k, { g, pan, room, bus: k === 'man' ? 'voice' : k === 'pi' || k === 'choir' ? 'music' : 'beat' }); // prettier-ignore
  const T = {
      // thap: 0 deep, 1 ringing edge, 2 shut hand
      walk: ['0-1-0-11', '0-1-02-1', '0-1-0-11', '01-10-11'],
      run: ['0-110-11', '01101011', '0-110-11', '01101111'],
      stop: ['0-------', '2-2-0---'],
    },
    drums = (bar, k, kind = 'walk', gongs = true) => {
      const p = T[kind][k % T[kind].length];
      for (let i = 0; i < 8; i++)
        if (p[i] !== '-')
          s.note('thap', bar, i / 2, 0.4, 60 + (i % 4 > 1 ? 1.5 : -0.5), 0.6 + 0.3 * (i % 4 === 0) + 0.1 * r(), {
            tone: +p[i],
            pan: i % 3 ? -0.35 : -0.05,
          });
      if (gongs) {
        // the pair of gongs in their box: high, high, low
        s.note('mong', bar, 0, 1, 67, 0.55).note('mong', bar, 1, 1, 67, 0.45).note('mong', bar, 2, 2, 60, 0.75);
        for (let i = 0; i < 4; i++) s.note(i % 2 ? 'chap' : 'ching', bar, i, 1, 60, 0.7);
        if (kind === 'run') s.beat('krap', bar, 'x-xxx-xx', 0.6);
      }
      if (k % 4 === 0 || kind === 'run') s.note('long', bar, 0, 1, 60, 0.85);
      if (kind === 'run') s.note('long', bar, 2.5, 0.5, 60, 0.6, { edge: 1 }).note('long', bar, 3, 1, 60, 0.7);
    };
  // the oboe never breathes: one line, in eighths and long bent tones, home every fourth bar
  let mouth = key + 12;
  const pipe = (bar, bars, v = 0.8) => {
    for (let k = 0; k < bars; k++) {
      const goal = closest(L, k % 4 === 3 ? key + 12 : key + r.pick([7, 12, 12 + 24 / 7, 19, 7]));
      if (k % 4 === 3 || r.is(0.25)) {
        const up = L[Math.min(L.length - 1, L.indexOf(goal) + 1)];
        s.note('pi', bar + k, 0, 0.5, up, v * 0.9).note('pi', bar + k, 0.5, 3.45, goal, v, { from: 1.7 });
      } else run(r, L, mouth, goal, 8).forEach((m, i, a) => s.note('pi', bar + k, i / 2, 0.52, m, v * (i % 2 ? 0.8 : 0.95), { from: i && a[i - 1] !== m ? Math.sign(a[i - 1] - m) * 0.8 : 0, vib: 0 })); // prettier-ignore
      mouth = goal;
    }
  };
  // the drums talk: one asks, the others answer
  const talk = (bar, n) => {
    for (let k = 0; k < n; k++) {
      if (k % 2 === 0) {
        const q = r.pick(['0-1-1-11', '0110-11-', '01111-1-', '0-01-011']);
        for (let i = 0; i < 8; i++)
          if (q[i] !== '-') s.note('thap', bar + k, i / 2, 0.4, 61.5, 0.85, { tone: +q[i], pan: -0.45 });
      } else {
        for (const [b, e, v] of [[0, 0, 1], [0.75, 1, 0.6], [1, 1, 0.8], [1.5, 0, 0.9], [2.5, 1, 0.7], [3, 0, 1]]) s.note('long', bar + k, b, 0.5, 60, v * 0.9, { edge: e, pan: 0.25 }); // prettier-ignore
        s.note('chab', bar + k, 3, 1, 60, 0.7);
      }
    }
  };
  const call = tune(r, { chords: c, form: 'ab', scale, key: key - 12, lo: key - 14, hi: key + 5, span: 1, cells: [[[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.7]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1.7]]] }), // prettier-ignore
    reply = call.map((n) => ({ ...n, m: n.m + 12 }));
  let bar = 0;
  s.tempo(0, 96);
  talk(0, 4);
  bar = 4;
  s.tempo(4, r.int(102, 110), 1);
  const part = (n, f) => {
    f(bar, n);
    bar += n;
  };
  part(8, (b, n) => (Array.from({ length: n }, (_, k) => drums(b + k, k)), pipe(b, n)));
  const sing = (b, n) => {
    for (let k = 0; k < n; k++) drums(b + k, k, 'walk');
    for (let k = 0; k < n; k += 4) {
      s.sing('man', b + k, call, { turn: 0.5 });
      s.sing('choir', b + k + 2, reply, { words: ['o', 'a', 'o', 'e'] });
      s.note('pi', b + k + 1, 3, 1, key + 12, 0.45, { from: -1.7 }).note('pi', b + k + 3, 2.5, 1.5, key + 12, 0.5, { from: 1.7 });
    }
  };
  part(16, sing);
  s.tempo(bar, r.int(120, 128), 2);
  part(16, (b, n) => (Array.from({ length: n }, (_, k) => drums(b + k, k, k % 8 > 3 ? 'run' : 'walk')), pipe(b, n, 0.9)));
  part(8, talk);
  part(8, sing);
  s.tempo(bar, r.int(140, 150), 4);
  part(20, (b, n) => (Array.from({ length: n }, (_, k) => drums(b + k, k, 'run')), pipe(b, n, 0.95)));
  part(4, talk);
  part(8, (b, n) => (Array.from({ length: n }, (_, k) => drums(b + k, k, 'run')), pipe(b, n)));
  // three strokes and a gong
  for (const [b, v] of [[0, 0.8], [1, 0.9], [2, 1]]) s.note('long', bar, b, 1, 60, v).note('thap', bar, b, 0.5, 60, v, { tone: 0 }).note('chab', bar, b, 1, 60, v * 0.8); // prettier-ignore
  s.note('mong', bar, 2, 3, 58, 1)
    .note('pi', bar, 0, 2, key + 12 + 24 / 7, 0.8)
    .note('pi', bar, 2, 4, key + 12, 0.85, { from: 1.7 });
  return s.done(bar + 2, 1.5);
}
function dance(seed) {
  const s = new Song({ seed, bpm: 116, human: 0.008, room: { t60: 1.5, wet: 0.45, dark: 0.3 }, warm: 1.35, high: 0.5 }),
    { r } = s,
    east = r.is(0.45),
    key = 62 + r.int(-3, 3),
    scale = east ? SCALE.east : SCALE.major,
    A = chart(east ? 'I | I | bII | I' : r.pick(['I | IV | V | I', 'I | V | V | I', 'I | I | V | I']), key),
    B = chart(east ? 'IVm | IVm | bII | I' : 'IV | I | V | I', key),
    third = 1 / 3,
    // quarter notes and triplets against each other
    cells = [
      [[0, 0.667], [0.667, 0.333], [1, 0.667], [1.667, 0.333], [2, 1], [3, 0.667], [3.667, 0.333]],
      [[0, 0.333], [0.333, 0.333], [0.667, 0.333], [1, 1], [2, 0.667], [2.667, 0.333], [3, 1]],
      [[0, 0.667], [0.667, 0.667], [1.333, 0.667], [2, 0.667], [2.667, 0.333], [3, 0.667], [3.667, 0.333]],
      [[0, 1], [1, 0.333], [1.333, 0.333], [1.667, 0.333], [2, 1], [3, 1]],
    ], // prettier-ignore
    tail = [[[0, 0.667], [0.667, 0.333], [1, 0.667], [1.667, 0.333], [2, 1.7]], [[0, 0.333], [0.333, 0.333], [0.667, 0.333], [1, 1], [2, 1.7]]], // prettier-ignore
    a = tune(r, { chords: A, form: 'abac', scale, key, lo: 62, hi: 84, cells, tail }),
    b = tune(r, { chords: B, form: 'DeDc', scale, key, lo: 66, hi: 88, cells, tail }),
    L = ladder(key, scale, 60, 86);
  for (const [k, g, pan, room] of [['violin', 0.36, -0.15, 0.4], ['accordion', 0.24, 0.35, 0.25], ['guitar', 0.24, 0.5, 0.2], ['rammana', 0.42, -0.3, 0.2], ['mong', 0.4, 0.15, 0.4], ['bass', 0.42, 0, 0], ['tambourine', 0.14, 0.5, 0.2], ['man', 0.55, 0, 0.35], ['krap', 0.1, -0.6, 0.2]]) s.part(k, { g, pan, room, echo: k === 'violin' ? 0.1 : 0, bus: k === 'man' ? 'voice' : /rammana|mong|bass|tamb|krap/.test(k) ? 'beat' : 'music' }); // prettier-ignore
  const floor = (bar, c, k, full) => {
    for (const [q, tone, v] of [[0, 0, 0.95], [third * 2, 1, 0.55], [1, 1, 0.8], [1 + third * 2, 1, 0.5], [2, 0, 0.8], [2 + third * 2, 0, 0.6], [3, 1, 0.85], [3 + third, 1, 0.45], [3 + third * 2, 1, 0.55]]) if (full || q % 1 === 0) s.note('rammana', bar, q, 0.4, 60, v, { tone }); // prettier-ignore
    if (full) for (const q of [0, 1.5, 2, 3]) s.note('tambourine', bar, q, 0.3, 60, 0.6);
    if (k % 2 === 0) s.note('mong', bar, 0, 3, 57, 0.8);
    const q = over(c, k * 4),
      root = q.root - 24 + (q.root > key + 6 ? -12 : 0) + 12;
    s.note('bass', bar, 0, 1.3, root - 12, 0.85)
      .note('bass', bar, 2, 0.6, root - 5, 0.7)
      .note('bass', bar, 3, 0.8, root - 12, 0.7);
    comp(
      s,
      'guitar',
      bar,
      c,
      k,
      [
        [1, 0.5, 0.7],
        [1.667, 0.3, 0.5],
        [3, 0.5, 0.7],
        [3.667, 0.3, 0.5],
      ],
      { lo: 55, hi: 72 },
    );
  };
  let bar = 0;
  const round = (t, c, inst, more) => {
    for (let k = 0; k < 8; k++) floor(bar + k, c, k % 4, true);
    // the bow slides into the long notes and turns round the short ones
    const orn = t.flatMap((n) => (inst === 'violin' && n.d >= 0.9 && r.is(0.5) ? [{ ...n, d: 0.16 }, { ...n, b: n.b + 0.16, d: 0.17, m: closest(L, n.m + 1.6) }, { ...n, b: n.b + 0.333, d: n.d - 0.333 }] : [n])); // prettier-ignore
    if (inst === 'man') {
      s.sing(
        'man',
        bar,
        t.map((n) => ({ ...n, m: n.m - 12 })),
        { turn: 0.4 },
      );
      answer(s, 'violin', bar, gaps(t, 32, 1.2), c, L, { v: 0.7, step: third, chance: 0.8 });
    } else s.play(inst, bar, orn, { v: 1 });
    if (more) comp(s, 'accordion', bar, c, 0, [], {}), Array.from({ length: 8 }, (_, k) => comp(s, 'accordion', bar + k, c, k % 4, [[0, 1.9, 0.5], [2, 1.9, 0.45]], { lo: 57, hi: 74 })); // prettier-ignore
    bar += 8;
  };
  s.tempo(0, r.int(112, 122));
  // the violin alone, slowly, then the drums pick it up
  run(r, L, key + 7, key, 12).forEach((m, i) => s.note('violin', 0, i * third, third, m, 0.7));
  s.note('violin', 1, 0, 3, key, 0.8, { from: -0.8 });
  for (const q of [2, 2.667, 3, 3.333, 3.667]) s.note('rammana', 1, q, 0.3, 60, 0.6 + q * 0.08, { tone: q > 2.5 ? 1 : 0 });
  bar = 2;
  round(a, A, 'violin');
  round(b, B, 'violin', true);
  round(a, A, 'man', true);
  round(b, B, 'man', true);
  round(a, A, 'accordion');
  round(b, B, 'violin', true);
  round(a, A, 'man', true);
  round(b, B, 'man', true);
  s.tempo(bar, 132, 2);
  round(a, A, 'violin', true);
  round(b, B, 'violin', true);
  round(a, A, 'violin', true);
  for (const [b, m] of [[0, 7], [third * 2, 4], [1, 2 - (east ? 1 : 0)], [2, 0]]) s.note('violin', bar, b, b === 2 ? 2 : 0.4, key + m, 0.9).note('rammana', bar, b, 0.4, 60, 0.9, { tone: b === 2 ? 0 : 1 }); // prettier-ignore
  s.note('mong', bar, 2, 3, 57, 1);
  comp(s, 'accordion', bar, chart('I', key), 0, [[2, 2, 0.7]], { lo: 57, hi: 74 });
  return s.done(bar + 2, 1.5);
}
