# Trees

## How it hangs together
| file | does |
| --- | --- |
| `js/species.js` | the 30 kinds (32 at most): height, width, colours; `pack()`; which kind stands where in a town |
| `js/tree/skeleton.js` | growth: the wood grows toward points strewn through the crown, thickness from what each limb carries |
| `js/tree/broadleaf.js`, `kinds.js` | a branching tree from a short description: trunk, swollen foot, limbs, hanging roots, stilts, leaf cards |
| `js/tree/special.js`, `model.js` | what does not branch like that: palms, banana, bamboo, mast tree, frangipani, shrub, casuarina, pine |
| `js/tree/mesh.js` | tubes and cards into triangles, three weights (arm's length, near, middle), light inside the crown |
| `js/grow.js` | the worker that does all of it, one kind at a time when first asked for (`need()`) |
| `js/trees.js` | who shows which weight; the pictures of every kind for further out |
| `js/shade/tree.js` | all shaders; `js/shade/land-forest.js` derives the far crowns from `TREE_VS` by replacing strings: change both together |
| `js/land/woods.js` | what grows where in the country. The shares are repeated in `land-forest.js`: change both |
| `tools/leaves.py`, `tools/bark.py` | draw `js/tree/leaves.webp` and `bark.webp`; nothing in them is a photograph |

A lighter weight takes over twig by twig: the next is wholly there before the last one goes. No dots.

`js/play/cells.js` has the radius of every trunk (`TRUNK`, by kind): a new kind needs a number there.

## Looking and measuring
- `node tools/dev/trees/stage.cjs &`, then `tools/dev/trees/see.sh NAME "{set:[[x,z,height,'rain',yaw]],from:[-22,20],pit:18,h:16}"`: trees set by hand on a field, about 25 s a picture. Restart it after changes outside `js/shade/`.
- `node tools/dev/ground/glsl.mjs`: do the shaders compile, 2 s.
- `node tools/dev/trees/windows.mjs DIR && SHADERS=DIR tools/windows-shaders/run.sh`: the same with the compiler of Windows. It needs a display that asks for no key (`Xvfb :97 -ac`, `DISPLAY=:97`): under `xvfb-run` it stops without a word. Read the lines it prints, not only the exit code of a pipe. Slowest at the last count: 0.9 s, limit 3 s.

## Open
- Triangles, driving 100 km/h beside Lumphini, average a frame: trees in the main picture 104 k (87 k before, +19 %; the brief allows +15 %). `tools/test/tris.mjs --all` names the weights: `tree arm`, `tree near`, `tree mid`. Only one tree at a time stands at arm's length.
- What grows low (knee high) is one plant everywhere: to be shared out with the ground: villages, town plots, hill forest, beach edge.
- From 1.3 m the mango shows a hard edge where a limb leaves the trunk: look at the collars (`way` in `js/tree/mesh.js`).
- Slopes in the near shader are taken from `vC`, the way from the eye, because `vP` is too coarse far from the middle of the scene; not yet looked at 40 km out.
- Rain in the forest: far trunks go pale while crowns stay nearly black.
- Forest from the air: crowns too alike in size and colour, and the farthest are flattened (`wd` in `land-forest.js`).
- Every kind has been looked at alone by day except jungle2. The foot of the fig is too plain a cone. On phones the model at arm's length is grown lighter (`lighten` in `js/tree/mesh.js`): 10 to 16 thousand triangles, the banyan 21; not seen on a phone. Computers on the light level have no such model at all.
- The Windows compile time was measured before the last colour lines in `js/shade/tree.js`.
- Not done: phones, night, wind looked at in motion, rubber rows from inside, credits on the page, postcards, Rama I Road beside the live city.
