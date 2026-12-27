// A made-up take-off place for paramotors on a ridge above Pai. The zero is where one begins to run; -z goes down the slope, towards the sunrise.
export const place = {
  id: 'pai-launch',
  name: 'Ridge above Pai',
  local: 'สันเขาเหนือปาย',
  lon: 98.360153,
  lat: 19.457886,
  arrive: { x: 2.5, z: 8, yaw: 352 }, // where a visitor stands first, and which way they look
  yaw: 115,
  reach: 900,
  pads: [],
  // no trees where a wing has to come up
  clear: [{ poly: [[-13, 15], [13, 15], [16, -20], [24, -60], [34, -105], [-34, -105], [-24, -60], [-16, -20]], grass: true }], // prettier-ignore
  ground: [
    // the first that fits counts
    { poly: [[-1.6, 9], [1.6, 9], [2.6, -6], [2.2, -26], [-2.2, -26], [-2.6, -6]], kind: 7 }, // trodden by many feet
    { poly: [[-13, 15], [13, 15], [16, -20], [24, -60], [34, -105], [-34, -105], [-24, -60], [-16, -20]], kind: 3 }, // grass
  ], // prettier-ignore
  about: 'At first light the valleys lie full of fog, and whoever has a wing runs eight steps down the grass.',
};
