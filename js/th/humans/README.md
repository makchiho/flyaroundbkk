# People out of files

The stylised figures of Grab3D (CC0 1.0, pages looked at on 27 December 2026: grab3d.com/models/characters/man, woman, businessman, nurse, chef, mechanic, farmer-woman, female-athlete, elderly-man, elderly-woman; adults only). Nothing in the game uses this folder yet.

| In `files/` | What | Size |
|---|---|---|
| `st-shirt`, `st-blouse`, `st-office` `.bin`, `.webp`, `-n.webp`, `-m.webp` (masks, 512 px, for both files) | for the player and whoever stands close: 14,000 and 3,000 triangles, pictures 1024 px | 0.7 to 0.8 MB each |
| the same with `-far.bin`, `-512.webp`, `-n-512.webp`, `-256.webp`, `-m-256.webp` | for the crowd: 3,000 with the picture; 700 with a small one of its own (`-256`), a good part of it the face; 150 with the colour in the corners (`colour`, `mask`) | 0.27 to 0.3 MB each, masks counted |
| `-far.bin` once more, `-512.webp`, `-m-512.webp` | for the seven of the crowd, the 3,000 are made anew by `tools/people/phone.py` (after `stylized.py`): a face of 430 to 730 triangles instead of about a hundred, soft normals in it, a picture and mask laid out for them; the normal map `-n-512` does not fit these any more | 0.14 to 0.16 MB, pictures 40 to 70 and 30 KB |
| the same with `-mid.bin` (shirt, blossom, office, blouse) | for the player on phones: only `index`, 6,500 triangles on the corners of the main file, the shoes last; made by tools/people/middle.py | 39 KB each |
| `moves-all-m.bin`, `moves-all-f.bin` | the movements, one file for every figure | 0.45 MB each |
| `moves-player-m.bin`, `moves-player-f.bin` | for the player's first step: `stand`, `stroll`, `walk`, `run`, `sprint` copied unchanged out of the big ones by `tools/people/player.py` (run it again when those change) | 0.06 MB each |

**Notice that has to stay:** the movements were recorded by Microsoft Rocketbox (MIT): `LICENSE.txt` stays beside them and they go into the credits. Only `walkB` and `runB` are Grab3D's.

One movement file fits all because every bone is told against one common pose (arms straight out, palms down, legs straight): `common()` in `rigged.py`. A figure without fingers leaves the fingers out. Soles that would sink are lifted when a pose is taken (`lifts` in `index.js`).
Sensible distances: near file up to about 6 m, far file 3,000 up to 12 m, 700 up to 40 m, 150 beyond (a face is then under 7 of 1080 lines). Which picture belongs to which level of the far file: `pictures` in its head. The two coarse levels are closed skins: do not turn their normals round at the back.

| File | What |
|---|---|
| `tools/people/rigged.py` | any rigged person (glTF, GLB, FBX) to one small file, and its movements to a second: `python3 tools/people/rigged.py IN OUT.bin '{"tall":1.7,"clips":{"walk":{"take":"Walk","fps":20,"loop":1}}}'` |
| `tools/people/bones.json` | what others call the bones. It prints which it could not name (`unnamed`) and which are lacking (`missing`): add those to the table, or give `names` for one figure |
| `tools/people/stylized.py` | a finely sculpted figure to the files above: thins, lays the picture out anew and bakes colour, slope and shine from the original. `{"raw":1}` writes the original for comparing |
| `tools/people/movements.py` | recorded movements to the common pose |
| `tools/people/trip.py` | checks the glTF reading against the FBX reading |
| `index.js` | reads the files, the face, a pose at a moment, going over from one movement into another, the matrices. No three.js |
| `crowd.js` | many people in one draw. No three.js |
| `looks.js`, `skeleton.js` | colours; the people for the hero's own code |
| `shade.js` | `STYLED`: the light on these figures. `human()` was for photographed ones |
| `test.html`, `tools/people/see.sh` | the stage and pictures of it |

The figure stands in metres, y up, faces +z, soles at 0; the hips are bone 0. Names of bones are those of `js/play/hero/rig.js`.

## Who
| name | from | hints for stylized.py | colours that can change |
|---|---|---|---|
| st-office | businessman | | hair, skin, top, trousers |
| st-shaved | man | `"cover":[[0.094,0.871,-0.137,0.036]]` (a label on his pocket), `"seam":1` (clean edges of the jacket when it gets another colour), `"shave":1`: without his beard | hair, skin, top, trousers |
| st-shirt | man | `cover` and `seam` as st-shaved, and `"shirt":"plain"`: jacket made into an open short-sleeved shirt | hair, skin, top, trousers |
| st-blossom | man | as st-shaved and `"shirt":"pattern"`: the same with small blossoms | hair, skin, top, trousers |
| st-blouse | woman | `"tall":1.68,"sex":"f","shirt":"blouse"`: her blazer made into a light blouse with short sleeves | hair, skin, blouse, trousers |
| st-uncle | mechanic | `"tall":1.71,"uncle":1,"grey":1`: apron, straps and shirt made into one light shirt over the trousers, grey hair, milder brows; no finger bones | hair, skin, shirt, trousers |
| st-elder | elderly-man | `"tall":1.66,"grey":1,"cuff":1,"cap":[1.598,3.7],"lens":[[-0.057,1.503,0.038],[0.057,1.503,0.038]],"q":64`: white hair, a cap that is not hair, the blind white glass of his spectacles made dark | hair, skin, cardigan, trousers |
| st-granny | elderly-woman | `"tall":1.54,"sex":"f","grey":1,"q":60,"clear":[1.405,1.47,0.05]` (the glass on her hair clear) | hair, skin, cardigan, trousers |
| st-nurse | nurse | `"one":1` (tunic and trousers of one colour) | hair, skin, the suit (as trousers), sleeves (as top) |
| st-athlete | female-athlete | | hair, skin, top, trousers |
| st-chef, st-mechanic | chef, mechanic | `"keep":1`, chef `"hat":1` | hair, skin |
| st-field | farmer-woman | `"hat":1,"keep":1,"braid":[0.05,1.02]` | hair, skin |

Heights: man 1.78, woman 1.68, office 1.74, nurse 1.64, chef 1.72 with his hat, mechanic 1.71, field 1.62, athlete 1.67 m; women need `"sex":"f"`.

Fingers: the files of man and woman have bones for them; stylized.py finds the fingers of the others by itself (`fingers()`) and gives them the same 15 bones a hand. The mechanic has none, his fingers are grown together. Eyes and lids have no bones in any of them.

`sprint` is a recorded fast run (5.6 m/s on the man, 4.8 on the woman); `run` is a jog of 3 m/s.

## Sitting
`sit` upright, hands on the thighs; `sit2` bent forward, hands near the knees. sample() lays the hands on each figure's own legs, measured once, and lets everybody sit at 0.47 m (`SEAT`; another height for one figure: `h.seat = 0.42` before the first sample or bake); the knees make up for it. In `sitdown` and `standup` hands may still sink into a leg.

## Feet
`ground(h, moves, clip)` measures each clip once on each figure: the foot that carries stands on the floor, the other is lifted by the knee where it would go through, and `speed` is the metres a second at which the soles do not slide. `pace()` and `pictures()` use it, not the `stride` in the file, which is up to a tenth too long.

## Bare feet
st-blouse, st-shirt and st-blossom have feet for the temples: `barefoot(h, level)` gives a second list of triangles for the same corners (shoes out, feet in, the man's trousers cut clean at the hem). Set it as the index and draw all of it; the usual `index` still wears shoes. Colour and light come from the figure's own skin, so nothing else changes. Turn painted socks off with it. Far file: only the 3,000; the two coarse levels keep their shoes (`undefined`). In `test.html` a name with `!` is barefoot. Made by `"bare":[length, half the ankle, hem, how much higher a metre further forward]`: man `[0.258,0.032,0.122,0.2]`, woman `[0.236,0.0325,0.168,null]`.

## Going over between levels
Everybody has 13 numbers (`STRIDE`). The thirteenth, `iD`, says how much is shown: `FADE_GLSL` and `if (away(vD)) discard;`. sort() draws people in the last tenth before a step twice, each time with the dots the other lacks (`soft`, 0 turns it off), and thins them out before the last step. Own coming and going: the last argument of set(), 0..1; the one that takes its place gets the same number below 0.

## Shadows of a crowd
After sort(): `crowd.shadows(camera, planes, 15, 60)` fills `crowd.cast` (draw them from the sun with the 150 triangles and `CROWD_GLSL(2)`) and `crowd.spots` (one draw of flat squares with SPOT_VERT and SPOT_FRAG). Both ways are shown in test.js.

## Colours
`looks.js`: palettes for hair (nearly black), skin (light to dark brown), tops and trousers; `looks(random)` gives one person's four. A colour replaces the mean of its region (`tones` in the file), so folds, strands and blush stay. Near: uniforms `uHair`, `uSkin`, `uTop`, `uLegs` (`light(colour)`, 1). Crowd: the last argument of `set()`; -1 leaves a region as painted.

## For the hero
`skeleton.js`: `new Skeleton(bones(h), h.tall)` and `figure.clip(...pictures(h, moves, 'walk'))` with `js/play/hero/bones.js`. `node tools/people/agree.mjs [folder]` takes poses both ways and compares every joint: 0.1 mm at most.

## Many
```js
const T = bake(h, moves, ['walk', 'idle']);          // float picture, RGBA, not smoothed
const C = new Crowd(500);  C.origin = [x, 0, z];     // near whoever looks
C.set(i, x, y, z, turn, row(T, 'walk', t * pace(T, 'walk', 1.3)));   // second row and weight: going over
C.sort(camera, planes, [12, 40, 150]);                 // levels[l].data: 12 numbers a person, levels[l].n
```
The corners: `CROWD_GLSL(4)` near, `CROWD_GLSL(2)` far. `test.js`, `window.many`, shows the whole use. One draw for each level and material.

## What it does not do
- bones that change their size (squash and stretch) keep the size they were bound with
- faces stand still: these figures have no shapes and no bones for eyes or mouth
- masks are found by colour and bone, so a shirt under a jacket, shoes and ties keep their colour; a suit has its jacket and trousers of one colour and wants the same colour for both
- speed on a real graphics card has not been measured by anybody
- levels are cut for each material alone, so seams between two materials can open at the coarser ones
- people in a crowd throw no shadow yet and have no moving faces
