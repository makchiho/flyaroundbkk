# At the wheel, badly on purpose

Played with real keys on a computer and with two fingers on an iPhone 14 on its side (`tools/dev/player/roam.mjs`, `--phone`), by hand and by
`tools/dev/drive/clumsy.py`, round Siam. The game ran faster than the clock and mostly without pictures: nothing here says how smoothly it goes or how it sounds.
How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| Where, what was done | What was wrong | How bad | Mended, or whose |
|---|---|---|---|
| Any wall, pedal down | The car stood there for good | 1 | mended: it turns along the wall after half a second |
| Behind a bus, pedal down, tuk-tuk | Wedged for 3 s and more, the bus did not move | 1 | mended: whatever stands there is pushed off |
| A thin pole before the middle of the bumper | Driven through without a bump | 1 | mended (found by `roadside`) |
| Narrow soi, nose to a wall | Carried 20 m away after 2 s although one could reverse | 2 | mended: 6 s then |
| Rocking to and fro in a tight place | Carried away while it still moved | 2 | mended: only what stands counts |
| Scooter into a taxi at 55 km/h | Rider and bike stood up together | 2 | mended: he flies, the bike lies |
| Motorbike run into | Its rider stood upright beside it, right before the lens | 2 | mended: goes down with it (found on the phone) |
| Scooter that was hit | Lay on the roof of a car, in the air | 2 | mended |
| Hand-brake at 60 km/h | Tyre smoke in big blobs before the lens | 3 | mended |
| Hard crash | Nothing flew | 2 | mended: dust, splinters, sparks |
| A column or a tub dead ahead, pedal down | Turned a little to and fro and never got round, any vehicle | 2 | mended: it picks a side and keeps to it |
| Getting out | The body was drawn in the vehicle for one more picture; seen with the long-tail | 2 | mended (found by the lead) |
| Siam, a motorbike of the traffic, 130 m off | Vanished in the picture (`regulate` in js/traffic/sim.js) | 2 | `walk` |
| Rowing boat backwards on open water | Set down 200 m away: rowing starts so slowly that it passed for stuck | 1 | mended: ten seconds of patience on open water |
| Sukhumvit, scene 3166, 764, bus against the stairs of the Skytrain | Spun at 45 degrees a second (told by `player-desk`) | 2 | mended: what is long comes round slowly |
| The same place | Set free with its nose in the next pillar, again and again; or wedged at a shown 5 km/h and never set free | 1 | mended: the whole length and eight metres before it must be free; it goes by the ground covered |
| Phone | No hand-brake | 2 | mended by `player-phone`: swings to 50 degrees and is caught |
| Into the canal at Charoen Nakhon Road | Out after 2 s, dry, on a road 75 m on | 3 | left: it is the last free place |
| Yaowarat, scene -2007, 67 | A tuk-tuk went through a glass front into a shop (told by `hero`, not found again) | 2 | houses |

## The long drives
Two and a half minutes each with keys, by `clumsy.py`, twice. "Carried off": how often it hung and had to be set free in that time; the first round was
before a column dead ahead was driven round, the second after it. One motorbike of the traffic vanished in the picture, 130 m off, in the second round.

| Vehicle | Carried off before | after | People run into | Riders thrown |
|---|---|---|---|---|
| tuk-tuk | 0 | 0 | 4 | |
| frog | 4 | 0 | 6 | |
| e-tan | 3 | 0 | 3 | |
| samlor | 2 | 0 | 0 | |
| scooter | 1 | 0 | 2 | 2 |
| motorbike | 0 | 0 | 3 | 9 |
| moped | 2 | 0 | 0 | 4 |
| bicycle | 1 | 1 | 0 | 0 |
| hatchback | 2 | 0 | 12 | |
| taxi | 1 | 1 | 6 | |
| pick-up | 1 | 1 | 8 | |
| songthaew | 1 | 0 | 1 | |
| van | 2 | 0 | 9 | |
| SUV | 1 | 0 | 17 | |
| off-roader | 1 | 1 | 9 | |
| sports car | 3 | 0 | 7 | |
| bus | 0 | 0 | 8 | |
| lorry | 1 | 0 | 6 | |
| sound truck | 0 | 1 | 1 | |
| saloon | 0 | 1 | 4 | |

On the phone, two minutes each by `clumsy.py --phone`: tuk-tuk, taxi (twice, other traffic each time), motorbike, pick-up, frog, bus, scooter, sports car, moped.
Carried off: taxi 3 and 0, sports car 1, the others 0. On the river by Yaowarat with keys, two minutes each: long-tail 1 (between the bank and a
corner), speedboat 0, jet-ski 0, rowing boat 1 (the fault above).

## Not played
The ten minutes for each vehicle that the order asks for. Boats by touch. Outside Bangkok. Night (only the long-tail at dusk) and rain. With sound. On a real phone.
