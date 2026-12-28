// Lists of numbers a shader reads (lamps, light maps, sizes of trees ...) go to the card once and not again until they change. three.js hands every
// one of them over whenever the material changes: eight hundred times a frame in Bangkok, nearly always what the card has already.
// Single numbers, vectors and matrices it compares itself.
//   sparing(renderer)   once a frame: also what has been compiled since
// During one renderer.render() a list may not be written to, except by whoever swaps in another one: it is looked at once a pass.
const met = new WeakSet(),
  LONG = { 5126: 1, 35664: 2, 35665: 3, 35666: 4, 35676: 16 }; // float, vec2, vec3, vec4, mat4
export const stat = { asked: 0, sent: 0 };
export function sparing(renderer) {
  for (const p of renderer.info.programs)
    if (!met.has(p)) {
      met.add(p);
      const was = p.getUniforms;
      // its list of uniforms exists from the first drawing on; before that nobody asks, for asking would wait for the driver
      p.getUniforms = () => {
        const all = was.call(p);
        p.getUniforms = was;
        for (const u of all.seq) if (u.size && LONG[u.type]) spare(u, u.size * LONG[u.type], renderer.info.render);
        return all;
      };
    }
}
const now = new Float32Array(4096);
function spare(u, n, pass) {
  if (n > now.length) return;
  const send = u.setValue,
    wide = LONG[u.type],
    has = new Float32Array(n); // what the card has: zeros at the start
  let from = null,
    at = -1,
    sent = false;
  u.setValue = (gl, v, textures) => {
    stat.asked++;
    if (v === from && pass.frame === at) return;
    from = v;
    at = pass.frame;
    let i = 0; // numbers, plain or typed, or else vectors and matrices
    if (typeof v[0] === 'number') for (const l = Math.min(n, v.length); i < l; i++) now[i] = v[i];
    else for (const l = Math.min(u.size, v.length); i < l * wide; i += wide) v[i / wide].toArray(now, i);
    const m = i;
    if (sent) {
      for (i = 0; i < m && now[i] === has[i];) i++;
      if (i === m) return;
    }
    for (i = 0; i < m; i++) has[i] = now[i];
    sent = true;
    stat.sent++;
    send.call(u, gl, has, textures);
  };
}
