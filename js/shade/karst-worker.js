// works the wall of js/shade/karst-map.js out beside the page
import { karstMap } from './karst-map.js';
onmessage = ({ data: n }) => {
  const a = karstMap(n);
  postMessage(a, [a.buffer]);
};
