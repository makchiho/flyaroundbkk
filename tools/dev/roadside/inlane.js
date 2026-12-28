// Run in a page of the game (tools/dev/missions/live.cjs js): what stands on the lanes for cars within R metres of the player.
// -> { lanes: metres looked at, loose: { kind: n }, held: { material: n }, where: [first few, x z] }. A car is 1.7 m wide here, 0.4 to 1.9 m above the street
const at = (f) => import(new URL(f, document.baseURI).href);
const net = await at('js/traffic/net.js'),
  pile = await at('js/th/roadside/pile.js'),
  solid = await at('js/play/solid.js'),
  sets = await at('js/th/roadside/sets.js'),
  { KINDS } = await at('js/th/roadside/catalog.js'),
  { WEIGHTS } = await at('js/th/roadside/weights.js'),
  { play } = await at('js/play/index.js');
const FLAT = new Set(['zebra', 'manhole', 'drain', 'patch', 'hump', 'banner', 'bunting', 'wireNest', 'spray']); // one drives over or under these
const R = 300,
  HALF = 0.85,
  me = play.me,
  P = [0, 0, 0, 0],
  things = [];
pile.near(me.x, me.z, R + 20, (key, i, no, r, o) => {
  if (r[o + 1] < -900 || FLAT.has(KINDS[no].name)) return;
  things.push({ name: KINDS[no].name, x: r[o], y: r[o + 1], z: r[o + 2], light: !!WEIGHTS[KINDS[no].name], solo: true });
});
sets.near(me.x, me.z, R + 20, (s) => things.push({ name: s.name, x: s.x, y: s.y, z: s.z, box: s.box }));
const grid = new Map(),
  K = (x, z) => Math.floor(x / 8) + '_' + Math.floor(z / 8);
for (const t of things) (grid.get(K(t.x, t.z)) ?? grid.set(K(t.x, t.z), []).get(K(t.x, t.z))).push(t);
let metres = 0;
const loose = {},
  held = {},
  where = [],
  seen = new Set();
for (const l of net.edges.values())
  for (const e of l)
    for (const w of e.ways)
      for (const L of w.lanes) {
        if (L.moto) continue;
        for (let s = 3; s < w.len - 3; s += 1.5) {
          net.at(w, s, L.o, P);
          const x = P[0],
            z = -P[1],
            y = P[2];
          if (Math.hypot(x - me.x, z - me.z) > R) continue;
          metres += 1.5;
          for (let i = -1; i < 2; i++)
            for (let j = -1; j < 2; j++)
              for (const t of grid.get(K(x + i * 8, z + j * 8)) || []) {
                if (seen.has(t)) continue;
                // how far its foot is from the middle of the lane
                let u = t.x - x,
                  v = t.z - z;
                if (t.box) ((u = t.box[0] - x), (v = t.box[1] - z));
                if (Math.hypot(u, v) > HALF || Math.abs(t.y - solid.ground(t.x, t.z, y + 1).y) > 1) continue;
                seen.add(t);
                loose[t.name] = (loose[t.name] || 0) + 1;
                if (where.length < 30) where.push([t.name, t.x.toFixed(1), t.z.toFixed(1), 'class ' + w.c, 'wide ' + e.w].join(' '));
              }
          solid.load(x, z, 6);
          const g = solid.ground(x, z, y + 1).y;
          // (inside() also names what hangs overhead: only what pushes a car aside counts)
          if (Math.hypot(...solid.push(x, z, HALF, g + 0.4, 1, [0, 0, 0], false).slice(0, 2)) < 0.2) continue;
          for (const q of solid.inside(x, z, HALF, g + 0.4, 1.5)) {
            if (seen.has(q)) continue;
            seen.add(q);
            const n = q.constructor.name + ' ' + (q.house >= 0 ? 'house' : q.kind) + (q.moving ? ' moving' : '');
            held[n] = (held[n] || 0) + 1;
            const spot = Math.round(x / 6) + '_' + Math.round(z / 6);
            if (seen.has(spot)) continue;
            seen.add(spot);
            if (where.length < 30) where.push([n, x.toFixed(1), z.toFixed(1), 'class ' + w.c, 'wide ' + e.w].join(' '));
          }
        }
      }
return { lanes: Math.round(metres), things: things.length, loose, held, where };
