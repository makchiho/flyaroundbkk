// What is solid in the hand-made places, in Node, without a picture. From the root of the checkout:
//   node tools/dev/walk/solids.mjs sites=pho,yaowarat [blocks=mbk,paragon] [skywalk]            which shapes became walls and floors
//   ... at=x,z,y,reach,step      a map as seen from height y: # wall, = level, + a step up, 1-9 so many metres lower, . nothing below
//   ... line=ax,az,bx,bz,n [y0=] what a walker meets on the way from a to b: heights, kind of ground, how far a wall pushes
// Bangkok's scene metres: x east, z minus north. For what can be reached on foot from a place: node tools/test/places.mjs SITE x z reach step
import { made } from '../../test/made.mjs';
const arg = (k, d = '') => (process.argv.find((a) => a.startsWith(k + '=')) || '').slice(k.length + 1) || d,
  list = (k) => arg(k).split(',').filter(Boolean),
  numbers = (k) => arg(k).split(',').map(Number),
  blocks = list('blocks'),
  t = performance.now();
const { solid, places } = await made(list('sites'), {
  walk: process.argv.includes('skywalk'),
  hero: !!blocks.length,
  blocks: blocks.length ? blocks : null,
});
console.log(((performance.now() - t) | 0) + ' ms', JSON.stringify({ ...places.stat, list: 0 }));
if (arg('at')) {
  const [x0, z0, y, r, d] = numbers('at');
  solid.load(x0, z0, r * 1.5 + 30);
  for (let z = z0 - r; z <= z0 + r; z += d) {
    let row = '';
    for (let x = x0 - r * 1.5; x <= x0 + r * 1.5; x += d) {
      const up = solid.ground(x, z, y).y - y,
        p = solid.push(x, z, 0.05, y + 0.45, 1.25);
      if (Math.hypot(p[0], p[1]) > 1e-4) row += '#';
      else row += up > 0.05 ? '+' : up > -0.05 ? '=' : up > -9.5 ? Math.max(1, Math.round(-up)) : '.';
    }
    console.log(row);
  }
} else if (arg('line')) {
  const [ax, az, bx, bz, n] = numbers('line');
  solid.load((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2 + 30);
  let y = +arg('y0', solid.ground(ax, az, 0.5).y);
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n,
      z = az + ((bz - az) * i) / n,
      g = solid.ground(x, z, y),
      p = solid.push(x, z, 0.26, y + 0.45, 1.25);
    console.log(i, x.toFixed(2), z.toFixed(2), 'ground', g.y.toFixed(2), g.kind, 'push', p.map((v) => v.toFixed(2)).join(' '));
    if (g.y - y <= 0.46) y = g.y;
  }
} else for (const l of places.stat.list) console.log(l.join(' ')); // name, triangles, walls, floors, x0 y0 z0 x1 y1 z1
