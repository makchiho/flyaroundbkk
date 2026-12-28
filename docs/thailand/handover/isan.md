# Handover: isan (six places of the north-east)

Six folders `js/th/ID` with `place.js` (plain data) and `index.js` (`build(P)`), made with the kit in `js/th/kit/`. Read `js/th/README.md` first.

## What stands
| place | triangles: far / near (level 1) / more round the eye (level 2) | draws | seen on the real land | walked in the game |
| --- | --- | --- | --- | --- |
| `phanom-rung` | 9.1k / 221k / 77k | 14 | dawn, 17:20, dusk, night | avenue, naga bridge, great stair, gate, as far as the bull |
| `phimai` | 16.5k / 214k / 266k | 16 | 17:20, night | raised way, gate, court, into the hall |
| `that-phanom` | 12.5k / 271k / 426k | 22 | 17:20, dusk, night | street, gate, first court |
| `nong-wang` | 11.1k / 325k / 511k | 26 | 17:20, dusk, night, storm | street, steps, and all the stairs up to the ninth floor |
| `pha-sorn-kaew` | 18.0k / 226k / 181k | 16 | morning, 17:20, dusk | street, court, both stairs up to the images |
| `lotus-lake` | 4.4k / 27k / 5k | 14 | dawn, mist, noon, rain at night | spit, pier, pier house, a swim, and once round in the boat for hire |

Triangles and draws from `tools/test/place.mjs`, which finds all six well. The whole picture in the game cost 40 to 245 draw calls and 0.3 to
2.6 million triangles. Speed on a real graphics card has not been measured.

- `js/th/phanom-rung/khmer.js`: the carved vocabulary of the Khmer places. **Phimai imports it too.**
- `js/th/that-phanom/lao.js`: the lotus-bud tower of the Lao kind. **Nong Wang imports it too.**
- `js/shade/lotus.js`: water lilies on the lake as GLSL, `WAY` (the ring the boats keep open), `BOATS` (where they are, for their wakes). Called by
  `js/shade/land-water.js`, fed by `js/land/sea.js`.
- `js/th/lotus-lake/ride.js`: the boat for hire, mode `lotus` of js/play: 567 m in 2 min 20 s, waits when another boat crosses. `SHORT` in
  `js/shade/lotus.js` is its lane across the ring.
- `js/shade/beam.js`, `js/sky/beam.js`: a low sun through a row of doorways; a place asks with `P.sunway`. `P.sundays` gives a place its own date,
  so that Phanom Rung has the sunrise of 4 April every morning. The sun stands in the doorways from about 6:07 to 6:12.
- Pads take `soil` (the ground there whatever the map says); footpaths of the land's own are gone everywhere since the last merge.
- `tools/dev/isan/tiles.mjs`: which tiles the places need. `ground.mjs`: heights of the raw land in metres of a place. `lotus-glsl.mjs`: compiles the lilies.
- `docs/thailand/shots/isan-1..3.jpg`: the lake at 6:57, Phanom Rung at 6:08, Pha Sorn Kaew at 18:25. All three from the test page, not the game. `isan-4.jpg`: from the boat for hire at seven, in the game.

## How to look at it
`js/th/view.html?place=ID&land=1&h=7`, or in the game `node $S/tools/play.js isan out.png --en EAST,NORTH,YAW --hour 7 "2 w;shot"` in the background.
The game puts a walker on the nearest pavement, up to 60 m from where it was asked to.
Good views: `eye(0,2.62,-21.6,0,3.55,40,40)` at Phanom Rung at 6.127; `look(-3,17,4,60,30,5)` at Pha Sorn Kaew at 18.42.

## Known faults, worst first
1. White walls look blue in the shade towards evening.
2. `phanom-rung` draws 455k triangles from its dearest spot, `sala-kaeo-ku` 484k: little room left there under the 500k. `mandapa` with 104k at level 2 is the dearest part.
3. The boat for hire is not at the same place for friends online: they see one sitting on the water without the boat under one.
4. The engine box of the boats is plain; the boatman sits still.
5. The terraces of the great stair at Phanom Rung are hollow. Nobody arrives in there any more, but nothing fills them.

## What is guessed (say so, or find a source)
- Phanom Rung: heights of walls and porches, worked out from free photographs (named at the top of its `index.js`).
- Phimai: the house beside the red tower, heights of outer wall and gates, single trees.
- That Phanom: heights of the storeys, the ornament (own drawing), insides of the halls, the arch towards the river, the brick stupa.
- Nong Wang: heights of the storeys (ninth floor at 39.6 m), furniture and wall pictures, where the stairs run.
- Nong Wang: the square before the gate (`forecourt.js`: paved way, beds, lamps, two stalls). The lane and the houses round it are the map's.
- Phanom Rung: `way.js`, what stands along the way in from the road (gateposts, sign, ticket window, stalls). Road, main entrance, ticket window and footpath are the map's.
- The lotus lake: the arch between two flowers and the eight metres of path from the road to the court. The road itself is the map's and was seen with its real tile; nobody parks before the arch.
- Pha Sorn Kaew: all heights, all rooms, the ground behind the terrace; the way the images face was worked out from the map and photographs.
- Lotus lake: lay-out of pier, stalls, look-out, great lotus and the boats' way. Real, from the open map: shore and spit, the road, the name.
  The texts on Nong Wang and Pha Sorn Kaew should be read once more by somebody with a source.

## Decisions and dead ends
- Stairs: two risers together must stay under 0.46 m or the walker is held; `stoneSteps` in khmer.js sees to it (riser at most 0.225).
- The post of a rail in line with a step used to make a wall of the whole step (`js/th/kit/solids.js`); test in tools/test/kit.mjs.
- `pavement()` in js/play/walk.js looks for a place under the open sky first, and only then under a roof.
- A place stands on the untouched land at its origin; its own pads count from there and do not lift it. (Until the last day they did: Pha Sorn Kaew floated by 4 m, the floating market sank by 2.6 m.)
- The page has no raw land: `height.raw()` answers from a coarse map there. Only the workers and Node have the tiles.
- `stands()` of js/th/index.js says yes only when walls and floors are in too (`firm()` in kit/place.js), or people arrive under raised floors.
- The far flowers lie in the water's shader, not on a sheet over the water: a sheet a few centimetres above flickers from far.
- `lotus.js` uses `textureLod` because it is called in a branch; Windows does not allow derivatives there. Do not go back to plain look-ups.
- `uLotus.w` is 1 only within 30 km of the pier, so the rest of the country does not pay.
- Lily pads use the ink `cloth`: anything glossy turns white against the low sun.
- In a chain, `g.at(x, y, z, turn, size, f)` round a generator does not run it: use `push`, `move`, `turn`, `yield*`, `pop`. `g.at` places first, then turns.
- After `pop` the ink is the one from before `push`: set it again.
- No climbing on images; nobody of the royal family is named or shown; no real brand; nothing from commercial maps or other people's models.
- `list.js` is not committed on this branch: `node tools/places.mjs` writes it after a merge.

## Next
1. The faults above, in their order.

## Sam Phan Bok

The open height data have only the surface of the Mekong here, so the bed is worked out by the place itself.

- `js/th/sam-phan-bok/bed.js`: rock, sand and dry-season water in squares of 10 m, from pictures of Copernicus Sentinel-2 (credit in its head: "contains modified Copernicus Sentinel data").
- `rock.js`: one sum for the height, the water and the colour of the bed. Used by the land's workers, the feet and `js/land/patch.js`. `place.js` switches it on with `relief: [x0, z0, x1, z1]`; any other place may do the same with a `rock.js` of its own that exports `part, height, water, sand, shoulder, tint, hue`.
- `js/land/patch.js`: a sheet of 257 x 257 points, 24 cm apart (phones 161, 36 cm), round whoever is lower than 45 m. The land leaves that square out (`uRock`). 131k triangles, 2.5 ms a frame while it is made anew.
- The river follows the real date (`TIDE`, by month): dry from about November to May, brown and over most of the rock in the rains. `setTide(y)` for tests, before the land is loaded, in the workers too.
- Guessed: all heights of the rock (0.7 to 6 m over low water), the rise of the river (6.6 m), every single hole, where the mouse and the heart lie, the stalls, the sign and the boats. From the open map: the car park, the Emerald Pool, the outline of the channel.
- Weak: beyond the sheet (30 m) holes have the 1.2 m corners of the land. At high water a strip may be missing in a pool near the bank. No way in by boat from Hat Salueng yet.

### The boats of Sam Phan Bok

`js/th/sam-phan-bok/boat.js`: three long-tail boats by the clock, 2.6 km up the narrow river and back, some nine minutes each way, a boat every six to seven minutes (`P.rides`; get on at the plank by the oil lamp). The course is the middle of the water that the satellite pictures show in the dry months; the landings, the speed and the timetable are guessed. One can ride only while the river is low (`river() < 1.2`): at high water the landings are drowned and the boats merely pass.

- `node tools/test/place.mjs sam-phan-bok` does not see whether a hull touches rock: after a change of the course check depth (0.25 m under the hull, 6 m fore and aft) with `height()` of `rock.js`.
- `tools/dev/isan/boat.mjs` moves the clock of the page to a moment of the timetable, so that nobody waits for a boat in a test.
- A thing of `P.moves` disappears `far` metres from its `at`, not from where it is: `boat.js` therefore writes `at` anew in every picture.
- Weak: the lamp at the landing lights boat and plank, but not the rock. Pools look white against a low sun.

![The landing after dark](../shots/isan-7.jpg)

The water of the holes stands about a metre below their rim: at a flat angle only the walls are seen, so a hole that looks dry need not be. In a
hole the mirror looks for the wall from half a metre on (`pit` in `hillsIn`, js/shade/land-water.js); without it the pools were one white sheet
against a low sun.

![The pools against the evening sun](../shots/isan-10.jpg)

A place stands in full only once the fine land has come at its origin. The northern landing lies 2.4 km from it: whoever came from there found a
rough place, with a plank into the sky and no boat. `gates: [[x, z], ...]` in place.js names further spots at which a place counts as reached
(js/th/index.js); such a place must say its `level`.

### Phu Kradueng: Pha Lom Sak

The low growth is in `low.js`: tussocks and bushes of the material `cloth`, for only there does the sun shine through (as `leaf` they are black against
the evening). `PATH(s)` is the middle of the trodden path along the rim; `tools/dev/isan/rim.mjs` prints it into `ground` of place.js. The rock runs out
between 13 and 31 m from the edge.

Whoever falls off the edge is set down on the rock again (`back` in place.js, one entry a stretch of the rim, printed by rim.mjs as well). Walked off in
the game at three spots: at the outlook, 55 m east of it and near the eastern end.


`js/th/phu-kradueng`: some 700 m of the southern rim of the plateau, the jutting slab, the pine, three huts, people who wait for the sunset.

- **From open data:** the viewpoint (the origin), the huts, the path, the line where the plateau breaks off (read by eye from the heights, one point in some 30 m).
- **Guessed:** the slab and the pine in size and shape, every bed and block (`rim.js`), the height of the face (up to 40 m), what the huts look like.
- The heights round the edge away. So the rock is a shell of its own over it, and the slope beneath is cut deeper by pads. `node tools/dev/isan/rim.mjs` works out `level`, `pads`, `clear`, `ground` and `back` of `place.js`: run it again after every change of `rim.js` and copy its five lines.
- The shell must lie closely on the soil where people walk (less than the 1.2 m of a step, `STEP_UP` in js/play/solid.js), or somebody who is set down on the soil walks on beneath the rock and into the mountain. `tools/dev/isan/floor.mjs` says in the game what the feet find.
- People have hours: a few by day, all before sunset with their phones up, nobody after seven. Trees get `lamp: 0`, or they glow at night.
- A sheet whose rows meet in one point has a hole there for the feet: the top of the slab is therefore a grid.
- **Weak:** the bedding waves a little too softly; where two parts of the rim meet, a faint upright line can be seen from afar. Whoever falls off gets up again in the forest: `back` says where they are to stand on top again, but nobody reads it yet (`walk` builds it). The rest of the plateau (camp, waterfalls, the other cliffs, the way up) is only land and forest.

![Pha Lom Sak at sunset](../shots/isan-8.jpg)
![The face](../shots/isan-9.jpg)

The three huts have a floor to walk on, tables, a kitchen and two bulbs each; guests fill the benches from the late afternoon on. `rim.mjs` prints the bare yards
round them as well (`yards`).

### Sala Kaeo Ku

`js/th/sala-kaeo-ku`: the park of cement figures at Nong Khai. `cement.js` holds the bodies (`idol`, `folk`, `serpent`, `tusker`, `dog`: fields of kit/flesh.js, so
that eight arms grow out of one shoulder), `index.js` the great ones and where they stand, `wheel.js` the Wheel of Life, `hall.js` the hall and the gate.

- `middle.js` fills the lawns: six kinds of figures 3 to 6 m high, set one after the other on the emptiest spot (`fill()`), which keeps off the paths, the trees and
  the great ones. The stations inside the wheel are parts of their own (`STATIONS`).
- The great serpent is two parts, `great serpent` (coils) and `great heads` (from seven metres up), so that nobody on the ground pays for the finest level of what
  is far over them.
- **From open data:** the paths, the ponds, the ring of the wheel (its path is in the map), the origin.
- **From general knowledge:** which figures there are and what they mean (the elephant who walks on through barking dogs; the god who swallows the moon; the life from
  cradle to coffin), the serpent of some 25 m, grey cement.
- **Guessed:** where each figure stands, their measures, faces and hands, the hall but for its three storeys and domes, the lamps. No picture could be looked at: compare when one can.
- **Weak:** the middle figures are only six kinds. By day the lawn has bare patches, as all grass in the dry season here.

![First view](../shots/isan-12.jpg)

### Chiang Khan

`js/th/chiang-khan`: 560 m of the old street with 180 houses, and the promenade on the bank (1 km). `house.js` has one house with eight sorts of it (`KINDS`), `plan.js`
says where each stands (both places read it), `js/th/chiang-khan-street` is the market: `market()` of `walking-street` along both edges, every evening from 17 to 22 h
while `chaikhong` is closed to cars (js/traffic/closed.js).

- **From open data:** the line of the street, its lanes, the promenade. **Facts from the press:** about a mile of two-storey teak houses, a market every evening.
- **Guessed:** which house stands where (the open map knows only some thirty footprints), all names over the doors, the terraces, the slope of stone.
- The net of the land is wide-meshed: next to a cut it rises through a pavement. So the promenade takes its height from the land a step further in (`top` in `bank()`),
  and the land is cut away under its outer half (`pads`).
- A picture taken right after arriving shows people blue and dark: the map that carries lamplight to them (js/th/lamplight.js) is made in the frames after the first
  one. Take two pictures a second apart and look at the second.
- After every change of `pads` in a place.js run `node tools/places.mjs`: the land reads js/th/list.js, not place.js.
- **Weak:** the three temples of the street and its ends towards Soi 5 and Soi 20 are the ordinary town of the map. The backs of the houses are plain.

![The street in the evening](../shots/isan-13.jpg)

### Hin Sam Wan, the Three Whale Rock

`js/th/hin-sam-wan`: three backs of sandstone 130 to 250 m long, and a fourth as a second lookout. `rock.js` holds them as sums: `on(k, s, c)` is a point of the
back, `flank(k, t, y)` one of the side; stone, plants, trees and people all ask there. No karst files.

- **From the open map:** the outlines of all four rocks (`natural=bare_rock`), the paths, the road and the hut.
- **Guessed:** how high the backs and the heads stand (up to some 30 m), the beds, the plants on the rock.
- The open heights know one point in 30 m and fill the clefts between the heads: three `cap` pads take that away again. The tails dive into the soil, so that one
  walks up without a step.
- The cliff of the land below the heads takes the colour of this sandstone from `rock` in place.js. **Weak:** the net of cracks is the one of the kit.

![Shortly after sunrise](../shots/isan-14.jpg)

### Dan Sai: the masked ghosts of Wat Phon Chai
- `js/th/dan-sai/mask.js`: four masks and two smocks of rags as plain shapes for any "pen": the crowd holds them as things (`THINGS`, made by `bring()` of `js/th/folk/more.js` when the place stands, not at the start of the game), the kit draws the same ones on the walls and on the figures. To add a mask, add a line to `GHOSTS`.
- `dance.js`: the steps (`ghost go 0..7`, `ghost hop 0..7`; the number says mask and rags) and `spot(i, n, time)`, where each ghost is by the clock. Rehearsals 9:30 to 11 and 15:24 to 17:36, every day (`SHOW` in `index.js`).
- From the open map: gate, lanes, outlines of hall, stupa and museum. **Guessed:** everything about how they look, which way the hall faces, the shed, the stalls, that somebody rehearses daily.
- The form of the masks (basket hat bent open, long face, thin nose, horns, cloth) follows two openly licensed photographs on Wikimedia Commons ("Phi Ta Khon mask festival", CC BY-SA 3.0; "maschere dei geni del sole phi ta khon", CC BY 3.0), used to look at only; the painting on them is made up.
- **The feast** (`js/th/dan-sai-feast`, a place of its own like the night markets): it stands only while the lane round the temple is closed to cars (`dansai` in `js/traffic/closed.js`, 9 to 18 h, `only: feast`). `js/th/dan-sai/feast.js` says on which days: the weekend after the new moon between 5 June and 4 July, which meets the announced dates of 2018, 2022, 2023 and 2025 (20 June 2026 next). Two giants, 32 ghosts, the rocket on its cart; 9:30 to 11 and 15:24 to 17:36, as the sound knows it. Near the eye the dancers are people, further off doubles (`figure.js`, `P.copies().set()`). On any other day the board at the gate takes one there (`js/th/lanna/evening.js`, entry `dan-sai`: 16 h of the next such Saturday, and back); for who comes that way the procession is moved along so that it is just coming up to the gate, else it may be nine minutes away (`moved` in the feast's index.js; friends who come later see it elsewhere). The sky's day decides, not the calendar (`here.day`). The giants are three pieces each, skirt and arms swing late. For pictures: `(await import('/js/th/dan-sai/feast.js')).force.on = true` before the start.
- Guessed: the way round the temple (the real one goes through the town), the order, the number of ghosts, stalls. Left out: the wooden phalluses, and the rockets are not fired.
- **Weak:** doubles swing stiffly, and close by one may dance for some seconds until his finer body comes. The bells of the procession (`P.moving`) wait for `th/sound`.

![The feast](../shots/isan-16.jpg)

### Phu Thok: wooden stairs round a red rock
`js/th/phu-thok`: a rock of sandstone, some 50 m high, with ledges one above the other. One walks from the gate by plank stairs to its foot, to the fourth, fifth, sixth and seventh level, and out on the round top with its wood; 151 s at a run, no jump.
- `rock.js` holds the rock as sums: `at(s, d)` is a point (s metres along the outline, d outwards), `wall(s, y)` how far the wall stands out there, `deep5`/`deep6` the ledges. `way.js` lays stairs and planks on it, `stone.js` is its skin, `index.js` hall, chapel, huts, plants, people.
- Level 5 is the picture of the place, 17:24: hall under the overhang, bell, a bridge to the chapel on a rock of its own. A monk sweeps there, 6 to 7:24 and 16:24 to 18:18.
- Rails are walls by `g.bar` (kit). To check after a change: walk all of it. `tools/test/floors.mjs` sees missing floors, not a step that is too high.
- From the open map: where the rock, the temple and the road lie. From descriptions of travellers: seven levels, which of them are planks, the hall and the bridge on the fifth.
- **Guessed:** the form of the rock and of every ledge, all heights, where each stair stands, the chapel's roof, the huts, the gate and its words, when somebody sweeps. The land has only one height in 30 m, so pads make the foot and the slope before it.
- Left out: the levels 1 to 3 (one walks through wood there), the museum by the lake.
- Steps on the planks creak (`old planks`, with `th/sound`). **Weak:** the planks do not move; the sixth level is not so low that one bows; the ledges are smoother than sandstone is.

![Level 5 towards evening](../shots/isan-17.jpg)

### Ubon: Wat Thung Si Mueang, the library in its pond
`js/th/thung-si-mueang`: a library of wood on stilts, a footbridge to it, a room of books inside with a gallery round it, two halls, and the temple's candle on a wagon under a roof.
- `library.js` is the house (stilts, panels, brackets, three steps of roof, chests, bundles of palm leaf), `wagon.js` the candle, `index.js` pond, bridge, halls, people.
- **From the open map:** outlines of pond, library (the eaves), bridge and both halls, the lane.
- **Guessed:** every height, panels, windows, carving, the gable, that the gable looks to the bridge, the inside, which hall is which and how they look, the whole wagon. No picture could be fetched, so nobody has compared the library with a photograph. Do that first.
- The water lies 62 cm below the bank, because a swimmer climbs out over 85 cm at most. The long strips in `clear` keep the poles away: a wire spans up to 60 m.
- 270 m to the west stands `candle-float` of the missions, 900 m to the north their `candle-yard`; the wagon here is another one.
- **Weak:** the two halls are the kit's; the third building with a map outline in the north is the city's own. The procession itself does not exist.

![The library after sunset](../shots/isan-18.jpg)

## Triangles

`node tools/dev/worst.mjs PLACE`, dearest spot, before and after: phanom-rung 701k to 453k, phimai 617k to 399k, that-phanom 622k to 496k, nong-wang 588k to 433k. Images are parts of their own now with a `close` of 3 to 5 m; carving has cells of 2.8 cm instead of 2.2; level ground in it takes one face for four.

## The candles of Ubon (js/th/ubon-candles)

Three evenings a year, 17:36 to 22:12: the eve of the full moon of July, that day and the day after (day.js; reckoned, and right to a day for 2018 to 2025). On any other day the board by the footbridge of Wat Thung Si Mueang leads there. Picture: shots/isan-19.jpg.

- road.js: the way, 110 m of Luang Road down one side and back along the other, 250 m round; 38 s they go, 16 s they stand and dance. Everything follows from the shared clock.
- wagons.js: serpent, elephant with three heads, swan, king of toads, lions. They are copies that move, no `P.moves`; the cart is that of the temple's own wagon (thung-si-mueang/wagon.js).
- index.js: 18 people with every wagon; the nearest 20 (9 on phones) within 20 m (14) are people of js/th/folk (more get no place at the fine figure there, and stand without their pose), the others doubles.
- dance.js: steps, hands on the rope, clothes. tug.js: the free place on each rope for the player, and the push that moves whoever stands before a wagon out of its way. Only one player sees himself on the rope.
- `tools/dev/isan/candles.mjs` puts a wagon where one wants it for a picture.

Made up: all five wagons, the order, the numbers, the ring (the real procession goes once through the town, by day as well), the strings of bulbs. No photograph was compared. Two people push at the back of every wagon. The drums are `candle drums` of js/sound. A double keeps the place of somebody whose figure is still being sewn: the crowd's own figure would stand there without the pose (js/th/folk/index.js, `candle `). Weak: the bow at the two ends is 9.8 m wide, more does not fit between the kerbs; a corner of the wagon already comes 30 cm over them. A troupe shares few bodies (`seed` in js/th/folk/company.js), so that this is short.

## Phones

Measured on 27 December on the emulated page of a phone (393 x 660, touch), 14 s after arriving at the dearest spots, with `tools/dev/isan/held.mjs`; no real phone. Buffers on the card in MB:

| | the places | everything else |
| --- | --- | --- |
| Pha Sorn Kaew, in the hall | 28 | 157 |
| That Phanom, before the tower | 26 (32 before its small halls became parts of their own) | 156 |
| Sala Kaeo Ku | 24 | 155 |
| Phanom Rung, at the tower | 21 | 152 |
| Phu Thok, at the foot | 16 | 137 |
| Thung Si Mueang | 9 | 168 |
| Lotus lake, among the flowers | 3 | 140 |

The kit already draws half as fine there and lets the finest go sooner; nothing else was taken away, for it would be seen. Several things that stand far apart must not share one part: all of them are made at their finest for whoever stands at one. `held.mjs` has `parts()`: which part lies on the card with how many triangles; `stuck.mjs`: why a place does not get on.
`phone-places.cjs` on ten places of Isan, unpacked page: all are made; the page's highest moment lies between 1378 MB (Hin Sam Wan) and 1609 MB (Sala Kaeo Ku). The lotus lake, with 3 MB on the card, needs 1397: nearly all of it is the page itself, not the place.

Again on 28 December with th/next merged in: Sala Kaeo Ku 1414, Phanom Rung 1356, lotus lake 1262 to 1322 (two runs of the same differ by some 60). Where it comes from: the page stands at about 1200 before the first piece of a place is made; the place's work puts up to 200 on top for half a minute; a minute later the page holds 850 to 930, and 630 to 700 once collected. `PLACE=id` in front of `tools/dev/memory/holders.cjs` and `who.cjs` looks at a place on foot. The page's arrays are 169 MB at Sala Kaeo Ku and 158 at the lake; the forge of the places (smith-worker.js) holds 5 MB once cleaned up.

What the place itself adds, found by leaving it empty at the same spot: Sala Kaeo Ku 1222 without, 1515 with it (two and five runs, from 1367 to 1655), Phanom Rung about 40. Without its people, its trees or its parts it drops by 100 to 200 each time: no single thing is heavy, they all come at the same moment. Two changes: a finished model hands its buffers on to the next (`done()` in js/th/kit/mesh.js; 62 -> 20 MB of arrays used up at Phanom Rung, 56 -> 36 at Sala Kaeo Ku, all 151 places come out byte for byte as before), and on a phone the tailor of js/th/folk begins only when what stands around is made. After both Sala Kaeo Ku needs 1400 on average (1342 to 1517, four runs). With such a spread that is a hint, no proof. With th/next of that night merged in: 1269 and 1292, the lotus lake 1237.

## Pha Taem (`js/th/pha-taem`)
Picture: `docs/thailand/shots/isan-20.jpg` (half past six on a morning in December).
- `rock.js` is the ground (`relief`), the wall and the path, all counted in s (metres along the edge from the west) and d (metres out from it): `at(s, d)`, `along(x, z)`, `high(s)`, `wall(s, y)`, `lid(s, d)`, `TRAIL`. 562 m of wall, up to 30 m high.
- `paint.js` draws the pictures into one canvas (4096 x 2048, on phones half of it), one byte a point, when somebody is within 330 m, and drops them again; the shader lays them on the wall by its U = [1024 + s, metres over the foot]. New pictures go into WALLS.
- `stone.js` is the look of the sandstone; `index.js` the rock's parts, the two (and a small third) stone mushrooms, ropes, boards, people.
- The first of January: `'pha-taem'` in `js/th/lanna/evening.js`, offered by the board behind the arrival and by the card of the map (`HOURS` in js/play/hud/known.js, `when(id)`).
- From the open map: the line of the edge, the path below, the first two groups, Sao Chaliang. Guessed: the height of the wall, its beds, which picture is where, the third painted stretch (the hands), the way up in the east.
- Two pieces of rock side by side share the points of their middle model at the seam (`ends` in index.js), or cracks open where one is finer than the other.
- Pictures from any spot of any place: `tools/dev/isan/stand.mjs`.
- `P.bump({ lids })` in `cliff()`: the painted wall and the overhang once more, coarse, for the camera alone (tools/test/overhead.mjs).

## The rockets of Yasothon (`js/th/yasothon-rockets`)
Picture: `docs/thailand/shots/isan-21.jpg` (four seconds after the fire). Friday to Sunday in the middle of May, half past eight to six; by the card of the map on any day.
- `times.js` is the whole feast by the clock, 810 s long: fires at 0, 165, 330 and 495; the last one stays on its ramp and its four builders go into the mud. The crew is behind the rope 8 s before every fire, the road is 89 m or more from the ramp. Change nothing there without checking both.
- `way.js` the road round the field, `wagons.js` four wagons, `people.js` how those move who watch, carry, run and sit in the mud, `trail.js` the smoke (own shader, one draw), `visit.js` what whoever comes by the card finds, the sounds, and that nobody is run over.
- Ropes, dancers and drummers come from `js/th/ubon-candles` (`dance.js`, `figures.js`, `road.js`): what is changed there is changed here.
- The street 'phayathaen' in `js/traffic/closed.js` keeps the cars off the road round the park.
- For pictures: `tools/dev/isan/rockets.mjs` (`feast()`, `hold(T)`, `state()`). The page's clock runs on while a slow machine draws: without `hold` a picture shows a later second.
- From the open map: park, field, road. Guessed: where ramps, tent, rope, stalls and mud are; the wagons go through the town a day earlier in truth. The sounds (js/sound/bank/feast.js) were measured, not listened to.
- A film of any place: `tools/dev/isan/clip.cjs`.
