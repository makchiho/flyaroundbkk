# Played for the sound, 28 December

How bad: 1 stops or looks broken, 2 disturbs, 3 small. Everything was measured on tapes or in the log of the desk; nobody has listened.

| What was played | What was wrong | How bad | Now |
| --- | --- | --- | --- |
| Scene at Hua Lamphong (`bkk/stool`) | the people of the stories moved their lips and had no voice at all | 1 | mended: js/sound/tongue.js. A voice per person, begins and ends with the lips; on the page it stopped at a skip and at a quit, a pause is only in the test |
| Somebody in the street speaks to you | the voice lasted 1.4 to 3.8 s whatever the lips did, and was another voice at each line | 2 | mended, the same file |
| Car into a wall (sedan, START, 18 m/s) | one bump for everything; `bump.big` was never played | 2 | mended: js/sound/crash.js, by speed, mass and what was hit |
| Car along a wall | tyres squealed, no steel; `scrape` was in the bank and nobody played it | 2 | mended: js/play/horn.js |
| Tyres that slide on grass or gravel | silent | 3 | made (js/play/horn.js), not yet taped |
| 30 things run over within a second (told by hand) | nothing sounded | 1 | mended: ten voices at once at most were seen, peak -3 dB, no clipping |
| Thing by thing: plastic, wood, metal, glass, cloth, leaves, clay, water | | | 6 to 18 dB over the street at 5 m |
| Crash on a phone after 45 s of driving | what nobody hears for 30 s was thrown away, so the first blow would have waited until it was made | 2 | mended: `desk.hold` keeps 2 MB ready at the wheel; the blow came in the same tenth of a second, 15.9 of 16 MB used |
| 24 vehicles through their own gearboxes (`tools/dev/sound/driven.mjs`, calculated, not in the page) | nothing: 10 to 20 dB between standing and pulling, no clicks in the engines; the two pedal ones show a few steps, which may be the chain | | computed live, there is no loop |
| Scene at Hua Lamphong, between the lines | the people of the story went on babbling like passers-by, with closed lips, only 4 dB below the story's voice | 2 | mended: js/sound/crowd.js |
| A story left while a train of it arrives | its noise went on for up to 9 s | 3 | mended: js/mod/sound.js |
| Pickup through stalls, carts, bollards and parked scooters in Siam (the game's own events, 45 s, four times) | the thud and the voice of whoever is hit, clay, cloth and leaves came too late and were dropped | 2 | mended: all are held ready |
| The same, somebody hit in the middle of a falling stall | not heard, seven other sounds were quicker | 2 | mended: a person always gets through |
| The same, women | cried out with a man's voice | 2 | mended in the code and the test; in the last drive only men were hit |
| The same, after all this | nothing: people yelp and jump aside, grumble afterwards; peak -3.8 dB, no clipping | | |
| 20 land vehicles one after the other, phone emulated, idle and full throttle | nothing: each is heard, 13 to 16 of 16 MB; after getting out no engine goes on | | |
| A train of a story arrives and the story is left | | | silent 0.6 s later, else it goes on for 9 s more |

Not played yet: tyres on gravel and grass (in Lumphini the ground was concrete everywhere), the boats in the page. A call, a locked phone and a first touch that is refused are only in tools/test/soundstart.mjs, where the browser is made to behave like that. No real phone, no silent switch, and nobody has listened.
