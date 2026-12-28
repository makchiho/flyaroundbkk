export const place = {
  id: 'rawai',
  name: 'Rawai: the pier and the long-tails',
  names: ['Rawai Beach', 'Rawai Pier'],
  local: 'หาดราไวย์',
  lon: 98.3275,
  lat: 7.773,
  arrive: { x: 9, z: -219, y: 3.1, yaw: 159 }, // where a visitor stands first, and which way they look
  level: 0, // heights are metres above the sea
  reach: 1500,
  pads: [],
  // the promenade: nothing of the map's own grows on it
  clear: [
    [[-318, -48], [-286, -66], [-251, -83], [-214, -100], [-222, -117], [-258, -100], [-293, -82], [-326, -64]], // the water's edge there: no reeds // prettier-ignore
    // where the boats land in the morning, the catch is sorted and the nets lie: trodden sand
    [[-251.4, -96.2], [-255.1, -103.3], [-236.0, -112.5], [-232.5, -105.3]], // prettier-ignore
    [[-301.7, -69.7], [-306.1, -76.4], [-290.5, -84.8], [-286.9, -77.7]], // prettier-ignore
    [[-272.2, -85.3], [-275.9, -92.4], [-267.9, -96.6], [-264.2, -89.5]], // prettier-ignore
    // the sand and the shallows: what lies there is ours, not the ordinary beach of the map
    { poly: [[-386.1, -19.7], [-351.1, -41.7], [-301.0, -73.7], [-250.9, -99.8], [-200.9, -123.8], [-151.0, -149.7], [-101.0, -181.8], [-50.8, -204.8], [-0.7, -225.9], [49.2, -243.8], [99.1, -267.8], [126.0, -211.9], [73.2, -186.7], [21.8, -168.1], [-25.8, -148.1], [-71.1, -127.4], [-119.9, -96.1], [-173.2, -68.3], [-223.2, -44.3], [-269.9, -20.1], [-317.8, 10.6], [-353.1, 32.8]], grass: true }, // prettier-ignore
    // behind the seafood market, as far as the road
    { poly: [[-227.2, -126.7], [-212.8, -133.6], [-199.0, -140.6], [-183.0, -148.9], [-167.0, -157.2], [-170.5, -163.8], [-186.5, -155.5], [-202.4, -147.2], [-216.0, -140.4], [-230.5, -133.4]], grass: true }, // prettier-ignore
    // the roofs at the head of the pier, built anew
    { poly: [[113, 71], [137, 71], [137, 95], [113, 95]], grass: true }, // prettier-ignore
    { poly: [[103, 41], [127, 41], [127, 65], [103, 65]], grass: true }, // prettier-ignore
    [[-386.6, -20.5], [-351.6, -42.5], [-301.5, -74.6], [-251.3, -100.7], [-201.3, -124.7], [-151.5, -150.6], [-101.4, -182.6], [-51.2, -205.7], [-1.1, -226.8], [48.8, -244.8], [42.6, -259.5], [-6.9, -241.7], [-57.7, -220.4], [-109.2, -196.6], [-159.5, -164.4], [-208.5, -139], [-258.5, -115], [-309.5, -88.4], [-360.2, -56], [-395.1, -34.1]]], // prettier-ignore
  ground: [
    { kind: 8, poly: [[-318, -48], [-286, -66], [-251, -83], [-214, -100], [-222, -117], [-258, -100], [-293, -82], [-326, -64]] }, // prettier-ignore
    {
      kind: 6,
      poly: [
        [-225.1, -122.4],
        [-210.7, -129.3],
        [-196.8, -136.3],
        [-180.8, -144.6],
        [-164.8, -152.9],
        [-170.5, -163.8],
        [-186.5, -155.5],
        [-202.4, -147.2],
        [-216.0, -140.4],
        [-230.5, -133.4],
      ],
    }, // the market's yard // prettier-ignore
    { kind: 6, poly: [[-388.4, -23.4], [-353.4, -45.4], [-303.2, -77.5], [-252.9, -103.7], [-202.9, -127.7], [-153.2, -153.5], [-103.1, -185.6], [-52.6, -208.9], [-2.3, -230], [47.5, -247.9], [45.5, -252.7], [-4.2, -234.8], [-54.7, -213.6], [-105.6, -190.2], [-155.8, -158], [-205.2, -132.4], [-255.2, -108.4], [-305.8, -82], [-356.2, -49.8], [-391.2, -27.8]] }, // prettier-ignore
    { kind: 3, poly: [[-386.6, -20.5], [-351.6, -42.5], [-301.5, -74.6], [-251.3, -100.7], [-201.3, -124.7], [-151.5, -150.6], [-101.4, -182.6], [-51.2, -205.7], [-1.1, -226.8], [48.8, -244.8], [42.6, -259.5], [-6.9, -241.7], [-57.7, -220.4], [-109.2, -196.6], [-159.5, -164.4], [-208.5, -139], [-258.5, -115], [-309.5, -88.4], [-360.2, -56], [-395.1, -34.1]] }, // prettier-ignore
  ],
  about:
    'Nobody comes to Rawai to swim: at low tide the sea draws back a hundred metres over mud and coral. It is a harbour, where long-tail boats wait for passengers to the islands in the south, and where fish is bought from a table in the morning and grilled across the road.',
};
