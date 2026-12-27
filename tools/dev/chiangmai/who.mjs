// node tools/dev/chiangmai/who.mjs PLACE "PART" [LEVEL 2] : which lines of the kit and of the place draw the triangles of one part (one in twenty is asked)
import { Shape } from '../../../js/th/kit/mesh.js';
const [id, name, level = 2] = process.argv.slice(2),
  { build } = await import(`../../../js/th/${id}/index.js`);
let part = null;
const any = () => new Proxy(() => {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : any()), apply: () => any(), set: () => true }); // prettier-ignore
const P = new Proxy({ part: (n, o, f) => n === name && (part = f ?? o), ground: () => 0, flat: false, look: null, copies: () => ({ set() {} }) }, { get: (t, k) => (k in t ? t[k] : any()), set: (t, k, v) => ((t[k] = v), true) }); // prettier-ignore
build(P);
const g = new Shape(+level), face = g.face, by = new Map(), own = new Map(); // prettier-ignore
Error.stackTraceLimit = 40;
let n = 0;
g.face = function (...a) {
  if (n++ % 20 === 0) {
    const s = new Error().stack.split('\n').slice(2).map((l) => l.match(/([\w.]*)[^/]*.*\/js\/th\/(.*?):(\d+):\d+/)).filter(Boolean).map((m) => `${m[2]}:${m[3]}`), k = s.find((l) => !l.startsWith('kit/mesh')), q = s.find((l) => l.startsWith(id + '/')); // prettier-ignore
    by.set(k, (by.get(k) ?? 0) + 20);
    own.set(q, (own.get(q) ?? 0) + 20);
  }
  return face.apply(this, a);
};
const r = part(g);
if (r?.next) for (const _ of r);
const list = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `  ${(v / 1000).toFixed(1)}k ${k}`).join('\n'); // prettier-ignore
console.log(
  `${id}, ${name}, level ${level}: ${(n / 1000).toFixed(1)}k\n by line of the kit\n${list(by)}\n by line of the place\n${list(own)}`,
);
