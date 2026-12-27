// Sail Rock, half way between Ko Phangan and Ko Tao: a granite tower alone in the open gulf.
export const place = {
  id: 'sail-rock',
  name: 'Sail Rock',
  local: 'หินใบ',
  lon: 99.9885,
  lat: 9.9445,
  level: 0, // heights are metres above the sea
  reach: 3000,
  relief: [-210, -210, 210, 210], // rock.js: the whole rock and the sand round its foot
  arrive: { of: 'sail-rock', x: -28.6, z: -8, y: 1.13, yaw: 105 }, // on the deck of a dive boat, before the rock
  about:
    'The only rock far and wide in the gulf: fifteen metres of bare granite above the water, thirty below. Fish of the open sea gather round it, and now and then a whale shark. Divers swim up through the slot on its north-western side, which they call the chimney.',
};
