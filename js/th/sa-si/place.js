export const place = {
  id: 'sa-si',
  name: 'Wat Sa Si',
  local: 'วัดสระศรี',
  lon: 99.701338,
  lat: 17.019723,
  yaw: 261.5,
  level: 62.2, // the lake lies at 61.5
  arrive: { x: -80, z: 34, yaw: 67 }, // where a visitor stands first, and which way they look: across the lake
  reach: 1200,
  // the lake Traphang Trakuan, its two islands, and the pond in the larger one
  // prettier-ignore
  pads: [
    { poly: [[-103.5, 248.6], [-108.8, 52.2], [-71.7, 46.4], [-99.4, -104.4], [-124.1, -102.6], [-131.4, -173.6], [96.2, -195.7], [109, 123.3], [109.6, 241.5], [17.8, 244.6]], y: 0, soft: 12 }, // the bank, up to the kerb and to the end of the footbridge
    { poly: [[-121, -27], [-80, -27], [-70, 33], [-121, 33]], y: 0, soft: 4 },
    { poly: [[-103.5, 248.6], [-108.8, 52.2], [-71.7, 46.4], [-99.4, -104.4], [-124.1, -102.6], [-131.4, -173.6], [96.2, -195.7], [109, 123.3], [109.6, 241.5], [17.8, 244.6]], y: -2.4, soft: 1, dry: true, pool: -0.7 },
    { poly: [[63.8, -154.6], [61.3, -156.6], [15.5, -158.3], [-68.9, -151.4], [-71, -148.9], [-36.9, 56.5], [-34.1, 58.3], [46, 56.5], [47.8, 54.5]], y: 0, soft: 0.7 },
    { poly: [[21.4, 106.7], [22.9, 71.6], [21.1, 70.3], [-13.9, 70.9], [-15.9, 72.4], [-14.6, 106.4], [-13.3, 107.7], [19.7, 108.3]], y: 0, soft: 0.7 },
    { poly: [[-34, -128], [35.4, -129.6], [37.2, -33], [-32.6, -31.4]], y: -2.4, soft: 1, dry: true, pool: -0.7 },
  ],
  // prettier-ignore
  clear: [
    { poly: [[-103.5, 248.6], [-108.8, 52.2], [-71.7, 46.4], [-99.4, -104.4], [-124.1, -102.6], [-131.4, -173.6], [96.2, -195.7], [109, 123.3], [109.6, 241.5], [17.8, 244.6]], roads: true },
  ],
  replaces: ['Wat Sra Sri', 'วัดสระสี'],
  about:
    'A temple on two islands of the lake Traphang Trakuan. One comes over a long footbridge of planks: first the walking Buddha, then the bell of the chedi over the columns of its viharn, and, over a second bridge, the ordination hall alone in the water.',
};
