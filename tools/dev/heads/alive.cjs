// The faces of the painted people from close by, on the small stage: node tools/dev/heads/alive.cjs OUT.png CHECKOUT [--phone] [--hour 16] [--far 0.9] [--turn 90] [--who jaem,ploy] [--stage 0..1,...]
// A row for each: looking at the lens, a glance aside, lids down, and the mouth a third, two thirds and all the way open; the last two with brows up and down.
// --strip N: N pictures a tenth of a second apart while they say something, instead.
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process'),
  fs = require('node:fs');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  PHONE = args.includes('--phone') && !!args.splice(args.indexOf('--phone'), 1),
  WIN = args.includes('--win') && !!args.splice(args.indexOf('--win'), 1), // the slim shaders
  HOUR = +opt('hour', 16),
  FAR = +opt('far', 0.9),
  TURN = +opt('turn', 90),
  STRIP = +opt('strip', 0),
  ACT = opt('act', null), // with --strip: a movement of js/th/folk/acts.js instead of words
  SIZE = opt('size', '260'),
  WIDE = +opt('wide', 0.15), // metres to each side of the nose
  WHO = opt('who', 'son,tong,office,khrop,ploy,runner,jaem').split(','),
  [out, co = 'heads'] = args;
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: 340, height: 340 } });
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 400)));
  p.on('console', (m) => /rror|folk:/.test(m.text()) && console.log(m.text().slice(0, 900)));
  await p.goto(`http://localhost:8800/${co}/js/th/folk/test.html?phone=${PHONE ? 1 : 0}${WIN ? '&win=1' : ''}`);
  await p.waitForFunction(() => document.title === 'ready');
  const names = await p.evaluate(
    async ([who, phone, hour]) => {
      const imp = (f) => import(new URL(f, document.baseURI).href),
        { CAST: known, GUESTS } = await imp('js/play/missions/cast.js'),
        CAST = { ...GUESTS, ...known },
        { body } = await imp('js/play/missions/bodies.js');
      if (phone) window.E.Q.near = 1100;
      window.E.setHour(hour);
      const { S } = window,
        { MODELS, modelOf } = await imp('js/th/folk/model.js'),
        seeds = {},
        // somebody who gets that figure: =athlete
        of = (name, i) => {
          const m = MODELS.findIndex((q) => q.name === name),
            q = body('x' + i, { body: MODELS[m].fem ? 'woman' : 'man', age: 30, skin: ['c98f6a', 'a8744f', '8a5a3c'][i % 3] }),
            role = { athlete: 'runner', office: 'office' }[name] ?? 'walker';
          for (let n = 0; n < 60; n++)
            if (modelOf(q.row, 0, n / 60, role) === m)
              return ((seeds[i] = n / 60), { row: q.row, role, seed: n / 60, id: 'cast/' + name + i });
        };
      S.look(0, 1.5, 0, 3, 90, 2, 40);
      await S.cast(
        who.map((w, i) => (w[0] === '=' ? of(w.slice(1), i) : w === 'office' ? { role: 'office', sex: 'm' } : w === 'runner' ? { role: 'runner', sex: 'f' } : ((q) => ({ row: q.row, role: q.role, id: 'cast/' + w }))(body(w, CAST[w].look)))),
        1.6,
      ); // prettier-ignore
      for (let i = 0; i < 100; i++) (S.step(0.05), await new Promise((r) => setTimeout(r, 50)));
      window.HEAD = (await imp('js/play/hero/rig.js')).BONE.head;
      window.FACE = (await imp('js/th/folk/pose.js')).AT.face;
      window.crowd = [...S.folk.minds].sort((a, b) => a.x - b.x);
      return window.crowd.map((q) => [q.model, q.fit ? 'sewn' : 'painted', q.x.toFixed(2)]);
    },
    [WHO, PHONE, HOUR],
  );
  console.log(JSON.stringify(names));
  const pics = [],
    stages = [[0, 0, 0, 0, 0], [0.8, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 0.35, 0, 0], [0, 0, 0.7, 0, 1], [0, 0, 1, 0.6, 0], [0, 0, 0, -0.7, -0.8]]; // prettier-ignore
  for (let i = 0; i < names.length; i++) {
    for (let k = 0; k < (STRIP || stages.length); k++) {
      await p.evaluate(
        ([i, k, far, turn, set, wide, act]) => {
          const { S, crowd } = window,
            q = crowd[i],
            HEAD = window.HEAD,
            r = (turn * Math.PI) / 180;
          if (!k) {
            for (let n = 0; n < 20; n++) (q.see(q.x, q.y + q.stir.tall * 0.9, q.z + 3, 9), S.step(0.05));
            if (act) (q.do ? q.do(act) : (q.act = act), (q.speak = 0));
            else if (!set) q.speak = 9;
          }
          const h = q.body.toScene([0, q.body.p[HEAD * 3 + 1], 0]),
            y = h[1] + 0.055 * q.stir.poser.scale;
          S.look(q.x, y - 0.01, q.z + 0.05, far, turn, 2, (2 * Math.atan(wide / far) * 180) / Math.PI);
          q.see(q.x + Math.cos(r) * far, y, q.z + Math.sin(r) * far, 9);
          if (!set) for (let n = 0; n < 3; n++) S.step(1 / 30);
          else {
            for (let n = 0; n < 30; n++) S.step(1 / 30);
            const f = q.stir;
            if (f.face) {
              f.look_ ??= f.look;
              f.look = function (...a) {
                f.look_(...a);
                f.poser.gazes = set[0];
                f.face = set.slice(1);
                if (!q.drawn) f.P[window.FACE + 4] = set[0]; // a child
              };
              const g = f.poser;
              g.set_ ??= g.set;
              g.set = function (...a) {
                g.set_(...a);
                g.gaze[0] += set[0] * 0.45;
              };
            }
          }
          S.draw(7);
        },
        [i, k, FAR, TURN, STRIP ? null : stages[k], WIDE, ACT],
      );
      const f = `${out}.${i}-${k}.png`;
      await p.screenshot({ path: f });
      pics.push(f);
    }
  }
  await b.close();
  execFileSync('python3', [__dirname + '/../missions/sheet.py', out, String(STRIP || stages.length), SIZE, ...pics]);
  for (const f of pics) fs.unlinkSync(f);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 600)), process.exit(1)));
