# Played by `walk`: traffic, and being on foot

`node tools/dev/drive/watch.mjs yaowarat|siam|country|express|chiangmai [minutes] [near 150]` plays the game in Node (standing, turning quickly, walking, running,
pausing, map and back, at the wheel, full speed into others, out and looking back) and sets every vehicle of every picture against the one before.
*Seen*: inside the picture, nearer than 150 m, and nothing solid between.

| What | Before (c76a34c48) | Now | How bad | State |
| --- | --- | --- | --- | --- |
| Cars vanish at the wheel, from 12 m on: a street counted as hidden when its *first point* lay behind the lens | Yaowarat 31 seen in 5 min, Siam 20, country road 9 | 0 in all five places | 1 | mended: `seen` in js/traffic/sim.js, every vehicle by itself |
| Cars dissolve in a jam before one | from 75 m, seen | from 170 m, or from 75 m behind a house | 1 | mended |
| Cars gone at the end of a blind alley, or out of nothing there | seen from 31 m | they stop there until nobody looks; hardly anybody turns into one | 1 | mended |
| Cars leap sideways by up to 3 m at corners of a lane | 323 such corners round Siam | 1 (1.0 m) | 2 | mended: `onWay` in js/traffic/net.js |
| Cars leap by up to 5 m when they step aside for somebody while they change street or lane, or are hit deep in the flank | seen | 0 | 2 | mended |
| A street that closes for the evening: its cars dissolved | seen | they drive out, or stand until nobody looks | 2 | mended, not watched at the hour itself |
| The vehicle one left was cleared away from 250 m on | | never nearer than 400 m, and the last three never | 1 | mended |

Not played yet: boats, cutscenes, phones, the hour a street closes.
