# People out of files

**Which figures: open.** The owner wants stylised people. What was tried here with Microsoft Rocketbox is only the test material for the tools below; no figure of it is in git, only one picture (`docs/thailand/shots/humans-rocketbox.jpg`) and the licence, and nothing in the game uses this folder yet.

| File | What |
|---|---|
| `tools/people/rigged.py` | any rigged person (glTF, GLB, FBX) to one small file, and its movements to a second: `python3 tools/people/rigged.py IN OUT.bin '{"tall":1.7,"clips":{"walk":{"take":"Walk","fps":20,"loop":1}}}'` |
| `tools/people/bones.json` | what others call the bones. It prints which it could not name (`unnamed`) and which are lacking (`missing`): add those to the table, or give `names` for one figure |
| `tools/people/trip.py` | checks the glTF reading against the FBX reading |
| `index.js` | reads the files, the face, a pose at a moment, going over from one movement into another, the matrices. No three.js |
| `crowd.js` | many people in one draw. No three.js |
| `shade.js` | light on skin, hair, cloth and eyes; made for photographed figures, will change with the new ones |
| `test.html`, `tools/people/see.sh` | the stage and pictures of it |

The figure stands in metres, y up, faces +z, soles at 0; the hips are bone 0. Names of bones are those of `js/play/hero/rig.js`.

## Many
```js
const T = bake(h, moves, ['walk', 'idle']);          // float picture, RGBA, not smoothed
const C = new Crowd(500);  C.origin = [x, 0, z];     // near whoever looks
C.set(i, x, y, z, turn, row(T, 'walk', t * pace(T, 'walk', 1.3)));   // second row and weight: going over
C.sort(camera, planes, [6, 20, 60]);                 // levels[l].data: 12 numbers a person, levels[l].n
```
The corners: `CROWD_GLSL(4)` near, `CROWD_GLSL(2)` far. `test.js`, `window.many`, shows the whole use. One draw for each level and material.

## What it does not do
- bones that change their size (squash and stretch) keep the size they were bound with
- movements only for the skeleton they were made for; carrying them over to another build is not there
- pictures of a figure are named in the head (`parts`), not converted
- levels are cut for each material alone, so seams between two materials can open at the coarser ones
- people in a crowd throw no shadow yet and have no moving faces
