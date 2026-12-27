export const place = {
  id: 'tha-pai',
  name: 'Old bridge of Tha Pai',
  local: 'สะพานประวัติศาสตร์ท่าปาย',
  lon: 98.464814,
  lat: 19.297917,
  yaw: 147.9,
  arrive: { x: -3, z: 111, yaw: 2 }, // where a visitor stands first, and which way they look
  reach: 1500,
  // prettier-ignore
  pads: [
    // the sandbank under the spans, as low as the dry season leaves it, then the two bridgeheads
    { poly: [[-60, -12], [-30, -16], [2, -18], [3, 46], [-16, 56], [-44, 44], [-60, 24]], y: -2.95, soft: 9, cap: true, soil: 7 },
    { poly: [[-9, -116], [4, -116], [4, -95.4], [-9, -95.4]], y: 0.9, soft: 3.5 },
    { poly: [[2.4, -132], [3.6, -123], [-3, -117.6], [-25, -117.6], [-25, -130], [-8, -132]], y: 0.82, soft: 4 }, // where cars stand
    { poly: [[-11, 95.4], [4, 95.4], [4, 118], [-11, 118]], y: 0.9, soft: 3.5 },
  ],
  // prettier-ignore
  clear: [[[2, -134], [4.4, -122], [-2, -116], [-28, -115], [-28, -133]], [[-11, -118], [4.5, -118], [4.5, 122], [-20, 122], [-20, 92], [-11, 90]], [[-46, -84], [-4, -84], [-4, 60], [-46, 60]], [[3, -94], [10, -94], [8, 92], [3, 92]]],
  about:
    'In the last war soldiers and villagers bridged the river here for a road over the mountains to Burma. The steel that stands today came after the war. The main road runs beside it now, and the planks belong to people on foot.',
};
