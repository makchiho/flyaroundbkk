# Gulf: Maeklong, Damnoen Saduak, Pattaya, Sanctuary of Truth, Hua Hin, Samui

Seven places by hand (Samui is two: `samui`, the golden Buddha of Ko Fan, and `plai-laem`, the temple in the lake). All have been seen on the real land with real materials, light and people in the viewer; `samui` also in the whole game, where the player walked round the hall, over the court, up the stair and round the image.

## What stands
| place | triangles far / with the eye in it | seen |
| --- | --- | --- |
| `maeklong` | 16k / 204k (484k in the viewer with the train) | morning and late afternoon, without a train, train coming, train a few metres away |
| `floating-market` | 15k / 101k | half past seven and eight, from boats and from the bridge |
| `pattaya` | 18k / 266k in Walking Street (the test stands on the far shore and says 2k) | rain at night, arch and letters at dusk, bay, beach |
| `sanctuary` | 20k / 503k: 3k over | morning from the hill, lagoon, from the sea, inside; not at night |
| `hua-hin` | 7k / 131k | station, platforms, beach at sunrise; not at night |
| `samui` | 6k / 284k | sunrise, dusk, night, from the sea |
| `plai-laem` | 8k / 150k | morning, dusk, night |

Numbers of `node tools/test/place.mjs NAME`; draw calls 4 to 32. All seven say "all well".

### Files
- `js/th/market/`: shared by all markets: `goods.js`, `stalls.js` (its `parasol` is the canopy alone, 1 m in radius: give it a pole and a height), `boats.js`, `folk.js`, `smoke.js` smoke, steam and incense in one draw call.
- `js/th/maeklong/`, `floating-market/` (`water.js`: silt, wakes), `pattaya/`, `hua-hin/` as their first lines say.
- `js/th/sanctuary/shore.js`: lagoon, scaffold, workshops, deck on the hill, jetty, weathering.
- `js/th/plai-laem/figures.js`: Guanyin, dragon, laughing Buddha, lotus seat.

## How to look
- `tools/dev/gulf/page.sh open PLACE [--train]`, then `page.sh shot out.png "await hour(8); await eye(x,y,z, tx,ty,tz, fov)" ...`, `again` after a change, `close`. `PORT=8812` for a second page; not more than two. **Write `await`**, else the picture is black.
- `--train` brings the real train to Maeklong: `await trainAt(4, -1)` stops the clock with its front 4 m from the middle, coming in; `trainAt(null)` nobody near.
- A white floor in a picture means the eye is under the ground: the town of Pattaya lies 2.6 m above the zero of its place.
- `js/th/list.js` must be made again (`page.sh` does it) before the workers know changed pads. It is not committed.

## Decisions and dead ends
- `level` belongs in every place by water. Without it the zero of the floating market was the bed of the canal, and the water of the map stood over the boats.
- Everything that moves is a function of `clock.time()`; no random numbers.
- Maeklong asks js/th/transit for the timetable; the train, track and timetable are theirs.
- `roof()` closes both gables. A wing one looks through from inside needs `wing()` in `sanctuary/wood.js`.
- The survey from space takes roofs and trees for ground: a wide `cap: true` pad first in the list takes such a false hill away (Samui, Pattaya).
- `P.path` lies on the ground, 0 in the flat sketch: hence `P.flat ? ... : ...` in Pattaya.
- Images in the Sanctuary and at Plai Laem are generic figures of our own; never copy a real sculpture. Hua Hin: plain names, no mention of royalty.
- Plai Laem: heights (about 15 m with the seat) are worked out from the width of the bases in the open map; no source gave a figure. Samui: sources say 12 m or 15 m; it is 12 m on a seat of 4.4 m.
- `js/shade/mirror.js`: a ripple that points just past the rim of the picture takes the colour at the rim; before, bright rags of sky stood along it.

## Known faults, worst first
1. People within about 3 m of the eye have dark specks, in the viewer (js/people or js/th/folk, not ours); in the game at Samui there were none.
2. Some houses of the map near Plai Laem and Pattaya have flat black or white openings on the ground floor.
3. Sanctuary 503k with the eye in it.
4. In one picture of the whole game a tree top hung in the sky east of Samui.
5. Pattaya: a long shed of the map stands left of the arch; Walking Street ends hard where the modelled houses stop.
6. Hua Hin: casuarinas are coarse from the middle distance; legs of the ponies swing stiffly; the train at the platform and the raised stones have not been looked at again.
7. Maeklong: traffic does not stop for the train at the crossing.
8. Only Samui was walked through by the player; nothing was seen on a phone.

## Next
1. Walk the other six in the game (`play.js`; a start is moved to the nearest way of the map, so read `play.me` first): bridges of Plai Laem, planks of the floating market.
2. Hua Hin and the Sanctuary at night. 3. Fish that crowd round the bridges of Plai Laem.

Postcards: `docs/thailand/shots/gulf-1.jpg` floating market in the morning, `gulf-2.jpg` the train in Maeklong, `gulf-3.jpg` Guanyin at dusk.
