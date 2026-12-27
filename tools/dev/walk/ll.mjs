// country metres to degrees, by trying: geo() of js/land/frame.js turned round
import { geo } from '../../../js/land/frame.js';
export function ll(E, N) {
  let lon = 100.5,
    lat = 13.75;
  for (let i = 0; i < 12; i++) {
    const [e, n] = geo(lon, lat);
    lat += (N - n) / 110600;
    lon += (E - e) / (111320 * Math.cos((lat * Math.PI) / 180));
  }
  return [lon, lat];
}
