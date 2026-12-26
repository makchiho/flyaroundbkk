// All kinds of animals, and the coats they come in: base, saddle, belly, points
import { dog } from './dog.js';
export const KINDS = { dog };
const c = (h) => [((h >> 16) / 255) ** 2.2, (((h >> 8) & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2];
const set = (...L) => L.map((r) => r.map(c));
export const COATS = {
  dog: set([0xb98552, 0xa06c3c, 0xdcc3a0, 0x2e241d], [0x2a2522, 0x1e1a18, 0xa06a3c, 0x1a1614], [0xd9cbb3, 0xcab898, 0xeee6d8, 0xb79870]),
};
