// Bridges and grand axes: the river bridges from Krung Thon to Kanchanaphisek, Ananta Samakhom Hall, Wat Benchamabophit and Victory Monument.
// Every place has a plain model, all of them in one mesh that is always there, and a detailed one that is built when the eye comes near
// and fades in over the plain one, dot by dot. All cables hang in one draw (two or three from near by),
// all carriageways in another.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { later } from '../../hooks.js';
import { addLamps } from '../../lights.js';
import { COMMON } from '../../shade/common.js';
import { DECK_VS, DECK_FS } from '../../glsl2.js';
import { smooth } from './mason.js';
import { ask, shop } from '../yard.js';
import { near, far, fades, lamps } from './shade.js';
import { draw } from './cables.js';
import { plant } from '../../trees.js';
import { GROVE } from './grove.js';
export const at = [0, 0];
export const range = 0;
export const replaces = [
  'Rama VIII Bridge',
  'Bhumibol Bridge',
  'Rama IX Bridge',
  'Kanchanaphisek Bridge',
  'Ananta Samakhom Throne Hall',
  'Wat Benchamabophit',
  'Victory Monument',
];
export const landmarks = [];
// axis: the middle line of the place in plan metres; show: how far away the detailed model gives way to the plain one, tiny: the same for railing posts, lamps, lions
const SITES = [
  {
    name: 'rama8',
    axis: [
      [-3940, 2834],
      [-3500, 2601],
    ],
    show: 1300,
    tiny: 420,
  },
  {
    name: 'ananta',
    axis: [
      [-1960, 3012],
      [-1870, 2971],
    ],
    show: 1000,
    tiny: 380,
  },
  {
    name: 'bencha',
    axis: [
      [-1840, 2432],
      [-1775, 2404],
    ],
    show: 800,
    tiny: 300,
  },
  { name: 'victory', axis: [[806, 2260]], show: 900, tiny: 300 },
  {
    name: 'bhumibol',
    axis: [
      [905, -8060],
      [884, -8500],
      [900, -8800],
      [960, -9120],
      [1120, -9700],
    ],
    show: 1300,
    tiny: 380,
  },
  {
    name: 'rama9',
    axis: [
      [-1600, -7200],
      [-1140, -6590],
    ],
    show: 1300,
    tiny: 380,
  },
  {
    name: 'kanchana',
    axis: [
      [1300, -12116],
      [540, -12465],
    ],
    show: 1300,
    tiny: 380,
  },
  {
    name: 'memorial',
    axis: [
      [-3630, -760],
      [-3549, -515],
    ],
    show: 900,
    tiny: 320,
  },
  {
    name: 'pokklao',
    axis: [
      [-3390, -520],
      [-3625, -835],
    ],
    show: 900,
    tiny: 280,
  },
  {
    name: 'taksin',
    axis: [
      [-2315, -2727],
      [-1838, -2840],
    ],
    show: 900,
    tiny: 280,
  },
  {
    name: 'pinklao',
    axis: [
      [-4448, 2077],
      [-4110, 1639],
    ],
    show: 900,
    tiny: 280,
  },
  {
    name: 'krungthon',
    axis: [
      [-2861, 3922],
      [-3253, 4098],
    ],
    show: 1000,
    tiny: 320,
  },
  {
    name: 'rama3',
    axis: [
      [-4390, -4700],
      [-3830, -5030],
    ],
    show: 1000,
    tiny: 280,
  },
  {
    name: 'rama7',
    axis: [
      [-1974, 7528],
      [-1690, 7915],
    ],
    show: 900,
    tiny: 280,
  },
];
export const spots = SITES.map((s) => s.axis[s.axis.length >> 1]);
let still = false;
let yard = null; // ?still: everything is made in the page, at once
const mine = (what, a, at, f) => (yard ? f(yard[what](...a)) : ask('bridges', what, a, at, f));
function plainModels() {
  mine('plain', [SITES.map((s) => s.name)], [0, 0], (o) => {
    SITES.forEach((s, i) => (s.far = o.tris[i]));
    const go = still ? (f) => f() : later;
    go(() => {
      const m = far(o.far);
      m.a.frustumCulled = m.b.frustumCulled = false;
    });
    go(() => (cables = draw(o.stays)));
    go(() => {
      const g = E.plain(o.road, new THREE.Sphere(new THREE.Vector3(), 1e6));
      g.setAttribute('aR', new THREE.BufferAttribute(o.road.a, 4));
      E.stay(g, E.mat(DECK_VS, COMMON + DECK_FS, { uCell: { value: new THREE.Vector3() } }, { side: 2 }), null);
      addLamps('bridges', o.lamps);
      E.shadowsDirty();
    });
    go(() => {
      const T = [];
      for (const [kind, P] of Object.entries(GROVE))
        for (let i = 0; i < P.length; i += 3) T.push([P[i], -P[i + 1], P[i + 2], kind]);
      plant('bhumibol interchange', T);
    });
  });
}
let cables = null;
export async function init(ctx) {
  still = !!ctx?.still;
  if (still) yard = await shop('bridges');
  plainModels();
}
// the detailed model
function build(s) {
  s.state = 1;
  mine('near', [s.name], s.axis[s.axis.length >> 1], (o) => {
    s.big = near(o.big);
    if (o.little) s.little = near(o.little, true);
    for (const m of [s.big, s.little]) if (m) m.a.visible = m.b.visible = false;
    s.tris = o.tris;
    s.state = 2;
  });
}
const away = ({ axis }, e) => {
  let d = Math.hypot(axis[0][0] - e.x, axis[0][1] + e.z);
  for (let i = 1; i < axis.length; i++) {
    const [ax, ay] = axis[i - 1],
      [bx, by] = axis[i],
      dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, ((e.x - ax) * dx + (-e.z - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(ax + dx * t - e.x, ay + dy * t + e.z));
  }
  return Math.hypot(d, Math.max(0, e.y - 30));
};
// shows a mesh as far as f says; its shadow comes and goes at the half
function show(m, f) {
  m.fade.value = f;
  m.a.visible = f > 0;
  const c = f > 0.5;
  if (m.b.visible !== c) {
    m.b.visible = c;
    E.shadowsDirty();
  }
}
export function update(dt, eye) {
  const k = E.Q.near < 2000 ? 0.55 : 1,
    G = E.G;
  lamps.value = Math.max(G.uNight.value, 0.55 * Math.min(1, G.uRain.value * 1.5) * smooth(0.24, 0.04, G.uSun.value.y));
  let close = 1e9;
  SITES.forEach((s, id) => {
    const d = away(s, eye),
      R = s.show * k;
    close = Math.min(close, d);
    if (!s.state && d < R * 1.2) build(s);
    if (s.state !== 2) return;
    const grow = (o, q) => (still ? q : Math.min(q, (o.k = Math.min(1, Math.max(o.k ?? 0, 0) + dt * 1.8))));
    const f = grow(s.big, smooth(R, R * 0.86, d));
    fades.value[id] = f;
    show(s.big, f);
    if (s.little) show(s.little, Math.min(f, grow(s.little, smooth(s.tiny * k, s.tiny * k * 0.8, d))));
  });
  cables?.reach(close, eye.y);
  if (cables && cables.shade.visible !== close < 700) {
    cables.shade.visible = close < 700;
    E.shadowsDirty();
  }
}
export const sites = SITES;
