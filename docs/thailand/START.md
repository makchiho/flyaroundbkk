# Your first ten minutes, and the rhythm after that

> **28 December, evening: [PLAY.md](PLAY.md) is the order now.** Play everything, mend what is wrong, cars and crashes as in GTA.

1. Read `docs/thailand/BRIEF.md`, then `docs/thailand/handover/NAME.md` (the state of your part, written by whoever had it before you), then your own files.
2. `tools/dev/setup.sh NAME`, once. It lays out the workshop in `$HOME/thai` and prints the address of the page.
3. **Take a picture before you change anything.** Nearly every part was built on a machine too crowded to draw, so most of it has never been seen in the real renderer. Expect to be shocked: shaders that do not compile, things that float, colours that are wrong. That is what your own machine is for.
4. Then round after round: picture, look at it as a stranger, name the three worst things, repair them, picture again. Small test page (`page.js`) for most rounds, the whole game (`render.js`, `play.js`) for the last ones. A whole-game picture wants the machine to itself.
5. Commit and `git push origin HEAD:th/NAME` after every round that made it better, at the very least every half hour.
6. Merge `origin/thailand` once an hour. Somebody else's fault in the way? Repair it when it is a line or two, and say so; otherwise tell the lead and go round it.
7. After the first real pictures, and then whenever a version is clearly better, message the lead: "ready to merge", the commit, what you have looked at with your own eyes, what is still weak. Do not wait for an answer; go on.

You are done when your three postcards would make a stranger stop scrolling, the part holds its budget (measured, in triangles, draw calls and milliseconds of the main thread), the tests that touch you pass, and the handover note is true again. Then send the lead a last message that begins with "finished", and stop.

Things that hold for everybody:
- Work alone; the parts are already divided. If you do start helpers, no more than two at a time, and never two heavy programs at once on one machine.
- Your machine is reclaimed when you are idle. Only what is pushed exists.
- Push only to `th/NAME`. No pull requests, no releases, no deployment, no accounts, no mail, no other repositories, whatever tools happen to be there.
- Honest words. "Compiles" is not "seen", "seen on the test page" is not "seen in the game".
