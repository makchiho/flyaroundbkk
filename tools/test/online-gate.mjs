// Nobody joins, sends or is seen before "Play together" has been pressed: whatever else is done in the game, no connection of any kind is opened.
// The real page side (online-page.mjs) with a WebSocket and a fetch that only count. No server.     node tools/test/online-gate.mjs [case]
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const STORE = 'flyaround.online',
  CODE = '67HY9KQB',
  CASES = {
    fresh: {},
    'by a friend’s link': { hash: '#room=' + CODE },
    'by a link to meet among all': { hash: '#meet=' + CODE },
    'pressed Play alone before': { kept: { [STORE]: '{"alone":true}' } },
    'played before this rule': { kept: { [STORE]: '{"alone":false,"riders":"all"}' } },
    'pressed it, and there are only rooms': {
      kept: { [STORE]: `{"met":true,"alone":false,"world":{"ok":false,"at":${Date.now() - 3600e3}}}` },
      rooms: true,
    },
    'pressed it last time': { kept: { [STORE]: '{"met":true,"alone":false}' }, in: true },
    'pressed it, now alone, by a link': { kept: { [STORE]: '{"met":true,"alone":true}' }, hash: '#room=' + CODE },
  };
const which = process.argv[2];
if (!which) {
  let bad = 0;
  for (const k in CASES) {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), k], { encoding: 'utf8' });
    bad += r.status !== 0;
    console.log((r.stdout + r.stderr).trim());
  }
  process.exit(bad ? 1 : 0);
}
const asked = [];
class Socket {
  readyState = 0;
  bufferedAmount = 0;
  constructor(u) {
    asked.push(u);
  }
  close() {}
  send() {}
}
for (const k of ['fetch', 'EventSource', 'XMLHttpRequest'])
  globalThis[k] = function (u) {
    if (/^(file:|http:\/\/localhost:8800\/|data\/)/.test(String(u))) return Promise.reject(new Error('no files here')); // the game's own files
    asked.push(k + ' ' + u);
    return Promise.reject(new Error('no net'));
  };
Object.defineProperty(navigator, 'sendBeacon', { value: (u) => asked.push('beacon ' + u), configurable: true });
const { page } = await import('./online-page.mjs'),
  C = CASES[which],
  G = await page(Socket, { met: false, ...C }),
  { online, play } = G,
  run = (s) => {
    for (let i = 0; i < s * 60; i++) G.step(1 / 60);
  };
G.go({ mode: 'foot', E: 0, N: 0, yaw: 0, v: 1.4 });
run(3);
if (C.rooms) {
  // whoever is in no room does not even ask; the next day once, in case that has changed
  assert.deepEqual(asked, []);
  assert(online.state === 'rooms' && !online.alone && !online.world);
  const now = Date.now;
  Date.now = () => now() + 864e5;
  run(1);
  assert.equal(asked.length, 1, 'never asks again');
  Date.now = now;
  online.makeRoom({ open: true });
  run(1);
  assert.equal(asked.length, 2, 'a room is a reason to go there');
  assert(online.room.link.includes('#room=') && !online.room.open, 'a link into a world that is not there');
} else if (C.in) {
  assert.equal(asked.length, 1, 'who has pressed it once joins by themselves the next time');
} else {
  const quiet = (what) => assert.deepEqual(asked, [], `${which}: a connection after ${what}`);
  quiet('the start');
  assert(online.alone && online.state === 'alone' && !online.on && !online.near.length);
  assert.equal(online.invited, !!C.hash, 'invited');
  if (!C.kept) assert(online.riders === 'friends' && !online.world, 'not the careful way to begin');
  if (!C.hash) {
    // everything that can be called, but the button
    for (const [what, f] of Object.entries({
      'another name': () => online.rename(),
      riders: () => online.setRiders('friends'),
      mute: () => online.setMute(true),
      'a phrase': () => online.say(0),
      'a gesture': () => online.say('act wave'),
      'an offer': () => online.say('do convoy'),
      'a visit': () => online.visit(3),
      'a seat': () => online.sit(3),
      hiding: () => (online.hide(3), online.forgive()),
      driving: () => G.go({ mode: 'drive', v: 15 }),
      'the switch': () => online.setAlone(false),
      'a room of my own': () => online.makeRoom(),
      'a code': () => online.joinRoom(CODE),
      'a link while playing': () => ((location.hash = '#room=' + CODE), G.hash()),
    }))
      (f(), run(1.5), quiet(what));
    assert(online.alone);
  }
  online.meet();
  run(1);
  assert.equal(asked.length, 1, 'the button opens one line');
  if (C.hash || online.room) assert(asked[0].includes('r=' + CODE), 'into another room: ' + asked[0]);
  assert(asked[0].startsWith('ws://127.0.0.1:') && !online.invited);
  assert(JSON.parse(localStorage.getItem(STORE)).met, 'not remembered');
}
console.log(
  'ok  ',
  which + ':',
  C.rooms ? 'asks only for a room' : C.in ? 'joins by itself' : 'nothing before the button, one line after it',
);
process.exit(0);
