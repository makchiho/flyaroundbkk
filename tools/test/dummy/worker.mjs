// One of the page's workers, as a thread of its own
import { parentPort, workerData } from 'node:worker_threads';
import { BASE } from './files.mjs';
const heard = [];
Object.assign(globalThis, { self: globalThis, name: workerData.name || '', location: new URL(BASE), onmessage: null });
globalThis.postMessage = (m, tr) =>
  parentPort.postMessage(m, Array.isArray(tr) ? tr.filter((q) => q instanceof ArrayBuffer) : []);
globalThis.addEventListener = (kind, f) => kind === 'message' && heard.push(f);
globalThis.close = () => process.exit(0);
const waiting = [];
let ready = false;
const hear = (data) => {
  const e = { data, target: globalThis };
  globalThis.onmessage?.(e);
  heard.forEach((f) => f(e));
};
parentPort.on('message', (data) => (ready ? hear(data) : waiting.push(data)));
await import(new URL(workerData.url).href);
ready = true;
waiting.splice(0).forEach(hear);
