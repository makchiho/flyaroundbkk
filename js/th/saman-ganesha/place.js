// Wat Saman Rattanaram by the Bang Pakong: the spot, the size of the base and the bank are the open map's (OpenStreetMap, Overture); that he looks to
// the yard, and the yard itself, are our reading of it. The measures, 16 high and 22 long, are those that are commonly given.
export const place = {
  id: 'saman-ganesha',
  name: 'The Pink Ganesha of Wat Saman',
  local: 'พระพิฆเนศปางเสวยสุข วัดสมานรัตนาราม',
  lon: 101.141578,
  lat: 13.701455,
  yaw: 84, // he looks west (+z), the river flows behind him; +x is where his feet are
  arrive: { of: 'saman-ganesha', x: 2.5, z: 26, yaw: 84, pitch: 0.12 },
  reach: 1500,
  pads: [{ poly: [[-21, -18], [21, -18], [21, 12.5], [-21, 12.5]], y: 0, soft: 4 }], // prettier-ignore
  clear: [
    { poly: [[-19.5, -28], [27, -28], [27, 12.6], [-19.5, 12.6]] }, // prettier-ignore
    { poly: [[-19, 12], [30, 12], [30, 50], [-19, 50]] }, // prettier-ignore
    { poly: [[-19, 10], [32, 10], [32, 50], [-19, 50]], parked: true }, // prettier-ignore
  ],
  about:
    'He has eaten well and lies down by the river: the god of beginnings, in no hurry to begin. People do not bother him directly. They tell the mouse, who has his ear at night.',
}; // prettier-ignore
