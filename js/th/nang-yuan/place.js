import { BAR, BRIDGE, STAIR, STRIP, TOP, WEST_BRIDGE } from './map.js';
// the wood keeps a way free: an outline w metres to both sides of a line
const beside = (L, w) => {
  const e = (s) => L.map(([x, z], i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; // prettier-ignore
    return [x - ((b[1] - a[1]) / l) * w * s, z + ((b[0] - a[0]) / l) * w * s];
  }); // prettier-ignore
  return { poly: [...e(1), ...e(-1).reverse()], roads: true };
};
/** the huts: x, z, turn */
export const HUTS = [[64, 108, 4], [95, 66, 170], [133, 67, 170], [95, 80, 8], [24, 112, -10], [118, 82, 10], [56, 92, 8], [36, 98, 6], [78, 94, 5], [52, 329, 60], [-1, 282, 160]]; // prettier-ignore
export const place = {
  id: 'nang-yuan',
  name: 'Ko Nang Yuan',
  local: 'เกาะนางยวน',
  lon: 99.8142,
  lat: 10.1185,
  arrive: { of: 'nang-yuan', x: -26.6, z: 401, y: 47.4, yaw: 1 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 3000,
  relief: [-620, -960, 420, 700], // rock.js works out the three hills and the sand between them
  // no height of their own (they only lower, and nothing is that high): sand for js/th/beach and its guests
  pads: [{ poly: BAR, y: 200, cap: true, soft: 14, soil: 8, guests: 0.8 }],
  clear: [
    { poly: [[-30, 394], [-52, 382], [-76, 352], [-22, 346], [-19, 392]], roads: true }, // the sight to the north-west
    beside(STAIR, 2.6),
    beside(BRIDGE, 2.2),
    beside(WEST_BRIDGE, 2.2),
    { poly: Array.from({ length: 12 }, (_, i) => [TOP.x + 15 * Math.sin(i / 1.91), TOP.z + 15 * Math.cos(i / 1.91)]), roads: true },
    { poly: [[-24, 118], [-24, 172], [4, 172], [60, 166], [106, 172], [110, 140], [100, 120], [54, 116], [20, 116]], roads: true },
    ...HUTS.map(([x, z]) => ({ poly: [[x - 5, z - 5], [x + 5, z - 5], [x + 5, z + 6], [x - 5, z + 6]], roads: true })),
    { poly: [[-14, 262], [22, 262], [22, 290], [-14, 290]], roads: true },
    { poly: [[-75, -14], [-85, 0], [-50, 50], [-30, 50]], roads: true },
    // houses of the map that would hang over the rocks: the shore falls off steeper than it was measured
    ...[[82.7, 435.4], [100.1, 438], [-16.7, 426.3], [-28.7, 396.1], [54.7, -217.9]].map(([x, z]) => ({ poly: [[x - 14, z - 14], [x + 14, z - 14], [x + 14, z + 14], [x - 14, z + 14]], roads: true, grass: true })), // prettier-ignore
    { poly: BAR, roads: true },
    { poly: STRIP, roads: true },
  ],
  about:
    'Three small islands of granite that a bar of white sand ties together, with the sea on both sides of it. A stair climbs the southern one to a pile of boulders, and from there one sees all three at once. The boats come over from Ko Tao, a quarter of an hour away.',
}; // prettier-ignore
