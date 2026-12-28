// The dinosaurs of Phu Wiang: a pit under a roof at the end of the park's road, and two of concrete on the way there. +z looks to the road.
export const NECK = [0, 0, 0]; // [x, z, turn], set below from the road
export const HUNTER = [0, 0, 0];
const E0 = 179905, N0 = 327046, A = (159.5 * Math.PI) / 180; // prettier-ignore
/** place coordinates of country metres near the park */
export const here = (E, N) => { const e = E - E0, n = N - N0; return [e * Math.cos(A) - n * Math.sin(A), -e * Math.sin(A) - n * Math.cos(A)]; }; // prettier-ignore
/** turn (degrees) with which +z of a thing looks along the bearing b */
const facing = (b) => 180 - b - 159.5;
{
  // beside the road, looking at who comes from the museum: [E, N, bearing of the way it faces]
  const [a, b] = here(181204, 327292),
    [c, d] = here(180596, 327456);
  NECK.splice(0, 3, a, b, facing(185));
  HUNTER.splice(0, 3, c, d, facing(178));
}
export const place = {
  id: 'phu-wiang',
  name: 'The Dinosaurs of Phu Wiang',
  local: 'ไดโนเสาร์ภูเวียง',
  lon: 102.238085,
  lat: 16.680783,
  yaw: 159.5,
  arrive: { x: 9, z: 14, yaw: 0 },
  reach: 2600,
  pads: [
    { poly: [[-11, -8], [11, -8], [11, 12], [-11, 12]], y: 0, soft: 9, soil: 6 }, // prettier-ignore
    { poly: [[-6.7, -4], [6.7, -4], [6.7, 4], [-6.7, 4]], y: -1.9, soft: 0.5, soil: 7 }, // prettier-ignore
  ],
  clear: [
    { poly: [[-12, -9], [13, -9], [13, 34], [-12, 34]], grass: false }, // prettier-ignore
    ...[NECK, HUNTER].map(([x, z]) => ({ poly: [[x - 12, z + 12], [x + 12, z + 12], [x + 12, z - 10], [x - 30, z - 48], [x - 46, z - 34]], grass: true })), // prettier-ignore
  ],
  replaces: [],
  about:
    'In 1976 a geologist looking for uranium found a bone instead. Since then the hills of Phu Wiang have given up five new kinds of dinosaur.',
};
