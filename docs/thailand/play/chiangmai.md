# Played: Chiang Mai, and six stories of the north

Played with real keys (computer, 960x540) and real touches (emulated iPhone 14) through `tools/dev/chiangmai/hands.cjs`; the robot of the
missions says where to go, the keys and thumbs go down for real. Where the robot walked into a wall it was lifted on: such stretches count as
not played. How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| what | seen on | fault | bad | state |
| --- | --- | --- | --- | --- |
| page opened far from Bangkok | computer | `Quarter.move` fell over a quarter with nothing built yet, the page stopped at loading (only seen with `?still`) | 1 | mended (`js/engine.js`) |
| every meeting | both | whoever is met kept the heading of the place: back or hair to the player and the camera | 2 | mended for all stories (`world.js`, `scene`) |
| every scene in a full place | computer | the crowd takes 40 people; after that whoever the story needs did not come (Nid at the last scene of the brick) | 1 | mended (`js/th/folk/company.js`), test in `folkcompany.mjs` |
| district and province of one name | both | "Phra Nakhon Si Ayutthaya, Phra Nakhon Si Ayutthaya" | 3 | mended (`js/play/hud/index.js`) |
| north/brick, start | both | Nid and the player talked in the lane, cars went by at arm's length | 2 | mended: on the pavement before the ruins |
| north/brick, river | both | the boat began in a pond with no way to the river: the crossing could not be made | 1 | mended: begins on the Chao Phraya; `tools/dev/chiangmai/boats.js` fills the water for every boat trip of all stories: all 29 can be made |
| north/brick, light | both | 18:36 and dark on the river, then 18:00 and golden ashore | 2 | mended |
| north/brick, end | both | the wrapped brick hung in the air while "a brick goes home"; the last picture was a floor | 2 | mended: it sits in the wall, both kneel beside it, the last line has the towers behind it |
| north/spectacles, chase | both | two monkeys: the thief of the first scene stayed, and the close-up showed that one, head down | 2 | mended (`world.js`, `mover`) |
| north/spectacles, end | both | "(puts them on)", and there were no spectacles on her | 2 | mended (`wears` on a line) |
| boat and mark | both | the mark over the water points straight at the bank where the river bends | 3 | `hud` |
| after a scene of theft | computer | the crowd that had been sent away stood there again at once, in plain sight | 1 | mended: it comes back once the player is 150 m away (`world.js`) |
| a scene in a meeting without a place | computer | the picture `spot` stopped the page | 1 | mended (`stage.js`) |
| north/shoe, climb | phone | 250 s for the stairs are too few on a phone | 2 | mended: 340 s; seen: failed once, made it the second time |
| north/shoe, dawn | both | the city below was not to be seen | 2 | mended: the first and the sixth picture look over the balustrade |
| every scene | phone | the small map came up in the middle of scenes | 2 | mended (`play.css`) |
| after a photograph for a story | phone | the button stayed, read "Story" and took the place of "Get on": nobody could ride on. Five stories | 1 | mended (`engine.js`, `index.js`), test in `missions.mjs` |
| side/sukhothai, photograph | both | the spot lay in the water, out of reach by bicycle; the pin said "5 m" for ever | 1 | mended: ride to the footbridge, walk out on it, take the picture from there |
| side/sukhothai, first and last talk | phone | on the carriageway, the last one on the highway opposite a petrol station | 2 | mended: on the pavement and beside the road, both under a tree |
| side/sukhothai, end | phone | "the halves meet", and no bowl: nobody had made one, the picture quietly became another | 2 | mended: the bowl in two halves, test in `stage.mjs` that every picture of a thing has its thing |
| side/phitsanulok, the catch | computer | the best moment was an empty lane: no chef, no pan, no greens; he also spoke unseen before and after | 2 | mended: he tosses the pan, the greens fly over the lane on every note and land on a plate (`world.js` `throws`) |
| Doi Suthep, 1 km below the top | both | the drawn way runs into the bank on the left, who follows it tips over | 2 | mended in `clear.js` (narrow roads), test in `clear.mjs`; not driven again yet |
| every tune (nine stories) | phone | arrows only by the stick, and nothing at all to press for the dot, which nobody was told | 1 | mended: four buttons under the thumbs, the one whose turn it is lights up; on a keyboard the dot reads E (`hud/story.js`, `play.css`), seen and struck by touch in side/phitsanulok only |
| people of a story | both | wiped their brow, hand over the face, in the last tender picture | 2 | mended (`js/th/folk/mind.js`) |
| side/phitsanulok, market | both | the greens were fetched in the middle of a large crossing; 100 s back were too few for whoever stops at red | 2 | mended: at the shops before the crossing, 165 s; not ridden again yet |
| side/sukhothai, first word to card | computer | an outside stair of a stilt house stands in the lane, one hangs there three times (pictures/chiangmai-stair.jpg) | 2 | `houses` |
| the same, the pond | computer | the robot walked into the water and was carried on to the kiln: that ride was not seen | - | the tool; the scenes were all good |
| side/phetchabun, mountain road | phone | both lanes stood still round the truck | - | the robot overtook a queue. Looked at twice without that: 58 cars at 33 km/h, nobody stands |
| north/brick, across the river | phone | the boat started between the stilt houses, the goal behind them: a long journey set every vehicle down by the nearest street, boats too | 2 | mended (`missions/world.js`), seen: open water, goal ahead. The same went for every story that sails after a long jump; those not looked at. Its start lies further out now, and Nid is seen in the third picture of the end; played again from there to the card |
| the Silver Temple, both halls | computer | empty rooms with bare walls | 2 | mended (altars, silver between the windows, carpets, people at prayer), seen |
| Chedi Luang, Hariphunchai (great hall), Lampang Luang, Tha Phae | computer | - | - | good; every hall one can enter was entered, but not the scripture hall and the west hall of Hariphunchai |
| side/phitsanulok, the way back to the card | phone | - | - | good, 34 s left on the clock with four red lights |
| a story begun on the very first ride | phone | "Hold the pink button" stayed over the story when the button was no longer pink, and only "Get out" was | 2 | mended (`hud/first.js`), seen |
| north/spectacles, first word to card | phone | in one picture the head of Yai Yao is cut off | 3 | left |
| north/brick, up to the river | phone | - | - | good; the robot was carried between the three walls |
| Doi Suthep, 306 steps, gates, cloister, terrace | computer | through the thin lances one came on to the chedi itself | 2 | mended there, at Hariphunchai and at Lampang Luang; tried again at Doi Suthep only |
| the same | computer | two monks walking side by side stand partly in each other | 2 | `people` |
| Phra Singh: great hall, ordination hall, reclining image | computer | - | - | good; Viharn Lai Kham not entered yet |
| north/shoe, up Doi Suthep at night | computer | the bend the guide line used to lead off the road at | 1 | mended (`clear.js`), driven again by the line with keys: 1.8 km through every bend, kept to the road |
| side/phetchabun, start | computer | Jai stood hidden behind the player | 3 | mended, not seen again yet |
| side/phetchabun, "Survivor" | computer | a cabbage of hedge leaves with square cards for its outer ones | 2 | mended: leaf over leaf with ribs |
| side/phetchabun, end after a reload | computer | the goat is not there yet when its line comes; played through it is | 2 | `missions` |
| things held out in a picture | both | they float, in nobody's hand | 3 | `missions` |
| Nid reads a letter | both | with empty hands | 3 | `missions` |
| passengers of the songthaew | both | picked up, and not to be seen in it | 3 | `missions` |
| after a scene | both | the camera stands right before the face of whoever talked, for a moment | 2 | `missions` |
| the mark's label | both | lies over the words of the task at the top right | 3 | `hud` |
| words of the task | phone | pale over a bright sky | 3 | `hud` |

Not played: side/phetchabun on the phone beyond the first kilometre, the other places of my own on foot, all of the difficult tour.
