// Looks beside the page for the places on a rock where something grows or hangs: karst-seek.js
import { field, ledges, edges } from './karst-field.js';
onmessage = ({ data: { n, what, body, a } }) => {
  try {
    const o = (what === 'edges' ? edges : ledges)(field(body), ...a);
    for (;;) {
      const r = o.next();
      if (r.done) return postMessage({ n, o: r.value });
    }
  } catch (e) {
    postMessage({ n, fault: String(e) });
  }
};
