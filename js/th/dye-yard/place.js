// The yard of an indigo dyer at the edge of Thung Hong, on the lane along the paddies; and the flagpole of the village school, half a kilometre
// south-east of it, where her shirts go. +z looks at the lane, to the north.
export const VAT = [9, -8.9]; // the vat she works at: from it (x, z) the yard is laid out
export const MOVE = [VAT[0] + 13.2, VAT[1] + 20.1]; // from the yard of the teak house (js/th/phrae-teak/yard.js) to this one
export const POLE = [-420.3, -334.9]; // the flagpole of the school
export const place = {
  id: 'dye-yard',
  name: 'Indigo yard, Thung Hong',
  local: 'ลานย้อมหม้อห้อม ทุ่งโฮ้ง',
  lon: 100.168453,
  lat: 18.175019,
  yaw: -180,
  arrive: { x: 2, z: 15, yaw: 10 },
  reach: 1100,
  pads: [
    { poly: [[-23, -19], [17, -19], [17, 17], [-23, 17]], y: 0, soft: 3, soil: 6 }, // prettier-ignore
  ],
  clear: [
    { poly: [[-24, -20], [18, -20], [18, 18], [-24, 18]], parked: true }, // prettier-ignore
    { poly: [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([x, z]) => [x + POLE[0], z + POLE[1]]), parked: true }, // prettier-ignore
  ],
  about:
    'Thung Hong has dyed cotton blue for a century and a half. The leaves of the hom bush ferment in the jar for days; the dyer feeds it lime and ash and tastes it, and on some days the vat simply will not work. Then she waits.',
};
