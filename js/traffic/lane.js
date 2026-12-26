// One lane in the world that people clear for something that comes along it: the market on the railway. Everybody of the crowd within `wide`
// metres of the line a-b goes to its edge by the share k. The same sums twice: for the card (gait.js) and for js/mod/people.js.
export const lane = { a: [0, 0], b: [0, 0], wide: 0, k: 0 };
const FADE = 6; // metres beyond either end over which people come back
const spread = (seed) => 0.22 * ((seed * 57) % 1); // not all with their toes on one line

// row: the 24 numbers of somebody from index i, P: [x, y, z] where they are, changed here. Returns the way to face, x and z, or null
export function giveWay(row, i, P) {
  const { a, b, wide, k } = lane;
  if (k <= 0 || row[i + 10] > 3.5) return null;
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.max(Math.hypot(dx, dz), 0.1),
    qx = P[0] - a[0],
    qz = P[2] - a[1],
    f = (qx * dx + qz * dz) / L,
    s = (qz * dx - qx * dz) / L,
    edge = wide + spread(row[i + 8]);
  if (Math.abs(s) >= edge) return null;
  const over = Math.min(1, Math.max(0, Math.max(-f, f - L) / FADE)),
    share = k * (1 - over * over * (3 - 2 * over));
  if (share <= 0) return null;
  // who walks along the lane keeps to one side of it all the way, who crosses it goes back to the nearer edge
  let on = s;
  if (row[i + 10] < 1.5) {
    const ex = row[i + 4] - row[i],
      ez = row[i + 6] - row[i + 2];
    if (Math.abs(ez * dx - ex * dz) < 0.5 * L * Math.hypot(ex, ez)) on = ((row[i + 2] + ez / 2 - a[1]) * dx - (row[i] + ex / 2 - a[0]) * dz) / L + (row[i + 8] - 0.5) * 0.6; // prettier-ignore
  }
  const side = on < 0 ? -1 : 1,
    m = (side * edge - s) * share;
  P[0] -= (dz / L) * m;
  P[2] += (dx / L) * m;
  return [(dz / L) * side * share, (-dx / L) * side * share];
}
export const LANE_GLSL = `
uniform vec4 uLane;   // the line, x z of either end
uniform vec2 uLaneBy; // half its width, and the share by which people have stepped off it
void giveWay(inout vec3 P) {
  if (uLaneBy.y <= 0. || iC.z > 3.5) return;
  vec2 d = uLane.zw - uLane.xy, q = P.xz - uLane.xy;
  float L = max(length(d), .1);
  d /= L;
  vec2 n = vec2(-d.y, d.x);
  float f = dot(q, d), s = dot(q, n), edge = uLaneBy.x + .22 * fract(iC.x * 57.);
  float share = uLaneBy.y * (1. - smoothstep(0., ${FADE}., max(-f, f - L)));
  if (abs(s) >= edge || share <= 0.) return;
  float on = s;
  if (iC.z < 1.5) {
    vec2 e = iB.xz - iA.xz;
    if (abs(dot(e, n)) < .5 * length(e)) on = dot(iA.xz + e * .5 - uLane.xy, n) + (iC.x - .5) * .6;
  }
  float side = on < 0. ? -1. : 1.;
  P.xz += n * (side * edge - s) * share;
  if (iC.z > 1.5) {  // who stands turns round to look; who walks goes on along the edge
    vec2 look = -n * side;
    float by = atan(-look.y, look.x) - gYaw;
    gYaw += (by - TAU * floor(by / TAU + .5)) * share;
  }
}
`;
