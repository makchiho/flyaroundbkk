// A made-up village school on a ridge between Pai and Pang Mapha. The zero is the middle of the yard; the classroom looks to +x, at the sunrise.
export const place = {
  id: 'ridge-school',
  name: 'Ridge School',
  local: 'โรงเรียนบนสันเขา',
  lon: 98.373595,
  lat: 19.451856,
  arrive: { x: 8, z: 7, yaw: 290 }, // where a visitor stands first, and which way they look
  yaw: 35,
  arrive: { x: 9, z: 11, yaw: 302 }, // where a visitor stands first, and which way they look
  reach: 900,
  pads: [{ poly: [[-14, -15], [11, -15], [11, 15], [-14, 15]], y: 0, soft: 7 }], // prettier-ignore
  // no trees, and in the yard itself no weeds either: there are many feet
  clear: [{ poly: [[-19, -21], [16, -21], [16, 21], [-19, 21]], grass: true }, [[-14, -12], [6, -12], [11, -7], [11, 8], [6, 12], [-14, 12]]], // prettier-ignore
  ground: [
    // the first that fits counts
    { poly: [[-14, -11], [5, -10], [10.5, -5], [10.5, 6], [6, 10], [-14, 11]], kind: 7 }, // trodden by many feet
    { poly: [[-14, -15], [11, -15], [11, 15], [-14, 15]], kind: 3 }, // grass
  ], // prettier-ignore
  about: 'One room, four classes, one teacher. On cold mornings the lessons begin above the clouds.',
};
