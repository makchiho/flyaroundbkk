# Fast: the traffic

Before = 8be54fad2, after = this branch. Milliseconds of JavaScript a picture, in this machine's Chromium, no other program running. The page is the
unpacked one (`tools/dev/drive/ms.cjs`); the packed one is further down. No real phone has been measured.

| traffic alone | before: middle / hundredth / worst | after |
|---|---|---|
| Siam 18:00 on foot | 4.2 / 9.5 / 11.7 | 1.8-2.0 / 3.8-3.9 / 10-14 (two runs) |
| lens west at 80 km/h from Pathum Wan, 4000 pictures | 2.6-3.6 / 9.5-15.3 / 41-52 (two runs) | 1.3-1.4 / 5.6-5.8 / 11-17 (two runs) |
| the same: pictures with more than 8 ms of traffic | 96 and 640 | 11 and 12 |
| country road, the same speed, 2400 pictures (one run) | 0.5 / 5.9 / 16.8 | 0.2 / 1.5 / 7.7 |
| phone settings, processor slowed four times, on foot (one run) | 6.4 / 16.2 / 30 | 3.9 / 10.5 / 11 |
| phone settings, slowed four times, driving (one run) | 9.8 / 34.6 / 54 | 4.5 / 11.3 / 15 |

The two "before" runs at 80 km/h lie far apart: the machine wavers. Between runs of the same state differences under a fifth say nothing.
Everything the page does itself, Siam on foot: 11.6 -> 7.7-8.0 in the middle, still above the 4 ms of FAST.md. On the slowed phone settings 31 -> 26:
the traffic is a sixth of that, the rest is not the traffic's.

## The whole page, packed (`tools/dev/fast/bench.cjs`, `--secs 20 --only bangkok,drive`)

Milliseconds a frame, middle / hundredth / worst; before = 8be54fad2, after = 868325b14, between them only this work. Three runs, turn about.

| | before | after |
|---|---|---|
| phone | 16.7 / 39.5 / 48, 15.9 / 38.8 / 47, 14.4 / 29.1 / 86 | 13.2 / 27.4 / 38, 13.8 / 32.3 / 71, 12.8 / 26.1 / 39 |
| computer | 26.4 / 44.3 / 129, 25.8 / 52.9 / 64, 23.2 / 38.7 / 65 | 20.1 / 38.6 / 57, 21.4 / 53.5 / 93, 19.1 / 57.5 / 88 |

The middle is lower in every run, by some 2.5 ms on the phone and 5 on the computer. The slowest hundredth on the computer and the tasks over 50 ms are not
proven better: they waver more than they differ (over 50 on the computer: 6, 17, 4 before; 3, 19, 14 after). No two drives are the same length.

One step of the traffic in Node (`tools/dev/drive/ms-sim.mjs`): 2.4-2.7 -> 0.6 in the middle; along Rama I 3.4 -> 0.9.

## What did it

- Every vehicle has all its fields from birth. Fields added later made the browser keep vehicles as slow tables, with garbage for every number written.
- The same for ways, lanes and streets (second step, after the table above and the packed runs): there were 13 shapes of ways, now one of each kind. One object
  of another shape made the browser throw away the compiled step and run it slowly for some 15 steps. Node: 0.59 -> 0.46 middle, hundredth 2.2 -> 1.2, same sums.
  Browser, two runs each: on foot 1.8-2.0 -> 1.5-1.6 middle, hundredth unchanged (3.9, 4.1); at 80 km/h 1.3-1.4 -> 1.0-1.1, over 8 ms 11 and 12 -> 7 and 9,
  hundredth and worst unchanged (5.6, 5.7; 18, 19).
- No closures, `Math.hypot`, or walks over a Set in the loops that run for every vehicle.
- Parked cars are looked through again after 12 m, not all 2282 in every picture; what may be hit is gathered once a step.
- Streets come in bit by bit, 2 ms a picture: ways, then crossings, then closings, then parked cars. The crossings are tied once for all squares that came
  together. After a jump all at once, as before.
- What stands along the expressways (up to 20 ms a square) is laid out 2 ms at a time.
- Whether a point lies in Bangkok's measured district (js/hero/ground.js, asked for every vehicle in sight and every wheel) is remembered by squares of
  16 m: 266 -> 56 ns a question, the same answer for two million points by chance.
- With `--names` the bench gives the traffic 1.5 ms a frame on the computer; `frames` had measured 3.4 to 3.7.

## Does it look the same

- The drive: `ms-sim.mjs` prints a sum of where everybody stands at the end. It is the same number before and after, three seeds, on foot and along Rama I.
- Pictures (`tools/dev/compare.cjs`, phone): Siam street day and night differ by 0.03 and 0.05 of 255. From the air at the expressway other cars stand there,
  drawn by chance. These views hold few cars.
- At the wheel on Rama I, computer, 13:00 and 20:00: `docs/thailand/shots/drive-fast-pair.jpg`, left before, right after. Chance puts other vehicles there;
  models, lamps, shadows and reach are the same to the eye. (The right side also holds what others changed that day.)

## Triangles and calls (`tools/dev/drive/tris.cjs`, Siam 18:00, one view)

Vehicles: computer 25 calls, 0.20 M triangles; phone settings 17 calls, 0.05 M. The lights' and shadows' own calls are not in this count. The tool's totals for
the whole picture (7.2 and 4.2 M) are too high: they count whole shapes also where only stretches of them are drawn. Counted at the card's door (`frames`' bench,
while driving, so another view) a picture has 2.9 M on the computer and 1.4 to 1.7 M on the phone: vehicles are some 7 and 3 to 4 % of that. The models were
left as they are.

## Did not help, or not done

- Positions of the parked cars in a flat list: no more than the wavering.
- Tying crossings together takes 3-5 ms, once 13, and cannot be cut in pieces yet.
- Slow steps that are left, in Node: every 45 m of way who drives where is settled anew (3-4 ms, all streets are walked through), and the browser's sweeper
  comes about every 40 steps (1.5-2 ms). Both are known and not yet cured.

## Who makes the browser stop (computer, driving in Bangkok for 180 s, `bench.cjs --names`, one run, before `hero`'s newest pool.js)

68 tasks over 50 ms, the longest 96. In the twelve longest (1006 ms) the sweeper of the browser's memory takes 164 ms, js/hero/pool.js 79, everything else under
20; js/traffic is in none of the first places. In the middle of a frame pool.js takes 3.5 ms, the traffic with all it calls 1.3.

The sweeper has to clear some 1.8 to 2.0 MB a picture. `node tools/dev/drive/ms.cjs CHECKOUT --go drive --garbage` says who makes it (KB a picture, one run;
wavers by a tenth and more): `of` js/play/hero/limbs.js 238, js/mod/people.js update 78, photoStream 74 and stream 53 js/engine.js, js/rail/folk.js 48, `cut`
js/play/shapes.js 47, js/th/beach 33, `fingers` js/th/folk/pose.js 32, js/land/boulders.js 31.

The traffic's own: update 62 -> 34, step 43 -> 34, about.js 25 -> 15. That is a twentieth of the whole at best. Causes: numbers handed to a big function one by
one (each with a fraction becomes an object; now they go in one Float64Array, `arg` in js/traffic/fleet.js), and `for..of` over a Set (now `forEach`).
Traffic on foot at Siam after it, two runs: 1.2 and 1.5 middle, 2.6 and 3.3 hundredth (before 1.5 and 1.6, 3.9 and 4.1).

## Streets a few at a time, and the packed bench once more

Every 45 m it was settled anew who wakes and who sleeps, and after a square of streets came or went all crossings were tied together: 3 to 5 ms each in one piece. Now
both go on for 1.2 ms a picture. A first count here said that nothing but one picture in 4000 took longer; that was wrong, it left out the first forty of every kind of
work and with them all the rare ones. Gliding at 80 km/h at 18:00, 4000 pictures, longest of its kind in `stream()` (js/traffic.js), two runs before and three after:

| | before | after |
| --- | --- | --- |
| which streets are closed (Khao San Road counted, though 4 km off; 10 MB of garbage) | 13.5, 12.7 ms | 0.1, 0.1, 0.1 |
| parked cars of a square, now a few streets at a time | 10.0, 5.2 | 1.5, 1.3, 1.2 |

What is left are two to five pictures in 4000 of 2 to 5 ms. Hardly any memory is asked for or cleared in them, and they fall just as well on pictures in which there is nothing
to do: most likely the machine doing something else. Near a closed street (Khao San after 18:00) the closing is still done in one piece; not measured there. The traffic as a whole at 80 km/h is no quicker for it (three runs each in turns, machine slower than in the morning): middle
1.7 1.8 1.7 -> 1.6 1.7 1.9, hundredth 7.5 8.2 8.3 -> 6.6 7.5 8.8 ms. What is left there are single slow steps of the simulation. tools/test/bits.mjs: the same crossings
as in one go. The driving is the same to the last bit.

The player at the wheel (`ms.cjs --go drive --under 'step js/play/drive.js'`): 0.67 ms a picture, of which the figure (js/play/hero) 0.46, physics 0.11, all the
rest of the pose 0.04. Nothing left to gain there but the figure, and `walk` has just done that.

Before the first picture a phone no longer makes the figures of the crowd and ten rare vehicles. Slow phone (`minute.cjs --phone --slow 4`), profile: 1.4 s less work.
Seconds to the first picture, seven pairs: half a second sooner on average, which is less than two runs of the same page differ. On computers the slowest hundredth
of the first streets looked worse with it (60 and 62 ms against 47 and 54, two runs), so there it stays behind the loading screen.

Packed page, driving in Bangkok, before -> after (ms a picture middle / slowest hundredth, tasks over 50 ms):

| | before | after |
| --- | --- | --- |
| phone, 20 s | 11.0 / 22.6, 1; 12.3 / 23.9, 0; 12.9 / 29.5, 2 | 12.1 / 27.2, 3; 11.5 / 25.4, 0; 11.0 / 28.5, 1 |
| computer, 40 s | 17.2 / 54.3, 25; 16.6 / 39.0, 14; 13.9 / 32.1, 5 | 15.1 / 44.6, 23; 16.8 / 40.4, 14; 14.9 / 46.1, 24 |

**No gain that could be proven.** (The phone's three were taken before the last change, which touches computers only.) Who it is, 60 s with names, one run: the phone has
one task over 50 ms (51, shaders being asked for). The computer has 19; of its twelve longest (64 to 113 ms) ten lie in the first four seconds after setting off, one at 7 s,
one at 58 s. In those first pictures everything is slow at once, no single place: js/hero/pool.js 63 ms of 956, js/traffic/sim.js `step` 33, js/traffic.js 20, js/engine.js
`pose` 19. Probably code the browser has not compiled yet, and shaders; not proven. The bench also sets its pilot down again some 7 times a minute, and after a leap
streets come in all at once on purpose.
