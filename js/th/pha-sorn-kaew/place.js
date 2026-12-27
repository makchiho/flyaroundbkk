// The five images look south-east, away from the crest of the ridge. 0 is the slope under the middle of their terrace, the court lies 4 m higher.
export const place = {
  id: 'pha-sorn-kaew',
  name: 'Wat Pha Sorn Kaew',
  local: 'วัดพระธาตุผาซ่อนแก้ว',
  lon: 101.050911,
  lat: 16.790271,
  yaw: 322.6,
  arrive: { of: 'pha-sorn-kaew', x: 6, z: 33.5, y: 4.03, yaw: 351, pitch: 0.26 }, // where a visitor stands first, and which way they look
  reach: 9000,
  pads: [
    { x: -71.5, z: 87, r: 33, y: 10, soft: 11 },
    { poly: [[-22, -38], [17, -38], [17, 38], [-22, 38]], y: 4, soft: 8, soil: 3 },
  ], // prettier-ignore
  clear: [
    [[-21, -39], [21, -39], [21, 39], [-21, 39]],
    [[-88, 60], [-58, 60], [-46, 80], [-44, 98], [-60, 114], [-86, 114], [-98, 98], [-98, 74]],
    [[-66, 56], [-52, 62], [-38, 44], [-50, 36]],
  ], // prettier-ignore
  replaces: ['Sitting Buddha Statue', 'Wat Phra That Pha Sorn Kaew', 'วัดพระธาตุผาซ่อนแก้ว'],
  about:
    'Five white images of the Buddha, each sitting before the next larger one, look out over the hills of Khao Kho. On the height beside them stands a chedi covered with broken pottery, tiles and coloured glass.',
};
