// The beach and the huts lie on the inner side of the island; the trail climbs through the wood to the rock from which one sees the islands of the park.
export const TRAIL = [[-116,176],[-113,184],[-110,190],[-105,195],[-96,196],[-90,198],[-87,205],[-80,207],[-70,205],[-63,211],[-59,218],[-67,226],[-71,233],[-77,237],[-87,245],[-95,253],[-94,260],[-104,267],[-100,272],[-88,275],[-81,274],[-75,273],[-74,280],[-68,283],[-64,292],[-77,307],[-73,322],[-70,331],[-65,344],[-59,351],[-53,359],[-47,366],[-44,372],[-46,380],[-47,394],[-50,408],[-46,422],[-49,431],[-46,450],[-43,465],[-39,471],[-46,483],[-53,496]]; // prettier-ignore
export const PATH = [[-30.5,72.8],[-48,97],[-64,113],[-86,102],[-96,105],[-104,115],[-108,136],[-112,143],[-121,160],[-123,171],[-116,176]]; // prettier-ignore
export const BEACH = [[-34.6,58.6],[-54.1,85.2],[-63.6,112.9],[-49.7,137.3],[-27.9,175.9],[2.8,210.9],[14,236.6],[24.7,264.6],[38.2,272.8],[58.9,275.6],[27.5,226],[16.3,205.5],[0.8,177.1],[-30.5,72.8]]; // prettier-ignore
export const TOP = { x: -54, z: 503, y: 201 };
/** an outline w metres to both sides of a line */
export const strip = (L, w) => {
  const a = [], b = []; // prettier-ignore
  L.forEach(([x, z], i) => {
    const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = ((q[0] - p[0]) / l) * w, v = ((q[1] - p[1]) / l) * w; // prettier-ignore
    a.push([x - v, z + u]);
    b.unshift([x + v, z - u]);
  });
  return [...a, ...b];
};
export const place = {
  id: 'ang-thong',
  name: 'Ang Thong Marine Park',
  local: 'หมู่เกาะอ่างทอง',
  lon: 99.672,
  lat: 9.6367,
  arrive: { of: 'ang-thong', x: TOP.x, z: TOP.z - 1.2, y: TOP.y + 0.3, yaw: 8 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 6000,
  pads: [
    { x: TOP.x, z: TOP.z, r: 6, y: TOP.y, soft: 12 }, // the rock at the end of the trail
    { poly: BEACH, y: 1.7, soft: 16, soil: 8 },
  ],
  clear: [
    { poly: strip(TRAIL, 2.6), roads: true },
    { poly: strip(PATH, 2.6), roads: true },
    // the sight to the north, over the slope below the rock
    { poly: [[-54, 514], [-72, 510], [-104, 462], [-92, 428], [-46, 412], [4, 424], [12, 458], [-34, 510]] },
    { poly: BEACH, roads: true },
    { poly: [[-40, 58], [-64, 86], [-72, 114], [-56, 142], [-32, 182], [-2, 216], [10, 240], [22, 270], [30, 262], [-40, 120]] },
  ],
  about:
    'Forty-two islands of limestone in the Gulf, a national park since 1980. A path with ropes climbs from the beach of Ko Wua Ta Lap, the island of the sleeping cow, half a kilometre through the wood to a bare rock with all the others at its feet. Boats come over from Samui in the morning.',
}; // prettier-ignore
