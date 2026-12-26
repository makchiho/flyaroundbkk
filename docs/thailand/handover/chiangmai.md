# Chiang Mai and Lampang by hand: state of the part

Six places are built, pass the test in Node and are drawn as sketches; nobody has walked through them in the game yet. **Not one of them has been seen with its real materials, light, night or on the
real land.** That is the first thing to do. Everything below that says "right" means: right in a plain sketch or by numbers.
They are the first places anybody visits and set the standard for the others.

`S` is the workshop (`$HOME/thai`), commands run in the checkout. Read `docs/thailand/BRIEF.md`, `docs/thailand/places.md`, `js/th/README.md` first.

## What stands
Each is `js/th/ID/place.js` (plain data: position, yaw, pads, what to clear) and `js/th/ID/index.js` (`build(P)`; first lines: sources and guesses).

| place | triangles far / eye in it | parts, meshes | what |
| --- | --- | --- | --- |
| `phra-singh` | 19.8k / 435.7k | 17, 55 | great hall, Lai Kham hall, gilded chedi with elephants, library on its stucco base, ordination hall, street wall |
| `chedi-luang` | 19.0k / 445.0k | 21, 76 | the broken brick chedi (44 m) with elephants and niches, great hall, city pillar, yang trees; Wat Phan Tao's teak hall next door |
| `tha-phae` | 2.4k / 23.1k | 11, 77 | gate, wall, square with its star, trees with seats, stalls, lanterns, pigeons that fly up every 64 s by the common clock |
| `chiangmai-walls` | 4.9k / 3.1k (eye far from the forts) | 12, 19 | corner forts Si Phum, Katam, Ku Hueang, Hua Lin; four more gates; evening market; 14 fountains in the moat |
| `doi-suthep` | 17.8k / 441.5k | 30, 118 | naga stair of 306 steps, terrace, cloister, gilded chedi (24 m), lance fence, bells, white elephant, lift with moving cars |
| `lampang-luang` | 18.6k / 367.3k | 22, 67 | walled hill court, naga stair, gate tower, open great hall, bronze and gold chedi (45 m), Nam Taem and five more halls |

- `js/th/lanna/index.js`: what the northern temples share: relic chedi, vihara, deva, monk, stairs, parasol, lantern strings, fence, hedge.
- `js/th/lanna/walls.js`: town wall, gate tower, gate leaf, ruined wall, fountains, fallen bricks. Neither file is a place; others may import them.
- `tools/dev/chiangmai/`: small scripts, see below. `docs/thailand/shots/chiangmai-sketches.jpg`: one sketch of each place, in the order Phra Singh,
  Chedi Luang, Tha Phae, Doi Suthep, Lampang Luang, fort of Si Phum.

## How to look at it
- Shapes, 2 to 10 s, no browser: `node tools/sketch.mjs doi-suthep out.png "look(12,-14,-50,210,150,26,45)" "eye(0,2.6,6,0,3,-10,60)"`; `--level 0` is
  the far model, `--solids 1` what one bumps into. The ground of a sketch is flat at 0, so Doi Suthep and Lampang seem to hang in the air. They do not.
- Real materials: `node S/tools/page.js chiangmai S/shots/a.png "js/th/view.html?place=phra-singh" --w 900 --h 520 --n 2 --max 600 "await walkTo(4,66,0,20)"
  "await hour(18.6); await look(0,12,-15,95,35,14)" "await hour(20); await walkTo(4,66,0,20)"`. Several places in one page: `await show('chedi-luang')`.
  `--max` is 120 s if you do not say; the only job that ever got its turn, seven views of Phra Singh, was cut off at 240 s on a crowded machine.
- Real land: `&land=1`, and as first piece of js `await (await import('/chiangmai/tools/dev/chiangmai/realland.js')).bring()`: the viewer does not fetch
  the land by itself. **This helper has never been run**, only its syntax is checked. If it fails, use `S/tools/render.js` with the whole country.
- Test: `node tools/test/place.mjs doi-suthep` (all six say "all well", after the merge of `thailand`). Imports: `S/tools/links.sh chiangmai` (silent).
- Numbers: `node tools/dev/chiangmai/pads.mjs ID` land inside each pad and water in it; `node tools/dev/chiangmai/stair.mjs` ground against stair, terrace and
  lift of Doi Suthep; `node tools/dev/chiangmai/heights.mjs LON LAT YAW "x,z ..."`; `python3 tools/dev/chiangmai/list.py out.json 80 building` prints what
  `S/tools/plan.py` found, ready to type in.
- The loader and the workers know places from `js/th/list.js`, which the lead writes. These six are not in it yet. For pictures on real land write it
  with `node tools/places.mjs` and put it back before a commit: `git checkout js/th/list.js`.

## What was really looked at, and what never
- Seen in sketches: every place from outside and inside the main halls, eye height and above; the far model of Doi Suthep and Lampang; solids of Doi Suthep.
- By numbers: the pads of the places in Chiang Mai lie within 0.2 to 0.5 m of the land and hold no water (Katam: 4 samples of 441). On Doi Suthep the
  ground is below the stair everywhere, court and terrace are level, the track of the lift lies above its cutting.
- Never: real materials, sun, night, rain, people, bells and flags in motion, letters on signs, the houses and trees of the map round the places, frame
  rate, walking through any of it in the game, a phone.

## Known faults and weak spots, worst first
1. Nothing seen with materials. Expect gold too yellow or too smooth, red halls too dark inside, floodlights too strong or missing.
2. No Lampang tile in the land samples when this was written: the height of that hill (7.6 m) comes from coarse open height data. Run `pads.mjs lampang-luang`
   when there is a tile, and make one if there is none (`pipeline/country/README.md`).
3. Doi Suthep: the slope beside the terrace falls 5 to 17 m right behind the wall. The walls reach down, but how wood and wall meet is unseen. The trees
   beside the stair stand in two even rows in the sketch and look planted.
4. Tha Phae's far model is only 2.4k triangles; there is room for more detail there and on the forts (the budget is 25k and 500k).
5. Paving, lawn and court floors are large even surfaces. They need stains, leaves, joints and wear most of all.
6. The fountains and the evening market: their height over the real water and pavement has not been seen.
7. The kit's `cloister()` has a back wall that sticks out through its own roof. Lampang goes round it with `close: false` and a wall of its own.

## Guessed or worked out (say so, do not harden into facts)
- Heights of nearly all halls, from their width. City wall 4.4 m and gate towers 6.4 m at Tha Phae, 3.6 m at the other gates.
- The outline of Ku Hueang (missing in the open map, taken from the bend of the moat). The paving pattern of the square.
- Chedi Luang: 44 m today, places of the elephants on the south side, two of the three yang trees.
- Doi Suthep: 306 steps (Wikipedia now says 309), places of small shrines and of the white elephant, width of the stair.
- Lampang: the great hall is "probably of 1476", and the texts say so. Tha Phae: rebuilt 1985 and 1986 (sources differ by a year).

## Decisions and dead ends
- Triangles are ruled by `near` and `close` of each part. Doi Suthep came down from 671k to 441k and Lampang from 725k to 367k by smaller distances
  alone. Before making a part finer, look at these two numbers.
- Pads of Doi Suthep lie in strips under stair and lift, with `cap: true` where they may only lower the ground; later pads win. The order matters.
- Long stairs have foundations (`foundation()` in doi-suthep, brick beams in lampang-luang), else their sides hang over the lower ground.
- What moves (pigeons, lift cars) is a function of the clock handed to `P.tick`, never of time since loading. No `Math.random()`.
- Goods of the kit's stalls: 'cloth', not 'clothes'. Kinds of points: shrine, view, food, door. Every point has its text in English and Thai.
- Temples: no climbing on images, no driving into halls, no mention or picture of the royal family; dates without names. The monument at Phra Singh and
  the giants' shrines are own shapes.

## Between the parts
- Others wait for: the six places in `js/th/list.js`; map, jobs and sound read `rows.points` and `rows.sounds` of each place. Nothing was changed in files
  of others.
- Needed: a land tile for Lampang; the back wall of `cloister()` from the kit; the road up Doi Suthep from the map, to see whether the flight at the foot meets it
  (the road lies 46.3 m below the court in the model).

## The next ten steps
1. `git merge origin/thailand`, `links.sh`, the test for all six places.
2. One `page.js` job for Phra Singh: gate, great hall outside and inside, chedi, at 9, 16, 18.6 and 20 h. List the three worst things, repair, repeat.
3. The same for Chedi Luang, Tha Phae, the forts, Doi Suthep, Lampang Luang. Repair what they share in `js/th/lanna/` once.
4. Try `realland.js`; Doi Suthep on its mountain, from the foot of the stair, from the road and from 3 km away.
5. Play it: walk up the naga stair, round the chedi, down; ride past Tha Phae; into every hall (`S/tools/play.js`).
6. Rain and night at every place; lamps and floodlights.
7. Dirt, leaves, moss, wear where things meet the ground; courts and square first.
8. More life: monks sweeping in the morning, flower sellers, dogs in the shade, a songthaew stop at the foot of Doi Suthep, incense smoke.
9. Something nobody asked for: sky lanterns over Tha Phae in the nights of Yi Peng, by the clock and the same for all players.
10. The three postcards, then speed: frame time in the middle of each place, and on the settings of a phone.

## Three postcards to aim for (1600 x 900, `docs/thailand/shots/chiangmai-1.jpg` to `-3.jpg`)
1. Golden hour, Doi Suthep: from under the eaves of the cloister, a parasol near, the gilded chedi in low side light; start from
   `await hour(18); await eye(17,1.6,-10,-2,8,2,70)`.
2. Night after rain, Tha Phae: wet square, lantern strings and gate mirrored in it, pigeons, stalls; start from
   `await weather('rain'); await hour(19.6); await walkTo(-20,30,0,0)`.
3. Close enough to touch: the head of a naga at the foot of the stair at Doi Suthep, glazed scales, moss, the steps climbing out of focus into the trees;
   start from `await eye(66,-34.6,-139,38,-18,-85,60)`.
