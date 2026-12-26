// The traffic is each page's own: another player may stand or drive where only I see a car. Such a car fades until they are apart again, and
// for as long nobody bumps into it. That it seldom comes to that: drivers stop for a friend on foot as they do for me, and queue behind a
// friend's vehicle (sim.foreign, told by js/play/vehicles.js). No imports, so that tools/test/online-apart.mjs can try it in numbers.
const { abs, cos, sin, max, min, hypot } = Math,
  NEAR = 160, // metres from the eye up to which anybody would notice
  ROOM = 0.25, // so much air between the two
  AHEAD = [0, 0.18, 0.36], // seconds: it has to be gone when they meet, not after
  LOST = 3, // seconds
  HOLD = 0.7; // and stays away so long after they have parted, or it would flicker
/** Do two boxes { x, y, an, hl, hw } on the ground touch? y north, an from east towards north */
export function touch(a, b, room = 0) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  for (const an of [a.an, a.an + Math.PI / 2, b.an, b.an + Math.PI / 2]) {
    const c = cos(an),
      s = sin(an),
      reach = (q) => abs(cos(q.an) * c + sin(q.an) * s) * q.hl + abs(cos(q.an) * s - sin(q.an) * c) * q.hw;
    if (abs(dx * c + dy * s) > reach(a) + reach(b) + room) return false;
  }
  return true;
}
const A = {},
  B = {};
/**
 * cars: those of js/traffic/sim.js; others: [{ x, y, h, an, hl, hw, vx, vy }]; eye: { x, y }; half(car) -> [half its length, half its width]
 * Sets car.fade, 0 there .. 1 gone. -> the cars that have been gone for so long that they had better leave, or others queue behind nothing
 */
export function part(cars, others, eye, half, dt) {
  const lost = [];
  for (const v of cars) {
    if (v.rx === undefined || v.an === undefined || (!others.length && !v.fade)) continue;
    const x = (v.x + v.rx) / 2,
      y = (v.y + v.ry) / 2;
    let hit = false;
    if (!v.own && hypot(x - eye.x, y - eye.y) < NEAR) {
      const [hl, hw] = half(v);
      for (const o of others) {
        if (abs(o.x - x) > 25 || abs(o.y - y) > 25 || abs(o.h - (v.h || 0)) > 3) continue;
        hit = AHEAD.some((t) => {
          Object.assign(A, { x: x + cos(v.an) * v.v * t, y: y + sin(v.an) * v.v * t, an: v.an, hl, hw });
          Object.assign(B, { x: o.x + o.vx * t, y: o.y + o.vy * t, an: o.an, hl: o.hl, hw: o.hw });
          return touch(A, B, ROOM);
        });
        if (hit) break;
      }
    }
    if (hit) v.away = HOLD;
    else if (v.away > 0) v.away -= dt;
    if (hit || v.away > 0) v.fade = min(1, (v.fade || 0) + dt / 0.2);
    else if (v.fade) v.fade = max(0, v.fade - dt / 0.5);
    v.lost = v.fade === 1 ? (v.lost || 0) + dt : 0;
    if (v.lost > LOST) lost.push(v);
  }
  return lost;
}
