// The last 380 m of the railway in metres of the place, read off js/th/transit's line. u: metres along it, 0 at the middle of the market and
// growing towards Ban Laem; on the straight u is x. The end of the line is at u = END.
const { atan2, max, min, hypot, floor, PI } = Math;
export const LINE = 'maeklong',
  S0 = 33789.45, // metres along that line where u is 0: s = S0 - u
  END = -144.5;
const STEP = 10,
  FROM = -144.55,
  P = [[-144.47,-4.23],[-134.48,-3.77],[-124.49,-3.31],[-114.5,-2.85],[-104.51,-2.38],[-94.52,-1.88],[-84.53,-1.41],[-74.54,-1.01],[-64.55,-0.7],[-54.55,-0.45],[-44.55,-0.28],[-34.55,-0.21],[-24.55,-0.2],[-14.55,-0.2],[-4.55,-0.2],[5.45,-0.19],[15.45,-0.19],[25.45,-0.23],[35.45,-0.33],[45.44,-0.48],[55.44,-0.69],[65.43,-1.12],[75.41,-1.8],[85.35,-2.84],[95.24,-4.3],[105.06,-6.22],[114.77,-8.6],[124.35,-11.46],[133.79,-14.75],[143.08,-18.45],[152.23,-22.47],[161.25,-26.79],[170.16,-31.34],[178.96,-36.09],[187.64,-41.04],[196.21,-46.19],[204.65,-51.56],[212.92,-57.17],[220.97,-63.12]]; // prettier-ignore
/** [x, z, turn] of the track at u; turn: degrees by which something that looks to +z has to be turned to look to the rail from the north */
export function track(u) {
  const f = max(0, min(P.length - 1.001, (u - FROM) / STEP)),
    i = floor(f),
    t = f - i,
    A = P[i],
    B = P[i + 1],
    d = (i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, // prettier-ignore
    [p, q] = [d(i), d(i + 1)],
    x = p[0] + (q[0] - p[0]) * t,
    z = p[1] + (q[1] - p[1]) * t;
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, (atan2(-z, x) * 180) / PI];
}
/** where [lx, y, lz] of something beside the track is in the place. side: -1 north of the rail, 1 south of it; lz is negative away from the rail, which is at 0 -> [x, y, z, turn] */
export function beside(u, side, lx = 0, y = 0, lz = 0) {
  const [X, Z, t] = track(u),
    turn = side < 0 ? t : t + 180,
    c = Math.cos((turn * PI) / 180),
    s = Math.sin((turn * PI) / 180);
  return [X + lx * c + lz * s, y, Z - lx * s + lz * c, turn];
}
/** draws f in the frame of something beside the track */
export const byRail = (g, u, side, f) => {
  const [x, , z, turn] = beside(u, side);
  return g.at(x, 0, z, turn, 1, f);
};
