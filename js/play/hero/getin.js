// Through the door of a car, both ways: what the body, the feet and the hands do while js/play/drive.js opens and shuts it. Measured in
// the vehicle's own metres (x ahead, y up from the road, z to the right). w: 0 standing beside the car .. 1 sitting. Pure arithmetic.
import { PI, clamp, cos, mix, sin, ss, wrap } from './maths.js';

/** how far the door stands open at w; js/play/drive.js and the test page both ask here */
export const ajar = (w) => ss(0.0, 0.24, w) * (1 - ss(0.78, 0.97, w));

const along = (keys, w) => {
  let i = 0;
  while (i < keys.length - 2 && w > keys[i + 1][0]) i++;
  const [a, p] = keys[i],
    [b, q] = keys[i + 1],
    u = ss(a, b, w);
  return p.map((v, k) => mix(v, q[k], u));
};
/**
 * ride: door, side (1 the right door), hinge: [right, left] each { at, len }; hip: of the seat; high: hips above the soles when standing.
 * -> { at: [x, y, z] of the point between the feet, yaw from straight ahead, positive to the right, sit 0..1, takes 0..1 how far the hands are at the wheel, feet: { out, in }, hand }
 * feet: { p, yaw, w }: a spot on the road and how much of it is still true; out is the one on the side of the door.
 * hand: { p, w } the place on the door that the outer hand holds
 */
export function doorway(ride, hip, high, w) {
  const s = ride.side ?? 1,
    H = ride.hinge[s > 0 ? 0 : 1],
    wall = Math.abs(H.at[2]),
    stand = [ride.door[0], 0, ride.door[2]],
    gap = [H.at[0] - H.len * 0.72, 0, s * (wall + 0.27)], // in the opening, its edge behind the hips
    seat = [hip[0], hip[1] - high, hip[2]],
    at = along(
      [
        [0.16, stand],
        [0.44, gap],
        [0.73, seat],
      ],
      w,
    ),
    sit = ss(0.46, 0.72, w),
    yaw = mix(-s * PI * 0.5, 0, ss(0.2, 0.5, w)); // faces the car, then the way it goes
  // the soles stay where they are while the hips come down and in: the seat's height is reached after the way in
  at[1] = seat[1] * ss(0.46, 0.7, w);
  // feet: the outer one takes a step into the gap, the inner one goes in first, the hips follow, the outer one comes last
  const spot = (o, turn, side) => [o[0] - sin(turn) * side * 0.1, 0, o[2] + cos(turn) * side * 0.1],
    face = -s * PI * 0.5,
    first = (q) => spot(stand, face, q * s),
    step = (a, b, from, to, t0, t1) => {
      const u = ss(t0, t1, w);
      return { p: from.map((v, i) => mix(v, to[i], u) + (i === 1 ? 0.07 * sin(PI * u) : 0)), yaw: mix(a, b, u) };
    },
    O = step(face, -s * 0.35, first(1), [gap[0] + 0.12, 0, gap[2] + s * 0.04], 0.2, 0.38),
    I = first(-1),
    inner = { p: I, yaw: face, w: 1 - ss(0.32, 0.58, w) };
  O.w = 1 - ss(0.66, 0.84, w);
  // the hand on the door: at its handle outside, over the edge, at the pull inside
  const open = ajar(w) * 1.12,
    inside = ss(0.24, 0.6, w),
    len = H.len * mix(0.88, 0.62, inside),
    into = mix(-0.03, 0.09, inside),
    p = [
      H.at[0] - len * cos(open) + into * sin(open) * 1,
      H.at[1] + mix(0.42, 0.34, inside),
      s * (wall + len * sin(open) - into * cos(open)),
    ],
    holds = ss(0.0, 0.07, w) * (1 - ss(0.13, 0.24, w)) + ss(0.54, 0.8, w) * (1 - ss(0.9, 1, w));
  return {
    at,
    yaw: wrap(yaw),
    sit,
    takes: ss(0.6, 0.86, w), // the wheel, once one sits
    bow: Math.exp(-(((w - 0.62) / 0.13) ** 2)),
    feet: { out: O, in: inner },
    hand: { p, w: clamp(holds) },
    side: s,
  };
}
