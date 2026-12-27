# Handover: the people you meet

Branch `th/people`. Read `js/th/folk/SEAMS.md` next to this: it is the interface the other parts use.

**In one sentence:** the people live in the city, seen in the real browser on Yaowarat and on an ordinary Bangkok street, by day, at dusk, at
dawn and at night; Chiang Mai has its own traffic (red songthaews). What is missing is a real graphics card, a phone, hills, and people outside Bangkok seen close.

It is switched on: `js/mod/people.js` fetches `js/th/folk/index.js` by itself once the city stands. If the import fails it only says so in
the console (`folk ...`) and the old crowd goes on without it.

## How it hangs together
`js/mod/people.js` lays out the crowd and the graphics card walks it about (rows of 24 numbers). Whoever comes within 17 m of the player
is *woken* (at most 30, or 16 on phones and in `lite`; in a crowd those next to the player and before the camera go first): taken out of the instanced crowd, given a mind, a pose worked out on the processor, a body from the tailor, and words. When they
are left behind they walk back to where the world's clock wants them and return to the crowd. Players side by side see the same people,
because who stands where is a pure function of place and `js/play/online/clock.js`; only reactions to a player differ.

| file in `js/th/folk/` | what it does |
| --- | --- |
| `index.js` | puts all together, one frame, talking, selling, lifts, the way; exports `folk` (also `play.folk`) |
| `mind.js` | the woken: rounds, stepping aside, jumping from vehicles, looking, wai, shelter from rain, gathering |
| `who.js`, `local.js` | roles and small scenes by place, region, hour, weekday, month, weather; the crowd outside Bangkok |
| `company.js`, `scenes.js` | people who are put somewhere (`folk.put`, `folk.scene`, `folk.stall`); 23 small scenes with their things; carts, tables and motorbikes are solid (`outdoors.block`) |
| `aboard.js` | people on the back of pick-ups and songthaews |
| `cast.js`, `fit.js`, `worn.js`, `robes.js` | role -> dress; the crowd's twelve numbers -> a look for the tailor; hats, aprons, vests, bags, sashes; the monk's robe |
| `close.js`, `tailor.js` | the near bodies: worker that makes them, one shared buffer, a table texture, three multi-draws (skin, cloth, hair) |
| `pose.js`, `acts.js`, `stir.js` | gait with feet on the ground, some forty acts (eat, phone, weave, mend, wai ...), easing between them |
| `mane.js` | closed hair for passers-by (`own.hair` of the tailor): a cap with an arched, thinning hairline, strands drawn by the shader, loose ends only at the tips |
| `lamps.js` | the bulb of a stall after dark: lights people, things and the ground round it |
| `shapes.js`, `hold.js`, `things.js` | 49 things people hold, sit on or work with, in one draw |
| `talk.js`, `lines/*.js`, `places.js`, `goods.js`, `names.js` | about 380 lines Thai and English, picked by role, region, hour, weather; directions and rumours from the places files; wares and prices |
| `test.html`, `test.js`, `doll.js` | the stage for looking |

Outside the folder: `js/mod/rounds.js` (the distant crowd's walks are moved aside or shortened where `js/play/solid.js` knows something solid;
always from the walk as it was laid, so all players get the same one; test `rounds.mjs`), `js/traffic/region.js` (which vehicles drive where;
test `region.mjs`), `MARK` in `js/engine.js` with `js/shade/post.js` (what moves tells the smoothing how far: no trails, no jagged edges; the
player's body and vehicles can use it too), the painted keepers of `js/lm/chatuchak/skin.js`, `js/mod/people.js`, `js/traffic/{gait,figure,wardrobe}*.js` (crowd), `js/traffic/lane.js` (people step off a lane).
Lines in other parts' files: `js/lm/yaowarat/{goods,index}.js` (stalls are solid), `js/shade/common.js` (one line in `envMap`),
`js/play/hero/{maths,build,face,hair,shade}.js` (legs that keep apart, ankles, hair, light on skin in shade), `js/traffic/sim.js` (its clock starts from the world's), `js/traffic.js` (`lag` is exported),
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
`folk.stats()` gives people, triangles, bodies still being made, milliseconds and faults. `play.folk.company.scene(name, { E, N, yaw, half, seed })`
puts a scene wherever one wants to look at it, `play.folk.company.squares` tells what the country itself has chosen round here.
`S.cast` faces the camera at turn 90. In the sketcher use `does:` instead of `act:` for gestures that are soon over
(wai, wave, fist, laugh, startle, photo, point, sweat). Small helpers: `tools/dev/people/` (body sizes, cost, places, roles).
`folkglsl` compiles all six programs with glslangValidator, plain and in the Windows form (`FORCE_WIN`).

## What has been seen (26 December)
Postcards: `docs/thailand/shots/people-1.jpg` (taxi rank, evening sun), `-2` (noodle cart, night), `-3` (alms at dawn, close), `-4`
(Yaowarat after dark), `-5` (Chatuchak in the morning).
- Yaowarat after dark, within 100 m: walkers inside something solid fell from 107 to about 14 of 900, those only touch thin edges.
- Chiang Mai, afternoon: red songthaews with passengers, side-cars, no city taxis. Isan, the south and country roads: only the test.
- Yaowarat, day and night, `lite` and full: the page lives; everybody near is a real body; they walk round the stalls. One bump was provoked:
  she staggered and spoke.
- **School crossing:** over 120 seconds of traffic the cars stopped while the warden stood on the road and drove on afterwards; none that
  moved came within 1.6 m of a pupil. On weekdays, 7 to 8 and 15:40 to 16:50.
- **Cook** tossing the wok with the food in the air, guests eating; **monks** on their round and people kneeling with rice; **taxi rank** with
  orange vests and their motorbikes.
- Rain at night on Yaowarat: ten of sixteen woken people under umbrellas.
- The same three people from 22, 15, 8 and 3 m: no jump in colour, size or pose. These were people of a scene; somebody of the crowd changing
  into a body while they walk has not been looked at picture by picture.
- `Target crashed` (the first try on Yaowarat) never came back, with the repairs and without them. Probably the crowded machine; not proved.
- **Never seen:** hills and stairs, pick-ups with people, a whole conversation with hud's bubbles, conversations outside Bangkok, a phone, a
  Windows machine, a real graphics card. `folkglsl` checks nothing where glslangValidator is missing.

## Known faults, worst first
1. The whole frame on Yaowarat in full quality is over the budget of 4 million triangles: 5.6 to 7.6 million (`lite`: 3.8 to 4.7). Ours are 0.35 and 0.17.
2. On Yaowarat motorbikes along the kerb still brush past people who stroll there; nobody stands in a car any more.
3. Faces of women are somewhat plain; hairlines are slightly toothed from half a metre.
4. Small pokes of cloth at the hem of vests and shirts when somebody walks or sits.
5. A body takes 0.45 s (small) or 1.1 s (large) of a worker; in a dense crowd the last of them arrive some ten seconds after the player.
6. The light of stalls reaches our people, our things and the ground, but not walls, vehicles or the player's own body.
7. Only about 380 lines; dialects are a flavour, not checked by a native speaker.
8. The player's idle gesture with both hands before the face looks odd in a crowd (hero's).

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
- We need: a list of stalls with places from `roadside`; `landdata`/`mapdata` for places outside the samples
  (without them `local.js` takes every village for a small town).

## Cost
Aim: under 500,000 triangles, 12 draw calls, 1.5 ms. Measured on Yaowarat, by a processor drawing: full 26 bodies, 338,000 to 358,000 triangles,
0.23 to 0.46 ms, with the closed hair 301,000 to 341,000; `lite` 12 bodies, 170,000 triangles, 0.3 to 0.4 ms. Five draw calls (skin, cloth, hair, things, light of the stalls).
On a graphics card: not measured. `tris.mjs` used to count the whole shared buffer for each of the three draws (267,000 each); it now counts
what is drawn.

## The next steps
1. A real graphics card and a phone: milliseconds, and whether the shaders compile (`tools/windows-shaders`).
2. Age: `body.old` and lines on the skin (-old as fourth number of `uFace2`), once hero's newest state is merged.
3. Somebody of the crowd turning into a body at 17 m, in ten pictures.
4. Tha Tien pier, Siam; hills and stairs (Doi Suthep): feet on every step. Villages and fields outside Bangkok.
5. A conversation with hud's bubbles from hello to goodbye; pick-ups in traffic.
6. Faces of women, hems, finer hair.
7. More lines, more small life: a cat on a lap, a broom, somebody asleep in a hammock.
