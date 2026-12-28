import { BANKS } from '../ayutthaya/banks-data.js';
export const place = {
  id: 'river-south',
  name: 'Chao Phraya below the Old City',
  local: 'แม่น้ำเจ้าพระยา ท้ายเกาะเมืองอยุธยา',
  lon: 100.568544,
  lat: 14.346664,
  yaw: 0,
  arrive: BANKS.south.arrive, // on a landing, the look along the water
  reach: 2200,
  beside: true, // surroundings: it never takes the stand of a temple (js/th/index.js)
  level: BANKS.south.level, // the water
  clear: BANKS.south.clear, // the strips of the wooden houses
  about: {
    en: 'The great river passes south of the old city. People have lived on its water for centuries, in wooden houses on stilts and on rafts. The houses here are an arrangement; no map draws them one by one.',
    th: 'แม่น้ำสายใหญ่ไหลผ่านทางใต้ของเกาะเมือง ผู้คนอยู่กับน้ำมาหลายร้อยปี ทั้งเรือนไม้ใต้ถุนสูงและเรือนแพ',
  },
}; // prettier-ignore
