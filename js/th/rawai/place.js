export const place = {
  id: 'rawai',
  name: 'Rawai: the pier and the long-tails',
  local: 'หาดราไวย์',
  lon: 98.3275,
  lat: 7.773,
  level: 0, // heights are metres above the sea
  reach: 1500,
  pads: [],
  // the promenade: nothing of the map's own grows on it
  clear: [
    // the roofs at the head of the pier, built anew
    { poly: [[113, 71], [137, 71], [137, 95], [113, 95]], grass: true }, // prettier-ignore
    { poly: [[103, 41], [127, 41], [127, 65], [103, 65]], grass: true }, // prettier-ignore
    [[-386.6, -20.5], [-351.6, -42.5], [-301.5, -74.6], [-251.3, -100.7], [-201.3, -124.7], [-151.5, -150.6], [-101.4, -182.6], [-51.2, -205.7], [-1.1, -226.8], [48.8, -244.8], [42.6, -259.5], [-6.9, -241.7], [-57.7, -220.4], [-109.2, -196.6], [-159.5, -164.4], [-208.5, -139], [-258.5, -115], [-309.5, -88.4], [-360.2, -56], [-395.1, -34.1]]], // prettier-ignore
  ground: [
    { kind: 6, poly: [[-388.4, -23.4], [-353.4, -45.4], [-303.2, -77.5], [-252.9, -103.7], [-202.9, -127.7], [-153.2, -153.5], [-103.1, -185.6], [-52.6, -208.9], [-2.3, -230], [47.5, -247.9], [45.5, -252.7], [-4.2, -234.8], [-54.7, -213.6], [-105.6, -190.2], [-155.8, -158], [-205.2, -132.4], [-255.2, -108.4], [-305.8, -82], [-356.2, -49.8], [-391.2, -27.8]] }, // prettier-ignore
    { kind: 3, poly: [[-386.6, -20.5], [-351.6, -42.5], [-301.5, -74.6], [-251.3, -100.7], [-201.3, -124.7], [-151.5, -150.6], [-101.4, -182.6], [-51.2, -205.7], [-1.1, -226.8], [48.8, -244.8], [42.6, -259.5], [-6.9, -241.7], [-57.7, -220.4], [-109.2, -196.6], [-159.5, -164.4], [-208.5, -139], [-258.5, -115], [-309.5, -88.4], [-360.2, -56], [-395.1, -34.1]] }, // prettier-ignore
  ],
  about:
    'Nobody comes to Rawai to swim: at low tide the sea draws back a hundred metres over mud and coral. It is a harbour, where long-tail boats wait for passengers to the islands in the south, and where fish is bought from a table in the morning and grilled across the road.',
};
