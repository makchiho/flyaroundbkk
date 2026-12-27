// the whole game in Node on a card that draws nothing, and the robot of auto.js plays missions in it:
// S/tools/heavy.sh node tools/dev/missions/run.mjs bkk/sit [bkk/stool ...] [--pick 1] [--most 45] [--secs 900] [--full] [--from 4: begin at that step]
import './dummy/files.mjs';
import { ROOT } from './dummy/files.mjs';
import { open, said, lost } from './dummy/page.mjs';
const a = process.argv.slice(2),
  o = { pick: 0, most: 45, secs: 1500 },
  ids = [];
while (a.length) {
  const k = a.shift();
  if (k === '--full') o.full = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = +a.shift();
  else ids.push(k);
}
const t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's',
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const B = await open(`?still&n=1&lite&hud&at=100.5123,13.7435,160,0,25`);
console.log('page up', sec(), Math.round(process.memoryUsage().rss / 1e6), 'MB');
const imp = (p) => import(new URL(p, ROOT).href);
const { play, walk, solid, camera, toScene } = await imp('js/play/index.js'),
  { updateMods } = await imp('js/mods.js'),
  { E, C, Tr } = B;
Object.assign(globalThis, { play, walk, solid, camera, B });
const hand = { move: [0, 0], look: [0, 0] },
  T = (globalThis.T = { t: 0, hand });
play.read = () => {
  const i = play.input;
  for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
  i.move = [...hand.move];
  i.look = [...hand.look];
  i.steer = hand.steer ?? hand.move[0];
  i.gas = hand.gas ?? Math.max(0, hand.move[1]);
  i.back = hand.back ?? Math.max(0, -hand.move[1]);
  i.kind = 'keys';
};
T.step = (dt) => {
  updateMods(dt, E.camera.position);
  C.update(dt);
  E.stream(E.camera.position, C.t);
  Tr.update(dt, E.camera.position);
  E.camera.updateMatrixWorld();
  T.t += dt;
};
await imp('tools/dev/missions/auto.js');
const { story } = B.mods.missions;
if (ids[0] === 'bkk/sit') play.enter('fly', { auto: true, fresh: true });
const saidBefore = said.length;
let nan = false,
  good = '',
  shown = 0,
  texts = new Set();
const tell = () => {
  for (; shown < AUTO.log.length; shown++) console.log('  ', AUTO.log[shown]);
  for (let i = said.shown ?? saidBefore; i < said.length; i++) {
    const x = said[i].join(' ').slice(0, 700);
    if (!texts.has(x)) {
      texts.add(x);
      console.log('  !!', x);
    }
  }
  said.shown = said.length;
};
for (const id of ids) {
  console.log('==', id, sec());
  auto(id, o);
  if (o.from) story.adopt({ id, i: o.from });
  const from = T.t;
  let n = 0,
    ms = 0,
    worst = 0;
  while (T.t - from < o.secs && !AUTO.over) {
    const t = performance.now();
    try {
      T.step(1 / 30);
    } catch (e) {
      console.log('THROWN', e.stack.split('\n').slice(0, 8).join('\n'));
      tell();
      process.exit(1);
    }
    const d = performance.now() - t;
    if (!nan && [play.me.x, play.me.y, play.me.z, play.me.yaw].some(Number.isNaN)) {
      nan = true;
      console.log(
        'NOT A NUMBER',
        T.t.toFixed(2),
        'before:',
        good,
        'now:',
        JSON.stringify([play.mode, play.me, play.input, walk.body, camera.view]),
      );
    }
    if (!nan) good = JSON.stringify([play.mode, play.me, play.input, walk.body, camera.view]);
    ms += d;
    worst = Math.max(worst, d);
    if (++n % 3 === 0) await wait(E.stat.want > 3 ? 12 : 1); // the workers get their turn
    if (n % 30 === 0) tell();
    if ((Date.now() - t0) / 1000 > (o.real ?? 1000)) {
      console.log('out of time');
      break;
    }
  }
  tell();
  const r = story.run;
  console.log(
    '==',
    id,
    AUTO.over ? 'DONE ' + AUTO.over : `NOT DONE step ${r?.i} ${JSON.stringify(r?.step_)?.slice(0, 300)}`,
    'game',
    (T.t - from).toFixed(0) + 's',
    'real',
    sec(),
    'ms/step',
    (ms / n).toFixed(1),
    Math.round(process.memoryUsage().rss / 1e6),
    'MB',
  );
}
console.log('files not there:', [...lost].slice(0, 12).join(' '));
process.exit(0);
