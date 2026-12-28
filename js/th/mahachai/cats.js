// The cats of the fish market: give one a mackerel and you find out how many there are. Everybody has their own. Only in the page.
import { country } from '../andaman-life.js';
import { fish } from '../market/goods.js';
const { hypot, PI } = Math;
export const HERE = [-62.6, 1.1]; // where the fish is put down
// where each of them lives: x, z, turn, how it lies there; and its coat
const HOMES = [[-60.6, 2.2, 230, 'sit', 1], [-68.4, -3.1, 20, 'loaf', 0], [-59, 6.6, 200, 'sleep', 2], [-72.8, 3.5, 60, 'lie', 4], [-57, -2.6, 300, 'loaf', 3]]; // prettier-ignore
const FEAST = 17,
  REST = 34; // seconds: how long the fish lasts, and until the next // prettier-ignore
const THANKS = [['One fish. Five cats. My mistake.', 'ปลาตัวเดียว แมวห้าตัว พลาดแล้ว'], ['They have told the others.', 'มันไปบอกเพื่อนมาแล้ว'], ['That one had breakfast an hour ago.', 'ตัวนั้นเพิ่งกินไปเมื่อชั่วโมงก่อน']]; // prettier-ignore
export function cats(P) {
  const S = { t: -1, all: null, n: 0 };
  P.moves(
    'gift',
    { at: [HERE[0], 0.05, HERE[1]], far: 30, cast: false },
    (g) => fish(g, 0.27, { h: 0.27, back: 0x4a6a74, belly: 0xd8dcd6 }),
    (o) => {
      // prettier-ignore
      const on = S.t > 0.9 && S.t < FEAST, k = on ? 1 - 0.75 * Math.max(0, (S.t - 7) / (FEAST - 7)) : 0.001; // prettier-ignore
      o.position.set(HERE[0], on ? 0.055 + Math.max(0, 1.25 - S.t) * 2.4 : -5, HERE[1]);
      o.scale.set(k, k, on ? 0.45 + 0.55 * k : k);
    },
  );
  P.here(async (Q) => {
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    let put, play;
    try {
      [{ put }, { play }] = await Promise.all([import('../animals/index.js'), import('../../play/index.js')]);
    } catch (e) {
      return console.error('cats', e.message);
    }
    if (Q.state === 'gone') return;
    const spot = (x, z) => ((c) => [c.E, c.N])(country(Q, x, 0, z, 0)),
      // yaw of an animal: from the east, against the clock; country() gives it from the north, with the clock
      face = (x, z, turn) => PI / 2 - country(Q, x, 0, z, turn).yaw;
    // round the fish, heads to it
    const seat = (i) => { const a = 0.5 + i * 1.22, r = 0.46; return [HERE[0] + r * Math.sin(a), HERE[1] + r * Math.cos(a), (a * 180) / PI + 180]; }; // prettier-ignore
    const come = (g, i) => { const [x, z, t] = seat(i); g.walk([spot(x, z)], { v: 1.5 + 0.3 * (i % 3), then: 'eat', yaw: face(x, z, t) }); }; // prettier-ignore
    const home = (g, i) => { const [x, z, t, pose] = HOMES[i]; g.walk([spot(x, z)], { v: 0.6, then: pose, yaw: face(x, z, t) }); }; // prettier-ignore
    const go = () => {
      S.t = 0;
      play.act('pick');
    };
    play.use('mahachai cat', (me) => {
      if (Q.state === 'gone') return (play.use('mahachai cat', null), null);
      if (S.t >= 0 || !S.all || Math.abs(me.y - Q.y0) > 1.5) return null;
      const [x, z] = Q.toScene(...HERE), d = hypot(x - me.x, z - me.z); // prettier-ignore
      return d > 4.6 ? null : { id: 'cat', d: d * 0.3, en: 'Give the cat a fish', th: 'ให้ปลาแมว', go };
    });
    Q.tick((dt, eye) => {
      const d = hypot(eye.x - HERE[0], eye.z - HERE[1]);
      if (!S.all && d < 45)
        S.all = HOMES.map(([x, z, t, pose, coat], i) => { const [E, N] = spot(x, z); return put({ kind: 'cat', id: 'mahachai cat ' + i, E, N, y: Q.y0 + 0.06, yaw: face(x, z, t), pose, coat, seed: 311 + i * 7 }); }); // prettier-ignore
      else if (S.all && d > 70) (S.all.forEach((g) => g.remove()), (S.all = null), (S.t = -1));
      if (S.t < 0) return;
      const was = S.t, past = (s) => was < s && S.t >= s; // prettier-ignore
      S.t += dt;
      S.all?.forEach((g, i) => {
        if (past(1.2 + i * 0.9)) come(g, i);
        if (past(FEAST + 1 + i * 0.7)) home(g, i);
      });
      if (past(8.5)) { const [en, th] = THANKS[S.n++ % THANKS.length]; play.tell('say', { who: null, name: null, en, th, secs: 2.8, mood: 'soft', you: true }); } // prettier-ignore
      if (S.t > REST) S.t = -1;
    });
  });
}
