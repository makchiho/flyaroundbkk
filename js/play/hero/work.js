// Makes bodies away from the page.
import { make } from './build.js';
onmessage = ({ data: { id, look, detail } }) => {
  try {
    const A = make(look, detail);
    postMessage({ id, A }, [...new Set(Object.values(A).filter((q) => q?.buffer).map((q) => q.buffer))]); // prettier-ignore
  } catch (e) {
    postMessage({ id, error: String(e.stack || e) });
  }
};
