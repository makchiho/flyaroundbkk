// Everything that bounds what other players may cost, in one place. The account is on the free plan and has other workers of its own, which
// share these allowances and stop working when they are used up: so this world takes at most SHARE of them and closes politely before that.
// The sums behind the numbers are in COST.md. After a change: wrangler deploy.
const SHARE = 0.65; // at least 35 % of each daily allowance stays untouched
export const FREE = {
  units: 100000, // requests to Durable Objects in a day; twenty messages that come in count as one, those that go out as none
  awake: 13000 / 0.128, // 13,000 GB-s are so many seconds of one object of 128 MB
  visits: 100000, // requests to Workers in a day; each connection is one
  rows: 100000, // rows written to storage in a day
};
export const LIMITS = {
  units: FREE.units * SHARE,
  // Seconds in which an object ran or could still have been in memory after its last message. Cloudflare says (December 2026) that this time
  // is not charged to objects that may hibernate, only the time in which they compute, which is next to nothing here. Until a busy day on the
  // dashboard has shown that, it is counted as if it were charged. Then: Infinity.
  awake: FREE.awake * SHARE,
  visits: 20000, // connections in a day
  players: 60, // at once, everywhere together
  halls: 1, // objects that carry players at the same time; 1 holds the whole country and all the private rooms
  hall: 60, // players in one of them
  fill: 45, // from here on a new area goes to another one, if there may be more than one
  room: 16, // players in a private room
  address: 10, // connections from one address (a family, a class, a mobile network) in one hall
  report: 1000, // messages after which a hall tells the gate how it is doing
  door: true, // not more than twenty connections a minute from one address (wrangler.jsonc, ratelimits)
  place: 'apac', // where in the world the objects are made: they stay there for good
};
// What a single page may do: [so many at once, so many a second after that]
export const RATES = {
  any: [40, 14], // messages of all kinds
  jump: [4, 0.4], // being somewhere else all of a sudden
  say: [3, 0.6],
  look: [5, 0.4],
  bump: [4, 2],
  play: [8, 2],
  ask: [4, 0.5],
  visit: [3, 0.2],
};
// and over a long time, all messages of one connection: so many, and so many a second since it came. A player among thirty others needs about one
export const LONG = [4000, 3];
export const PATIENCE = 40; // so many faults before the server hangs up; one is forgiven every two seconds
// How far who is seen (metres), and at most how often somebody is told about somebody else: [nearer than, ms between two messages]
// Strangers: no further than they are drawn. Beyond that a page is told nothing at all, not even roughly
export const SIGHT = 1500,
  HIGH = 3000, // whoever flies
  EDGE = 1.15, // lost a little further away, so that nobody flickers at the edge
  OFTEN = [
    [150, 0],
    [500, 300],
    [1500, 900],
    [3000, 2500],
    [Infinity, 9000],
  ],
  FRIENDS = 5000; // ms, those of one room, however far apart
export const SEAM = 700; // so near the edge of an area one hears both sides
// Top speeds in m/s by how one moves (js/play/online/wire.js, MODES), with room for falling, gusts and lag
// (who sits may be rowed about: js/th/lotus-lake/ride.js, 5 m/s)
export const TOP = [16, 75, 10, 10, 8, 6, 30, 100, 50, 420, 330, 5];

const read = (env) => {
  try {
    return { ...LIMITS, ...(env.LIMITS ? JSON.parse(env.LIMITS) : null) }; // for tests on one's own machine only
  } catch {
    return LIMITS;
  }
};
const kept = new WeakMap();
export const limits = (env) => kept.get(env) ?? (kept.set(env, read(env)), kept.get(env));
export const today = (now) => Math.floor(now / 86400e3); // days are counted as Cloudflare does, in UTC
export const midnight = (now) => (today(now) + 1) * 86400e3;
