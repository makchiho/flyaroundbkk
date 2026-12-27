export const place = {
  id: 'chao-phrom',
  name: 'The riverside market of Chao Phrom',
  local: 'ตลาดท่าน้ำเจ้าพรหม',
  lon: 100.5804539,
  lat: 14.35801,
  yaw: 355.4, // +x along the street, out over the water to the pier of the island boat
  arrive: { x: -5.4, z: -0.9, yaw: 88 },
  reach: 700,
  level: 5.5, // the street
  lay: true, // the monks come at dawn, not to shop
  clear: [
    [[2, -18.2], [10.8, -18.2], [10.8, -3.6], [2, -3.6]],
    [[1.6, 3.6], [9.6, 3.6], [9.6, 18.2], [1.6, 18.2]],
  ],
  about: {
    en: 'Where the street of the market comes to an end over the Pa Sak, two decks on piles stand out over the bank. The island boat ties up below; above it there are noodles by the rail, vegetables from the boats and roti sai mai, the sweet everybody takes home from Ayutthaya. The decks and the stalls are made up, the street and its end are real.',
    th: 'ปลายถนนที่ตลาดเจ้าพรหมริมแม่น้ำป่าสัก มีก๋วยเตี๋ยว ผักสด และโรตีสายไหม ของฝากจากอยุธยา',
  },
}; // prettier-ignore
