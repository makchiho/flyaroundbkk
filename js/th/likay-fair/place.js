// A made-up temple fair in the yard of the temple at the foot of the Golden Mount, where the best known one of the city is really held. The zero is the
// middle of the ground; the stage stands at -z and looks at the temple's street, to +z. The wheel stands in the lane beside the hall, at -x.
export const place = {
  id: 'likay-fair',
  name: 'Temple Fair',
  local: 'งานวัด',
  lon: 100.507773,
  lat: 13.75407,
  yaw: -90,
  arrive: { x: 1.5, z: 4, y: 0.02, yaw: 357 }, // where a visitor stands first, and which way they look
  reach: 900,
  pads: [{ poly: [[-11, -28.5], [11, -28.5], [11, 11], [-11, 11]], y: 0, soft: 3 }], // prettier-ignore
  clear: [[[-10, -28], [10.5, -28], [10.5, 11], [-10, 11]], [[-32, -29], [-10, -29], [-10, -13], [-32, -13]]], // prettier-ignore
  about: 'Three nights a year the yard below the Golden Mount has a stage, a wheel and more bulbs than the rest of the district.',
};
