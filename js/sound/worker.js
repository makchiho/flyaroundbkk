// The hand that makes the sounds and composes for the radio, away from the picture.
//   { rate }                             first of all -> { names, rooms }: what there is
//   { id, name, k }                      -> { id, ch, sr, gain, loop }          a sound of the bank
//   { id, room, sr }                     -> { id, ch, sr }                      the echo of a kind of place
//   { id, cue, region }                  -> { id, ch, sr, gain }                a small musical sign
//   { radio: { station, time } }         begin to play; then { more: seconds } -> { radio, n, time, ch, title ... } piece by piece
import { BANK, render } from './bank/index.js';
import { ROOMS, echo } from './rooms.js';
import { cue } from '../play/radio/cues.js';
import { Station } from '../play/radio/station.js';
let rate = 48000,
  radio = null,
  owed = 0; // seconds of radio the page still wants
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
  } else if (j.cue) {
    const { ch, gain } = cue(j.cue, j.region, rate);
    reply({ id: j.id, ch, sr: rate, gain }, ch);
  } else {
    const { ch, sr, gain } = render(j.name, j.k, rate);
    reply({ id: j.id, ch, sr, gain, loop: !!BANK[j.name].loop }, ch);
  }
}
// The radio comes first while it is short of breath, then the sounds in the order they were asked for.
const channel = new MessageChannel();
let busy = false;
const wake = () => {
  if (busy) return;
  busy = true;
  channel.port2.postMessage(0);
};
channel.port1.onmessage = () => {
  busy = false;
  if (radio && owed > 0 && (owed > 1.5 || !jobs.length)) {
    const p = radio.next();
    owed -= p.ch[0].length / rate;
    reply(p, p.ch);
  } else if (jobs.length) {
    const j = jobs.shift();
    try {
      make(j);
    } catch (e) {
      postMessage({ id: j.id, err: e.stack || String(e) });
    }
  }
  if (jobs.length || (radio && owed > 0)) wake();
};
onmessage = ({ data: m }) => {
  if (m.rate) {
    rate = m.rate;
    // what there is, for the desk
    const names = {},
      rooms = {};
    for (const [k, { n, loop, level, ref, reach, short }] of Object.entries(BANK))
      names[k] = { n, loop, level, ref, reach, short };
    for (const k in ROOMS) rooms[k] = ROOMS[k].wet;
    postMessage({ names, rooms });
  } else if (m.radio) {
    radio = m.radio.station < 0 ? null : new Station(m.radio.station, rate, m.radio.time, m.radio.run);
    owed = m.radio.ahead || 0;
  } else if (m.more) owed += m.more;
  else if (m.soon) jobs.unshift(m);
  else jobs.push(m);
  wake();
};
