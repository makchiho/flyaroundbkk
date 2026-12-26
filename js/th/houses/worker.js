// Builds the near houses away from the page: see work.js
import { answer } from './work.js';
self.onmessage = ({ data }) => {
  const r = answer(data),
    g = r?.g;
  if (r) self.postMessage(r, g ? [g.p, g.q, g.u, g.c, g.d, g.i, g.solids].map((a) => a.buffer) : []);
};
