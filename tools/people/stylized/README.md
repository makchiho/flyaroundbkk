# Stylized people (Grab3D, CC0 1.0)

First look: docs/thailand/shots/stylized-first.jpg. Page of a model: https://grab3d.com/models/characters/NAME/ (lists of names: that address, /page/2/, /page/3/),
file with skeleton, `walk` and `run`: https://grab3d.com/dl/NAME-rigged/NAME-rigged.glb. No login; each page states CC0-1.0. Fetch slowly, a few at a time.

- One mesh, one material, colour + normal + roughness 2048 px, about 300,000 triangles and 13 to 16 MB: must be thinned.
- One set of bone NAMES, not one skeleton: lengths differ (lower leg 0.85 to 1, forearm 0.8 to 1.04 of `man-in-t-shirt`) and so does the rest pose
  (Head turned by 62 to 68 degrees between figures; `man` and `woman`, 54 bones, by up to 178 degrees at the shoulders). Movements must be carried over. Names: Hips, Spine02, Spine01, Spine, neck, Head, headfront, Left/Right Shoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot, ToeBase; `man` and `woman` have fingers too.
- Plain thinning to 15,000 (`thin.mjs`) keeps the shape well but tears the picture: dark specks where the islands of the uv layout are crossed.
  So: thin, lay out new uv, bake colour and normal from the original on to it.
- `index.html` + `shot.cjs` stand them up walking; set metalness 0, neutral tone mapping.
- Not all are drawn alike: `man-in-t-shirt` and `fisherman` look more real than `man`, `woman`, `hoodie-teen`, `teen-character`, `woman-in-sweater`, `elderly-woman`. About 30 of the 101 wear everyday or working clothes.
- Adults only, as player and as passers-by: not `hoodie-teen`, `teen-character`, `teen-girl`, `child`, `baby-character` nor the kids among the villagers (the first picture still shows two of them).
