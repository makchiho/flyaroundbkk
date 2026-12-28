// A vehicle runs into people of the street: who can be hit at all, how somebody is thrown clear of it, and what the others do. No drawing
// and no browser here: tools/test/crash.mjs drives through ten of them in Node.
//   bodies(minds, x, z, r, out)   puts everybody awake near there who can be hit into out, as play.bodies wants them (js/play/index.js)
//   spared(p)                     true: never touched. They see it coming in good time and `clear` in mind.js keeps them out from under it
//   notices(p, me, v, horn)       how many seconds before it is there somebody jumps
// Children, the old, monks, whoever prays or talks with the player, whoever belongs to a story and whoever sits in a vehicle are spared. Everybody else gets up again.
import { dice } from '../../play/online/clock.js';

const { hypot, max, abs } = Math,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const MOST_DOWN = 12; // so many lie about at once; whoever else is hit staggers aside
export const GENTLE = 2.4; // slower than this, metres a second, one is pushed aside and stays on one's feet
const R = 0.25, // half the width of somebody without their arms: js/play/wheels-thing.js meets them at that distance
  FREE = 0.42, // seconds within which they are out of the lane of the vehicle, carried along with it meanwhile
  // in the water, in a hammock, on a stage: their figures cannot fall from there
  STAYS = new Set(['pray', 'lap', 'swim', 'sun', 'perch', 'lounge', 'nap', 'drowse', 'dance']);

export const spared = (p) =>
  !p.who.close || // children and pupils, see cast.js; and whoever cannot be told from one
  p.who.age === 'child' ||
  p.who.age === 'old' ||
  p.who.role === 'monk' ||
  !!(p.told || p.with || p.mute || p.ridden || p.inside || p.kneels || p.star || p.leaving) ||
  (p.base !== null && (STAYS.has(p.base) || /^(ghost|candle|mat) ?/.test(p.base)));

/** so many have their eyes on the road and jump clear however fast it comes */
export const alert = (p) => dice(p.dice, 47) < 0.4 && p.base !== 'phone' && p.base !== 'call';
export function notices(p, v, horn) {
  if (spared(p) || alert(p)) return 1.5;
  // at walking pace everybody gets away. The faster it comes the later one believes it; who looks at a telephone last of all
  const fast = clamp((v - 2.5) / 3.5),
    late = (0.02 + 0.14 * dice(p.dice, 41)) * (p.base === 'phone' || p.base === 'call' ? 0.5 : 1);
  return horn ? 1.5 : 1.5 + (late - 1.5) * fast;
}

export function bodies(minds, x, z, r, out) {
  for (const p of minds) {
    if (abs(p.x - x) > r || abs(p.z - z) > r || spared(p)) continue;
    if (p.fall && p.fall.phase !== 'brush') continue; // one who lies there is not hit again
    const size = p.who.size ?? 1;
    out.push({
      who: p.id,
      x: p.x,
      z: p.z,
      y0: p.y,
      y1: p.y + 1.7 * size,
      r: R,
      mass: 65 * size,
      hit: (h) => struck(minds, p, h),
    });
  }
}

/** h: { vx, vz, speed, side } as js/play/wheels-thing.js gives it: what they fly off with, and how fast it came at them */
export function struck(minds, p, h) {
  const { me } = minds.world;
  let down = 0;
  for (const q of minds) if (q.fall?.f.keys) down++;
  if (h.speed < GENTLE) return void minds.bump(p, me);
  if (down >= MOST_DOWN) return void (minds.knock(p, [h.vx * 0.3, h.vz * 0.3], { kind: 'stumble' }) && startled(minds, p));
  const v = hypot(me.vx, me.vz) || 1,
    ux = me.vx / v,
    uz = me.vz / v,
    // where they are in the lane: to the right of its middle, and how much further they have to go to be out of it
    off = (p.z - me.z) * ux - (p.x - me.x) * uz,
    luck = dice(p.dice, 43, (p.hits = (p.hits ?? 0) + 1)),
    s = abs(off) < 0.15 ? (luck < 0.5 ? -1 : 1) : off < 0 ? -1 : 1,
    need = max(0, me.size[0] + 0.55 - abs(off)),
    // over the bonnet only where there is one, and where the car is through beneath them before they come down
    over = me.high < 1.65 && me.size[1] > 1.4 && v > 9 && v < 20 && abs(off) < me.size[0] * 0.7 && luck * 7.3 % 1 < 0.6; // prettier-ignore
  if (over) minds.knock(p, [h.vx, h.vz], { kind: 'bonnet', over: me.high });
  else {
    const kind = h.speed < 3.4 ? null : h.speed < 6 ? ['sit', 'back', 'roll'][(luck * 2.99) | 0] : luck < 0.65 ? 'roll' : 'back',
      out = max(1.2, need / FREE) * s;
    minds.knock(p, [h.vx - uz * out * 0.6, h.vz + ux * out * 0.6], {
      kind,
      // carried along in front of it until they are beside it
      carry: { v: [ux * v * 0.97 - uz * out, uz * v * 0.97 + ux * out], secs: need > 0.05 && h.side !== undefined ? FREE : 0 },
    });
  }
  startled(minds, p);
}

/** those who stand near by turn round, step back from it, and one of them says something */
function startled(minds, hurt) {
  let first = null;
  const { me } = minds.world,
    v = hypot(me.vx, me.vz) || 1;
  for (const q of minds) {
    const x = q.x - hurt.x,
      z = q.z - hurt.z,
      d = hypot(x, z);
    if (q === hurt || d > 11 || q.fall || q.ridden || q.inside || q.told || q.with) continue;
    q.see(hurt.x, hurt.y + 0.6, hurt.z, 4.5);
    if (q.seat || (q.mode > 2.5 && q.mode < 3.5) || q.kneels || (q.base && STAYS.has(q.base))) continue; // looks, and stays where they sit
    // whoever stands in its way as well has no time for that
    const ahead = ((q.x - me.x) * me.vx + (q.z - me.z) * me.vz) / v,
      beside = abs((q.z - me.z) * me.vx - (q.x - me.x) * me.vz) / v;
    if (ahead > 0 && ahead < me.size[1] + 1.5 * v && beside < me.size[0] + 0.6) continue;
    q.held = max(q.held, 3 + 2 * dice(q.dice, 45));
    if (!q.back && d < 6) q.back = { x: x / (d || 1), z: z / (d || 1), t: 0.7 };
    if (d < 6 && q.who.role !== 'monk' && !q.act && !q.jumped) q.do('startle');
    if (q.who.age !== 'child' && q.who.role !== 'monk' && (!first || d < first.d)) first = { q, d };
  }
  if (first) minds.world.heard(first.q, 'shock');
}
/** back on their feet they have something to say to whoever drove */
export function recovers(minds, p) {
  const { me } = minds.world;
  p.see(me.x, me.y + 1, me.z, 3.5);
  p.mood = dice(p.dice, 49, p.hits ?? 0) < 0.35 ? 'laugh' : 'cross';
  minds.world.heard(p, 'knocked');
}
