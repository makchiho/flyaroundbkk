// Which lines of code draw the triangles of one part of a place: how many triangles, in how many calls, file:line, tool of mesh.js
//   node tools/dev/kit/who.mjs PLACE 'PART' [LEVEL 0..2, 1]
// The names of the heaviest parts: census.mjs --phone --arrival --out=FILE
const { Smith } = await import('../../../js/th/kit/smith.js');
const { Shape } = await import('../../../js/th/kit/mesh.js');
const [n, part] = process.argv.slice(2),
  m = await import(`../../../js/th/${n}/index.js`);
const s = new Smith(m.place, { flat: true, small: true });
await s.open(m.build);
const who = {};
let on = 0;
for (const f of ['sheet', 'tube', 'round', 'face', 'quad', 'box', 'ring', 'slab', 'block', 'flat', 'v']) {
  const w = Shape.prototype[f];
  if (!w || f === 'ring' || f === 'v') continue;
  Shape.prototype[f] = function (...a) {
    if (on) return w.apply(this, a);
    on = 1;
    const i = this.i;
    try {
      return w.apply(this, a);
    } finally {
      on = 0;
      const l =
        new Error().stack
          .split('\n')
          .filter((l) => /js\/th\//.test(l) && !/mesh\.js/.test(l))
          .slice(0, 1)
          .map((l) => l.match(/js\/th\/(.*?:\d+)/)[1])
          .join(' < ') +
        ' ' +
        f;
      (who[l] ??= [0, 0])[0] += (this.i - i) / 3;
      who[l][1]++;
    }
  };
}
const p = s.P.parts.find((p) => p.name === part);
if (!p) {
  console.log('no such part; there are:', s.P.parts.map((p) => p.name).join(', '));
  process.exit(1);
}
const g = new Shape(+(process.argv[4] ?? 1));
g.thrift = true;
const it = p.f(g);
if (it?.next) while (!it.next().done);
console.log(part, g.tris);
for (const [k, v] of Object.entries(who)
  .sort((a, b) => b[1][0] - a[1][0])
  .slice(0, 12))
  console.log(' ', ...v, k);
