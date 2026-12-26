// The lines Pattaya follows, in metres of the place: Walking Street, the shore of the bay, the pier. After the open map.
const { hypot, atan2, PI, max, min } = Math;
const DEG = 180 / PI;
/** walks a line of points: at(s) -> { x, z, dx, dz } with dx, dz the way it runs there */
export function along(L) {
  const S = [0];
  for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const at = (s) => {
    let i = 1;
    while (i < L.length - 1 && S[i] < s) i++;
    const l = S[i] - S[i - 1], t = max(-1, min(2, (s - S[i - 1]) / l)), dx = L[i][0] - L[i - 1][0], dz = L[i][1] - L[i - 1][1]; // prettier-ignore
    return { x: L[i - 1][0] + dx * t, z: L[i - 1][1] + dz * t, dx: dx / l, dz: dz / l };
  };
  return { at, length: S[S.length - 1], points: L };
}
export const STREET = 2.4; // metres above the sea of the streets by the shore
// from Beach Road to the south-west; the sea lies to the right of the way
export const walking = along([[670, -220], [584, -160], [545, -130], [531, -121], [521, -115], [495, -99], [467, -83], [442, -69], [405, -47], [362, -24], [317, -8], [243, 20], [202, 36], [168, 52]]); // prettier-ignore
/** s metres down Walking Street, off metres towards the sea (less than 0: towards the town) */
export const street = (s, off = 0) => { const p = walking.at(s); return [p.x - p.dz * off, p.z + p.dx * off]; }; // prettier-ignore
// the walk along the beach, from the entrance of Walking Street to the north-east; the sea lies to the left of the way
export const shore = along([
  [715, -272],
  [791, -332],
  [914, -441],
  [1008, -529],
  [1123, -644],
  [1236, -777],
]);
/** u metres along the beach, v metres towards the sea; the water's edge is at about 50 */
export const beach = (u, v = 0) => { const p = shore.at(u); return [p.x + p.dz * v, p.z - p.dx * v]; }; // prettier-ignore
/** the turn of something there that looks out to sea */
export const seaward = (u) => { const p = shore.at(u); return atan2(p.dz, -p.dx) * DEG; }; // prettier-ignore
// the pier: its stem, its head, the four arms and the arm with the hall on it
export const STEM = [
  [-80, -21],
  [-59, -325],
];
export const HEAD = [
  [-55.5, -322],
  [-186, -421],
];
export const ARMS = [[[-59, -325], [-23, -374]], [[-97, -354], [-140, -295]], [[-117, -369], [-74, -430]], [[-141, -387], [-187, -329]], [[-182, -418], [-130, -489]]]; // prettier-ignore
export const STAGES = [
  [-1, -101],
  [1, -121],
  [-1, -150],
  [1, -166],
  [-1, -198],
  [1, -212],
]; // side of the stem, z // prettier-ignore
