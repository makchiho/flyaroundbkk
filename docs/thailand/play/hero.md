# Bodies: crashes, falls, walking, scenes

Played on a computer's picture size with software drawing: `tools/dev/missions/live.cjs` (real keys, one page left open) and `sheet.py`.
How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| Where, what was done | What was wrong | How bad | Mended, or whose |
|---|---|---|---|
| Yaowarat, sedan, 88 km/h into six people in the lane | Five fall, thrown to the sides, nobody under the car or in a wall | | good |
| The same, tuk-tuk at 33 km/h | Four fall, two jump aside, all get up and complain | | good |
| The same, tuk-tuk at 11 km/h | Nobody falls, all step aside | | good |
| Scooter at 60 km/h into the back of a tuk-tuk | Slides off to the side, rides on | | good |
| Scooter at 58 km/h into a shop | Rider over the handlebars, lies, sits up, stands beside the scooter | | good |
| From a car straight on to a scooter | Rider without a helmet | 2 | mended, js/play/hero/index.js |
| On foot, sharp turns while running, taps to and fro | The standing foot slid up to 11 cm and the leg was wrung by up to 170 degrees | 2 | mended, js/play/hero/gait.js: 5 cm at most, for a twentieth of a second; `tools/test/steps.mjs` |
| On foot: starting, stopping, circles, walking and running | Feet stand still | | good |
| River: swimming, treading water, turning | | | good |
| In and out of a sedan, a tuk-tuk, a scooter | Beside the tuk-tuk its roof fills the picture for half a second | 2 | js/play/camera.js, sent on |
| On foot between two parked cars in a lane (scene x -1997, z 127), after 1.6 s of walking across the view | The camera looks steeply down, only the player's hair is in the picture; two seconds later it is right again | 2 | js/play/camera.js, sent on |
| Knocked over, on the level and on the stair of a station (scene x 297, z -119) | While getting up the player sank back to lying for a moment, then stood; down a stair the fall began anew at every step | 1 | mended, js/play/hero/motion.js, tumble.js, js/play/walk.js; seen; `tools/test/steps.mjs` |
| Up and down that stair, turning on it | | | good |
| Knocked over on a steep lawn (Golden Mount) | Lies along the slope, gets up | | good |
| A few seconds after stopping or getting up | Both arms spread wide for a stretch | 2 | mended, js/play/hero/modes.js: only after 45 s of standing |
| Lying on the stair | Passers-by walk through the player's legs | 3 | js/th/folk/mind.js, sent on |
| Yaowarat, the junction at x -2007, z 67 | Vehicles drive through the glass front into the gold shop | 2 | js/play/drive.js, sent on |
| About 58 steps of the scenes, sheet by sheet | Poses are calm. Uncle Saeng's hands did not meet behind his back | 3 | mended, js/th/folk/gestures.js |
| The same | Many lines show an empty place, not who speaks; one or two black pictures at the start; list sent | 1 | js/play/missions |
| south/shadow, step 5 | The lake has no water: its lilies hang in the sky over the player | 1 | js/play/missions or the water, sent on |
| Children in scenes | The simple figure does not show most gestures | 2 | js/traffic/figure.js, being done |

Not played yet: boats, songthaews, lorries and trains (in and out), a real phone, the scenes on an upright screen.
Scenes were entered at a step directly, not played from the start: an empty place may be late loading there.

## Scenes without their people

Film strips of 99 scene steps, each entered from far away as a story that is taken up again. The poses were calm; what was wrong was who was not there.
Five causes, all of them the first arrival at a place:

| seen | cause | mended in |
| --- | --- | --- |
| nobody in the picture, the player on a bicycle 270 m off (Ko Kret and others) | sent there in the vehicle of the step before; the scene took them for on foot and there already | `scene()` in js/play/missions/world.js |
| four lines without anybody (Phanom Rung) | a journey ends on the nearest street; the curtain only asked whether that street stood | `there()` |
| up to the chest in the paving | the land bears before the terrace on it does | `grounded()` |
| the first shot from thirty metres up | the camera had made room for itself while the land was missing | `anew()` in stage.js, tested in tools/test/stage.mjs |
| people seven metres beside the picture (Phu Wiang) | a place moves from its dot on the map to where it was built, and its people did not come along | `point()` |

Thale Noi without water is no fault: the samples of the land here are older than the lake (handover/gulf.md).
