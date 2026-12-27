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
