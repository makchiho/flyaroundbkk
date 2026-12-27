// The front looks a little north of east, to the lake; the court is 0.
export const place = {
  id: 'nong-wang',
  name: 'Wat Nong Wang',
  local: 'พระมหาธาตุแก่นนคร วัดหนองแวง',
  lon: 102.834294,
  lat: 16.408089,
  yaw: 264.7,
  arrive: { x: 0.6, z: 72, yaw: 0, pitch: 0.4 }, // where a visitor stands first, and which way they look
  reach: 7000,
  pads: [
    { x: 0, z: 0, r: 30, y: 0, soft: 10, soil: 6 },
    { poly: [[-42, -42], [44, -42], [44, 43], [-42, 43]], y: 0, soft: 10, soil: 6 },
  ], // prettier-ignore
  clear: [
    { poly: [[-37.5, -38.5], [37.5, -38.5], [37.5, 38.5], [-37.5, 38.5]], roads: true },
    { poly: [[-32, 38], [16, 38], [16, 64], [-32, 64]], parked: true }, // nobody parks before the gate
    { poly: [[-9.5, 48.2], [9.5, 48.2], [9.5, 76], [-9.5, 76]], parked: true, grass: true },
  ], // prettier-ignore
  replaces: ['Phra Maha That Kaen Nakhon', 'พระมหาธาตุแก่นนคร', 'Wat Nong Waeng'],
  about:
    'Nine storeys and eighty metres of white and gold above the lake Bueng Kaen Nakhon in Khon Kaen. Stairs lead through every storey up to the highest, where the whole town lies at your feet.',
};
