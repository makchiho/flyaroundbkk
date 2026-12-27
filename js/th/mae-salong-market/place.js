export const place = {
  id: 'mae-salong-market',
  name: 'The morning market of Mae Salong',
  local: 'ตลาดเช้าดอยแม่สลอง',
  lon: 99.625942,
  lat: 20.166008,
  yaw: 322, // along the real lane of the market, level along the hill; +z looks down over the roofs of the main street into the valley
  arrive: { x: 9.5, z: 0.6, yaw: 82 }, // where a visitor stands first, and which way they look
  level: 1129.4,
  reach: 1800,
  pads: [
    { poly: [[-39, -17], [39, -17], [40, 6], [14, 7], [-16, 7], [-38, 13]], y: 0, soft: 9, soil: 7 }, // prettier-ignore
    { x: 0, z: 0, r: 5, y: 0, soft: 3 },
    // the ramp down to the lane from the main street
    ...[[40.6, 9, -1.4], [43.4, 14.4, -2.6], [46.4, 19.8, -3.9], [49.8, 25.2, -5.2], [53.4, 31, -6.8], [57.4, 37.2, -8.6]].map(([x, z, y]) => ({ x, z, r: 3.2, y, soft: 3.4 })), // prettier-ignore
  ],
  clear: [
    { poly: [[-41, -24], [22, -30], [37, -14], [36.5, 4], [30, 16], [-41, 14]], roads: true, parked: true }, // prettier-ignore
    // the last piece of the lane from below: its own profile lies 3 m under the street, so it ends where the slope is as low
    { poly: [[33, -5], [39, -5], [48, 18], [42, 22], [33, 12]], roads: true, parked: true }, // prettier-ignore
    // the one house whose front steps would stand across the gate
    [[40, -5], [56, -5], [56, 3], [40, 3]], // prettier-ignore
    // the view into the valley stays open
    { poly: [[-22, 14], [30, 14], [36, 42], [-26, 42]], grass: true }, // prettier-ignore
  ],
  ground: [{ poly: [[-41, 7], [40, 7], [58, 38], [36, 42], [-26, 42], [-41, 20]], kind: 2 }, { poly: [[-40, -18], [40, -18], [40, 7], [-40, 13]], kind: 7 }], // prettier-ignore
  about:
    'Before it is light the women come in from the villages round about, with what grew in the garden and in the forest, and by nine they are gone. The noodles, the dough sticks and the red lanterns came over the mountains from Yunnan.',
};
