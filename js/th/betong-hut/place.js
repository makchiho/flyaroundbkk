// The spur over the town and the street behind it are those of the map; +z looks out over the town, 0 is the ground before the hut.
export const place = {
  id: 'betong-hut',
  name: 'The hut above the fog',
  local: 'กระท่อมเหนือหมอก เบตง',
  lon: 101.066048,
  lat: 5.77138,
  yaw: 210,
  arrive: { x: -4.4, z: 3.4, yaw: 24 }, // beside the bench, along the hut and out over the town
  level: 300.7,
  reach: 900,
  pads: [{ poly: [[-4.8, -4.6], [4.8, -4.6], [4.8, 4.2], [-4.8, 4.2]], y: 0, soft: 5, soil: 6 }], // prettier-ignore
  clear: [[[-8, -12], [8, -12], [11, 26], [-11, 26]]], // prettier-ignore
  about: 'A plank hut, a wireless and a mast. Before sunrise the town below lies under fog, and up here it is already light.',
};
