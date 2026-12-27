// The hand that makes the sounds and composes for the radio, away from the picture.
//   { rate, small }                      first of all -> { names, rooms }: what there is
//   { id, name, k }                      -> { id, ch, sr, gain, loop }          a sound of the bank
//   { id, room, sr }                     -> { id, ch, sr }                      the echo of a kind of place
//   { id, engine, base }                 -> { id, ch, sr, gain }                an engine at base turns a minute, for browsers without a worklet
//   { id, cue, region }                  -> { id, ch, sr, gain }                a small musical sign
//   { radio: { station, time, run } }    begin to play; then { more: seconds } -> { radio: run, n, time, ch, song } piece by piece
//   { radio: { score, run } }            the same for the music under a story (score.js); { radio: { station: -1, run } } ends either
//                                        Whoever begins to play ends all others, but with beside: true only the one with the number `old`
import { BANK, render } from './bank/index.js';
import { ROOMS, echo } from './rooms.js';
import { Engine } from './engine.js';
import { seam } from './dsp.js';
import { cue } from '../play/radio/cues.js';
import { Station } from '../play/radio/station.js';
import { room } from '../play/radio/mix.js';
import { shelf } from '../play/radio/air.js';
import { Score } from '../play/radio/score.js';
let rate = 48000,
  small = false; // a phone: one channel, and little is kept
const playing = new Map(); // run -> { radio, owed: seconds the page still wants }
const jobs = [];
const reply = (m, ch) =>
  postMessage(
    m,
    ch.map((d) => d.buffer),
  );
function make(j) {
  if (j.room) {
    const ch = echo(j.room, j.sr, j.small); // an echo has to have the rate of the page, the rest need not
    reply({ id: j.id, ch, sr: j.sr }, ch);
  } else if (j.engine) {
    const sr = rate,
      e = new Engine(j.engine, sr, 7),
      p = { rpm: j.base, load: 0.5, speed: 9, slip: 0, inside: 0, surface: 'asphalt' },
      run = (sec) => {
        const d = new Float32Array(Math.round((sec * sr) / 512) * 512);
        for (let i = 0; i < d.length; i += 512) e.run(d.subarray(i, i + 512), 512, p);
        return d;
      };
    run(0.5); // until it runs evenly
    const ch = [seam(run(3.5), sr >> 1)];
    reply({ id: j.id, ch, sr, gain: 1 }, ch);
  } else if (j.cue) {
    const { ch, gain } = cue(j.cue, j.region, rate);
    reply({ id: j.id, ch, sr: rate, gain }, ch);
  } else {
    const { ch, sr, gain, wide } = render(j.name, j.k, rate, small);
    reply({ id: j.id, ch, sr, gain, wide, loop: !!BANK[j.name].loop }, ch);
  }
}
// The radio comes first while it is short of breath, then the sounds in the order they were asked for.
const hungry = () => [...playing.values()].reduce((a, b) => (a && a.owed >= b.owed ? a : b), null);
const channel = new MessageChannel();
let busy = false;
const wake = () => {
  if (busy) return;
  busy = true;
  channel.port2.postMessage(0);
};
channel.port1.onmessage = () => {
  busy = false;
  const first = hungry();
  if (first?.owed > 0 && (first.owed > 1.5 || !jobs.length)) {
    const p = first.radio.next();
    first.owed -= p.ch[0].length / rate;
    reply(p, p.ch);
  } else if (jobs.length) {
    const j = jobs.shift();
    try {
      make(j);
    } catch (e) {
      postMessage({ id: j.id, err: e.stack || String(e) });
    }
  }
  if (jobs.length || hungry()?.owed > 0) wake();
};
onmessage = ({ data: m }) => {
  if (m.rate) {
    ({ rate, small = false } = m);
    if (small) ((room.notes = 1e6), (shelf.sounds = 4));
    // what there is, for the desk
    const names = {},
      rooms = {};
    for (const [k, { n, loop, level, ref, reach, short }] of Object.entries(BANK))
      names[k] = { n, loop, level, ref, reach, short };
    for (const k in ROOMS) rooms[k] = ROOMS[k].wet;
    postMessage({ names, rooms });
  } else if (m.radio) {
    const { station, score, time, run, ahead = 0, beside, old } = m.radio;
    // whoever stops may have been followed by somebody else already
    if (station === -1) return void playing.delete(run);
    if (beside) playing.delete(old);
    else playing.clear();
    playing.set(run, { radio: score ? new Score(score, rate, run, time) : new Station(station, rate, time, run), owed: ahead });
  } else if (m.more) {
    const p = playing.get(m.run);
    if (p) p.owed += m.more;
  } else if (m.soon) jobs.unshift(m);
  else jobs.push(m);
  wake();
};
