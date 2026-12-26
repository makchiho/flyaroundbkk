# Handover: isan (six places of the north-east)

Six folders `js/th/ID` with `place.js` (plain data) and `index.js` (`build(P)`), made with the kit in `js/th/kit/`. Read `js/th/README.md` first.

## What stands
| place | triangles: far / with the eye in it | draws | seen on the real land | walked in the game |
| --- | --- | --- | --- | --- |
| `phanom-rung` | 9.1k / 299k | 14 | noon, dusk, dawn | avenue, naga bridge, great stair, gate, as far as the bull |
| `phimai` | 16.5k / 479k | 16 | 17:20 | outer wall only (walk.mjs: all of it) |
| `that-phanom` | 12.5k / 490k | 20 | 17:20, dusk, night | street, gate, first court |
| `nong-wang` | 11.1k / 472k | 22 | 17:20, dusk, night | street and outer wall (walk.mjs: all nine storeys) |
| `pha-sorn-kaew` | 18.0k / 365k | 14 | noon, 17:20, dusk | street; onto the terrace before its rail was moved |
| `lotus-lake` | 4.4k / 30k | 14 | dawn, mist, noon | spit, pier, pier house, and a swim |

Triangles and draws from `tools/test/place.mjs`; budget 25k / 500k / 40. The whole picture in the game cost 40 to 245 draw calls and 0.3 to 2.6 million triangles.

- `js/th/phanom-rung/khmer.js`: the carved vocabulary of the Khmer places. **Phimai imports it too.**
- `js/th/that-phanom/lao.js`: the lotus-bud tower of the Lao kind. **Nong Wang imports it too.**
- `js/shade/lotus.js`: water lilies on the lake as GLSL, `WAY` (the ring the boats keep open), `BOATS` (where they are, for their wakes). Called by
  `js/shade/land-water.js`, fed by `js/land/sea.js`.
- `js/shade/beam.js`, `js/sky/beam.js`: a low sun through a row of doorways; a place asks with `P.sunway`. `P.sundays` gives a place its own date,
  so that Phanom Rung has the sunrise of 4 April every morning. The sun stands in the doorways from about 6:07 to 6:12.
- Pads take `soil` (the ground there whatever the map says); on such ground no footpaths of the land's own are drawn (`keptCourt` in land-soil.js).
- `tools/dev/isan/tiles.mjs`: which tiles the places need. `ground.mjs`: heights of the raw land in metres of a place. `lotus-glsl.mjs`: compiles the lilies.
- `docs/thailand/shots/isan-1..3.jpg`: the lake at 6:57, Phanom Rung at 6:08, Pha Sorn Kaew at 18:25. All three from the test page, not the game.

## How to look at it
`js/th/view.html?place=ID&land=1&h=7`, or in the game `node $S/tools/play.js isan out.png --en EAST,NORTH,YAW --hour 7 "2 w;shot"` in the background.
The game puts a walker on the nearest firm ground, up to 20 m from where it was asked to, and under a bridge if the point lies under one.
Good views: `eye(0,2.62,-21.6,0,3.55,40,40)` at Phanom Rung at 6.127; `look(-3,17,4,60,30,5)` at Pha Sorn Kaew at 18.42.

## Known faults, worst first
1. Rain has not been looked at anywhere. Night: Phimai, Phanom Rung and the lake have not been seen after 19:00 since the new materials.
2. Phimai: the way in through its gate, and Nong Wang's stairs, are proved by walk.mjs only, not by a walk in the game.
3. Pha Sorn Kaew: the paved entrance across the street was seen from the street and from the air; nobody has walked through the gap yet.
4. `phanom-rung`: the part `porches` has 40.5k triangles at level 1 and some 259k at level 2. Split it in three.
5. The low sun colours Phanom Rung very orange. White walls look blue in the shade towards evening.
6. The engine box of the boats is plain. The boats cannot be boarded.

## What is guessed (say so, or find a source)
- Phanom Rung: heights of walls and porches, worked out from free photographs (named at the top of its `index.js`).
- Phimai: the house beside the red tower, heights of outer wall and gates, single trees.
- That Phanom: heights of the storeys, the ornament (own drawing), insides of the halls, the arch towards the river, the brick stupa.
- Nong Wang: heights of the storeys (ninth floor at 39.6 m), furniture and wall pictures, where the stairs run.
- Pha Sorn Kaew: all heights, all rooms, the ground behind the terrace; the way the images face was worked out from the map and photographs.
- Lotus lake: lay-out of pier, stalls, look-out, great lotus and the boats' way. Real, from the open map: shore and spit, the road, the name.
  The texts on Nong Wang and Pha Sorn Kaew should be read once more by somebody with a source.

## Decisions and dead ends
- Stairs: two risers together must stay under 0.46 m or the walker is held; `stoneSteps` in khmer.js sees to it (riser at most 0.225).
- A place stands on the untouched land at its origin; its own pads count from there and do not lift it. (Until the last day they did.)
- The page has no raw land: `height.raw()` answers from a coarse map there. Only the workers and Node have the tiles.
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
2. A long-tail boat to take out from the pier; smoke of incense and bells that ring at That Phanom.
