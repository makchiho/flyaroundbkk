// NODE_PATH=$(npm root -g) node tools/dev/andaman/peak.cjs URL PLACE STUB[,STUB] [...] : the highest moment of a phone's page at a place, and what makes it. The process is read
// every 200 ms from opening until 70 s later. Each STUB is one run with something taken away, in the page and in its workers, to see whether the peak goes with it:
//   base      nothing
//   nodecode  every picture is unpacked to one of 4 x 4 points
//   notex     nothing is sent to the graphics card's textures
//   gc        the page collects every two seconds (started with --expose-gc)
//   nobuf     nothing is sent to its buffers
// One line a run: highest and when, own and shared memory then, the mean of the last ten seconds; the swings of more than 60 MB within three seconds. The packed page.
const { chromium, devices } = require('playwright'), fs = require('fs'); // prettier-ignore
const [url, id, ...stubs] = process.argv.slice(2);
const root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
const STUB = {
  base: '',
  nodecode: `{const w=self.createImageBitmap.bind(self);self.createImageBitmap=async()=>w(new ImageData(4,4));}`,
  notex: `if(self.WebGL2RenderingContext){const P=WebGL2RenderingContext.prototype;for(const k of ['texSubImage2D','texSubImage3D','compressedTexSubImage2D','compressedTexSubImage3D','compressedTexImage2D','compressedTexImage3D'])P[k]=function(){};for(const k of ['texImage2D','texImage3D']){const f=P[k];P[k]=function(...a){const l=a.at(-1);if(l&&typeof l==='object')return;return f.apply(this,a)}}}`,
  nobuf: `if(self.WebGL2RenderingContext){const P=WebGL2RenderingContext.prototype;P.bufferSubData=function(){};const f=P.bufferData;P.bufferData=function(t,d,u){return f.call(this,t,typeof d==='number'?d:d?.byteLength||0,u)}}`,
  gc: `if(self.gc)setInterval(()=>self.gc(),2000);`,
};
const mem = (n) => { try { const t = fs.readFileSync(`/proc/${n}/status`, 'utf8'), g = (k) => +new RegExp(k + ':\\s+(\\d+)').exec(t)[1] / 1024; return [g('VmRSS'), g('RssAnon'), g('RssShmem')]; } catch { return [0, 0, 0]; } }; // prettier-ignore
// the process by kinds of mapping: how large the pieces are says who made them
const maps = (n) => {
  const K = {}; let name = '', size = 0; // prettier-ignore
  for (const l of fs.readFileSync(`/proc/${n}/smaps`, 'utf8').split('\n')) {
    const h = /^([0-9a-f]+)-([0-9a-f]+) (\S+) \S+ \S+ \d+\s*(.*)$/.exec(l);
    if (h) (size = (parseInt(h[2], 16) - parseInt(h[1], 16)) / 1048576), (name = h[4] ? (/shm|memfd/.test(h[4]) ? 'shared' : h[4].startsWith('[') ? h[4] : 'files') : (h[3].includes('x') ? 'code' : 'own') + (size < 1 ? ' <1' : size < 8 ? ' 1-8' : size < 32 ? ' 8-32' : ' >32')); // prettier-ignore
    else if (l.startsWith('Rss:')) K[name] = (K[name] || 0) + +/\d+/.exec(l)[0] / 1024;
  }
  return Object.entries(K).filter(([, v]) => v > 5).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '); // prettier-ignore
};
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
  for (const stub of stubs) {
    const code = stub.split(',').map((k) => STUB[k]).join(''); // prettier-ignore
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] }); // prettier-ignore
    const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(), wrong = new Set(); // prettier-ignore
    p.setDefaultTimeout(200e3);
    p.on('pageerror', (e) => wrong.add(e.message.slice(0, 90)));
    await p.addInitScript(`if(window===top){${code}}`);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    if (code) await c.route(/\.js(\?|$)/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: `if(!self.document&&!self.__s){self.__s=1;${code}}` + (await a.text()) }); }); // prettier-ignore
    const s = await b.newBrowserCDPSession(), t0 = Date.now(), S = []; // prettier-ignore
    await p.goto(url, { waitUntil: 'commit' });
    const ids = (await s.send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id); // prettier-ignore
    let top = 0, what = ''; // prettier-ignore
    while (Date.now() - t0 < 70e3) {
      const n = ids.map((q) => [q, mem(q)]).sort((a, b) => b[1][0] - a[1][0])[0];
      S.push([(Date.now() - t0) / 1000, ...n[1]]);
      if (n[1][0] > top + 25) (top = n[1][0]), (what = maps(n[0]));
      await new Promise((r) => setTimeout(r, 200));
    }
    const hi = S.reduce((a, q) => (q[1] > a[1] ? q : a)), end = S.filter((q) => q[0] > 60), over = S.filter((q) => q[1] > 850).length / S.length; // prettier-ignore
    let swings = 0;
    for (let i = 0; i + 15 < S.length; i++) if (Math.abs(S[i + 15][1] - S[i][1]) > 60) (swings++, (i += 14));
    const up = await p.evaluate((n) => { const q = window.B?.queue?.(); return !!q && Object.keys(q.took).some((k) => k.startsWith(n)); }, 'th:' + id).catch(() => '?'); // prettier-ignore
    console.log(`${id} ${stub.padEnd(9)} highest ${hi[1].toFixed(0)} at ${hi[0].toFixed(0)} s (own ${hi[2].toFixed(0)}, shared ${hi[3].toFixed(0)}); last ten seconds ${(end.reduce((a, q) => a + q[1], 0) / end.length).toFixed(0)}; over 850: ${(over * 100).toFixed(0)} %; swings ${swings}; place up: ${up}\n    then: ${what}${wrong.size ? '\n    wrong: ' + [...wrong].slice(0, 3).join(' / ') : ''}`); // prettier-ignore
    if (process.env.LINE) console.log('    ' + S.filter((_, i) => i % 5 === 0).map((q) => q[1].toFixed(0)).join(' ')); // prettier-ignore
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
