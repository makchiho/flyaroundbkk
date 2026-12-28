import { BANKS } from '../ayutthaya/banks-data.js';
export const place = {
  id: 'river-hua-ro',
  name: 'Hua Ro, where the Rivers Meet',
  local: 'หัวรอ',
  lon: 100.571927,
  lat: 14.366436,
  yaw: 0,
  arrive: BANKS['hua-ro'].arrive, // on a landing, the look along the water
  reach: 1300,
  beside: true, // surroundings: it never takes the stand of a temple (js/th/index.js)
  level: BANKS['hua-ro'].level, // the water
  clear: BANKS['hua-ro'].clear, // the strips of the wooden houses
  about: {
    en: 'The old arm in the north meets the Pa Sak here. A weir of posts once broke the current at this corner and gave it its name. The houses here are an arrangement; no map draws them one by one.',
    th: 'คลองเมืองพบแม่น้ำป่าสักที่นี่ ชื่อหัวรอมาจากทำนบไม้ที่เคยปักชะลอกระแสน้ำ',
  },
}; // prettier-ignore
