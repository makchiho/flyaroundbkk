// NODE_PATH=$(npm root -g) node tools/dev/chiangrai/arrays.cjs URL PLACE|START [SECS=100] : who holds the arrays of a phone's page once the picture stands still.
// Takes a snapshot of the page's heap and follows the shortest way from the root to every ArrayBuffer: the names on that way are the variables that hold it.
// The file is that of the nearest function or module on the way. MB, how many, file, way. (Workers are not in it.)
const { chromium, devices } = require('playwright');
const [url, id] = process.argv.slice(2),
  secs = +(process.env.SECS || 100),
  least = +(process.env.LEAST || 0.5);
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js'),
    place = list.find((p) => p.id === id);
  if (!place && id !== 'START') throw new Error('no such place: ' + id);
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
    p = await c.newPage(),
    d = await c.newCDPSession(p),
    files = new Map(),
    t0 = Date.now();
  p.setDefaultTimeout(200e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  d.on('Debugger.scriptParsed', (e) =>
    files.set(e.scriptId, e.url.replace(/^.*?\/(?=js\/|lib\/|vendor\/)/, '').replace(/\?.*/, '')),
  );
  await d.send('Debugger.enable');
  if (place) {
    const go = place.arrive || { x: 0, z: 40, yaw: 0 },
      [E, N] = site(place).toCountry(go.x, go.z),
      yaw = (-((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180; // whoever walks counts it the other way round than a compass
    await p.addInitScript(
      (n) => sessionStorage.setItem('city-back', n),
      JSON.stringify({ mode: 'foot', E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 }),
    );
  }
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
  while (Date.now() - t0 < secs * 1000) await p.waitForTimeout(1000);
  const parts = [];
  d.on('HeapProfiler.addHeapSnapshotChunk', (e) => parts.push(e.chunk));
  await d.send('HeapProfiler.collectGarbage');
  await d.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  await b.close();
  const S = JSON.parse(parts.join('')),
    M = S.snapshot.meta,
    nf = M.node_fields,
    ef = M.edge_fields,
    NF = nf.length,
    EF = ef.length,
    [nName, nSelf, nEdges, nType] = ['name', 'self_size', 'edge_count', 'type'].map((k) => nf.indexOf(k)),
    [eType, eName, eTo] = ['type', 'name_or_index', 'to_node'].map((k) => ef.indexOf(k)),
    types = M.node_types[nType],
    kinds = M.edge_types[eType],
    { nodes, edges, strings } = S,
    n = nodes.length / NF,
    first = new Uint32Array(n + 1),
    from = new Int32Array(n).fill(-1),
    by = new Int32Array(n);
  for (let i = 0; i < n; i++) first[i + 1] = first[i] + nodes[i * NF + nEdges];
  const where = new Map(); // node -> file of a function
  const L = M.location_fields.length;
  for (let i = 0; i < (S.locations || []).length; i += L)
    where.set(S.locations[i] / NF, files.get(String(S.locations[i + 1])) || '?');
  const Q = [0];
  from[0] = 0;
  for (let q = 0; q < Q.length; q++) {
    const i = Q[q];
    for (let e = first[i]; e < first[i + 1]; e++) {
      if (kinds[edges[e * EF + eType]] === 'weak') continue;
      const to = edges[e * EF + eTo] / NF;
      if (from[to] < 0) ((from[to] = i), (by[to] = e), Q.push(to));
    }
  }
  const step = (e) => {
      const k = kinds[edges[e * EF + eType]],
        v = edges[e * EF + eName];
      return k === 'element' || k === 'hidden' ? '[]' : strings[v].replace(/\d+ \/ part of key.*/, 'weak map');
    },
    sums = new Map();
  let all = 0;
  for (let i = 0; i < n; i++) {
    if (strings[nodes[i * NF + nName]] !== 'system / JSArrayBufferData') continue;
    const mb = nodes[i * NF + nSelf] / 1048576;
    all += mb;
    const way = [];
    let file = '';
    for (let j = i; from[j] >= 0 && j; j = from[j]) {
      const s = step(by[j]);
      if (!/^(backing_store|buffer|elements|table|map|properties|context|previous|scope_info)$/.test(s) && way[0] !== s)
        way.unshift(s);
      if (!file && where.has(j)) file = where.get(j) + ' ' + strings[nodes[j * NF + nName]].slice(0, 30);
    }
    const key = (file || '-') + ' | ' + way.slice(-9).join(' ').replace(/\d+/g, '#').slice(-170),
      o = sums.get(key) || [0, 0];
    sums.set(key, [o[0] + mb, o[1] + 1]);
  }
  console.log(`${id}: ${all.toFixed(1)} MB in arrays`);
  for (const [k, [mb, m]] of [...sums].sort((a, z) => z[1][0] - a[1][0]))
    if (mb > least) console.log(mb.toFixed(1).padStart(6), String(m).padStart(5), k);
})();
