// What one sees while the files of the land are still on their way: all of th/land/ is held back, then let through.
//   node tools/dev/ground/late.cjs NAME              Bangkok's south, east and west edge: before (above) and after (below)
//   node tools/dev/ground/late.cjs NAME 100.88,12.93  a journey there: coming out of the clouds, arrived, half a minute after the files are let through
// -> $THAI/shots/NAME.png. Without a graphics card allow about five minutes.
const { chromium } = require('playwright'),
  { execFileSync } = require('child_process'),
  [, , name, to] = process.argv,
  out = `${process.env.THAI || process.env.HOME + '/thai'}/shots/${name}`,
  files = [];
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  let free = false;
  p.setDefaultTimeout(400000);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)));
  await p.route('**/th/land/**', async (r) => {
    while (!free) await new Promise((ok) => setTimeout(ok, 200));
    await r.continue().catch(() => 0);
  });
  const shot = async () => {
    await p.waitForTimeout(1500);
    files.push(`${out}.${files.length}.png`);
    await p.screenshot({ path: files.at(-1), timeout: 300000 });
  };
  await p.goto('http://localhost:8800/ground/index.html?lite');
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
  if (to) {
    await p.evaluate(
      async ([lon, lat]) => {
        const { geo, O } = await import(new URL('js/land/frame.js', document.baseURI).href),
          C = B.C,
          [E, N] = geo(lon, lat);
        C.pilot = null;
        C.idle = 0;
        C.set({ x: 0, z: 0, y: 0, d: 2500, yaw: 0, pit: 0.4 });
        C.go({ x: E - O.x, z: -N - O.z, d: 2500, yaw: Math.PI, pit: 0.3 });
      },
      to.split(',').map(Number),
    );
    await p.waitForFunction(() => !B.C.fly || B.C.fly.t >= 1.55, null, { polling: 100 });
    await shot();
    await p.waitForFunction(() => !B.C.fly, null, { polling: 200 });
    await shot();
    free = true;
    await p.waitForTimeout(30000);
    await shot();
  } else
    for (free of [false, true]) {
      if (free) await p.waitForTimeout(25000);
      for (const i of [0, 1, 2]) {
        await p.evaluate(async (i) => {
          const { OLD } = await import(new URL('js/border.js', document.baseURI).href),
            [x, z, yaw] = [
              [9000, -OLD.south - 300, Math.PI],
              [OLD.east - 300, 3000, Math.PI / 2],
              [OLD.west + 300, 3000, Math.PI * 1.5],
            ][i],
            v = { x, z, yaw, y: 0, d: 1800, pit: 0.3 };
          B.C.fly = B.C.tour = null;
          B.C.pilot = () => B.C.set({ ...v });
        }, i);
        await shot();
      }
    }
  execFileSync('python3', [
    '-c',
    `import sys,os
from PIL import Image
F=sys.argv[2:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;c=Image.new('RGB',(w*3,h*(len(I)//3)))
for i,q in enumerate(I):c.paste(q,(i%3*w,i//3*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`,
    out + '.png',
    ...files,
  ]);
  console.log(out + '.png');
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
