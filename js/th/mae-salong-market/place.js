export const place = {
  id: 'mae-salong-market',
  name: 'The morning market of Mae Salong',
  local: 'ตลาดเช้าดอยแม่สลอง',
  lon: 99.660651,
  lat: 20.159761,
  yaw: 213.5, // the street runs level along the hill, x along it; +z looks down over the tea into the valley
  arrive: { of: 'mae-salong', x: 9.5, z: 0.6, yaw: 82 }, // where a visitor stands first, and which way they look
  level: 920.3,
  reach: 1800,
  pads: [
    { poly: [[-39, -17], [39, -17], [40, 6], [14, 7], [-16, 7], [-38, 13]], y: 0, soft: 9, soil: 7 }, // prettier-ignore
    { x: 0, z: 0, r: 5, y: 0, soft: 3 },
  ],
  clear: [
    { poly: [[-44, -34], [22, -34], [40, -20], [36.5, 4], [30, 16], [-44, 16]], roads: true }, // prettier-ignore
    // the view into the valley stays open
    { poly: [[-44, 14], [34, 14], [44, 62], [-52, 62]], grass: true }, // prettier-ignore
  ],
  ground: [{ poly: [[-40, -18], [40, -18], [40, 7], [-40, 13]], kind: 7 }], // prettier-ignore
  about:
    'Before it is light the women come up from the villages below, with what grew in the garden and in the forest, and by nine they are gone. The noodles, the dough sticks and the red lanterns came over the mountains from Yunnan.',
};
