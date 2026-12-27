// The rock in the bed of the Mekong below the village of Song Khon. 0 is the river in the dry season, 112 m above the sea; the origin is the pool
// the open map calls the Emerald Pool, a few minutes' walk from the car park.
export const place = {
  id: 'sam-phan-bok',
  name: 'Sam Phan Bok',
  local: 'สามพันโบก',
  lon: 105.40207,
  lat: 15.793,
  yaw: 0,
  arrive: { of: 'sam-phan-bok', x: 61, z: 11, y: 2.4, yaw: 286 }, // where a visitor stands first, and which way they look
  level: 112,
  reach: 3000,
  gates: [[-1359, -2077]], // the northern landing: whoever comes from there finds the boats as well // prettier-ignore
  relief: [-1761.2, -2176.8, 1638.8, 1623.2],
  clear: [{ poly: [[-1626,-2162],[-1626,-1982],[-1576,-1942],[-1586,-1832],[-1506,-1812],[-1546,-1732],[-1466,-1572],[-1496,-1522],[-1436,-1462],[-1446,-1362],[-1306,-1142],[-1276,-962],[-1126,-772],[-1196,-712],[-1116,-602],[-926,-532],[-836,-452],[-846,-392],[-736,-372],[-686,-312],[-406,-162],[-186,48],[-156,188],[154,448],[474,638],[724,728],[754,788],[844,788],[934,868],[1024,848],[1094,888],[1104,938],[1154,928],[1424,1078],[1384,1138],[1524,1278],[1564,1378],[1614,1398],[1624,-22],[1494,-232],[1434,-202],[1354,-262],[1384,-292],[1364,-342],[1144,-382],[1044,-452],[914,-452],[824,-352],[724,-322],[604,-402],[434,-602],[334,-802],[294,-782],[184,-932],[4,-972],[-26,-1032],[-196,-1132],[-186,-1232],[-256,-1262],[-226,-1312],[-376,-1502],[-416,-1502],[-426,-1452],[-506,-1412],[-486,-1512],[-516,-1542],[-476,-1592],[-526,-1612],[-526,-1662],[-486,-1722],[-736,-2052],[-746,-2162]], roads: true }, { poly: [[-776, -276], [-754, -248], [-665, -318], [-687, -346]], roads: true }], // prettier-ignore
  // trodden: before the stalls and down to the rock
  ground: [
    {
      poly: [
        [-762, -268],
        [-758, -262],
        [-676, -328],
        [-681, -334],
      ],
      kind: 6,
    },
    {
      poly: [
        [-738, -290],
        [-718, -270],
        [-702, -286],
        [-722, -306],
      ],
      kind: 6,
    },
  ],
  about:
    'Three thousand holes: every rainy season the Mekong turns stones in the hollows of its sandstone bed, and in the dry months the rock lies open, full of round pools. Among them people have found a mouse with round ears and a heart.',
};
