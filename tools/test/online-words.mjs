// node tools/test/online-words.mjs : what a child may read. Whatever another player's page sends, only the ready phrases, names from the two lists
// and the sentences of js/play/online/ itself may reach the screen. No server is asked: the page gets its messages straight from here, also ones
// that the server would never let through (server/test.mjs has those). Then all names and phrases are looked through one by one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page } from './online-page.mjs';
import { M, MODE, VERSION, EMPTY, Out, OPS, GAMES, writeMove, writeLook, writePlay } from '../../js/play/online/wire.js';
import {
  FIRST,
  SECOND,
  PHRASES,
  GESTURES,
  GROUPS,
  nameOf,
  anyName,
  goodNumber,
  newCode,
  cleanCode,
} from '../../js/play/online/words.js';
const rnd = (n) => Math.floor(Math.random() * n),
  noise = (n) => crypto.getRandomValues(new Uint8Array(n));

// ---- a page that hears anything at all ----
const lines = [];
class Wire {
  readyState = 0;
  constructor() {
    lines.push(this);
    setTimeout(() => ((this.readyState = 1), this.onopen?.({})), 1);
  }
  send() {}
  close() {
    this.readyState = 3;
  }
  give(o) {
    const b = o instanceof Out ? o.done() : o;
    if (this.readyState === 1) this.onmessage?.({ data: typeof b === 'string' ? b : b.slice().buffer });
  }
}
const P = await page(Wire),
  frames = (n) => {
    for (let i = 0; i < n; i++) P.step(0.05);
    P.loose = true; // forged places leap about, and a body takes its time to get up from a seat
  };
// that it finds fault with much of this is as it should be
const faults = new Map();
console.error = console.warn = (...a) => faults.set(String(a[0] + ' ' + a[1]).split('\n')[0], a);
let age = 0; // now and then others come in the places of those before
P.go({ mode: 'foot', E: 0, N: 0 });
frames(2);
await new Promise((r) => setTimeout(r, 20));
const w = lines[0];
w.give(new Out(32).u8(M.WELCOME).u8(VERSION).u8(1).u32(99).f64(Date.now()).u16(7).u8(100).u16(0).u8(1));
assert(P.online.on, 'the page is not in');
// words that must not come through, as they would be hidden in bytes
const EVIL = ['call me 0812345678', '<img src=x onerror=alert(1)>', 'EVILWORD', 'ไอ้บ้า'],
  hide = (s) => (rnd(2) ? new TextEncoder().encode(s) : new Uint8Array(new Uint16Array([...s].map((c) => c.charCodeAt(0))).buffer)),
  look = (slot, name) =>
    writeLook(new Out(80).u8(M.LOOK).u8(slot).u32(slot * 7 + age * 100).u8(rnd(2)), { name, lang: 'en', riders: rnd(3), kind: rnd(256), colour: rnd(1 << 24), look: rnd(4) ? noise(rnd(24)).map((x) => x & 63) : hide(EVIL[rnd(4)]).subarray(0, 23) }), // prettier-ignore
  move = (slot, o) => writeMove(new Out(80).u8(M.MOVE).u8(slot), { ...EMPTY, t: P.online.clock.now(), E: rnd(30), N: rnd(30), mode: rnd(12), act: rnd(64), ...o }); // prettier-ignore
const SENT = Math.max(20000, +process.argv[2] || 0);
for (let i = 0; i < SENT; i++) {
  const slot = 2 + rnd(6),
    kind = i % 16;
  try {
    if (kind < 2) w.give(look(slot, rnd(2) ? [rnd(256), rnd(256), rnd(256)] : [rnd(FIRST.length), rnd(SECOND.length), rnd(130)]));
    else if (kind < 5) w.give(move(slot));
    else if (kind < 7) w.give(new Out(8).u8(M.SAY).u8(slot).u8(rnd(256)));
    else if (kind < 11)
      w.give(writePlay(new Out(40).u8(M.PLAY).u8(slot), { op: kind === 7 ? 0 : rnd(OPS.length + 3), game: rnd(GAMES.length + 2), id: rnd(3), n: rnd(256), t: P.online.clock.now() + rnd(9000) - 2000, E: rnd(4000), N: rnd(4000), x: rnd(3) ? 99 : rnd(2 ** 31) })); // prettier-ignore
    else if (kind === 11)
      w.give(new Out(8).u8(rnd(24)).bytes(noise(rnd(40)))); // anything
    else if (kind === 12) w.give(new Uint8Array([rnd(24), slot, ...hide(EVIL[rnd(4)])]));
    else if (kind === 13)
      w.give(EVIL[rnd(4)]); // text where none belongs
    else if (kind === 14) w.give(new Out(8).u8(M.ANSWER).u8(slot).u8(rnd(256)));
    else
      w.give(
        new Out(8)
          .u8(M.SEAT)
          .u8(rnd(2) ? 1 : slot)
          .u8(rnd(8))
          .u8(rnd(256)),
      );
  } catch (e) {
    // a message that makes no sense may be refused loudly, but only as such
    assert(e instanceof RangeError || e instanceof TypeError, e.stack);
  }
  if (i % 8 === 0) frames(1);
  if (i % 400 === 0) {
    age++;
    P.online.asks?.answer(rnd(2) === 1);
    P.go({ mode: rnd(2) ? 'foot' : 'drive', id: 'tuktuk' });
  }
}
frames(5);

// ---- every text that came out of it: put together from the lists and from what is written in the source, or not at all ----
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  any = (L) => '(?:' + [...new Set(L)].map(esc).join('|') + ')',
  NUMBER = '(?:[1-9]\\d?)',
  NAME = `(?:${any(FIRST.map((f) => f[0]))} ${any(SECOND.map((f) => f[0]))} ${NUMBER}|${any(SECOND.map((f) => f[1]))}${any(FIRST.map((f) => f[1]))} ${NUMBER}|(?:Traveller|นักเดินทาง) ${NUMBER})`, // prettier-ignore
  FACT = '(?:[\\d.,:]+(?: (?:m|km|ม\\.|กม\\.))?)', // a distance, a time, a place, a price
  whole = new Set([...PHRASES, ...GESTURES].flatMap((p) => [p[1], p[2]]).concat(Object.values(GROUPS).flat())),
  source = ['index.js', 'ride.js'].map((f) => readFileSync(new URL('../../js/play/online/' + f, import.meta.url), 'utf8')).join('\n').replace(/^\s*(\/\/|\*|\/\*).*$/gm, ''), // prettier-ignore
  written = [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'|`([^`]*)`/g)]
    .map((m) => (m[1] ?? m[2]).replace(/\\'/g, "'"))
    .filter((s) => /[ก-๙]|[A-Za-z]{2}/.test(s))
    .map(
      (s) =>
        new RegExp(
          '^' +
            s
              .split(/\$\{(?:[^{}]|\{[^}]*\})*\}/)
              .map(esc)
              .join(`(?:${NAME}|${FACT})`) +
            '$',
        ),
    ),
  name = new RegExp('^' + NAME + '$'),
  prefixed = new RegExp(`^(?:A ride for |ไปส่ง)${NAME}$`),
  allowed = (s) => whole.has(s) || name.test(s) || /^[0-5]$/.test(s) || prefixed.test(s) || written.some((r) => r.test(s));
let names = 0,
  phrases = 0;
const strange = [...P.texts].filter((s) => (name.test(s) ? names++ : whole.has(s) && phrases++, !allowed(s)));
assert.deepEqual(strange.slice(0, 10), [], strange.length + ' texts that nobody wrote');
assert(!allowed('EVILWORD') && !allowed('Mango Express 27 EVILWORD') && !allowed('Mango Express 270') && allowed('Mango Express 27'), 'the check itself does not work'); // prettier-ignore
console.log('    ', faults.size, 'kinds of faults found:', [...faults.keys()].slice(0, 6).join('; '));
assert(
  names > 500 && phrases > 50 && [...P.texts].some((s) => /A race\? The finish/.test(s)),
  `too little came through to prove anything: ${names} names, ${phrases} phrases, ${[...P.texts].filter((s) => !name.test(s) && !whole.has(s)).join(' | ')}`,
);
for (const s of P.texts) assert(!/undefined|NaN|null|Infinity|\[object/.test(s), 'not fit to be read: ' + s);
assert(P.online.near.length < 8 && !P.play.paused);
console.log(
  `ok   ${SENT} messages, ${P.texts.size} different texts: ${names} names, ${phrases} phrases, the rest sentences of our own`,
);

// text can not even be made from bytes here
for (const f of ['index', 'net', 'others', 'me', 'ride', 'together', 'track', 'wire', 'words', 'clock']) {
  const s = readFileSync(new URL(`../../js/play/online/${f}.js`, import.meta.url), 'utf8');
  assert(!/TextDecoder|fromCharCode|fromCodePoint|innerHTML|insertAdjacentHTML|\beval\(|new Function|atob\(/.test(s), f + '.js makes text of something'); // prettier-ignore
}

// ---- the lists themselves ----
// what must not turn up anywhere, not even where two words meet
const RUDE_TH = ['หี', 'ควย', 'ค.ว.ย', 'เย็ด', 'เหี้ย', 'สัตว์', 'สัส', 'แตด', 'หำ', 'จู๋', 'จิ๋ม', 'ตูด', 'นม', 'ขี้', 'เงี่ยน', 'กะหรี่', 'ดอกทอง', 'แม่ง', 'มึง', 'กู', 'อีตัว', 'อีดอก', 'ไอ้', 'ระยำ', 'ว่าว', 'ช้างน้อย', 'โป๊', 'เปลือย', 'ตาย', 'ฆ่า', 'โง่', 'ควาย', 'บ้า', 'ตด', 'หมอย', 'เซ็ก', 'ยาบ้า', 'กัญชา', 'เหล้า', 'เบียร์', 'บุหรี่'], // prettier-ignore
  RUDE_EN = ['fuck', 'shit', 'cunt', 'dick', 'cock', 'puss', 'tit', 'ass', 'arse', 'sex', 'porn', 'nud', 'rape', 'kill', 'die', 'dead', 'hate', 'stupid', 'idiot', 'nazi', 'gay', 'fag', 'nig', 'slut', 'whore', 'bitch', 'damn', 'hell', 'piss', 'poo', 'butt', 'boob', 'cum', 'drug', 'weed', 'beer', 'drunk', 'gun', 'bomb', 'coconut', 'banana', 'monkey'], // prettier-ignore
  FINE = [/lemongrass/g, /สกู๊ตเตอร์/g, /hello/g, /night/g, /nice/g, /ขี้เกียจ/g, /good evening/g], // whole words with one of those in them
  clean = (s) => FINE.reduce((t, r) => t.replace(r, ' '), s.toLowerCase());
let pairs = 0;
const found = new Set();
for (let a = 0; a < FIRST.length; a++)
  for (let b = 0; b < SECOND.length; b++) {
    pairs++;
    const [en, th] = [nameOf([a, b, 7], 'en'), nameOf([a, b, 7], 'th')];
    // also read together without the gap, as one reads Thai
    // the short ones only within a word: Lotus Express
    for (const r of RUDE_EN) if (clean(en).includes(r) || (r.length > 3 && clean(en).replace(/[\s-]/g, '').includes(r))) found.add(`${en}: ${r}`); // prettier-ignore
    // two consonants that only meet where one word ends and the next begins are not read together: รถด่วน มะม่วง
    for (const r of RUDE_TH) for (const t of /^[ก-ฮ]{2}$/.test(r) ? [FIRST[a][1], SECOND[b][1]] : [clean(th)]) if (t.includes(r)) found.add(`${th}: ${r}`); // prettier-ignore
    assert(en.length < 32 && th.length < 40, en + ' ' + th);
  }
assert.deepEqual([...found].slice(0, 40), [], found.size + ' names');
for (const p of [...PHRASES, ...GESTURES]) {
  for (const r of RUDE_EN) assert(!new RegExp('\\b' + r).test(clean(p[1])), `${p[1]}: ${r}`);
  for (const r of RUDE_TH) assert(!new RegExp(/^[ก-ฮ]{2}$/.test(r) ? `(^| )${r}( |$)` : r).test(clean(p[2])), `${p[2]}: ${r}`);
}
for (const L of [FIRST, SECOND]) for (const i of [0, 1]) assert.equal(new Set(L.map((x) => x[i])).size, L.length, 'a word twice');
for (let i = 0; i < 256; i++)
  assert(name.test(nameOf([i, 255 - i, i])) && !/ (0|18|69|88)$/.test(nameOf([i % 60, i % 32, i])), i);
for (const x of [-1, 1.5, NaN, 1e9, undefined, null, '1', {}])
  assert(name.test(nameOf([x, x, x])) && name.test(nameOf([0, 0, x], 'th')), String(x));
for (let i = 0; i < 3000; i++) assert(goodNumber(anyName()[2]) && cleanCode(newCode()));
for (const c of ['FCKYBCDG', 'SHTBCDGH', 'HELLOYOU', '<script>', 'BCDFGHJ', '8888BCDG', 'BCDFGHJKM'])
  assert.equal(cleanCode(c), null, c);
console.log(
  `ok   ${pairs} names in two languages, ${PHRASES.length} phrases, ${GESTURES.length} gestures: nothing in them that a child should not read`,
);
process.exit(0);
