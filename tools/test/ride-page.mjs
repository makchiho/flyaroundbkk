// node tools/test/ride-page.mjs [lon,lat] : the whole page on a card that draws nothing (as page.mjs starts it). One after the other into a
// tuk-tuk, a car, a scooter and a long-tail boat, 2 s of driving, out, in again with the key, out, 2 s on foot. Any error said or thrown in a frame is a fault,
// and so is a picture without the player in it. LOUD=1 shows messages as they come. Says `ride-page ok`
import './dummy/files.mjs';
import { open, said, lost } from './dummy/page.mjs';
const at = process.argv.slice(2).find((q) => /^[\d.]+,/.test(q)) || '100.5085,13.7385', // Yaowarat, with the river near by
  t0 = Date.now(),
  B = await open(`?still&n=2&lite&at=${at},200,0,30,3`),
  { E, C } = B,
  { play } = await import('../../js/play/index.js'),
  { ll } = B,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  secs = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
console.log('ready after', secs());
let bad = 0,
  hand = {};
const check = (ok, ...what) => (ok || bad++, (ok ? !!process.env.LOUD : true) && console.log(ok ? 'ok  ' : 'BAD ', ...what));
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: undefined, gas: undefined, back: undefined, kind: 'keys' }, hand); // prettier-ignore
// is the player among what is drawn, whole, and where the game says they are? -> '' or what is wrong
function missing() {
  const parts = E.scene.children.filter((o) => o.name === 'person' && o.material.uniforms.uRow.value === 0); // the first row is the player's
  if (!parts.length) return 'no body';
  if (!parts.every((o) => o.visible)) return 'not shown';
  const { uRoot, tBones } = parts[0].material.uniforms,
    m = uRoot.value.elements, // from the eye
    eye = E.camera.position,
    off = Math.hypot(m[12] + eye.x - play.me.x, m[13] + eye.y - play.me.y, m[14] + eye.z - play.me.z);
  if (!(off < 5)) return `${off.toFixed(1)} m off`;
  return tBones.value.image.data.subarray(0, 600).every(Number.isFinite) ? '' : 'bones broken';
}
async function go(seconds, keys = {}, each) {
  hand = { ...keys };
  for (let k = 0; k < seconds * 30; k++) {
    tick(1 / 30);
    delete hand.use;
    each?.(k);
    if (k % 5 === 4) await wait(1);
  }
  hand = {};
}
const [x, z] = ll(...at.split(',').map(Number));
play.enter('foot', { x, z, yaw: 0 });
for (let k = 0; k < 400 && !(play.hero && !missing() && !E.stat.want && E.idle()); k++) (await go(0.1), await wait(10));
check(play.hero, 'the body has come', secs());
check(!missing(), 'on foot it is drawn', missing());
console.log('on foot after', secs());
for (const ride of ['tuktuk', 'sedan', 'scooter', 'longtail']) {
  const before = said.length;
  let n = 0;
  const none = [],
    look = () => {
      if (play.mode === 'drive' && !play.ride) return; // a new one waits for its ground: nothing to sit in yet
      const m = missing();
      n++;
      if (m) none.push(`${m} (${play.mode}, picture ${n})`);
    };
  play.enter('drive', { ride, look: 1 });
  await go(1, {}, look);
  const from = [play.me.x, play.me.z];
  check(play.mode === 'drive' && play.ride?.id === ride, ride, 'is entered', play.mode, play.ride?.id);
  await go(2, { gas: 1, move: [0, 1] }, look);
  const far = Math.hypot(play.me.x - from[0], play.me.z - from[1]);
  check(far > 1, ride, 'drives', far.toFixed(1) + ' m');
  await go(3, { brake: true }, look);
  await go(0.1, { use: true }, look);
  await go(4, {}, look);
  check(play.mode === 'foot', ride, 'lets you out', play.mode);
  if (ride !== 'longtail') {
    // the way everybody does it: up to one that stands there, and in with the key
    check(play.offer, ride, 'is offered to whoever stands beside it');
    await go(2.5, { use: true }, look);
    check(play.mode === 'drive' && play.ride, ride, 'takes you in again', play.mode);
    await go(0.1, { use: true }, look);
    await go(3, {}, look);
    check(play.mode === 'foot', ride, 'lets you out again', play.mode);
  }
  await go(2, { move: [0, 1] }, look);
  check(!none.length, ride, `${none.length} of ${n} pictures without the player`, [...new Set(none)].slice(0, 4).join(', '));
  const say = said.slice(before).filter((q) => q[0] === 'error');
  check(!say.length, ride, say.length, 'errors');
  console.log(ride, far.toFixed(1) + ' m,', secs());
}
const all = new Map();
for (const [kind, text] of said) if (kind === 'error') all.set(text.slice(0, 500), 1 + (all.get(text.slice(0, 500)) || 0));
for (const [text, n] of all) console.log(`${n} x ${text}`);
if (lost.size) console.log('  files not there:', [...lost].slice(0, 12).join(' '));
if (all.size) bad++;
console.log(bad ? 'ride-page: FAULTS' : `ride-page ok, ${secs()}`);
process.exit(bad ? 1 : 0);
