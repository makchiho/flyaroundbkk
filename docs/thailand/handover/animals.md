# Animals: state of the part

Everything alive that is neither person nor plant, `js/th/animals/`. Bodies grown in code, movement worked out in code, nothing downloaded.

**In one line:** 36 kinds are modelled and move, the whole country knows who lives where, the logic is tested in Node, and **the living world has never been drawn in a browser**. This branch switches it on (one line in `js/mods.js`). Take the first picture before it goes into `thailand`; if it is not ready, take `animals` out of `mods` there.

## Files
| file | what |
| --- | --- |
| `field.js`, `flesh.js`, `worker.js` | from a kind's `shape(b)` (round forms melted together) to a skin with bones, in three levels of detail; `loose()` for kinds put together from rows of points. Runs in a worker, one kind at a time, on demand |
| `rig.js` | `Rig` for walkers (pose vector `P`, foot offsets `F`, legs solved to the ground), `Loose` for snakes, fish, crabs, frogs, gibbons (`K.swing`: every bone swings with `P.beat`) |
| `gait.js` | `Feet`: walk, trot, gallop; a foot that stands does not move |
| `shade.js`, `show.js` | skin, fur, feathers, scales, eyes; bodies instanced, all bones in one texture (96 at a time, 48 on phones), soft shadows from a sheet of small silhouettes |
| `water.js` | what is under the surface is drawn on the surface where its light breaks through; works with any water |
| `swarm.js` | small and many: birds, bats, butterflies, fish, glow points. Three herds, four draw calls |
| `habitat.js` | `KIND` table: who lives on what ground, when they do what. `settle` a square of 128 m, `plan` its places, `where` is member m at second T. Pure |
| `sites.js` | known places by lon, lat: parks, elephants, macaques, fireflies, bat caves, swallow roosts, catfish piers, reefs, dolphins, whale sharks |
| `life.js` | `Beast`: follows `where`, answers to the player, vehicles, food; posture, gaze, tail, ears, blinking. Pure |
| `flocks.js`, `swimmers.js` | paths of all that stays in the air or in the water, functions of the clock |
| `reef.js` | corals: seven sorts, four draw calls, only near a reef |
| `world.js` | the only file that asks land, solid, cables and lamps |
| `index.js` | squares come and go, drawing, sounds, `play.animals` |
| `kinds/` | the kinds; `kinds/index.js` lists them with their coats |
| `test.html`, `test.js` | empty stage: `look`, `put`, `shot` |

For the others: `play.animals.near(x, z, r)` -> `[{ id, kind, en, th, x, y, z, d, can, doing }]`; `play.animals.act(id, 'feed' | 'pet' | 'photo')`; `play.on('animal', f)` with `what`: fed, petted, met, snatched. The use key offers to stroke dogs, cats, cattle. Large animals are boxes in `play.movers` and `Tr.sim.guests`, so cars wait. A macaque snatches when `play.body.act` is eat or drink.

Lines in files of others: `js/mods.js` (import, `mods`), `tools/build.mjs` (worker), `js/lights.js` (exports `lampSets`), `js/mod/cables.js` (exports `sets`).

## How to look
```
node tools/test/animals.mjs                                   # 1 min: same twice, no leaps, feet, joints, cars, numbers
node tools/test/animalsglsl.mjs                               # 10 s: every shader through glslangValidator (apt: glslang-tools)
node tools/test/page.mjs                                      # 2 min: the whole page on a card that draws nothing
tools/dev/animals/kinds.sh out.png "-40,12" 2.2 '' dog cow    # shapes without a browser, 10 s a kind
tools/dev/animals/poses.sh dog out.png "-40,14,2.2,0,.2,0" sit lie "v1.2@.25"
node tools/dev/animals/dry.mjs "Karon,98.293,7.846,7"         # whole part on the real ground, no picture: who, how many, ms
node S/tools/page.js animals S/shots/a.png js/th/animals/test.html --w 900 --h 560 --n 3 \
  "await look('elephant',{yaw:-45,pit:4})" "await look('dog',{row:6,sets:1,gap:.9,dist:4,marks:1})" "await look('reef',{row:4,sets:1})"
node S/tools/render.js animals S/shots/c.png --lite --n 6 --js "$(cat tools/dev/animals/seek.js)" \
  "100.4875,13.7265,30,30,12,1 @9.3 dog #await seek('dog',{d:3.2,yaw:35,pit:12})"
```
The drawings without a browser show form and base colours, **not** the patterns, relief and gloss of the shaders (stripes, scars, scales, wrinkles).

## Seen, and not seen
- **Seen in a browser** (`shots/animals-browser-old.jpg`): dog, buffalo, elephant and macaque on the empty stage, all in an older version. Elephant and buffalo skin was far too deep and shiny there, one ear edge stood up. Since then: relief cut, its slope limited, roughness raised where it is steep, ear rim lowered, buffalo belly and neck heavier. **That repair has not been seen in a browser.**
- **Seen without a browser** (`shots/animals-shapes|beasts|low|sea|poses.jpg`): the form of nearly every kind, egret in flight and hunting too. Best: buffalo, cow, goat, deer, macaque, gibbon, monitor, whale shark.
- **Never seen at all:** `swarm.js` and `reef.js` (the corals; the kind `reef` is a fish), the coats with `marks` (scars, patches, brindle, tabby), half-folded ears, sight through water, fireflies, bats, swallows on wires, geckos on walls, squirrels on cables, anything in the city or the country, by night, in rain.
- **Tested in Node:** soles slide 0.00 mm; dogs, cats, hens, macaques and goats leap clear of a car at 14 m/s; the same square twice gives the same animals; no jumps. `dry.mjs` was run at Chiang Mai, Karon, Racha and Doi Suthep, with stubs for engine, sound and weather.
- **Shaders:** all 44 compile, also in the version for Windows, and every uniform of the herds and corals is given. The first run of this check found that all skins would have failed (hash functions defined twice, also in `shade/common.js`): run it after every change to a shader. It says nothing about how things look.
- `page.mjs` starts and moves between frames with the animals switched on; at its spot on Bangkok's rim, on a card that draws nothing.
- After the last merge `animals`, `walk`, `sound`, `jobs`, `worker` and `frame` in `tools/test/` passed (`walk` and `sound` one merge earlier) and `links.sh` is silent.

## Cost
Thinking 2 µs an animal, feet and bones 4 to 5 µs; the whole part 0.3 to 1.3 ms a frame in Node without `solid`'s streets and houses. A body has about 10,700 triangles near, 3,000 at middle distance, 1,000 to 1,800 far, shadow included. Time on a graphics card: not measured. Counted in `dry.mjs`: up to 6,000 on land with few bodies in view, 153,000 and 8 calls over a reef. The budget is 300,000 triangles, 25 calls, 1.5 ms, half on phones. Each kind in view costs a call per level of detail, so many kinds together may pass 25. Look at `play.animals.stat`.

## Known faults, worst first
1. Nothing beyond the empty stage has been drawn (above). The shaders compile, but nobody knows how the small ones and the corals look.
2. Elephant skin: judge it again at 1, 3 and 10 metres before anything else.
3. In Bangkok animals live only within 300 m, where `solid` is ready. Plans made far off in the country are made again when houses arrive, so an animal may change place at about 300 m.
4. The first animal of a kind appears only when its body is grown (seconds); until then nothing stands there.
5. Legs may be too short by up to 30 % of the height for a moment in sharp turns (the test allows it).
6. Lying dog: haunch a little high. Loaf cat has no visible tail. Sleeping ones lie on the ground without pressing into grass.
7. Reef depth: the sea bed in the samples was a flat 3 m round Racha, so reefs all look alike and a whale shark barely fits.
8. Coordinates in `sites.js` are from memory; caves, roosts, piers and sanctuaries are good to some hundred metres. Check with `plan.py`.
9. Lumphini's monitors are drawn by `js/lm/lumphini/`; ours may double them. High pigeon and egret lines over Bangkok are in `js/mod/air.js`.

Not begun: egrets behind the plough (they do follow buffalo), hens leading chicks in a row, nests, dung and tracks, splashes and rings on water, hoof dust, animals on the hud's map, fear of thunder.

## Decisions and dead ends
- Place is a function of clock and square; only the answer to a player differs, and every animal finds back into the common course. Do not use `Math.random()`, and do not store steps: `where` must answer for any second without the ones before.
- `shares` asks `cover`, never the streets: otherwise two players at different distances would settle a square differently.
- `solid.push` gives how far to move, not where to.
- Elephants and deer only in parks with `big: true`: a radius round Doi Suthep put wild elephants into Chiang Mai.
- Vertex animation for the small ones, bones only for what is large on the screen (42 pixels for birds).
- Relief from noise without a limit on its slope glitters. Keep the limit in `shade.js`.

## Who waits for whom
- From us: `missions` and `hud` can use `play.animals` (feeding, photographs). Neither does yet.
- `ayutthaya`: Phra Prang Sam Yot offers 24 points of kind `perch`; `sites()` in `index.js` reads them for the troop 11 m from its middle. Never run with the place standing.
- `sound`: names from `js/sound/names.md` are played through `mod/sound.js`; not heard. `ground`: deeper sea and reef flats would help much.
- `people`, `drive`: vehicles of the player are avoided through `play.movers`.

## The next ten steps
1. `page.js` with elephant, elephant head, buffalo, dogs in six coats, cats, monitor, turtle, whale shark, reef fish. Repair the skin until it is right at one metre.
2. Look at `swarm` and `reef` on the empty stage (`test.js` has no way to show the herds yet) at arm's length and at 30 metres.
3. `render.js --lite` in a Thonburi soi (100.4875, 13.7265): dog asleep, pigeons, cat on a wall, squirrel, geckos at night. Read the console.
4. Check that Bangkok is as before without animals in view, then measure `stat`, triangles, calls and milliseconds.
5. Lopburi: troop on the perches; `play.js` with `act('eat')` and the theft.
6. Chiang Mai fields: buffalo in the wallow with egrets; then a herd on a slope.
7. Phuket: crabs, then under water at a reef; sort out the light down there with `ground`.
8. Dusk: swallows on the wires of Si Lom (October to March only), bats, fireflies at Amphawa.
9. Contact: wet hoof prints, dust, rings and splashes, grass pressed down under sleepers.
10. Drive through a herd and past dogs with `play.js`; phones; then "ready to merge".

**Postcards:** (1) golden hour: buffalo standing in the wallow, wet backs against the sun, egrets lifting off, hills in haze. (2) night: fireflies flashing together in the mangroves of Amphawa, doubled in still water, a gecko on a lit post in front. (3) close enough to touch: an old soi dog asleep on warm tiles, torn ear, whiskers, dust, a scooter wheel behind.
