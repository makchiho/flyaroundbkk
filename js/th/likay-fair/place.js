// A made-up temple fair in the old town. The zero is the middle of the ground; the stage stands at -z and looks at the street, to +z.
export const place = {
  id: 'likay-fair',
  name: 'Temple Fair',
  local: 'งานวัด',
  lon: 100.505213,
  lat: 13.752992,
  arrive: { x: -5.5, z: 3, yaw: 12 }, // where a visitor stands first, and which way they look
  yaw: -90,
  arrive: { x: 1.5, z: 4, y: 0.02, yaw: 357 }, // where a visitor stands first, and which way they look
  reach: 900,
  pads: [{ poly: [[-12, -29], [12, -29], [12, 40], [-12, 40]], y: 0, soft: 5 }], // prettier-ignore
  clear: [[[-13, -30], [13, -30], [13, 41], [-13, 41]]], // prettier-ignore
  ground: [{ poly: [[-12, -29], [12, -29], [12, 40], [-12, 40]], kind: 7 }], // prettier-ignore
  about: 'Three nights a year the ground behind the temple has a stage, a wheel and more bulbs than the rest of the district.',
};
