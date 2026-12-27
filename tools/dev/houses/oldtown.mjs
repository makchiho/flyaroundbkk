// Twelve views of old Bangkok beside the same views on main, and how far they lie apart. Run it after every change that touches the rules for
// houses (js/worker.js, js/cut.js, js/aside.js, js/th/houses): Bangkok must never look worse than there.
//   node tools/dev/houses/oldtown.mjs [CHECKOUT] [--main bkk] [--only 1,4,12] [--again] [--keep]
// CHECKOUT is a folder of the workshop ($THAI, tools/dev/setup.sh), `houses` if left out; --main the folder that holds main.
// -> $THAI/shots/oldtown-1.jpg to -3.jpg, four views each: main on the left, the checkout in the middle, on the right where they differ.
// off     how far apart the pictures are in squares of 8 dots once their brightness is made equal, 0 to 100. Cars and trees alone make 2 to 4
// parts   how much of the picture has changed plainly, per cent
// before  `off` when the numbers were last kept (oldtown.json). WORSE: it has grown by more than 1.5 since. Then look, and keep them (--keep) only
//         if the picture is as good as main's
// The pictures of main are made once and used again; --again makes them anew. About twelve minutes, half of that the second time.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
const S = process.env.THAI || homedir() + '/thai',
  KEPT = new URL('./oldtown.json', import.meta.url),
  a = process.argv.slice(2),
  value = (k, d) => (a.includes(k) ? a.splice(a.indexOf(k), 2)[1] : d),
  flag = (k) => a.includes(k) && !!a.splice(a.indexOf(k), 1),
  main = value('--main', 'bkk'),
  only = value('--only', ''),
  [again, keep] = [flag('--again'), flag('--keep')],
  ours = a[0] || 'houses';
// lon, lat, distance, turn, pitch, height @ hour
const VIEWS = {
  dinso: '100.4985,13.7530,300,0,30,8 @10',
  hualamphong: '100.5140,13.7400,300,200,30,8 @10',
  saphan_khao: '100.5180,13.7480,320,0,30,8 @10',
  banglamphu: '100.4975,13.7600,260,90,28,8 @10',
  yaowarat: '100.5100,13.7405,220,45,25,8 @16',
  sampheng: '100.5045,13.7430,260,160,35,8 @10',
  nang_loeng: '100.5130,13.7590,280,270,30,8 @16',
  thewet: '100.5030,13.7690,300,180,28,8 @10',
  wongwian_yai: '100.4930,13.7270,300,0,30,8 @10',
  bang_rak: '100.5160,13.7270,280,330,28,8 @16',
  street: '100.5135,13.7415,40,35,5,4 @10',
  all: '100.5050,13.7480,1100,30,25,8 @10',
};
const names = Object.keys(VIEWS).filter((_, i) => !only || only.split(',').includes(String(i + 1))),
  // the view is part of the name: one that has been moved is not compared with a picture from its old place
  mark = (n) => VIEWS[n].replace(/[^\d]+/g, '_'),
  shot = (co, n) => `${S}/shots/oldtown-${co}-${n}-${mark(n)}.png`,
  run = (cmd, args) =>
    new Promise((ok) => {
      const p = spawn(cmd, args, { cwd: S, stdio: ['ignore', 'pipe', 'inherit'] });
      let out = '';
      p.stdout.on('data', (d) => (out += d));
      p.on('close', () => ok(out));
    });
async function pictures(co, list) {
  // a run stops by itself after five minutes: four views each
  for (let i = 0; i < list.length; i += 4) {
    const part = list.slice(i, i + 4),
      base = `${S}/shots/oldtown-${co}`,
      out = await run('node', ['tools/render.js', co, base + '.png', '--lite', '--n', '2', '--w', '960', '--h', '540', ...part.map((n) => `${VIEWS[n]} ${n}`)]);
    if (!out.includes('saved') || out.includes('STOPPED')) throw new Error(`${co}: ${out.slice(-400)}`);
    part.forEach((n, k) => execFileSync('mv', [`${base}.v${k}.png`, shot(co, n)]));
    console.log(co, part.join(' '));
  }
}
await Promise.all([pictures(main, names.filter((n) => again || !existsSync(shot(main, n)))), pictures(ours, names)]);
const PY = `
import sys, json
import numpy as np
from PIL import Image
names = sys.argv[2].split(','); shots = json.loads(sys.argv[3]); S = sys.argv[1]
res = {}; rows = []
for n in names:
    A, B = [Image.open(f).convert('RGB') for f in shots[n]]
    a, b = [np.asarray(q.resize((q.width // 8, q.height // 8), Image.BOX), float) / 2.55 for q in (A, B)]
    b = b * (a.mean() / max(b.mean(), 1))
    d = np.abs(a - b).mean(2)
    res[n] = [round(float(d.mean()), 1), round(float((d > 12).mean() * 100), 1)]
    m = Image.fromarray(np.uint8(np.clip(d * 6, 0, 255))).resize((640, 360))
    row = Image.new('RGB', (1920, 360))
    for i, q in enumerate((A.resize((640, 360)), B.resize((640, 360)), m.convert('RGB'))): row.paste(q, (i * 640, 0))
    rows.append(row)
for k in range(0, len(rows), 4):
    part = rows[k:k + 4]; o = Image.new('RGB', (1920, 360 * len(part)))
    for i, r in enumerate(part): o.paste(r, (0, i * 360))
    o.save(f'{S}/shots/oldtown-{k // 4 + 1}.jpg', quality=86)
print(json.dumps(res))`;
const now = JSON.parse(execFileSync('python3', ['-c', PY, S, names.join(), JSON.stringify(Object.fromEntries(names.map((n) => [n, [shot(main, n), shot(ours, n)]])))], { encoding: 'utf8' })),
  kept = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : {};
let worse = 0;
console.log('view'.padEnd(16), 'off'.padStart(6), 'parts'.padStart(7), 'before'.padStart(8));
for (const n of names) {
  const [off, parts] = now[n],
    bad = kept[n] && off > kept[n][0] + 1.5;
  if (bad) worse++;
  console.log(n.padEnd(16), off.toFixed(1).padStart(6), (parts.toFixed(1) + '%').padStart(7), (kept[n]?.[0].toFixed(1) ?? '-').padStart(8), bad ? ' WORSE' : '');
}
if (keep) writeFileSync(KEPT, JSON.stringify({ ...kept, ...now }, null, 1) + '\n');
console.log(`$THAI/shots/oldtown-1.jpg to -${Math.ceil(names.length / 4)}.jpg`);
process.exitCode = worse && !keep ? 1 : 0;
