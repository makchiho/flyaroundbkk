# Handover: phuket

Six places of Phuket, made by hand with the kit of `js/th/kit`. All six stand and are committed. **None has ever been seen with materials,
light or at night**: the picture queue never reached them. Everything said below about looks comes from the plain sketch (flat colours).

Read first: `docs/thailand/BRIEF.md`, `docs/thailand/places.md`, `js/th/README.md`.

## What stands
Each folder has `place.js` (where, level ground, what of the map gives way) and `index.js` (`build(P)`); the top of `index.js` names the sources
and says what is guessed.

- `js/th/phuket-old-town/` Thalang Road, Soi Romanee: 140 shophouses on the real outlines.
  `plan.js` the outlines, row by row; `house.js` one house (arcade, shutters, garlands, air wells, side walls); `shops.js` invented shops,
  colours, signs; `corner.js` clock tower and corner building with the domed roof.
- `js/th/big-buddha/` the seated Buddha of 45 m on its lotus, facing east, terrace, naga stair, halls. `body.js`: the body as a smooth field
  turned into a net, because the kit's figure was too plain at that size.
- `js/th/patong/` Bangla Road, beach road, sand. `street.js` a venue with an open front; `things.js` neon shapes, tuk-tuk, umbrellas, letters.
- `js/th/chalong/` Wat Chalong. `pagoda.js` the great chedi: shell, spire, small corner spires; rooms and stairs in `index.js`.
- `js/th/promthep/` terrace, lighthouse with a small museum, Brahma among 94 elephants, sugar palms, trail, last rocks. `lighthouse.js`, `things.js`.
- `js/th/sarasin/` the old bridge: 23 low spans, raised roofed middle, a pavilion at each end, a small court on the island. `parts.js` the pieces.
  Its place is measured from the sea (`level: 0`), z runs along the bridge, the mainland is at -z.

Cost, from `tools/test/place.mjs` (triangles far / with the eye in it, meshes): old town 13k / 440k, 97; big-buddha 14k / 214k, 33;
patong 13k / 130k, 76; chalong 20k / 306k, 47; promthep 5k / 25k, 74; sarasin 5k / 56k, 67. The eye of that test stands at the origin.
With every part at level 1 promthep comes to 305k and old town to 394k.

## How to look
From the checkout, with `S` = `$HOME/thai` (after `tools/dev/setup.sh phuket`). First `node tools/places.mjs`: it writes `js/th/list.js`, without
which `view.html` does not find a place. Do not commit that file.

- Shapes, two to ten seconds, no browser, on the real land:
  `node tools/dev/phuket/sketch.mjs chalong $HOME/thai/shots/a.png --r 200 --step 5 "look(45,20,-21,115,-15,12)" "walkTo(-24,-4,-10,-33,1.7,65,8)"`
  (`look(x,y,z,distance,turn,tilt,field)`, `eye(x,y,z,tx,ty,tz,field)`, `walkTo(x,z,tx,tz,up,field,dy)`, `--level 0|1|2`, `--only part,part`).
- Can one walk there? `node tools/dev/phuket/sketch.mjs sarasin a.png --y0 6 --only "pavilion,stairs,span,bay,middle" --walk "0,120 0,66 5,62.3 6.9,62.1 6.9,48 0,48.8 0,0"`
  prints the height reached at each point and every wall touched. It reads the same solids as the game, but its walker is my own, not the game's.
- Materials and light: `tools/dev/phuket/pages.sh [old bb pa ch pt sa]` in the background: day, evening, night and inside of each place through
  `S/tools/page.js`, into `S/shots/phuket-KEY.png`. Never run to the end so far.
- Logic: `node tools/test/place.mjs chalong` (5 to 30 s for each place; without a name it takes minutes), `S/tools/links.sh phuket`.
- The ground plan: `python3 S/tools/plan.py LON LAT RADIUS out.png`. Centres used: old town 98.3892 7.8850 260; Buddha 98.3128 7.8277 160;
  Patong 98.2950 7.8940 330; Chalong 98.3370 7.8465 170; Promthep 98.3045 7.7625 230; Sarasin 98.2985 8.2010 520.
- Small helpers in `tools/dev/phuket/`, each explained in its first line: `heights.mjs`, `near.mjs`, `roads.mjs` (what a place clears), `turn.mjs`,
  `houses.mjs`; `rows.py`, `gen_old.py`, `clear_old.py`, `old.json` made `plan.js` of the old town (they want the plan saved as
  `S/shots/phuket-plan-old.png` and are run inside their folder).
- `docs/thailand/shots/phuket-sketch-*.jpg`: how each place looks in the sketch now.

## Seen and not seen
- Seen, in the sketch: all six from several sides, inside the chedi, the lighthouse, the cross-shaped hall, the pavilions.
- Tried with the walker and free: at Sarasin from the low bridge over both pavilions and the middle; at Chalong into the hall of the abbots and
  by both stairs to the third floor; at Promthep the stair to the lighthouse's terrace and the way into the shrine.
- Not tried: the stairs of the Big Buddha, the arcades of the old town, the doors of Patong, the yard and the ordination hall at Chalong.
- After the merge of `thailand`: links, `kit`, `pads` and the place test of all six pass, and the six sketches were made again.
- Never seen: any material, texture, sign, neon, lamp, tree, person or moving thing; the seams to the real land; frames a second; the game itself.

## Faults, worst first
1. No picture with light exists, so expect surprises: signs that do not fit their sheet (Patong has some 34 boards, one sheet for a place holds about
   227 square metres), colours too clean, glass, neon that is too strong or too weak.
2. Draw calls: only the Big Buddha is under the 40 of the brief. Old town 97, Patong 76, Promthep 74, Sarasin 67, Chalong 47 meshes in the place
   test. I have not looked into which of them are for shadows or distant levels.
3. Everything is too clean and even: no stains, cables, laundry, air conditioners or moss worth speaking of. The bar asks for the opposite.
4. Patong seen from the beach shows two bare grey side walls at the mouth of Bangla Road, and the houses behind the street are plain blocks.
5. The cape of Promthep is a green slab with steep edges, because the height model has 30 m between its points. Boulders and three crags soften it a
   little; the cliffs need rock. The last crag meets the land in a hard line.
6. Chalong: a small dark hole in the valley of the cross-shaped hall's roof; large lawns that should be paved court; no gate to the main road.
7. Figures: Brahma is smooth and undressed; the Big Buddha's face is the kit's head enlarged.
8. The kit's seated Buddha wore the robe over the wrong shoulder (it should cover the left, +x) and its arms met the shoulder with open ends. Told
   to `kit`; I have not checked whether the merged kit has it repaired. It shows in the images at Chalong.
9. Old town: level 1 costs 394k to 440k triangles of the 500k allowed, so there is little room for more in the houses.

## Guessed, not known
- Old town: outlines are real, fronts are made up from the manner of the street. Clock tower and domed corner worked out from their outlines.
- Big Buddha: how the 45 m divide into lotus and body (about 12 m of lotus), the eastern stair, roofs of the halls, the place of the golden image.
- Patong: storeys, fronts, the arch, the ring in the forecourt.
- Chalong: the map has no outline for the great chedi. Its name lies in an empty ring of paths, 26 x 20 m, round (44.6, -21.4), so it stands there,
  made narrow enough to fit. The building at (94, 9.6) in its own yard was taken for the ordination hall. Published: about 61 m, three floors, 2001.
- Promthep: openings and ornament of the lighthouse, tiers of the shrine. Published: 50 feet, 1996.
- Sarasin: lengths of the spans, heights of deck (4.6 m) and middle (11.3 m), arches, roofs. From the map: 580 m, 12 m wide, about 100 m raised.
  Published: opened 1967, walkers only since 2011, ten metres of clearance.

## Decisions and dead ends
- Shop names are invented, never the real ones of the plan. Living artists' murals are not copied. No royal names, statues or occasions anywhere: the
  map's names for the chedi and the lighthouse contain them, so the places carry plain ones. Patong is for families: music, food, lights.
- Things all players see alike are sums of place and clock (`rough()`, `t` in `P.moves`), never `Math.random`.
- The kit's Buddha enlarged to 45 m looked poor; a net over a smooth field works. A lotus at level 2 took 168k triangles, so it is a part apart.
- Chedi of Chalong: the first one was 27 m wide and stood in the hall behind it. Do not widen it again.
- Sarasin: the ends come down to the roads on banks of earth (two pads each); one large pad raised the main road beside it. `clear` with
  `roads: true` takes away the map's own footway, which lies 13 m beside the bridge in the middle. The two road bridges at x = 21 and 41 belong to the roads.
- `P.path(g, line, width, …)` takes no `P` first, though the functions in `kit/grounds.js` do. `g.each` wants a list, not a number.
- An ink of `COPY` lasts only until the next ink: set it again after a pole or a trunk.

## Who waits for whom
- From `kit`: the robe and the shoulders (above). Nobody has asked me for anything that is still open.
- From `ground`: rock on steep slopes and surf at Promthep and at the foot of Sarasin; sand at Patong.
- From `frames` and roads: whether the road bridges beside Sarasin have a sensible height next to a deck at 4.6 m.
- From `people`: crowds and seats are placed (terrace wall at Promthep, rails at Sarasin, court at Patong) and wait for their bodies.

## The next ten steps
1. `tools/dev/setup.sh phuket`, `node tools/places.mjs`, `tools/dev/phuket/pages.sh`; look at all six and write down the three worst things of each.
2. Signs and neon: do they fit, can one read them, how do they glow at 19.30.
3. Draw calls of old town, Patong, Promthep and Sarasin: find out what the meshes are, then join parts or copies.
4. Old town at arm's length: stains, cables, meters, scooters, plants, wear on the tiled floors; then night with lanterns.
5. Patong: side walls at the mouth of the street, roofs and backs, wet street in rain, more life at the sea.
6. Promthep: cliffs and foam, wind in the grass, the line of people on the wall at 18.10.
7. Chalong: paved court, gate, close the roof, smoke of incense and of the firecracker oven, wall paintings on the ground floor.
8. Big Buddha: marble joints and streaks, small bells in the wind, haze between the hills and both coasts.
9. Sarasin: weed and rust on the piles, anglers in the evening, boats through the passage.
10. Walk all six in the game with `S/tools/play.js`, then the untried stairs and doors; measure frames.

Three postcards to aim for:
- Thalang Road at 18.50 after rain: lanterns overhead, the tiled floor of an arcade near, the row of pastel fronts mirrored in the street.
- Promthep at 18.10: backs of people on the white wall, sugar palms black against the sun, the cape running out to its last rock.
- Close enough to touch: from the roofed way of Sarasin, a balustrade with peeling paint, an angler's rod, long-tail boats in side light below.
