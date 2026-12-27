export const place = {
  id: 'phanan-choeng',
  name: 'Wat Phanan Choeng',
  local: 'วัดพนัญเชิงวรวิหาร',
  lon: 100.57875,
  lat: 14.34423,
  yaw: 174,
  arrive: { x: -60, z: -5, yaw: 90 }, // where a visitor stands first, and which way they look
  reach: 2200,
  level: 4.33, // the zero the land gave it, said so that it stays there
  pads: [{ poly: [[-88, -42], [36, -44], [36, 38], [-40, 40], [-68, 36], [-88, 24]], y: 0, soft: 7 }],
  clear: [
    [[-84, -41], [35.5, -42.5], [35.5, 37], [-40, 38.5], [-66, 34], [-84, 20]],
    { poly: [[-98, 33], [-53, 43], [4, 46], [130, 49], [130, 60], [4, 57], [-53, 53], [-98, 43]], grass: true },
  ],
  replaces: [],
  about: {
    en: 'Older than the city itself: its great image was made in 1324, twenty-six years before Ayutthaya was founded. It is 19 metres high and fills its hall up to the roof. Where the Pa Sak meets the Chao Phraya, people come by boat to light incense, to feed the fish and to visit the shrine of the Chinese princess Soi Dok Mak.',
    th: 'วัดเก่าแก่กว่ากรุงศรีอยุธยา หลวงพ่อโตสร้างเมื่อ พ.ศ. 1867 ก่อนตั้งกรุง 26 ปี สูง 19 เมตร เต็มความสูงของวิหาร ตั้งอยู่ตรงที่แม่น้ำป่าสักบรรจบแม่น้ำเจ้าพระยา ผู้คนมาทางเรือเพื่อไหว้พระ ให้อาหารปลา และสักการะศาลเจ้าแม่สร้อยดอกหมาก',
  },
}; // prettier-ignore
