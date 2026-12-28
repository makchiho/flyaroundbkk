// The flute of the poem: whoever hears it falls asleep. A few people sit in the sand before the rocks; one plays, their heads sink, and after a
// while they wake up again and do not know what happened. Everything here runs in the page only; the tune is the one of js/play/radio/score.js.
import { country, guests } from '../andaman-life.js';
const { sin, hypot, max, min, atan2, floor, PI } = Math;
const ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
const PLAY = 15,
  NAP = 21; // seconds: how long one plays, and after how many the first wakes // prettier-ignore
const TUNE = { bpm: 72, rounds: 1, beats: [[0, 'left'], [2, 'up'], [3, 'right'], [4, 'up'], [6, 'left'], [7, 'right'], [8, 'use'], [10, 'up'], [11, 'right'], [12, 'left']] }; // prettier-ignore
// where they sit: x, z, who, a letter that chooses the face
export const HEAR = [[-1.6, -4.6, 'a'], [-2.8, -4.4, 'b'], [-4.6, -3.6, 'c'], [-6.0, -4.9, 'd'], [-3.7, -6.4, 'e'], [2.6, -6.8, 'f'], [1.5, -7.6, 'g']]; // prettier-ignore
const WAKE = [['Did I just sleep?', 'เมื่อกี้หลับไปเหรอ'], ['I was only resting my eyes.', 'แค่พักสายตาเฉย ๆ'], ['Not that song again!', 'เพลงนี้อีกแล้วเหรอ'], ['What day is it?', 'วันนี้วันอะไรนะ']]; // prettier-ignore

// what a story asks for: the player goes on playing; they fall asleep, and stay so
export const told = { play: false, sleep: false };
// ---- how they sit, listen and drop off: two gestures for js/th/folk/acts.js ----
let known = null;
const learn = () =>
  (known ??= Promise.all([import('../folk/acts.js'), import('../folk/pose.js')]).then(([{ ACTS, FIXED }, { AT, mix, slow }]) => {
    const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
    const sit = (P, k, lean, side) => {
      to(P, 'hip', k, 0, 0.13, -0.1);
      to(P, 'pel', k, -0.1, 0, 0);
      to(P, 'chest', k, lean, 0, side);
      to(P, 'footL', k, -0.1, 0.07, 0.2, -0.5, 0.9);
      to(P, 'footR', k, 0.1, 0.07, 0.3, -0.5, 0.9);
      to(P, 'knee', k, 0.95, 0.95);
      for (const [s, m] of [
        ['L', 1],
        ['R', -1],
      ]) {
        // prettier-ignore
        P[AT['want' + s]] = k;
        to(P, 'hand' + s, 1, 0.13 * m, -0.4, 0.24);
        to(P, 'dir' + s, 1, -0.45 * m, -0.25, 0.85);
        to(P, 'palm' + s, 1, 0, -0.95, 0.2);
        to(P, 'out' + s, 1, 0.35);
        to(P, 'grip' + s, k, 0.2, 0.3, 0.3, 0.3, 0.3);
      }
    };
    ACTS['samet hear'] = (P, k, t, w) => {
      sit(P, k, 0.14, 0.03 * slow(t * 0.5 + w.seed * 9));
      to(P, 'head', k, -0.12, 0.05 * slow(t * 0.3 + w.seed * 5), 0.06 * slow(t * 0.6 + w.seed * 7));
      to(P, 'face', k, 0.35, 0, 0, 0);
    };
    // the head nods twice, and stays down; breath goes slowly
    ACTS['samet doze'] = (P, k, t, w) => {
      const s = w.seed < 0.5 ? 1 : -1, nod = 0.45 * ss(0.6, 1.4, t) * (1 - ss(1.5, 1.8, t)) + ss(2.4, 4, t), b = 0.02 * sin(t * 1.3 + w.seed * 6); // prettier-ignore
      sit(P, k, 0.14 + 0.36 * nod + b, 0.16 * s * nod);
      to(P, 'head', k, 0.1 + 0.62 * nod, 0.1 * s * nod, 0.3 * s * nod);
      to(P, 'face', k, 0.05, 0, 0, max(0.3, nod));
    };
    for (const name of ['samet hear', 'samet doze']) FIXED.add(name);
  }));

// ---- how one holds it: a gesture for js/play/hero/acts.js, whose table is open ----
const gesture = ({ ACTS }, { turn }, { BONE }, { grip }) => {
  const on = (m, p, bone) => {
    const B = m.c.of(p, bone), r = m.rest[BONE[bone]]; // prettier-ignore
    return {
      at: (x, y, z) => turn(B.r, [x - r[0], y - r[1], z - r[2]]).map((q, i) => q + B.p[i]),
      way: (x, y, z) => turn(B.r, [x, y, z]),
    };
  };
  ACTS.flute ??= {
    time: PLAY,
    loops: true,
    do(m, p, t) {
      const w = ss(0, 0.7, t), c = on(m, p, 'chest'); // prettier-ignore
      m.face = [0.05 * sin(t * 1.1), 0.1 * w];
      m.squint = 0.7 * w;
      for (const [s, q, y, z] of [
        ['L', 1, 1.405, 0.235],
        ['R', -1, 1.335, 0.33],
      ]) {
        // prettier-ignore
        m.c.reach(p, s, c.at(0.045 * q, y, z), { pole: c.way(1.1 * q, -0.8, 0), palm: c.way(-0.75 * q, 0.35, -0.45), along: c.way(-0.6 * q, 0.55, 0.45), w }); // prettier-ignore
        const f = (i) => 0.42 + 0.14 * max(0, sin(t * 6.3 + i * 2.1 + (q > 0 ? 0 : 3)));
        grip(p, s, [0.4, f(0), f(1), f(2), f(3)], { oppose: 0.55, w });
      }
    },
  };
};
const pipe = (g) =>
  g.ink('teak', 0x5a3a22, { age: 0.3 }).tube([[0, 0, -0.03, 0.003], [0, 0, 0, 0.0095], [0, 0, 0.05, 0.0105], [0, 0, 0.19, 0.014], [0, 0, 0.33, 0.0115], [0, 0, 0.4, 0.016], [0, 0, 0.405, 0.011]], g.fine ? 14 : 7, { smooth: 2 }); // prettier-ignore

export function spell(P) {
  const S = { t: -1, folk: [], deep: false, page: null };
  let frame = null;
  P.moves('flute', { at: [3.5, 0.5, -2.5], far: 40, cast: false }, pipe, (o) => {
    const { page: G } = S;
    if (!G || G.body.act !== 'flute' || (!told.play && (S.t < 0.45 || S.t > PLAY - 0.3))) return void o.position.set(0, -60, 0);
    const { eyes, head, handL, handR } = G.hero.points;
    if (!eyes || !handL || !handR) return void o.position.set(0, -60, 0);
    const [ox, oz] = frame.toScene(0, 0), [ax, az] = frame.toScene(1, 0), [bx, bz] = frame.toScene(0, 1); // prettier-ignore
    const here = ([x, y, z]) => [
      (x - ox) * (ax - ox) + (z - oz) * (az - oz),
      y - frame.y0,
      (x - ox) * (bx - ox) + (z - oz) * (bz - oz),
    ];
    const e = here(eyes), h = here(head), L = here(handL), R = here(handR), f = [e[0] - h[0], e[2] - h[2]], n = hypot(...f) || 1; // prettier-ignore
    const m = [e[0] + (0.022 * f[0]) / n, e[1] - 0.072, e[2] + (0.022 * f[1]) / n], d = [0, 1, 2].map((i) => (L[i] + R[i]) / 2 - m[i]), l = hypot(...d); // prettier-ignore
    o.position.set(...m);
    o.rotation.set(-Math.asin(d[1] / l), atan2(d[0], d[2]), 0, 'YXZ');
  });
  guests(P, [-1, -5], [6.5, 23.5], (folk, say) => {
    learn().then(() => S.folk.forEach((q) => q.act?.(S.deep ? 'samet doze' : 'samet hear')));
    S.folk = HEAR.map(([x, z, k]) => say({ id: 'samet hears ' + k, ...country(P, x, P.ground(x, z), z, (atan2(-0.4 - x, 2.8 - z) * 180) / PI), role: 'beach', act: null })); // prettier-ignore
  });
  P.here(async (Q) => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    try {
      const [{ play }, { body }, hero, acts, maths, rig, limbs, { mods }] = await Promise.all([import('../../play/index.js'), import('../../play/walk.js'), import('../../play/hero/index.js'), import('../../play/hero/acts.js'), import('../../play/hero/maths.js'), import('../../play/hero/rig.js'), import('../../play/hero/limbs.js'), import('../../mods.js')]); // prettier-ignore
      gesture(acts, maths, rig, limbs);
      frame = Q;
      S.page = { play, body, hero, mods };
    } catch (e) {
      return console.error('flute', e.message);
    }
    if (Q.state === 'gone') return;
    const { play, mods } = S.page;
    const go = () => {
      S.t = 0;
      S.deep = false;
      play.act('flute', PLAY);
      mods.sound?.cue?.('flute', TUNE);
    };
    play.use('samet flute', (me) => {
      if (Q.state === 'gone') return (play.use('samet flute', null), null);
      if (S.t >= 0 || told.play || told.sleep || Math.abs(me.y - Q.y0 - 1) > 2.5) return null;
      const [x, z] = Q.toScene(3.5, -2.5), d = hypot(x - me.x, z - me.z); // prettier-ignore
      return d > 7 ? null : { id: 'flute', d: d * 0.25, en: 'Play the flute', th: 'เป่าปี่', go };
    });
    let s = 0; // seconds since a story sent them to sleep
    Q.tick((dt) => {
      if (told.play && S.page.body.act !== 'flute') play.act('flute', 90);
      if (told.sleep || s > 0) {
        const was = s;
        s = told.sleep ? s + dt : 0;
        S.deep = told.sleep;
        S.folk.forEach((q, i) =>
          told.sleep ? was < i * 0.7 + 0.1 && s >= i * 0.7 + 0.1 && q.act?.('samet doze') : q.act?.('samet hear'),
        );
      }
      if (S.t < 0) return;
      const was = S.t, past = (s) => was < s && S.t >= s; // prettier-ignore
      S.t += dt;
      // one after the other drops off, and one after the other comes to
      S.folk.forEach((q, i) => {
        if (past(4.6 + i * 0.9)) q.act?.('samet doze');
        if (past(NAP + i * 0.8)) q.act?.('samet hear');
      });
      if (past(4.6)) S.deep = true;
      if (past(PLAY + 0.4)) {
        const { th, en } = { en: S.folk.length ? 'Asleep. All of them.' : 'Nobody here to hear it.', th: S.folk.length ? 'หลับหมดเลย' : 'ไม่มีใครฟังเลย' }; // prettier-ignore
        play.tell('say', { who: null, name: null, en, th, secs: 2.6, mood: 'soft', you: true });
      }
      if (past(NAP)) S.deep = false;
      if (past(NAP + 2)) { const [en, th] = WAKE[floor(NAPS++ % WAKE.length)]; S.folk[0]?.say?.({ en, th }); } // prettier-ignore
      if (S.t > NAP + 8) S.t = -1;
    });
  });
}
let NAPS = 0;
