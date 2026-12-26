// The small aeroplanes, helicopters, paramotors, balloons and parachutes that others fly themselves (js/th/transit/wings.js). They travel as
// a vehicle with a number of its own in the look (its livery as the variant) and are drawn by the pools the parked ones are drawn by.
import { play } from '../index.js';
export const FIRST = 240, // the place in the list of vehicles of the first one; append to KINDS, never reorder
  KINDS = ['plane', 'helicopter', 'paramotor', 'balloon', 'parachute'];
const FAR = { balloon: 9000 };
let kit = null, // what draws them, once somebody flies near me
  asked = false;
const list = [];

/** 'plane' for the number of one, or null */
export const craftOf = (n) => KINDS[n - FIRST] ?? null;
/** What I fly just now, for the look: null, or { kind, variant, seed } */
export function mine() {
  const s = play.mode === 'wing' && play.transit?.flying?.();
  return s ? { kind: FIRST + KINDS.indexOf(s.kind), variant: s.liv & 7, tone: s.liv >> 3, seed: s.seed ?? 0.3 } : null;
}
/** and how it lies: null, or { x, y, z, yaw, pitch, roll, vx, vy, vz, busy } */
export function state() {
  const s = play.mode === 'wing' && play.transit?.flying?.();
  if (!s) return null;
  const busy = s.kind === 'balloon' ? s.power > 0.1 : s.kind === 'parachute' ? s.open >= 0.12 : s.power > 0.02 || !s.on;
  return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, roll: s.roll, vx: s.vx, vy: s.vy, vz: s.vz, busy, air: !s.on };
}
async function get() {
  asked = true;
  const at = (n) => import(`../../th/transit/${n}.js`);
  const [i, m, w] = await Promise.all([at('index'), at('many'), at('wings')]);
  i.actors.push(draw);
  kit = { poolFor: i.poolFor, emit: m.emit, names: w.NAMES };
}
/** those there are, each frame: others with a view of x, y, z, yaw and a craft */
export function show(o) {
  if (!asked) get().catch((e) => console.warn('online', e.message));
  list.push(o);
}
export const clear = () => (list.length = 0);
const PI = Math.PI;
function draw(eye, t) {
  for (const o of list) {
    const v = o.view,
      s = o.s,
      L = o.look,
      kind = v.craft;
    if (!v.on || !kind) continue;
    const d = Math.hypot(v.x - eye.x, v.y - eye.y, v.z - eye.z);
    if (d > (FAR[kind] ?? 2500)) continue;
    const on = !!(s.bits & 8192), // BIT.engine: the fan turns, the burner burns, the parachute is open
      fall = kind === 'parachute' && !on,
      pool = kit.poolFor(fall ? 'diver' : kit.names[kind].model, d < 90 ? 0 : d < 500 ? 1 : 2);
    if (!pool) continue;
    const spin = fall
      ? 0
      : kind === 'balloon'
        ? on
          ? 1
          : 0
        : kind === 'parachute'
          ? 0
          : on
            ? ((t % 1000) * 40) % (2 * PI)
            : L.seed * 6;
    // 1: it is in use, 2: the burner, 8: off the ground, 64: somebody sits in it
    const flags = 1 + (s.bits & 256 ? 0 : 8) + 64 + (kind === 'balloon' && on ? 2 : 0);
    kit.emit(pool, v.x, v.y, v.z, PI / 2 - v.yaw, fall ? s.pitch - 0.1 : s.pitch, s.roll, L.variant + 8 * L.tone, flags, L.seed, 0, spin); // prettier-ignore
  }
}
