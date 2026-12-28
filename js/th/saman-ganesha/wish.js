// The mice that carry wishes: one covers a mouth with one hand and whispers. The mouse listens, and then, if nobody else is looking, it nods.
const { sin, hypot, max, min, PI } = Math;
const ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
// x, z, turn, size, which side the free ear is on; where one stands for it: [x, z]
export const MICE = [
  { x: -8.6, z: 3.4, turn: 14, s: 1.45, to: [-7.45, 4.15] },
  { x: 8.6, z: 3.4, turn: -14, s: 1.45, to: [9.75, 4.0] },
];
const UP = 0.42,
  TIME = 4.2; // height of the plinth, seconds of a whisper // prettier-ignore
const LINES = [
  ['He nodded. Statues do not nod.', 'มันพยักหน้า รูปปั้นที่ไหนพยักหน้าได้'],
  ['Told. Now it is his problem.', 'ฝากแล้ว ที่เหลือเป็นเรื่องของท่าน'],
  ['He wants a sweet for that one.', 'ข้อนี้มันขอขนมเพิ่ม'],
  ['Not the lottery again, says his face.', 'หน้ามันบอกว่า หวยอีกแล้วเหรอ'],
];
const gesture = ({ ACTS }, { turn }, { BONE }, { grip }) => {
  ACTS.whisper ??= {
    time: TIME,
    do(m, p, t) {
      const w = ss(0, 0.6, t) * (1 - ss(TIME - 0.6, TIME, t)), B = m.c.of(p, 'chest'), r = m.rest[BONE.chest]; // prettier-ignore
      const at = (x, y, z) => turn(B.r, [x - r[0], y - r[1], z - r[2]]).map((q, i) => q + B.p[i]), way = (x, y, z) => turn(B.r, [x, y, z]); // prettier-ignore
      m.face = [-0.1 * w + 0.02 * sin(t * 5), 0];
      m.squint = 0.4 * w;
      // the right hand is a wall beside the mouth, the left one reaches for the ear of the mouse
      m.c.reach(p, 'R', at(-0.075, 1.47, 0.19), {
        pole: way(-1.2, -0.7, 0),
        palm: way(0.95, 0, -0.3),
        along: way(0.1, 0.95, 0.3),
        w,
      });
      m.c.reach(p, 'L', at(0.13, 1.5, 0.36), { pole: way(1, -0.9, 0), palm: way(-0.6, 0, 0.8), along: way(-0.2, 0.9, 0.35), w });
      for (const s of ['L', 'R']) grip(p, s, [0.15, 0.12, 0.1, 0.12, 0.16], { oppose: 0.1, w });
    },
  };
};
export function wish(P, mouse) {
  const S = { t: -1, who: 0, n: 0 };
  MICE.forEach((M, i) => {
    P.moves(
      'mouse ' + i,
      { at: [M.x, UP + 0.07, M.z], far: 260 },
      (g) => g.push().size(M.s) && mouse(g, i ? 0xc8bcae : 0xa89c94) && g.pop(),
      (o) => {
        // prettier-ignore
        const on = S.who === i && S.t >= 0, a = (M.turn * PI) / 180, bow = on ? 0.09 * ss(0.4, 1.2, S.t) * (1 - ss(TIME, TIME + 0.7, S.t)) : 0; // prettier-ignore
        const k = S.t - TIME - 1,
          nod = on && k > 0 && k < 1.7 ? 0.11 * sin((k / 0.85) * PI) ** 2 : 0;
        o.rotation.set(nod, a, -bow, 'YXZ');
        o.position.set(M.x, UP + 0.07, M.z);
      },
    );
  });
  P.part('plinths', { near: 60, close: 0 }, (g) => {
    for (const M of MICE)
      g.at(M.x, 0.06, M.z, M.turn, 1, (g) => {
        g.ink('paint', 0xc85a80, { age: 0.25 }).box(0, 0, 0, 1.5, UP, 1.35);
        g.ink('gold', 0xe0a838, { age: 0.2 }).box(0, UP - 0.06, 0, 1.56, 0.07, 1.41, { under: true });
        // a step for those who are smaller than a wish needs
        g.ink('paint', 0xf2e6d2, { age: 0.35 }).box(1.15, 0, 0.35, 0.78, 0.2, 0.8);
        if (g.fine)
          g.at(0, 0.2, 0.7, 0, 1, (g) =>
            P.sign(g, ['กระซิบบอกหนู', 'TELL THE MOUSE'], 1.05, 0.3, { back: 0xf8f0e0, ink: 0x8a1c40, frame: false }),
          );
      });
  });
  P.here(async (Q) => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    let play, mods;
    try {
      const [p, acts, maths, rig, limbs, m] = await Promise.all([import('../../play/index.js'), import('../../play/hero/acts.js'), import('../../play/hero/maths.js'), import('../../play/hero/rig.js'), import('../../play/hero/limbs.js'), import('../../mods.js')]); // prettier-ignore
      ({ play } = p);
      ({ mods } = m);
      gesture(acts, maths, rig, limbs);
    } catch (e) {
      return console.error('mouse', e.message);
    }
    if (Q.state === 'gone') return;
    play.use('saman mouse', (me) => {
      if (Q.state === 'gone') return (play.use('saman mouse', null), null);
      if (S.t >= 0 || Math.abs(me.y - Q.y0) > 1.6) return null;
      let best = 0, d = 99; // prettier-ignore
      MICE.forEach(({ to }, i) => { const [x, z] = Q.toScene(...to), q = hypot(x - me.x, z - me.z); q < d && ((d = q), (best = i)); }); // prettier-ignore
      if (d > 3.4) return null;
      return { id: 'mouse', d: d * 0.3, en: 'Whisper a wish to the mouse', th: 'กระซิบบอกหนู', go: () => { S.t = 0; S.who = best; play.act('whisper', TIME); mods.sound?.cue?.('flute', { bpm: 60, rounds: 1, beats: [[TIME + 1, 'up'], [TIME + 1.8, 'right']] }); } }; // prettier-ignore
    });
    Q.tick((dt) => {
      if (S.t < 0) return;
      const was = S.t;
      S.t += dt;
      if (was < TIME + 2.4 && S.t >= TIME + 2.4) { const [en, th] = LINES[S.n++ % LINES.length]; play.tell('say', { who: null, name: null, en, th, secs: 2.8, mood: 'soft', you: true }); } // prettier-ignore
      if (S.t > TIME + 6) S.t = -1;
    });
  });
}
