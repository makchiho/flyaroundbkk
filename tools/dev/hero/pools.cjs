// NODE_PATH=$(npm root -g) node tools/dev/hero/pools.cjs URL : what do the tables of small parts (js/hero/pool.js) cost a frame? Walks, drives and flies a minute each through
// Siam to Ratchaprasong in steps of a sixtieth of a second, without drawing: only the table's own work is timed. Prints milliseconds a frame (mean, slowest hundredth, slowest),
// how often there was work, and whether the table in the end holds the same as one filled at one go.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await (await b.newContext({ viewport: { width: 480, height: 300 } })).newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 500)));
  await p.goto(process.argv[2]);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'));
  await p.waitForTimeout(20000);
  const rows = await p.evaluate(async () => {
    const u = (f) => import(new URL('js/' + f, document.baseURI).href),
      E = await u('engine.js'),
      sector = await u('sector.js'),
      { Field } = await u('hero/pool.js'),
      hold = Field.prototype.update,
      cam = E.camera,
      now = performance.now.bind(performance);
    let field = null;
    const channel = new MessageChannel();
    // the page's own pictures stop meanwhile: they would fill the table for another eye
    Field.prototype.update = function (...a) {
      field = this;
      return hold.apply(this, a);
    };
    while (!field) await new Promise((r) => setTimeout(r, 100));
    Field.prototype.update = function (...a) {
      return mine ? hold.apply(this, a) : undefined;
    };
    let mine = false;
    window.requestAnimationFrame = () => 0;
    // every site made beforehand, or the first round would pay for the second
    let ahead = 0;
    const out = [],
      eye = cam.position.clone(),
      was = [cam.position.clone(), cam.quaternion.clone()];
    // the clock of the page runs a sixtieth on with every step, or a walk looks like a flight to sector.js
    performance.now = () => now() + ahead;
    for (const [name, high, speed, turn] of [
      ['walk', 1.7, 1.5, 0.3],
      ['drive', 2.4, 12, 0.15],
      ['fly', 90, 40, 0.1],
      ['walk again', 1.7, 1.5, 0.3],
    ]) {
      const t = [];
      let fills = 0,
        waiting = 0,
        x = 480,
        z = -112;
      for (let i = 0; i < 3600; i++) {
        // the page has to breathe between two steps: a sleeping shape (js/doze.js) is opened by a helper, whose answer never comes otherwise
        const rest = now();
        await new Promise((r) => (channel.port1.onmessage = r, channel.port2.postMessage(0))); // prettier-ignore
        while (now() - rest < 4) await new Promise((r) => setTimeout(r, 0));
        ahead += 16.7 - (now() - rest);
        // along Rama I and back, looking about
        const s = speed / 60,
          leg = Math.floor((i * s) / 700) % 2 ? -1 : 1,
          yaw = (-Math.PI / 2) * leg + Math.sin(i / 90) * turn;
        x += s * leg * 0.99;
        z += s * leg * 0.13;
        eye.set(x, high, z);
        // (a picture of the page's own may have come in between and set the camera back)
        cam.position.copy(eye);
        cam.rotation.set(0, yaw, 0, 'YXZ');
        cam.updateMatrixWorld();
        sector.lookRound();
        const a = now(),
          todo = field.todo;
        mine = true;
        field.update(eye, 2.5);
        mine = false;
        t.push(now() - a);
        if (t.at(-1) > 0.05) (fills++, (waiting += todo > 0));
      }
      const all = t.reduce((a, b) => a + b, 0);
      t.sort((a, b) => a - b);
      out.push(
        `${name.padEnd(11)} ${(all / t.length).toFixed(3)} ms a frame, slowest hundredth ${t[3564].toFixed(1)}, slowest ${t.at(-1).toFixed(1)}; worked ${fills} times, ${waiting} because something was left`,
      );
      // what the table holds once all is done has to be what it holds when it is filled at one go
      const held = () => field.drawn.map((q) => q.name + ' ' + q.n);
      eye.x += 400; // where not everything has been made yet
      eye.z += 60;
      field.at = null;
      for (let i = 0; i < 400; i++) {
        mine = true;
        field.update(eye, 2.5);
        mine = false;
        if (!field.todo) break;
        await new Promise((r) => setTimeout(r, 10));
      }
      const left = field.todo,
        a = held();
      field.at = null;
      mine = true;
      field.update(eye, 1e9);
      mine = false;
      const other = held().filter((q, i) => q !== a[i]);
      out.push(`            left ${left}; ${other.length ? 'DIFFERENT from a fresh one: ' + other.slice(0, 6).join(', ') : 'same as a fresh one'}, ${field.drawn.reduce((s, q) => s + q.n, 0)} things`); // prettier-ignore
    }
    performance.now = now;
    cam.position.copy(was[0]);
    return out;
  });
  console.log(rows.join('\n'));
  await b.close();
})();
