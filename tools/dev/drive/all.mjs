// every land vehicle in Yaowarat: start, gas, the views, steer, get out
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/all.mjs   (from the checkout)
import { play, solid, walk, V, Tr, X, Z, go, tell, drive, camera, hooks, boxes } from './game.mjs';
const { runPlain } = await import(new URL('../../../js/hooks.js', import.meta.url).href);
const { LIST, SPECS } = await import(new URL('../../../js/play/vehicles-specs.js', import.meta.url).href);
const bad = (o, p = '', d = 0) => {
  if (typeof o === 'number' && !Number.isFinite(o)) console.log('NaN', p);
  else if (o && typeof o === 'object' && d < 4)
    for (const k in o) if (!['stand', 'S', 'seats'].includes(k)) bad(o[k], p + '.' + k, d + 1);
};
play.on('hint', (h) => console.log('hint', h.en));
play.on('bump', (p) => p > 0.2 && console.log('bump', p.toFixed(2)));
solid.load(X, Z, 90);
for (const id of process.argv[2]?.split(',') || LIST) {
  play.enter('foot', { x: X, z: Z });
  V.stands.length = 0; // or each runs into the one before it
  go(0.3);
  play.me.x = X;
  play.me.z = Z;
  play.enter('drive', { ride: id, x: X, z: Z });
  runPlain();
  go(0.6);
  runPlain();
  tell(id);
  if (play.mode !== 'drive') {
    continue;
  }
  const c0 = { ...play.me };
  go(3, { gas: 1 });
  tell(' gas');
  bad(play.ride, 'ride');
  for (const v of [0, 1, 2]) {
    const w = drive.state_() && modes().camera();
    bad(w, 'cam');
    if (v === 0 && id === 'sedan') console.log(JSON.stringify(w));
    go(0.034, { view: true });
  }
  go(1, { gas: 0.3, steer: 0.6 });
  tell(' steer');
  go(0.034, { use: true });
  go(5);
  tell(' out');
  bad(play.me, 'me');
  const s = V.stands.at(-1);
  console.log(
    '   stand',
    s.id,
    [s.x - X, s.y, s.z - Z].map((q) => q.toFixed(1)).join(' '),
    'roll',
    s.roll.toFixed(2),
    'pitch',
    s.pitch.toFixed(2),
    'dents',
    s.dents?.length || 0,
  );
}
function modes() {
  return M;
}
process.exit(0);
