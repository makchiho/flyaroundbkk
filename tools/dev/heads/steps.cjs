// The player's figure with all its triangles and with the fewer ones of phones, dot against dot: node tools/dev/heads/steps.cjs OUT CHECKOUT
// Each of the four figures from behind, from the front and from the side, at 3, 4, 6 and 12 m, standing and walking, day and night, the lens and the dots of a phone.
// Says how many dots differ by more than 8 and 24 of 255: `new` fine against few, `own` fine against fine drawn once more. Pictures: left fine, right few.
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process');
const [, , out, co = 'heads'] = process.argv;
(async () => {
  require('node:fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  p.setDefaultTimeout(600e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)));
  await p.goto(`http://localhost:8800/${co}/js/play/hero/test.html?phone=1`);
  await p.waitForFunction(() => document.title === 'ready');
  const snap = async (name) => p.screenshot({ path: `${out}/${name}.png` });
  for (const figure of ['shirt', 'blossom', 'office', 'blouse'])
    for (const [far, yaw, v, h] of [
      [3, 180, 0, 16],
      [3, 0, 0, 16],
      [4, 180, 1.4, 16],
      [4, 90, 1.4, 16],
      [4, 180, 0, 20],
      [6, 200, 1.4, 16],
      [6, 20, 0, 20],
      [12, 0, 1.4, 16],
    ]) {
      const o = {
        wear: { figure },
        yaw,
        v,
        h,
        fov: 62,
        size: 2 * far * Math.tan((31 * Math.PI) / 180),
        pit: 10,
        at: [0, 1.1, 0],
      };
      const name = `${figure}-${far}-${yaw}-${v ? 'walk' : 'stand'}-${h}`,
        tris = [];
      for (const how of ['fine', 'few', 'again']) {
        tris.push(
          await p.evaluate(
            async ([o, how]) => {
              const { everyone } = await import(new URL('js/play/hero/draw.js', document.baseURI).href);
              if (how === 'fine') await window.shot(o);
              const [f] = everyone,
                w = f.A.whole;
              for (let i = 0; i < 100 && !w.mid; i++) await new Promise((r) => setTimeout(r, 100));
              if (!w.mid) throw new Error('no middle step');
              w.keep ??= w.low;
              f.size = () => {};
              f.small = how === 'few';
              w.low = how === 'few' ? w.keep : null;
              f.fit();
              // the pose stays as it is, only the pictures are drawn anew, from the same beginning
              const { E } = window,
                to = new window.THREE.Vector3(...o.at);
              E.G.uFrame.value = 100;
              E.forget();
              for (let i = 0; i < 9; i++) E.frame(i ? 0.001 : 0.016, to, 5);
              return f.meshes.map((m) => m.geometry.index.count / 3);
            },
            [o, how],
          ),
        );
        await snap(name + '-' + how);
      }
      const say = execFileSync('python3', ['-c', `
import sys,numpy as np
from PIL import Image
a,b,c=[np.asarray(Image.open(sys.argv[1]+'-'+k+'.png').convert('RGB')).astype(int) for k in ('fine','few','again')]
f=lambda p,q:[int((abs(p-q).max(2)>t).sum()) for t in (8,24)]
print('new',*f(a,b),'own',*f(a,c))
d=int(780*2*0.95); h=min(d,int(d*1.5/${far})); y0=780-h//2; w=min(780,int(h*.75)); x0=390-w//2
z=np.concatenate([a,b],1) if False else np.concatenate([a[y0:y0+h,x0:x0+w],b[y0:y0+h,x0:x0+w]],1).astype('u1'); im=Image.fromarray(z); k=1000/im.height; im.resize((int(im.width*k),1000)).save(sys.argv[1]+'-pair.png')
`, `${out}/${name}`]).toString().trim(); // prettier-ignore
      console.log(name, JSON.stringify(tris.slice(0, 2)), say);
    }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
