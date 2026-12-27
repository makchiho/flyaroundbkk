// The door to the world of the other players. The page itself does not come from here, only the connection between players:
//   wss://.../play?v=2&a=-3,12&r=CODE     a room of one's own
//   wss://.../play?v=2&a=-3,12            the open world, at that square of the country, if WORLD is 'yes' (wrangler.jsonc); then a room with &o=1
//                                         meets in there
// What it may cost is in limits.js. Nothing is written down about anybody: no addresses, no names, no places.
import { VERSION, BYE } from '../js/play/online/wire.js';
import { cleanCode } from '../js/play/online/words.js';
import { limits, midnight } from './limits.js';
export { Gate } from './gate.js';
export { Hall } from './hall.js';
let shut = 0; // the day's share is used up: until then nobody has to be asked

// A browser is only told why when the connection stands for a moment
function sorry(why, text = '') {
  const [page, here] = Object.values(new WebSocketPair());
  here.accept();
  here.close(why, text);
  return new Response(null, { status: 101, webSocket: page });
}
// Where a connection comes from only matters for counting how many come from the same place at once: a number that means nothing the day
// after, kept with the connection and gone with it
async function blur(address, salt) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + address));
  return new DataView(h).getUint32(0);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url),
      local = env.DEBUG === '1';
    if (local && url.pathname === '/day') return Response.json(await env.GATE.getByName('gate').day());
    if (local && url.pathname === '/hall') return Response.json(await env.HALL.getByName(url.searchParams.get('h') || 'h0').peek(url.searchParams.get('do'))); // prettier-ignore
    if (url.pathname !== '/play' || request.headers.get('Upgrade') !== 'websocket') return new Response('', { status: 404 });
    if (env.OPEN === 'no') return sorry(BYE.day, String(Date.now() + 3600e3));
    const from = request.headers.get('Origin') || '';
    if (!String(env.ORIGINS).split(/[\s,]+/).includes(from)) return new Response('', { status: 403 }); // prettier-ignore
    if (Date.now() < shut) return sorry(BYE.day, String(shut));
    const q = url.searchParams,
      area = /^-?\d{1,3},-?\d{1,3}$/.exec(q.get('a') || '')?.[0],
      code = q.has('r') ? cleanCode(q.get('r')) : '';
    if (q.get('v') !== String(VERSION)) return sorry(BYE.version);
    if (!area || code === null) return sorry(BYE.bad);
    const world = env.WORLD === 'yes'; // the open world, where strangers meet; without it there are only rooms
    if (!code && !world) return sorry(BYE.rooms);
    const address = request.headers.get('CF-Connecting-IP') || 'here';
    if (limits(env).door && !(await env.DOOR.limit({ key: address })).success) return sorry(BYE.flood);
    const L = limits(env),
      open = world && !!code && q.get('o') === '1';
    let g;
    try {
      g = await env.GATE.getByName('gate', { locationHint: L.place }).admit({ area, code, open });
    } catch {
      return sorry(BYE.full); // the account's allowance is gone, or the gate is being moved
    }
    if (g.no === 'day') {
      shut = Math.min(g.until, midnight(Date.now()));
      return sorry(BYE.day, String(shut));
    }
    if (g.no) return sorry(BYE.full);
    // only what the hall has to know goes on
    return env.HALL.getByName(g.hall, { locationHint: L.place }).fetch('https://hall/', {
      headers: {
        Upgrade: 'websocket',
        'x-in': JSON.stringify({ hall: g.hall, pace: g.pace, code, open, area, from: await blur(address, g.salt) }),
      },
    });
  },
};
