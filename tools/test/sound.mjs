// What sound rests on that can be checked without ears:  node tools/test/sound.mjs
import { landed } from '../../js/sound/hooves.js';
import fs from 'node:fs';
import assert from 'node:assert';
import { dice } from '../../js/sound/dsp.js';
import { BANK, render } from '../../js/sound/bank/index.js';
import { ambience, due, CALLS, Lasting, region, surroundings } from '../../js/sound/place.js';
import { ROOMS, echo } from '../../js/sound/rooms.js';
import { KINDS, Engine } from '../../js/sound/engine.js';
import { list, dial } from '../../js/play/radio/list.js';
import { Radio } from '../../js/play/radio/index.js';
import { Station, makers, programme, slotOf } from '../../js/play/radio/station.js';
import { BAND } from '../../js/play/radio/inst.js';
import { DRUMS } from '../../js/play/radio/drums.js';
import { cue } from '../../js/play/radio/cues.js';
import { KINDS as PLACES, sounds, strikes } from '../../js/sound/standing.js';
import { Masts } from '../../js/sound/masts.js';
import { EDGE, roofsOf, station } from '../../js/th/transit/places.js';
import { K } from '../../js/th/transit/kinds.js';
import { madeOf, madeRoofs, outside, rainOn, roofsAt } from '../../js/sound/roofs.js';
import { form, seedOf } from '../../js/th/houses/rules.js';
import { hoots, talk, warned } from '../../js/sound/railmarket.js';
import { Rota } from '../../js/sound/rota.js';
import { Tongue, fitting, lips, voiceOf } from '../../js/sound/tongue.js';
import { SPANS } from '../../js/sound/bank/pace.js';
import { Crash, READY, voice, voices } from '../../js/sound/crash.js';
import { Waking } from '../../js/sound/waking.js';
import { engineOf } from '../../js/sound/underway.js';
import { starts } from '../../js/sound/hall.js';
import { BUSK, CANDLES, FEET, GHOSTS, TIME, busked, ghostly } from '../../js/sound/bank/pace.js';
import { Metro, sings } from '../../js/sound/metro.js';
import { cocks, Fields, ride, swell } from '../../js/sound/fields.js';
import { Bats } from '../../js/sound/bats.js';
import { Paddles } from '../../js/sound/paddles.js';
import { Lifts } from '../../js/sound/lifts.js';
import { lift } from '../../js/th/transit/elevator.js';
import { Buskers } from '../../js/sound/buskers.js';
import { Beach, passing } from '../../js/sound/beach.js';
import { MOODS, Score, piece, rhythm, tunes } from '../../js/play/radio/score.js';
const sr = 24000; // enough to find what is broken
let n = 0;
for (const name in BANK) {
  const s = BANK[name];
  assert(s.level < -8 && s.level > -50, name + ' level');
  assert(s.loop || s.n, name + ' has neither n nor loop');
  const { ch, gain } = render(name, 0, sr);
  let p = 0;
  for (const d of ch) for (const v of d) p = Math.max(p, Math.abs(v));
  assert(p > 0 && p < 1e3 && gain > 0 && isFinite(gain * p), name + ' is silent or broken');
  assert(gain * p < 1.6, `${name} would peak at ${gain * p}`);
  if (s.loop)
    for (const d of ch) {
      // over the seam the wave goes on as it does elsewhere
      let q = 0;
      for (let i = 2; i < d.length; i++) q = Math.max(q, Math.abs(d[i] - 2 * d[i - 1] + d[i - 2]));
      const e = d.length - 1,
        k = Math.max(Math.abs(d[1] - 2 * d[0] + d[e]), Math.abs(d[0] - 2 * d[e] + d[e - 1]));
      assert(k <= q * 1.25, `${name} clicks where it begins again: ${k / q}`);
    }
  // on a phone: one channel, not longer than the longest music, so that the fullest place stays below 25 MB (CAP in js/sound/mixer.js)
  const phone = render(name, 0, sr, true);
  assert(phone.ch.length === 1 && phone.ch[0].every(isFinite) && phone.gain > 0, name + ' on a phone');
  assert(phone.ch[0].length * 4 < 6e6, name + ' is too long for a phone');
  assert(!phone.wide || (s.loop && ch.length > 1), name + ' cannot be made wide');
  n++;
}
for (const name in ROOMS) assert(echo(name, sr)[0].every(isFinite), name);
assert.equal(surroundings({ walls: [3, 4, 5, 6, 30, 40, 4, 5], town: 0.8 }), 'soi');
assert.equal(surroundings({ walls: Array(8).fill(Infinity) }), null);
assert.equal(surroundings({ walls: Array(8).fill(14), roof: 9 }), 'hall');
for (const k in KINDS) {
  const e = new Engine(k, 48000, 5),
    o = new Float32Array(128);
  for (let i = 0; i < 400; i++)
    e.run(o, 128, { rpm: 900 + i * 10, load: 1, speed: i / 12, slip: i > 300 ? 1 : 0, inside: 0, surface: 'gravel' });
  assert(o.every((v) => Math.abs(v) < 1) && o.some((v) => Math.abs(v) > 1e-4), 'engine ' + k);
}
// noon in a hot garden, night over wet fields, a big street
const base = { near: {}, trees: 0, town: 0, road: 0, month: 4, weekday: 2 };
const noon = ambience({ ...base, hour: 12.5, trees: 0.8, town: 0.5 }),
  field = ambience({ ...base, hour: 21, near: { paddy: 0.9 }, wet: 1, month: 9 }),
  street = ambience({ ...base, hour: 8, town: 1, road: 1 });
assert(noon.beds['cicada.noon'] > 0.3 && !noon.beds.cricket);
assert(field.beds['frog.paddy'] > 0.6 && field.beds['frog.bull'] > 0.6 && field.beds['cicada.noon'] < 0.01);
assert(street.beds['city.wash'] > 0.7 && street.calls['horn.far'] > 8 && street.calls['horn.far'] < 40);
// a park in the middle of it all: birds and leaves, the streets behind them
const park = ambience({ ...base, hour: 8, town: 1, road: 0, trees: 0.85, park: 1 });
assert(park.beds['city.wash'] < 0.35 && park.calls['bird.koel'] > 10 && park.calls.tv < 3);
for (const w of [noon, field, street, park])
  for (const k in w.beds) assert(BANK[k]?.loop && w.beds[k] >= 0 && w.beds[k] <= 1.01, k + ' ' + w.beds[k]);
for (const k in noon.calls) assert(BANK[k] && (CALLS[k] || k === 'sea.wave'), 'nobody knows ' + k);
// every call comes once and is the same for whoever asks, however the time is cut up
const koels = (step) => {
  const out = [];
  for (let t = 5000; t < 8600; t += step) out.push(...due('bird.koel', 40, t, t + step, 1000, 2000));
  return out
    .map((c) => c.at.toFixed(2))
    .sort()
    .join();
};
assert.equal(koels(0.2), koels(1));
assert(
  koels(1).split(',').length > 150 && koels(1).split(',').length < 700,
  'calls an hour from nine squares: ' + koels(1).split(',').length,
);
assert.equal(region(0, 0), 'central');
assert.equal(region(-168000, 559000), 'north');
assert.equal(region(-237000, -649000), 'south');
assert.equal(region(250000, 200000), 'isan');
// ---- the famous places ----
// every kind means sounds that exist, at some hour; and whatever the places ask for is known
for (const [kind, f] of Object.entries(PLACES))
  for (const r of [30, 90])
    for (const q of f(r)) {
      assert(BANK[q.name], `${kind}: ${q.name}`);
      assert.equal(!!BANK[q.name].loop, !q.every, `${kind}: ${q.name} goes on or comes back`);
      assert(
        Array.from({ length: 48 }, (_, i) => q.when(i / 2, 0.5)).some((v) => v > 0.3),
        `${kind}: ${q.name} is never heard`,
      );
    }
const th = new URL('../../js/th/', import.meta.url);
for (const f of fs.readdirSync(th, { recursive: true }))
  if (/\.js$/.test(f) && !/^kit/.test(f))
    for (const [, kind] of fs.readFileSync(new URL(f, th), 'utf8').matchAll(/\bP\.sound\(\s*'([^']+)'/g))
      assert(
        [
          'still',
          'wild',
          'beach bar',
          'street music',
          'shadow play',
          'bamboo floor',
          'old planks',
          'wet rock',
          'soft masts',
        ].includes(kind) || sounds(kind, 40, 0, BANK).length, // (these have no sound of their own)
        `${f} asks for an unknown sound: ${kind}`,
      );
// every hoof comes down once in a stride, however the frames cut it up
for (const step of [0.013, 0.09, 0.31]) {
  const n = [0, 0, 0, 0];
  let a = 0.2;
  for (let k = 0; k < 1000; k++) {
    const b = (a + step) % 1;
    for (const i of landed([0, 0.5, 0.5, 0], a, b)) n[i]++;
    a = b;
  }
  assert(
    n.every((m) => Math.abs(m - 1000 * step) <= 1.01),
    'hoofs: ' + n,
  );
}
// the strokes are the same however the time is cut up
const whole = strikes(77, 9, 1000, 1200),
  parts = Array.from({ length: 200 }, (_, i) => strikes(77, 9, 1000 + i, 1001 + i)).flat();
assert.deepEqual(whole, parts);
assert(whole.length > 18 && whole.length < 26);

// ---- the masts of the villages ----
{
  const said = [],
    m = new Masts({ shot: (name, how) => said.push([name, how.k, how.delay, how.x]) }, (e, n) => [e, -n]),
    one = new Map([['a', [{ E: 100, N: 0, y: 11 }]]]);
  for (let t = 800; t < 880; t += 0.5) m.look({}, 0, 0, t, 6.05, one);
  assert.equal(said.length, 15, 'a tune and four times the headman, from three masts each, none twice');
  assert(said.every(([n, k]) => BANK[n] && k < BANK[n].n));
  assert(said[1][2] - said[0][2] > 0.9, 'what is further away comes later');
  for (let t = 880; t < 960; t += 0.5) m.look({}, 0, 0, t, 12, one);
  assert.equal(said.length, 15, 'silent at noon');
}

// ---- rain on roofs ----
{
  // one house of sheets and one of tiles, 60 m apart, in a cell of 1250 m; found by trying seeds
  const S = 1250,
    made = { tin: null, tile: null };
  for (let i = 0; i < 400 && !(made.tin && made.tile); i++) {
    const row = [20000 + i, 30000, 500, 400],
      f = form(1, 0, seedOf(row[0], row[1], 0), 10, 8, 4);
    made[madeOf(1, 0, seedOf(row[0], row[1], 0), f)] ??= row;
  }
  for (const what of ['tin', 'tile']) {
    const D = { a: made[what], b: [0, 80, 0, 1] },
      E = (made[what][0] / 65535) * S,
      N = (made[what][1] / 65535) * S,
      cells = [{ west: 0, north: -S, D }],
      q = roofsAt(cells, E, N, 1.6, S);
    assert.equal(q.over, what);
    assert.equal(q.floors, 0);
    assert(q[what] > 0.4);
    assert.equal(roofsAt(cells, E + 12, N, 1.6, S).over, null, 'beside it one stands in the open');
    assert.equal(roofsAt(cells, E, N, 9, S).over, null, 'and on top of it too');
  }
  const loud = (o, rain = 0.8) => rainOn(rain, 1, o);
  assert(
    loud({ over: 'tin' })['rain.roof'] > 0.8 && !loud({ over: 'tile' })['rain.roof'] && !loud({ over: 'slab' })['rain.roof'],
  );
  assert(loud({ over: 'tin', floors: 2 })['rain.roof'] < 0.2, 'two storeys take most of it away');
  assert(loud({ over: 'tin' }, 0.08)['rain.plink'] > loud({ over: 'tin' }, 0.08)['rain.roof'], 'a thin rain is single drops');
  assert(loud({ umbrella: 1 })['rain.cloth'] > 0.8 && loud({ car: 1 })['rain.car'] > 0.8);
  for (const [k, v] of Object.entries(rainOn(0, 0, { over: 'tin', umbrella: 1, car: 1, tin: 1 })))
    assert(v < 1e-9 && BANK[k].loop, k);
}

// ---- the market on the rails ----
{
  // a train of 63 m comes in at 4 m/s, towards falling u; the ear is at 10
  const at = (nose) => talk([[nose, nose + 63, 4, -1]], 10);
  assert(at(200) === 1 && at(50) < 0.75 && at(20) < 0.1 && at(0) < 0.1, 'it falls silent before the train');
  assert(at(-60) < 0.1 && at(-95) > 1 && at(-300) === 1, 'and talks the more behind it');
  assert.equal(talk([[-134, -71, 0, 1]], -50), 1, 'a train that stands at the station makes nobody silent');
  assert(warned(206, 204) && warned(-71, -70) && !warned(150, 148) && !warned(100, 104), 'the bell comes first');
  assert.deepEqual(hoots(151, 149), [[150, 2.4]]);
  assert.deepEqual(hoots(-70, -66), [[-68, 1.8]]);
}

// ---- roofs of places and stations ----
{
  assert(outside(0, 16, 0, 7, 34) === 0 && outside(16, 0, 0, 7, 34) > 12 && outside(16, 0, 90, 7, 34) < 1e-9);
  const none = () => ({ tin: 0, tile: 0, over: null, floors: 0 }),
    hall = madeRoofs(none(), [{ d: 0, y: 2.5, area: 600, of: 'tin' }]),
    under = rainOn(0.9, 1, hall),
    house = rainOn(0.9, 1, { ...none(), tin: 0.6, over: 'tin' }),
    street = rainOn(0.9, 1, madeRoofs(none(), [{ d: 6, y: 2.5, area: 600, of: 'tin' }]));
  assert(hall.over === 'tin' && under['rain.roof'] > 1.3 * house['rain.roof'], 'a market hall is the loudest');
  assert(!street['rain.roof'] && street['rain.roofs'] > 0.3, 'and is heard from the street');
  assert.equal(madeRoofs(none(), [{ d: 0, y: -4, area: 600, of: 'tin' }]).over, null, 'who stands on the roof is not under it');
  // the roofs of a station the ear knows are those that are built: each reaches as far as it says, and there is none it does not know
  const bends = {};
  for (let x = -140; x <= 140; x += 10) bends[x] = [x, 0, 0, 0];
  for (const rank of [1, 2, 3, 4, 5])
    for (const side of [1, -1])
      for (const apart of [0, 2.2])
        for (const high of [false, true])
          for (const style of rank === 3 ? [undefined, 'seaside'] : [undefined]) {
            const what = JSON.stringify({ rank, side, apart, high, style }),
              S = station({ rank, side, apart, high, style, uv: [0, 0, 1, 1, 4], bends }, () => [0, 0, 1, 1, 4]),
              list = roofsOf({ rank, m: side, two: apart > 1 && rank <= 4, high, style }),
              seen = list.map(() => [1e9, -1e9, 1e9, -1e9]);
            assert(list.length, what);
            for (let i = 0; i < S.i.length; i += 3) {
              const three = [0, 1, 2].map((k) => S.i[i + k]);
              if (![K.sheet, K.tiles].includes(S.k[three[0] * 4])) continue;
              const at = three.map((k) => [S.p[k * 3], S.p[k * 3 + 1], S.p[k * 3 + 2]]);
              if (Math.min(...at.map((q) => q[1])) < S.extra.y + 2) continue;
              const inside = (r) =>
                at.every(([x, , z]) => {
                  const w = z * r.m - apart - EDGE;
                  return x > r.x0 - 1 && x < r.x1 + 1 && w > r.z0 - 1 && w < r.z1 + 1;
                });
              const mine = list.map(inside);
              assert(mine.some(Boolean), `${what}: a roof nobody hears at ${at.map((q) => q.map((v) => v.toFixed(1)))}`);
              mine.forEach((is, n) => {
                if (!is) return;
                for (const [x, , z] of at) {
                  const w = z * list[n].m - apart - EDGE,
                    q = seen[n];
                  seen[n] = [Math.min(q[0], x), Math.max(q[1], x), Math.min(q[2], w), Math.max(q[3], w)];
                }
              });
            }
            list.forEach((r, n) =>
              [r.x0, r.x1, r.z0, r.z1].forEach((v, k) =>
                assert(
                  Math.abs(v - seen[n][k]) < 1,
                  `${what}: roof ${n} ends at ${seen[n][k].toFixed(1)}, not at ${v.toFixed(1)}`,
                ),
              ),
            );
          }
  assert.equal(roofsOf({ rank: 3, m: 1, plain: true }).length, 0);
  // the echo does not flip in a doorway: what does not last is not believed, what lasts comes after a second and a half
  {
    const e = new Lasting(),
      say = (list, t0) => list.map((q, i) => e.tell(q, t0 + i * 0.5));
    assert.equal(e.tell('street', 0), 'street');
    assert.deepEqual(say(['hall', 'street', 'hall', 'street'], 1), Array(4).fill('street'));
    assert.deepEqual(say(['hall', 'hall', 'hall', 'hall'], 10), ['street', 'street', 'street', 'hall']);
    assert.equal(e.tell('cave', 20, true), 'cave');
    assert(
      say([...'abababababab'], 30).some((q) => q === 'a' || q === 'b'),
      'among ever new ones it stays with the first',
    );
    assert.equal(new Lasting().tell(null, 0), null);
  }
  // a shop with an open front is a room, not a hall
  assert.equal(surroundings({ walls: [2, 2, 4, 3, 2, 30, 25, 28], roof: 3 }), 'room');
  // a closed hall is a hall however high it is, a square under a high bridge is not
  assert.equal(surroundings({ walls: [20, 20, 30, 20, 20, 30, 20, 20], roof: 25 }), 'hall');
  assert.equal(surroundings({ walls: [9, 9, 12, 60, 9, 9, 60, 60], roof: 25, lid: true }), 'under', 'no street in a shed');
  assert.notEqual(surroundings({ walls: [20, 20, Infinity, Infinity, 20, Infinity, 20, 20], roof: 25 }), 'hall');
}

// ---- what answers what in the country ----
{
  // the same whether one asks once or in small steps
  const once = cocks(1000, 1100, 5000, 5000, 0.8);
  let steps = 0;
  for (let t = 1000; t < 1100; t += 0.5) steps += cocks(t, t + 0.5, 5000, 5000, 0.8).length;
  assert(once.length > 20 && once.length === steps, `${once.length} crow, in steps ${steps}`);
  assert(cocks(1000, 1100, 5000, 5000, 0.1).length < once.length / 3);
  assert(cocks(1000, 1100, 5000, 5000, 0.8, 200).every((c) => c.d >= 200));
  // every engine grows louder the faster it turns: no hole in the middle, where one drives (turns: idle and flat out)
  for (const [kind, from, to] of [
    ['scooter', 1500, 9000],
    ['bigbike', 1200, 10500],
    ['tuktuk', 1100, 6000],
    ['car', 750, 6500],
    ['taxi', 750, 6000],
    ['sports', 900, 7500],
    ['suv', 750, 4500],
    ['pickup', 750, 4400],
    ['songthaew', 750, 4000],
    ['van', 650, 3500],
    ['bus', 550, 2600],
    ['truck', 550, 2600],
    ['longtail', 700, 3600],
    ['speedboat', 700, 6000],
    ['jetski', 1300, 8000],
    ['ferry', 350, 900],
    ['loco', 350, 1000],
  ]) {
    // prettier-ignore
    let top = -99;
    for (let j = 0; j <= 16; j++) {
      const rpm = from + ((to - from) * j) / 16,
        e = new Engine(kind, 32000, 3),
        o = new Float32Array(128);
      let sum = 0;
      for (let i = 0; i < 800; i++) {
        e.run(o.fill(0), 128, { rpm, load: 0.4, speed: 10, slip: 0, inside: 0, surface: 'asphalt' });
        if (i > 200) for (const v of o) sum += v * v;
      }
      const now = 10 * Math.log10(sum);
      assert(now > top - 2, `${kind}: at ${rpm.toFixed(0)} turns ${(top - now).toFixed(1)} dB quieter than before`);
      top = Math.max(top, now);
    }
  }
  // the six dances: every piece comes out even with the dancers' steps, and sets in on a footfall at the beginning of the dance
  for (const [id, { beat, beats, step, land }] of Object.entries(TIME)) {
    const long = (beat * beats) / step;
    assert(Math.abs(long - Math.round(long)) < 1e-9, id + ' does not come out even');
    const piece = BANK['dance.' + id].make(24000, dice(4), 0);
    assert(Math.abs(piece.length / 24000 - beat * beats) < 1e-4);
    for (const begins of [3e7 + 8, 3e7 + 152, 3e7 + 4988.3]) {
      const at = starts(id, begins),
        foot = ((at % 5000) + 15) / step - land;
      assert(at >= begins && at < begins + step + 1e-6 && Math.abs(foot - Math.round(foot)) < 1e-6, id);
    }
  }
  // the shadow theatre: the band comes out even with the round of the play, and whoever moves his mouth is the one who is heard, never two at once
  {
    const { SHADOW } = await import('../../js/sound/bank/pace.js'),
      { cues } = await import('../../js/sound/shadow.js'),
      { LOOP, speaks } = await import('../../js/th/nang-talung/play.js'),
      n = LOOP / (SHADOW.beat * SHADOW.beats);
    assert(Math.abs(n - Math.round(n)) < 1e-9, 'the band of the shadow theatre does not come out even');
    for (const round of [0, 3, 250007]) {
      let end = 0;
      for (const [t, name, k] of cues(round)) {
        if (!name.startsWith('shadow.')) continue;
        assert(t >= end - 0.05 && t < LOOP, `${name} at ${t} s speaks while another does`);
        const sr = 16000,
          s = BANK[name];
        end = t + s.make(sr, dice(7 + (k % s.n)), k % s.n).length / sr;
        if (name === 'shadow.clown') assert(speaks(t) === k % 2 && speaks(end - 0.2) === k % 2, `clown ${k} at ${t} s`);
      }
    }
  }
  // the ghosts of Dan Sai: a stroke falls when a foot comes down, 0.42 of the way through their double step
  for (const t of [3e7, 3e7 + 77.7, 3e7 + 4990]) {
    const { beat, beats, step, land } = GHOSTS;
    assert(Math.abs((beat * beats) / step - 16) < 1e-9);
    const foot = ((t % 5000) + 15.036) / step - land;
    assert(Math.abs(((((ghostly(t) / step - foot) % 1) + 1.5) % 1) - 0.5) < 1e-6);
    // and so for those before the candles of Ubon
    const left = ((t % 5000) + 15.036) / CANDLES.step - CANDLES.land;
    assert(Math.abs(((((FEET['candle drums'](t) / CANDLES.step - left) % 1) + 1.5) % 1) - 0.5) < 1e-6);
  }
  // quiet on purpose: no birds of the plain and no cicadas on the high mountains, few calls in the mist; a street is no quiet place
  const summit = { hour: 7, near: { forest: 0.5, grass: 0.5 }, trees: 0.6, high: 2140, region: 'north' },
    plain = ambience({ ...summit, high: 300 }),
    clear = ambience(summit),
    misty = ambience({ ...summit, mist: 1 });
  assert(clear.calls['bird.koel'] < 0.1 * plain.calls['bird.koel'] && clear.beds['cicada.noon'] < 0.01);
  assert(misty.calls['bird.forest'] < 0.5 * clear.calls['bird.forest'] && misty.calls.drip > 5 && misty.calm > 0.9);
  assert(ambience({ hour: 4.9, near: { town: 1 }, town: 0.9 }).calm < 0.05);
  // who has slept hears one thing after the other: nothing but the raft at first, a gibbon after some seconds, all of the morning after a minute
  {
    const heard = [],
      w = new Waking({ shot: (n) => heard.push(n), duck() {} }),
      at = { x: 0, y: 0, z: 0 };
    w.look(at, 'foot', 21, 'cheow-lan', 0);
    assert(w.open === 1);
    for (let t = 1; t < 7; t += 0.1) w.look(at, 'sleep', 21 + t, 'cheow-lan', t);
    assert(w.open === 0);
    for (let t = 7; t < 12; t += 0.1) w.look(at, 'foot', 5.667, 'cheow-lan', t);
    assert(w.open < 0.05 && heard.length === 1 && heard[0] === 'raft.creak');
    for (let t = 12; t < 90; t += 0.1) w.look(at, 'foot', 5.68, 'cheow-lan', t);
    assert(w.open === 1 && heard.filter((n) => n === 'gibbon').length === 3);
    w.look(at, 'sleep', 14, 'cheow-lan', 100);
    w.look(at, 'foot', 14, 'cheow-lan', 104);
    assert(w.open === 1, 'a nap is no morning');
  }
  // boats under way have an engine, their wakes and oars and those at anchor have none
  for (const n of ['long-tail 1', 'taxi 2', 'boat under way 1', 'boat of the trip 0', 'ferry 1', 'longtail'])
    assert(engineOf(n) === 'longtail', n);
  assert(engineOf('speedboat') === 'speedboat');
  for (const n of ['wake 1', 'taxi 1 wake', 'at anchor 2', 'yacht 1', 'kayak 0', 'raft', 'lion head', 'green flash', 'parachute'])
    assert(!engineOf(n), n);
  // a low canopy under a high vault is dry, whichever of the two is named first
  {
    const two = [{ d: 0, y: 17, area: 3700, of: 'tin' }, { d: 0, y: 3.8, area: 900, of: 'tin' }], // prettier-ignore
      far = (list) => madeRoofs({ tin: 0, tile: 0, over: null, floors: 0 }, list).far;
    assert.equal(far(two), 1);
    assert.equal(far(two.reverse()), 1);
  }
  // the note of the city trains climbs and falls back, never out of what an ear likes, and each call at a platform is given once
  {
    let falls = 0;
    for (let v = 0.1, was = sings(0); v < 24; was = sings(v), v += 0.1)
      (assert(sings(v) > 400 && sings(v) < 850), (falls += sings(v) < was - 100));
    assert.equal(falls, 3);
    const said = [],
      M = new Metro({ shot: (name, q) => said.push([name, q.k]), ear: { x: 10, y: 0, z: 5 }, Loop: class { set() {} stop() {} } }); // prettier-ignore
    for (let t = 0; t < 60; t += 0.5) {
      const until = 20.2 - t,
        q = { id: 'A3', x: 0, y: 0, z: 0, v: until > 0 ? 5 : 0, half: 43, dwell: 20, at: [0, 0, 0] };
      M.look({ x: 10, y: 0, z: 5 }, t < 40 ? [{ ...q, ...(until > 0 ? { due: until } : { since: -until }) }] : [], t);
    }
    assert.deepEqual(said.map(([name]) => name), ['metro.chime', 'station.speaker', 'rail.hiss', 'metro.tone', 'doors.slide', 'metro.tone', 'doors.slide']); // prettier-ignore
    assert(said.every(([, k]) => Number.isInteger(k)));
    // on a seat in it: the voice comes from the ceiling, nothing from the platform, and the street stays outside unless the doors are open
    said.length = 0;
    const shut = [];
    for (let t = 0; t < 40; t += 0.5) {
      const until = 20.2 - t;
      M.look({ x: 0, y: 2.6, z: 0 }, [{ id: 'B1', x: 0, y: 0, z: 0, v: 1, half: 43, dwell: 20, at: [0, 0, 0], mine: true, ...(until > 0 ? { due: until } : { since: -until }) }], t); // prettier-ignore
      shut.push(M.shut);
    }
    assert.deepEqual(said.map(([name]) => name), ['metro.chime', 'station.speaker', 'rail.hiss', 'metro.tone', 'doors.slide', 'metro.tone', 'doors.slide']); // prettier-ignore
    assert(shut[10] > 0.8 && shut[50] < 0.5 && shut[78] > 0.8);
  }
  // the cock one sees takes its turn, with one cry for each opening of the beak, and nobody crows beside it unseen
  {
    const cries = [],
      beaks = [],
      F = new Fields({ shot: (name, how) => cries.push([name, how]), ground: () => 0, Loop: class {} }, (E, N) => [E, -N]),
      beast = { id: 'hen,0', x: 5010, y: 0, z: -5000, d: 10, E: 5010, N: 5000, no: 17 },
      beasts = { choir: () => [beast], crow: (id, s) => beaks.push(s) };
    for (let t = 1000; t < 1600; t += 0.5)
      F.look({ x: 5000, y: 1, z: -5000 }, 5000, 5000, t, { up: 1, hour: 5.3, town: 0, calls: { 'bird.rooster': 80 } }, 0, beasts);
    const near = cries.filter(([, q]) => Math.hypot(q.x - 5000, q.z + 5000) < 60);
    assert(near.length > 4 && near.length === beaks.length, `${near.length} cries, ${beaks.length} beaks`);
    assert(near.every(([, q]) => q.x === 5010) && cries.length > 4 * near.length, 'the round goes on far away');
  }
  let loud = 0,
    still = 0,
    fall = 0,
    rise = 0,
    was = 0;
  for (let t = 0; t < 3000; t += 0.5) {
    const g = swell(12, 7, t);
    loud += g > 0.8;
    still += g === 0;
    rise = Math.max(rise, g - was);
    fall = Math.max(fall, was - g);
    was = g;
  }
  assert(loud > 900 && still > 900, 'cicadas sing and are silent');
  assert(fall > 3 * rise, 'they swell slowly and stop at one blow');
  let last = null,
    rides = 0;
  for (let t = 0; t < 4000; t += 0.5) {
    const q = ride(3, 4, t);
    if (q && last?.n === q.n) assert(Math.hypot(q.x - last.x, q.z - last.z) < 4.6, 'the motorbike does not jump');
    if (q && last?.n !== q.n) (rides++, assert(q.v === 0, 'it stands when it is started'));
    last = q;
  }
  assert(rides > 3);
}

// ---- the beach ----
{
  let some = 0;
  for (let t = 0; t < 170 * 40; t += 170) {
    const p = passing('3_4', t + 60, 12);
    if (!p) continue;
    some++;
    assert(p.off > 200 && p.off < 500 && Math.abs(p.along) < 1);
    assert(Math.abs(passing('3_4', t + 1, 12).along) > 450, 'it comes from afar');
  }
  assert(some > 12 && some < 36);
  assert.equal(passing('3_4', 60, 23), null, 'not at night');
  // one walks from the square with the boat into the next one: the boat goes on where it was
  const heard = [],
    nothing = { shot() {}, Loop: class {}, Motor: class { set(q) { heard.push(q.z); } stop() { heard.push(null); } } }, // prettier-ignore
    b = new Beach(nothing, (E, N) => [E, -N], []),
    square = (n) => ({ list: [], edge: [[-200000, n, 1, 0, 20]] }),
    both = new Map([['3_4', square(-700000)], ['3_5', square(-699904)]]); // prettier-ignore
  let t = 60;
  while (!passing('3_4', t, 12)) t += 170;
  for (let k = 0; k < 20; k++) b.look({ x: 0, y: 0, z: 0 }, -199990, -700000 + k * 10, t + k * 2, 12, both, false);
  assert(
    heard.length === 20 && heard.every((z, k) => !k || Math.abs(Math.abs(z - heard[k - 1]) - 17) < 0.01),
    'a boat does not jump',
  );
}

// a walk along five bars: two radios at most, each stays at its bar while it is heard, none goes on or off near by, and no two play the same tape
{
  const set = () => ({
      chain: null,
      tune(id) { this.id = id; },
      on(_, at) { Object.assign(this, { at, playing: true }); },
      off() { this.playing = false; events.push(Math.abs(this.at.x - ear.x)); },
    }), // prettier-ignore
    events = [],
    radios = [set(), set(), set()],
    ear = { x: 0, y: 0, z: 0 },
    b = new Beach({ shot() {}, limits: () => ({ loops: 8 }) }, (E, N) => [E, -N], radios),
    bars = [20, 71, 123, 174, 226];
  let was = new Set();
  for (let k = 0; k < 480; k++) {
    ear.x = k * 0.7;
    const inns = bars
      .map((x, i) => ({ id: 'patong,' + i, d: Math.abs(x - ear.x), at: { x, y: 1, z: 0 } }))
      .filter((q) => q.d < 95);
    b.look(ear, 0, 0, k * 0.5, 21, null, false, inns);
    const now = new Set(radios.filter((r) => r.playing).map((r) => r.at.x));
    assert(now.size <= 2 && now.size === Math.min(2, inns.length));
    if (k) for (const x of now) assert(was.has(x) || Math.abs(x - ear.x) > 40, `a radio begins ${Math.abs(x - ear.x)} m away`);
    assert(new Set([...b.on.values()].map((r) => r.id + r.shift)).size === b.on.size);
    was = now;
  }
  assert(events.length >= 3 && events.every((d) => d > 40), 'one stops near by: ' + events);
}

// music in the street: it begins and ends in a silence, on the strokes of the hand, claps follow once, and the bar near by steps back
{
  const heard = [],
    at = { x: 0, y: 0, z: 0 },
    loops = [],
    t0 = 3e7 - (3e7 % 5000) + 4000;
  let t = t0;
  const b = new Buskers({
    clock: () => t,
    shot: (n) => heard.push([t, n]),
    Loop: class {
      constructor(n, how) { loops.push(this); Object.assign(this, { n, at: how.time(), from: t }); }
      set() {}
      stop() { this.to = t; }
    },
  }); // prettier-ignore
  for (; t < t0 + 2000; t += 0.5) b.look(at, [{ id: 'a', d: 3, at, n: 3 }], t, 20);
  for (const l of loops.slice(1, -1)) {
    assert(l.at > BUSK.long - 0.75 || l.at < 0.05, 'begins at ' + l.at);
    assert(l.to - l.from > 2 * BUSK.long - 0.5 && l.to - l.from < 2 * BUSK.long + 0.8);
    const into = (l.at + l.to - l.from) % BUSK.long;
    assert(into > BUSK.long - 0.45 || into < 0.15, 'ends at ' + into);
  }
  assert(loops.length > 13 && Math.abs(heard.length - 3 * loops.length) <= 3);
  assert(b.on.size === 0 || b.soft < 0.3);
  assert(Math.abs(5000 / BUSK.cycle - 35) < 1e-9);
  const d = BANK['street.trio'].make(24000, dice(4), 0);
  const loud = (a, z) => Math.sqrt(d.subarray(a * 24000, z * 24000).reduce((s, v) => s + v * v, 0) / ((z - a) * 24000));
  assert(loud(BUSK.long - 0.6, BUSK.long) < 0.08 * loud(0, 10), 'the last bar dies away');
}

// a glass lift: a hum from end to end, two notes at each, and quiet when nobody is near
{
  const heard = [],
    on = new Set(),
    desk = { shot: (n) => heard.push(n), Loop: class { constructor(n) { on.add(this); } set() {} stop() { on.delete(this); } } }, // prettier-ignore
    shaft = { id: 'a', no: 3, rise: 6, o: { E: 0, N: 0 } },
    lifts = { all: () => [shaft], place: (s, t, o) => ((q) => Object.assign(o, { E: 0, N: 0, h: q.up * 6, stop: q.stop }))(lift(t, s.rise, s.no)) }, // prettier-ignore
    l = new Lifts(desk),
    same = (x, z) => [x, -z];
  for (let t = 1000; t < 1200; t += 0.5) {
    l.look({ x: 3, y: 0, z: 0 }, lifts, t, same, same);
    assert.equal(on.size, lift(t, 6, 3).stop < 0 ? 1 : 0);
  }
  const dings = heard.filter((n) => n === 'lift.ding').length;
  assert(dings >= 10 && dings <= 13 && Math.abs(heard.length - 3 * dings) <= 2);
  l.look({ x: 60, y: 0, z: 0 }, lifts, 1200, same, same);
  assert(!on.size && !l.here.size);
}

// paddles: every dip once, whatever the looks do, and at the lowest point of what is drawn
{
  const at = [],
    desk = { t: 0, shot(n, q) { at.push(this.t + q.delay); } }, // prettier-ignore
    p = new Paddles(desk),
    boat = { x: 3, z: 0, rate: 2.1, from: 4 },
    places = new Map([['m', { at: [0, 0], y0: 0, toScene: (x, z) => [x, z], strokes: () => [boat, { ...boat, x: 90 }] }]]);
  for (desk.t = 500; desk.t < 560; desk.t += 0.4 + 0.2 * Math.sin(desk.t)) p.look({ x: 0, y: 1, z: 0 }, places, desk.t);
  assert(at.length >= 19 && at.length <= 21, `${at.length} dips in a minute`);
  at.forEach((t, i) => assert(Math.cos(t * 2.1 + 4) < -0.999 && (!i || Math.abs(t - at[i - 1] - (2 * Math.PI) / 2.1) < 1e-6)));
}
// the bats: heard where their ribbon is nearest, gone when they are all out
{
  const on = new Set(),
    desk = { shot() {}, Loop: class { constructor(n, q) { Object.assign(this, q); on.add(this); } set(q) { Object.assign(this, q); } stop() { on.delete(this); } } }, // prettier-ignore
    b = new Bats(desk),
    cave = { id: 1, on: 1, at: (d) => [d, 40, 0] };
  b.look({ x: 92, y: 0, z: 0 }, [cave]);
  assert.equal([...on][0].x, 90);
  b.look({ x: 92, y: 0, z: 0 }, [{ ...cave, on: 0 }]);
  assert.equal(on.size, 0);
}

// ---- the radio ----
// a song fits its slot and leaves room for a word; whoever tunes in later hears what the others hear
list.forEach((q, i) => {
  for (const k of q.gift ? [0, 1, 2, 903] : [0, 1, 901]) {
    const { song, info } = programme(i, k),
      left = slotOf(i) - song.sec;
    // a station that talks by itself uses all of its time
    if (makers[q.id].talk) assert(left >= -0.01 && left < 40, `${q.id} ${k} leaves ${left}`);
    else assert(left > 8 && left < 30, `${q.id} ${k} leaves ${left}`);
    for (const e of song.events) if (e.inst === 'air') assert(BANK[e.name] && e.k < 9, `${q.id}: ${e.name}`);
    (song.lines || []).forEach(([t, th, en], i, a) =>
      assert(t < slotOf(list.indexOf(q)) && th && en && (!i || t > a[i - 1][0]), q.id),
    );
    assert(song.events.length > 100 && song.events.every((e) => e.t >= 0 && e.d > 0 && (BAND[e.inst] || DRUMS[e.inst])), q.id);
    assert(info.th && info.title && info.by);
  }
  assert.deepEqual(programme(i, 5).song.events.length, programme(i, 5).song.events.length);
});
// what a story gives stands on the dial from then on, and nothing else moves
assert.deepEqual(dial(), list.slice(0, 8));
assert.deepEqual(
  dial(['forest', '77.7']).map((s) => s.id),
  [...list.slice(0, 8).map((s) => s.id), '77.7', 'forest'],
);
assert(!dial(['77.7', '77.7-live']).some((s) => s.id === '77.7'));
const set = new Radio({}, () => false);
assert.equal(set.given(['forest']), true);
assert.equal(set.list[set.station].id, 'lukthung', 'what is in the book from last time does not turn the knob');
assert.equal(set.given(['forest']), false);
set.given(['forest', '77.7']);
assert.equal(set.list[set.station].id, '77.7');
set.tune('nobody');
assert.equal(set.list[set.station].id, '77.7');
set.given(['forest', '77.7', '77.7-live']);
assert.equal(set.list[set.station].id, '77.7-live');
assert.equal(list[set.wish(0).station].id, '77.7-live');
set.tune('forest');
set.next();
assert.equal(set.list[set.station].id, '77.7-live');
set.next();
assert.equal(set.list[set.station].id, 'molam');
// the truck never stops: its last bar ends where the next slot begins, and there is a drum in every second
{
  const { song } = programme(
    list.findIndex((s) => s.id === 'morlam'),
    7,
  );
  assert(Math.abs(song.sec - 224) < 1e-9);
  for (let t = 0; t < 223; t++)
    assert(
      song.events.some((e) => e.inst === 'kick' && e.t >= t && e.t < t + 1),
      'a hole at ' + t,
    );
}
const early = new Station(3, sr, 48000 + 100, 1),
  late = new Station(3, sr, 48000 + 103, 1);
for (let i = 0; i < 6; i++) early.next();
let a, b;
for (let i = 0; i < 6; i++) [a, b] = [early.next(), late.next()];
assert(Math.abs(a.time - b.time) < 1e-9 && a.song.title === b.song.title);
let ab = 0,
  aa = 0;
for (let i = 0; i < a.ch[0].length; i++) ((ab += a.ch[0][i] * b.ch[0][i]), (aa += a.ch[0][i] ** 2));
assert(aa > 0 && ab / aa > 0.6, 'two radios play the same: ' + ab / aa);
for (const k of ['province', 'mission', 'won', 'failed', 'stamp'])
  assert(
    cue(k, 'north', sr).ch[0].every((v) => Math.abs(v) < 1),
    k,
  );
// ---- the music under a story ----
for (const k in MOODS) {
  const q = piece(k, 1);
  assert(q.sec > 45 && q.sec < 130 && q.rest > 40 && q.rest < 150, `${k}: ${q.sec} s, next after ${q.rest}`);
  for (const e of q.events)
    assert(e.t >= 0 && e.d > 0 && e.m > 20 && e.m < 110 && (BAND[e.inst] || DRUMS[e.inst]), `${k}: ${e.inst} ${e.m}`);
}
// what is to be pressed is played when it is due: four beats of counting, each round a little faster
const beats = [[0, 'left'], [1.5, 'up'], [3, 'use']], // prettier-ignore
  pot = rhythm('cook', { bpm: 96, beats, rounds: 2 });
for (const [round, start, beat] of [
  [0, 4 * 0.625, 0.625],
  [1, (4 + 5) * 0.625, 0.625 * 0.93],
])
  // prettier-ignore
  for (const [b] of beats) {
    const due = start + b * beat;
    assert(pot.events.some((e) => e.inst === 'ranat' && Math.abs(e.t - due) < 0.002), `round ${round}, beat ${b}: due at ${due}`);
  }
for (const t of tunes)
  assert(new Score({ tune: t, how: { bpm: 100, beats, rounds: 1 } }, sr, 7).next().ch[0].every(Number.isFinite), t);
const under = new Score({ mood: 'nobody knows this' }, sr, 9, 50).next();
assert(under.radio === 9 && under.time === 50, 'an unknown mood is a quiet one');
// ---- who works when: each as often as it should, never all in one frame, in their order at first, and nobody catches up after a pause ----
for (const fps of [60, 30, 144]) {
  const came = {},
    frames = [],
    job = (n) => (since) => ((came[n] ??= []).push(since), frames.at(-1).push(n)),
    rota = new Rota([[0.1, ...['a', 'b', 'c'].map(job)], [0.5, ...['d', 'e', 'f', 'g', 'h'].map(job)]]); // prettier-ignore
  for (let i = 0; i < fps * 10; i++) (frames.push([]), rota.tick(1 / fps));
  assert.deepEqual([...new Set(frames.flat())].filter((n) => n > 'c').join(''), 'defgh');
  for (const n in came) {
    const every = n < 'd' ? 0.1 : 0.5;
    assert(Math.abs(came[n].length - 10 / every) <= 1, `${n} came ${came[n].length} times at ${fps} frames a second`);
    assert(
      came[n].every((q, i) => !i || Math.abs(q - every) < 1.01 / fps),
      'and says how long it was away',
    );
  }
  assert(Math.max(...frames.map((l) => l.length)) <= (fps < 60 ? 3 : 2), 'never all at once');
  frames.push([]);
  rota.tick(7);
  assert.equal(frames.at(-1).length, 8, 'after a pause everybody once');
}
// ---- who chats in the street: passers-by, but nobody of a story, and nobody while the story speaks ----
{
  const { Crowd } = await import('../../js/sound/crowd.js'),
    said = [],
    desk = { shot: (name, q) => said.push([name, q.x]), Loop: class { set() {} stop() {} } }, // prettier-ignore
    who = { sex: 'f', age: 'child' },
    talk = (ids, still) => {
      const c = new Crowd(desk);
      said.length = 0;
      c.look({ x: 0, y: 0, z: 0 }, () => {}, 19, 1, ids.map((id, i) => ({ id, x: i, y: 0, z: 3, seed: 0.3, who }))); // prettier-ignore
      c.call(0, 200, still);
      return said.length;
    };
  assert(talk(['a', 'b', 'c']) > 5, 'three in the street chat');
  assert.equal(talk(['story/jaem', 'story/tonkhao', 'story/tok']), 0, 'the people of a story only say what is written');
  assert.equal(talk(['a', 'b', 'c'], true), 0, 'nobody talks into a line of the story');
}
// ---- what a car runs over ----
{
  const STUFF = ['plastic', 'wood', 'metal', 'glass', 'cloth', 'leaves', 'clay', 'water', 'something new'];
  for (const event of ['knock', 'clatter'])
    for (const stuff of STUFF) {
      const at = (mass, speed) => voice(event, { stuff, mass, speed });
      assert(BANK[at(8, 10).name], `${event} of ${stuff}: ${at(8, 10).name} can be played`);
      assert(at(8, 20).gain > at(8, 5).gain && at(60, 10).gain > at(3, 10).gain, 'faster and heavier is louder');
      assert(at(60, 10).pitch < at(3, 10).pitch, 'and heavier is deeper');
      assert.equal(at(3, 0.05), null, 'who only leans on it makes no noise');
      for (const v of [at(undefined, 9), at(NaN, 9), at(1e6, 1e6)]) assert(v.gain > 0 && v.gain <= 2.2 && v.pitch >= 0.5);
    }
  for (const name in READY) assert(BANK[name], name);
  // whatever a drive through a market can bring is ready, or the blow comes too late and is dropped
  for (const stuff of ['plastic', 'metal', 'wood', 'clay', 'cloth', 'leaves', 'glass'])
    assert(READY[voice('knock', { stuff }).name], stuff);
  for (const q of [...voices('struck', { who: 'woman' }), ...voices('struck', { who: 'man' })]) assert(READY[q.name], q.name);
  // through a market at 60 km/h: six things a frame for two seconds
  for (const small of [false, true]) {
    const heard = [],
      c = new Crash((name, how) => heard.push({ name, ...how }), small);
    let t = 0;
    for (; t < 2; t += 1 / 60)
      for (let i = 0; i < 6; i++) {
        const before = heard.length;
        if (c.hear('knock', { stuff: STUFF[((i * 5 + t * 60) % 8) | 0], x: i, y: 1, z: 2, mass: 40 / (i + 1), speed: 16 }, t))
          heard[before].t = t;
      }
    const end = heard.length;
    c.hear('knock', { what: 'person', who: 'man', x: 0, y: 0, z: 0, speed: 9 }, t);
    assert.equal(heard.splice(end).map((q) => q.name).join(' '), 'body.fall oh.man', 'a person is heard in any heap'); // prettier-ignore
    const most = Math.max(...heard.map((q) => heard.filter((o) => o.t <= q.t && q.t - o.t < 0.29).length));
    assert(most <= (small ? 4 : 7) && most > 2, `${most} at once`);
    assert(new Set(heard.map((q) => q.name)).size > 4, 'one hears of what it is all made');
    assert(
      heard[0].t === 0 && c.hear('knock', { stuff: 'plastic', x: 0, y: 0, z: 0, mass: 3, speed: 9 }, t + 1),
      'the first at once, and after a pause again',
    );
  }
}
{
  const heard = [],
    c = new Crash((name, how) => heard.push([name, how.k]));
  const names = () =>
    heard
      .splice(0)
      .map((q) => q[0])
      .join(' ');
  for (const [event, e, is] of [
    ['crash', { speed: 3, mass: 1300, into: 'car' }, 'bump'],
    ['crash', { speed: 14, mass: 1300, into: 'wall' }, 'bump.big glass'],
    ['crash', { speed: 12, into: 'person' }, ''],
    ['crash', { speed: 0.3, into: 'wall' }, ''],
    ['crash', { into: 'fall' }, 'hit.plastic fall.metal'],
    ['knock', { what: 'person', who: 'woman', x: 1, z: 1, speed: 9 }, 'body.fall oh.woman'],
    ['dodge', { who: { sex: 'm' } }, 'yelp.man'],
    ['knock', { what: 'person', who: { sex: 'f' }, x: 9, z: 9, speed: 9 }, 'body.fall oh.woman'],
  ]) {
    c.hear(event, { x: 0, y: 0, z: 0, ...e }, performance.now() / 1000 + 1e3 * heard.length);
    c.begun = [];
    c.last.clear();
    assert.equal(names(), is, `${event} ${JSON.stringify(e)}`);
  }
  c.hear('struck', { who: 'man', x: 50, y: 0, z: 1, speed: 9 }, 5000);
  c.hear('knock', { what: 'person', who: 'man', x: 50.3, y: 0, z: 1, speed: 9 }, 5000.1);
  assert.equal(names(), 'body.fall oh.man', 'told twice, heard once');
  // a row of scooters, 0.15 s apart: each is heard, and no two running are the same
  for (let i = 0; i < 9; i++) c.hear('crash', { into: 'fall', x: i, y: 0, z: 0 }, 6000 + i * 0.15);
  const row = heard.filter((q) => q[0] === 'fall.metal').map((q) => q[1]);
  assert(row.length === 9 && row.every((k, i) => !i || k !== row[i - 1]), `${row.length} of 9 scooters`);
}
// ---- who speaks to the player ----
{
  // the last sound of a line comes when the lips close
  for (const who of ['man', 'woman', 'child'])
    for (const i of [0, 5, 11, 18])
      for (const twin of [0, 1]) {
        const { ch, sr } = render('say.' + who, i * 2 + twin, 24000),
          top = ch[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        let e = ch[0].length;
        while (Math.abs(ch[0][--e]) < top * 0.04);
        assert(Math.abs(e / sr - SPANS[i]) < 0.2, `say.${who}: ${(e / sr).toFixed(2)} s for ${SPANS[i]}`);
      }
  for (let secs = 0.8; secs < 7; secs *= 1.03)
    for (const pitch of [0.88, 1, 1.13]) {
      const p = fitting(secs, pitch);
      assert(Math.abs(SPANS[p.k >> 1] / p.pitch / secs - 1) < 0.04, `${secs.toFixed(2)} s at ${pitch}`);
      assert(Math.abs(p.pitch / pitch - 1) < 0.051 && p.k < BANK['say.man'].n, 'and still the same voice');
    }
  assert.deepEqual(voiceOf({ sex: 'girl', age: 9 }).name, 'say.child');
  assert.deepEqual(
    voiceOf({ sex: 'woman', age: 71, seed: 0.3 }),
    voiceOf({ sex: 'woman', age: 71, seed: 0.3 }),
    'one voice for one person',
  );
  // a line begins, is skipped, the next one is stopped by a pause, and the scene ends
  const log = [],
    T = new Tongue({ shot: (name, how) => (log.push([name, how]), { stop: () => log.push('stop') }) }),
    line = (n, t, more) => ({ who: 'jaem', th: 'ก', en: 'A line of some thirty letters.', of: 3, n, t, side: 'scene', ...more }),
    at = () => [1, 2, 3];
  T.cast = { jaem: { age: 71, look: { body: 'woman' } }, tok: { animal: 'dog' } };
  for (let t = 0; t < 1; t += 0.02) T.follow(line(0, t), t, at);
  assert.equal(log.length, 1, 'one line, one voice');
  assert(log[0][0] === 'say.woman' && log[0][1].x === 1 && lips(line(0, 0)) === 2.2);
  T.follow(line(1, 0), 1, at);
  assert(
    log[1] === 'stop' && log[2][0] === 'say.woman' && log[2][1].k !== log[0][1].k,
    'skipped: the old one ends, the new one begins',
  );
  for (let t = 1; t < 2; t += 0.02) T.follow(line(1, 0.1), t, at);
  assert(log[3] === 'stop' && log.length === 4, 'the game is stopped: silence');
  T.follow(line(2, 0, { who: 'tok' }), 2, at);
  T.follow(line(3, 0, { en: '(yawns)' }), 2.1, at);
  assert(log[4][0] === 'dog.whine' && log.length === 6, 'a dog is a dog, and brackets are not spoken');
  T.follow(line(4, 0, { side: 'radio' }), 2.2, at);
  assert(log[6][1].x === undefined && log[6][1].cut < 4000, 'the radio is a small loudspeaker');
  T.follow(null, 2.3, at);
  assert(log[7] === 'stop' && log.length === 8, 'nothing goes on after the scene');
}
console.log('sound: ok,', n, 'sounds');
