// 77.7 on the night of the lights: she sits by the river among the others, and reads what has been given back.
import { evening } from './lost.js';
export { slot, talk } from './lost.js';
export const names = { titles: [['ของที่ได้คืนคืนนี้', 'Given back tonight']], bands: [['77.7 และทุกคน', '77.7 and everybody']] };
export const compose = (seed, n = seed) => evening(seed, n, true);
