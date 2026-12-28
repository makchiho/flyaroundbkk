// How many animals there are at five places, and whether those in the picture are drawn: nothing that makes the page faster may lose one.
//   node tools/test/census.mjs [NAME...]      --print: only says what it counts (for another version of the page: run it in that checkout)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// lon,lat,distance,yaw,pitch,height | hour | how many live in the herds whose middle is within 90 m of the eye | how many of them stand in the picture, at least
// Counted the same in the versions before and after the speed steps of 28 December; another number is right only if somebody wanted it so
const PLACES = {
  'tiger-cave': ['98.924954,8.125858,13,312,-10,5', 10, { dog: 5, macaque: 12, squirrel: 1 }, 6],
  'sam-yot': [
    '100.614,14.80285,30,60,12,1',
    9,
    { cat: 2, chick: 4, dog: 1, hen: 1, macaque: 34, myna: 3, rooster: 1, sparrow: 9 },
    14,
  ],
  elephants: ['98.8621605,19.2136111,30,60,12,1', 17, { buffalo: 5, egret: 12, elephant: 8 }, 14],
  railay: ['98.84087,8.00665,20,240,12,1', 10, { dog: 1, macaque: 7 }, 0],
  trang: ['99.611,7.556,30,60,12,1', 10, { myna: 2, squirrel: 3 }, 0],
};
const args = process.argv.slice(2),
  print = args.includes('--print'),
  one = args.find((a) => a.startsWith('--one='))?.slice(6);
if (one) {
  await import('./dummy/files.mjs');
  const { open } = await import('./dummy/page.mjs'),
    [at, hour] = PLACES[one],
    B = await open(`?still&n=2&lite&at=${at}`),
    { E, C } = B,
    { animals } = await import('../../js/th/animals/index.js'),
    eye = E.camera.position,
    ready = animals.stat.bodies + animals.stat.small;
  E.setHour(hour);
  // the same second every time, and everybody put where he is then
  animals.hold.t = 31000000 + hour * 3600;
  for (const q of animals.squares.values()) for (const h of q.herds) h.beasts = null;
  for (let i = 0; i < 260; i++) {
    E.stream(eye, C.t);
    B.mods.places?.update?.(1 / 30, eye);
    window.tickStill(1 / 30);
    await new Promise((r) => setTimeout(r, 12));
  }
  const live = {};
  let inside = 0; // of those who live there, nearer than 60 m, awake and with their middle well inside the picture
  const p = eye.clone(),
    lost = [];
  for (const q of animals.squares.values())
    for (const h of q.herds) {
      if (h.K.air || Math.hypot(h.x - eye.x, h.z - eye.z) > 90) continue;
      for (const b of h.beasts ?? []) {
        live[b.kind] = (live[b.kind] || 0) + 1;
        p.set(b.x, b.y + 0.3, b.z);
        const d = p.distanceTo(eye);
        p.project(E.camera);
        if (b.gone || d > 60 || Math.abs(p.x) > 0.9 || Math.abs(p.y) > 0.9 || p.z > 1) continue;
        inside++;
        if ('near' in b && !(b.near > 0)) lost.push(`${b.kind} ${b.m} at ${d.toFixed(0)} m`);
      }
    }
  console.log(
    'CENSUS ' +
      JSON.stringify({
        squares: animals.squares.size,
        live,
        inside,
        drawn: animals.stat.bodies + animals.stat.small,
        ready,
        lost,
      }),
  );
  process.exit(0);
}
const names = args.filter((a) => !a.startsWith('-')),
  todo = Object.keys(PLACES).filter((k) => !names.length || names.includes(k)),
  count = (k) =>
    new Promise((done) => {
      const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one=' + k], { stdio: ['ignore', 'pipe', 'ignore'] });
      let t = '';
      p.stdout.on('data', (d) => (t += d));
      p.on('close', () => done(JSON.parse(t.match(/^CENSUS (.*)$/m)?.[1] ?? 'null')));
    });
let bad = 0;
const line = (o) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(', '); // prettier-ignore
const next = async () => {
  for (let k; (k = todo.shift());) {
    const c = await count(k);
    console.log(
      `${k}: ${c ? `${c.squares} squares, ${line(c.live)} | in the picture ${c.inside}, drawn ${c.drawn}, when the page was ready ${c.ready}` : 'no answer'}`,
    );
    if (print) continue;
    const no = (what) => (bad++, console.log('  NOT ' + what));
    if (!c) no('counted');
    else {
      if (line(c.live) !== line(PLACES[k][2])) no(`as many as there should be: ${line(PLACES[k][2])}`);
      if (c.inside < PLACES[k][3]) no(`${PLACES[k][3]} of them in the picture`);
      if (c.lost.length) no('drawn though in the picture: ' + c.lost.join('; '));
      if (c.drawn < c.inside) no('all of them drawn');
      if (c.inside && !c.ready) no('there when the page says it is ready');
    }
  }
};
await Promise.all([next(), next()]);
console.log(bad ? 'census: FAULTS' : 'census ok');
process.exitCode = bad ? 1 : 0;
