// Does one see the player change to fewer triangles and back? node tools/dev/heads/drawback.cjs OUT CHECKOUT [figure ...]
// On the player's own stage as a phone: the lens draws back from 2 to 5 m and comes forward again, 5 cm a picture, 30 pictures a second, by day, player walking and standing,
// from behind and from the front. The same way three times, each on a fresh page: `real` as in the game, `fine` always with all triangles, `again` that once more.
// Says at which distances the step changes, and around each change, picture by picture, how many dots differ by more than 8 and 24 of 255: real against fine, fine against
// again (what the measuring itself makes), fine against its own picture before (what the way of the lens alone makes). Pictures go to OUT.
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process');
const [, , out, co = 'heads', ...some] = process.argv;
const PLAN = [];
for (let i = 0; i <= 60; i++) PLAN.push(2 + i * 0.05);
for (let i = 59; i >= 0; i--) PLAN.push(2 + i * 0.05);
(async () => {
  require('node:fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const figure of some.length ? some : ['blossom', 'blouse'])
    for (const [yaw, v] of [
      [180, 1.4],
      [180, 0],
      [20, 1.4],
    ]) {
      const name = `${figure}-${yaw}-${v ? 'walk' : 'stand'}`;
      let changes = [];
      const wanted = PLAN.map((d, i) => i).filter((i) => PLAN[i] > 2.08 && PLAN[i] < 3.46);
      for (const how of ['real', 'fine', 'again']) {
        const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
        p.setDefaultTimeout(600e3);
        p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)));
        await p.addInitScript(() => {
          let s = 7;
          Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
          const now = performance.now.bind(performance);
          window.__now = null;
          performance.now = () => window.__now ?? now();
        });
        await p.goto(`http://localhost:8800/${co}/js/play/hero/test.html?phone=1`);
        await p.waitForFunction(() => document.title === 'ready');
        const at = [0, 1.1, 0];
        await p.evaluate(
          async ([figure, yaw, at, how]) => {
            const { everyone } = await import(new URL('js/play/hero/draw.js', document.baseURI).href);
            await window.shot({ wear: { figure }, yaw, v: 0, h: 14, fov: 62, size: 2.4, pit: 10, at });
            const [f] = everyone,
              w = f.A.whole;
            for (let i = 0; i < 100 && !w.mid; i++) await new Promise((r) => setTimeout(r, 100));
            if (!w.mid) throw new Error('no middle step');
            if (how !== 'real') f.size = () => ((f.small = false), f.fit());
            // folds and pores come after some hundred pictures (Figure.paint): all three ways begin when they are there
            const relief = f.painted[2].tRelief,
              flat = relief.value;
            for (let i = 0; i < 700; i++) window.hero.pose({}, 1 / 60);
            for (let i = 0; i < 200 && relief.value === flat && f.asked; i++) await new Promise((r) => setTimeout(r, 50));
            window.f = f;
            window.__now = 1e6;
            E.G.uFrame.value = 100;
          },
          [figure, yaw, at, how],
        );
        let small = null;
        for (let i = -30; i < PLAN.length; i++) {
          const now = await p.evaluate(
            ([i, d, yaw, v, at]) => {
              const { E, hero, THREE } = window,
                a = (yaw * Math.PI) / 180,
                b = (10 * Math.PI) / 180;
              window.__now += 1000 / 30;
              hero.place(0, 0, 0, Math.PI);
              hero.pose({ vx: 0, vz: v }, 1 / 30);
              E.camera.position.set(
                at[0] + Math.sin(a) * Math.cos(b) * d,
                at[1] + Math.sin(b) * d,
                at[2] + Math.cos(a) * Math.cos(b) * d,
              );
              const to = new THREE.Vector3(...at);
              E.camera.lookAt(to);
              E.frame(1 / 30, to, d);
              return !!window.f.small;
            },
            [i, PLAN[Math.max(0, i)], yaw, v, at],
          );
          if (how === 'real' && i > 0 && small !== null && small !== now) changes.push(i);
          small = now;
          if (wanted.includes(i)) await p.screenshot({ path: `${out}/${name}-${how}-${i}.png` });
        }
        await p.close();
      }
      console.log(name, 'changes at', changes.map((i) => PLAN[i].toFixed(2) + ' m').join(', '));
      for (const i of changes) {
        const say = execFileSync('python3', ['-c', `
import sys,numpy as np
from PIL import Image
o,i=sys.argv[1],int(sys.argv[2])
im=lambda k,j:np.asarray(Image.open(f'{o}-{k}-{j}.png').convert('RGB')).astype(int)
f=lambda p,q:[int((abs(p-q).max(2)>t).sum()) for t in (8,24)]
for j in range(i-2,i+4):
    print('  picture',j-i,'real/fine',*f(im('real',j),im('fine',j)),'| fine/again',*f(im('fine',j),im('again',j)),'| fine/before',*f(im('fine',j),im('fine',j-1)))
r=[Image.open(f'{o}-{k}-{j}.png').convert('RGB') for k in ('real','fine') for j in range(i-2,i+3)]
w,h=r[0].size; z=Image.new('RGB',(w*5,h*2))
for n,q in enumerate(r): z.paste(q,(n%5*w,n//5*h))
z.save(f'{o}-row-{i}.png')
`, `${out}/${name}`, String(i)]).toString().trimEnd(); // prettier-ignore
        console.log(PLAN[i].toFixed(2) + ' m\n' + say);
      }
    }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
