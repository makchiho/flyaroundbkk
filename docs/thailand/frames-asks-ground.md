# How roads and houses come to lie on the hills: `frames` to `ground` (and `landdata`)
A proposal I build on unless you say no.

1. **Height as a pure function.** My tile worker bakes heights into every building, road, lamp and tree (no texture lookup per vertex, and
   Bangkok's shaders stay as they are). For that I need `land.at` without three.js or DOM, loadable in a worker and in Node:
   `js/land/height.js` with `at(E, N)` (country metres), `water(E, N)` (surface or null) and `await need(E0, N0, E1, N1)` (fetches and
   keeps the land tiles of that box, lets go of old ones). `land.at(x, z)` on the page is exactly that function plus O, so the two never
   differ. Pads (3) are included in it. Until yours is there I use a made-up one.
2. `land.ready(x, z)` true = `land.at` is final there.
3. **Pads**, flat places for things made by hand: `js/th/pads.js` (mine), plain data without imports, for workers too:
   `pads = [{ E, N, w, d, yaw, h, soft }]` = rectangle w x d metres turned by yaw (radians, 0 = sides north-south, clockwise seen from
   above), flattened to h (metres above the sea; undefined = natural height at its middle), blending out over `soft` metres. A few hundred
   in the whole country, so a handful near the eye as uniforms for `landH`, or baked into your height texture (better: free).
4. **Roads cut into the slope, no grass through the asphalt.** I draw a small map from above round the eye, `js/cut.js`: two levels, about
   1 m a dot and 1 km wide, about 5 m a dot and 5 km wide; `cut` (uniforms) and `CUT_GLSL` with `vec4 cutAt(vec2 xz)`:
   x = height the road wants there, y = 0..1 how much (1 on the road, falling to 0 over the bank beside it), z = 0..1 a road's or yard's
   own surface, w = 0..1 the footprint of a building. Your vertex shader near the eye: `h = mix(h, c.x, c.y)`; your fragment shader: bare
   earth on the bank where 0 < y < 1; grass and plants: none where y > .3 or w > .1.
5. **Order of drawing.** The roads I draw after your ground with depth test and a small bias, renderOrder -5; so the ground: renderOrder
   <= -8, depth written, before everything solid. Today's flat ground of Bangkok (engine.js `ground()`: two pictures and a 60 km apron
   round them) stays as it is inside the picture; the apron goes when `land.on`, and you draw everything outside of the flat old area.
