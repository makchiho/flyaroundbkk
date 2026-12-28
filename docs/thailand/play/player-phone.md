# player-phone: the first half hour on an iPhone, with fingers

Played with `tools/dev/eyes/phone.mjs` (iPhone 14, real touches). How bad: 1 stops or looks broken, 2 disturbs, 3 small.

| Where | What was wrong | How bad | Mended, or whose |
| --- | --- | --- | --- |
| On foot | A press on "Talk to Mac" waved down a tuk-tuk: the offer had changed while the finger was on its way | 1 | mended: for 0.35 s the press goes to what was read (js/play/index.js, test in play.mjs) |
| In the air | "Land comes down" is the hint, and Land answered "Too high to land. Come lower." | 2 | mended: it comes down by itself and lands (js/mod/bird.js); Boost ends it |
| In the air | Land often chose a roof, from which no stairs lead down | 2 | mended: a roof only where the ground is much further off (js/play/below.js) |
| At the wheel | The stick pushed forward did nothing | 2 | mended: until the first press of a pedal the stick drives too (js/play/input.js) |
| On foot | The small map, the only button that says where one is, vanished after 14 s of standing | 2 | mended for phones (play.css) |
| At the wheel | Into the back of a waiting car at 50 km/h: stopped dead, and with the pedal held it never moves the car | 1 | drive |
| At the wheel | The stamp lies over the name of the goal | 3 | hud |
| Horn | Its sign looks like "sound", and while the sound is off it does nothing | 2 | open |
| Garage | Nothing says that one may also take a car from the street | 3 | hud |
| Patong | Chosen as "Beach", one arrives with one's back to the sea | 3 | eyes |
| In the air | White words without a ground (Map, Dive, Boost) over pale houses | 3 | hud |

Not played yet: the first story, a car from the street, sideways, Quality, sound, leaving and coming back.
