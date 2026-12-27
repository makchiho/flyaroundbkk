export const place = {
  id: 'songkhla-old-town',
  name: 'Songkhla Old Town',
  local: 'เมืองเก่าสงขลา',
  lon: 100.588723,
  lat: 7.197889,
  yaw: 348.9, // z runs down Nakhon Nok Road, the lake lies to the left (-x)
  arrive: { of: 'songkhla-town', x: -5.6, z: -9.2, yaw: 188, pitch: 0.02 }, // where a visitor stands first, and which way they look
  views: [{ of: 'songkhla-pier', x: -86, z: -7.2, y: 0.1, yaw: 268 }], // the pier, where the sun goes down behind the roof at its end
  reach: 1300,
  level: 1.9, // the street over the lake
  pads: [
    { poly: [[-48, -98], [26, -98], [26, 100], [-27, 100], [-27, 0], [-48, 0]], y: 0, soft: 8, cap: true },
    { poly: [[-140, -90], [-47.9, -90], [-47.9, 0.35], [-27.5, 0.35], [-27.5, 96], [-140, 96]], y: -3.6, soft: 1 },
    { poly: [[-47.5, -90], [22, -90], [22, 96], [-27.1, 96], [-27.1, -0.05], [-47.5, -0.05]], y: 0, soft: 0.3 },
    { poly: [[-47.6, -66], [-4.9, -66], [-4.9, -15.6], [-47.6, -15.6]], y: -0.6, soft: 0.4, soil: 7 }, // under the floors of mill and quay; the setts of the lane follow the land
    { poly: [[150, 47], [201, 47], [201, 158], [178, 158], [178, 141], [150, 141]], y: 2.45, soft: 4 }, // Nang Ngam Road, 180 m inland
    { x: 0, z: 0, r: 3, y: 0, soft: 0.8 },
  ],
  clear: [
    [[153, 49], [173, 49], [173, 139.5], [153, 139.5]],
    [[176.5, 49], [196, 49], [196, 74], [176.5, 74]],
    [[176.5, 80.5], [196, 80.5], [196, 137], [203, 137], [203, 156.6], [180, 156.6], [180, 139.5], [176.5, 139.5]],
    { poly: [[169, 49], [180, 49], [180, 139.5], [169, 139.5]], parked: true },
    [[-60, -67], [-2, -67], [-2, 78], [-46, 78], [-46, 1], [-60, 1]],
    [[2, -62], [23, -62], [23, 40.5], [2, 40.5]],
    [[2, 48.5], [21, 48.5], [21, 77], [2, 77]],
    { poly: [[-6.5, -67], [6, -67], [6, 78], [-6.5, 78]], parked: true },
  ],
  about:
    'More than two hundred years old, half Chinese, half European, with its back to the lake. The red rice mill is at rest; its doors stand open and one walks through it to the pier.',
}; // prettier-ignore
