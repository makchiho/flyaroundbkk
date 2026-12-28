# Light while playing

What was played, what was wrong, how bad (1 stops or looks broken, 2 disturbs, 3 small), and what became of it. "Film" is thirty pictures a second
as in play, looked at one by one (`film=` in `tools/dev/play.js`, `tools/dev/film.py`).

| where, how | what | how bad | now |
| --- | --- | --- | --- |
| dusk, anywhere | the sun's last light went out in a single picture at 18.35 h; all lit windows jumped to full at 17.5 h | 2 | mended: both fade |
| weather changing, day and night | the light of the street stepped twice a second, up to 0.13 stops | 2 | mended: every picture |
| any clock that runs | the light moved every twenty seconds | 3 | mended |
| Bang Rak, 100.5305,13.7235, tuk-tuk, night, rain, computer | shop fronts flashed orange and white in single pictures: two walls in one plane. In the modelled blocks of Bangkok some 670 walls lay so | 1 | mended (`js/hero/flush.js`), test `flush.mjs`; four pictures one after the other, before and after: `sky-shops.jpg` |
| Sathorn Unique | stood twice in one place, from two districts | 2 | mended: once |
| scenes with a sun that moves | the hour went on ten times a second: shadows in jerks | 2 | mended: every picture |
| Siam, by day, car, 54 km/h, computer | steady, nothing found | | |
| Siam, 20:30, car, computer | steady, nothing found | | |
| on foot, 17:24, turning right round, phone | exposure steady, faces to be seen | | |
| Chiang Mai, 17:36, turning right round, phone | exposure steady, faces to be seen | | |
| Korat, 21 h, dry and in rain, tuk-tuk, phone | the road is to be seen, the wet one beautiful | | |
| Khun Tan, by day, off the road, phone | plants before the lens; light steady | | |
| Samut Sakhon, salt barn in the storm ("no rain either") | it rained indoors in the first pictures after every cut: the map of roofs waited for the shadows | 1 | mended (`lookUp` in `js/shade/rain.js`), seen in the film; before and after: `sky-barn.jpg` |
| the same, and other scenes under roofs or against the light | faces nearly black by day | 2 | mended: by day the crew's lamp is a white board that gives back some of the sky |
| 25 scenes of dusk, night, rain and noon, computer | faces to be seen; hour and light hold from shot to shot | | |
| Kret, `side/kret` 3; the Mekong, `isan/naga` 4 (both begun at that step) | nobody in the picture, or people standing in the water | ? | perhaps only because the way there was skipped: for `missions` to look at |
| Khon Kaen, noon, tuk-tuk through the traffic | error in the console when a vehicle that has no driver's seat is hit (`js/play/vehicles.js`) | 2 | mended |
| Bang Rak, in the air, rain coming up in two seconds | light and clouds change without a step | | |
| Khon Kaen direction Korat, 21 h, rain, 47 km/h, film of 60 | lamps, flowers and curbs pass steadily, no flicker | | |

Not played: a road tunnel from inside (the blind drive to the one of Khon Kaen left the road), the phone in rain by day, the other scenes.
The test for steps in the light of dawn and dusk is in `tools/test/firstlight.mjs`; `tools/dev/sky/steps.js` finds them in the page.
