# Free roaming at a laptop, by somebody who knows GTA and has read nothing

Played with real keys and a real mouse: `tools/dev/player/roam.mjs` (how to: at its top). Its step `watch` names every vehicle that came or went in the picture nearer than 150 m.
How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| Where, what was done | What was wrong | How bad | Mended, or whose |
|---|---|---|---|
| First screen, "Walk", past the tuk-tuk, up to a taxi in the queue on Henri Dunant Road | E would take the taxi, but the screen went on saying "Walk to the tuk-tuk" and named no key | 2 | mended, js/play/hud/first.js |
| The same street, any drive | A dozen vehicles and more appeared at once, the nearest 26 m ahead: as the hour goes on the streets were topped up all in one picture (js/traffic.js, `seen`) | 1 | mended, seen before; after: see below |
| The same street | Cars came and went 20 to 80 m ahead: "nobody looks" asked for the first point of a street only, which may lie behind one while its end lies before one | 1 | mended, js/traffic.js `hidden` |
| Waiting in a queue | Cars dissolved 75 m ahead | 2 | mended: from 155 m only, js/traffic/sim.js |
| Bumping the first tuk-tuk at the kerb | An error in every picture from then on: the world stands still, only the speed goes up | 1 | mended, js/play/vehicles.js; seen: it is pushed 1.4 m, no error |
| Racing down Henri Dunant Road through motorbikes | Bikes knocked over climbed into the sky, 15 to 18 m, each on its own box | 1 | mended, js/play/vehicles.js; seen: it lies on the road, its rider picks it up |
| Blind alleys, at Asok | Two cars came out of nothing 22 and 31 m off | 1 | mended, js/traffic/sim.js; not seen again since |
| Taxi at 30 km/h into the tail of a standing car | Stopped dead as at a wall | 1 | mended by drive (js/play/shunt.js): they are pushed aside; seen |
| Beside another car, away from the tuk-tuk | Nothing offered to get in | 2 | mended, js/play/hud/first.js; seen |
| Getting in | The camera stayed where the walker had it | 2 | mended, js/play/drive.js; not yet seen |
| Jet-ski, speedboat, long-tail | They turned like barges, 15 to 18 degrees a second | 2 | mended: 24 to 38, js/play/vehicles-specs.js; seen on the river: jet-ski and long-tail |
| Reversing into the queue | Two white cars stood half inside each other | 2 | walk |
| Plaeng Nam Road | In one picture 6 vehicles gone and 3 come, 110 m off | 2 | open, cause not found |
| Phlapphla Chai Road | A scooter 9 m off jumped 8 m in one picture | 2 | open, cause not found |
| Bollards on the pavement of Henri Dunant Road | One drives through them and they stay as they are | 2 | roadside |
| Driving at people | They stepped aside, but could not be knocked over | 2 | mended by people, hero and drive; seen |
| 65 km/h along the pavement of Yaowarat | Part of the crowd stood in the truck bed and in the cab: only 30 people are awake at a time | 1 | mended, js/th/folk/mind.js; seen: 5 hit instead of 2, nobody in the car |
| 90 km/h on the pavement of Henri Dunant Road | The car stood still for a second while the speed went from 89 to 97 | 1 | mended, js/play/wheels-thing.js, with a test, tools/test/held.mjs; the place itself not driven again since |
| Food stalls of Yaowarat Road | Stop a pickup dead at 65 km/h; the posts of the awnings stick through the car | 2 | mended by roadside, seen: stands, tables and awnings fly, bollards too (player-desk/bollards-give-way.jpg) |
| Side lanes of Yaowarat, heaps and crates (scene -2397, 577; -2399, 605; -2417, 574) | Knocked away, and yet the car stops dead, 55 to 7 km/h: drawn at 0.85 of their size but solid in full size, so the solid part was not found and stayed, unseen. 5 of 10 | 2 | mended here (js/lm/yaowarat/goods.js), seen: 0 of 10; test firm.mjs |
| Canal beside Charoen Nakhon Road (scene -2080, 2094) | A house floats across its mouth, a tree stands in the water | 2 | house mended by houses (th/houses), not yet seen; the tree: open |
| Motorway 7 at Bang Bo (scene 40740, 12390), 170 km/h | An access road that should pass below crosses all lanes on the level, cars and people with it. Such crossings between Bangkok and Pattaya: 247, 200 of them with under 1.5 m between the two (tools/dev/player/level.mjs) | 2 | ground |
| Motorway 7, 5 km before Pattaya (country 46155, -87464) | The bridge of a side street has no height: its railings stand across all lanes like a fence, and one can only go round over the grass. Five such places between Bangkok and Pattaya; at 34 more the motorway should be on top | 1 | ground (player-desk/bridge-across-motorway.jpg) |
| Motorway 7, 4 km before Pattaya (country 45031, -87522) | The wall of an empty plot runs across the motorway: its bridge there has no height, and counted as a roof overhead | 1 | wall mended, js/th/roadside/rules.js, test in roadside.mjs; seen, driven through at 90 km/h; the height: ground (player-desk/walls-across-motorway.jpg) |
| Motorway 7 at Phan Thong (country 56013, -30771) | The motorway is a meadow: grass over the asphalt, wheels in it. The ground only gave way for roads of its own cell, and long ones belong to that of their middle: 236 of 3,749 km round there | 1 | mended, js/cut.js, test tools/test/longroad.mjs; seen at the same place |
| There, before the canal | The carriageway dips by about a metre: the bridge ends on the slope of the canal, not on its bank | 3 | ground |
| The same motorway | No crash barrier between the carriageways, bare ground | 3 | ground |
| City bus on Sukhumvit (scene 3167, 764), only W held | Brushing the stairs of the Skytrain it swings round by 40 degrees in a second at 10 to 13 km/h, twice out of two | 2 | mended by drive (th/drive c729de3b7), not yet seen (player-desk/bus-spins-at-pillar.jpg) |
| Speedboat on the open sea off Pattaya | The guide goes on saying "150 m, Turn left" from the way by road | 3 | hud |
| Flying straight on for 25 s without moving the mouse | The tuk-tuk flies off by itself and the start menu lies over the picture | 1 | mended: three minutes, js/ui.js; not yet seen |
| Flying at 390 m, E | "Too high to land", although the line had said that E lands | 2 | mended by somebody else: it comes down from any height; not yet seen |
| People stepping aside | A man and a woman stood inside each other | 2 | mended by people (th/people), not yet seen |
| Squeezed against a wall | The camera comes so close that it cuts the car | 3 | drive |
| Any crash | The speed shown lags: 42 where it is 8 | 3 | hud |
| A scooter that fell | Its rider goes on sitting on it like a puppet | 3 | hero |
| Bus windows | The passengers have a black band over their eyes | 3 | transit |
| Expressway | Nearly empty | 3 | walk |

## Good, leave it

Taking a car out of the traffic: the driver gets out, steps aside, one gets in, two seconds and a half. Kerb and median at 30 km/h. The picture while turning. The sports car (88 km/h in 3.2 s). The expressway at 165 km/h, a glance off its barrier, a handbrake turn with its marks. Cars pushed aside with a pickup. Spray of the jet-ski, swimming. The river: leaning into a turn round the dinner boat. Onto a viaduct with the flying tuk-tuk, over the parapet, a leap of 14 m, down, up again. Yaowarat: dust, dents, a taxi spun round. A fall with the scooter, up again after two seconds and a half.

## Not played yet

A real ramp, the bus in traffic, house roofs, sounds. Played by now: Bang Bo to Pattaya, in stretches and set down past the first fence; the speedboat (lifts, sprays, leans: good); a jump with a roll set off by the tool (lands on its wheels); 13 km beyond the border at Mae Sot and 70 km out at sea there is no edge.
