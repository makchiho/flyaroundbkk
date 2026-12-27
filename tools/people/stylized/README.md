# Stylized people (Grab3D, CC0 1.0)

First look: docs/thailand/shots/stylized-first.jpg. Page of a model: https://grab3d.com/models/characters/NAME/ (lists of names: that address, /page/2/, /page/3/),
file with skeleton, `walk` and `run`: https://grab3d.com/dl/NAME-rigged/NAME-rigged.glb. No login; each page states CC0-1.0. Fetch slowly, a few at a time.

- One mesh, one material, colour + normal + roughness 2048 px, about 300,000 triangles and 13 to 16 MB: must be thinned.
- One skeleton for all: Hips, Spine02, Spine01, Spine, neck, Head, headfront, Left/Right Shoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot, ToeBase; `man` and `woman` have fingers too.
- Plain thinning to 15,000 (`thin.mjs`) keeps the shape well but tears the picture: dark specks where the islands of the uv layout are crossed.
  So: thin, lay out new uv, bake colour and normal from the original on to it.
- `index.html` + `shot.cjs` stand them up walking; set metalness 0, neutral tone mapping.
