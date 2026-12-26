// Measures of the old station, metres from the middle of its glass front, z towards the forecourt. Read off the open map and photographs.
const circle = (x, y, rise) => {
  const r = (x * x + rise * rise) / (2 * rise);
  return { x, y, rise, r, c: y + rise - r };
};
export const F = 0.45, // the floor over the forecourt
  ROOF = circle(20.5, 8.5, 11), // the vault of the hall: a flat arch, part of a circle
  SKIN = circle(22, 4.5, 11.5), // that of the train shed behind
  W = circle(19.6, 7, 10.3), // the window in front
  S = circle(20.4, 5.6, 9.6), // the fan at the far end
  HALL = { x: 20.5, l: 66, top: 19.4 },
  SHED = { x: 22, end: 150 },
  HATCH = -41, // the lost property room is in the low wing at the left
  LOW = 10.5; // front of that wing
/** a point of an arch, t 0 at the right foot, 1 at the left; d metres further in */
export const arch = (A, t, d = 0) => {
  const h = Math.asin(Math.min(1, A.x / A.r)),
    a = h * (1 - 2 * t);
  return [(A.r - d) * Math.sin(a), A.c + (A.r - d) * Math.cos(a)];
};
