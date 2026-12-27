// Packs numbers as the browser packs files, for js/doze.js and its worker
const through = async (u, stream) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(stream)).arrayBuffer());
// the first byte of every number, then every second one, ...: like stands next to like, which packs far better
export function comb(u, wide) {
  const n = u.length / wide,
    o = new Uint8Array(u.length);
  for (let j = 0, at = 0; j < wide; j++) for (let i = j; at < (j + 1) * n; i += wide) o[at++] = u[i];
  return o;
}
export function uncomb(u, wide) {
  const n = u.length / wide,
    o = new Uint8Array(u.length);
  for (let j = 0, at = 0; j < wide; j++) for (let i = j; at < (j + 1) * n; i += wide) o[i] = u[at++];
  return o;
}
/** bytes of rows `wide` bytes long -> packed */
export const shut = (u, wide) => through(comb(u, wide), new CompressionStream('deflate-raw'));
export const open = async (u, wide) => uncomb(await through(u, new DecompressionStream('deflate-raw')), wide);
