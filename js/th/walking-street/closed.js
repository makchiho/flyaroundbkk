// When a street belongs to those who walk. A stand-in until the traffic closes streets by itself (js/traffic): only this file has to change then.
//   closed(id, weekday, hour)   0 = Sunday; hour 0 to 24, as js/play/online/clock.js gives them
// READY: false keeps both markets away from the game, for cars would still drive through them. ?market in the address lets them stand at any hour.
export const READY = false;
const HOURS = {
  'sunday-street': [0, 16, 22.5],
  'saturday-street': [6, 16, 22.5],
};
const ask = typeof location !== 'undefined' && /[?&]market\b/.test(location.search);
export function closed(id, weekday, hour) {
  const h = HOURS[id];
  if (!h || ask) return true; // all other places are always there
  return READY && weekday === h[0] && hour >= h[1] && hour < h[2];
}
