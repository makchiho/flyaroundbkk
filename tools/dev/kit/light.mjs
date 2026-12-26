// The great materials (js/th/stuff) from 1, 15 and 300 m in the lights that matter, off the open bench (bench.mjs open CHECKOUT 'js/th/view.html?place=stuff'):
//   node tools/dev/kit/light.mjs /abs/out.png [--at 1|15|300|floor] [--in day,low,night,rain] [--of gold,wash,...] [--w 400 --h 270] [--port 8811] [--fresh | --reliefs]
// A row a light, a column a material. --fresh: with the shader as it is on the disk now; --reliefs: with new reliefs as well
import { spawnSync } from 'node:child_process';
const a = process.argv.slice(2),
  out = a.shift(),
  ALL = 'gold,wash,laterite,brick,teak,tile,mosaic,stone'.split(','),
  o = { at: '1', in: 'day', of: ALL.join(), w: 400, h: 270, port: 8811 };
while (a.length) {
  const k = a.shift().slice(2);
  o[k] = k === 'fresh' || k === 'reliefs' ? 1 : a.shift();
}
const LIGHT = { day: [11, 'clear'], low: [17.6, 'clear'], night: [20, 'clear'], rain: [16, 'rain'], dusk: [18.5, 'rain'] },
  // where the eye stands and looks, from the middle of the stand: close to the thing itself, a little from the side
  NEAR = {
    gold: [1.6, 1.9, 4.2, 0, 1.6, 2.4],
    wash: [1.6, 1.6, 6.4, 0, 1.5, 5],
    laterite: [1, 2.2, 0.6, 0, 2, -1.4],
    brick: [1, 1.7, -0.4, 0, 1.5, -2],
    teak: [-2.4, 2.3, 2.1, -3.4, 2.2, 1],
    tile: [1, 2.6, 5.2, 0, 1.4, 3],
    mosaic: [-3.2, 2.2, 2.2, -4.4, 2, 1],
    stone: [0, 2.2, -0.2, -1, 2.1, -1.7],
  },
  of = o.of.split(','),
  js = [];
for (const l of o.in.split(',')) {
  const [h, w] = LIGHT[l],
    set = `if (window.lightIs !== '${l}') { window.lightIs = '${l}'; E.setHour(${h}); await weather('${w}'); }`;
  if (o.at === '300') js.push(set + `await eye(40,8,300,0,6,0,34)`);
  else
    of.forEach((k, i) => {
      const x = (ALL.indexOf(k) - 3.5) * 16, n = NEAR[k], E = o.at === '1' ? [n[0], n[1], n[2], n[3], n[4], n[5], 50] : o.at === 'floor' ? [2, 1.6, 12.5, 0, 0, 7, 60] : [5, 1.7, 15, 0, 3.6, 0, 58]; // prettier-ignore
      js.push((i ? '' : set) + `await eye(${x + E[0]},${E[1]},${E[2]},${x + E[3]},${E[4]},${E[5]},${E[6]})`);
    });
}
if (o.fresh || o.reliefs) js[0] = `await reshade(${!!o.reliefs});` + js[0];
const far = o.at === '300';
spawnSync('node', [new URL('bench.mjs', import.meta.url).pathname, 'shot', out, '--port', o.port, '--w', far ? 900 : o.w, '--h', far ? 380 : o.h, '--n', far ? 2 : Math.min(4, of.length), ...js], { stdio: 'inherit' }); // prettier-ignore
