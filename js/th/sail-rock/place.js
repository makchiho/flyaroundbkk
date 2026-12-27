// Sail Rock, half way between Ko Phangan and Ko Tao: a granite tower alone in the open gulf.
export const place = {
  id: 'sail-rock',
  name: 'Sail Rock',
  local: 'หินใบ',
  lon: 99.99046,
  lat: 9.945,
  level: 0, // heights are metres above the sea
  reach: 3000,
  relief: [-460, -460, 460, 460], // rock.js: the whole rock and the sand round it, as far as the shelf that the map guesses round an islet
  arrive: { of: 'sail-rock', x: -28.62, z: -3.18, y: 1.13, yaw: 96 }, // on the foredeck of a dive boat, under the open sky
  about:
    'The only rock far and wide in the gulf: fifteen metres of bare granite above the water, thirty below. Fish of the open sea gather round it, and now and then a whale shark. Divers swim up through the slot on its north-western side, which they call the chimney.',
};
