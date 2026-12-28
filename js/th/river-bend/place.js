import { BANKS } from '../ayutthaya/banks-data.js';
export const place = {
  id: 'river-bend',
  name: 'Chao Phraya at Phutthaisawan',
  local: 'แม่น้ำเจ้าพระยา หน้าวัดพุทไธศวรรย์',
  lon: 100.553210,
  lat: 14.341251,
  yaw: 0,
  arrive: BANKS['bend'].arrive, // on a landing, the look along the water
  reach: 2200,
  beside: true, // surroundings: it never takes the stand of a temple (js/th/index.js)
  level: BANKS['bend'].level, // the water
  clear: BANKS['bend'].clear, // the strips of the wooden houses
  about: {
    en: 'Between two old temples the river runs broad and slow. In the evening the lamps of the wooden houses and rafts lie on the water. The houses here are an arrangement; no map draws them one by one.',
    th: 'แม่น้ำช่วงระหว่างวัดเก่าสองวัด กว้างและไหลช้า ยามเย็นแสงไฟจากเรือนไม้และเรือนแพสะท้อนอยู่บนน้ำ',
  },
}; // prettier-ignore
