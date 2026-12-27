// Ground of the narrow way at Bang Kachao (js/th/kachao-walk), plan metres, east and north. This part of the map belongs to the old one of the
// city, which does not ask the places of js/th/ what they need. Read by the workers: numbers only.
import { place } from '../../th/kachao-walk/place.js';
const [E, N] = [4050, -5640]; // where its lon and lat lie; it is not turned
export default place.clear.map((c) => c.map(([x, z]) => [E + x, N - z]));
