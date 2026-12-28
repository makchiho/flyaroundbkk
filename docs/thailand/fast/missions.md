# Fast: the stories

`tools/dev/missions/cost.mjs`, the packed page, an emulated iPhone 14 and a computer's window, 28 December, a machine without a graphics card.
Limits: nothing over 50 ms in one piece after the start, 4 ms of our own a frame.

## While nobody plays a story

Per frame, all of `js/play/missions/` (profile of the unpacked page, several runs): phone 0.021 to 0.034 ms, computer 0.021 to 0.041 ms, once 0.086. Nothing to mend.

## The start of a story

Two moments differ: while the curtain is down (one sees the card with its bar, nothing stutters visibly) and in the light. Pieces over 50 ms, how many and the longest:

| | light after | in the dark | in the light |
| --- | --- | --- | --- |
| **phone, before** (2 runs) | | | |
| bkk/sit | at once | 0, 0 | 0, 0 |
| side/saensaep | 2.0, 1.5 s | 9, 6 (89 ms) | 0, 0 |
| side/phetchabun | 3.4, 4.1 s | 5, 7 (162) | **1, 2 (117)** |
| bkk/stool | 6.0, 5.5 s | 24, 19 (181) | 0, 0 |
| **phone, after** (2 runs) | | | |
| bkk/sit | 1.9, 2.1 s | 0, 0 | 0, 0 |
| side/saensaep | 1.6, 1.8 s | 4, 4 (91) | 0, 0 |
| side/phetchabun | 5.0, 4.8 s | 6, 6 (147) | **0, 0** |
| bkk/stool | 5.9, 6.1 s | 21, 18 (239) | 0, 0 |
| **computer, before** (2 runs) | | | |
| bkk/sit | at once | 0, 0 | **18, 18 (1130)** |
| side/saensaep | 4.5, 3.7 s | 33, 29 (353) | 3, 1 (72) |
| side/phetchabun | 6.9, 6.5 s | 25, 10 (286) | 3, 10 (128) |
| bkk/stool | 8.6, 8.8 s | 42, 39 (553) | 6, 6 (238) |
| **computer, after** (1 run; bkk/sit 2) | | | |
| bkk/sit | 2.6, 2.8 s | 3, 5 (181) | **0, 0** |
| side/saensaep | 4.7 s | 37 (172) | 2 (70) |
| side/phetchabun | 6.8 s | 17 (378) | 2 (89) |
| bkk/stool | 9.3 s | 47 (527) | 0 |

**Read with care:** "after" on the computer is one run, and the second one broke off. The tool also switches the page's own regulator of the resolution off since then. Its changes
made stand-stills of about a second on this machine, and they are in the "before" of bkk/sit on the computer (820 and 1130 ms). So not all of that difference is the curtain's.

What the stories themselves do in it: people, bodies and the story together at most 28 ms within any 50 on the phone, 13 to 38 on the computer (the sewing happens in a worker).
Of any one long piece at most 13 ms are the stories' own.

## Done

- **The curtain waits for calm**: it rises after twelve pictures in a row under 40 ms, at most 1.5 s later than before. The price is up to that much longer a wait.
- **The first story begins in the dark too** when one starts it from the ground or the wheel. That costs about two seconds that were not there before.

## Not the stories'

The long pieces in the dark are the journey: photographs and heights unfolding (`js/land/files.js`), new programs of the graphics card asked for their uniforms, squares left behind
being thrown away. The two pieces of up to 89 ms in the light on the computer are the same work, scattered.
