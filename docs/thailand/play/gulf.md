# Played through: the Gulf

What was played with real keys and touches, what was wrong, and who mends it. Kinds: 1 stops the game or looks broken, 2 disturbs, 3 small. What is not in the
first table has not been played.

| played | on | how far |
| --- | --- | --- |
| Jet-Ski Race at Koh Larn (east/champion) | computer | all of it: both scenes line by line, the walk to the jet-ski and the race with real keys (won by 28 m); resumed at the last scene |
| Durians to Chanthaburi (east/pebble) | computer | the tables on foot, both scenes, the load lost on purpose twice; 3 km of the 8 km drive with real keys |
| A Storm (east/light) | computer | the first and the last scene, the whole voyage and the landing with real keys; the bulb broken on purpose, the time run out on purpose; to the card |
| A Flute on Koh Samet (side/rayong) | computer | from the first word to the card with real keys |
| A Hundred Baskets (side/songkhla) | computer | the talk, the drive three times (time run out twice), the party |
| The Nora Dance (side/nakhonsi) | computer | the talk, the dance with real keys, half the drive, both last scenes |

| where | what was wrong | kind | |
| --- | --- | --- | --- |
| every story | taken up again (after a reload) at a scene: the scene ran with nobody in it, the player still in the old vehicle | 1 | mended, `move` in world.js; `live.cjs resume` shows it |
| every story | whoever of the cast stands on open ground between the camera and the player was left out of the picture | 1 | mended, `covers` in js/th/folk/company.js, with a test |
| every story | nothing skips a whole scene | 1 | sent to `hud` |
| every story | "Go on" names no key, and Space does nothing | 2 | sent to `hud` |
| champion | a voice from "the crowd" while the camera stays on somebody else | 2 | mended: her grandson stands there and says it |
| champion | "The sea's the same size": the player's back hid who said it; a parasol covered half the first picture of the ending | 2 | mended, other cameras |
| Yai Jood | the dyed jacket keeps brown stains at buttons and seams | 2 | for `people` |
| the grandson (body `boy`) | looks like a small grown man | 3 | for `people` |
| champion | no race: her machine did 17 m/s, the player's 24; whoever held the key down was 670 m ahead at the finish | 1 | mended: 23.5 m/s; overtaken on the first leg, 10 to 30 m apart to the end |
| champion, every jet-ski steered by others | from 14 m off (computer 25) a long open boat with somebody floating above it | 1 | mended, js/play/garage/boats.js; tools/test/seats-afar.mjs |
| pebble (and every story with places to ask at) | whoever walked on briskly cut off the answers, and lost the joke | 2 | mended, `find` in engine.js: a place reached while they speak has its turn afterwards |
| pebble | father (96) and son (62) looked like twins | 2 | mended with cloth and a hat; one figure for all old men is for `people` |
| pebble | a dealer called "The crowd" | 3 | mended |
| pebble | three marks stand in one line at the tables, their distances over each other | 3 | |
| light, and a dozen lines in other stories | "(the lamp lights ...)" had "The crowd" as its speaker | 3 | mended in js/play/hud/story.js: what is wholly in brackets is said by nobody |
| light, pebble | hats sat over the eyes of every old man | 2 | mended, `HEADS` in js/th/folk/extras.js |
| pebble | began in the storm of whatever was played before | 2 | mended, the sky is set |
| pebble, Raksakchamul Road at Soi 2 | a car turning out of the side street stood across the player's nose for 150 s, the lane before it empty, until the time was up ([picture](gulf/jam.jpg)) | 2 | sent to `walk` |
| light | "make for that small light": no light to be seen before 200 m | 2 | mended, the masthead lamps carry through the rain (missions/fleet.js) |
| light | after "Casting off" and south of the island the boat pointed away from the goal | 3 | mended, headings in places.js |
| light | a fisherman's shout and the marine radio were "The crowd" | 3 | mended |
| every story | a second try on foot began with one's back to the goal | 2 | mended, `retry` in engine.js |
| light, whoever gets out at a pier | the second try began in the water beside the pier | 2 | mended, `step` in engine.js: the place is noted once one stands |
| light, and everywhere | "E Climb up" did nothing (Space did) | 1 | mended by another part, came with th/next of 23:00 |
| rayong, and every scene with a sky of its own | began in the storm of the story before, the sun came out in mid-sentence | 2 | mended, `enter` in engine.js: the sky is part of the cut |
| rayong, pole, bell, seas | boats set down on open water looked away from the goal | 2 | mended, `leap` in engine.js: the bow points to where it goes on |
| cooking and music | the note with a dot named no key | 2 | mended, "E" on a keyboard (hud/story.js) |
| songkhla, and wherever a story lets people stand | Hia Tim stood a metre up, on the saddle of a parked scooter | 1 | mended: js/th/roadside/standing.js keeps those 209 places free; test story-spots.mjs |
| songkhla | the pick-up stood so that one had to turn round in the traffic at once; too little time for a careful driver | 2 | mended |
| songkhla | a lantern pole between the two old classmates, "Sit here. Next to me." | 2 | mended |
| rayong, phone and computer | the way to the boat: the mark pulled one against the railing, where the button said "Climb up" and "Sit down"; the stairs were known and not shown | 1 | mended, `bends` in engine.js: ways that lie beside the straight line are shown too, in seven stories; test in missions.mjs |
| every way with bends | one stood in the ring and nothing went on: drawn 1.2 m, counted 0.9 m | 2 | mended |
| nakhonsi | "Dance after Kru Nora": nobody danced, one looked at a road | 1 | mended: she dances, the player dances along (`you: [.., 'dance']`), her verdict is a scene |
| cooking and music with a stage | whoever stood between camera and player vanished | 2 | mended, `filmed` in js/th/folk/index.js |
| songkhla | eighty classmates, some fifteen at the tables | 3 | |
