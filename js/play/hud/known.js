// The provinces and famous places of thailand.js with their positions in country metres, and what the kinds are called.
import { PROVINCES, FAMOUS } from './thailand.js';
import { geo } from '../../land/frame.js';
/* prettier-ignore */
export const KINDS = {
  t: ['Temple', 'วัด'], r: ['Ruins', 'โบราณสถาน'], m: ['Mountain', 'ภูเขา'], b: ['Beach', 'ชายหาด'], i: ['Island', 'เกาะ'], w: ['Water', 'แหล่งน้ำ'],
  p: ['Park', 'อุทยาน'], d: ['Quarter', 'ย่าน'], k: ['Market', 'ตลาด'], g: ['Bridge', 'สะพาน'], s: ['Station', 'สถานี'], a: ['Airport', 'สนามบิน'],
  l: ['Sight', 'สถานที่'], c: ['Town', 'เมือง'], P: ['Province', 'จังหวัด'], h: ['Building', 'อาคาร'], '.': ['Here', 'จุดนี้'], v: ['Village', 'หมู่บ้าน'],
};
export const known = [
  ...PROVINCES.map(([id, en, th, lon, lat, , line, lineTh]) => {
    const [E, N] = geo(lon, lat);
    return { id, name: en, th, E, N, kind: 'P', size: 9000, line: [line, lineTh] };
  }),
  ...FAMOUS.map(([id, en, th, lon, lat, kind, size, line, lineTh]) => {
    const [E, N] = geo(lon, lat);
    return { id, name: en, th, E, N, kind, size, line: [line, lineTh], famous: true };
  }),
];
/** The same for the search, well ahead of others of the same name */
export const asPlaces = () => known.map((p) => [p.name, p.th, p.E, p.N, p.famous ? 60000 + p.size : 200000, p.kind]);
