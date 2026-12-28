// Ground of the Sukta pier (js/th/bang-pu), plan metres, east and north. This part of the map belongs to the old one of the city, which does not
// ask the places of js/th/ what they need. Read by the workers: numbers only.
import { place } from '../../th/bang-pu/place.js';
const [E, N] = [13565.4, -25201.3], // where its lon and lat lie
  a = (place.yaw * Math.PI) / 180;
export default place.clear.map(({ poly }) =>
  poly.map(([x, z]) => [E + Math.cos(a) * x - Math.sin(a) * z, N - Math.sin(a) * x - Math.cos(a) * z]),
);
