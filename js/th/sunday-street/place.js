export const place = {
  id: 'sunday-street',
  name: 'Sunday Walking Street',
  local: 'ถนนคนเดินท่าแพ',
  lon: 98.987847,
  lat: 18.7882,
  yaw: 4.27, // x runs along the street
  level: 310.56, // the ground at the origin, said here because visitors arrive far from it
  arrive: { x: 536, y: -1.35, z: 8.9, yaw: 270 }, // where a visitor stands first: at the side of the lane, half a metre from the kerb, the stalls ahead on the right; turned further, straight on would end at the first table
  reach: 1500, // on phones three places stand at a time, those deepest within their reach: at the east end this one has to come before Chedi Luang
  street: 'ratchadamnoen', // stands while that one is closed to traffic (js/traffic/closed.js)
  lay: true, // no monks among the guests
  about:
    'On Sundays from four in the afternoon Ratchadamnoen Road, from Tha Phae Gate to Wat Phra Singh, belongs to those who walk. The craftsmen of the north sit in its middle back to back, and the temples open their yards to the cooks.',
}; // prettier-ignore
