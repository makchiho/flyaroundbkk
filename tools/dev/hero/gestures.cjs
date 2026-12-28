// What people of the stories do with their hands, as a film strip: a row of them, one gesture each, a picture at each moment.
//   NODE_PATH=$(npm root -g) node tools/dev/hero/gestures.cjs OUT.jpg take,wink,sit:give,... [--at 0,.3,.6,1,1.6,2.4,3.4] [--turn 20] [--who jaem,tok,...] [--far 3.4] [--port 8800] [--talk]
// The words are those of the scenes (`does` in js/play/missions/bodies.js); sit:give = somebody who sits and gives. --talk: they speak meanwhile,
// as in a scene; --look: at the one to their left. One line of moments from top to bottom.
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a.splice(a.indexOf('--' + k), 2)[1] : d),
  flag = (k) => a.includes('--' + k) && !!a.splice(a.indexOf('--' + k), 1),
  at = opt('at', '0,.3,.6,1,1.6,2.4,3.4').split(',').map(Number),
  turn = +opt('turn', 20),
  who = opt('who', 'jaem,tonkhao,mek,ploy,somsak,kaew').split(','),
  far = +opt('far', 0),
  port = opt('port', 8800),
  root = opt('root', 'missions'),
  talk = flag('talk'),
  look = flag('look'),
  talks = flag('v'),
  [out, words] = a,
  list = words.split(',').map((w) => w.split(':'));
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: 190 * list.length, height: 330 } });
  p.setDefaultTimeout(300000);
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto(`http://localhost:${port}/${root}/js/th/folk/test.html`);
  await p.waitForFunction(() => document.title === 'ready');
  await p.evaluate(
    async ([list, who, turn, far]) => {
      const imp = (f) => import(new URL(f, document.baseURI).href),
        { body, does, sits } = await imp('js/play/missions/bodies.js'),
        { CAST } = await imp('js/play/missions/cast.js'),
        ids = who.filter((w) => CAST[w] && !CAST[w].animal),
        all = [...ids, ...Object.keys(CAST).filter((w) => !CAST[w].animal && CAST[w].look && !ids.includes(w))];
      window.does = does;
      await S.cast(
        list.map((w, i) => {
          const q = body(all[i % all.length], CAST[all[i % all.length]].look),
            base = w.length > 1 ? w[0] : null;
          return {
            row: q.row,
            role: q.role,
            act: base && does(base),
            sit: (base && sits(base)) || undefined,
            mute: true,
            yaw: Math.PI,
          };
        }),
      );
      S.look(0, 0.86, 0, far || 5.4, 90 - turn, 3, 24);
      for (let i = 0; i < 30; i++) S.step(0.05);
    },
    [list, who, turn, far],
  );
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gest')),
    F = [];
  let t = 0;
  for (const [n, to] of at.entries()) {
    const said = await p.evaluate(
      ([dt, first, list, talk, look]) => {
        const P = S.P.map((q) => q.person);
        if (first) P.forEach((q, i) => (q.do(does(list[i].at(-1))), look && P[i - 1] && q.see(P[i - 1].x, 1.5, P[i - 1].z, 99)));
        if (talk) P.forEach((q) => (q.speak = 1));
        for (let i = 0; i < Math.round(dt * 30); i++) S.step(1 / 30);
        S.draw(4);
        return P.map((q) =>
          [q.act, q.far?.toFixed(1), q.drawn, [...(q.stir?.on ?? [])].map(([k, v]) => k + v.k.toFixed(1)).join('+')].join(' '),
        );
      },
      [to - t, !n, list, talk, look],
    );
    if (talks) console.log(to, said.join(' | '));
    t = to;
    F.push(path.join(dir, n + '.png'));
    await p.screenshot({ path: F.at(-1) });
  }
  await b.close();
  execFileSync('python3', [
    path.join(__dirname, '../missions/sheet.py'),
    out,
    '1',
    String(Math.min(1500, 190 * list.length)),
    ...F,
  ]);
  fs.rmSync(dir, { recursive: true });
})();
