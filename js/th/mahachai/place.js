// Mahachai (Samut Sakhon), the hall where the railway ends in the fish market. Track, hall, lanes and streets: the open map (OpenStreetMap, Overture).
export const place = {
  id: 'mahachai',
  name: 'Mahachai, the End of the Line',
  local: 'สุดทางรถไฟ มหาชัย',
  lon: 100.2769676,
  lat: 13.5463895,
  yaw: -25, // +x runs along the rail to Bangkok, the river lies in the south (+z)
  arrive: { of: 'mahachai', x: -66.5, z: 2.6, yaw: 84, pitch: 0.02 },
  reach: 900,
  pads: [{ poly: [[-96, -23], [-18, -23], [17.5, -9], [17.5, 9.5], [-58, 9.5], [-58, 18.5], [-96, 18.5]], y: 0, soft: 5 }], // prettier-ignore
  ground: [{ poly: [[-96, -26], [-20, -22], [22, -11], [18, 9.4], [-58, 9.4], [-58, 18], [-96, 18]], kind: 6 }], // prettier-ignore
  clear: [{ poly: [[-93, -22], [-19, -22], [-17, -6.4], [17, -6.4], [17, 8.6], [-59.6, 8.6], [-59.6, 17.4], [-93, 17.4]] }], // prettier-ignore
  about:
    'The train from Bangkok stops here because it can go no further: the river is in the way. Passengers get out between the prawns and the mackerel, take the ferry, and find another train waiting on the other side.',
}; // prettier-ignore
