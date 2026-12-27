// Khao Chong Phran, a limestone ridge in the plain of Ratchaburi out of which millions of bats fly every evening (js/th/animals). The heights of the
// country take the small hill for a roof and level it; here it stands again, its shape after the open elevation model, its foot after the open map.
export const place = {
  id: 'khao-chong-phran',
  name: 'Khao Chong Phran',
  local: 'เขาช่องพราน',
  lon: 99.7728,
  lat: 13.7187,
  reach: 2500,
  arrive: { of: 'khao-chong-phran', x: 60, z: 90, yaw: 330, pitch: 0.12 }, // on the open ground south of the ridge
  pads: [
    { poly: [[-395, -270], [-300, -285], [-215, -225], [-60, -160], [130, -165], [240, -215], [330, -220], [345, -190], [90, -45], [-20, -30], [-110, -50], [-250, -95], [-400, -75]], y: 9, soft: 42, soil: 1 },
    { poly: [[-345, -225], [-290, -240], [-190, -165], [-60, -130], [90, -135], [255, -195], [100, -90], [-30, -70], [-120, -90], [-240, -140], [-340, -150]], y: 23, soft: 30, soil: 1 },
    { poly: [[-320, -215], [-275, -222], [-262, -186], [-305, -172]], y: 43, soft: 36, soil: 1 },
    { poly: [[-190, -140], [-120, -122], [-20, -116], [22, -104], [-30, -88], [-120, -98]], y: 40, soft: 30, soil: 1 },
    { x: -78, z: -108, r: 14, y: 49, soft: 26, soil: 1 },
    { x: 120, z: -140, r: 10, y: 31, soft: 30, soil: 1 },
  ],
  about:
    'A small limestone hill alone in the rice plain. At dusk millions of wrinkle-lipped bats pour out of its cave in one long ribbon that takes most of an hour to pass; before morning they are back, having eaten insects by the ton.',
}; // prettier-ignore
