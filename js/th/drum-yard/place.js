// A drum maker’s yard in the village of drum makers, Ang Thong: an open shed, skins drying on frames, logs, drums of every size. Made up; the village is real.
export const place = {
  id: 'drum-yard',
  name: 'Uncle Klong’s drum yard',
  local: 'ลานกลองลุงกลอง',
  lon: 100.428297,
  lat: 14.500955,
  yaw: 0,
  arrive: { x: 3.5, z: 8, yaw: 333 }, // where a visitor stands first, and which way they look
  reach: 350,
  pads: [{ x: 0, z: 0, r: 8, y: 0, soft: 6 }],
  clear: [[[-11, -10], [11, -10], [11, 10], [-11, 10]]], // prettier-ignore
  about:
    'Drums for temples, bands and boxing, cut from rain-tree and skinned with cowhide. The yard is made up, the village of drum makers is not.',
};
