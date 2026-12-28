// NODE_PATH=$(npm root -g) node tools/dev/sky/water-phone.cjs URL [picture.png] [--quick]: is water water on a phone? Exit 1 if not.
//   URL: the page's folder or index.html (unpacked, it asks for js/mods.js). It looks straight down at noon on Khlong Saen Saep and a pool at
//   Siam (with --quick on nothing else), on Lumphini's lake and on the river, and compares the colour of spots that are water with what each may look like.
const { chromium } = require('playwright');
const url = process.argv[2]?.replace(/[?#].*$/, ''),
  quick = process.argv.includes('--quick'),
  out = process.argv[3] !== '--quick' && process.argv[3];
if (!url) (console.log('water-phone.cjs URL [picture.png]'), process.exit(1));
const light = ([r, g, b]) => 0.3 * r + 0.6 * g + 0.1 * b;
// x, z, d: over what and from how high; spots: dots of the picture, 390 x 664
const VIEWS = [
  { x: 560, z: -420, d: 300, water: [
    { name: 'canal at Siam', spots: [[281, 290], [270, 385], [262, 440], [257, 490], [247, 545], [239, 610]], is: (c) => light(c) < 105 },
    { name: 'pool at Siam', spots: [[50, 285], [70, 275], [155, 245], [157, 280], [155, 325]], is: ([r, g, b]) => b > r + 40 && g > r + 30 },
  ] },
  { x: 1000, z: 1500, d: 900, water: [
    { name: "Lumphini's lake", spots: [[180, 60], [100, 130], [165, 240], [250, 210], [300, 200], [150, 290]], is: (c) => light(c) < 150 && c[1] >= c[2] - 4 },
  ] },
  { x: -1990, z: 2871, d: 200, water: [
    { name: 'the river', spots: [[60, 300], [100, 500], [250, 550], [330, 400], [200, 620], [320, 250]], is: ([r, , b]) => r > b + 12 && r < 215 },
  ] },
]; // prettier-ignore
(async () => {
  const t0 = Date.now(),
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  p.setDefaultTimeout(400000);
  await p.goto(url + '?still&n=1&lite&at=100.5400,13.7480,300,0,85');
  await p.waitForFunction(() => document.title === 'ready');
  let bad = 0;
  for (const [i, v] of VIEWS.slice(0, quick ? 1 : 9).entries()) {
    await p.evaluate(
      async ({ x, z, d }) => {
        const { E, C } = B,
          { updateMods } = await import(new URL('js/mods.js', document.baseURI).href),
          { runJobs } = await import(new URL('js/hooks.js', document.baseURI).href);
        E.setHour(12);
        C.set({ x, z, d, yaw: 0, pit: 1.5 });
        for (let k = 0; k < 700; k++) {
          runJobs(4, E.camera.position);
          updateMods(0.03, E.camera.position);
          C.update(0.03);
          E.stream(E.camera.position, C.t);
          E.camera.updateMatrixWorld();
          await new Promise((r) => setTimeout(r, 20));
          if (k > 10 && !E.stat.want && E.idle()) break;
        }
        for (let k = 0; k < 4; k++) E.frame(0, C.t, C.d);
      },
      { x: v.x, z: v.z, d: v.d },
    );
    const png = await p.screenshot(out ? { path: out.replace(/(\.png)?$/, `-${i + 1}.png`) } : {}),
      // the mean of 5 x 5 dots round each spot
      seen = await p.evaluate(
        async ({ data, spots }) => {
          const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()),
            c = new OffscreenCanvas(im.width, im.height).getContext('2d');
          c.drawImage(im, 0, 0);
          return spots.map(([x, y]) => {
            const a = c.getImageData(x - 2, y - 2, 5, 5).data;
            return [0, 1, 2].map((k) => Math.round(a.reduce((s, w, j) => s + (j % 4 === k ? w : 0), 0) / 25));
          });
        },
        { data: png.toString('base64'), spots: v.water.flatMap((w) => w.spots) },
      );
    for (const w of v.water) {
      const mine = seen.splice(0, w.spots.length),
        good = mine.filter(w.is).length,
        ok = good >= w.spots.length - 1; // a boat or a cloud's edge may lie over one of them
      if (!ok) bad++;
      console.log(
        `${ok ? 'water    ' : 'NOT WATER'} ${w.name}: ${good} of ${mine.length} spots; ${mine.map((c) => c.join(',')).join('  ')}`,
      );
    }
  }
  console.log(`${bad ? 'BROKEN' : 'fine'}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
