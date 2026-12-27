// node maplook.mjs OUTDIR "name,E,N,k,w,h" ... : what ink.js paints, as a list of commands for maplook.py
import fs from 'node:fs';
globalThis.fetch = async (u) => {
  const f = decodeURI(String(u).replace('file://', ''));
  try {
    return new Response(fs.readFileSync(f));
  } catch {
    return new Response('', { status: 404 });
  }
};
let pics = 0;
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
globalThis.ImageData = class {
  constructor(d, w, h) {
    this.data = d;
    this.width = w;
    this.height = h;
  }
};
globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    this.width = w;
    this.height = h;
  }
  getContext() {
    return {
      putImageData: (i) => {
        this.id = pics++;
        fs.writeFileSync(`${out}/pic${this.id}.rgba`, i.data);
      },
    };
  }
};
const { gather } = await import('../../../js/play/hud/atlas.js'),
  { paint } = await import('../../../js/play/hud/ink.js');
for (const a of process.argv.slice(3)) {
  const [n, ...v] = a.split(','),
    [E, N, k, w, h] = v.map(Number),
    W = E - (w * k) / 2,
    T = N + (h * k) / 2;
  const D = await gather(W, T - Math.max(w, h) * k, W + Math.max(w, h) * k, T, k);
  await D.late?.();
  const ops = [];
  let path = [],
    dash = [];
  const r = (x) => Math.round(x * 100) / 100;
  const g = {
    setTransform() {},
    setLineDash: (d) => (dash = d),
    beginPath: () => (path = []),
    moveTo: (x, y) => path.push([0, r(x), r(y)]),
    lineTo: (x, y) => path.push([1, r(x), r(y)]),
    closePath: () => path.push([2]),
    arc: (x, y, q) => path.push([3, r(x), r(y), r(q)]),
    fill: () => path.length && ops.push(['fill', g.fillStyle, path]),
    stroke: () => path.length && ops.push(['stroke', g.strokeStyle, path, g.lineWidth, dash, g.lineCap]),
    fillRect: () => ops.push(['all', g.fillStyle]),
    drawImage: (p, x, y, q, s) => ops.push(['pic', p.id, p.width, p.height, x, y, q, s]),
  };
  paint(g, { E: W, N: T, k, size: Math.max(w, h), s: 1 }, D);
  fs.writeFileSync(`${out}/${n}.json`, JSON.stringify({ w, h, ops }));
  console.log(n, ops.length, 'roads', D.roads.length);
}
