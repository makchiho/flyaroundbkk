# Play it, and make it right

The owner, 28 December, evening: polish everything that is there. Cars must not disappear. Cutscenes must not stutter, and the people in them must not look
crazy. Play through the whole game, do everything one can do, and make sure it all works smoothly, correctly and so that one understands it at once. Cars should
handle like in GTA: one can crash into people and things and keep going.

This page is the order for everybody and goes before older ones. The limits of [FAST.md](FAST.md) still hold: nothing here may make the game slower or heavier.
No new places, stories, animals. A story or place that cannot be mended in reasonable time is taken off the list rather than left broken: tell the lead.

## What must be true

**Cars and everything that moves**
- Nothing that is in the picture and nearer than 150 m appears or vanishes: traffic, parked cars, boats, people, animals. Further off it fades, or comes round a corner.
- The vehicle one has left stands where it was left for as long as one is within 400 m, and the last three are kept. A car that was hit stays, and drives on or stops.
- Looking away and back, turning round, pausing, opening the map, a cutscene, getting in and out: the same cars as before.

**Handling, as in GTA** (easy at once, heavy enough to feel, never a simulator)
- Full lock answers in 0.1 s. A saloon does 0-100 km/h in about 6 s, 100-0 in about 40 m; each kind has its own character. Braking and reversing are one key.
- Handbrake at 60 km/h swings the tail round; let go and steer against it, and it catches itself. Kerbs, tram-lines of the map, small steps and slopes never throw a car.
- Glancing off a wall costs little speed and turns the car along it. Only head-on does it stop. Nobody hangs in a wall: after 2 s stuck, a clean way out (reverse works, or it is set back on the road).
- On its roof or side: it rolls back by itself within 3 s. In deep water: out, and dry on the bank.
- The camera follows with a little delay, looks into the bend, moves back and widens with speed, never goes through a wall or the car, and comes back behind by itself.

**Crashing**
- People are knocked over, tumble, lie a moment, sit up, get up, brush themselves off, say something cross or funny, walk on. The car loses hardly any speed (one person: under 5 %) and drives on.
  Most see it coming and jump aside. No blood, no wounds, no death, no weapons, and no reward for it. Children, monks and animals always get out of the way in time and are never hit.
- Cones, bins, signs, stools, crates, fruit, umbrellas, thin fences and posts fly off and stay lying a while. Trees, houses, lamp posts of concrete hold.
- Other cars are pushed by weight and speed, spin, hoot, and then go on or stop at the side. A row of parked scooters falls over.
- Each crash is heard, felt (a small shake of the camera) and seen (dust, splinters, a dent). Many at once must not cost a frame over budget.

**Cutscenes**
- Everything a scene needs (places, people, clothes, shaders, sound, words) is there before the curtain rises. No frame of the page's own work over 16 ms during a scene, none over 33 ms at a cut.
- People stand on the ground, look at whoever they talk to, with calm eyes and faces, hands beside the body or doing something sensible; no limb through a body, no arms spread like a scarecrow, nobody
  sliding, doubled, half in a wall, or popping in. Mouth and words begin and end together. Clothes and hair stay the same from shot to shot.
- The camera never stands in a wall or a head, never crosses the line between two who talk, and holds each shot long enough to read the words.
- One press always skips, and afterwards everything is as if one had watched.

**Understood at once**
- Somebody who has read nothing knows within ten seconds what they can do, and at any moment what to do next. Every prompt names the real key, or the button under the thumb on a phone.
- One message at a time, never over the figure. Back or Esc always leads out. Nothing one can press does nothing.
- Nobody gets lost: fallen into water, off a roof, under the ground, between two walls, out of the map, away from the mission: a kind way back within seconds.

## How to play

With hands: real keys, mouse and touches sent to the page, not `play.` commands. The robot (`tools/dev/missions/auto.js`) may take you there; what you judge you do yourself.
Phone (iPhone 14 emulated, with touches) and computer in turns. `node tools/dev/missions/live.cjs open` keeps one page open and leaves a picture every so many seconds; `tools/dev/missions/sheet.py`
puts them on one sheet: read it like a film strip. This machine has no graphics card, so judge smoothness by the page's own milliseconds and long tasks (`tools/dev/fast/bench.cjs`), never by seconds a picture.
Then be difficult: press everything twice, at the wrong moment, both thumbs at once; leave in the middle; reload; turn the phone; go to another tab for a minute; stand still for five minutes.

## What to do with a fault

1. In your own part, or under about twenty lines anywhere: mend it, look again, and write the test that would have found it.
2. Otherwise send it to its owner: where (address of the page), what you did, what you saw, what you expected, one picture's path on your branch. One message with a list, not ten.
3. Keep `docs/thailand/play/NAME.md`: a table of what you played, what was wrong, how bad (1 stops or looks broken, 2 disturbs, 3 small), mended or whose. What you have not played stands there too.

Worst first. Commit small, push to `th/NAME`, merge `origin/th/next` every hour. "Ready to merge" to the lead at most once an hour, in under 120 words: what is better, what you saw with your
own eyes, what is still wrong. You are finished when an hour of difficult playing in your part finds nothing of kind 1 or 2.
