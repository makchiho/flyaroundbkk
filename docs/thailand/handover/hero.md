# hero: the person you play

Folder `js/play/hero/`, API and agreements in `js/play/hero/SEAMS.md`. One skinned body made in code (no files are loaded), dressed from a
wardrobe, moved by code alone. The game already uses it: `js/play/index.js` imports `./hero/index.js` and lets it take the place of the passer-by.

## What stands and where
- `index.js` the API: look, place, pose, sit, extra, points, on('step'), getting in and out. Bodies come from a worker (`work.js`), eight are kept.
- `rig.js` bones, resting places, weights; `pose.js` rotations to matrices, `Frame`, `skinned()` for Node; `maths.js`, `shapes.js` distance shapes.
- `form.js` the solid of the trunk and limbs; `face.js` the solid of head and ears, strips round lids and lips, `FACE` = numbers of a face.
- `mesh.js` surface nets (`net`, `lines` with uneven steps), cut, mirror; `chart.js` flat coordinates with seams.
- `build.js` `make(look, detail, own)`: everything together -> typed arrays. detail 1 near, 0.5 friends, 0.35 and 0.2 passers-by (js/th/folk uses it).
- `garments.js` cuts, `cloth.js` tailor -> hold -> follow -> drape -> follow -> takeBack, `falls.js` the three poses the cloth is dropped in (standing,
  arms raised, sitting). The differences are kept per corner as foldA and foldB, so folds change with the pose at no cost.
- `shoes.js`, `gear.js` (hats, bags, helmet, glasses, life jacket), `hair.js` (a close cap, locks over it, chains of soft bones, lashes).
- `wardrobe.js` OUTFITS, CHOICES, random(), cut() (shape), paint() (colours), pack/unpack in 16 bytes; `wire.js` a pose in 9 bytes.
- `motion.js` `Mover.step()`: legs, balance, blending; `gait.js` the stride; `acts.js` gestures; `modes.js` air, swim, climb, sit, ride, down;
  `limbs.js` chains and grips; `soft.js` hair, straps and hems that lag behind.
- `shade.js` GLSL for skin with eyes, cloth, hair; `draw.js` materials, bones in a texture, a shadow map of its own, shadow on the ground and walls;
  `picture.js` little pictures for the menu.

## How to look at it
Node, no browser (pictures go to `$HOME/thai/shots`, set THAI for another place):
- `node tools/test/hero.mjs [-v]` feet that slide, joints past their limits, arms through the trunk, in 47 ways of moving; packing. A minute.
- `node tools/dev/hero/lit.mjs hero-x 3 1 "[{yaw:.4,at:[0,1.605,0],size:.32,w:420,h:520}]" day market` portraits with the real shading written out
  in plain numbers. The best tool here for the face. **It is a copy of the formulas of shade.js: change both.** size = metres high in the picture.
- `node tools/dev/hero/fits.mjs hero-x 1 all day market` outfits front and back; ids of OUTFITS, a number for random(seed), or `"{...}"`. `head`
  for heads, or a list of views as above (N=2 pictures across).
- `node tools/dev/hero/strip.mjs hero-x "{n:8,T:1.1,f:t=>({v:[0,0,-1.4]})}"` eight phases of a movement (NEW=1 makes the body again; do this once
  before `ride.mjs`, which reads the same body). `sh tools/dev/hero/acts.sh` gestures, roll, jump, climb, swim. `ride.mjs` all kinds of seats.
- `count.mjs`, `time.mjs`, `hairs.mjs`, `whole.mjs`, `lids.mjs`, `drape.mjs`, `slip.mjs`: one line of help at the head of each.
Browser: `node $S/tools/page.js hero $S/shots/hero-a.png js/play/hero/test.html --w 480 --h 600 --n 4 --max 300 "await shot({yaw:20})"
"await shot({at:[0,1.6,0],size:.36,yaw:25,look:[1.5,1.6,3]})" "await shot({v:1.4,t:1.6,yaw:60})"`. `shot({ wear, state, t, v, face, at, size, yaw,
pit, h, fov, n, wet, look })` is explained in test.js; it goes through the real index.js and logs milliseconds per pose.

## What has really been seen, and what never
Seen in Node pictures: all 13 outfits standing (front and back), three of them again with the last code; faces and eyes near of two outfits; hair styles;
walk, run, wipe, wave, knock, get up, roll, jump, climb, swim, tread water; tuk-tuk, car forwards and backwards, motorbike, bicycle, bench, floor.
See `docs/thailand/shots/hero-{faces,tops,dressed,acts,ride}.jpg`.
Seen in a browser: **one single picture**, from behind, of the first version (before index.js existed). It proved the shaders, the shadow and the
folds. Every later browser job waited in a queue and was called off.
**Never seen:** index.js, the worker, picture.js, extra() and hands on real vehicles in a running page; getting in and out; night, rain, golden hour;
the walk in motion; ghosting of the temporal antialiasing; the real cost per frame. No whole-city picture. The time of 2 ms is a goal, not a reading.
Not looked at even in Node: dance, cheer, stretch, pick, push, open, dive, stairs and slopes; get-up after its last change (legs seemed to stay up).

## Known faults, worst first
1. **Face**: far better than the masks in earlier pictures, still too smooth and even. Wants pores and small colour changes that survive 1.5 m,
   less red-brown in the hollow under the brows (the powers of `ao` and `self` in SKIN_FS), brows of single hairs, a hint of asymmetry, a resting
   expression that is alive (small moves of brow, lids, corners of the mouth). Only the faces of `day` and `market` have been seen in proper light.
2. **Hands** in proper light were never checked close: nails, knuckles, creases, thickness of the fingers, the web of the thumb.
3. **Hair**: until the last commit the cap was wrongly transparent and the scalp showed between the locks. That is repaired. Left: hairline of tied hair has
   scallops (use the fine noise only, softer than `* 90.`), locks at the temples are flat blades, no fine flyaway hair.
   Lower lashes are too long and dark (`.0028` in hair.js, about `.0016` is right).
4. **Cloth**: holes in the back and at the waist, seen in an older picture, are gone in temple, south and holiday, standing. The other ten and random
   seeds have not been looked at again, nor any of them walking or sitting: do that first. Shirts are still smooth; the setting `full: 1.045` gives
   the first folds over the hips. Wrinkles from the armpits and at the elbows exist only as relief in the shader.
5. The ear's outline is jagged at the back; nostrils are lumpy from below.
6. Straw hat: forehead or hair came through the crown from the front (outfit `beach`); not checked since. A finger goes through the sling bag; its
   strap is twisted at the shoulder.
7. 52,000 to 63,000 triangles near, wanted 40,000: most in hair (up to 9,000), hidden legs under skirts, soles. 23 to 26 thousand at 0.5.
8. `make()` takes 3.4 s of processor time near (in the worker). At the start nobody is there for that long: keep the first body in IndexedDB?
9. Rest: no children, no `old` build (promised to js/th/folk as `b.old`, 0..1), one kind of trainers, no umbrella.

## Decisions, and dead ends nobody need walk again
- Dressed always: the default is clothed, clothes come with the body, plain sports underwear is part of the mesh, no further detail under clothes.
  Every figure is clearly an adult. Pictures are made with clothes on. No badges, no real brands.
- Rotating bones only; no blend shapes. Lids, brows, jaw and corners of the mouth are bones. Lids close by turning round the ball of the eye.
- Skin under cloth is cut away (`slips`: sleeves leave more of it). Waistbands are pulled 8 mm in below a shirt (`tuck`). Cloth simulated while playing was
  not tried: too dear with several people; three draped poses and soft bones do it.
- One bigger mesh for head and body gave a coarse nose or too many triangles: head grid with uneven steps, strips laid round eyes and lips instead.
  The strips slip under the skin at their outer rings (`under` in face.js) and need the same reach of occlusion as the skin, or seams show.
- `lips()` in face.js and the outline of the lips in SKIN_FS (and lit.mjs) are the same formula. Change all three.
- Feet: planted feet are held in the scene and the leg reaches for them; on stairs steps are shorter. Slip is at most 0.81 cm in the test.
- Shadow of the body: the city's map is too coarse and is kept between frames, hence the map in draw.js.
- A flat-shaded Node picture makes any face look like a mask. Judge faces with lit.mjs or in the browser only.

## Who waits for what
- walk (js/play/index.js): nothing to change there. Needs to know that `play.act(name, seconds)` takes the names of ACTS.
- drive: `hero.sit(ride, dt)` with their seats, grips and pedals; agreed in js/play/garage/SEAMS.md. Real vehicles have never been tried.
- people (js/th/folk): uses build, rig, shade, hair. Their two changes (own cuts, broader hair far off) are in this branch, word for word, so
  merging their branch may need a hand but no thought. Keep the names of uniforms. They wait for `b.old`.
- online: `extra()`, `pack` 16 bytes, `packPose` 9 bytes. hud: CHOICES, `picture()`.
- Lines in files of others: `draw: []` in js/hooks.js; in js/engine.js the call of `hooks.draw` after the camera is fixed, and `camera.closest`.

## The next ten steps
1. Run the browser line above; repair whatever index.js, the worker or the shaders do wrong. Read the milliseconds it logs.
2. Face near in the browser at 16 h, 18 h, 21 h and in rain: skin, eyes, brows, lips (fault 1), against photographs of real light, not of one person.
3. Hands near, open and on a handlebar (fault 2). 4. Hair: hairline, temples, flyaways, sheen; from behind, since the camera stands there.
5. All outfits and twenty random seeds, front and back, standing, walking, sitting (fault 4); then a Node test that no cloth is pierced.
6. The back at 3 m, walking: folds across the shoulder blades, a hem that swings, weight in the hips. This is the picture people see for hours.
7. Film strips in the browser of walk, run, stairs, turn, stop, jump, getting in and out of the tuk-tuk and on the motorbike.
8. Every act not yet looked at; idle life: glances, a shifted bag strap, hair out of the face. 9. Triangles to 40,000, cost, phones.
10. Menu pictures, `old`, umbrella in rain; then the postcards.

Postcards to aim for: (1) from behind, at 3 m, on a pier in the Andaman evening: low sun through ear and hair, shirt moving in the wind, longtails
beyond. (2) Yaowarat at night in rain: soaked shirt, hanging hair, neon on wet skin, noodles in hand. (3) A face at arm's length in the shade of a
straw hat at noon, points of light through the weave on cheek and nose, eyes turned to something outside the picture.
