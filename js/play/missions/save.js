// Where the story stands, kept on the device. Money and what one rides belong to js/play/hud/save.js; this is only the ledger.
const KEY = 'thai-missions-1';
export const NEW = () => ({
  done: {}, // mission -> { n: how often, best: seconds }
  flags: {}, // what was said and chosen, for good
  items: {}, // things that went home
  stamps: {},
  outfits: [],
  radio: [],
  at: null, // { id, i, v, a, t }: the mission left in the middle, as Run.share() gives it
  track: null, // the mission somebody pointed out last
});
export function load(store = globalThis.localStorage) {
  const n = NEW();
  try {
    const s = JSON.parse(store.getItem(KEY) || '{}');
    for (const k in n) if (s[k] !== undefined) n[k] = s[k];
  } catch {} // no memory, or somebody else's: begin at the beginning
  return n;
}
export function keep(state, store = globalThis.localStorage) {
  try {
    store.setItem(KEY, JSON.stringify(state));
  } catch {} // full or private: play on without
}
