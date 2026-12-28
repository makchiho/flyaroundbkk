// Do the finer models of rows of copies come in time while somebody walks or drives, on a phone? For --js of play.js:
//   play.js CHECKOUT OUT.png --phone ... --js "$(cat tools/dev/kit/rows.js)" "6 gas;0.2 w run;js=return await CHK('PLACE');0.2 w run;js=...;js=return REP()"
// hole: a copy within sight that no model draws (how often, nearest, farthest); late: how near one came while its finer model was still missing;
// loads: how often the finer models came and went. LATE: every answer of the smith so many milliseconds later, as from a slow phone.
const LATE = 800;
const M = await import('./js/th/index.js'),
  En = await import('./js/engine.js');
globalThis.R = { hole: {}, late: {}, pops: 0, n: 0, loads: {}, errs: [] };
let last = performance.now();
const err = console.error;
console.error = (...a) => {
  R.errs.push(a.map(String).join(' ').slice(0, 200));
  err(...a);
};
globalThis.CHK = async (id, dt = 200) => {
  const w = dt - (performance.now() - last);
  if (w > 0) await new Promise((r) => setTimeout(r, w));
  last = performance.now();
  R.n++;
  const P = M.standing.get(id);
  if (!P || P.rough || !P.sheets) return P ? 'rough' : 'none';
  const C = P.sheets.copy.a,
    A = P.sheets.list.a,
    [x, y, z] = P.eye;
  let busy = '';
  P.sets.forEach((c, j) => {
    if (!c.done || !c.count) return;
    const g = (R.loads[c.name || j] ??= { get: 0, drop: 0, was: [...c.got] });
    [1, 2].forEach((l) => {
      if (c.got[l] === 2 && g.was[l] !== 2) g.get++;
      if (c.got[l] === 0 && g.was[l] === 2) g.drop++;
    });
    g.was = [...c.got];
    if (c.got.includes(1)) busy += ' ' + (c.name || j);
    const mem = [0, 1, 2].map((k) => new Set(A.subarray(c.first * 3 + k * c.n, c.first * 3 + k * c.n + c.count[k])));
    for (let i = 0; i < c.n; i++) {
      const q = (c.first + i) * 12,
        b = Math.max(C[q + 4], C[q + 5], C[q + 6]);
      if (C[q + 1] < -30 || b < 0.01) continue;
      const d = Math.hypot(C[q] - x, C[q + 1] - y, C[q + 2] - z) / b,
        r = c.reach;
      if (d > c.far) continue;
      const on = [d > r[0], d < r[1] && d > r[2], d < r[3]],
        drawn = on.some((o, k) => o && mem[k].has(c.first + i) && (c.lists[k] || c.got[k] === 2));
      if (!drawn)
        (R.hole[c.name || j] ??= [0, 1e9, 0]).forEach(
          (v, k, a) => (a[k] = k ? (k === 1 ? Math.min(v, d * b) : Math.max(v, d * b)) : v + 1),
        );
      if (c.close && d < c.r[2] && c.got[2] !== 2) {
        const L = (R.late[c.name || j] ??= { t: 0, near: 1e9 });
        L.t += dt / 1000;
        L.near = Math.min(L.near, +(d * b).toFixed(1));
      }
      if (d < c.r[0] && c.got[1] !== 2) {
        const L = (R.late[(c.name || j) + ' L1'] ??= { t: 0, near: 1e9 });
        L.t += dt / 1000;
        L.near = Math.min(L.near, +(d * b).toFixed(1));
      }
    }
  });
  return busy;
};
globalThis.REP = () => {
  const s = {
    n: R.n,
    hole: R.hole,
    late: R.late,
    loads: Object.fromEntries(Object.entries(R.loads).map(([k, v]) => [k, v.get + '+' + v.drop + '-'])),
    errs: R.errs,
  };
  R.hole = {};
  R.late = {};
  R.n = 0;
  return JSON.stringify(s);
};
const { Place } = await import('./js/th/kit/place.js');
const O = Place.prototype.order;
Place.prototype.order = function (w, a, f) {
  return O.call(this, w, a, w === 'copy' && this.passed ? (o) => setTimeout(() => this.state !== 'gone' && f(o), LATE) : f);
};
