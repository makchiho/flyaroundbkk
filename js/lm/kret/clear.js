// Ground of Ko Kret (js/th/koh-kret), plan metres, east and north. This part of the map belongs to the old one of the city, which does not ask the
// places of js/th/ what they need. Read by the workers: numbers only.
import { place } from '../../th/koh-kret/place.js';
import { E0, N0 } from '../../th/koh-kret/way.js';
export default place.clear.map((c) => (c.poly ?? c).map(([x, z]) => [E0 + x, N0 - z]));
