// The old market street of Lampang on the Wang. x runs along it (down to the White Bridge), the river lies towards -z.
export const place = {
  id: 'kad-kong-ta',
  name: 'Kad Kong Ta, Lampang',
  local: 'กาดกองต้า',
  lon: 99.499987,
  lat: 18.291953,
  yaw: -33.2,
  arrive: { x: -70, z: 1.4, yaw: 88 },
  reach: 1300,
  pads: [{ poly: [[-124, -23], [124, -23], [124, 23], [-124, 23]], y: 0, soft: 6 }],
  clear: [
    [[-123, -22], [-34, -22], [-34, -3.2], [-123, -3.2]],
    [[-27, -22], [21, -22], [21, -4], [-27, -4]],
    [[27, -22], [120.5, -22], [120.5, -4.2], [27, -4.2]],
    [[-121, 4.6], [-32.2, 4.6], [-32.2, 22], [-121, 22]],
    [[-28, 4.6], [25.4, 2.4], [25.4, 22], [-28, 22]],
    [[32.6, 1.6], [126, 2.8], [124.5, 22], [32.6, 22]],
    [[121, -9], [146, -4], [148, -34], [130, -36]], [[148, -118], [168, -114], [172, -146], [150, -150]], // the heads of the bridge
    { poly: [[-122, -4], [122, -4.6], [122, 3], [-122, 4.4]], parked: true },
  ],
  about:
    'When teak went down the Wang on rafts, Burmese, Chinese and northern merchants built their houses in this street behind the landing. Horse carriages still pass their carved balconies, and on weekend evenings the street is a market.',
}; // prettier-ignore
