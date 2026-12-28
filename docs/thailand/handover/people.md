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
| `model.js`, `drawn.js`, `extras.js` | the crowd in the style of the player's four figures: who gets which figure and colours; drawing them, near and far; hats and bags |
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
(Yaowarat after dark), `-5` (Chatuchak in the morning), `-6` (supper on a clay stove in an Isan village), `-7` (alms at dawn there).
- **Ordinary places** (`people-ordinary.jpg`: Isan 17:00, paddies 8:00, Korat 16:00, Khao Lak 16:30, Hat Yai 12:00, Nan 9:00; seen from the
  player's eye towards the nearest person): 11, 5, 6, 4, 1 and 6 people of scenes nearby, without anybody placing them. Small scenes `sweeping`,
  `bench`, `stopped`, `doorway`, `homeward`, `stroll`, `picnic`, `massage`, `rods`. What has no room in its square makes way for the next.
  **Hat Yai is still empty:** nothing fits between its walls. `picnic`, `rods`, `stroll`, `homeward` were not seen in the game yet.
- **Ten hours of the day (6:24 to 19:12), one spot each, somebody within 40 m, first count -> now:** Isan 4 -> 10, Korat 10 -> 10,
  Hat Yai 10 -> 10 (3 in between; `people-9.jpg`), Nan 10 -> 10. Counted before `room` came: paddies 5 -> 8, Khao Lak 7 -> 7 (empty near by at
  dawn and after dark). Along 200 m of road at 11:00, every 25 m, the nearest of a scene: Hat Yai 1 to 18 m, Korat 1 to 16, Isan 9 to 38.
  In open country (`open`: townAt < 0.5) a square of 70 m has up to three places (`LOTS`), 24 m apart. `room` looks up to 9 m along the kerb
  for a spot without columns, steps or parked things; before, one corner at a wall refused the scene for good.
- **Shopkeepers sunk in front of their shops** (`people-10.jpg`): the shop's floor pushed them out like a wall, half a millimetre above their
  feet, down onto the lawn. Feet have a step of 0.12 m now (`STEP` in mind.js), and whoever is put at a told height stays on it (`told`).
- **Poses on request** (`people-11.jpg`, Chiang Mai 11:00): `people.seat(key, rows, { pose, who })`, see SEAMS.md. Instruments hang in the space
  of the chest (`PLAYED` in hold.js), so hands stay on them. Seen in the browser near by; from 25 m on they are plain sitting figures without
  instruments. `rub` and the scenes `northern` and `footrub` only in the sketch. The three move, but there is no music.
- **Hands in the lap** sank into skirts and wide trousers: `lap` in stir.js, thickness of the cloth, lifts them. Seen in the sketch, not yet at Maeklong.
- **Monks** speak only lines with `role=monk` (lines/work.js), also when telling the way; no one else gets those. A topic without such lines
  falls back to their chat, a wai or a wave to their greeting (`MONK` in talk.js). The Thai has not been read by a native speaker.
- **Phones raised for a view:** `people.crowd(key, x, y, h, n, radius, facing, { snap })` and `people.seat(key, rows, { snap })` with
  `snap: { share: 0.5, hours: [17.5, 18.8] }` (tenths of an hour, not over midnight). Seen with 16 standing people, near and far. js/th/kit/place.js
  does not hand it on yet. Not seen: `seat`, the Windows form. Far away the phone itself is not drawn, only the arms.
- **One number, two meanings**: the last number of somebody who stands or sits in the crowd is a pose below 1000 (8 kneels, `temple.js`) and
  from 1000 on the hours in which they take pictures (`snap`). Poses 9 and 10 (bent, digs) belong to the woken ones. In `company.js` a hall
  that is crowded or has no room for the blessing stays empty; the search for a scene ends there (test in `folkcompany.mjs`).
- **Work seen from afar** (`people-8.jpg`, 35 to 38 m, long lens): `WORK` in index.js gives the crowd's bodies poses 9 (bent) and 10 (digs) in
  gait.js/gait-win.js. Still wrong: the shovel is not drawn at that distance, and reapers may stand on a ploughed field where nothing grows.
- **Waist-deep on stairs:** who stopped on a stair while their round climbed on was put at the round's height. Now `height(x, z, y, last)` follows
  the steps from where they stood. Great stair of Inthanon: 77 of 300 samples wrong before, 0 of 779 after; Big Buddha 0 of 833 (after only).
  Doi Suthep and Wat Arun had no steep round at 11:00, so they are not checked (the monks of Suthep climb from 5:12 to 8:24).
- **Dark specks** on people within 3 m, far from the middle: slopes were taken from `vP`, which has steps of millimetres there. Take them from
  the eye instead (`vE`, everywhere). Seen gone at Maeklong; the Windows form is changed alike but was not run.
- **Village life** (Isan, 103.4560,14.9280): `hoeing` in the fields morning and evening, `stove`, `hammock` in the heat of the day, `yard` (a break at
  school), alms more often in villages. Scenes of the field are there from 92 m on, others from 42 m. The school yard was seen among
  the houses of a village only, not at a school. Old people have lines, spots and a stoop (`body.old`, `uFace2`), seen on the stage.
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
0. Maeklong's market, 10:00: a hand goes into a skirt (seen by `hero`). Not looked at.
0. A fleck of skin shows through some shirts between the shoulder blades (woman in dark linen, Yaowarat).
1. The whole frame on Yaowarat in full quality is over the budget of 4 million triangles: 5.6 to 7.6 million (`lite`: 3.8 to 4.7). Ours are 0.35 and 0.17.
2. On Yaowarat 612 of 659 walkers keep 0.6 m from the kerb; where stalls fill the pavement the others still walk on the edge
   of the road and motorbikes brush past them.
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
2. Village life in the north and the south, by a real school, and in rain.
3. Somebody of the crowd turning into a body at 17 m, in ten pictures.
4. Tha Tien pier, Siam; hills and stairs (Doi Suthep): feet on every step. Villages and fields outside Bangkok.
5. A conversation with hud's bubbles from hello to goodbye; pick-ups in traffic.
6. Faces of women, hems, finer hair.
7. More lines, more small life: a cat on a lap, a broom, somebody asleep in a hammock.

## Three finds of others, repaired (27 December, Thalang's evening market, 18:30)
- **Spots the crowd walks round**: `people.skirt()`, see SEAMS.md. Passers-by counted within 2 m of a spot on the busiest line: 78 before, 0 after.
- **Whoever one talks with stays** at any number of pictures a second: rounds go by `sim.clock`, which catches up with the world's clock at up to
  1.3 times the step, while the lag of somebody standing was counted in steps. Now by that clock. At 2 and 5 pictures a second for 26 s: 0.3 m.
- **Barefoot on the asphalt**: farmers and fishermen wear rubber sandals now, barefoot only at `plant`, `reap`, `shovel`. Bare feet are left to
  monks, halls, mats, dancers and `who: 'beach'`, also where a place sends those along a paved street (Ko Lipe): that is for the place to say.
- Found on the way: `seat` handed the height of the first row on as `who`, so most people on seats were dressed as nobody in particular, and
  a `walker` could be wearing a monk's robe. Both repaired.

- **Carrier bags stood out sideways** from the hand (Railay 9:00): they took the axes of the wrist. `held()` hangs them straight down now.
- **`rate`** for `drum` and `strum`: strokes a second, so that hands meet a song (SEAMS.md). Tested in Node only.

## The crowd in the style of the four figures (27 December)
Seven figures (`st-shirt`, `st-blossom`, `st-office`, `st-uncle`, `st-blouse`, `st-athlete`, `st-granny`) in the colours of each one's wardrobe,
with patterns, other builds and faces. `people.painted` is the seam; `?folk=old` in the address shows the old crowd. Near ones take our own
poses, held things and glances (`stir.js`), far ones a table of steps (`Table` in `model.js`). The fine file to 7 m, 3,000 triangles to 24 m, then
one man and one woman for everybody, in the colours of each, to 90 and 330 m.
- **Hats and bags** (`extras.js`): cap, bucket, sun hat, palm-leaf hat, helmet of a builder; rucksack and shoulder bag, fitted to each figure's body.
  One draw for all, to 46 m; beyond, the hair takes the colour of the hat. Hair under a hat is pressed flat (`PRESS`).
- **Trades**: the vests of motorbike taxis and wardens are the open shirt in orange and lime; police and guards wear the closed one, women the blouse.
- **Bare feet**: shoes and feet lie in the same buffer and each person hides the one or the other (`unshod()`), so it costs no draw. Only shirt,
  blossom and blouse have feet: whoever is barefoot gets one of these. Halls, alms, mats and the field are done with it.

**Seen, drawn by a processor:** Thalang at 9:00 and 18:12, Yaowarat at 19:30, a hall of Wat Chalong at 9:30. `people-12.jpg` (the four of the menu in
front on the left, ten of the crowd right and behind) and `people-13.jpg` are from before shirts had a colour of their own; `people-14.jpg` trades,
bags, hats and bare feet; `people-15.jpg` the hall.

**Draws of the whole frame, 19:30, four directions, 1200 x 600** (old crowd -> new; traffic alone moves these numbers by several):

| | 0 | 90 | 180 | 270 degrees |
| --- | --- | --- | --- | --- |
| Siam | 575 -> 575 | 677 -> 687 | 581 -> 588 | 631 -> 633 |
| Yaowarat | 817 -> 820 | 981 -> 980 | 840 -> 848 | 830 -> 838 |

The painted crowd itself: 8 to 14 draws, up to 234,000 triangles, 0.5 to 1.3 ms. The frame has 20,000 to 310,000 triangles fewer than with the old crowd.

Still the old figures: children (on purpose), monks, pupils, dancers, people on the beach, scarves: there is no body in a robe, in swimwear or with
a scarf among the files. Riders in traffic belong to the vehicles (`js/traffic/rider.js`). Also missing: moving mouths; measured eyes for uncle,
athlete and granny. Not looked at: rain, a phone, a real graphics card, the change at 17 m in motion.
`shaders.mjs` compiles all of it for desktop, Windows and phone in the browser; the second reader (glslangValidator) and the search for what Direct3D
refuses were not to be had here. Run it after every change to `gait-win.js`: what is called `vE` in the full form is `vR` in the slim one.

**Found, not ours to repair:** in Thalang Road rounds go through the pillars of the arcades: 24 of 69 rounds near lon 98.3885 lat 7.885 touch something
solid (`solid.push`, 0.12 m, every 0.4 m; pots may be among it). Somebody's head in a pillar looks like a body without one.

## Next, noted while waiting

- **Triangles on a phone**: the lead allows 45,000 for all near by, sewn and painted together. drawn.js gives everybody within 24 m the 700 of the third level and
  what is left to the nearest (`NEAR_BY`). At the merge give the sewn ones `budget: 32500` beside our big 1, small 5, keep 8 where the painted ones are there (`SEWN`; six bodies
  of 8,000 and 4,900: with less, some of a group of monks would be the old crowd's figures; only what they really use is taken from the painted ones),
  45,000 only without them. Without that `budget` the sewn ones alone reach 51,000 (Thalang Road). `st-NAME-mid.bin` is not used by the crowd: it needs the main file, which phones do not fetch.
  Four monks, a giver and two more right before the player, phone: 30,500 sewn and about 22,000 painted, so somewhat over when many robes are near.
- **The painted figures are mended as the player's are**: `corners()` in drawn.js does the steps of `body()` in js/play/hero/figures.js, in the same order. When that
  gets a new step, or a number of FIGURES a new meaning, drawn.js has to follow. The shoes stay the last triangles (`unshod()`), and `uCollar` takes the colour of the cloth.
  A lost name there shows only as nobody painted at all: tools/dev/links.sh finds it in seconds.
- **Pictures with a camera of one's own**: whoever stands between the lens and the player dissolves, hats first. Move the player as well.

- **The patch of `heads` against garbage in js/mod/people.js (bac38adcc) is in**, with js/play/len.js, put together by hand with plan() in strips and the painted crowd.
  At the merge git will report the same six places again: take ours there. New code calls `inView(p, r)`, which adds the 0.9 itself, and reads `near`, `seen`, `list` as Found.
  `leadFrom` and `strideParts` (by `transit`, 9aff400ad) come with the merge and must stay: js/rail/folk.js needs them.

- **plan() in js/mod/people.js works in strips** (ten of 125 lines, one a job; `frames` had found 32 to 39 ms in one piece). Three squares round Sathorn: 20 to 37 ms
  in one piece before, 3 to 5 ms at most now (8 the very first time), the sum about the same; one byte a metre is kept instead of four. Some 100 to 260 edge
  pixels of a square come out differently, and one is enough to change a throw of the dice: in one of three squares most people now stand elsewhere, by the same rules.

- **What the crowd holds on a phone** (Thalang Road 9:00, 390 x 780, painted crowd against `?folk=old`; headless Chromium with `lite`, not a real phone). Page's
  side: 13 MB against 29 (buffers and tables 7.5 against 15, sewn bodies kept for reuse 6 against 14). Card: 24 MB against 15, 14 of it pictures and pose tables.
  Corners, pose tables and pictures leave the page once uploaded; phones never fetch the finest figures and draw four of the seven. On a desktop the card
  holds about 121 MB for the painted figures. `play.folk.painted.held()` gives [page, card] in MB. The first level needs the mask of 512 dots: with 256
  the colours of the clothes run into faces and shoes.
  Phone or not is asked once at the start (`few()` in drawn.js), because the page lowers `Q.near` on slow computers too.

- **At the next merge** (js/th/folk/index.js): `sound` reads `folk.awake()` for voices and footsteps: `x y z`, `speed`, `ridden` and `steps` (a foot comes down at
  every half). The painted crowd leaves those alone and steps by the same `steps`; listen once all the same. `lens` (0.7 of the way from the camera to the
  player) belongs into `step()` beside our lines, for `p.thin` is what thins the painted ones as well.

- **Alms at the wrong hour**: a monk with his bowl walked through the evening market of Chiang Khan at 20:30. The bowl belongs between about 5:30 and 8:00; later monks
  are seen without it, and hardly at a night market.
- The dancers' costumes in `folk/worn.js` should be known to `cast.js` and `talk.js`.
- The drivers of buses and trucks wait for the stylised heads.
- **Slim shaders** (`gait-win.js`): they know nothing of the street lamps out in the country (`tStreet`, `js/shade/common.js`), so people beside such a lamp are darker
  there than in the full form. The light of shop fronts follows `uHere.x` in both forms.
