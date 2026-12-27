export const place = {
  id: 'phutthaisawan',
  name: 'Wat Phutthaisawan',
  local: 'วัดพุทไธศวรรย์',
  lon: 100.558745,
  lat: 14.33981,
  yaw: 250,
  arrive: { x: 14, z: 21, yaw: 326, pitch: 0.45 }, // where a visitor stands first, and which way they look
  reach: 1800,
  whole: true, // the bank slopes: the way from the pier wants the true height of the land
  level: 3.56, // the zero the land gave it, said so that it stays there
  pads: [{ poly: [[-43, -83], [42, -85.5], [44.5, -18], [50, 107], [-42, 107]], y: 0, soft: 7 }],
  clear: [
    [[-43, -83], [42, -85.5], [44.5, -18], [50, 107], [-42, 107]],
    [[44, -30], [60, -30], [65.5, 12], [65.5, 17], [62, 24], [47, 24]],
    { poly: [[8, -124], [13, -124], [14.4, -86], [9.4, -86]], grass: true }, // the way to the gate in the west
    { poly: [[-4, 106], [8, 106], [8, 147], [1.6, 147], [-1, 124]], grass: true }, // and in the east
  ],
  replaces: [],
  about: {
    en: 'A temple on the south bank, across the river from the old island, which came through the fall of the city in 1767 almost unharmed. Its white prang stands in a cloister with rows of gilded images. Monks live here still, and the island boat stops before the gate.',
    th: 'วัดริมแม่น้ำฝั่งใต้ ตรงข้ามเกาะเมือง รอดพ้นจากการเสียกรุงเมื่อ พ.ศ. 2310 มาได้เกือบสมบูรณ์ พระปรางค์สีขาวตั้งอยู่กลางระเบียงคดที่มีพระพุทธรูปปิดทองเรียงราย ปัจจุบันยังมีพระสงฆ์จำพรรษา และเรือชมเกาะเมืองจอดหน้าประตูวัด',
  },
}; // prettier-ignore
