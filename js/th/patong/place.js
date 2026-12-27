export const place = {
  id: 'patong',
  name: 'Patong Beach and Bangla Road',
  local: 'หาดป่าตอง · ถนนบางลา',
  lon: 98.295,
  lat: 7.894,
  arrive: { of: 'patong', x: 27.6, z: 3.2, yaw: 97 }, // where a visitor stands first, and which way they look
  yaw: 0,
  reach: 1400,
  pads: [{ x: 0, z: 0, r: 2, y: 0, soft: 4 }],
  // prettier-ignore
  clear: [
    // the sand and the shallows: what lies there is ours, not the ordinary beach of the map
    { poly: [[-36, -200], [-54, -150], [-73, -100], [-92, -50], [-109, 0], [-125, 50], [-148, 100], [-168, 150], [-188, 200], [-215, 250], [-138, 260], [-83, 152], [-26, 33], [-13, 6], [-28, -7], [-14, -66], [8, -121], [56, -250]], grass: true }, // prettier-ignore
    [[38.8, -5.4], [72.8, 6.8], [139.7, 27.7], [208.6, 40.9], [284, 60.9], [283.9, 65], [317.8, 74], [325.3, 37.8], [292.7, 16.7], [234.7, 1.2], [226.5, 28], [192.6, 23.2], [174.6, 13.2], [128.2, 0.8], [131.4, -14.9], [117.8, -18.5], [108.4, -2.4], [43.9, -24.7]],
    [[32, 4.6], [57.5, 10], [176, 46.7], [196.5, 55.2], [210.2, 66.1], [226.3, 75.6], [236.6, 68], [311.7, 89], [329.8, 94.8], [327.5, 103.5], [305, 114.1], [275.1, 117.5], [226.8, 104.7], [218.1, 106.5], [198, 115.7], [183.5, 111.8], [192.4, 70.7], [169.2, 64.5], [171.3, 56.8], [148.7, 48.2], [58.3, 22.6], [29.5, 13.9]],
    { poly: [[39.1, -10.4], [36, 5.3], [60.8, 12.9], [118, 31.3], [165.8, 46], [200.1, 57.2], [330.8, 95.1], [335.7, 76.7], [285.2, 64.3], [205, 38.9], [159.5, 30.9], [120.9, 20.6], [73.6, 3.9]], roads: true },
    // the end of the street, up to the road behind; the yard with the trucks
    { poly: [[331.1, 78.2], [363.5, 86.8], [360.3, 99.0], [327.9, 90.4]], roads: true }, // prettier-ignore
    { poly: [[189.2, 34.0], [221.1, 42.5], [228.2, 14.0], [196.8, 5.6]], roads: true }, // prettier-ignore
    [[-40, -30], [10, -30], [8, 12], [-30, 24]],
    // hotels and restaurants beside the road, built anew on their outlines
    [[17, 40], [47, 51], [56, 25], [27, 14.5]], [[48, 54], [17, 41], [6.5, 67], [38, 80]], [[33, 79], [0, 62], [-7.5, 77], [25, 93]], [[22, 103], [5, 140], [42, 157], [59, 120]], [[-28, 120], [-46, 155], [-3.5, 177], [14.5, 142]], [[38, -35], [6, -52], [-5.5, -31], [25, -15.5]], [[62, -73], [22.5, -92], [17, -80], [57, -62]], [[55, -61], [17.5, -79], [10.5, -63], [48, -46]],
  ],
  // under the paving of the forecourt and of the street nothing grows
  ground: [
    { kind: 17, poly: [[29.4, -28.5], [47.2, -23.8], [44.5, 8.5], [31.1, 16.4], [21.3, 13.8]] }, // prettier-ignore
    { kind: 17, poly: [[39.1, -10.4], [36, 5.3], [60.8, 12.9], [118, 31.3], [165.8, 46], [200.1, 57.2], [330.8, 95.1], [335.7, 76.7], [285.2, 64.3], [205, 38.9], [159.5, 30.9], [120.9, 20.6], [73.6, 3.9]] }, // prettier-ignore
  ],
  about:
    'Three kilometres of sand under green hills. A century ago Patong was a bay of rice fields and coconuts that could be reached only over the ridge; now Bangla Road closes to cars every evening and becomes one long promenade of music and light.',
};
