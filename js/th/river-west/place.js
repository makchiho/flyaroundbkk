import { BANKS } from '../ayutthaya/banks-data.js';
export const place = {
  id: 'river-west',
  name: 'Chao Phraya west of the Old City',
  local: 'แม่น้ำเจ้าพระยา หัวแหลม',
  lon: 100.544093,
  lat: 14.350259,
  yaw: 0,
  arrive: BANKS.west.arrive, // on a landing, the look along the water
  reach: 1300,
  beside: true, // surroundings: it never takes the stand of a temple (js/th/index.js)
  level: BANKS.west.level, // the water
  clear: BANKS.west.clear, // the strips of the wooden houses
  about: {
    en: 'Here the river turns round the western point of the old city. Wooden houses and rafts lie along both banks. The houses here are an arrangement; no map draws them one by one.',
    th: 'แม่น้ำโค้งรอบหัวแหลมด้านตะวันตกของเกาะเมือง สองฝั่งมีเรือนไม้และเรือนแพ',
  },
}; // prettier-ignore
