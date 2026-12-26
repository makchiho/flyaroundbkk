# Handover: isan (six places of the north-east)

Six folders `js/th/ID` with `place.js` (plain data) and `index.js` (`build(P)`), made with the kit in `js/th/kit/`. Read `js/th/README.md` first.
**None of the six has ever been seen in a browser.** All judging so far was done with `tools/sketch.mjs`: shapes and plain colours, no materials,
no light, no shadow, no writing on signs, no real land. The picture job for Phanom Rung waited 40 minutes in the queue and was stopped for the move.

## What stands
| place | state | triangles: far / with the eye in it | meshes |
| --- | --- | --- | --- |
| `phanom-rung` | whole; sketched at levels 0, 1, 2 | 9.1k / 298k | 45 |
| `phimai` | whole; sketched at levels 0, 1 | 16.5k / 479k | 70 |
| `that-phanom` | whole; sketched at levels 0, 1 | 12.4k / 479k | 42 |
| `nong-wang` | whole; rooms and stairs on all nine storeys; sketched at 0, 1, 2 | 10.9k / 433k | 56 |
| `pha-sorn-kaew` | whole; sketched at 0, 1, 2 | 18.0k / 358k | 56 |
| `lotus-lake` | **first draft**: one round of sketches, nothing corrected yet | 4.5k / 27k | 49 |

Numbers from `tools/test/place.mjs`. Budget: 25k / 500k and 40 draw calls. Meshes are what is made, not what is drawn in one picture: the true
number of draw calls is not known, ask `stats()` in the page. Phimai is the likeliest to be over.

- `js/th/phanom-rung/khmer.js`: the carved vocabulary of the Khmer places (portals, gables, naga rails and bridges, vaults, tower). **Phimai imports it too.**
- `js/th/that-phanom/lao.js`: the lotus-bud tower of the Lao kind (`WHITE white gold Y3 Y4 Y5 TOP flames petals body`). **Nong Wang imports it too.**
- `js/shade/lotus.js`: water lilies on the water of the lake as GLSL, and `WAY`, the ring the boats keep open. `lotus-lake/index.js` imports `WAY`.
  The hook that calls it is on the branch of `ground` (`js/shade/land-water.js`, `js/land/sea.js`), with the same copy of the file.
- `tools/dev/isan/tiles.mjs`: which land and map tiles the places need and which are missing. `tools/dev/isan/lotus-glsl.mjs`: compiles the shader.
- `docs/thailand/shots/isan-sketch-*.jpg`: one sheet of sketches for each place. Sketches, not pictures of the game.

## How to look at it
```
node tools/sketch.mjs phimai $S/shots/a.png --level 1 "look(0,8,0,120,30,20)" "eye(0,1.7,40,0,6,0,60)"     # 2 to 5 s, no browser
node tools/test/place.mjs phimai                                                                         # 7 to 18 s, no browser
$S/tools/links.sh isan                                                                                   # imports without export
node tools/dev/isan/tiles.mjs
node $S/tools/page.js isan $S/shots/b.png "js/th/view.html?place=phimai" --w 1000 --h 640 "await look(0,8,0,90,30,14)" "await hour(18.1)" "console.log(JSON.stringify(stats()))"
```
`&land=1` in the address of the page puts the place on the real land, once its tiles are there. `$S` is `$HOME/thai`.
On the last day all six passed `place.mjs`, and `links.sh` was silent, after the merge of `thailand`.
Views worth asking for at Phanom Rung: `look(0,8,8,52,38,14)`, `eye(-13,1.7,17,0,8,3,62)`, `eye(0,1.7,57,0,4.5,34,58)`, `hour(18.1)`, `hour(20)`.

## Known faults, worst first
1. No place has been seen with materials, light, shadow, night, people or land. Expect surprises: floors that flicker, gold too bright, black inside.
2. `lotus-lake` takes the water at 167.5 m (`level` in `place.js`; Copernicus says so for the whole lake). The tile of the lake (land 14_20) was not
   built. If its water has another height, the whole pier hangs over it or drowns. When the tile is there, compare with `land.water()` and correct `level`.
3. `lotus-lake`: without `ground`'s hook the lake is bare but for 1345 rafts of flowers within 26 m of the boats' way. From the spit they look thin and
   far away. The look and the cost of the shader are unknown; it compiles, no more is known.
4. `lotus-lake`: the wall with the name (z -86.5) hides the great lotus (z -96) from the spit. Move one of them. The foot of the look-out's stair is
   close to the roof of the boat house. The stones along the shore look like a string of beads: mix sizes, sink some, add grass.
5. `lotus-lake`: boats, guests, egrets and flowers have not been looked at from close by. The way the boats point has been checked by formula only.
6. `phanom-rung`: the part `porches` has 40.5k triangles at level 1 (the limit for a part is about 40k) and some 259k at level 2.
   Split it in three.
7. The land round the places is unknown: pads and slopes were set on plain ground. Worst candidates: Phanom Rung (a hill, long stair), Pha Sorn Kaew
   (a ridge; the ground behind the terrace is a guess), Phimai's bridge.

## What is guessed (say so, or find a source)
- Phanom Rung: heights of walls and porches were worked out from free photographs (named at the top of its `index.js`), not from a survey.
- Phimai: the house beside the red tower, heights of outer wall and gates, single trees.
- That Phanom: heights of the storeys, the ornament (own drawing), insides of the halls, the arch towards the river, the brick stupa.
- Nong Wang: heights of the storeys (ninth floor at 39.6 m), furniture and wall pictures, where the stairs run.
- Pha Sorn Kaew: all heights, all rooms, the ground behind the terrace; the way the images face was worked out from the map and photographs.
- Lotus lake: lay-out of pier, stalls, look-out, great lotus and the boats' way. Real, from the open map: outline of shore and spit, the road, the name.
  Several texts in `P.point` are general knowledge; the text on Nong Wang and Pha Sorn Kaew should be read once more by somebody with a source.

## Decisions and dead ends
- The far flowers lie in the water's shader, not on a sheet over the water: a sheet a few centimetres above flickers from far.
- `lotus.js` uses `textureLod` because it is called in a branch; Windows does not allow derivatives there. Do not go back to plain look-ups.
- `uLotus.w` is 1 only within 30 km of the pier, so the rest of the country does not pay.
- Morning mist is not made here: it comes from the sky by itself.
- Pha Sorn Kaew has its own smooth white seated figure (`sitting()`); the kit's `buddha` did not give those plain forms. The five are two parts, for size.
- In a chain, `g.at(x, y, z, turn, size, f)` round a generator does not run it: use `push`, `move`, `turn`, `yield*`, `pop`.
- `nagaStair(g, n, w, {...})`: the third argument is a number. There is no `g.poly`, no material `weave`, `black` or `earth`, no tree `pine`.
- After `pop` the ink is the one from before `push`: set it again.
- No climbing on images; nobody of the royal family is named or shown; no real brand; nothing from commercial maps or other people's models.
- `list.js` is not committed on this branch: `node tools/places.mjs` writes it after a merge. Without it the game does not know the six.

## Who waits for what
- From the land and map builders. Land tiles in which the places stand: **14_6** (Phanom Rung), **11_9** (Phimai), **23_19** (That Phanom), **13_16**
  (Nong Wang), **3_18** (Pha Sorn Kaew), **14_20** (lotus lake). Within sight too: 14_5, 3_17, 4_17, 4_18, 14_21. None was in `th/land` at the move.
- Map tiles, none there at the move: Phanom Rung 56..57 x 23..24; Phimai 46..47 x 38..39; That Phanom 92..95 x 77..79; Nong Wang 52..55 x 64..66;
  Pha Sorn Kaew 13..17 x 71..75; lotus lake 57..58 x 82..84 (first number a, second b).
- From `ground`: the merge of its branch with the lotus hook, and a word on the cost of `lotus()`.
- Others wait for nothing from here but the merge of this branch.

## The next ten steps
1. Page pictures of Phanom Rung by day, 18:10 and 20:00, with `stats()`. Look, write down the three worst things, repair, again.
2. Split `porches`; check draw calls; if over 40, join small parts, Phimai first.
3. The same rounds for Phimai, That Phanom, Nong Wang (inside, every storey, walk the stairs with `walkTo`), Pha Sorn Kaew.
4. Lotus lake: repair fault 4, look at boat, guests and flowers from 2 m.
5. Merge `ground`; run `lotus-glsl.mjs`; picture of the lake at 6:30 from the boat's height; measure frames with and without the hook.
6. When the tiles are there: every place with `&land=1`; correct `level`, pads, stairs and the ground behind Pha Sorn Kaew.
7. Dirt, plants and wear where walls meet the ground: moss at the Khmer places, stains under the white mouldings, leaves on the courts.
8. Something that moves in every view: cloth, bells, smoke of incense, birds; at the lake a wake behind the boats, egrets that fly up.
9. The guessed things above: look for open sources, correct or keep.
10. The three postcards, 1600 x 900 in full quality:
    - Lotus lake at 6:20 in the mist: a boat near by with flowers at the bow, the open way as the line into the picture, low sun from the side.
    - Phanom Rung, golden hour: from the naga bridge up the great stair to the tower, side light on the carved gable.
    - Pha Sorn Kaew or That Phanom after dark, floodlit, with people and candles near the eye.
