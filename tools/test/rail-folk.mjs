// node tools/test/rail-folk.mjs : the five stations made by hand round Siam (js/rail/station.js): does anybody in them walk through a wall, a beam, a
// gate or a railing, or on air? Every way is walked in steps of 20 cm through what js/play/places.js reads off the drawn shapes. LOUD=1 names each place
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url).href,
  js = (s) => 'data:text/javascript,' + encodeURIComponent(s),
  engine = `import * as THREE from 'three';
export const scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), Q = {}, G = {};
export const mat = () => new THREE.ShaderMaterial(), here = (m) => m, moving = (m) => m, frugal = (g) => g, thin = (g) => g, shadowsDirty = () => {};`;
globalThis.document ??= { baseURI: 'file:///' };
globalThis.location ??= { search: '' };
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.ways = [];
registerHooks({
  resolve: (n, c, next) => {
    const own = c.parentURL?.includes('/js/rail/');
    if (n === 'three') return { url: root + 'lib/three.module.min.js', shortCircuit: true };
    if (own && n.endsWith('/engine.js')) return { url: js(engine), shortCircuit: true };
    if (own && n.endsWith('/sheet.js'))
      return { url: js(`const any = () => [0, 0, 1, 1];
export const UV = new Proxy({}, { get: (_, k) => (k === 'strip' || k === 'map' || k === 'tickets' || k === 'vending' ? [0, 0, 1, 1] : any) });`), shortCircuit: true }; // prettier-ignore
    if (own && n.endsWith('/people.js'))
      return {
        url: js('export const leadFrom = () => {}, strideParts = () => ({ size: 1, root: 1, sway: 1 }), outfitOf = () => 0;'),
        shortCircuit: true,
      };
    return next(n, c);
  },
  load: (u, c, next) => {
    const r = next(u, c);
    // whoever is put into a station is noted here
    if (u.endsWith('/js/rail/folk.js'))
      r.source = r.source.toString().replace('crowds.has(S) ||', 'globalThis.ways.push({ S, K, sit });\n  crowds.has(S) ||');
    return r;
  },
});
const { hooks } = await import('../../js/hooks.js'),
  { K } = await import('../../js/rail/shade.js'),
  { Soup, pack } = await import('../../js/play/soup.js'),
  solid = await import('../../js/play/solid.js'),
  station = await import('../../js/rail/station.js');
let shapes = 0;
hooks.shape.push((g) => {
  const { position: p, aK } = g.attributes,
    kinds = Uint8Array.from({ length: p.count }, (_, i) => (aK.array[i * 4 + 2] ? K.lamp : aK.array[i * 4])),
    s = new Soup(p.array.slice(), g.index?.array?.slice() ?? null, kinds, {
      soft: new Set([K.lamp, K.sheet]),
      step: new Set([K.step]),
    });
  while (!s.run(1e6));
  const d = s.done();
  if (d) (solid.add('s' + ++shapes, pack(d)), 0);
});
for (const { jobs } of station.build(process.argv.includes('--street'))) for (const job of jobs) job();
const { ways } = globalThis,
  bad = new Map(), // station and place -> how many
  o = [0, 0, 0],
  q = {};
// where the train stands when they get on and off
const train = (S, x, y, h) => {
  const [a, b] = [S.F(0, 0, 0), S.F(0, 1, 0)],
    v = Math.abs((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])),
    e = S.gauge + (S.two ? -1.62 : 1.62);
  return h > 12 && (S.two ? v > e - 0.3 : v < e + 0.3);
};
const DIGITS = +process.env.DIGITS || 0;
let steps = 0,
  here = null;
const say = (S, what, x, y, h) => {
  // u and v of the station say more than the metres of the city
  const c = S.F(0, 0, 0),
    a = S.F(1, 0, 0),
    [e, n] = [a[0] - c[0], a[1] - c[1]],
    u = (x - c[0]) * e + (y - c[1]) * n,
    v = -(x - c[0]) * n + (y - c[1]) * e,
    k = `${S.id} ${what} at u ${u.toFixed(DIGITS)} v ${v.toFixed(DIGITS)} h ${h.toFixed(DIGITS)}`;
  bad.set(k, (bad.get(k) || 0) + 1);
};
for (const { S, K: R, sit } of ways) {
  if (here !== S) (solid.load(S.x, -S.y, S.half + 60), (here = S));
  if (sit) continue;
  for (let i = 0; i + 6 < R.length; i += 6) {
    const [, x0, y0, h0] = R.slice(i, i + 4),
      [, x1, y1, h1, , ride] = R.slice(i + 6, i + 12),
      n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.2));
    for (let j = 0.5; j < n; j++) {
      const x = x0 + ((x1 - x0) * j) / n,
        y = y0 + ((y1 - y0) * j) / n,
        h = h0 + ((h1 - h0) * j) / n;
      steps++;
      if (train(S, x, y, h)) continue;
      solid.push(x, -y, 0.2, h + 0.5, 1.15, o);
      if (Math.hypot(o[0], o[1]) > 0.08) say(S, 'through something', x, y, h);
      // a hand further on as well: two floors that meet leave a hair between them
      const g = Math.max(solid.ground(x, -y, h, q).y, solid.ground(x + 0.03, 0.02 - y, h, q).y);
      if (!ride && h > 1 && Math.abs(g - h) > 0.4) say(S, g < h ? 'on air' : 'in the floor', x, y, h);
    }
  }
}
const list = [...bad].sort((a, b) => b[1] - a[1]);
for (const [k, n] of list.slice(0, process.env.LOUD ? 400 : 12)) console.log('FAULT', k, 'x' + n);
console.log(list.length ? `${list.length} places at fault` : `all well: ${ways.length} people, ${steps} steps`);
process.exit(list.length ? 1 : 0);
