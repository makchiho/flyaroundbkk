// limestone() of js/shade/limestone.js as a function of JS, for the sketch: a very small translation of just what is used there
const V = (...a) => {
  const f = a.flat();
  return f;
};
export function js(src, { tap, ST }) {
  const b = src.slice(src.indexOf('vec3 limestone('));
  let body = b.slice(b.indexOf('{') + 1, b.lastIndexOf('return c;'));
  const un = (o, a, b) =>
    Array.isArray(a) ? a.map((q, i) => o(q, Array.isArray(b) ? b[i] : b)) : Array.isArray(b) ? b.map((q) => o(a, q)) : o(a, b);
  const F = { add: (a, b) => un((x, y) => x + y, a, b), sub: (a, b) => un((x, y) => x - y, a, b), mul: (a, b) => un((x, y) => x * y, a, b), div: (a, b) => un((x, y) => x / y, a, b), neg: (a) => un((x, y) => x * y, a, -1), mix: (a, b, t) => un((x, y) => x + y, un((x, y) => x * y, a, 1 - t), un((x, y) => x * y, b, t)), smoothstep: ST, clamp: (x, a, b) => Math.min(b, Math.max(a, x)), abs: (a) => (Array.isArray(a) ? a.map(Math.abs) : Math.abs(a)), max: Math.max, min: Math.min, vec2: V, vec3: V,
    limeN: (a, b, k, s, px, o) => { const l = Math.max(Math.log2(px * 512 * s[0]), 0), p = tap(a[0] * s[0] + o, a[1] * s[1] + o, l), q = k > 0.01 ? tap(b[0] * s[0] + o + 0.37, b[1] * s[1] + o + 0.37, l) : p; return p.map((x, i) => x * (1 - k) + q[i] * k); } }; // prettier-ignore
  // ---- a parser for sums ----
  const T = body.replace(/\/\/.*$/gm, '').match(/\d*\.\d+(?:e-?\d+)?|\d+\.?(?:e-?\d+)?|\w+|[-+*/]=|[-+*/(),;=.]/g);
  let i = 0;
  const peek = () => T[i], eat = (t) => { if (T[i] !== t) throw Error(`expected ${t}, got ${T.slice(i - 3, i + 4).join(' ')}`); i++; }; // prettier-ignore
  const sw = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3 };
  const atom = () => {
    let t = T[i++],
      e;
    if (t === '(') (e = sum()), eat(')');
    else if (t === '-') return `F.neg(${post(atom())})`;
    else if (/^[\d.]/.test(t)) e = String(parseFloat(t));
    else if (peek() === '(') { i++; const a = []; while (peek() !== ')') { a.push(sum()); if (peek() === ',') i++; } i++; e = `F.${t}(${a.join(',')})`; } else e = t; // prettier-ignore
    return post(e);
  };
  const post = (e) => { while (peek() === '.') { i++; const s = [...T[i++]].map((c) => sw[c]); e = s.length > 1 ? `[${s.map((k) => `${e}[${k}]`).join(',')}]` : `${e}[${s[0]}]`; } return e; }; // prettier-ignore
  const prod = () => { let e = atom(); while (peek() === '*' || peek() === '/') { const o = T[i++]; e = `F.${o === '*' ? 'mul' : 'div'}(${e},${atom()})`; } return e; }; // prettier-ignore
  const sum = () => { let e = prod(); while (peek() === '+' || peek() === '-') { const o = T[i++]; e = `F.${o === '+' ? 'add' : 'sub'}(${e},${prod()})`; } return e; }; // prettier-ignore
  let out = 'let leaf;';
  while (i < T.length) {
    if (/^(float|vec[234])$/.test(peek())) { i++; do { const n = T[i++]; eat('='); out += `let ${n}=${sum()};`; } while (peek() === ',' && ++i); eat(';'); continue; } // prettier-ignore
    const n = T[i++], o = T[i++], e = sum(); // prettier-ignore
    out += o === '=' ? `${n}=${e};` : `${n}=F.${{ '+=': 'add', '-=': 'sub', '*=': 'mul', '/=': 'div' }[o]}(${n},${e});`;
    eat(';');
  }
  return new Function('F', `return (q,N,px,h,dry,out)=>{${out} out.leaf=leaf; return c;}`)(F);
}
