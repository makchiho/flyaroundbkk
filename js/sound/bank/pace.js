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
export const ghostly = (t) => {
  const long = GHOSTS.beat * GHOSTS.beats;
  // (15 seconds and 0.036 more: how the people of js/th/folk who move together count, and the seed they share)
  return ((((t % 5000) + 15.036 - GHOSTS.land * GHOSTS.step) % long) + long) % long;
};
