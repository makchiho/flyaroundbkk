export const place = {
  id: 'pai-view',
  name: 'The bend with a view',
  local: 'จุดชมวิวทางไปปาย',
  lon: 98.613388,
  lat: 19.278559,
  yaw: 0,
  arrive: { x: 14.5, y: 3, z: 37, yaw: 153 }, // where a visitor stands first, and which way they look: the swing and the valley behind it
  reach: 1500,
  // prettier-ignore
  pads: [
    // the knoll south of the road, with a lap for cars beside the road; the origin is the road itself
    { x: 0, z: 0, r: 4, y: 0, soft: 6 },
    { poly: [[-70, 78], [-20, 74], [48, 72], [64, 96], [-10, 112], [-80, 98]], y: -8, soft: 24, cap: true },
    { poly: [[-58, 26], [34, 14], [46, 20], [41, 45], [12, 49], [-40, 48], [-62, 42]], y: 3, soft: 15 },
    // the way in, where road and knoll are nearly level
    { poly: [[-84, 20.4], [-62, 21.6], [-60, 27], [-80, 27]], y: 2.05, soft: 5 },
    { poly: [[-62, 23.4], [-56, 24], [-55, 32], [-61, 31]], y: 2.6, soft: 4 },
    { poly: [[140, -56], [172, -61], [208, -54], [213, -30], [200, -15], [160, -17], [137, -26]], y: 6.4, soft: 14, soil: 7 },
  ],
  // prettier-ignore
  clear: [[[-88, 18.5], [-64, 20], [34, 9], [52, 16], [62, 74], [110, 190], [20, 230], [-90, 190], [-76, 60]], [[128, -64], [218, -64], [218, -10], [128, -10]]],
  about:
    'Seven hundred and some bends lie between Chiang Mai and Pai, and at this one everybody stops: coffee in a hut of bamboo, a swing over the valley, and up the road a hill village with its maize hung out to dry.',
};
