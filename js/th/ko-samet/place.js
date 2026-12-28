// Ko Samet, the point between Hat Sai Kaeo and Ao Hin Khok, where the prince and the mermaid of the poem sit on the rocks. Spot, beach and paths:
// the open map (OpenStreetMap, Overture); the point between the bays: Wikivoyage. The figures are our own, no copies of those that stand there.
export const place = {
  id: 'ko-samet',
  name: 'The Flute of Ko Samet',
  local: 'พระอภัยมณีกับนางเงือก เกาะเสม็ด',
  lon: 101.461764,
  lat: 12.565803,
  yaw: 0, // the open sea lies in the south (+z), Hat Sai Kaeo runs away to the north-east
  arrive: { of: 'ko-samet', x: 7.6, z: -5.4, yaw: 210, pitch: 0.05 },
  reach: 1100,
  level: 0, // heights are metres above the sea
  pads: [],
  ground: [{ poly: [[-26, -13], [-8, -16], [20, -24], [60, -34], [60, 8], [-26, 8]], kind: 8 }], // prettier-ignore
  clear: [{ poly: [[-24, -15], [-6, -18], [16, -20], [24, -12], [22, 16], [-24, 16]], grass: true }], // prettier-ignore
  about:
    'Sunthon Phu, the poet, came through Rayong as a young man. In his longest tale a prince plays a flute that sends all who hear it to sleep, and a mermaid carries him to an island. People say the island is this one.',
}; // prettier-ignore
