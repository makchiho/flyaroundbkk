# People out of files

The stylised figures of Grab3D (CC0 1.0, pages looked at on 27 December 2026: grab3d.com/models/characters/man, woman, hoodie-teen). Nothing in the game uses this folder yet.

| In `files/` | What | Size |
|---|---|---|
| `st-man`, `st-woman`, `st-hoodie` `.bin`, `.webp`, `-n.webp` | for the player and whoever stands close: 14,000 and 3,000 triangles, pictures 1024 px | about 0.7 MB each |
| the same with `-far.bin`, `-512.webp`, `-n-512.webp` | for the crowd: 3,000 with the picture, 700 and 150 with the colour in the corners (`colour`), no picture | about 0.25 MB each |
| `moves-all-m.bin`, `moves-all-f.bin` | the movements, one file for every figure | 0.45 MB each |

**Notice that has to stay:** the movements were recorded by Microsoft Rocketbox (MIT): `LICENSE.txt` stays beside them and they go into the credits. Only `walkB` and `runB` are Grab3D's.

One movement file fits all because every bone is told against one common pose (arms straight out, palms down, legs straight): `common()` in `rigged.py`. A figure without fingers leaves the fingers out. Soles that would sink are lifted when a pose is taken (`lifts` in `index.js`).
Sensible distances: near file up to about 6 m, far file 3,000 up to 14 m, 700 up to 45 m, 150 beyond. The two coarse levels are closed skins: do not turn their normals round at the back.

| File | What |
|---|---|
| `tools/people/rigged.py` | any rigged person (glTF, GLB, FBX) to one small file, and its movements to a second: `python3 tools/people/rigged.py IN OUT.bin '{"tall":1.7,"clips":{"walk":{"take":"Walk","fps":20,"loop":1}}}'` |
| `tools/people/bones.json` | what others call the bones. It prints which it could not name (`unnamed`) and which are lacking (`missing`): add those to the table, or give `names` for one figure |
| `tools/people/stylized.py` | a finely sculpted figure to the files above: thins, lays the picture out anew and bakes colour, slope and shine from the original. `{"raw":1}` writes the original for comparing |
| `tools/people/movements.py` | recorded movements to the common pose |
| `tools/people/trip.py` | checks the glTF reading against the FBX reading |
| `index.js` | reads the files, the face, a pose at a moment, going over from one movement into another, the matrices. No three.js |
| `crowd.js` | many people in one draw. No three.js |
| `shade.js` | `STYLED`: the light on these figures. `human()` was for photographed ones |
| `test.html`, `tools/people/see.sh` | the stage and pictures of it |

The figure stands in metres, y up, faces +z, soles at 0; the hips are bone 0. Names of bones are those of `js/play/hero/rig.js`.

## Many
```js
const T = bake(h, moves, ['walk', 'idle']);          // float picture, RGBA, not smoothed
const C = new Crowd(500);  C.origin = [x, 0, z];     // near whoever looks
C.set(i, x, y, z, turn, row(T, 'walk', t * pace(T, 'walk', 1.3)));   // second row and weight: going over
C.sort(camera, planes, [14, 45, 150]);                 // levels[l].data: 12 numbers a person, levels[l].n
```
The corners: `CROWD_GLSL(4)` near, `CROWD_GLSL(2)` far. `test.js`, `window.many`, shows the whole use. One draw for each level and material.

## What it does not do
- bones that change their size (squash and stretch) keep the size they were bound with
- faces stand still: these figures have no shapes and no bones for eyes or mouth
- hair, skin and clothes cannot be recoloured yet: masks are the next step
- levels are cut for each material alone, so seams between two materials can open at the coarser ones
- people in a crowd throw no shadow yet and have no moving faces
