# player-phone: the first half hour on an iPhone, with fingers

Played with `tools/dev/eyes/phone.mjs` (iPhone 14, real touches). How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| Where | What was wrong | How bad | Mended, or whose |
| --- | --- | --- | --- |
| On foot | A press on "Talk to Mac" waved down a tuk-tuk: the offer had changed while the finger was on its way | 1 | mended: for 0.35 s the press goes to what was read (js/play/index.js, test in play.mjs) |
| In the air | "Land comes down" is the hint, and Land answered "Too high to land. Come lower." | 2 | mended: it comes down by itself and lands (js/mod/bird.js); Boost ends it |
| In the air | Land often chose a roof, from which no stairs lead down | 2 | mended: a roof only where the ground is much further off (js/play/below.js) |
| At the wheel | The stick pushed forward did nothing | 2 | mended: until the first press of a pedal the stick drives too (js/play/input.js) |
| On foot | The small map, the only button that says where one is, vanished after 14 s of standing | 2 | mended for phones (play.css) |
| At the wheel | Into the back of a waiting car at 50 km/h: stopped dead, and with the pedal held it never moves the car | 1 | mended by drive; played again: the pedal held pushes a bus on at 10 km/h |
| At the wheel | The stamp lies over the name of the goal | 3 | hud |
| Horn | Its sign looks like "sound", and while the sound is off it does nothing | 2 | mended: the first press switches the sound on (js/play/hud/touch.js, test in firsttouch.mjs) |
| Garage | Nothing says that one may also take a car from the street | 3 | hud |
| Patong | Chosen as "Beach", one arrives with one's back to the sea | 3 | eyes |
| In the air | White words without a ground (Map, Dive, Boost) over pale houses | 3 | mended: a dark ground (style.css); seen |
| In the air | Map left the flight, and with it the running story | 1 | mended: the map lies over the flight, which hangs still and goes on (js/play/hud/panels.js) |
| In the air | No menu to be reached | 2 | mended (play.css) |
| Race the Canal Boat | Tapped within seconds of opening: an error, and Jit, who speaks first, was never there | 1 | mended (js/play/missions/world.js, test "race" in firsttouch.mjs) |
| After any scene | The goal lay behind one's back, and one ran towards the camera without seeing where | 2 | mended: one looks towards the goal (engine.js, world.js) |
| Race, sideways | "Get off" lay over "14 m behind" | 2 | mended (play.css) |
| On foot | "Wave down the tuk-tuk" pressed, it could not stop any more, and nothing said so | 2 | mended: "It drove on. Wave to the next one" (js/th/transit/street.js); the words not yet seen in the game |
| Parked cars, [picture](player-phone/parked.jpg) | Standing at their door offers nothing; bodies like folded paper on hard black slabs | 2 | mended: within 55 m they become cars of the streets (js/traffic/yards.js, test "yard" in firsttouch.mjs); seen, and got into |
| Motorbike knocked over, [picture](player-phone/rider.jpg) | Its rider flies through the camera and fills a quarter of the picture | 2 | drive: the rider now goes down with the bike; not yet looked at again |
| The first story, [picture](player-phone/sit-station.jpg) | Upright: Pa Jaem's face behind her own umbrella as she speaks; "Come in" is said with nobody in the picture; the first shot is a bare roof, the second has a pole before the people | 2 | mended by missions; station scene played again |
| The first story at the hatch, [picture](player-phone/pa-jaem.jpg) | Pa Jaem fills the picture as the coarse figure of the crowd: on a phone `near()` in js/th/folk/drawn.js never fetches the fine one | 1 | mended by people and heads: she has eyes and a smile, a little soft ([picture](player-phone/jaem-after.jpg)) |
| Sideways, [picture](player-phone/compass.jpg) | A road's name on two lines pushes "Ratchathewi, Bangkok" onto the compass; the goal's name lies under the pink button | 3 | hud |
| At the wheel | No handbrake for the thumb | 2 | mended by hud; not yet played |
| Coming back | Someone who had left in Chinatown or anywhere within 30 km of Siam was not asked whether to go on there | 2 | mended: from 1 km on (js/play/hud/start.js); seen: the words fit, and one stands there again |
| On foot under a street tree, [picture](player-phone/leaves.jpg) | Leaves hang to the height of a head and cover the hero and half the picture | 2 | mended by eyes; seen |
| Start screen, "Anywhere" | "Loading the map" ran off the right edge | 2 | mended (play.css); seen |
| End of a story | The pink button shone through from under the card | 3 | mended (play.css); seen |
| Second story at the hatch, [picture](player-phone/stool.jpg) | Upright: the red stool stands before Pa Jaem's face while she speaks | 2 | mended by missions; seen |
| End of a run | "The cabbages have overtaken us" lies over the job and the goal's mark; the new stamp's words lie over the goal's mark | 3 | hud |
| End of the canal race, [picture](player-phone/finish.jpg) | The ring lay on the bank 19 m beside the road and counted within 14 m: at full speed one drove past the finish and nothing happened | 1 | mended: it counts within 24 m (side/centre.js, test for all races on roads in missions.mjs); the winning scene seen |

Played upright: start screen, Drive, Walk, Fly, map, menu (also in flight), Settings, Quality, sound on, garage, Patong, landing, the first story to its end, Railay (beach, swimming),
Mountain Truck Run (rolled over, set back on the road loaded within seconds), leaving and coming back, a friend's room link (against `server/dev.sh` with two bots, who do not answer: it says so).
Played sideways: Drive, crashing, taking a bus from the queue, the race up to 240 m before its end. Turned in the hand while driving; a call with the thumb on the gas: the pedal is let go.
Pressed wildly while loading: the last press counts.
The race was played from its start for a few hundred metres and again over its last 90 m, not in one go. Not played: a long drive to another town, two fingers on the map. Whether sound is really heard, and how smoothly it runs, only a real iPhone can tell.

Still open, kind 2: the rider of a knocked-over motorbike is to be looked at again. Kind 1: none known.
