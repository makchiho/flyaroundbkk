// The fields of js/land/fields.js once more, for Bangkok's own ground: the same hashes, the same lines, so that the parcels run on where
// the country ends and Bangkok's flat begins. Drawn only, not raised. Change field() there and Parcel here together: tools/dev/ground/parcels.cjs compares them
export const PARCEL_GLSL = `
float hashI(int i, int j, int k) {
  uint h = uint(i) * 374761393u ^ uint(j) * 668265263u ^ uint(k) * 1274126177u;
  h = (h ^ (h >> 13)) * 1103515245u;
  h = (h ^ (h >> 16)) * 1540483477u;
  return float(h ^ (h >> 15)) / 4294967296.;
}
float noiseI(vec2 p, int k) {
  ivec2 i = ivec2(floor(p));
  vec2 u = p - floor(p);
  u = u * u * (3. - 2. * u);
  return mix(mix(hashI(i.x, i.y, k), hashI(i.x + 1, i.y, k), u.x), mix(hashI(i.x, i.y + 1, k), hashI(i.x + 1, i.y + 1, k), u.x), u.y) * 2. - 1.;
}
vec2 blockAt(int i, int j) { return (vec2(float(i), float(j)) + .5 + (vec2(hashI(i, j, 11), hashI(i, j, 12)) - .5) * .72) * 420.; }
struct Parcel { vec2 mid; float seed; float edge; float lane; float turn; float across; };
float cutI(int c, int r, int b) { return float(c) + (hashI(c, r, b) - .5) * .5; }
Parcel parcel(vec2 p) {  // east, north in metres of the country
  vec2 q = p + vec2(noiseI(p / 37., 21), noiseI(p / 37., 22)) * 2.2 + vec2(noiseI(p / 210., 23), noiseI(p / 210., 24)) * 14., b = vec2(0.);
  ivec2 I = ivec2(floor(q / 420.)), B = I;
  float d1 = 1e12, lane = 1e9;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 m = blockAt(I.x + i, I.y + j), d = q - m;
    if (dot(d, d) < d1) { d1 = dot(d, d); B = I + ivec2(i, j); b = m; }
  }
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    if (I + ivec2(i, j) == B) continue;
    vec2 d = blockAt(I.x + i, I.y + j) - b;
    float l = length(d);
    lane = min(lane, l * .5 - dot(q - b, d) / l);
  }
  float turn = noiseI(b / 5200., 31) * 1.9 + (hashI(B.x, B.y, 13) - .5) * .3, c = cos(turn), s = sin(turn);
  float u = (q.x - b.x) * c + (q.y - b.y) * s, v = (q.y - b.y) * c - (q.x - b.x) * s;
  float deep = 24. + 20. * hashI(B.x, B.y, 14), wide = (noiseI(b / 9000., 32) > .1 ? 95. : 38.) * (.8 + .5 * hashI(B.x, B.y, 15));
  int r = int(floor(v / deep));
  float fv = v - float(r) * deep, o = hashI(B.x, r, 16), k = u / wide + o;
  int z = B.x * 7 + B.y, n = int(floor(k));
  if (k < cutI(n, r, z)) n--;
  else if (k >= cutI(n + 1, r, z)) n++;
  float e0 = cutI(n, r, z), e1 = cutI(n + 1, r, z), mu = ((e0 + e1) * .5 - o) * wide, mv = (float(r) + .5) * deep;
  return Parcel(b + vec2(mu * c - mv * s, mu * s + mv * c), hashI(n + B.x * 5, r + B.y * 9, 18), min(min(min(fv, deep - fv), min((k - e0) * wide, (e1 - k) * wide)), lane), lane, turn, v);
}
`;
