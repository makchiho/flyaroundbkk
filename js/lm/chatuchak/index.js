// Chatuchak weekend market: twenty-seven sections of long low sheds on their surveyed lines, roof by roof (plan.js, sheds.js), the stalls in
// their alleys (lanes.js), the lane with its canopies, the clock tower (tower.js), and the market halls and malls around them (halls.js).
import * as THREE from 'three';
import { hooks, later } from '../../hooks.js';
import { camera, shadowsDirty, hour, Q } from '../../engine.js';
import { ask, shop } from '../yard.js';
import { clock, uni } from './skin.js';
import { LANE } from './sheds.js';
import { cars } from './cars.js';
import { MODELS } from './models.js';
import { sheet } from './signs.js';
import { always, show, copies, watch, load } from './stage.js';
import * as life from './life.js';
export const at = [2102, 6132];
export const range = 1500;
export const replaces = [];
export const landmarks = [];
export const stat = { load };
const FINE = [900, 1250], // the smaller parts of roofs and halls
  CLOSE = [190, 270]; // stalls and alleys
function* build(o) {
  stat.far = o.far.tris;
  always(o.far);
  shadowsDirty();
  yield;
  stat.fine = o.fine.tris;
  show(o.fine, ...FINE);
  yield;
  yield* sheet(uni.tSign);
  stat.near = o.near.map((m) => m.tris);
  for (const m of o.near) {
    show(m, ...CLOSE, false);
    yield;
  }
  stat.copies = {};
  for (const k in o.copies) {
    const [, reach, shade] = MODELS[k],
      { rows, model } = o.copies[k];
    stat.copies[k] = [rows.length / 12, model.tris];
    // tents and umbrellas colour the lane from far off: small machines see them as far as the others do
    const roof = k === 'tent' || k === 'umbrella';
    copies(model, Q.near < 2000 && !roof ? half(rows) : rows, Q.near < 2000 && roof ? reach * 1.8 : reach, {
      shade,
      from: { ac: MODELS.acNear[1], soul: Q.near < 2000 ? 330 : 350 }[k] || 0,
      walk: k === 'soul',
    });
    yield;
  }
  life.green();
  yield;
  life.lamps();
  yield;
  life.wheels();
  yield;
  cars();
  yield;
  life.carts();
  yield;
  life.people(hour);
}
// every other copy, for small machines
const half = (a) => a.filter((_, i) => Math.floor(i / 12) % 2 === 0);
export async function init(ctx) {
  hooks.hour.push(clock);
  life.start();
  clock(hour);
  // the lit lane, for the light it throws
  LANE.mid.forEach((p, i) => {
    const q = LANE.mid[i + 1];
    if (q) uni.uRing.value[i] = new THREE.Vector4(p[0], -p[1], q[0], -q[1]);
  });
  const go = (o) => {
    const it = build(o),
      step = () => {
        const t = performance.now(),
          end = it.next().done;
        stat.ms = (stat.ms || 0) + performance.now() - t;
        if (!end) later(step);
      };
    later(step);
  };
  if (ctx?.still) go((await shop('chatuchak')).market());
  else ask('chatuchak', 'market', [], at, go);
}
export const update = (dt, eye) => watch(eye, camera);
