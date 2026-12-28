// node tools/test/closed.mjs: streets closed to traffic at certain hours (js/traffic/closed.js), in the traffic and for the route planner
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as closed from '../../js/traffic/closed.js';
import { find } from '../../js/play/route.js';
import { netFiles, joined, landOf } from '../../js/play/hud/nets.js';
const root = path.resolve(import.meta.dirname, '../..') + '/',
  get = (id) => closed.CLOSED.find((c) => c.id === id);
// ---- the hours ----
{
  const t = get('thalang'),
    k = get('khaosan');
  assert.ok(
    closed.due(t, 16, 0) && closed.due(t, 21.9, 0) && !closed.due(t, 22, 0) && !closed.due(t, 15.9, 0) && !closed.due(t, 18, 1),
  );
  for (let d = 0; d < 7; d++)
    assert.ok(closed.due(k, 18, d) && closed.due(k, 1.9, d) && !closed.due(k, 2, d) && !closed.due(k, 12, d));
  const late = { days: [6], from: 18, to: 26 }; // Saturday night goes on into Sunday, and not into Saturday morning
  assert.ok(closed.due(late, 1, 0) && !closed.due(late, 1, 6));
  let calls = 0;
  closed.onChange.push(() => calls++);
  closed.tick(12, 0);
  assert.equal(calls, 0);
  closed.tick(17, 0);
  closed.tick(17.1, 0);
  assert.equal(calls, 1);
  assert.ok(closed.open('khaosan') && !closed.open('thalang') && !closed.open('ratchadamnoen') && closed.open('wualai'));
  assert.equal(closed.on(-232900, -648387)?.id, 'thalang');
  assert.ok(!closed.on(-232900, -648350));
}
// ---- the planner, on the real network ----
globalThis.fetch = async (u) => {
  const p = String(u).replace('file://', '');
  return fs.existsSync(p) ? new Response(fs.readFileSync(p)) : new Response('', { status: 404 });
};
const nets = netFiles(root + 'th/net/');
for (const c of closed.CLOSED) {
  const L = c.line,
    // round a temple or a field: from a street on one side of it to one on the other
    ring = L[0] === L.at(-2) && L[1] === L.at(-1) && { dansai: [[63001, 391273], [63055, 391182]], phayathaen: [[387147, 231958], [386725, 231778]] }[c.id], // prettier-ignore
    a = ring ? ring[0] : L.slice(0, 2),
    b = ring ? ring[1] : L.slice(-2),
    net = joined([await nets.file(landOf(...a).join('_'))]),
    inside = (r) => {
      let m = 0;
      const P = r.line;
      for (let i = 2; i < P.length; i += 2) {
        const [x, y] = [(P[i] + P[i - 2]) / 2, (P[i + 1] + P[i - 1]) / 2];
        if (closed.off(L, x, y) < 3) m += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
      }
      return m;
    },
    long = L.reduce((s, _, i) => (i > 1 && !(i & 1) ? s + Math.hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]) : s), 0);
  const trips = [
    [a, b],
    [b, a],
  ];
  let used = 0;
  for (const [p, q] of trips) {
    const free = find({ main: null, fine: [net] }, p, q, { by: 'car' }),
      shut = find({ main: null, fine: [net] }, p, q, { by: 'car', shut: [L] }),
      again = find({ main: null, fine: [net] }, p, q, { by: 'car', shut: [] });
    used = Math.max(used, inside(free));
    console.log(
      c.id,
      `${long.toFixed(0)} m; open ${inside(free).toFixed(0)} of ${free.length.toFixed(0)} m in it, closed ${inside(shut).toFixed(0)} of ${shut.length.toFixed(0)} m`,
    );
    assert.ok(inside(shut) <= Math.min(inside(free), 0.1 * long + 20), 'the way leads round it');
    assert.equal(again.length, free.length, 'and back again in the morning');
  }
  // its edges in the network, one after the other, are as long as the line
  find({ main: null, fine: [net] }, a, b, { by: 'car', shut: [L] });
  const all = [...net.shut.keys()].reduce((s, e) => s + net.len[e], 0);
  console.log(c.id, `${net.shut.size} edges, ${all.toFixed(0)} m, most used ${used.toFixed(0)} m`);
  assert.ok(Math.abs(all / long - 1) < 0.08, 'the line lies on the street');
  // a door in the middle can still be reached
  const m = (L.length >> 2) * 2,
    door = find({ main: null, fine: [net] }, trips[0][0], [L[m], L[m + 1]], { by: 'car', shut: [L] });
  assert.ok(door, 'a door in it');
}
console.log('closed streets: ok');
