# Handover: the people you meet

Branch `people` on the old machine, `th/people` from now on. Merged with `thailand` on 26 December. Read `js/th/folk/SEAMS.md` next to this:
it is the interface the other parts use.

**In one sentence:** the code for all five parts of the task is there and passes its tests in Node, but it has been seen in a real browser
exactly once (the small stage), and never in the city. Looking is what is missing.

It is switched on: `js/mod/people.js` fetches `js/th/folk/index.js` by itself once the city stands (search for `th/folk/index.js`), so there
is no line of its own in `js/mods.js`. If the import fails it only says so in the console (`folk ...`) and the old crowd goes on without it.

## How it hangs together
`js/mod/people.js` lays out the crowd and the graphics card walks it about (rows of 24 numbers). Whoever comes within some 30 m of the player
is *woken*: taken out of the instanced crowd, given a mind, a pose worked out on the processor, a body from the tailor, and words. When they
are left behind they walk back to where the world's clock wants them and return to the crowd. Players side by side see the same people,
because who stands where is a pure function of place and `js/play/online/clock.js`; only reactions to a player differ.

| file in `js/th/folk/` | what it does |
| --- | --- |
| `index.js` | puts all together, one frame, talking, selling, lifts, the way; exports `folk` (also `play.folk`) |
| `mind.js` | the woken: rounds, stepping aside, jumping from vehicles, looking, wai, shelter from rain, gathering |
| `who.js`, `local.js` | roles and small scenes by place, region, hour, weekday, month, weather; the crowd outside Bangkok |
| `company.js`, `scenes.js` | people who are put somewhere (`folk.put`, `folk.scene`, `folk.stall`); 22 small scenes with their things |
| `aboard.js` | people on the back of pick-ups and songthaews |
| `cast.js`, `fit.js`, `worn.js`, `robes.js` | role -> dress; the crowd's twelve numbers -> a look for the tailor; hats, aprons, vests, bags, sashes; the monk's robe |
| `close.js`, `tailor.js` | the near bodies: worker that makes them, one shared buffer, a table texture, three multi-draws (skin, cloth, hair) |
| `pose.js`, `acts.js`, `stir.js` | gait with feet on the ground, some forty acts (eat, phone, weave, mend, wai ...), easing between them |
| `shapes.js`, `hold.js`, `things.js` | 46 things people hold, sit on or work with, in one draw |
| `talk.js`, `lines/*.js`, `places.js`, `goods.js`, `names.js` | about 380 lines Thai and English, picked by role, region, hour, weather; directions and rumours from the places files; wares and prices |
| `test.html`, `test.js`, `doll.js` | the stage for looking |

Outside the folder: `js/mod/people.js`, `js/traffic/{gait,figure,wardrobe}*.js` (crowd), `js/traffic/lane.js` (people step off a lane).
Lines in other parts' files: `js/traffic/sim.js` (its clock starts from the world's), `js/traffic.js` (`lag` is exported),
`js/play/hero/hair.js` (`few` and `broad` locks at low detail), `js/play/hero/build.js` (third argument `own`, cuts of our own).
The branch also carries a state of `js/play/hero/` (gear, wardrobe, picture, wire) that was not yet in `thailand` when it was merged: in a
clash there, hero's own branch is right, as long as the four small changes above survive.

## How to look at it
```sh
S=$HOME/thai; cd $S/people
for t in folk folkmind folkpose folkthings folkcompany folktalk folkclose folkglsl lane; do node tools/test/$t.mjs; done   # all pass
# without a browser: real bodies, clothes and poses, plain light, no cloth shading. Good for silhouette, clipping, gestures, scenes
FOLK_CACHE=$S/cache-people node tools/folk-sketch.mjs $S/shots/people-row.png --w 1100 --h 620 --n 1 \
  "row([{role:'cook',act:'cook'},{role:'win'},{role:'office',sex:'m'}],1)" "look(0,.95,0,6.4,0,4,24)" "scene('alms',2)" "look(0,.8,0,5,30,8,30)"
# the stage in the browser: from $S, in the background
cd $S; node tools/page.js people $S/shots/people-c2.png js/th/folk/test.html --w 1200 --h 640 --n 1 --max 600 \
  "await S.cast([{role:'office',sex:'f'},{role:'cook'},{role:'win'}]);S.look(0,1,0,5,90,4,30);S.draw(6)" "S.look(0,1.55,0,1.5,80,2,30);S.draw(6)"
# in the city, at eye level on Yaowarat: wait until the bodies are there, then a picture
node tools/play.js people $S/shots/people-y1.png --at 100.5096,13.7405,60 --hour 16.5 --w 1000 --h 600 --cols 1 \
  --js "window.folkHere=async()=>{for(let i=0;i<240;i++){await new Promise(f=>setTimeout(f,250));T.step(.03);if(i>12&&play.folk?.stats().waiting===0)break}return play.folk?.stats()}" \
  "js=return await folkHere();1;js=return await folkHere();shot"
```
(`play.js` cuts its script at every `;`, also inside `js=`: longer code goes into `--js`, as above. This line has not been run yet.) `folk.stats()` gives people, triangles, bodies still being made,
milliseconds and faults. `S.cast` faces the camera at turn 90. In the sketcher use `does:` instead of `act:` for gestures that are soon over
(wai, wave, fist, laugh, startle, photo, point, sweat). Small helpers: `tools/dev/people/` (body sizes, cost, places, roles).
`folkglsl` compiles all six programs with glslangValidator, plain and in the Windows form (`FORCE_WIN`).

## What has been seen
- About fifteen rounds with the sketcher: rows of roles, gestures, supper at a cart, chess, alms, planting, harvest, nets, weaving, musician,
  building, exercise, tea, drums, dancers, beach, diving. Poses, hats and things read well (`docs/thailand/shots/people-sketch-*.jpg`).
- **Once** the stage in the browser: six people, no shader or script error, 76,000 triangles for five bodies
  (`docs/thailand/shots/people-stage-first.jpg`).
- The one try in the city (Yaowarat) ended with `Target crashed` before the script began, on a machine with 26 jobs and hardly any free memory.
  It is **not known** whether the machine or our code was the cause. (Its script had a `;` inside `js=` and would have failed later anyway.)
- **Never seen:** people in any street, on hills or stairs; the change from crowd to body while walking up; rain with umbrellas, night,
  golden hour; pick-ups; talking with hud's bubbles; the crowd outside Bangkok; a phone; a Windows machine; a real graphics card.

## Known faults, worst first
1. Everything in "never seen". Expect surprises.
2. The first stage picture shows see-through ghosts round arms and streaks on trousers and skirts. Likely cause: people moved on by the real
   clock while one still picture was drawn over and over. `index.js` now holds the time while dt is 0 (`when`). **Not yet looked at again.**
   If the streaks stay, look at linen in `CLOTH_FS` (js/play/hero/shade.js) and at the crowd's figure still being drawn under the body.
3. Hair at low detail looks like thick plaits, too brown, with a blue-white gleam at the crown; tufts come out below caps at the temples.
   Hero's own hair at full detail is much better (`js/play/hero/test.html`): raise the number of locks before anything else.
4. Faces of the small tier (.22) are stern and alike, eyes pale. Needs more spread in `fit.js` (face) and a resting expression.
5. The tailor is slow: 7.6 s for a body on the crowded machine. Measure on a free one with `tools/dev/people/sizes.mjs .22 12`. Over half a
   second means: keep more finished shapes (60 now), fewer different looks (`round` in `fit.js`), or a second worker.
6. A tucked shirt shows small white corners below the belt; a sling bag's strap sinks into the vest of the motorbike-taxi rank (give them no
   bag, or lay the strap on the vest); caps are deep and round like a helmet; the apron's cross straps end in the air on the chest.
7. Shorts bunch on somebody who sits on the floor; the band of a tube skirt breaks where the cloth folds; a gap at the armpit when a
   cap-sleeved arm goes up.
8. "Clothes break open at the waist, hips too wide" (seen in an early sketch, people-s1): repaired since, see `people-sketch-row.jpg`.
9. Only about 380 lines; dialects are a flavour (north, isan, south), not checked by a native speaker.

## Decided, and not to be opened again
- **Every close body is clearly grown up and always dressed.** Children exist only as the simple dressed figure of the crowd, at every
  distance, never in the new body or its wardrobe. `grown()` in `cast.js` decides (role `school` and the `pleats` skirt always count as
  children), `fit()` then returns null, `make()` adds a shirt and shorts to any look without. Tests in `folk.mjs` and `folkcompany.mjs` hold
  this. Keep them.
- Nobody is ever hurt and nobody is a target: they jump aside, at worst shake a fist and laugh.
- No royal names in directions or rumours (`leave` in `places.js`), no firms or blocks of flats (`toAsk`). Hill villages wear their dress as
  everyday clothes. Monks who walk cover both shoulders.
- No `Math.random()` for anything two players could compare; use `dice()`.
- One body with hero (`js/play/hero/build.js`), no second system. Skeletal instancing was dropped: every body has its own mesh, so one buffer
  and multi-draw is cheaper than many meshes and keeps us at four draw calls.
- Crowd and body fade with the same dots (`ign()`): what one leaves out the other draws. Do not turn this into alpha blending.
- Company and pick-ups are guests of the same `Minds`; whoever rides is let go by `company.release(p)`, or they are pulled back to their place.
- Acts that are over in a moment repeat when they are all somebody is there for (`stir.js`).

## Who waits for whom
- From us: `hud` draws bubbles, choices, buying, lifts (`play.folk`, `js/play/hud/folks.js`); `missions` puts its people with `folk.put`
  (`js/play/missions/cast.js`); `roadside` can call `folk.stall` for each stall it models: check that no stall has two keepers; `walk` may
  use `play.use('talk')`.
- We need: hero's better hair at low detail; a list of stalls with places from `roadside`; `landdata`/`mapdata` for places outside the samples
  (without them `local.js` takes every village for a small town).
- Nothing after commit 2b6dce6 has been merged into `thailand`: it should go in once Yaowarat has been looked at.

## Cost
Aim: under 500,000 triangles, 12 draw calls, 1.5 ms. Reckoned: 4 bodies at 26,000 and 22 at 10,700, about 340,000 triangles, phones 2 and 10;
4 draw calls. Processor, measured in Node: 0.025 ms a person, 0.65 ms for 26. On a graphics card: not measured.

## The next ten steps
1. Setup, tests, then the stage picture again: are the ghosts gone? Then heads at 1.5 m, one by one, in sun, shade and at night.
2. Yaowarat with `play.js`: does the page live? Watch memory. If it crashes, switch parts of `step()` in `index.js` off one by one.
3. Merge into `thailand` as soon as Bangkok stands, so that others can meet the people.
4. Hair and caps (faults 3 and 6), then faces and expressions (4).
5. Walk up to somebody in ten pictures from 25 m to 1.5 m: no jump in size, colour, step or place.
6. Tha Tien pier and Siam at eye level, morning and evening; hills and stairs (Doi Suthep): feet on every step.
7. Rain: umbrellas, wet cloth, people under awnings. Then night at the carts, faces lit by lamps.
8. The scenes in their real places, among roadside's stalls; pick-ups in traffic; a conversation with hud's bubbles from hello to goodbye.
9. Milliseconds, triangles, calls in the busiest street; phones at half; the tailor's time; `tools/windows-shaders`.
10. More lines, more small life: a cat on a lap, a broom, somebody asleep in a hammock, children's shouts from the school at four.

Three postcards to aim for:
- **Golden hour:** alms at dawn on a village road, monks in a row coming towards us, a kneeling family near the lens, mist and low side light.
- **Night, rain:** supper at a cart on Yaowarat, steam and red signs, wet stools, one person laughing with chopsticks half way, an umbrella
  passing in front.
- **Close enough to touch:** the weaver's hands and face at the loom, side light through the slats, threads and wrinkles sharp.
