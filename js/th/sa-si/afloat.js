// Loy Krathong for the player: buy a krathong at the stall, carry it down to the landing, light it, kneel, hold it to the forehead, set it on the
// water and watch it go. In the page only (index.js fetches this file at its first tick). In metres of the place.
import { play } from '../../play/index.js';
import { view } from '../../play/camera.js';
import { ACTS, FIG } from '../../play/hero/acts.js';
import { figure } from '../../play/hero/tumble.js';
import * as hero from '../../play/hero/index.js';
import { grip } from '../../play/hero/limbs.js';
import { mix, spin, ss } from '../../play/hero/maths.js';
import { purse } from '../../play/hud/save.js';
import { toCountry } from '../../land/frame.js';
const { sin, cos, atan2, hypot, min, exp } = Math;
const PRICE = 20;
export const OPEN = [6, 23.5];

// ---- the body ----
// in the space of the body: x to its left, y up, z ahead. The bowl of the hands lies under the krathong, a hand on each side
const hold = (m, p, at, w, tip = 0) => {
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1;
    m.c.reach(p, s, [at[0] + 0.105 * q, at[1] - 0.03, at[2] - 0.075], { pole: [0.75 * q, -1, -0.3], palm: [-0.8 * q, 0.6, 0], along: [-0.2 * q, 0.12 - tip, 1], w });
    grip(p, s, 0.32, { oppose: 0.1, w });
  }
}; // prettier-ignore
const CHEST = [0, 1.13, 0.34];
ACTS.carry = {
  time: 9,
  loops: true,
  do(m, p, t) {
    hold(m, p, CHEST, ss(0, 0.45, t));
    m.face = [0, 0.22 * ss(0, 0.6, t)];
  },
};
// what happens when, in seconds
const LIT = 1.5, DOWN = [2.1, 3.5], UP = [3.9, 5], WISH = 7.2, LOW = [7.4, 9], GO = 9.2, WAI = [9.9, 10.9], RISE = [14, 15.6]; // prettier-ignore
const lean = (x) => spin([1, 0, 0], x);
// on both knees, sitting on the heels
const KNEEL = { ...FIG.knee, at: [0, 0.36, 0], hips: lean(0.12), back: [0.08, 0, 0], neck: [0.1, 0, 0], legL: [1.35, 0.14, 0, 2.35, 0.75, -0.5], legR: [1.35, 0.14, 0, 2.35, 0.75, -0.5] }; // prettier-ignore
const BENT = { ...KNEEL, at: [0, 0.42, 0.1], hips: lean(0.62), back: [0.62, 0, 0], neck: [-0.1, 0, 0], legL: [1.6, 0.14, 0, 2.1, 0.75, -0.5], legR: [1.6, 0.14, 0, 2.1, 0.75, -0.5] }; // prettier-ignore
const between = (A, B, k) => {
  const o = {};
  for (const n in A)
    o[n] = n === 'hips' ? lean(mix(2 * atan2(A[n][0], A[n][3]), 2 * atan2(B[n][0], B[n][3]), k)) : Array.isArray(A[n]) ? A[n].map((q, i) => mix(q, B[n][i] ?? q, k)) : mix(A[n], B[n] ?? A[n], k); // prettier-ignore
  return o;
};
const path = (t, ...K) => {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const k = ss(K[i][0], K[i + 1][0], t);
  return K[i][1].map((q, j) => mix(q, K[i + 1][1][j], k));
};
ACTS.krathong = {
  time: RISE[1],
  whole: true,
  do(m, p, t) {
    const knees = ss(DOWN[0], DOWN[1], t) * ss(RISE[1], RISE[0], t),
      bend = ss(LOW[0], LOW[1], t) * ss(WAI[1] - 0.1, GO, t);
    if (knees > 0) figure(m, p, between(FIG.stand, between(KNEEL, BENT, bend), knees), 1);
    if (t < WAI[0]) {
      const at = path(t, [0, CHEST], [DOWN[0], CHEST], [DOWN[1], [0, 0.72, 0.36]], [UP[0], [0, 0.72, 0.36]], [UP[1], [0, 1.13, 0.3]], [LOW[0], [0, 1.13, 0.3]], [LOW[1], [0, 0.0, 0.7]], [GO, [0, -0.02, 0.72]], [WAI[0], [0, 0.12, 0.62]]); // prettier-ignore
      hold(m, p, at, 1, 0.3 * bend);
      // the right hand brings the light, and shields it
      const lit = ss(0.1, 0.7, t) * ss(LIT + 0.5, LIT + 0.1, t);
      if (lit > 0)
        m.c.reach(p, 'R', [-0.07, 1.2, 0.33], { pole: [-0.8, -1, -0.3], palm: [0.6, 0, 0.6], along: [0.7, 0.1, 0.4], w: lit });
      m.face = [0, t < UP[0] ? 0.3 : mix(0.25, 0.5, ss(UP[0], UP[1], t)) * ss(WISH + 0.3, WISH, t)];
      m.shut = ss(UP[1] - 0.2, UP[1], t) * ss(WISH, WISH - 0.25, t);
    }
    // palms together, while it drifts off
    const w = ss(WAI[0], WAI[1], t) * ss(RISE[0] + 0.5, RISE[0] - 0.1, t);
    if (w > 0) {
      const c = m.c.of(p, 'chest').p;
      for (const s of ['L', 'R']) {
        const q = s === 'L' ? 1 : -1;
        m.c.reach(p, s, [0.017 * q, c[1] + 0.02, c[2] + 0.21], { pole: [q, -0.75, 0.05], palm: [-q, 0, 0], along: [0, 1, 0.16], w }); // prettier-ignore
        grip(p, s, 0.015, { oppose: -0.1, w });
      }
      m.smile = 0.5 * w;
    }
  },
};

// ---- the evening ----
/** o: { cold, lit: the one in the hands, as objects, away: where they are when there is none; afloat: copies [c, first row, how many], stall: { x, z }, landing: { x, z, to: [x, z] }, water, wet(x, z), drift: [x, z] } */
export function begin(P, o) {
  const { afloat, stall, landing, water } = o,
    gone = []; // those set afloat: { x, y, z, vx, vz, a, age }
  let has = false,
    busy = false, // on one's knees
    free = false, // it has left the hands
    led = false, // the camera goes round to where one sees it, until somebody turns it
    keeper = null,
    kept = '',
    next = 0;
  const yawTo = (a, b) => {
    const [x, z] = P.toScene(...a),
      [u, v] = P.toScene(...b);
    return atan2(u - x, -(v - z));
  };
  const open = () => P.state === 'on' && !P.hidden;
  const here = () => play.mode === 'foot' && play.body.mode === 'foot';
  const selling = () => {
    const h = hour;
    return h >= OPEN[0] && h < OPEN[1];
  };
  let hour = 12;
  const take = () => {
    has = true;
    play.act('carry');
    play.tell('hint', { en: 'Carry it down to the water', th: 'ถือลงไปที่ท่าน้ำ' }, 5);
  };
  const buy = () => {
    if (!purse.pay(PRICE, 'Krathong')) return play.tell('hint', { en: 'Not enough money', th: 'เงินไม่พอ' }, 4);
    take();
  };
  play.use('krathong' + (o.id ?? ''), (me, reach) => {
    if (!open() || busy) return null;
    const [x, z] = P.toLocal(me.x, me.z);
    if (!has) {
      const d = hypot(x - stall.x, z - stall.z - 1.1);
      return d > reach || !selling() ? null : { id: 'krathong', say: { en: `Buy a krathong, ${PRICE} baht`, th: `ซื้อกระทง ${PRICE} บาท` }, d: d * 0.3, go: buy }; // prettier-ignore
    }
    const d = hypot(x - landing.x, z - landing.z);
    if (d > 2.2 || !here()) return null;
    return {
      id: 'krathong', say: { en: 'Set it afloat', th: 'ลอยกระทง' }, d: d * 0.3,
      go() {
        const [X, Z] = P.toScene(landing.x, landing.z);
        play.walkTo(X, Z, yawTo([landing.x, landing.z], landing.to), () => {
          busy = true;
          led = !view.eyes;
          free = false;
          play.act('krathong', RISE[1]);
        });
      },
    }; // prettier-ignore
  });
  // whoever talks to the keeper can buy one as well; the purse has been asked by then
  play.on('folk', (what, d) => what === 'buy' && d.ok && d.item.en === 'a krathong' && setTimeout(() => d.ok && !has && take()));

  // between the hands, in metres of the place
  function hands(me) {
    const { handL: l, handR: r } = hero.points;
    if (!l || !r) return null;
    const [x, z] = P.toLocal((l[0] + r[0]) / 2, (l[2] + r[2]) / 2);
    return [x, (l[1] + r[1]) / 2 - P.y0 + 0.02, z];
  }
  function float(g, dt) {
    g.age += dt;
    // the push of the hands dies away, the slow water of the lake takes over
    const k = 1 - exp(-dt * 0.5),
      s = o.flow ?? 0.075, // metres a second: a lake, or a river
      [u, v] = [o.drift[0] - g.x, o.drift[1] - g.z],
      l = hypot(u, v) || 1,
      calm = min(1, l / 8),
      wx = (s * calm * u) / l + 0.02 * sin(g.age * 0.21 + g.a),
      wz = (s * calm * v) / l + 0.02 * cos(g.age * 0.17 + g.a);
    g.vx += (wx - g.vx) * k;
    g.vz += (wz - g.vz) * k;
    const x = g.x + g.vx * dt,
      z = g.z + g.vz * dt;
    if (o.wet(x, z)) ((g.x = x), (g.z = z));
    else ((g.vx *= -0.3), (g.vz *= -0.3));
    g.y += (water + 0.02 + 0.006 * sin(g.age * 1.7 + g.a) - g.y) * (1 - exp(-dt * 6));
    return [g.x, g.y, g.z, (g.a * 57 + g.age * 3) % 360, 1];
  }
  function tend() {
    // the keeper of the stall, while it is open
    const F = play.folk,
      want = open() && selling() && F?.stall ? 'on' : '';
    if (want === kept) return;
    kept = want;
    keeper?.remove?.();
    keeper = null;
    if (!want) return;
    const [X, Z] = P.toScene(stall.x, stall.z),
      [E, N] = toCountry(X, Z);
    keeper = F.stall({ id: 'krathong', E, N, yaw: yawTo([stall.x, stall.z], [stall.x, stall.z + 1]), kind: 'flower', goods: [{ th: 'กระทงใบตอง', en: 'a krathong', baht: PRICE }], open: OPEN }); // prettier-ignore
  }
  return function tick(dt, eye, time, h) {
    hour = h;
    if (eye && hypot(eye.x - stall.x, eye.z - stall.z) < 60) tend();
    const { body } = play;
    if (busy) {
      const t = body.act === 'krathong' ? body.actTime : -1,
        turned = hypot(...(play.input.look ?? [0, 0])) > 1e-3,
        moved = hypot(...(play.input.move ?? [0, 0])) > 0.3;
      if (turned) led = false;
      if (led && t > 0) {
        const k = 1 - exp(-dt * 0.9),
          off = body.yaw + 0.85 - view.yaw;
        view.yaw += atan2(sin(off), cos(off)) * k;
        view.pitch += (-0.2 - view.pitch) * k;
      }
      if (t < 0 || moved) {
        // stood up before it was afloat: still in the hands, for another try; afterwards one is free to go
        busy = false;
        if (t >= 0) play.act(null);
      } else if (!free && t > GO) {
        free = true;
        has = false;
        const p = hands(),
          d = [landing.to[0] - landing.x, landing.to[1] - landing.z],
          l = hypot(...d);
        if (p) {
          if (gone.length >= afloat[2]) gone.shift();
          gone.push({ x: p[0], y: p[1], z: p[2], vx: (0.3 * d[0]) / l, vz: (0.3 * d[1]) / l, a: next++ * 2.4, age: 0 });
        }
        play.tell('splash', 0.05);
        play.tell('afloat', { id: o.id ?? 'sa-si', n: next }); // for the stories: how many it has been this visit
        play.tell('hint', { en: 'Thanks to the water, and pardon for what we took from it', th: 'ขอบคุณและขอขมาพระแม่คงคา' }, 6);
      } else if (t > RISE[1] - 0.05) busy = false;
    }
    if (has && !busy && here() && !body.act) play.act('carry');
    // drawn: cold in the hands, lit from the moment the light is held to it, then among those on the water
    const p = has && here() ? hands() : null,
      lit = p && busy && body.actTime > LIT;
    o.cold.position.set(...(p && !lit ? p : o.away));
    o.lit.position.set(...(lit ? p : o.away));
    gone.forEach((g, i) => afloat[0].set(afloat[1] + i, float(g, min(dt, 0.1))));
  };
}
