// Ko Kret, the island of potters in the Chao Phraya: the leaning stupa of the Mon at its tip, the way along the bank and through the village, a kiln.
// Where the stupa and the way are, and that it leans towards the river, is so in the world; the kiln and all sizes are made up.
import { LONG, YARD, strip } from './way.js';
const [X, Z] = YARD;
const box = (x, z, w, l) => [[x - w, z - l], [x + w, z - l], [x + w, z + l], [x - w, z + l]]; // prettier-ignore
export const place = {
  id: 'koh-kret',
  name: 'Ko Kret',
  local: 'เกาะเกร็ด',
  lon: 100.490662,
  lat: 13.91343,
  yaw: 0,
  arrive: { x: -10, z: 44, yaw: 13 }, // where a visitor stands first, and which way they look
  reach: 1300,
  pads: [
    { x: 0, z: 0, r: 7, y: 0, soft: 1 },
    { poly: box(X, Z, 15, 13), y: 0, soft: 3 },
  ],
  clear: [
    box(-1, 1, 9, 9),
    ...Array.from({ length: Math.ceil(LONG / 24) }, (_, i) => ({
      poly: strip(i * 24, Math.min(LONG, i * 24 + 25), -2.1, 2.1, 6),
      parked: true,
    })), // nor does anybody park on it
    ...[[300, 5.2], [352, -5.2]].map(([s, o]) => strip(s - 5, s + 5, Math.min(o - 3, o + 3), Math.max(o - 3, o + 3), 5)), // prettier-ignore
    box(X, Z, 16, 14),
  ],
  ground: [
    { poly: box(-1, 1, 8.5, 8.5), kind: 7 },
    { poly: box(X, Z, 13, 11), kind: 7 },
  ],
  about:
    'A canal made it an island in 1722, a stupa made it lean. The potters are Mon, their clay is red, and there are no cars.',
};
