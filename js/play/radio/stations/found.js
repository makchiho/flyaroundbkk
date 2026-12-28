// 77.7 on the night of the lights: she sits by the river among the others, and reads what has been given back.
import { evening } from './lost.js';
export { slot, talk } from './lost.js';
export const names = {
  titles: [['ของที่ได้คืน', 'Found things']],
  bands: [['ช่วงดึก', 'at night']],
};
export const compose = (seed, n = seed) => evening(seed, n, true);
