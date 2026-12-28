// On a phone one worker alone holds the land's tiles, 14 MB each: js/land/worker.js. Whoever wants to know something of the land there sends the question
// to it instead of unpacking the same tiles again. The question is put to js/land/height.js as it is, so the answer is the same to the last digit.
//   await asked(list, f, H)   f(q, H) for every q of the list, where f calls H.need() first and then H.water() and H.even(), and asks at the same points
//                           whatever the answers are: it runs twice, once to see what it asks and once with the answers. H: what fetches
//                           js/land/height.js, for when nobody can be asked
//   await hire(what, data, own)   any of the jobs that js/land/worker.js offers; own(): the same done here
// Where there are several workers for the land (computers), none (tests), or it does not answer any more, everybody works by himself.
const LISTEN = 1500, // ms in which somebody who holds the land says so
  PATIENCE = 20000; // ms without a sign of life from one who does. A tile takes a second or two, and nothing is heard meanwhile
const works =
  typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && typeof BroadcastChannel !== 'undefined';
// Whoever holds the land also holds a lock with its name: that can be seen while it is deep in a tile and answers nobody, and it goes when it goes
const LOCK = 'land work ';
/** One end of it; tests make several in one thread. locks: navigator.locks, or nothing */
export function party(Channel, locks = null, me = Math.random().toString(36).slice(2)) {
  const all = new Channel('land work'),
    mine = new Channel('land work ' + me), // questions and answers for this one only
    asked = new Map(), // number -> what to do with a word about it
    waiting = new Set();
  let offers = null,
    holder, // who holds the land; null: nobody will; undefined: nothing heard yet
    number = 0,
    closed = false,
    letGo = () => 0;
  const hear = (who) => {
    holder = who;
    for (const f of [...waiting]) f();
  };
  const send = (to, m) => {
    if (closed) return;
    const c = new Channel('land work ' + to);
    c.postMessage(m);
    c.close();
  };
  all.onmessage = ({ data: m }) => {
    if (m.who_has) return offers && all.postMessage({ here: offers.small ? me : null });
    if ('here' in m) return offers || hear(m.here);
  };
  mine.onmessage = async ({ data: m }) => {
    if (!m.what) return asked.get(m.id)?.(m);
    const say = (o) => send(m.from, { id: m.id, ...o });
    if (!offers?.jobs[m.what]) return say({ err: 'no such work: ' + m.what });
    say({ taken: true });
    const alive = setInterval(() => say({ taken: true }), 2000);
    try {
      say({ ok: await offers.jobs[m.what](m.data) });
    } catch (e) {
      say({ err: String(e?.stack || e) });
    } finally {
      clearInterval(alive);
    }
  };
  const held = async () => (await locks.query()).held.map((q) => q.name).filter((n) => n.startsWith(LOCK)).map((n) => n.slice(LOCK.length)); // prettier-ignore
  const find = async () => {
    if (holder !== undefined) return;
    const names = locks ? await held().catch(() => []) : [];
    if (names.length) return hear(names.at(-1) || null);
    await new Promise((ok) => {
      if (holder !== undefined) return ok();
      const end = () => (clearTimeout(late), waiting.delete(end), ok()),
        late = setTimeout(end, LISTEN);
      waiting.add(end);
      all.postMessage({ who_has: true });
    });
  };
  return {
    /** jobs: name -> what to do with the data. small: whether this one holds the land alone */
    offer(jobs, small) {
      offers = { jobs, small };
      all.postMessage({ here: small ? me : null });
      locks?.request(LOCK + (small ? me : ''), { mode: 'shared' }, () => new Promise((ok) => (letGo = ok))).catch(() => 0);
    },
    async hire(what, data, own) {
      await find();
      if (!holder) return own();
      const to = holder,
        id = ++number,
        m = await new Promise((ok) => {
          let late;
          const wait = () => {
            clearTimeout(late);
            late = setTimeout(() => end(null), PATIENCE);
          };
          // gone without a word?
          const look = locks && setInterval(async () => (await held().catch(() => [to])).includes(to) || end(null), 2000),
            end = (m) => (clearTimeout(late), clearInterval(look), ok(m));
          asked.set(id, (m) => (m.taken ? wait() : end(m)));
          wait();
          send(to, { from: me, id, what, data });
        });
      asked.delete(id);
      if (m && 'ok' in m) return m.ok;
      // it is no more: perhaps there is another one next time
      if (!m && holder === to) holder = undefined;
      if (m?.err) console.warn('land, hired', what, m.err);
      return own();
    },
    close: () => ((closed = true), all.close(), mine.close(), letGo()),
  };
}
let one = null;
if (works)
  try {
    one = party(BroadcastChannel, navigator.locks);
  } catch (e) {
    console.warn('hire', e.message); // a page without an origin has no channels
  }
export const offer = (jobs, small) => one?.offer(jobs, small);
export const hire = (what, data, own) => (one ? one.hire(what, data, own) : own());
const PIECE = 40; // so many entries of a list in one go
/** The work behind asked(), wherever it is done: [{ need: boxes, water: [E, N, ...], even: the same }] -> [{ water, even }], NaN: no water.
 * pause(): awaited between two pieces, where more urgent work may go first */
export async function points(list, H, pause = () => 0) {
  const out = [],
    all = (at, f) => {
      const o = new Float64Array(at.length / 2);
      for (let i = 0; i < o.length; i++) o[i] = f(at[2 * i], at[2 * i + 1]) ?? NaN;
      return o;
    },
    spot = ({ need: [b] }) => (b ? H.name(...H.tileOf((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)) : ''),
    // what lies in one tile is asked in one go, whatever way the line winds
    order = list.map((q, i) => [spot(q), i]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  let n = 0;
  for (const [k, i] of order) {
    if (n && (n % PIECE === 0 || k !== order[n - 1][0])) await pause();
    n++;
    const { need, water, even } = list[i];
    if (need.length) {
      await H.rough();
      // others ask here too: while the last box was on its way one of the first may have gone again
      for (let go = 0; !go || !need.every(H.held); go++) {
        if (go > 9) throw new Error('more land than fits');
        for (const box of need) await H.need(...box);
      }
    }
    out[i] = { water: all(water, H.water), even: all(even, H.even) };
  }
  return out;
}
export async function asked(list, f, H) {
  const asks = [];
  for (const q of list) {
    const a = { need: [], water: [], even: [] };
    asks.push(a);
    await f(q, {
      need: (...box) => void a.need.push(box),
      water: (E, N) => (a.water.push(E, N), null),
      even: (E, N) => (a.even.push(E, N), 0),
    });
  }
  const got = await hire('points', asks, async () => points(asks, await H())),
    out = [];
  for (const [i, q] of list.entries()) {
    let w = 0,
      e = 0;
    const { water, even } = got[i];
    out.push(await f(q, { need() {}, water: () => (Number.isNaN(water[w++]) ? null : water[w - 1]), even: () => even[e++] }));
  }
  return out;
}
