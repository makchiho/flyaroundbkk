// Wat Tilok Aram in the lake of Phayao: an island of stones, hardly larger than a house, where an old image of sandstone was set up again after the
// valley had been flooded. Three nights a year people circle it in boats, with candles. The lake is that of the map; where exactly the island lies and
// how it is built is made up, no picture was measured.
export const [W, L, TOP] = [13, 10, 1.05]; // half the size of the terrace, and its height over the water
const box = (x, z) => [[-x, -z], [x, -z], [x, z], [-x, z]]; // prettier-ignore
export const place = {
  id: 'tilok-aram',
  name: 'Wat Tilok Aram',
  local: 'วัดติโลกอาราม',
  lon: 99.888678,
  lat: 19.171394,
  yaw: 0,
  arrive: { x: 10, z: 0, y: TOP, yaw: 270 }, // where a visitor stands first, and which way they look
  reach: 2600,
  level: 392, // the lake, metres above the sea
  pads: [{ poly: box(W - 0.6, L - 0.6), y: TOP - 0.12, soft: 5, soil: 6 }],
  clear: [box(W + 4, L + 4)],
  about: 'Five centuries old, flooded in 1941, and found again. The faithful come by boat, and row three times round it.',
};
