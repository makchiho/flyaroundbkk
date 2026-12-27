// A shadow theatre of the South on the green beside the road to the cave temple in Phatthalung. The town is known for its puppets and shows are put up
// on greens like this one; that one stands just here is made up, and so are its company and its figures. The zero is the middle of the ground in front
// of the hut; the hut stands at -z, the road runs past at +z.
export const place = {
  id: 'nang-talung',
  name: 'Shadow Theatre',
  local: 'หนังตะลุง',
  lon: 100.080576,
  lat: 7.618372,
  yaw: 270,
  arrive: { x: 0.3, z: 3.6, yaw: 358, pitch: 0.06 }, // where a visitor stands first, and which way they look
  reach: 700,
  pads: [{ poly: [[-19, -20], [19, -20], [19, 15.5], [-19, 15.5]], y: 0, soft: 5 }], // prettier-ignore
  clear: [[[-18, -19], [18, -19], [18, 16], [-18, 16]]], // prettier-ignore
  about:
    'By day the leather is cut and painted under the tree. From seven in the evening a lamp burns behind the cloth, and one voice does everybody.',
};
