// node tools/dev/sound/alone.cjs [server] : what the desk of a phone takes by itself, without the city, in MB of the page's process: before the touch, just
// opened, with the sounds of two places, with the radio's stations beside them, after it was switched off
const fs = require('fs');
const { chromium } = require('playwright');
const [base = 'http://localhost:8800/sound/'] = process.argv.slice(2);
// what goes on there, and what comes now and then
const PLACES = {
    START: [
      ['chorus.village', 'city.wash', 'wind.low', 'road.tyres'],
      ['crowd.market', 'tv'],
    ],
    'guitars at night': [
      ['city.wash', 'sea.far', 'wind.low', 'cricket', 'road.tyres'],
      ['street.trio', 'crowd.night', 'fry'],
    ],
  },
  NOW = ['talk.woman', 'talk.man', 'talk.woman', 'laugh.man', 'bird.koel', 'bird.myna', 'wok.clank', 'sea.ripple', 'dog.bark'];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }),
    p = await b.newPage();
  await p.route('**/alone.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><base href="${base}">` }));
  await p.goto(base + 'alone.html');
  await p.evaluate(async () => {
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports: { three: './vendor/three.module.js', 'three/addons/': './vendor/addons/' } });
    const html = await (await fetch('index.html')).text();
    map.textContent = /<script type="importmap">([^]*?)<\/script>/.exec(html)?.[1] ?? map.textContent;
    document.head.append(map);
    const [desk, { Switch }, { Radio }] = await Promise.all(
      ['js/sound/mixer.js', 'js/sound/switch.js', 'js/play/radio/index.js'].map((f) => import(new URL(f, document.baseURI).href)),
    );
    const s = new Switch(desk, (on) => desk.glide(desk.main.gain, on ? 0.8 : 0, 0.1));
    Object.assign(window, { desk, s, radio: new Radio(desk, () => s.on) });
    setInterval(() => s.on && desk.ctx && (desk.mix(), radio.update(0.1)), 100);
  });
  const { processInfo } = await (await b.newBrowserCDPSession()).send('SystemInfo.getProcessInfo'),
    page = processInfo.filter((q) => q.type === 'renderer').map((q) => q.id),
    cdp = await p.context().newCDPSession(p),
    size = async () => {
      await cdp.send('HeapProfiler.collectGarbage');
      await p.waitForTimeout(1500);
      return Math.max(...page.map((id) => +/RssAnon:\s+(\d+)/.exec(fs.readFileSync(`/proc/${id}/status`, 'utf8'))[1] / 1024));
    };
  let zero = 0;
  const tell = async (what) => {
    const n = await size();
    zero ||= n;
    const held = await p.evaluate(() => (desk.count.bytes / 1e6).toFixed(1) + (desk.busy() ? ', worker there' : ', no worker'));
    console.log(what.padEnd(34), `+${(n - zero).toFixed(1)} MB`, `(decoded ${held})`);
  };
  await tell('before the touch');
  await p.evaluate(() => s.press(true, true));
  await p.waitForTimeout(6000);
  await tell('opened, nothing sounds');
  for (const [name, L] of Object.entries(PLACES)) {
    await p.evaluate(
      ([[beds, near], now]) => {
        window.loops?.forEach((l) => l.stop());
        window.loops = [...beds.map((n) => new desk.Loop(n)), ...near.map((n) => new desk.Loop(n, { x: 2, y: 0, z: 2 }))];
        desk.room('street');
        window.shots ??= setInterval(
          () => desk.shot(now[(Math.random() * now.length) | 0], { x: 3, y: 0, z: 1, patience: 9 }),
          1500,
        );
      },
      [L, NOW],
    );
    for (const sec of [30, 40]) {
      await p.waitForTimeout(sec * 1000);
      await tell(`${name}, ${sec === 30 ? '30' : '70'} s`);
    }
  }
  await p.evaluate(() => radio.on('phone'));
  await p.waitForTimeout(60000);
  await tell('and the radio for a minute');
  // a call: everything stands still for a while, and then the music has to go on
  const music = () =>
    p.evaluate(async () => {
      let top = 0;
      for (let k = 0; k < 30; k++) {
        const d = new Float32Array(desk.an.fftSize);
        desk.an.getFloatTimeDomainData(d);
        top = Math.max(top, Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length));
        await new Promise((r) => setTimeout(r, 100));
      }
      return (20 * Math.log10(top + 1e-6)).toFixed(0) + ' dB';
    });
  await p.evaluate(() => (clearInterval(shots), loops.forEach((l) => l.stop())));
  await p.waitForTimeout(4000);
  console.log('the radio alone', await music());
  await p.evaluate(() => desk.ctx.suspend());
  await p.waitForTimeout(15000);
  await p.evaluate(() => desk.touch());
  await p.waitForTimeout(5000);
  console.log('after a call of 15 s', await music());
  await p.evaluate(() => s.press(false, true));
  await p.waitForTimeout(8000);
  await tell('switched off');
  await p.evaluate(() => s.press(true, true));
  await p.waitForTimeout(20000);
  await tell('and on again');
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
