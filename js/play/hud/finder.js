// Places by name, however they are spelled: Thai names have a dozen spellings in Latin letters (Yaowarat, Yaovarat, Jao Phraya and Chao
// Phya), and nobody knows which one a map has. Words are brought down to how they sound before they are compared. Runs in Node as well.
const clean = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`.\-–_/(),]/g, ' ').replace(/\s+/g, ' ').trim(); // prettier-ignore
/** How an English spelling of a Thai word sounds, roughly: the letters people disagree on become one */
export const sound = (s) =>
  clean(s)
    .replace(/ph/g, 'p')
    .replace(/th/g, 't')
    .replace(/kh|gh|c(?=[aou])|q|ck/g, 'k')
    .replace(/ch|j|tch|sh/g, 'c')
    .replace(/g/g, 'k')
    .replace(/v/g, 'w')
    .replace(/b(?=\b)/g, 'p')
    .replace(/d(?=\b)/g, 't')
    .replace(/r(?=[ktpnmc]|\b)/g, '') // Siharat, Sihalat; Thonburi, Thon
    .replace(/l/g, 'r')
    .replace(/oo|ou|ue|eu|uu/g, 'u')
    .replace(/ee|ie|ea|y/g, 'i')
    .replace(/aa|ar\b|ah\b/g, 'a')
    .replace(/ai|ay|ei/g, 'ai')
    .replace(/ao|au|aw|or\b/g, 'o')
    .replace(/z|x/g, 's')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
// Thai without the marks that people leave out or misplace when they type
const bare = (s) => s.replace(/[\u0e47-\u0e4e\u200b\s.]/g, '').replace(/^(จังหวัด|จ|อำเภอ|เขต|แขวง|ตำบล|บ้าน)(?=.{3})/, '');
const thai = /[\u0e00-\u0e7f]/;
// how far two words are apart, counted in letters and given up beyond `most`
export function apart(a, b, most) {
  const n = a.length,
    m = b.length;
  if (Math.abs(n - m) > most) return most + 1;
  let prev = Array.from({ length: m + 1 }, (_, j) => j),
    before = null;
  for (let i = 1; i <= n; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= m; j++) {
      const same = a[i - 1] === b[j - 1];
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      row.push(v);
      if (v < least) least = v;
    }
    if (least > most) return most + 1;
    before = prev;
    prev = row;
  }
  return prev[m];
}
// what people type for a place and what its sign says
const ALSO = {
  bkk: 'bangkok', 'krung thep': 'bangkok', korat: 'nakhon ratchasima', ubon: 'ubon ratchathani', chinatown: 'yaowarat', airport: 'suvarnabhumi', sayam: 'siam', sathorn: 'sathon',
  ayuthaya: 'phra nakhon si ayutthaya', ayutthaya: 'phra nakhon si ayutthaya', nakon: 'nakhon', pataya: 'pattaya', samui: 'ko samui', 'phi phi': 'ko phi phi',
}; // prettier-ignore
const STOP = /^(the|of|and|wat|ko|koh|ban|baan|khao|thanon|road|rd|street|temple|island|beach|hat|haad)$/;
// which letters a word has, as bits: two words that share too few of them need not be compared
const mask = (w) => {
  let m = 0;
  for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) & 31);
  return m;
};
const ones = (n) => {
  let c = 0;
  for (; n; n &= n - 1) c++;
  return c;
};
// The sound of what was typed is only the beginning of a longer word (next: the letter after it): is it that word as far as it goes, by its letters too?
// "chian" is the beginning of Chiang, but "coffee", which sounds like "kofi", none of coffin
const begun = (typed, word, next = 'x') =>
  !next || next === ' ' || apart(typed, word.slice(0, typed.length), 2) <= Math.floor(typed.length / 5);
const keyOf = (p) => {
  const c = clean(p[0] || ''),
    s = sound(c),
    w = c.split(' ').map(sound),
    one = s.replace(/ /g, '');
  return {
    c,
    s,
    w,
    r: c.split(' '),
    one,
    m: w.map(mask),
    all: mask(one),
    t: bare(p[1] || ''),
    cs: ' ' + c,
    ws: ' ' + w.join(' '),
  };
};
export class Finder {
  /** places: [name, thai, E, N, size in metres or rank, kind, province or undefined] */
  constructor(places, { areas = null } = {}) {
    this.areas = areas;
    this.P = places;
    this.key = new Array(places.length).fill(null); // worked out with the first search
    this.districts = places.map((p, i) => i).filter((i) => places[i][5] === 'd');
  }
  add(p) {
    this.P.push(p);
    this.key.push(null);
    this.grid?.add(p);
  }
  /** Only the first n again */
  cut(n) {
    this.P.length = this.key.length = n;
    this.grid = null;
  }
  /** Is it there already, under this name or right on the spot? */
  has(p) {
    if (!this.grid) {
      const G = new Map(),
        of = (q, a = 0, b = 0) => Math.round(q[2] / 400 + a) + '_' + Math.round(q[3] / 400 + b);
      this.grid = {
        add: (q) => (G.get(of(q)) ?? G.set(of(q), []).get(of(q))).push(q),
        at: (q, a, b) => G.get(of(q, a, b)) || [],
      };
      for (const q of this.P) this.grid.add(q);
    }
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (const q of this.grid.at(p, a, b))
          if (Math.hypot(q[2] - p[2], q[3] - p[3]) < 260 && ((p[0] && q[0] === p[0]) || (p[1] && q[1] === p[1]) || (q[5] === p[5] && p[5] === 't'))) return true; // prettier-ignore
    return false;
  }
  tell(i, far = 0) {
    const p = this.P[i];
    return { name: p[0] || p[1], th: p[1] || '', E: p[2], N: p[3], size: p[4], kind: p[5], under: p[6] ?? null, far };
  }
  /** The n best for what somebody typed; E, N: where they are, near places come before far ones of the same name */
  find(q, E = 0, N = 0, n = 8) {
    const raw = clean(q);
    if (!raw) return [];
    const isThai = thai.test(raw),
      T = bare(q),
      c = ALSO[raw] || raw,
      s = sound(c),
      W = c.split(' ').map(sound).filter(Boolean),
      R = c.split(' ').filter((w) => sound(w)),
      heavy = R.map((w) => (STOP.test(w) ? 0.35 : 1)),
      M = W.map(mask),
      one = s.replace(/ /g, ''),
      cs = ' ' + c,
      ws = ' ' + W.join(' '),
      whole = mask(one),
      hits = [];
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i],
        k = (this.key[i] ??= keyOf(p));
      let v = 0; // 1: exactly this
      if (isThai) {
        if (!k.t || T.length < 1) continue;
        v = k.t === T ? 1 : k.t.startsWith(T) ? 0.9 : k.t.includes(T) ? 0.75 : 0;
        if (!v && T.length > 3) {
          const d = apart(T, k.t.slice(0, T.length + 1), 2);
          if (d <= Math.floor(T.length / 4)) v = 0.6 - d * 0.1;
        }
      } else {
        if (!k.c) continue;
        if (k.c === c) v = 1;
        else if (k.c.startsWith(c)) v = 0.92;
        else if (k.s === s) v = 0.9;
        else if ((k.cs + ' ').includes(cs + ' '))
          v = 0.87; // a whole word of it
        else if (k.cs.includes(cs)) v = 0.84;
        else if (s.length > 1 && k.s.startsWith(s)) v = begun(c, k.c, k.s[s.length]) ? 0.8 : 0.5;
        else if (s.length > 2 && k.ws.includes(ws)) v = (k.ws + ' ').includes(ws + ' ') ? 0.74 : 0.7;
        else if (s.length > 2) {
          // word by word: every word typed has to have something like it
          let sum = 0,
            all = 0;
          for (let j = 0; j < W.length; j++) {
            const w = W[j],
              most = w.length > 7 ? 2 : w.length > 3 ? 1 : 0;
            let best = 0;
            for (let x = 0; x < k.w.length && best < 1; x++) {
              const o = k.w[x];
              if (o === w) best = 1;
              else if (w.length > 1 && o.startsWith(w)) best = Math.max(best, begun(R[j], k.r[x]) ? 0.92 : 0.5);
              else if (most && best < 0.78 && ones(M[j] & ~k.m[x]) <= most) {
                const d = apart(w, o.length > w.length + most ? o.slice(0, w.length) : o, most);
                if (d <= most) best = Math.max(best, 1 - d * 0.22);
              }
            }
            sum += best * heavy[j];
            all += heavy[j];
            if (!best && heavy[j] === 1) sum -= 9; // nothing like this word in it: that is not what was meant
          }
          v = (sum / all) * 0.72;
          // or the whole thing typed as one word: "samutprakarn", "changmai"
          const a = one,
            b = k.one;
          if (b.startsWith(a) && a.length > 3) v = Math.max(v, 0.78);
          else if (a.length > 4 && ones(whole & ~k.all) <= 2) {
            const most = a.length > 8 ? 2 : 1,
              d = apart(a, b.length > a.length + most ? b.slice(0, a.length) : b, most);
            if (d <= most) v = Math.max(v, 0.7 - d * 0.08);
          }
        }
      }
      if (v < 0.42) continue;
      // one word that is only alike by its sound has to be nearly the same by its letters too
      if (!isThai && v < 0.74 && W.length === 1) {
        const w = c.replace(/ /g, ''),
          most = Math.floor(w.length * 0.4);
        if (
          ![...k.r, k.c.replace(/ /g, '')].some(
            (r) => apart(w, r.length > w.length + most ? r.slice(0, w.length) : r, most) <= most,
          )
        )
          continue;
      }
      const far = Math.hypot(p[2] - E, p[3] - N);
      // one word of many that only sounds a little like it, of something small and far away: a "coffin cave" for "coffee"
      if (!isThai && v < 0.74 && far > 30000 && (p[4] || 0) < 5000 && one.length < k.one.length * 0.6) continue;
      if (far < 3000) v += 0.07;
      // large and well-known before small, near before far; neither outweighs a better match
      v +=
        Math.min(0.09, Math.log10(1 + (p[4] || 0)) * 0.018) -
        Math.min(0.07, Math.log10(1 + far / 1000) * 0.022) -
        k.c.length * 0.0006;
      hits.push([v, i, far]);
    }
    // The list of businesses has the names of far beaches and islands in the middle of Bangkok, without a rank (0.6 of the size of rank 1, js/play/hud/known.js):
    // however near, they come after one of a like name that has a rank
    const wet = (i) => 'ib'.includes(this.P[i][5]),
      loose = (i) => wet(i) && this.P[i][4] < (this.P[i][5] === 'b' ? 200 : 420),
      real = hits.filter(([, i]) => wet(i) && !loose(i));
    if (real.length)
      for (const h of hits)
        if (loose(h[1])) {
          const a = this.key[h[1]];
          for (const [v, i] of real) {
            const b = this.key[i];
            if (a.one && b.one && (a.one.includes(b.one) || b.one.includes(a.one))) h[0] = Math.min(h[0], v - 1e-6);
          }
        }
    hits.sort((a, b) => b[0] - a[0]);
    const out = [];
    for (const [, i, far] of hits) {
      const o = this.tell(i, far);
      // the same place twice, from two lists
      if (out.some((x) => x.name === o.name && Math.hypot(x.E - o.E, x.N - o.N) < 1500)) continue;
      if (out.push(o) >= n) break;
    }
    return out;
  }
  /** The nearest of some kinds; also: kinds that count only if they are called so; like, not: patterns for the name, English or Thai;
   *  sure: metres, smaller ones are left out (the list of businesses has beaches of Krabi in the middle of Bangkok) */
  sort(E, N, { kinds = '', also = '', like = null, not = null, sure = 0 }, n = 8) {
    const L = [],
      yes = like && new RegExp(like, 'i'),
      no = not && new RegExp(not, 'i');
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i],
        of = kinds.includes(p[5]);
      if (!of && !also.includes(p[5])) continue;
      if ((p[4] || 0) < sure) continue;
      if (yes && !(yes.test(p[0] || '') || yes.test(p[1] || ''))) continue;
      if (no && (no.test(p[0] || '') || no.test(p[1] || ''))) continue;
      L.push([Math.hypot(p[2] - E, p[3] - N), i]);
    }
    return L.sort((a, b) => a[0] - b[0]).slice(0, n * 2).map(([d, i]) => this.tell(i, d)); // prettier-ignore
  }
  near(E, N, r = 500, n = 12) {
    const L = [];
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i],
        d = Math.hypot(p[2] - E, p[3] - N);
      if (d < r && p[5] !== 'd' && p[5] !== 'D') L.push([d, i]);
    }
    L.sort((a, b) => a[0] - b[0]);
    // who asks for many wants a choice from the whole round, not the middle of it
    const by = n > 60 && L.length > n ? L.length / n : 1,
      out = [];
    for (let j = 0; j < Math.min(n, L.length); j++) out.push(this.tell(L[(j * by) | 0][1], L[(j * by) | 0][0]));
    return out;
  }
  /** What is worth a name between two corners when a pixel is k metres: the larger, the sooner */
  inside(E0, N0, E1, N1, k, n = 80) {
    const L = [],
      least = k * (k > 12 ? 60 : 9);
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i];
      if (p[2] > E0 && p[2] < E1 && p[3] > N0 && p[3] < N1 && (p[4] || 0) > least && (p[5] !== 'D' || k < 90)) L.push([p[4], i]);
    }
    return L.sort((a, b) => b[0] - a[0]).slice(0, n).map(([, i]) => this.tell(i)); // prettier-ignore
  }
  /** Without the borders themselves: the province whose main town is nearest. Bangkok has the ground of its own files */
  province(E, N) {
    if (E > -15000 && E < 22000 && N > -20000 && N < 24000) return ['Bangkok', 'กรุงเทพมหานคร'];
    let best = null,
      near = 1e12;
    for (const p of this.P)
      if (p[5] === 'P') {
        const d = (p[2] - E) ** 2 + (p[3] - N) ** 2;
        if (d < near) ((near = d), (best = p));
      }
    return best && [best[0], best[1]];
  }
  /** { district, province } as [English, Thai] */
  area(E, N) {
    if (this.areas) return this.areas.at(E, N);
    let best = null,
      d = 6000;
    for (const i of this.districts) {
      const p = this.P[i],
        q = Math.hypot(p[2] - E, p[3] - N);
      if (q < d) ((d = q), (best = p));
    }
    return { district: best ? [best[0], (best[1] || '').replace(/^แขวง/, 'แขวง')] : null, province: this.province(E, N) };
  }
}
