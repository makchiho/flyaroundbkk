export const place = {
  id: 'golden-triangle',
  name: 'The Golden Triangle at Sop Ruak',
  local: 'สามเหลี่ยมทองคำ สบรวก',
  lon: 100.082983,
  lat: 20.35251,
  yaw: 270, // towards the Mekong and the morning
  level: 370.5,
  reach: 2500,
  pads: [
    // the heights of the map reach over the road here: a shelf for the road at the foot of the hill, then the bed of the river, then the terrace on its bank
    { poly: [[-34, -34], [-34, 14], [62, -10], [62, -62], [12, -34], [-14, -30]], y: 0, soft: 34 }, // prettier-ignore
    { poly: [[62, -62], [62, -34], [106, -70], [106, -108]], y: 1, soft: 30 }, // prettier-ignore
    { poly: [[106, -108], [106, -80], [181, -138], [181, -168]], y: 4, soft: 26 }, // prettier-ignore
    { poly: [[-66, 15], [-40, 27], [-20, 34], [8, 35], [30, 26], [48, 10], [112, -40], [150, -66], [200, -84], [230, -90], [230, 230], [-66, 230]], y: -15, soft: 3, cap: true }, // prettier-ignore
    { x: 0, z: 0, r: 8, y: 0, soft: 3 },
    { poly: [[-64, -38], [-64, 13], [-40, 25], [-20, 32], [8, 33], [30, 24], [46, 9], [60, -8], [60, -40], [34, -30], [12, -16], [-1, -12], [-15, -12], [-35, -18]], y: 0, soft: 2.5 }, // prettier-ignore
    { x: -93, z: -13, r: 9, y: -1, soft: 6 },
    { x: 118.6, z: -182.5, r: 11, y: 26, soft: 14 }, // the viewpoint on the hill
    { x: 29, z: -130, w: 30, d: 28, turn: -13, y: 40, soft: 16 }, // the old temple above it
  ],
  clear: [
    { poly: [[-92, -34], [-92, 30], [-60, 22], [-58, -30]], grass: true }, // no house on the edge of the bank, beside the terrace
    { poly: [[104, -194], [134, -194], [142, -150], [120, -92], [84, -84], [44, -92], [74, -150]], grass: true }, // the view from the hill down to the rivers
    { poly: [[-60, -31], [-60, 12], [-40, 24.6], [-20, 32], [8, 33], [30, 24], [46, 9], [44, -30], [34, -27], [12, -15], [-1, -11], [-15, -11], [-35, -17]] }, // prettier-ignore
    { poly: [[-104, -24], [-104, -2], [-83, -2], [-83, -24]] }, // prettier-ignore
    { poly: [[108, -192], [108, -172], [128, -172], [128, -192]] }, // prettier-ignore
    { poly: [[10, -148], [48, -156], [56, -112], [18, -104]], roads: true }, // prettier-ignore
  ],
  replaces: [
    'Golden Triangle',
    'Seated Buddha In Golden Triangle',
    'ゴールデントライアングルパーク',
    'พระพุทธนวล้านตื้อ สามเหลี่ยมทองคำ',
    'Phra Chiang Saen Si Phaendin',
    'เรือแก้วกุศลธรรม. สามเหลี่ยมทองคำ',
    'Wat Phra That Phu Khao',
    'Two elefants',
    'Sop Ruak - the center of the Golden Triangle',
  ],
  about:
    'Here the brown Ruak runs into the Mekong. You stand in Thailand; the land between the two rivers is Myanmar, the far bank is Laos. A great golden image sits on a ship on the bank and looks out over the water.',
};
