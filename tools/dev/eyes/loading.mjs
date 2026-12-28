// What somebody sees from the link on, on an upright phone with a line of so many Mbit/s: node tools/dev/eyes/loading.mjs URL NAME [Mbit/s, 20]
// A picture whenever the words of the loading page or its look have changed, at most one a second, and what had come over the line by then. The line is
// true, the drawing is not: without a graphics card everything that is drawn takes many times as long as on a phone.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { chromium, devices } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'),
  [url, name, mbit = 20] = process.argv.slice(2),
  S = process.env.THAI || process.env.HOME + '/thai',
  { defaultBrowserType, ...d } = devices['iPhone 15 Pro'] || devices['iPhone 14'],
  b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await (await b.newContext(d)).newPage(),
  line = await p.context().newCDPSession(p);
await p.route(/fonts\.googleapis/, (r) =>
  r.fulfill({ status: 302, headers: { location: 'http://localhost:8800/work/fonts/kanit.css' } }),
);
let got = 0,
  files = 0,
  starts = 0,
  n = 0,
  was = '';
const missing = new Set();
await line.send('Network.enable');
await line.send('Network.emulateNetworkConditions', {
  offline: false,
  latency: 50,
  downloadThroughput: (mbit * 1e6) / 8,
  uploadThroughput: 1e6,
});
line.on('Network.loadingFinished', (e) => ((got += e.encodedDataLength), files++));
p.on('response', (r) => r.status() >= 400 && missing.add(r.status() + ' ' + r.url().split('/').slice(3).join('/')));
p.on('load', () => starts++);
// by the page's own clock, between the pictures too
await p.addInitScript(() => {
  window.SAID = [];
  let last = '';
  setInterval(() => {
    const w = document
      .querySelector('#loadText')
      ?.textContent.replace(/\d?\d%/, (q) => +q.slice(0, -1) - (+q.slice(0, -1) % 5) + '%');
    if (w && w !== last) window.SAID.push(`${(performance.now() / 1000).toFixed(1)} s ${(last = w)}`);
  }, 50);
});
const t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(5) + ' s';
await p.goto(url, { waitUntil: 'commit' });
for (let done = 0; done < 4 && Date.now() - t0 < 240e3;) {
  const q = await p
    .evaluate(() => {
      const e = document.querySelector('#load');
      return {
        over: !e || e.classList.contains('done'),
        text: (e?.innerText || '').replace(/\s+/g, ' ').trim(),
        go: !!document.querySelector('#go button'),
      };
    })
    .catch(() => ({ text: '-' }));
  const key = JSON.stringify(q);
  if (key !== was || q.over) {
    was = key;
    const f = `${S}/shots/${name}-${n++}.png`;
    await p.screenshot({ path: f, animations: 'allow', timeout: 60000 }).catch(() => {});
    console.log(
      `${sec()} ${(got / 1e6).toFixed(1).padStart(5)} MB ${String(files).padStart(4)} files  ${q.over ? 'the city, ' : ''}${q.go ? 'words to press, ' : ''}"${q.text}"`,
    );
  }
  if (q.over) done++;
  await p.waitForTimeout(700);
}
console.log((await p.evaluate(() => window.SAID)).join(' | '));
console.log(`${starts} start(s); missing: ${[...missing].join(', ') || 'nothing'}`);
await b.close();
