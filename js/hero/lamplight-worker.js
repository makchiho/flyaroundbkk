// Works out the map of lamplight of Siam away from the page, once (js/hero/ground.js)
import { lamplight } from './lamplight.js';
onmessage = ({ data }) => {
  const map = lamplight(data);
  postMessage(map, [map.buffer]);
};
