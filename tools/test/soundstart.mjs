// The first press on the Sound button, in a real browser that is made to refuse one thing after the other, as Safari and old browsers do:
//   node tools/test/soundstart.mjs [name ...]        (a minute; needs Playwright with Chromium, no graphics)
// What it cannot show: Safari itself. It shows that each way round is really taken, that sound comes out, and that nothing waits for ever.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'),
  root = fileURLToPath(new URL('../../', import.meta.url)),
  TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const PAGE = `<!doctype html><base href="/"><script type="importmap">${/<script type="importmap">([^]*?)<\/script>/.exec(fs.readFileSync(root + 'index.html', 'utf8'))?.[1] ?? '{"imports":{}}'}</script>
<button id="snd" style="width:200px;height:80px">Sound</button><p id="else" style="height:200px">elsewhere</p>
<script type="module">
import * as desk from './js/sound/mixer.js';
import { Switch } from './js/sound/switch.js';
const s = new Switch(desk, (on) => desk.glide(desk.main.gain, on ? 0.8 : 0, 0.1));
window.desk = desk; window.button = s; window.answers = [];
document.getElementById('snd').onclick = async () => answers.push(await s.press(undefined, !!window.phone));
const wave = new Float32Array(8192);
// one kind of sound after the other: a bed of the worker, then an engine
window.hear = async (what) => {
  const q = what === 'bed' ? new desk.Loop('city.wash', { gain: 1 }) : new desk.Motor('scooter', { x: 0, y: 0, z: 2, own: true }).set({ rpm: 5200, load: 0.8, speed: 9 });
  let loud = 0;
  for (let i = 0; i < 50; i++) {
    desk.mix(); desk.quick();
    await new Promise((r) => setTimeout(r, 100));
    desk.an.getFloatTimeDomainData(wave);
    loud = Math.max(loud, Math.hypot(...wave) / wave.length ** 0.5);
  }
  q.stop(0.05);
  await new Promise((r) => setTimeout(r, 300));
  return loud;
};
window.up = true;
</script>`;
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/') return (r.setHeader('content-type', 'text/html'), r.end(PAGE));
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) return ((r.statusCode = 404), r.end());
  r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
// what the browser is made to do, and what must come of it. Each is told in the page before anything else runs
const CASES = {
  willing: { does() {}, rate: 32000 },
  'refuses 32 kHz': {
    does() {
      const A = AudioContext;
      window.AudioContext = class extends A {
        constructor(o) {
          if (o?.sampleRate) throw new DOMException('no such rate', 'NotSupportedError');
          super(o);
        }
      };
    },
    rate: 'own',
  },
  'wants no options at all, by its old name': {
    does() {
      const A = AudioContext;
      window.webkitAudioContext = class extends A {
        constructor(o) {
          if (o) throw new TypeError('no options');
          super();
        }
      };
      window.AudioContext = undefined;
    },
    rate: 'own',
  },
  'has no AudioWorklet': {
    does() {
      Object.defineProperty(BaseAudioContext.prototype, 'audioWorklet', { value: undefined });
      window.AudioWorkletNode = undefined;
    },
    plain: true,
  },
  'never answers for the worklet': {
    does: () => (AudioWorklet.prototype.addModule = () => new Promise(() => {})),
    plain: true,
    slow: true,
  },
  'has neither StereoPanner nor automationRate': {
    does() {
      BaseAudioContext.prototype.createStereoPanner = undefined;
      delete AudioParam.prototype.automationRate;
    },
  },
  // Safari: a context is asleep at first, and only what is asked inside the touch itself wakes it; whoever asks later never hears back
  'wakes only inside the touch': {
    does() {
      const A = AudioContext;
      window.AudioContext = class extends A {
        constructor(o) {
          super(o);
          this.awake = false;
          super.suspend();
        }
        get state() {
          return this.awake ? super.state : 'suspended';
        }
        resume() {
          if (touching()) this.awake = true;
          return this.awake ? super.resume() : new Promise(() => {});
        }
      };
    },
  },
  // the same, but says nothing when it does not: the first touch is not good enough, the second, elsewhere, is
  'sleeps through the first touch': {
    does() {
      const A = AudioContext;
      let n = 0;
      document.addEventListener('pointerdown', () => n++, true);
      window.AudioContext = class extends A {
        constructor(o) {
          super(o);
          super.suspend();
        }
        get state() {
          return n > 1 ? super.state : 'suspended';
        }
        resume() {
          return n > 1 ? super.resume() : new Promise(() => {});
        }
      };
    },
    again: 'elsewhere',
  },
  // an iPhone, when a call comes in or the screen is locked. `take()` takes the sound away, `give()` says that the call is over
  'is interrupted, and may go on by itself': { does: () => interrupted('by itself'), taken: 'itself' },
  'is interrupted until the next touch': { does: () => interrupted('touch'), taken: 'touch' },
  'says that it runs and stands still': { does: () => interrupted('still'), taken: 'itself' },
  'never comes back from it': { does: () => interrupted('never'), taken: 'touches' },
  // and a phone that is switched off holds nothing
  'is a phone': { does: () => (window.phone = true), phone: true, rate: 24000 },
  // what went wrong once must not be wrong for ever
  'loses the worker the first time': {
    does() {
      const W = Worker;
      let n = 0;
      window.Worker = class extends W {
        constructor(u, o) {
          super(n++ ? u : '/nothing/here.js', o);
        }
      };
    },
    fails: true,
  },
};
const wanted = process.argv.slice(2),
  b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
let bad = 0;
for (const [name, c] of Object.entries(CASES)) {
  if (wanted.length && !wanted.some((w) => name.includes(w))) continue;
  const p = await b.newPage(),
    said = [];
  p.on('pageerror', (e) => said.push('page: ' + e.message));
  try {
    // the context has to be made and woken before the touch is over, not a moment later
    await p.addInitScript(() => {
      window.inside = null;
      const A = AudioContext;
      let touched = false;
      window.touching = () => touched;
      document.addEventListener('click', () => ((touched = true), setTimeout(() => (touched = false))), true);
      window.AudioContext = class extends A {
        constructor(o) {
          super(o);
          window.inside = touched;
        }
      };
      window.interrupted = (how) => {
        const B = window.AudioContext;
        let first = null;
        window.AudioContext = class extends B {
          constructor(o) {
            super(o);
            first ??= this;
          }
          get state() {
            return this.gone && this.gone !== 'still' ? 'interrupted' : this.gone ? 'running' : super.state;
          }
          suspend() {
            if (this.gone === 'still') this.lain = true;
            return super.suspend();
          }
          resume() {
            const may =
              !this.gone ||
              (!this.call &&
                (this.gone === 'by itself' || (this.gone === 'touch' && touching()) || (this.gone === 'still' && this.lain)));
            if (!may)
              return this.call ? Promise.reject(new DOMException('interrupted', 'InvalidStateError')) : new Promise(() => {});
            this.gone = null;
            return super.resume();
          }
        };
        window.take = () => (
          AudioContext.prototype.__proto__.suspend.call(first),
          Object.assign(first, { gone: how, call: true })
        );
        window.give = () => (first.call = false);
      };
      Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true });
    });
    await p.addInitScript(`(${c.does.toString().replace(/^does\(/, 'function does(')})()`);
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction('window.up', null, { timeout: 20000 });
    assert.equal(await p.evaluate('desk.ctx'), null, 'nothing is made before the touch');
    const press = async () => {
      const n = await p.evaluate('answers.length');
      await p.click('#snd');
      await p.waitForFunction(`answers.length > ${n}`, null, { timeout: 25000 });
      return p.evaluate('answers.at(-1)');
    };
    const t0 = Date.now();
    if (c.fails) {
      assert.equal(await press(), false, 'it says that it failed');
      assert(await p.evaluate('button.failed'));
    }
    assert.equal(await press(), true, 'it is on');
    const took = Date.now() - t0;
    assert(took < (c.slow ? 12000 : 6000), `it took ${took} ms`);
    if (c.again) {
      assert.notEqual(await p.evaluate('desk.ctx.state'), 'running');
      await p.click('#else');
      await p.waitForFunction("desk.ctx.state === 'running'", null, { timeout: 3000 });
    } else assert.equal(await p.evaluate('window.inside'), true, 'made inside the touch');
    assert.equal(await p.evaluate('navigator.audioSession.type'), 'playback', 'not silenced by the switch of the telephone');
    const rate = await p.evaluate('desk.ctx.sampleRate');
    if (c.rate) assert(c.rate === 'own' ? rate !== 32000 : rate === c.rate, `rate ${rate}`);
    const bed = await p.evaluate("hear('bed')"),
      engine = await p.evaluate("hear('engine')");
    assert(bed > 0.001, `no bed: ${bed}`);
    assert(engine > 0.003, `no engine: ${engine}`);
    if (c.taken) {
      const was = await p.evaluateHandle('desk.ctx'),
        goes = async () => {
          const t = await p.evaluate('desk.ctx?.currentTime ?? 0');
          await p.waitForTimeout(400);
          return p.evaluate((t) => desk.ctx?.state === 'running' && desk.ctx.currentTime > t, t);
        };
      await p.evaluate('take()');
      await p.waitForTimeout(2600);
      assert(!(await goes()), 'it was not taken away');
      await p.evaluate('give()');
      let touches = 0,
        back = false;
      for (const t = Date.now(); !back && Date.now() - t < 14000;) {
        if (c.taken !== 'itself') {
          await p.click('#else');
          touches++;
          await p.waitForTimeout(1500);
        }
        back = await goes();
      }
      assert(back, 'it did not come back');
      assert(c.taken !== 'touch' || touches === 1, `it took ${touches} touches`);
      assert.equal(
        await p.evaluate((was) => was !== desk.ctx, was),
        c.taken === 'touches',
        'built afresh only when nothing else helps',
      );
      assert((await p.evaluate("hear('bed')")) > 0.001 && (await p.evaluate("hear('engine')")) > 0.003, 'silent afterwards');
    }
    if (c.phone) {
      assert((await p.evaluate('desk.count.bytes')) > 0);
      assert.equal(await press(), false);
      await p.waitForTimeout(1300);
      assert.equal(await p.evaluate('desk.ctx'), null, 'the context is still there');
      assert.equal(await p.evaluate('desk.count.bytes + desk.stock().length'), 0);
      assert.equal(await p.evaluate('navigator.audioSession.type'), 'auto', 'the music of others may go on');
      assert.equal(await press(), true);
      assert((await p.evaluate("hear('bed')")) > 0.001 && (await p.evaluate("hear('engine')")) > 0.003, 'silent the second time');
    }
    // off, and on again
    assert.equal(await press(), false);
    assert.equal(await press(), true);
    assert(!said.length, said.join('; '));
    const dB = (x) => (20 * Math.log10(x)).toFixed(0);
    console.log(
      `${name}: on after ${took} ms at ${rate} Hz, a bed ${dB(bed)} dB, an engine ${dB(engine)} dB${c.plain ? ' (the plain one)' : ''}`,
    );
  } catch (e) {
    bad++;
    console.log(`${name}: FAILED ${e.message.split('\n')[0]} ${said.join('; ')}`);
  }
  await p.close();
}
await b.close();
server.close();
console.log(bad ? `${bad} failed` : 'first press ok');
process.exit(bad ? 1 : 0);
