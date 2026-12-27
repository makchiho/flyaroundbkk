// Where a Nora is danced tonight in Nakhon Si Thammarat: mats on the ground under a roof on poles, drums and gongs beside it. Made up, on open ground of the map.
export const place = {
  id: 'nora-ground',
  name: 'The Nora ground',
  local: 'โรงโนรา',
  lon: 99.962997,
  lat: 8.426915,
  yaw: 0,
  arrive: { x: 0, z: 9.4, yaw: 0 }, // where a visitor stands first, and which way they look
  reach: 600,
  pads: [{ poly: [[-9, -8], [9, -8], [9, 11], [-9, 11]], y: 0, soft: 3 }], // prettier-ignore
  clear: [[[-9, -8], [9, -8], [9, 11], [-9, 11]]], // prettier-ignore
  about:
    'Nora is danced low, with the knees bent and the back arched, on a mat on the ground. The drums follow the dancer, not the other way round.',
};
