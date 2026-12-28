# Played through: the Northeast

Eight stories (isan/complete, doors, rocket, morlam, ring, naga, side/khonkaen, side/ubon) and what one can do at the places of the lower and
eastern Northeast. "Keys" means: a robot decides where to go, but its hands press the real keys of the page, or its thumbs the glass
(`tools/dev/isan/hand.cjs`). Kinds: 1 stops the game or looks broken, 2 disturbs, 3 small.

| played | on | how far |
| --- | --- | --- |
| isan/complete | computer, keys | from the first word to the card, twice; every line looked at |
| isan/doors | computer, keys | to the card; the drive up, the scene and the picture looked at |
| isan/rocket, isan/morlam | computer, keys | from the first word to the card; every scene looked at |
| isan/naga | computer, keys | from the first word to the card, after the mending; then the race was made shorter |
| side/khonkaen | computer, keys | from the first word to the card, after the mending of the way |
| the others | computer | not yet |
| isan/ring | iPhone, thumbs | from the first word to the card; every scene looked at |
| isan/naga | iPhone, thumbs | from the first word to the card (before the mending); the scenes looked at again after it |
| side/khonkaen | iPhone, thumbs | from the first word to the card (before the mending) |
| the other five | iPhone | not yet |

| where | what was wrong | kind | |
| --- | --- | --- | --- |
| six stories with a picture to take | nothing said which key takes it, and a phone had no button for it at all: nobody could go on | 1 | mended: the word stands where the word for a door stands (`ui.press`); the test robot now only presses what it is told to |
| complete | a net 37 m long and 6 m high between the crate and the gate, not to be seen at night: one walks against nothing | 1 | mended: the way out leads to the street, where it is open |
| complete | "Do sit. That chair…", "A boy's room…": there is no chair and no room, they stand in the street | 2 | mended, other words |
| complete | he pours something that is not there | 2 | mended |
| complete | "Is it yours?": the picture cut off the player's eyes | 2 | mended, both in the picture |
| complete | "Lift the crate. Slowly.": what does one press? Nothing: one stands still | 2 | mended, it says so |
| complete | the crate vanishes out of the hands before the last talk | 2 | mended |
| doors | getting out at the gate: in one picture the pick-up was gone, its shadow and two tail lamps stayed; not seen again in twenty | 3 | for `drive` |
| rocket | "(covered in mud, very happy)": the player was, the old man was spotless. What a story says of somebody far away was forgotten, and the painted figures had no mud at all | 2 | mended for every story (`be` in company.js, `MUD` in drawn.js), near and far, phone and computer |
| rocket | a farm truck waits behind a parked van for a minute and a half | – | the robot's driving; by hand one goes round it |
| morlam | "Five hundred people waiting to dance", "People all along the shore", "Park next to the stage": there are no people and no stage | 2 | mended: words for what is there, and three who dance at the end |
| morlam | Aeow says the best line of the story with her back to the camera | 2 | mended |
| ring | "His hat is on backwards", four times, and he had no hat | 1 | mended: the painted figures wear caps back to front and the round cap of the south (`extras.js`) |
| ring | the old man jumps up in his boat as one rows towards him, and stands there while he is spoken to | 2 | mended for every story: whoever plays a part is not frightened by who comes to meet them (`aside` in mind.js) |
| naga | "pink lights rise out of the river": they were never drawn, only heard. The end of the whole line of the Northeast was a dark river | 1 | mended: `fireballs.js`, one draw call, with their light on the water; seen on computer and phone |
| naga | "Get into the boat": it lay 350 m out in the river, three minutes of swimming | 1 | mended: at the bank, one steps into it |
| naga | the old man sits in grass higher than he is, blades before his face in every picture | 2 | mended: a story may have the grass trodden flat where it is told (`trodden`) |
| naga | the scale is held before the old man's face while the words say that it sinks | 2 | mended: one sees it sink beside the boat |
| every story | the boat or car one is told to get into appears only when the talk is over | 2 | mended in engine.js: it stands there from the first word |
| every scene that begins in a vehicle, phone | the dial of the radio stays in the middle of the picture | 2 | mended in play.css |
| naga | five minutes of straight water after the rival is overtaken; "mind that tree stump", "see the froth?": neither is there | 2 | mended: two kilometres instead of three and a half, other words |
| naga | Ploy twice: beside one in the boat, and still at the wheel of her own behind | 1 | mended for every story (`walkers` in world.js) |
| khonkaen | three pits 1.7 to 3 km off, three dots, no road shown: one drives through paddies and woods | 2 | mended for every search over a distance (`find` in engine.js): the way to the nearest, along the road |
| khonkaen | Dai says his first words with his back to us | 2 | mended |
| every talk at the edge of a lane | a moped stops between the two and stands there through the whole talk | 2 | mended (`room` in world.js): the traffic waits a few metres off. That a queue really forms there was not seen, no car came |
