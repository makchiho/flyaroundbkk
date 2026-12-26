# Handover: `sukhothai`

Six places made by hand, all written, all committed, **none of them ever seen in the real renderer**. The picture job for the first four was
still in the queue when this machine was given up. Everything said below about looks comes from `tools/sketch.mjs` (flat colours, one sun).

`docs/thailand/shots/sukhothai-sketches.jpg` shows those sketches: Mahathat over its pond, Si Chum, Sa Si, the Kwai
bridge from a restaurant raft, Erawan level 3 on the coarse relief, Nakhon Pathom.

## What stands, and where
Each place is a folder `js/th/ID/` with `place.js` (pure data: spot, yaw, pads, clear) and `index.js` (`build(P)`). Read `js/th/README.md` first.
Sources, and what is worked out instead of known, are named in the head of every `index.js`.

| place | files | triangles far / with the eye in it |
| --- | --- | --- |
| `sukhothai-mahathat` | `index.js`; `forms.js`: lotus-bud tower, bell chedi, niche towers, columns, walking disciples, ponds with lotus (used by the other two as well) | 14.0k / 543k |
| `si-chum` | `index.js`: the chamber with its slit, the seated image, the two viharns, the trees | 4.8k / 60k |
| `sa-si` | `index.js`: two islands, lake, footbridges, bell chedi, viharn, walking Buddha | 5.7k / 196k |
| `kwai-bridge` | `index.js`: eight curved spans, two straight ones, plank way with bays, piers, square, four restaurant rafts, boats | 4.1k / 27k |
| `erawan-falls` | `steps.js` (the 17 steps of the 7 levels and the pads they need), `rock.js` (rock, falling water, pools, rims, ferns), `ways.js` (brook, trail, bridges, outlines without trees), `index.js` (the rest, and the look of the water) | 18.8k / 112k |
| `nakhon-pathom` | `index.js`: chedi of 120 m, two terraces, round cloister, four halls with their images, 24 belfries, stairs, stalls | 23.3k / 404k |

The counts are those of `tools/test/place.mjs`. Its second number adds up every near part at once; in Mahathat, whose small chedis only turn
fine at 34 to 70 m, the real one must be lower. The budget is 25k far and 500k near. Nakhon Pathom is close to the first limit.

Beside them: `tools/dev/sukhothai/` with `landsketch.mjs` (a sketch on sloping land), three `relief-*.json` for it, and `erawan-place.mjs`.
`js/th/erawan-falls/place.js` is **written by** `erawan-place.mjs`: change `steps.js` or `ways.js`, run it, then prettier. Never edit it by hand.

## How to look
```
node tools/test/place.mjs erawan-falls        # sets it up without a browser: what breaks, what it costs (3 to 15 s)
node tools/sketch.mjs si-chum out.png "eye(1.4,1.7,34,0,8,0,50)" "look(0,5,0,80,30,20)"        # flat ground, seconds
node tools/dev/sukhothai/landsketch.mjs erawan-falls out.png --relief relief-erawan.json --land -60,-50,50,60,1.2 "eye(-14,2.4,24,-3,6,2)"
S/tools/links.sh sukhothai                    # imports without an export
```
`--land` is x0,z0,x1,z1,step of the piece of ground that is drawn; for Erawan keep it to one level at a time.
The real picture; `show('ID')` brings another place into the same page, so one job shows several (this is the job that never ran, with the newer `show`):
```
node S/tools/page.js sukhothai /abs/out.png "js/th/view.html?place=sukhothai-mahathat" --w 800 --h 500 --n 2 --max 300 \
  "await hour(9); await eye(56,1.7,32,51,3,-15,55)" "await hour(17.6); await eye(3,2.6,58,0,8,0,60)" \
  "await show('si-chum'); await hour(9.5); await eye(1.4,1.7,34,0,8,0,50)" "await show('sa-si'); await hour(17.4); await look(0,5,0,95,115,9,45)"
```
`&land=1` puts a place on the real land; that needs the tiles below.

## What has really been checked
- `place.mjs` says "all well" for all six after the last merge; `links.sh`, `tools/test/pads.mjs` and `kit.mjs` pass. `worker.mjs` and
  `solid.mjs` were each cut off after 60 s on a crowded machine without a word: not passed, not failed.
- All six in sketches, from above and from the height of a walker. Erawan level by level on the coarse relief: pools, trail, bridges, hut and
  brook sit on the slope. Kwai and Nakhon Pathom once each on theirs.
- Never: any real picture; night, rain, golden hour; walking through a place (steps, thresholds, whether one falls into a pond); the real land.

## Known faults, worst first
1. The falling water and foam of Erawan are a look of their own (`P.skin` in `index.js`: holes cut by noise, moving with `uTime`). That GLSL has
   never been compiled, not even once. Look at it first, and mind the Windows rules of the brief.
2. The land is untested. Heights at Erawan are read off Copernicus with the treetops still in it; the bare land will lie lower and not equally
   everywhere. Only the relation between the steps is ours: `place.js` has no `level`, so the whole hangs on the land at level 3.
3. The river under the bridge: `WATER = -8.5` in `kwai-bridge/index.js` (rafts, boats, stairs hang on it) and `level: 32` are read off the same
   coarse heights. If the river of the land tile lies elsewhere, change both together with the pad of the river bed (-11.5).
4. The bridge has no rails until the commit `427c467` of the part `transit` is in `thailand`. Agreed with them: top of the rails at y = .25 of
   the place, line `namtok`, slow trains only.
5. The ponds of Mahathat (water at y = -.5) need pads with `dry: true`, or the map's own water lies in them a second time. `js/th/pads.js` and
   `js/land/height.js` know it already; whether it holds there has not been seen.
6. Brook at Erawan: on steep places the lime bed shows through the water in patches (`P.path` twice, .12 and .22 above the ground), and
   between outlet and brook there is a visible joint.
7. Worked out by eye, not known: the shapes of the single falls; at Nakhon Pathom the terraces (2.6 and 5.2 m) and the proportions of bell,
   collar and spire; at Mahathat the height of the main tower (26 m); at Sa Si that of the bell chedi (21 m).
8. By the bar of the brief all six are first versions: walls too evenly weathered, few people with something to do, and nothing
   moves of its own but water, the carp at Erawan and the krathongs at Sa Si (the boats at the bridge lie still).

## Decisions, and ways that led nowhere
- The kit is not ours: what is missing goes to `kit` in a line. The walking and standing images come from its `buddha()`.
- `g.size(x, y, z)` takes three numbers; a list gives NaN and a hole in the picture. `place.mjs` and the sketch both report numbers that are not finite.
- `P.copies` measures its distance from the origin of each copy, not from the middle of the model.
- Shared time in `P.tick` is a large number: take `%` before it goes to the card. Everything that moves is worked out from it, so all players see the same.
- The rows of a relief written by `plan.py` lie true to north, whatever `--yaw` said. Reading them turned puts Erawan inside the mountain.
- Copernicus takes the chedi of Nakhon Pathom for a hill (19.7 m at its middle, streets at about 5 to 8): hence `level: 6.6` there. Sa Si has
  `level: 62.2` because its lake lies at 61.5.
- Erawan far away was 33k triangles; fewer rows and columns of rock at level 0 brought it under the limit. Do not refine that level again.
- Respect: no war scenes at the bridge, only a line about the dead; nobody climbs on images; built "in 1345", never by whom.
- One line outside our files: `tools/sketch.mjs` draws on level ground (`{ flat: true }`), or places without land tiles came out as NaN or on made-up hills.

## Needed from others
- Land tiles (20 km): `-4_19` (three places of Sukhothai), `-5_3` and `-5_2` (bridge; it stands 2.3 km from the edge), `-7_4` and `-7_5`
  (Erawan, 1.6 km from the edge), `-2_1` and `-2_2` (Nakhon Pathom, 2 km from the edge).
- Map tiles: the same names. `-2_1` is there; `-4_19`, `-5_3` and `-7_4` are not. By 5 km tile: `-14_78`, `-18_12`, `-25_19`, `-6_7`.
- `transit`: `427c467`, see above. Nobody is known to wait for us.

## Next ten steps
1. Run the picture job above, then one with Kwai at 9 h, Erawan `eye(-14,2.4,24,-3,6,2)` and `eye(20,18.8,-97,26,19,-118)`, Nakhon Pathom at 19.6 h
   `eye(3,1.7,122,0,30,0)`. Repair what is plainly broken in all six before polishing one.
2. Get the water of Erawan right: veils, foam, mist at the foot, turquoise that is lighter at the rims.
3. Fetch the tiles, open all six with `&land=1`, put heights right (faults 2 and 3).
4. Walk through each with `play.js`: stairs, thresholds, ponds, plank way.
5. Mahathat: still water with the whole tower in it, wear and moss, lawn worn to earth along the paths.
6. Si Chum: skin of the image (stucco patched and darkened by rain), the gilded hand, light falling in from above.
7. Kwai with rails and a slow train; people stepping into the bays when it comes.
8. Nakhon Pathom: glaze of the tiles in low sun and floodlight, evening visitors, stalls lit up.
9. Night and rain for all; then level 0 from a kilometre away.
10. Frame rate in the middle of Mahathat and Nakhon Pathom, and how long the worker takes to build them (12 to 15 s here, on a crowded machine).

## Three postcards to aim for
1. **Mahathat at 17.8 h** across the lotus pond: leaves large in front, the lotus-bud tower and its row of columns doubled in the water, sun from the side.
   The spot is still to be found: from `eye(56,1.7,32,...)` one sees the seated image and a side tower, not the main one.
2. **Nakhon Pathom at 19.6 h after rain**: the wet forecourt leads to the great stair, stalls glow left and right, the chedi floodlit above it all.
3. **Si Chum at 9.5 h, close**: through the slit, the masonry of the wall within reach on both sides, and in the light beyond it the hand and the face.
