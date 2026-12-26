// node tools/test/tris.mjs x,z,dist,yaw,pitch,height@hour : what the graphics card is told to draw in one view, by the name of the thing
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const [at, hour] = (process.argv[2] || '-2287,-455.5,45,-114.8,3,5@18.6').split('@'),
  { E, C } = await open(`?still&n=1&lite&at=${at}&h=${hour || 12}`),
  R = E.renderer,
  T = {},
  draw = R.renderBufferDirect;
for (let i = 0; i < 400 && (i < 9 || E.stat.want || !E.idle()); i++) {
  E.stream(E.camera.position, C.t);
  await new Promise((r) => setTimeout(r, 5));
}
R.renderBufferDirect = (c, s, g, m, o, k) => {
  const was = R.info.render.triangles;
  draw(c, s, g, m, o, k);
  const q = (T[(c.name || 'shadow') + ' ' + (o.name || o.parent?.name || m.name || o.type)] ??= [0, 0]);
  q[0] += R.info.render.triangles - was;
  q[1]++;
};
E.frame(0, C.t, C.d);
const L = Object.entries(T).sort((a, b) => b[1][0] - a[1][0]);
console.log(
  'all',
  Math.round(L.reduce((n, q) => n + q[1][0], 0)),
  L.reduce((n, q) => n + q[1][1], 0),
);
for (const [k, [n, d]] of L) console.log(Math.round(n), d, k);
process.exit(0);
