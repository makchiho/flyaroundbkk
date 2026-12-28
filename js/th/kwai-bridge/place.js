export const place = {
  id: 'kwai-bridge',
  name: 'Bridge over the River Kwai',
  local: 'สะพานข้ามแม่น้ำแคว',
  lon: 99.503617,
  lat: 14.040698,
  yaw: 206.4,
  level: 32, // the banks and the deck; the river lies some eight metres and a half lower
  arrive: { of: 'kwai', x: 9.5, z: 132, yaw: -13 }, // where a visitor stands first, and which way they look: the square at the bridgehead
  reach: 2600,
  // prettier-ignore
  pads: [
    // the square at the bridgehead, the terrace along the river below it, and the far bank with the viaduct
    { poly: [[-38, 124], [-14, 118], [44, 118], [44, 134], [27, 157], [18, 198], [-18, 198], [-24, 154], [-38, 150]], y: 0, soft: 13 },
    { poly: [[-36, 98], [32, 98], [32, 106], [-36, 106]], y: -3.2, soft: 6 },
    { poly: [[-13, -205], [13, -205], [13, -128], [-13, -128]], y: -2.4, soft: 16 },
    { poly: [[-5, -128], [5, -128], [5, -121.5], [-5, -121.5]], y: 0, soft: 4 },
    // the bed of the river under the bridge
    { poly: [[-160, 40], [-100, 46], [-40, 57], [0, 61], [40, 61], [100, 70], [160, 90], [160, 8], [100, -1], [60, -13], [20, -21], [-20, -33], [-60, -41], [-100, -58], [-160, -63]], y: -11.5, soft: 8, cap: true },
  ],
  // prettier-ignore
  clear: [
    { poly: [[-7, -210], [7, -210], [7, 200], [-7, 200]], roads: true },
    [[-40, 40], [-20, 116], [44, 116], [74, 108], [80, 60], [20, 50]], [[-66, 58], [-26, 58], [-26, 98], [-66, 90]],
    [[-26, 118], [40, 118], [26, 198], [-18, 198]],
  ],
  replaces: ['Death Railway viaduct', 'สะพานข้ามแม่น้ำแคว'],
  about:
    'Eleven spans carried the railway to Burma over this river; three of them were lost, and two straight ones stand in their place between the curved. Prisoners of war and labourers from all over Asia built the line in 1942 and 1943, and a great many of them died. People come to walk across, slowly.',
};
