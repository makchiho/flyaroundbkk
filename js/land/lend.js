// The workers lend one another the land they have worked out. A tile takes the better part of a second, and the one that draws the ground, those that
// put up houses and those that run the trains all want the same ones at the same moment. Whoever begins with one says so; the others wait for it
// and get a copy. When nothing is heard in time everybody works it out alone, as if this file were not there.
//   const { lent, done, fail } = await borrow(name)   lent: the tile, or null: then work it out and call done(), or fail()
//   lender(find)    find(name) -> what one has of that name, or nothing
const WINDOW = 12, // ms in which two that begin together hear of each other
  PATIENCE = 6000, // for one that is at work
  ANSWER = 500; // for one that says it has it
const now = () => performance.timeOrigin + performance.now(),
  wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** One party of it; tests make several in one thread */
export function party(Channel, me = Math.random().toString(36).slice(2)) {
  const all = new Channel('land'),
    mine = new Channel('land ' + me), // what is meant for this one only: a copy for everybody would be 25 MB each
    own = new Map(), // name -> { at: when it began, state: 'begun' or 'done' } of this one
    heard = new Map(), // name -> Map(who -> the same) of the others
    waiting = new Set(), // called at whatever is heard
    asked = new Map(), // name -> called with the answer
    line = []; // called when this one may begin with something: one after the other, so that two workers share two tiles
  let find = () => null,
    busy = false;
  const say = (name) => all.postMessage({ name, who: me, ...own.get(name) }),
    others = (name) => heard.get(name) || heard.set(name, new Map()).get(name),
    turn = () => new Promise((ok) => (busy ? line.push(ok) : ((busy = true), ok()))),
    leave = () => (line.length ? line.shift()() : (busy = false));
  all.onmessage = ({ data: { name, who, at, state, who_has } }) => {
    if (who_has) return own.has(name) && say(name);
    if (state) others(name).set(who, { at, state });
    else others(name).delete(who);
    for (const f of [...waiting]) f();
  };
  mine.onmessage = ({ data: { ask, name, tile } }) => {
    if (!ask) return asked.get(name)?.(tile);
    const to = new Channel('land ' + ask);
    to.postMessage({ name, tile: find(name) ?? null });
    to.close();
  };
  const ask = (who, name) =>
      new Promise((ok) => {
        const end = (t = null) => (clearTimeout(late), asked.delete(name), ok(t)),
          late = setTimeout(end, ANSWER),
          to = new Channel('land ' + who);
        asked.set(name, end);
        to.postMessage({ ask: me, name });
        to.close();
      }),
    news = (ms) =>
      new Promise((ok) => {
        const go = () => (clearTimeout(late), waiting.delete(go), ok()),
          late = setTimeout(go, ms);
        waiting.add(go);
      });
  return {
    lender: (f) => (find = f),
    async borrow(name) {
      const began = performance.now(),
        late = () => performance.now() - began > PATIENCE,
        done = (mine = true) => {
          own.set(name, { at: now(), state: 'done' });
          say(name);
          if (mine) leave();
        },
        fail = () => (own.delete(name), say(name), leave());
      all.postMessage({ name, who_has: true });
      await wait(WINDOW);
      for (let turned = false; ;) {
        const L = others(name),
          has = [...L].find(([, q]) => q.state === 'done');
        if (has) {
          if (turned) leave();
          turned = false;
          const lent = await ask(has[0], name);
          if (lent) return { lent, done: () => done(false), fail() {} };
          L.delete(has[0]); // it has let go of it, or is no more
        } else if (L.size && !late()) {
          if (turned) leave();
          turned = false;
          await news(PATIENCE - (performance.now() - began));
        } else if (!turned) {
          await turn();
          turned = true;
        } else {
          const at = now();
          own.set(name, { at, state: 'begun' });
          say(name);
          await wait(WINDOW);
          // two began together: the first one works, and both compare the same two times, so never both of them wait
          if (late() || ![...L].some(([who, q]) => q.state === 'done' || q.at < at || (q.at === at && who < me)))
            return { lent: null, done, fail };
          own.delete(name);
          say(name);
        }
      }
    },
    close: () => (all.close(), mine.close()),
  };
}
const nobody = { lent: null, done() {}, fail() {} };
let one = null;
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && typeof BroadcastChannel !== 'undefined')
  try {
    one = party(BroadcastChannel);
  } catch (e) {
    console.warn('lend', e.message); // a page without an origin has no channels
  }
export const lender = (f) => one?.lender(f);
export const borrow = (name) => (one ? one.borrow(name) : Promise.resolve(nobody));
