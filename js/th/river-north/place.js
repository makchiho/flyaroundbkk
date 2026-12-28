import { BANKS } from '../ayutthaya/banks-data.js';
export const place = {
  id: 'river-north',
  name: 'Khlong Mueang, the Old River',
  local: 'คลองเมือง',
  lon: 100.559095,
  lat: 14.361098,
  yaw: 0,
  arrive: BANKS.north.arrive, // on a landing, the look along the water
  reach: 1300,
  beside: true, // surroundings: it never takes the stand of a temple (js/th/index.js)
  level: BANKS.north.level, // the water
  clear: BANKS.north.clear, // the strips of the wooden houses
  about: {
    en: 'The old bed of the Lopburi River closes the ring of water round the city. It is so narrow that people talk from bank to bank. The houses here are an arrangement; no map draws them one by one.',
    th: 'ลำน้ำลพบุรีสายเดิม ปิดวงน้ำรอบเกาะเมืองทางด้านเหนือ แคบจนคนสองฝั่งคุยกันได้',
  },
}; // prettier-ignore
