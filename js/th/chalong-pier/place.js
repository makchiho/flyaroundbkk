// the pier runs from A on the shore to B, where the boats to the islands lie
export const A = [-215, -134],
  B = [502, 36];
const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
  d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
/** s metres along the pier, e metres to its left hand (north) */
export const at = (s, e = 0) => [A[0] + d[0] * s + d[1] * e, A[1] + d[1] * s - d[0] * e];
export const LONG = L,
  TURN = (Math.atan2(d[0], d[1]) * 180) / Math.PI;
export const SHORE = 2.12; // the street at the foot of the pier
const box = (s0, s1, e0, e1) =>
  [at(s0, e0), at(s1, e0), at(s1, e1), at(s0, e1)].map((p) => p.map((v) => Math.round(v * 10) / 10));
export const place = {
  id: 'chalong-pier',
  name: 'Chalong Pier: boats to the islands',
  local: 'ท่าเทียบเรืออ่าวฉลอง',
  lon: 98.3465,
  lat: 7.8197,
  arrive: { x: -231.3, z: -134.8, yaw: 100 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 1300,
  // a dam under the first metres, as high as the street
  pads: [{ poly: box(-7, 12, -5.2, 5.2), y: SHORE, soft: 3 }],
  // the map's lane upon the water gives way to the pier itself
  clear: [
    { poly: box(9, L + 4, -8, 8), roads: true },
    { poly: box(-36, 9, -7, 7), roads: true },
    box(-36, -9, 0, 12), // the shed that would stand before the arch
  ],
  ground: [{ kind: 6, poly: box(-34, 14, -11, 13) }],
  about:
    'The bay of Chalong lies behind the southern capes, out of reach of the monsoon, and yachts from half the world wait here for the wind. The pier runs more than seven hundred metres out, for the bay is so shallow. From its end speedboats leave for Coral Island, twenty minutes away.',
};
