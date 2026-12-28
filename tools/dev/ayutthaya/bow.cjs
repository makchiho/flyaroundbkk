// NODE_PATH=$(npm root -g) node tools/dev/ayutthaya/bow.cjs URL FOLDER : in the page's own loop, as a player has it (tools/play.js draws again without moving the
// camera, and a boat under way leaves it behind there): standing in the bow of the long-tail round the island, ahead, down at the floor, then on a seat.
// Says how far the eye is from the body in every frame. Writes FOLDER/bow-N.png
const { chromium } = require('playwright');
const [url, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    p = await b.newPage({ viewport: { width: 800, height: 450 } });
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 200)));
  const note = { mode: 'foot', E: 4831, N: 66445, up: 4, yaw: 0, pit: 0.1, d: 100, v: 0, hour: 16, tries: 0 };
  await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify(note));
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
  await p.waitForTimeout(25000);
  const run = (f, a) => p.evaluate(f, a);
  await run(async () => {
    const at = (n) => import(new URL(n, document.baseURI).href);
    Object.assign(window, { V: await at('tools/dev/ayutthaya/voyage.mjs'), P: (await at('js/play/index.js')).play, CAM: (await at('js/play/index.js')).camera, EN: await at('js/engine.js') });
    window.far = [];
    const look = () => (window.far.push(Math.hypot(EN.camera.position.x - P.me.x, EN.camera.position.z - P.me.z)), requestAnimationFrame(look));
    look();
  });
  const there = () => run(async () => !!(await import(new URL('js/th/transit/index.js', document.baseURI).href)).transit.boats?.length);
  for (let i = 0; i < 90 && !(await there()); i++) await p.waitForTimeout(2000);
  let n = 0;
  const shoot = async (what) => {
    const L = await run(() => window.far.splice(0));
    await p.screenshot({ path: `${out}/bow-${n++}.png` });
    console.log(what, L.length, 'frames, eye from body', Math.min(...L).toFixed(2), 'to', Math.max(...L).toFixed(2), 'm', await run(() => P.mode));
  };
  for (const seat of [false, true]) {
    console.log(await run((s) => V.sit('ayutthaya-round', 700, s), seat));
    await p.waitForTimeout(9000);
    await run(() => window.far.splice(0));
    if (!seat) await p.keyboard.down('w');
    await p.waitForTimeout(16000);
    await p.keyboard.up('w');
    await shoot(seat ? 'seat' : 'bow');
    if (seat) break;
    await run(() => (P.input.look = [0, 0], CAM.view.pitch !== undefined && (CAM.view.pitch = -0.9)));
    await p.waitForTimeout(400);
    await shoot('down');
    await run(() => P.enter('foot', { x: P.me.x, z: P.me.z, y: 3, yaw: 0 }));
    await p.waitForTimeout(1500);
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
