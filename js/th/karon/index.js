// Karon: the southern part of the long beach, where the road runs beside the sand; furnished with what every beach here has.
export { place } from './place.js';
import { coast } from '../kata/coast.js';
import { kites } from './kites.js';
const SHORE = [[400, 75, 136], [440, 79, 136], [480, 81, 146], [520, 84, 148], [560, 87, 146], [600, 90, 144], [640, 93, 144], [680, 96, 144], [720, 99, 149], [760, 98, 146], [800, 96, 148], [840, 94, 144], [880, 92, 144], [920, 90, 144], [960, 87, 144], [1000, 86, 144], [1040, 83, 144], [1080, 79, 142], [1100, 76, 142]]; // prettier-ignore
const ROAD = [[400, 171], [420, 173], [452, 176], [511, 179], [604, 181], [683, 183], [747, 181], [812, 179], [880, 177], [1016, 176], [1104, 176]]; // prettier-ignore
export function build(P) {
  kites(P);
  coast(P, { shore: SHORE, road: ROAD, from: 440, to: 1090, gaps: [[500, 522], [610, 688], [742, 760], [860, 900], [985, 1005]], boats: [[1068, 0x3a9a5a], [1077, 0xc8402c]], seed: 5, bars: [[622, ['ทรายร้อง · SINGING SAND']], [930, ['มะพร้าวน้ำหอม · COCONUT BAR']]] }); // prettier-ignore
  // two blocks of the map turn their bare backs to the beach: palms and shade trees stand before them
  for (const [x, a, b] of [
    [160.6, 659, 682],
    [158.6, 699, 722],
  ]) {
    for (let z = a - 3, i = 0; z < b + 4; z += 5.2, i++) {
      const u = x - 4.5 - 3 * ((i * 5) % 3) * 0.6;
      P.tree(i % 3 === 1 ? 'tamarind' : 'coconut', u, z, i % 3 === 1 ? 7.5 : 9 + ((i * 7) % 4), { turn: i * 97 });
    }
  }
}
