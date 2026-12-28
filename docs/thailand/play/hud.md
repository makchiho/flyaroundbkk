# Played: what one reads and presses

How bad: 1 stops one or looks broken, 2 disturbs, 3 small. "Seen": looked at in the game itself, with real touches or keys, on a machine
without a graphics card (about one picture a second), so nothing here says how smooth it is.

## Phone (iPhone 14 emulated, upright, touches)

| Played | What was wrong | How bad | Now |
|---|---|---|---|
| Flying, high up, "Land" | Said "Too high to land" and did nothing, though the hint says "Land comes down" | 1 | Mended: comes down from any height. Seen from 520 m. Test: `firsttouch.mjs`, high |
| Driving | No handbrake | 2 | Mended: a round button beside the pedals. Seen upright and sideways, three fingers at once. Test: `firsttouch.mjs`, hands |
| Driving, a call comes in | The pedal stayed pressed | 2 | Mended: all fingers are let go. Same test |
| Driving | Brake had three bars as its sign | 3 | Mended: arrow down, the pair of the arrow up |
| Driving, "Get out" | The name of the aim ran under the button | 3 | Mended: stands above it. Not seen again yet |
| Flying | No menu: no stories, sound, settings | 2 | Mended. Seen |
| Flying over Chiang Mai | Said "Bangkok" at the top | 2 | Mended. Not seen again yet |
| Menu in flight | "Fly over the city" while flying does nothing new | 3 | Mended: not offered there. Not seen again yet |
| Radio page | "Radio off" and no way to be seen to switch it on | 2 | Mended: a button "Turn it on" / "Turn it off". Seen |
| Walking in Chiang Mai | "Mueang Chiang Mai, Chiang Mai" | 3 | Mended: once. Not seen again yet |
| Photo page | "Close" touched the word on the postcard | 3 | Mended. Not seen again yet |

Played and good: start screen, Drive and its one hint, two and three fingers, get out and in, all pages of the menu and back, map, search,
place card, going to Chiang Mai, walking, looking, jumping, photo, landing.

## Computer (keys and mouse)

| Played | What was wrong | How bad | Now |
|---|---|---|---|
| Story from the menu, Esc while it is still dark | The picture stayed black for ever; the start screen stood on black | 1 | Mended: the dark lifts. |
| Story from the menu on a slow machine | Black for minutes, without a word (it waited for 900 pictures) | 1 | Mended: 40 s at the most, and "Loading" after two seconds. Seen |
| Story from the menu, then flying | The mouse was still caught by the game on foot: clicks went nowhere | 1 | Mended: a catch that comes too late is let go. Seen |
| Flying, Esc | Threw one out to the start screen, out of a story too | 2 | Mended: opens the menu, as on foot and at the wheel. Seen |
| Flying on a phone, "Map" | Led to the start screen, not to the map | 2 | Mended. Not seen again yet |
| First step, a bus stops beside one | "Get in: City bus" and "Walk to the tuk-tuk" at once | 2 | Mended: other vehicles only once one has been at the tuk-tuk |
| Menu opened in the first seconds | No "Stories", no "Trains and boats" until it was opened again | 2 | Mended: they come while it is open |

Played and good: start screen, first step, getting in, driving to the first sight, view from within, getting out, photo, map, menu, stories list.

## Gamepad (standard, imitated in the page)

| Played | What was wrong | How bad | Now |
|---|---|---|---|
| Start screen | Any button at once flew off: no story, Walk or Drive could be chosen | 1 | Mended: the cross walks through the words, A takes one. Seen. Test: `firsttouch.mjs`, pad |
| Flying | The hint spoke of the mouse, Space and E | 2 | Mended: "The left stick steers, A climbs, X lands." Seen |
| Flying, Start | Threw one out to the start screen | 2 | Mended: the menu. Same test, not seen |

Played and good: steering, landing, walking, menu and back; on the scooter gas, steering, brake, falling off, "X Get on".

## Together (two pages on one machine, a computer and a phone, with the game's server beside them)

| Played | What was wrong | How bad | Now |
|---|---|---|---|
| Menu, Together, Play together, Make a room, Send the link; the other opens it, says yes, asks to come, is let in | A friend's question was not to be seen while the menu or the map was open, and that is where one is who has just sent the link: it ran out unanswered | 1 | Mended: it is asked on top of them. Seen in the menu, answered yes, the friend came; seen over the map. Tests: `firsttouch.mjs`, asked; `together.mjs` |
| The page Together | "1 other players", "0 other players" | 3 | Mended. "One other player" seen |

## When something goes wrong

| Played | What was wrong | How bad | Now |
|---|---|---|---|
| Storage switched off (cookies blocked, a page inside another app) | "Drive" did nothing, there were no stories | 1 | Mended: a stand-in for the page's life (index.html). Seen. Test: `firsttouch.mjs`, forgetful |
| Network gone, then to another town | One stood in brown emptiness, without a word, also after the network was back | 1 | Mended: says so and does not go; what was being loaded waits and comes when the network is back. Seen |
| The same | People who were just being made stay black afterwards | 2 | Open, `people`: pictures/hud-black-people.jpg |
| A scene | No way to skip it; "Go on" named no key and Space did nothing | 1 | Mended: "Skip" in the lower bar (X, B on a gamepad, a thumb), Space goes on. Seen on both. Test: `missions.mjs` skips every scene |
| A story, wanting to stop | No way out of it; the page Stories offered "Begin" for the one that was running | 1 | Mended: what is to be done and "Leave this story" at the top, later "Go on". Seen |
| After a scene | The player stood with their back to the goal, face to the camera | 3 | Mended. Seen |
| Coach to Ayutthaya from the menu | Black for ten seconds and more without a word | 2 | Mended: "Loading" after two seconds. Seen |
| Something goes wrong in a story (too late, seen, lost, over the edge) | Nothing was said at all, one was simply put back; only what was spilled, and steps with words of their own, had any | 1 | Mended (js/play/missions/engine.js). Seen, "too late" only. Test: `oops.mjs` |
| The same, the words | Lay over the task and the goal's mark | 3 | Mended: they stand alone. Seen |
| Marks of goals | Lay over the task, the small map, the round buttons and the pink one (three players) | 2 | Mended: a mark moves to the nearest free place. Where the edge is full of buttons (a phone on its side, driving) it moves inwards. Seen on foot and at the wheel, both ways round; test `labels.mjs` |
| Tablet, driving in a story | The task lay on the camera button, upright on the next turning | 2 | Mended. Seen at 1024x768, 820x1180, 744x1133 |
| Window up to 1400 wide, name of a place | Ran into the next turning | 2 | Mended: it stands under it. Seen with a name and a turning put there by hand |
| Another tab for a minute, in a story | - | - | Good |
| After a scene | The stamp held one picture up for 162 ms (measured by `frames`) | 3 | Changed, not measured again |
| Reload in the first minute | Leads to the start screen, all works | - | Good |
| 844x390, 320x568, 568x320, 390x330, 1024x500 | Nothing cut off, nothing on top of something else | - | Good |
| 240x600 | The button to jump lies on the stick | 3 | Left: no phone is that narrow |

## Not played yet

A train and a boat (the coach was), tilt, one thumb, a slow network.
