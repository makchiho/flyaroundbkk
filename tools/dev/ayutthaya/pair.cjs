// The same view in two builds, on an emulated iPhone 14 (PC=1: computer), once everything stands: before, after, and the difference four times as strong.
//   NODE_PATH=$(npm root -g) node pair.cjs OUT.png URL-BEFORE URL-AFTER id[@hour][:x,z,yaw] ...     unpacked pages; people, clouds and leaves move, so they differ
const { chromium, devices } = require('playwright'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const [out, ua, ub, ...views] = process.argv.slice(2);
(async () => {
  const root = path.resolve(__dirname, '../../..'), { list } = await import(root + '/js/th/list.js'), { site } = await import(root + '/js/th/site.js'), files = []; // prettier-ignore
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const q of views) for (const url of [ua, ub]) {
    const [head, spot] = q.split(':'), [id, hour = 10] = head.split('@'), place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }; // prettier-ignore
    const [x, z, yaw] = spot ? spot.split(',').map(Number) : [go.x, go.z, go.yaw || 0], [E, N] = site(place).toCountry(x, z);
    const c = await b.newContext(process.env.PC ? { viewport: { width: 1000, height: 562 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(); // prettier-ignore
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => console.log('error', e.message.slice(0, 160)));
    // the same moment for both
    await p.addInitScript((d) => { const now = performance.now.bind(performance); Date.now = () => d + now(); }, 1798433540000);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + yaw) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: +hour, tries: 0 })); // prettier-ignore
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
    let calm = 0, i = 0; // prettier-ignore
    for (; i < 70 && calm < 4; i++) {
      await p.waitForTimeout(2000);
      calm = (await p.evaluate(async (id) => (await import(new URL('js/th/index.js', document.baseURI).href)).standing.get(id)?.idle, id)) ? calm + 1 : 0; // prettier-ignore
    }
    await p.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important;opacity:1!important;filter:none!important}' });
    await p.waitForTimeout(3000);
    const f = `${out}.${files.length}.png`;
    await p.screenshot({ path: f });
    files.push(f);
    const fine = await p.evaluate(async (id) => { const P = (await import(new URL('js/th/index.js', document.baseURI).href)).standing.get(id); return P.parts.filter((q) => q.s > 1.5).map((q) => q.name).join(', '); }, id); // prettier-ignore
    console.log(q, url, calm >= 4 ? 'all there' : 'NOT all there', '| finest:', fine);
    await c.close();
  }
  await b.close();
  execFileSync('python3', ['-c', `
import sys
from PIL import Image,ImageChops
F=[Image.open(f).convert('RGB') for f in sys.argv[2:]];h=700;S=[f.resize((round(f.width*h/f.height),h)) for f in F];w=S[0].width
c=Image.new('RGB',(w*3,h*(len(S)//2)))
for i in range(0,len(S),2):
  d=ImageChops.difference(S[i],S[i+1])
  for k,q in enumerate((S[i],S[i+1],d.point(lambda v:min(255,v*4)))): c.paste(q,(k*w,i//2*h))
c.save(sys.argv[1])`, out, ...files]);
  for (const f of files) fs.unlinkSync(f);
})().catch((e) => (console.log('FAIL', e.stack.slice(0, 400)), process.exit(1)));
