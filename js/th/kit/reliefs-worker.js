// Works out the patterns of surfaces off to the side: { names, n } -> one message a pattern, { i, a }
import { relief } from './reliefs.js';
onmessage = ({ data: { names, n } }) => {
  names.forEach((name, i) => {
    const a = relief(name, n);
    postMessage({ i, a }, [a.buffer]);
  });
  close();
};
