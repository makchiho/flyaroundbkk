// node tools/dev/gulf/weigh.mjs PLACE PART [level 1] [phone] : which lines of a place's own files the triangles of a part come from
const [, , id, part, level = 1, phone] = process.argv;
process.argv.length = 2;
const { Shape } = await import('../../../js/th/kit/mesh.js');
const P0 = Shape.prototype, by = new Map(); // prettier-ignore
const own = `/js/th/${id}/`;
let depth = 0;
for (const k of Object.getOwnPropertyNames(P0)) {
  const d = Object.getOwnPropertyDescriptor(P0, k);
  if (k === 'constructor' || typeof d.value !== 'function') continue;
  P0[k] = function (...a) {
    if (depth) return d.value.apply(this, a);
    // the innermost line of ours that calls the kit: whatever draws below it counts for that line
    const was = this.i, line = (new Error().stack.split('\n').find((l) => l.includes(own)) || '?').match(/([\w-]+\.js:\d+)/)?.[1] ?? '?'; // prettier-ignore
    const inner = a.some((q) => typeof q === 'function');
    if (!inner) depth++;
    try {
      return d.value.apply(this, a);
    } finally {
      if (!inner) {
        depth--;
        by.set(line, (by.get(line) || 0) + (this.i - was) / 3);
      }
    }
  };
}
Error.stackTraceLimit = 40;
const parts = [];
const { build } = await import(new URL(`../../../js/th/${id}/index.js`, import.meta.url).href);
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : any), apply: () => any }); // prettier-ignore
const P = new Proxy({ part: (n, o, f) => parts.push([n, f]), flat: true, small: !!phone, rows: { sounds: [] } }, { get: (t, k) => t[k] ?? (() => undefined), has: () => true }); // prettier-ignore
const run = async (r) => { if (r?.next) for (let q = r.next(); !(await q).done; ) q = r.next(); }; // prettier-ignore
await run(build(P));
const p = parts.find((q) => q[0] === part);
if (!p) throw new Error('parts: ' + parts.map((q) => q[0]).join(', '));
const g = new Shape(+level);
g.thrift = !!phone;
await run(p[1](g));
console.log(`${id}, ${part}, level ${level}: ${(g.i / 3e3).toFixed(1)}k triangles`);
for (const [l, n] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 14)) if (n) console.log(`  ${(n / 1e3).toFixed(1).padStart(6)}k  ${l}`);
