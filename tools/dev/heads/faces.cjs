// Every face that comes near in the scenes of the stories: node tools/dev/heads/faces.cjs OUT CHECKOUT [part of a mission's id] [--phone] [--hour 13] [--most 6] [--near 4] [--part 0/2] [--strip N]
// Goes from scene to scene without playing what lies between, lets every line begin and takes a picture a second and a half into it. Whoever is nearer than so many metres and
// looks towards the lens is cut out with the shoulders. OUT/faces.jsonl says of each: scene, line, who, metres, how drawn, eyes; OUT/*.png the cuts, OUT/full-*.jpg the pictures.
// --open hlp-hall,seng-stall: no scenes, but the faces of whoever is near at these places of js/play/missions/world.js, --most of them.
// --strip N: instead of one picture a line N of them, a tenth of a second apart, to see eyes and mouths move. --hour: every scene at that hour instead of its own.
const { chromium, devices } = require('playwright'),
  fs = require('node:fs');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  PHONE = args.includes('--phone') && !!args.splice(args.indexOf('--phone'), 1),
  HOUR = opt('hour', null),
  MOST = +opt('most', 6),
  NEAR = +opt('near', 4),
  STRIP = +opt('strip', 1),
  LINE = opt('line', null),
  OPEN = opt('open', null),
  [part, parts] = opt('part', '0/1').split('/').map(Number),
  [out, co, id = ''] = args;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = PHONE
      ? await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 2 })).newPage()
      : await b.newPage({ viewport: { width: 1024, height: 576 } }),
    said = new Set();
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => said.add('PAGEERROR ' + e.message.slice(0, 200)));
  await p.goto(`http://localhost:8800/${co}/index.html?still&hud&n=1&lite&at=100.5123,13.7435,160,0,25`);
  await p.waitForFunction(() => document.title === 'ready');
  const list = await p.evaluate(async (id) => {
    const imp = (f) => import(new URL(f, document.baseURI).href),
      { play, solid } = await imp('js/play/index.js'),
      { updateMods } = await imp('js/mods.js'),
      { W } = await imp('js/play/missions/world.js'),
      { folk } = await imp('js/th/folk/index.js'),
      { BONE } = await imp('js/play/hero/rig.js'),
      { MISSIONS } = await imp('js/play/missions/book.js'),
      { flatten } = await imp('js/play/missions/steps.js'),
      THREE = await import('three'),
      { E, C, Tr } = window.B,
      story = window.B.mods.missions.story,
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    play.read = () => {
      const i = play.input;
      for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = false;
      i.move = [0, 0];
      i.look = [0, 0];
      i.steer = i.gas = i.back = 0;
      i.kind = 'keys';
    };
    const F = (window.F = { story, play, E, W, folk, fixed: null });
    W.clock = (h) => E.setHour(F.fixed ?? h);
    F.step = (dt) => {
      updateMods(dt, E.camera.position);
      C.update(dt);
      E.stream(E.camera.position, C.t);
      Tr.update(dt, E.camera.position);
      E.camera.updateMatrixWorld();
    };
    F.run = async (sec, until = () => false) => {
      const n = Math.round(sec * 30);
      for (let k = 0; k < n && !until(); k++) {
        F.step(1 / 30);
        if (k % 5 === 4) await wait(E.stat.want > 3 ? 25 : 0);
      }
    };
    F.calm = async (secs) => {
      const t0 = performance.now();
      while (performance.now() - t0 < secs * 1000) {
        F.step(0);
        await wait(40);
        const s = folk.stats?.() ?? {};
        if (!E.stat.want && E.idle() && !s.waiting && (W.settled?.() ?? true)) break;
      }
    };
    F.draw = (n, dt = 0) => {
      for (let k = 0; k < n; k++) {
        if (k && !dt) updateMods(0, E.camera.position);
        else F.step(dt);
        E.frame(k && !dt ? 0 : dt || 0.016, C.t, C.d);
      }
    };
    F.begin = async (id, i, hour) => {
      F.fixed = hour;
      if (story.run) story.quit();
      story.start(id, { again: true });
      const r = story.run;
      r.enter(i);
      if (hour !== null) E.setHour(hour);
      const s = r.step_;
      if (s?.do === 'meet') {
        // stands before them at once
        await F.run(0.3);
        const q = W.where?.(s.who) ?? (s.at && W.at(s.at));
        if (q)
          W.move(
            {
              E: q.E + Math.sin(q.yaw ?? 0) * 1.5,
              N: q.N + Math.cos(q.yaw ?? 0) * 1.5,
              yaw: (q.yaw ?? 0) + Math.PI,
              kind: q.kind,
              y: q.y,
            },
            { ride: null, leap: true },
          );
      }
      await F.calm(12);
      await F.run(6, () => r.talk && W.stage && r.talk.said === 0);
      await F.calm(12);
      return { talk: !!r.talk, lines: r.talk?.lines.length ?? 0, do: s?.do, i: r.i, at: s?.spec?.at ?? s?.scene?.at ?? s?.at };
    };
    F.line = async (n) => {
      const r = story.run;
      if (!r?.talk || !W.stage) return null;
      r.talk.n = n;
      r.talk.t = 0;
      r.talk.said = -1;
      await F.run(1.4, () => !r.talk);
      return r.talk ? r.talk.lines[n].slice(0, 3) : null;
    };
    // who is near the lens, and where in the picture: x, y of the head, how many dots high it is
    F.near = (most) => {
      const c = E.camera,
        v = new THREE.Vector3(),
        up = new THREE.Vector3(),
        all = [];
      const add = (name, p, tall, yaw, more) => {
        v.set(...p);
        const d = v.distanceTo(c.position);
        if (d > most) return;
        const f = Math.cos(yaw - Math.atan2(c.position.x - p[0], -(c.position.z - p[2])));
        up.copy(v).y += 0.12 * tall;
        v.project(c);
        up.project(c);
        if (v.z > 1 || Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) return;
        all.push({
          who: name,
          d: +d.toFixed(2),
          front: +f.toFixed(2),
          x: (v.x + 1) / 2,
          y: (1 - v.y) / 2,
          h: Math.abs(up.y - v.y) / 2,
          ...more,
        });
      };
      for (const q of folk.minds) {
        const o = q.body;
        if (!o?.p || q.fresh) continue;
        const i = BONE.head * 3,
          at = o.toScene([o.p[i], o.p[i + 1] + 0.05, o.p[i + 2]]);
        add(q.id ?? q.who?.id ?? q.who?.name ?? '?', at, 1, q.yaw, {
          model: q.model ?? null,
          fit: !!q.fit,
          shown: q.shown,
          gaze: o.gaze?.map((g) => +g.toFixed(2)),
          speak: +(q.speak ?? 0).toFixed(1),
          mood: q.mood,
        });
      }
      const me = [...(F.everyone ?? [])].find((f) => f.mine && f.shown);
      if (me) {
        const e = me.root.elements,
          s = Math.hypot(e[4], e[5], e[6]);
        add('YOU', [e[12], e[13] + (me.A?.rest?.[BONE.head * 3 + 1] ?? 1.55) * s, e[14]], 1, play.me.yaw ?? 0, {
          model: 'player',
        });
      }
      return all;
    };
    // a buffer whose numbers were let go of, and whose copy on the card is gone as well: each such mesh drawn alone, whoever throws is it
    F.culprits = () => {
      const bad = [];
      E.scene.traverse((m) => {
        const at = m.geometry && [...Object.entries(m.geometry.attributes), ['index', m.geometry.index]].filter(([, a]) => a && !a.data && !a.isGLBufferAttribute && a.array === null); // prettier-ignore
        if (!at?.length) return;
        try {
          const alone = new THREE.Scene();
          alone.matrixWorldAutoUpdate = false;
          alone.children.push(m); // it stays where it hangs
          E.renderer.render(alone, E.camera);
        } catch (e) {
          bad.push([m.name, m.parent?.name, m.visible, at.map(([k]) => k).join(), e.message.slice(0, 60)].join(' '));
        }
      });
      return [...new Set(bad)].slice(0, 12);
    };
    F.everyone = (await imp('js/play/hero/draw.js')).everyone;
    // the open game: the player set down at a place of the stories, and the lens before the face of one after the other of whoever is near
    F.visit = async (place, hour) => {
      if (story.run) story.quit();
      const q = W.at(place);
      if (!q) return -1;
      W.move({ E: q.E, N: q.N, yaw: q.yaw ?? 0, kind: q.kind, y: q.y }, { ride: null, leap: true });
      if (hour !== null) E.setHour(hour);
      await F.calm(12);
      await F.run(4);
      await F.calm(12);
      const me = [play.me.x, play.me.z];
      F.met = [...folk.minds].filter((m) => m.body?.p && !m.fresh).sort((a, b) => Math.hypot(a.x - me[0], a.z - me[1]) - Math.hypot(b.x - me[0], b.z - me[1])); // prettier-ignore
      return F.met.length;
    };
    F.face = async (k) => {
      const m = F.met[k],
        i = BONE.head * 3,
        c = E.camera,
        look = () => {
          let at = m.body.toScene([m.body.p[i], m.body.p[i + 1] + 0.05, m.body.p[i + 2]]);
          if (Math.hypot(at[0] - m.x, at[2] - m.z) > 1) at = [m.x, m.y + 1.5, m.z]; // the body is still where it was drawn last
          c.position.set(at[0] + Math.sin(m.yaw + 0.35) * 2.8, at[1] + 0.05, at[2] - Math.cos(m.yaw + 0.35) * 2.8);
          c.updateMatrix(); // it aims from where its matrix says it is
          c.matrixWorld.copy(c.matrix);
          c.lookAt(...at);
          c.fov = 16; // whoever stands nearer than two metres makes way for the lens
          c.updateProjectionMatrix();
          c.updateMatrix();
          c.updateMatrixWorld(true);
        };
      look();
      const at = c.position.clone();
      for (let n = 0; n < 40; n++) {
        updateMods(1 / 30, at);
        look();
        if (n % 4 === 3) await wait(30);
      }
      for (let n = 0; n < 4; n++) E.frame(0.016, C.t, C.d);
      return { gone: ![...folk.minds].includes(m), place: [m.x, m.y, m.z].map((v) => +v.toFixed(1)), body: m.body.toScene([0, 0, 0]).map((v) => +v.toFixed(1)), who: String(m.id ?? m.role ?? '?'), model: m.model ?? null, fit: !!m.fit, role: m.role ?? null };
    };
    document.body.classList.replace('clean', 'rest');
    const list = [];
    for (const m of MISSIONS)
      if (m.id.includes(id))
        flatten(m.steps).steps.forEach((s, i) => (s.do === 'scene' || s.do === 'meet') && list.push([m.id, i, s.lines.length]));
    return list;
  }, id);
  for (const place of OPEN ? OPEN.split(',') : []) {
    const n = await p.evaluate(([q, h]) => window.F.visit(q, h), [place, HOUR === null ? null : +HOUR]);
    console.log(place, n, 'people');
    for (let k = 0; k < Math.min(n, MOST); k++) {
      const m = await p.evaluate((k) => window.F.face(k), k);
      if (process.env.SAY) console.log(JSON.stringify(m));
      await p.screenshot({ type: 'jpeg', quality: 92, path: `${out}/open-${place}-${k}-${m.role ?? ''}-${m.model}.jpg` });
    }
    if ([...said].length) console.log([...said].join(' | '));
    said.clear();
  }
  if (OPEN) return b.close();
  const mine = list.filter((_, k) => k % parts === part);
  console.log(mine.length, 'scenes');
  const log = fs.createWriteStream(`${out}/faces${parts > 1 ? part : ''}.jsonl`, { flags: 'a' });
  for (const [m, i, n] of mine) {
    const t0 = Date.now(),
      name = `${m.replace('/', '-')}-${i}`;
    let got = 0;
    try {
      const s = await p.evaluate(([m, i, h]) => window.F.begin(m, i, h), [m, i, HOUR === null ? null : +HOUR]);
      if (!s.talk) {
        console.log(name, 'does not begin', JSON.stringify(s));
        continue;
      }
      for (const l of LINE === null ? [...Array(Math.min(n, MOST)).keys()] : [+LINE]) {
        const line = await p.evaluate((l) => window.F.line(l), l);
        if (!line) break;
        for (let k = 0; k < STRIP; k++) {
          const near = await p.evaluate(
              ([most, k]) => (window.F.draw(k ? 3 : 6, k ? 1 / 30 : 0), window.F.near(most)),
              [NEAR, k],
            ),
            tag = `${name}-${l}${STRIP > 1 ? '-' + String(k).padStart(2, '0') : ''}`,
            faces = near.filter((f) => f.front > -0.1 && f.h > 0.03),
            png = await p.screenshot({ type: 'jpeg', quality: 92, path: `${out}/full-${tag}.jpg` });
          void png;
          for (const f of faces)
            (log.write(JSON.stringify({ tag, m, i, l, line: line.slice(0, 1).concat(line[2]), ...f }) + '\n'), got++);
        }
      }
    } catch (e) {
      console.log(name, 'FAIL', e.message.slice(0, 300));
      if (e.message.includes('byteLength'))
        console.log(name, 'given away and wanted again:', await p.evaluate(() => window.F.culprits()));
    }
    console.log(name, got, 'faces', ((Date.now() - t0) / 1000).toFixed(0) + 's', [...said].join(' | '));
    said.clear();
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
