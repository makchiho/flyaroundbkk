// What swims is seen from above through the surface: it is drawn on the surface, where the light that comes from it breaks through, fainter and
// more in the colour of the water the longer its way was. Under water it is simply where it is. e: from the eye, lev: the surface from the eye
export const THROUGH = `
vec3 through(vec3 e, float lev, out float way) {
  way = 0.;
  if (lev > -.02 || e.y > lev) return e;
  vec3 q = vec3(e.x, lev + (e.y - lev) * .76, e.z); // refraction lifts the bottom
  float t = lev / q.y;
  way = length(q) * (1. - t);
  return q * t * (1. - (.004 + .02 * exp(-way * .5)) / max(length(q * t), .5));
}`;
// how much of it is left after `way` metres of water, and what colour the water gives
export const DEEP = `
bool sunk(float way, float clear, inout vec3 c) {
  float k = exp(-way * clear);
  vec3 sea = mix(vec3(.03, .10, .09), vec3(.02, .16, .20), smoothstep(.9, .2, clear)) * (uSkyCol + uSunCol * max(uSun.y, 0.) * .4);
  c = mix(sea, c * exp(-way * vec3(.30, .07, .05) * (.6 + clear)), k);
  return k < .02 || ign() > k * 1.1;
}`;
