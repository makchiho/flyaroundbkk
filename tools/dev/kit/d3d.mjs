// What the shader compiler of Direct3D refuses, or warns of just before it does, and no other compiler says a word about: found in the tree that
// `glslangValidator -i` prints. For tools/test/shaders.mjs. No Direct3D is asked here: these are its known rules, not its answer.
//   gradient   a slope over the screen (dFdx, fwidth, texture() that picks its own mip level) within a loop, directly or in a function called
//              there: X3570, and an error (X3511) as soon as the loop cannot be unrolled. textureLod() and textureGrad() are fine
//   out        an `out` parameter, or a value to be returned, that some way through a function leaves unset: X3507, X4000
//   switch     a case that falls through into the next one after doing something: X3533
const all = function* (n) {
  yield n;
  for (const k of n.kids) yield* all(k);
};
const tree = (text) => {
  const top = { t: '', line: 0, kids: [] },
    stack = [[-1, top]];
  for (const row of text.split('\n')) {
    const m = /^\d+:(\d+|\?)( +)(.*)$/.exec(row);
    if (!m) continue;
    const deep = m[2].length - (m[1] === '?'), // a line without a number is printed one place further in
      n = { t: m[3], line: +m[1] || 0, kids: [] };
    while (stack.at(-1)[0] >= deep) stack.pop();
    stack.at(-1)[1].kids.push(n);
    stack.push([deep, n]);
  }
  // the two halves of a switch are printed beside it, not in it: the body becomes its only child, the condition stays before it
  for (const n of all(top))
    n.kids = n.kids.flatMap((k, i) => {
      if (k.t === 'switch') k.kids = n.kids[i + 2].kids;
      return k.t === 'body' && n.kids[i - 2]?.t === 'switch' ? [] : [k];
    });
  return top;
};
const SLOPE = /^(texture|textureOffset|textureProj|textureProjOffset|dPdx|dPdy|fwidth) \(/,
  CALL = /^Function Call: (.*?;?\S*) \(/,
  NAME = /^'(.*?)' \(/,
  WRITES =
    /^(move second child to first child|(add|subtract|multiply|divide|vector scale|matrix mult|vector times matrix|matrix scale|mod|and|or|exclusive or).* second child into first child|(Pre|Post)-(In|De)crement)/;
const lineOf = (n) => {
  for (const k of all(n)) if (k.line) return k.line;
  return 0;
};
/** kind: 'vert' (no slopes there) or 'frag'; text: what glslangValidator -i printed; -> [{ rule, line, what }] */
export function faults(kind, text) {
  const top = tree(text),
    found = [],
    F = new Map();
  for (const n of all(top)) {
    const m = /^Function Definition: (\S+) \( global (.*)\)$/.exec(n.t);
    if (m) F.set(m[1], { n, back: m[2], calls: new Set(), slope: false });
  }
  for (const f of F.values())
    for (const n of all(f.n)) {
      if (SLOPE.test(n.t)) f.slope = true;
      const c = CALL.exec(n.t);
      if (c) f.calls.add(c[1]);
    }
  for (let more = true; more;) {
    more = false;
    for (const f of F.values()) if (!f.slope && [...f.calls].some((c) => F.get(c)?.slope)) f.slope = more = true;
  }
  const short = (name) => name.split('(')[0];
  // ---- slopes in loops ----
  for (const [name, f] of kind === 'frag' ? F : [])
    for (const n of all(f.n)) {
      if (!/^Loop with/.test(n.t)) continue;
      const bad = [...all(n)].find((k) => SLOPE.test(k.t) || F.get(CALL.exec(k.t)?.[1])?.slope);
      if (bad)
        found.push({
          rule: 'gradient',
          line: lineOf(bad),
          what: `${short(CALL.exec(bad.t)?.[1] ?? bad.t.split(' ')[0])}() in a loop of ${short(name)}()`,
        });
    }
  // ---- what is not set on every way ----
  // which parts of a variable a write reaches: 'x', or 'x.0' for one component
  const target = (n) => {
    const m = NAME.exec(n.t);
    if (m) return [m[1]];
    if (/^direct index /.test(n.t) && NAME.test(n.kids[0].t))
      return [`${NAME.exec(n.kids[0].t)[1]}.${parseInt(n.kids[1].kids[0]?.t)}`];
    if (/^vector swizzle/.test(n.t) && NAME.test(n.kids[0].t))
      return [...all(n.kids[1])]
        .filter((k) => /^\d+ \(const int\)/.test(k.t))
        .map((k) => `${NAME.exec(n.kids[0].t)[1]}.${parseInt(k.t)}`);
    // one element of an array or field of a struct: counted as the whole, no way to know
    for (const k of all(n)) if (NAME.test(k.t)) return [NAME.exec(k.t)[1]];
    return [];
  };
  // -> what is set after n, or null when no way leads on from here. ends: called with what is set at each return
  const walk = (n, set, ends) => {
    if (!set) return null;
    const t = n.t;
    if (/^Test condition and select/.test(t)) {
      set = walk(n.kids[1], set, ends);
      const at = (w) => n.kids.findIndex((k) => k.t === w),
        yes = at('true case'),
        no = at('false case'),
        a = yes < 0 ? set : walk(n.kids[yes + 1], set, ends),
        b = no < 0 ? set : walk(n.kids[no + 1], set, ends);
      return !a ? b : !b ? a : new Set([...a].filter((x) => b.has(x)));
    }
    if (/^Loop with/.test(t)) {
      // a loop that counts runs at least once; of any other nobody knows
      const at = n.kids.findIndex((k) => k.t === 'Loop Body'),
        s = at < 0 ? set : walk(n.kids[at + 1], set, ends);
      return s && (/not tested first/.test(t) || n.kids.some((k) => k.t === 'Loop Terminal Expression')) ? s : set;
    }
    if (t === 'switch') {
      const parts = n.kids.at(-1).kids,
        out = [];
      let cur = null,
        other = false;
      for (const k of parts) {
        if (/^(case|default):/.test(k.t)) ((cur = set), (other ||= /^default/.test(k.t)));
        else if (cur) {
          const s = walk({ ...k, t: 'Sequence', kids: k.kids.filter((q) => q.t !== 'Branch: Break') }, cur, ends);
          if (s) out.push(s);
          cur = s;
        }
      }
      if (!other) out.push(set);
      return out.length ? new Set([...out[0]].filter((x) => out.every((s) => s.has(x)))) : null;
    }
    if (/^Branch: Return/.test(t)) {
      for (const k of n.kids) set = walk(k, set, ends);
      ends(set, n);
      return null;
    }
    if (/^Branch: /.test(t)) return null; // break, continue, discard
    for (const k of n.kids) set = walk(k, set, ends);
    if (!set) return null;
    if (WRITES.test(t)) return new Set([...set, ...target(n.kids[0])]);
    const c = CALL.exec(t);
    if (c) {
      const P = F.get(c[1])?.n.kids[0].kids ?? [];
      set = new Set(set);
      P.forEach((p, i) => / (in ?)?out /.test(p.t) && n.kids[i] && target(n.kids[i]).forEach((x) => set.add(x)));
    }
    return set;
  };
  for (const [name, f] of F) {
    const outs = f.n.kids[0].kids.filter((p) => /\( out /.test(p.t)).map((p) => [NAME.exec(p.t)[1], +(/(\d)-component vector/.exec(p.t)?.[1] ?? 1)]), // prettier-ignore
      unset = new Set(),
      ends = (set, n) => {
        for (const [o, size] of outs)
          if (!set.has(o) && !(size > 1 && Array.from({ length: size }, (_, i) => `${o}.${i}`).every((x) => set.has(x)))) {
            unset.add(o);
            where ??= lineOf(n);
          }
      };
    let where = null;
    const body = f.n.kids[1];
    if (!body) continue;
    const last = walk(body, new Set(), ends);
    if (last) ends(last, f.n);
    if (unset.size)
      found.push({ rule: 'out', line: where, what: `${short(name)}() does not always set ${[...unset].join(', ')}` });
    if (last && f.back !== 'void')
      found.push({ rule: 'out', line: lineOf(f.n), what: `${short(name)}() has a way without a return` });
  }
  // ---- cases that run on into the next ----
  for (const n of all(top))
    if (n.t === 'switch') {
      const L = n.kids.at(-1).kids;
      L.forEach((k, i) => {
        if (k.t === 'Sequence' && k.kids.length && L[i + 1] && ![...all(k)].some((q) => /^Branch: /.test(q.t)))
          found.push({ rule: 'switch', line: lineOf(k), what: 'a case without a break' });
      });
    }
  return found;
}
