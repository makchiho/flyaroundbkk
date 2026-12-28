// Being knocked over, as a film strip: a row for each kind of fall, moments from left to right, the camera beside them and moving along.
//   NODE_PATH=$(npm root -g) node tools/dev/hero/tumble.cjs OUT.jpg back:0:6,roll:0:5,... [--at .1,.25,...] [--turn 0] [--who jaem,tok,...]
// kind:from:speed   from: degrees, 0 = hit from in front, 180 = from behind, 90 = from their left; speed: metres a second
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a.splice(a.indexOf('--' + k), 2)[1] : d),
  at = opt('at', '0.12,.3,.5,.7,.95,1.3,2.2,3,3.5,4,4.6,5.2,5.6,6,6.5,7.2').split(',').map(Number),
  turn = +opt('turn', 0),
  who = opt('who', 'mek,ploy,jaem').split(','),
  far = +opt('far', 5.2),
  port = opt('port', 8800),
  [out, words] = a,
  list = words.split(',').map((w) => w.split(':'));
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: 230, height: 200 } });
  p.setDefaultTimeout(300000);
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
  await p.goto(`http://localhost:${port}/missions/js/th/folk/test.html`);
  await p.waitForFunction(() => document.title === 'ready');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fall')),
    F = [];
  for (const [i, [kind, from, speed]] of list.entries()) {
    await p.evaluate(
      async ([id]) => {
        const imp = (f) => import(new URL(f, document.baseURI).href),
          { body } = await imp('js/play/missions/bodies.js'),
          { CAST } = await imp('js/play/missions/cast.js'),
          q = body(id, CAST[id].look);
        await S.cast([{ row: q.row, role: q.role, mute: true, yaw: Math.PI / 2 }]); // looks to the right of the picture
        for (let i = 0; i < 20; i++) S.step(0.05);
      },
      [who[i % who.length]],
    );
    let t = 0;
    for (const [n, to] of at.entries()) {
      const said = await p.evaluate(
        ([dt, first, kind, from, speed, turn, far]) => {
          const q = S.P[0].person;
          if (first) {
            const w = q.yaw + Math.PI + (from * Math.PI) / 180; // carried away from where it comes
            S.folk.knock(q, [Math.sin(w) * speed, -Math.cos(w) * speed], { kind: kind === '-' ? null : kind });
            S.x = q.x;
          }
          for (let i = 0; i < Math.round(dt * 60); i++) S.step(1 / 60);
          S.look(q.x, 0.75, q.z, far, 90 - turn, 6, 24);
          S.draw(4);
          return [q.fall?.f.kind, q.fall?.phase, q.act, q.x.toFixed(2), q.z.toFixed(2), q.yaw.toFixed(2)].join(' ');
        },
        [to - t, !n, kind, +from, +speed, turn, far],
      );
      if (process.env.V) console.log(kind, to, said);
      t = to;
      F.push(path.join(dir, `${i}-${n}.png`));
      await p.screenshot({ path: F.at(-1) });
    }
  }
  await b.close();
  execFileSync('python3', [path.join(__dirname, '../missions/sheet.py'), out, String(Math.min(8, at.length)), '230', ...F]);
  fs.rmSync(dir, { recursive: true });
})();
