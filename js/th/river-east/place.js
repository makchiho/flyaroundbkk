import { BANKS } from '../ayutthaya/banks-data.js';
export const place = {
  id: 'river-east',
  name: 'Pa Sak River',
  local: 'แม่น้ำป่าสัก',
  lon: 100.581505,
  lat: 14.357244,
  yaw: 0,
  arrive: BANKS.east.arrive, // on a landing, the look along the water
  reach: 1300,
  beside: true, // surroundings: it never takes the stand of a temple (js/th/index.js)
  level: BANKS.east.level, // the water
  clear: BANKS.east.clear, // the strips of the wooden houses
  about: {
    en: 'The Pa Sak was led along the east side of the city as a moat and became a river. Barges still pass here. The houses here are an arrangement; no map draws them one by one.',
    th: 'แม่น้ำป่าสักเดิมเป็นคูเมืองด้านตะวันออก แล้วกลายเป็นแม่น้ำสายใหญ่ เรือบรรทุกยังผ่านไปมา',
  },
}; // prettier-ignore
