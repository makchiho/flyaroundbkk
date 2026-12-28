// The time the six dances of the khantoke hall keep: for the music (dances.js) and for who starts it (../hall.js), without the instruments.
// how it goes: seconds of a beat, beats until it begins again, seconds of a dancer's double step, and what part of that step lies before the foot is down
export const TIME = {
  lep: { beat: 0.8, beats: 32, step: 1.6, land: 0.36 },
  dap: { beat: 0.6, beats: 32, step: 1.2, land: 0.36 },
  tian: { beat: 0.8, beats: 32, step: 1.6, land: 0.36 },
  drum: { beat: 1 / 1.9, beats: 32, step: 1 / 1.9, land: 0.5 },
  mai: { beat: 0.8, beats: 36, step: 1.6, land: 0.36 },
  wong: { beat: 0.4, beats: 64, step: 1.6, land: 0.36 },
};
// the ghosts of Dan Sai (js/th/dan-sai/dance.js) dance for hours without a beginning: what the clock shows at a moment is where their music is
export const GHOSTS = { beat: 0.62, beats: 32, step: 1.24, land: 0.42 };
// the drummers of the candles of Ubon (js/th/ubon-candles/dance.js): the same pace, the foot a little sooner down
export const CANDLES = { ...GHOSTS, land: 0.4 };
const walked = (t, { beat, beats, step, land }) => {
  const long = beat * beats;
  // (15 seconds and 0.036 more: how the people of js/th/folk who move together count, and the seed they share)
  return ((((t % 5000) + 15.036 - land * step) % long) + long) % long;
};
export const ghostly = (t) => walked(t, GHOSTS);
/** which music goes with whose feet: kinds of P.sound() */
export const FEET = {
  'ghost drums': ghostly,
  'ghost bells': ghostly,
  'giant bells': ghostly,
  'candle drums': (t) => walked(t, CANDLES),
  'rocket drums': (t) => walked(t, CANDLES), // js/th/yasothon-rockets, the same step
};
// seconds that a line of talk may last (say.* in town.js, ../tongue.js); each a seventh longer than the one before
export const SPANS = [0.7, 0.8, 0.92, 1.05, 1.2, 1.37, 1.57, 1.79, 2.05, 2.34, 2.67, 3.05, 3.49, 3.98, 4.55, 5.2, 5.94, 6.8, 7.7];
// the guitars of the street (street.js, js/sound/buskers.js): 2.1 strokes a second, as the hand goes; the song twice, then a rest. 35 cycles are the
// 5000 seconds after which the people begin to count anew
export const BUSK = { step: 1 / 2.1, strokes: 128, long: 128 / 2.1, cycle: 300 / 2.1 };
// the band of the shadow theatre (south.js, js/sound/shadow.js): six times round is one round of the play, LOOP in js/th/nang-talung/play.js
export const SHADOW = { beat: 0.625, beats: 32 };
/** seconds into song and rest; the hand goes down half a stroke after the count of the people begins */
export const busked = (t, shift = 0) => ((t % 5000) + 15.036 - 0.5 / 2.1 + shift) % BUSK.cycle;
