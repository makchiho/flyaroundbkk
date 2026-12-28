# walk: the game loop, being on foot, the camera, and what is solid

Branch `th/walk` (here `walk`). `S` is `$HOME/thai`. Read the heads of js/play/index.js and js/play/solid.js first: the contract is there.


## Traffic that does not vanish, and nobody stays stuck (28 December, evening)

- `seen` in js/traffic/sim.js: every vehicle is asked by itself whether it may go or come: farther than 170 m, or behind the lens, or (75 m and more)
  behind a house. `Tr.sim.seen.behind` (js/play/around.js) sends the rays. At a dead end a car stops until nobody looks.
- `node tools/dev/drive/watch.mjs PLACE [minutes] [near] [--phone]` plays and says who came, went, leapt or faded, from which line, and if it was
  seen. Ends with 1 if so. A cut of the camera (6 m in a picture) starts anew: what a cut hides is not counted.
- `onWay` (js/traffic/net.js) swings the lanes round the corners of a street over 5 m; boats have the same in js/traffic/river.js, and turn round at
  the end of their reach if one of its ends is nearer than 2.5 km.
- js/play/pocket.js: who pushes for 4.5 s, stays within 0.7 m and really has no way out (a flood on a grid of 0.3 m, 2 ms, asked once) is taken back
  to where they last walked. Not on what moves.
- `round()` (js/play/walk.js) also gets one along a wall past a pot or a bench at its foot (`along`, `slant`). Up to 0.8 m off, or one would go round
  every table one walks at.
- `node tools/dev/walk/rough.mjs lon,lat ... [--minutes] [--seed]`: runs, jumps, falls off roofs, gets in and out, turns; every eight seconds: does
  one get away from here? It is blind to what is drawn and not solid, such as the gold shops' counters: for that, pictures (tools/dev/player/roam.mjs).

Open, stopped in the middle (28 December, 23:15):
- Asked for and not done: vehicles coming or going nearer than 250 m (all numbers so far are for 150 m) in Sukhumvit, Rama IV and Patong; the same car
  still there after two seconds of looking away; 20 minutes in Siam, on the country road, the expressway and in Chiang Mai (only Yaowarat ran that long:
  2 cars faded in sight at 80 and 87 m, in a jam). Another branch lets jams dissolve from 155 m on instead of 75 (`JAM` in sim.js): worth taking.
- Reported and not looked at: no "Get in" at parked cars (Henri Dunant Road, beside the grill cart); a car that turned out of a side street stood across
  the lane for 150 s with the road before it empty (Chanthaburi, Raksakchamul Road at Soi 2).

## What is behind the player (28 December)

- `ledge()` in camera.js was made for pits and quays, but took every parked car for a terrace and drew the camera into the hair. What comes down again within 5.5 m is no edge any more.
- `perch` / `nearer`: where something low (tuk-tuk, van, stall) stands behind, the camera rises over it and comes as near as it must to see the head. Looks to both sides too, so that a turn does not hit the corner. Not under a roof, not for a wall.
- Back to a wall: the head cannot be in the picture, so it looks ahead and not at the floor.
- On a phone the camera comes round by itself only when the thumb is more than about 15 degrees beside straight ahead, and never faster than 50 degrees a second.
- `node tools/dev/walk/behind.mjs` and `bend.mjs` say all that in numbers; look at pictures as well, for the numbers were fine once while a roof hid the player.

## Round what stands in the way

`round()` and `past()` in js/play/walk.js: whoever holds forward and gets nowhere for a third of a second steps to the side, if within 1.2 m to the left or right there is a free way of 1.6 m
past the thing; never along a house front, never off a quay (tools/test/walk.mjs). The cabinet at (511, 87) held whoever met it within 0.3 m of its middle for the whole 20 s tried; now nobody,
from twelve offsets (tools/dev/walk/ingame.mjs).

## Ten minutes as a stranger (28 December)
An upright phone, real taps only. Start, map, lost, the way back and the car were played on the packed page; the piers and boats on the
unpacked one. Places are x, z in metres of the scene.

Mended:
- "Show the way" on the large map did nothing, for every place: the map was given what is known of the way, but not `lead` and `stop`
  (`js/play/hud/panels.js`). `tools/test/map-way.mjs` watches over it.
- The express boat let nobody off at 28 of 184 calls, all its piers but the ends: it lies 16.7 m from the middle of a pier, 12 m counted.
  Now `moored` in `js/th/transit/water.js`; `transit-boats.mjs` asks it at every call.
- A pier chosen on the map: one arrives on it, looking over the water, not on a road behind it. "Next boat to ..." is offered while one
  waits; if none is under way one is told how many minutes. On a boat one sits by the side and looks at the river; "Get off" also when seated.
- "Trains and boats" names the nearest boat and the way there. The introduction ends when somebody has a goal of their own.
- Shop windows on phones, feet in the lowest ledge of a shopfront.

Not mended, by owner:
- `hud`: searching "coffee" gives a coffin cave 685 km away first, "clothes" and "7-Eleven" nothing; Siam Square is a "Park"; a pin in the
  sea abroad still offers Walk and Drive; at the start the first turn is announced ("250 m, right") though the way begins behind one's back.
- `roadside`: at 443, 42 (Siam Square Soi 7) a food stall stands 0.6 m from the shopfront, a guest on a stool closes the gap: one has to go back.
- nobody yet: there is no shop one can enter near the start, only windows.
- `transit`: the upper half of the pier's sign is cut off by the edge of the roof when one arrives (Si Phraya).

The phone tool: `press SELECTOR|x,y SECONDS` taps by the real clock (the large map needs it), `type TEXT` writes into the field in focus. The
map's flight goes by pictures drawn, so on a slow machine it needs up to half a minute to arrive.

## What stands, and where
- `js/play/index.js` modes map, fly, foot, drive (`play.mode_`, `play.enter`), what one can use (`play.use`, `play.spot`, `play.offer`), events
  (`play.on`, `play.tell`), remembered place (localStorage, country metres), whistling for the flying tuk-tuk and boarding it.
- `js/play/solid.js` ground, push, ray, near, moving things, water, `homes()` (houses with rooms take the place of their plain box), `holy`
  (grounds of temples: nobody climbs there). Country metres inside, scene metres at the door.
- `js/play/cells.js` a cell of the generated city becomes boxes, outlines, decks, stairs, trunks, in 8 x 8 blocks as the player comes near.
  `shapes.js` the solids themselves. `soup.js` triangles of a modelled thing become walls and floors, in slices.
- `js/play/places.js` everything modelled by hand: listens to `hooks.shape`, `hooks.copies`, `hooks.props`. Of a place drawn twice (plain from
  afar, fine near by) only the one on show is solid; names in the pattern `AIR` (glow, water, crowds ...) never are.
- `js/play/walk.js` the body: walk, jog, sprint, jump, fall, ledge, vault at a run (jump again on top of a parapet leaps off it), bench, an edge
  to sit on with the legs over it (`brink`), swim, dive, knocked over, walking to a door; `pavement(x, z)`.
- `js/play/camera.js` over the shoulder, first person, calm option, free of walls; changes the shoulder where one side is a wall; `room()` tells
  how far back it could go; `hides()` who stands between lens and body (js/th/folk/index.js thins them out).
- `js/soi.js` small streets laid through the middle of the real gap between houses, in the worker.
  `js/play/around.js` who and what is near.
- `js/play/whistle.js`, `landing.js` the flying tuk-tuk on the ground: finds room, comes, waits, takes you up.
- `js/play/deep.js` what one sees under water, a pass over the picture, loaded with the first bath.
- `js/play/stage/` the game on a small stage of blocks without the city, for page.js.

Lines of this part in files of others: js/engine.js (`hooks.water`; `hooks.shape` called in `stay` with the mesh; `g.heir` in `thin()`; near plane
in a close view), js/hooks.js (water, shape, props, copies), js/props.js, js/temples.js and js/lm/{oldtown,aphiwat,chatuchak,pho} (`hooks.copies`),
js/mod/skywalk.js (stair heads opened in the balustrade), js/rail/shape.js, js/mod/bird.js (`from`), js/traffic/sim.js (cars give way), js/mods.js, js/worker.js (`standing`, `soi`), js/traffic/net.js (`aside` in sois),
js/play/hero/index.js (`climbTime`), js/th/index.js (`stands(x, z)`: is the hand-made place here built?), js/land/plants.js (nothing grows in the
old area of Bangkok), js/mod/signs.js (`firm`), js/th/folk/{index,close}.js (`thin`), js/traffic/sim.js (a vehicle
has its angle from the start), js/hero/furniture.js (cabinets are solid), js/engine.js `drawMirror` (an eye lower than the street: the river is cut
out on the water itself).

## How to look at it
Without a picture, from the root of the checkout, in seconds on a free machine:
- `node tools/test/solid.mjs` strolls through Yaowarat and Siam: never in a wall, never through a bridge.
- `node tools/test/walk.mjs` the body on a small stage, then Yaowarat, landing places, the river.
- `node tools/test/hills.mjs` the same on slopes (Doi Suthep, Chiang Mai). `soup.mjs` triangles to blocks. `play.mjs` all changes of mode.
- `node tools/test/places.mjs` one can walk up to the skywalk and into the courts of Wat Pho. With `SITE x z reach step` it prints a plan of all
  that can be reached on foot from there (a digit is the height in metres, blank is wall) and lists drops of more than a metre. SITE is one or
  more of js/lm/*, skywalk, mbk, paragon, square, central ...: `node tools/test/places.mjs pho -4090 -170 175 2.2`.
- `node tools/dev/walk/solids.mjs sites=pho at=-4090,-170,1,12,0.5` a close map; `line=` tells why a walker is stopped.
- `S/tools/links.sh walk` imports without an export.
- `node tools/test/page.mjs 100.5095,13.7408,120,60,22,8` the whole page on a card that draws nothing.
- `node tools/dev/walk/ingame.mjs lon,lat[,yaw] "js" ...` **plays the whole real game in Node**, 40 s to stand, then any number of steps: `await
  go(3, { move: [0, 1], run: 1 }); return state()`, `map(30, 1)`, `cost()`. Try every route here before asking for a picture.
- `node tools/dev/walk/feel.mjs [seed]` seconds to start, stop and turn, gaps jumped, jerks of the camera.
- `node --import ./tools/dev/drive/hook-game.mjs tools/dev/walk/lanes.mjs [list]` which points of small streets are blocked, by what.

With pictures:
- stage: `node S/tools/page.js walk S/shots/walk-s1.png js/play/stage/index.html --n 3 --w 560 --h 360 --max 240 "await put(0,3,90);await go(.5)"
  "await go(1.2,{move:[0,1]})" "await put(0,-4,90);await go(1,{move:[0,1]});await go(2.5,{use:true})" "play.whistle();await go(5)"`
- city: `node S/tools/play.js walk S/shots/walk-3.png --at 100.5095,13.7408 --hour 16.8 --w 640 --h 360 --n 5 "map=24,1; 3 w; shot=run;
  js=return play.whistle(); 3.2; shot=comes; 2.4; shot=stands; 3; shot=aloft; js=return play.mode"`. `map=` and `js=` cost nothing.

## Seen, and never seen
- Seen in the page, small and with the simple picture: Yaowarat by day (crowd, traffic, whistle, tuk-tuk), getting into a parked car there; Chiang
  Mai's old town at a run; Wat Chedi Luang from the street up the stairs into the hall; the Siam skywalk
  at night in the rain, up the stairs and along the deck; the tuk-tuk whistled for, boarded and flown over Yaowarat; sitting on the river wall at
  Tha Tien, legs over the water; swimming and diving there; a phone held upright in Chiang Mai.
- Played in Node only: a scooter, a boat, benches. Nothing has been seen on a real graphics card or a real phone.
- For the skywalk start on its stairs, not on the road before them: `js=play.enter('foot',{x:1133.6,z:18.6,y:1.7,yaw:Math.PI/2})`.
- Over the edge of Bangkok (js/border.js): `node tools/dev/walk/edge.mjs west 4000` (north, east) walks the streets that lead across and says where
  the ground jumps. 11 streets at three places: 7 carry one 90 m out, 2 more to 77 m, 2 end or turn before; the largest step was .17 m in a street
  (.49 m into a canal). Seen on foot and on a scooter at 13.8 N in the west, the north and the east: no gap. On the city side in the east the grass has a jagged edge.
- Arriving on foot without `y`: where a place has taken the map's streets away (`kept(..., 'road')`) the very spot is taken, else the pavement.
- In and out: `node tools/dev/walk/inout.mjs lon,lat ride [view]` prints the largest step of the camera from one frame to the next. It used to cut
  (2.5 m and 23 degrees for a scooter); now it glides (`glide`, whenever `cut()` gets no direction) and looks where it looked. Seen: scooter in all
  three views before that change, longtail boat after it, both ways.
- Shops and stairs: `node tools/dev/walk/doorways.mjs lon,lat` lists doors one can go through and stairs, ready for play.js. Seen in Chiang Mai: through
  a grocer's (`x:-6868.4,z:2628.1,yaw:-1.518`) and up the stairs of a teak house (`x:-6905.9,z:2562,yaw:-1.449`; give `y: solid.bare(x, z)`). On steep
  stairs at a jog the swinging foot flew up through the back: lines for js/play/hero/gait.js sent to `hero`.
- Animals answer the player in the running game (Node, Sanam Luang and Chiang Mai): pigeons and sparrows go up at 2 to 5 m walking, 8 to 10 m running;
  dogs used to be run through and now leap aside (`runner` in js/th/animals). Not seen in a picture.
- Postcards: `shots/walk-1.jpg` (river wall), `walk-2.jpg` (skywalk in the rain; the trains' clock put forward to bring one in), `walk-3.jpg` (Yaowarat).
- Under water: `shots/walk-4.jpg` (Chao Phraya, just below the surface and deeper), `walk-5.jpg` (reef of Ko Tao: `--at 99.83173,10.12455`, enter with
  `{x:5622,z:701,y:0,yaw:1.5}`).
- Narrow gaps: `shots/walk-6.jpg` (Yaowarat, through a gap .96 m wide and back). Between two walls the camera stands 1.6 m away, nearly straight behind
  and feels less for walls beside it (`snug` in js/play/camera.js); beside the shoulder it was pressed to .6 m and the player fell out of the picture.
- Nothing loose stands between lens and player. `uVeil` and `uWide` are set in js/play/index.js, on foot over the shoulder and behind a vehicle.
  `veiled(P)` in js/shade/common.js leaves out, dot by dot, what lies in a cone from the lens to the player, and whatever comes nearer to the lens than .8 m, so
  that the near limit cuts nothing open. Used by: shade/tree.js, shade/land-plants.js, roadside/shade.js, hero/furniture.js, mod/signs.js,
  folk/things.js, and only the cloth of hero/solid.js. `unveiled(P)` in js/traffic/gait.js leaves out whole people; the finer bodies have `hides`.
  `bareLimb` in shade/tree.js: a limb at eye level goes where the leaves give way. Walls, houses and js/th/kit are not in it: there the camera comes nearer.
  `shots/walk-7.jpg` Yaowarat in the rain, `walk-8.jpg` hills by Pai (with the trees as they were before the new kinds): each pair with and without.
- Tanks, plants and upright signs of js/mod/signs.js and the tanks of js/th/houses are solid; `walk-9.jpg`: the tank in Hat Yai, before, against and behind it.
- With less than about 1.3 m of room behind, the camera rises at most half a metre and tilts down (`dip` in js/play/camera.js) so that the head stays in the
  picture; from 9 degrees upwards the player's own look counts more and more, from 26 degrees on only that. `feel.mjs` counts it: head below the picture
  16.6 % of a walk through narrow lanes before, 4.9 % now, and the samples of that rest were all looks upwards; .9 % and 0 in wider ones.
- `walk-10.jpg`: the same rule with the new trees by Pai, with and without: a trunk (second pair) and undergrowth (fourth). A bare limb was not met there yet.
- Boards overhead (landing, porch) no longer lift the camera on top of them while the player walks below; `walk-11.jpg`, under a teak house in Chiang Mai.
- What the rule costs: with and without it in turn, software renderer, 640 x 360: medians 2 to 7 % apart, single frames scatter by a fifth and more.
  On a real card or a phone it has not been measured.
- Seen from inside a car in Yaowarat: people beside the windscreen stay whole and make way when it drives off. Nobody stood right before it.
- Coming down from the air (js/play/descent.js): while the ground is on its way the picture stays in the free air where the flight was, or begins 70 m over a
  place more than 400 m away; then it comes down behind the player on a curve tested against everything solid. Waiting goes by the clock on the wall,
  not by steps of the game. `play.hover(x, z)`: the same before it is known on which street (the button "Walk" asks for one first).
  Walls and floors were built for 2 ms a picture, however long a picture took: now a sixteenth of the time, and `solid.hurry` round a landing.
  `node tools/dev/walk/landing.mjs` (FPS=1 too) checks each frame for being inside or passing through something; `firstwalk.cjs` is a visitor's first minute in
  the browser: pressed over Siam, player there after 6.5 s and the picture behind them after 16.5 s, at a picture every 1.5 s; `walk-12.jpg`.
- `pavement()` round Siam asks the measured ground for a kerb (the roads there are wider than the map's lines); elsewhere it avoids the strip between two
  carriageways where the other side is better. Near Ratchadamnoen 25 of 414 places are still on such a strip and 28 on a roadway.
- Goods on the pavement (fridges, shelves, cartons, tables, racks) are solid: `BODY` in js/mod/signs.js, by the way of the fences (`rails`, `firm`).
  Only in the page: node play has no js/mods.js. 
- `inout.mjs` used to hold the view key down, so all its figures for `inside` and `bonnet` before that repair are wrong. Now: out .24 m a frame at most,
  in again to the eyes is a cut on purpose.
- The five old views from the air beside the live city: `tools/dev/frames/views.sh`, `compare.py`. The same but for house fronts near Yaowarat at
  night, where walls with lit windows have become blind plaster (rules of the houses, not of this part).

## Numbers
- Jog reached in .48 s, sprint in another .48 s; from sprint to rest .53 s and 1.5 m; turning round .53 s jogging, .8 s sprinting. Gaps of 4 m from
  bare roof to bare roof, 3.5 m between parapets.
- A whole step on the processor in Node, shared machine, Yaowarat: 7.3 ms at 30 pictures a second, 6.3 at 60 (one in twenty over 10); it was 10 at
  30. Of that traffic about 2.5, people 1.3, animals 1, streaming 1, play .6. No measurement on a real graphics card exists.
- Profile: `FPS=60 node --cpu-prof tools/dev/walk/ingame.mjs ...`; the lines it blames are wrong after inlining, so check with a stopwatch.
- Triangles on foot at a jog, worst frame of 4 s (`tools/test/tris.mjs ... --drive 20`, one slice of shadow, the simple picture): Yaowarat 3.7
  million, skywalk at Siam 3.4, river wall 2.3 and up to 3.5 with the mirror; 250 to 480 calls. Stills at full quality draw 5 to 6.7 million.
- Small streets cost 100 to 200 ms of the 1.4 to 1.7 s a tile of an old town takes in the worker.

## Known faults, worst first
1. Small streets: of 1,997 points inside something near Yaowarat 509 are left. `OUTLINES.md` says what each cure would bring: exact outlines
   free at most 188 of the 477 that houses block, for the rest the line of the street itself runs through a house. Awaits a decision.
2. In gaps under two metres, either way, the camera stays close behind (1.6 m) until there have been 3 s of open space (`snug` in
   js/play/camera.js). In the tightest quarter (`feel.mjs 123`) it swings in or out about half as often as before; the numbers are in the commit.
   What snaps are left come from a corner between camera and player. With the back to a wall and the view across the gap one sees plaster.
3. Under water there is one water: js/th/animals/deep.js draws murk, surface and shafts (it runs first, whichever file came first), js/play/deep.js
   lays over it the bubbles and, on Bangkok's old map only, a bed: flat, at the height of the ground below the eye. Its own plainer water comes on when
   the animals are off (not looked at again since). `uMurk` and `EATS` are shared: colours of river and sea are set in js/th/animals/deep.js alone.
   While the player swims (`swims` in js/engine.js) the river is cut out on the water itself from .34 m above the street down, else a white strip shows.
4. Copies in js/lm are solid only where `hooks.copies` is called (oldtown, aphiwat, chatuchak, pho, temples). silom, river, bridges, elephant,
   chatuchak, aphiwat, lumphini and shrewsbury have had no plan printed since the rule of the one on show.
5. The plans of the palace and the old town are coarse (step 4 to 5 m): single closed gates may hide there.
6. The box of a skywalk or temple wall is up to 0.4 m thicker than the drawing; a camera in a narrow gallery comes very close.
7. `isHoly` covers pho, arun, palace and the 1500 generated temples (22 m round each). New temples in js/th must add their own box to `solid.holy`.
8. Reactions of people: they step aside and cars brake and hoot; dogs and pigeons do nothing here.

## Decisions and dead ends
- Not one mesh for collisions: a grid of 2D shapes with heights is quicker and runs in Node. Triangles only pass through `soup.js`.
- `thin()` in the engine throws the original geometry away when the packed copy arrives; the solids listen for that, hence `g.heir`.
- `AIR` needs word boundaries: `sky` once removed the skywalk.
- A thing drawn twice cannot be told by its name; the visibility of its mesh is asked twelve frames apart, within 120 m.
- `play.enter('fly')` from foot whistles first; asked again, or with `sudden`, it goes at once. Leaving the tuk-tuk leaves it standing.
- The first cell-shaped maps by eye found more faults than any picture: closed gates, stairs behind a balustrade.
- Random strolls are seeded. Anything two players see alike is a pure function of place and js/play/online/clock.js.

## Between the parts
- For `drive`: `push(..., me === false)` and `ground` with `out.fixed` ignore what moves (a vehicle stood on its own box). It owns drive.js,
  vehicles.js, wheels*.js; seams in js/play/garage/SEAMS.md. Getting in is shared: walk to the door here, the seat there. Not yet seen together.
- For `hero`: state goes over by `hero.pose(state, dt)`, `hero.sit(ride, dt)`. Still to tell: `seat` (height of a bench under the hips) and a wish
  for an act `whistle`; unknown acts are ignored.
- For `hud`: it reads `play.offer`; events `whistle` and `board` are new; the button "fly" on foot should say that the tuk-tuk is coming.
- For `houses`: `solid.homes(cell, name, { boxes, rings, solids })`, rows of 8 numbers, `null` makes the house plain again.
- For whoever builds a place: things added with `stay` are solid by themselves; copies need one line `hooks.copies`; a kit in js/th should be
  checked with a plan before anybody asks for a picture.

## The next steps
1. The rest of the lanes with `mapdata`; then count again with lanes.mjs.
2. The stairs of a teak house: going up was looked at with the new gait and is good, going down not yet; a house with a real upper floor (there is none yet).
3. In and out of a car seen from inside, and with a passer-by in the way.
4. Plans for the sites of fault 4 and for every place in js/th.
5. A vendor who looks up; the pigeons and dogs in a picture.
6. The cost of a step and of a frame on a real machine and a real phone.

Postcards to aim for: 1. golden hour in Yaowarat, low over the shoulder in a side street, steam and signs in front, the sun at its end.
2. Night rain on the skywalk at Siam, neon in the wet deck, a train coming in. 3. Close: sitting on the river wall at Tha Tien, feet over the water,
Wat Arun beyond.
- After 20 s at the latest the player stands, on coarse ground if need be. A house that arrives later puts them out beside it (`blind`/`early` in
  js/play/index.js; the test at the end of tools/test/play.mjs fails without it).
- In a conversation (`manners.with`) the wide opening of `veiled()` closes and only what covers one of the two faces gives way: `uTalk`, `facing()`, a cone
  as wide as the head at every distance. Whoever is spoken to never thins out. Picture: `docs/thailand/shots/walk-13.jpg`.
- From the opening flight: it flies on until the street is found, `play.hover()` takes the camera BEFORE the flight is left (leaving it throws the picture
  up to the height of the map), `down()` keeps that beginning. The curve comes in from behind and flat first (`find` in descent.js); landing.mjs prints how
  steeply it looks down in the last 6 m. The row of pictures: `docs/thailand/shots/walk-12.jpg` (tools/dev/walk/firstwalk.cjs).
- Where one begins is chosen by js/play/spot.js: `faults()` counts what is wrong with a place (carriageway, strip between two carriageways, no room for the
  camera behind, less than 14 m of view, over 195 m from the flight), `choose()` takes the best within a few steps, and six places seen with one's own
  eyes (`KNOWN`) where the kerbs round Siam are not known yet or nothing else is any good. `raise()` in js/hero/ground.js makes the kerbs in the first step,
  without a canvas, so Node knows them too. **Before every push: `node tools/test/landings.mjs`** (9 min; `4` tries every fourth place, 3 min; `-v` names each
  failure). It takes 240 moments of the opening flight, with the district and without. Before: 90 and 145 bad; now 0 and 0. Sun is preferred, not
  demanded, and the test does not look at it. Anything new that is solid near one of the six places can spoil it: look at the test.
- Whoever lies on the ground with a wall behind the camera is seen from further up (`rise`), or the picture is taken from inside their shirt. Picture: `docs/thailand/shots/walk-14.jpg`. Weak:
  the falling body goes through what stands on the pavement (bottles, crates); only where it stands is tested.
- Falling leaves (js/sky/drift.js) keep a metre from the lens and are whole from 2.4 m on.
- Over the edge of a cliff and up again (js/play/brink.js): a place.js says `back: [{ poly: [[x, z], ...], below: -12, to: [x, z, bearing] }]`, in its own
  metres and heights over its zero, `bearing` in degrees clockwise from its -z (270 is west with yaw 0). Only after a fall on foot of 4 m and more that began
  above `below` inside `poly`; they lie there for 1.3 s first. Then `node tools/places.mjs`. Pictures: `docs/thailand/shots/walk-15.jpg`. Not at the
  wheel yet, and the dark itself has only been tested in Node, not seen in a browser.
- After a far jump the picture stays in the cloud until there is land to be seen over there (js/clouds.js), 25 real seconds at the longest, with a line that
  says what it waits for: on foot, in flight (`journey()` in js/controls.js) and for a jump without a journey (`cover()`). Whoever has something else that must
  stand first adds it: `need(id, [English, Thai], (x, z) => true when it is there)`. In Bangkok's own ground nothing waits. `land.shown()` is the measure: the
  wide windows of the land half out, not all of it, for that took three times as long. Test: `node tools/test/clouds.mjs`; in a browser with late files:
  `HOW=foot LAG=2 node tools/dev/walk/farjump.cjs walk OUT.png` (`HOW=fly` takes 7 min without a graphics card). Pictures: `docs/thailand/shots/walk-16.jpg`.
  At the wheel: not looked at.
- A press of "use" while the offer is gone for a moment (one is set down anew when ground made by hand arrives) is kept for half a second (`press()` in
  js/play/index.js) and goes to the same offer within 3 m: same id, words and `of`. Whoever offers several things of one name should say which it is with
  `of`. Tests: the end of tools/test/play.mjs, and `ONCE=1 node tools/test/rides.mjs doi-suthep` with a single press in that very moment.
- Between two railings the camera comes closer and higher (`narrow`, `bridge` in js/play/camera.js). It costs 5 us, five times a second. It has to stay narrow
  for a second and then be clearly over, or the camera goes in and out between the stalls of a market: over 140 s of walking in Yaowarat it turned back
  10 times before that and 4 times now.
- In a long fall the camera goes along (`fall` from `camera()` in js/play/index.js): it used to hang 1.5 m behind, and the player was below the lower edge of
  the picture until he landed. Test: the end of tools/test/play.mjs. The blink of dark after the cliff of Phu Kradueng was seen in a browser
  (`node tools/dev/walk/blink.cjs walk OUT.png`, docs/thailand/shots/walk-17.jpg): dark all over, no old picture shining through, and the lid is gone after.
- **E in the air** (`js/play/below.js`, called from `ways()` and `airborne()` in js/play/index.js): it looks for whatever one can stand on within 50 m below and
  30 m round, finds a free curve down of 1.2 to 2.1 s (`settle()` in js/bird/flight.js), and the player gets off beside the tuk-tuk, looking where it does not
  fill the picture. Over water one jumps in and it flies off by itself. The hint (`play.offer` with the id `down`, shown by `.h-ask` in the air too) says what
  will happen. If what is solid has not come yet, the picture waits in the air as from the map. Roofs that stand on temple grounds are left out.
  Test: `node tools/test/below.mjs [region]`, about 180 landings from 7, 20 and 35 m in nine regions. In a browser: `tools/dev/walk/getoff.cjs`.
- **Roofs of houses with rooms**: `solid.homes()` used to take the plain house away with its roof, and whoever stood on it fell into the house. Now the
  uppermost 15 cm stay (`hollow()` in js/play/solid.js).
- `tools/test/landings.mjs` was red in one run of several: a kiosk 10 m away stood between the three rays with which `spot.choose()` looks for a free view, and
  that place only won when the clock ended the search at a certain moment. Now seven rays (`FAN`). The test prints every bad landing with its number, the
  street, how much of the search was done and what the search itself thought; `MS=11,40` makes the search end as on a slower machine. There is no seed, only
  the clock. 20 runs with 15 different limits: 0 bad.
- **The search for a landing goes on in slices** (`look()`, `stand()`, `slice()` in js/play/below.js): 0.7 ms of a picture, on a slow machine a sixteenth of
  it. The old words stay until it is done, half a second at most; over open water they need no search (`sea()`). When E is pressed the place the hint meant
  is taken if the way there is free, else all is searched at once (2 to 13 ms). Where one gets off, the dear part, is chosen while the tuk-tuk comes down.
- **Something may come where it is about to land**: places made by hand are there later than the houses (the market hall of Maeklong). Until all of them
  round there stand, E waits in the air as from the map; and on the way down `stays()` looks every 0.15 s whether the place is still free, else it goes
  elsewhere. below.mjs puts a hall there on purpose ("a hall comes"). Pictures: walk-19.jpg.
- **Off the flying tuk-tuk the camera goes round it** (`shy()` and `round()` in js/play/descent.js): it used to be blended in a straight line across the roof,
  which filled up to a third of the picture. Leaving the flight puts the camera back over the map, so `play.enter` keeps where it was (`eye`). In and out of
  vehicles the glide in js/play/camera.js takes a bow as well (`bow()`). Measure: `node tools/dev/walk/swing.mjs lon,lat metres headings`. Picture: walk-20.jpg.
- A far jump at the wheel: the picture hangs over the place as it does on foot (`seat` in the pilot of js/play/index.js) until the vehicle stands, and comes down
  behind it. The cloud waits for the houses too (`need('houses')` in js/play/index.js, 15 s at most, 25 s in all; then one may still see bare ground from above).
  `HOW=drive node tools/dev/walk/farjump.cjs`. Pictures: walk-21.jpg (before that, with the land 6 s late), walk-27.jpg.
- Something close behind a vehicle: the chase camera rises over it (up to 5 m for a bus 0.7 m behind) instead of coming forward. Measured with a tuk-tuk, a van and a bus closing in to 0.7 m: no step over 0.45 m.
- The flying tuk-tuk with a wall behind it: the camera (js/mod/bird.js, `WAYS`) goes over it or to its side. Before, it stayed 1.8 m behind, inside the sign. Weak:
  flying through a station and out of it the camera is still about 2 m off for up to half a second while it swings round. Seen at Siam only. Picture: walk-22.jpg.
- Arriving on boats: `node tools/dev/walk/deckdark.cjs walk OUT.png` jumps to Richelieu, Sail Rock and the lotus lake as the menu does and writes down every picture. On Richelieu's
  boat the camera rose into the roof, which was drawn but not solid (js/th/sail-rock/boat.js): walk-31.jpg, after. No arrival there needs the blink of dark: the camera finds a way in
  from the side. The dark under a wide deck has been played in Node only (tools/test/play.mjs), its look seen at the cliff (walk-17.jpg). What is drawn overhead has to be solid.
- Crouching: C, the left stick of a gamepad pressed, or the offer "Kneel down" at a place that marks something low: `low(P, [[x, z, r, floor, { en, th }]])` of js/play/low.js in its
  build(). `walk.duck(on)`, `body.duck`, `body.low` 0..1. Eyes at 0.8 m when one looks through them (V), 0.85 m/s, up by the key, a jump or running, only where there is room over
  the head. The figure itself (js/play/hero/modes.js) goes no lower than eyes at 1.24 m, so it needs 1.42 m of height (`SHORT`). walk-30.jpg: Mahathat's head in the roots, the kiln.
- A seat may bring its own offer for the key: `seat.offer = () => ({ id, en, th, go })`, `busy: true` without go for "not now", null for "Stand up".
- Cars and somebody on foot: all drivers within 34 m look out for them (js/traffic/sim.js `giveWay()`; before, only those at a junction did), also for who will be in their lane by
  the time they get there. In the first 180 s on foot, over all visits (`play.newcomer()`, localStorage `flyaround.walked`), nobody is run over and cars brake as hard as it takes.
  Later whoever is hit reads "A car. Look right first." and after a blink of dark stands where they last stood beside the road (`aid()`).
  Measure: tools/dev/walk/crossing.js. Straight ahead from `START` for 28 s: walk-29.jpg, past the stop and the stairs to the signal at Rama I Road, never on the carriageway.
- The first picture of a newcomer (`START` in js/play/spot.js) is the pavement of Henri Dunant Road, [520.5, -30, 0.175]. The others that were looked at: [520, 0, 0.6] (emptier, an
  advertising column in the middle) and [520, 120, 1.18] (the temple across the street, no Skytrain). At 9, 16.5 and 19 h: walk-23.jpg (one column each), upright: walk-24.jpg (first
  and third place), the way there from the opening flight: walk-25.jpg. People walk past, so somebody may come nearer than 3 m.
- Whoever comes nearer to the lens than 0.7 of its distance to the player (1.2 m at least, 2.1 m at most) dissolves by dots: js/traffic/gait.js and js/th/folk/index.js, the same
  rule in both. Picture: walk-26.jpg, the third.
- E in the air before a place has been found: 6 ms of search at once, the rest in the next pictures (`seek()` in js/play/index.js, `hasty`). When something comes in the way during
  the descent (`settling()`) the search for another place is still done in one go.
- New cars on wide roads (`room()` of vehicles.js): 32 roads at Henri Dunant, Sukhumvit, Vibhavadi, Korat and Ratchadamnoen, all in a lane and the right way round. Measure:
  tools/dev/walk/newcars.js.
- Coming from afar (`roam`): `choose()` on foot looks along the street it stands beside, this way or that, and keeps off stands; `wheel()` at the wheel takes a road of at least
  5.5 m within 60 m, if there is one, under open sky, not against a one-way street. Both ask `clutter()`: is anything between lens and player, within 2 m of the lens, or filling
  the picture? They wait for the poles and stands too (`furnished()`). Measure: tools/dev/walk/firstlook.js. Of 20 famous places the lens was not free at 5 at the wheel before (false alarms among them), at none
  now; on foot at 5, now at 1 (Phuket town: walls within 2 m, none in the picture). No road of 5.5 m near: Wat Arun, Phuket town, Ao Nang, Ko Samui's middle, Chiang Khan.
  firstlook.js says "hidden" wrongly where a road is cut into a slope: its rays know the hill as it was. Picture: walk-28.jpg.
- The roof of the motorcycle taxis' stand and the `carport` (js/th/roadside/solids.js) are not solid: one walks through.
- The places in KNOWN of js/play/spot.js are fixed points: when something is built there, tools/test/landings.mjs says "no view" (the stairs of the walkway did that to two of them).
- Whether cars drive at a place says `among(x, z, y)` in js/play/lanes.js, from the traffic's own carriageways: solid.street() knows one line for a wide road. Asked by pavement(),
  spot.faults(), landing(), below.js, the driver who gets out (vehicles.js) and the scenes of the stories (`aside`). Test: tools/test/lanes.mjs. Not yet asked: js/th/folk.
- Who flies through leaves or brushes a girder may still land: a way that begins inside something is free for its first third (`caught` in below.js).
- **`solid.street()` does not know every carriageway**: a wide road is one line on the map, and js/traffic/net.js makes two of it (`divided`), so beside
  Rama I Road one got off among motorbikes, 10 m from "the street". below.js now asks the traffic's own streets (`gather()`, `road()`). Ordinary landings
  (spot.js) never stand on asphalt and were not affected. Whoever asks solid.street "is this a road?" should know it.
- **Lids**: see NEWS and the head of `lids()` in js/th/kit/solids.js. 2.4 m over a floor walls end for shoulders (TALL), 3.7 m for the lens (LENS). They add 4 % to the shapes of all places. What tools/test/overhead.mjs
  lets pass (`FEW`): up to 5 of 48 looks round one spot that end behind a board or in the corner of a rock (Bua Tong's lime, the boards of Hua Hin). It does not know trees, the houses of js/th/houses and Bangkok's own places.
- **Restart** (`stood`, `again()`, `late` in js/play/index.js): first on what lies there, and once the place stands on its own floor; the second try used to ask whether the ground under the feet was finished,
  not the ground at the goal. If the right spot was found at once only the height changes, the view stays. Seen in tools/dev/walk/restart.cjs on a phone page: hot waterfall, Trang, Richelieu, Maeklong, Sakae Krang, Phu Thok.
- **Lumphini**: its mound and its 13 bridges are one shape that throws no shadow and is no flat ground; `stay()` hands neither to the solids, so one sank to the neck and walked through the bridges, on every
  machine. js/lm/lumphini/ground.js tells `hooks.shape` itself now, as the skywalk does. Whoever draws ground with `stay(g, m, null, 0, name)` has to do the same. The hut on the mound stood in it up to its eaves.
  From the lake the flat lawn hung overhead: it is cut out by a stencil that is right only for an eye above it.
- **Crouching is a squat now** (from `hero`): 1.2 m of room are enough once one is down (SHORT), 1.42 m on the way (BENT, js/play/walk.js). tools/test/walk.mjs goes under boards at 1.3 m.
- tools/test/below.mjs calls one of 31 ways down in Chiang Mai too slow: 2.4 s from 35 m, the limit is 2.3. The landing is right; left as it is.
- **Cars behind a walker in a soi** (js/traffic/sim.js, `meets()` and `fits()`): they go round whoever stands or walks there if the street is wide enough and nobody comes the other way, also on the other side of them; behind somebody who runs they stay. In lanes of 3.3 m there is no room past the middle: they stop and hoot. Measure: tools/dev/walk/soi.js; whether anybody is run over: crossing.js.
- **Camera below an edge** (js/play/camera.js, `ledge()`): in a pit or under a quay, where a step of 0.9 m or more behind hides the chest, it stays on the player's side of the edge instead of looking through the railing above. Stairs, slopes and stalls do not count. Seen in the kiln pit of Sangkhalok only.
- **Back to a wall** (js/play/camera.js, the line after `dip`): the look goes down by at most 26 degrees more than the player tilts it. Before, it looked 58 degrees down at the floor only to keep the head in the picture.
- Creeping seen under the house on posts of village-wat (15.6, -37.2 towards +z, 1.44 m of room). Other low ways: koh-kret, river-south, sail-rock, sukhothai-mahathat.
- Cars in lanes of 3.3 m (Chiang Mai): they pass whoever keeps to the edge; in the middle there is no room, that is no fault.
- **Stairs inside a house** (js/play/camera.js; measured with tools/dev/walk/stairs.js in the teak house of Phrae, down and up): the camera jumped by up to 1.4 m in one frame, because its 16 cm of air touched the handrail at a flat angle. Now only what is within 10 cm of the line to the lens (LENS) moves it in at once, the rest within a fifth of a second; and a floor with a storey under it no longer lifts it up while the head is below. Worst now 0.2 to 0.47 m, upwards at the edge of the ceiling. The price: for a moment the lens cuts into the handrail.
- The roofs of the motorcycle-taxi stand and the carport are solid by now (js/th/roadside/solids.js).
