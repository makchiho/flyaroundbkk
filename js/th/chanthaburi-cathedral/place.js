// The cathedral of Chanthaburi: a long pale nave on the east bank, its front with the two spires towards the river. +z is that front.
// Where it stands and how long and wide it is comes from the map; heights and ornament are estimates.
export const place = {
  id: 'chanthaburi-cathedral',
  name: 'Chanthaburi Cathedral',
  local: 'อาสนวิหารพระนางมารีอาปฏิสนธินิรมล',
  lon: 102.118663,
  lat: 12.609207,
  arrive: { x: 3, z: 58, yaw: 356, pitch: 0.36 }, // where a visitor stands first, and which way they look
  yaw: 64.5,
  reach: 2600,
  pads: [{ poly: [[-16, -36], [16, -36], [16, 46], [-16, 46]], y: 0, soft: 8 }], // prettier-ignore
  clear: [[[-17, -37], [17, -37], [17, 40], [-17, 40]]], // prettier-ignore
  ground: [{ poly: [[-13, 30], [13, 30], [13, 46], [-13, 46]], kind: 7 }], // prettier-ignore
  about: 'Families who came from Vietnam three centuries ago built a chapel here, and then four more, each larger than the last.',
};
