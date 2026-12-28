// Ko Hin Ngam in the sea of Adang: a small island whose beach is all stones, black and grey, some with a white band, polished by the waves. Island
// and place are those of the open map; the survey has its cliff but not its beach, whose outline is guessed. +z looks out to sea, to the south-east.
export const BEACH = [[-34, -20], [-20, -24], [14, -24], [32, -16], [38, 0], [27, 13], [8, 18.5], [-12, 17], [-28, 9]]; // prettier-ignore
export const place = {
  id: 'hin-ngam',
  name: 'Ko Hin Ngam',
  local: 'เกาะหินงาม',
  lon: 99.262839,
  lat: 6.513554,
  yaw: -45,
  level: 0, // heights are metres above the sea
  arrive: { x: 4, z: 10, yaw: 200, pitch: 0.02 },
  reach: 1800,
  pads: [
    { poly: BEACH, y: 0.25, soft: 13, soil: 17 },
    { poly: [[-29, -18], [-18, -22], [12, -22], [28, -14], [30, -4], [20, 4], [-18, 3], [-27, -4]], y: 1.35, soft: 8, soil: 17 }, // prettier-ignore
  ],
  ground: [{ poly: BEACH.map(([x, z]) => [x * 1.2, z * 1.3]), kind: 17 }], // no soil shows between them
  clear: [{ poly: BEACH.map(([x, z]) => [x * 1.2, z * 1.3]), grass: true }],
  about:
    'No sand here, only stones the sea has polished black. Wet they shine like glass, and when a wave runs back they ring. Whoever takes one away, people say, takes bad luck along with it; every year some come back by post.',
};
