# Free roaming at a laptop, by somebody who knows GTA and has read nothing

Played with real keys and a real mouse: `tools/dev/player/roam.mjs` (how to: at its top). Its step `watch` names every vehicle that came or went in the picture nearer than 150 m.
How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| Where, what was done | What was wrong | How bad | Mended, or whose |
|---|---|---|---|
| First screen, "Walk", past the tuk-tuk, up to a taxi in the queue on Henri Dunant Road | E would take the taxi, but the screen went on saying "Walk to the tuk-tuk" and named no key | 2 | mended, js/play/hud/first.js |
| The same street, any drive | A dozen vehicles and more appeared at once, the nearest 26 m ahead: as the hour goes on the streets were topped up all in one picture (js/traffic.js, `seen`) | 1 | mended, seen before; after: see below |
| The same street | Cars came and went 20 to 80 m ahead: "nobody looks" asked for the first point of a street only, which may lie behind one while its end lies before one | 1 | mended, js/traffic.js `hidden` |
| Waiting in a queue | Cars dissolved 75 m ahead | 2 | mended: from 155 m only, js/traffic/sim.js |
| Taxi at 30 km/h into the tail of a standing car | Stops dead as at a wall, the other does not move, no sound or dust seen in the picture; 5 s of full gas move nothing | 1 | drive, walk |
| Reversing into the queue | Two white cars stood half inside each other | 2 | walk |

## Good, leave it

Taking a car out of the traffic: the driver gets out, steps aside, one gets in, two seconds and a half. Kerb and median at 30 km/h. The picture while turning.

## Not played yet

Expressway, Chinatown, Pattaya, ramps, roof, river, boats, jet-ski, bus, scooter, the edge of the map.
