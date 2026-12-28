# chiangmai: 21 places on a phone

Emulated iPhone 14, packed page, `th/half` there, 16:30 or the hour given, standing where one arrives, nothing else running beside it. One run each:
`node tools/dev/chiangmai/table.cjs "URL?stats" OUT.json ID[#x,z,yaw,y][@hour[/weekday]]`. Thousands of triangles from "own" on, shadows and the map of the roofs counted in.
MB is the page's process without a clean-up before. No graphics card here: seconds are this machine's, not a phone's.

## Before
Sorted by triangles.

| place | M triangles | calls | stands, s | MB at most | MB then | own | people | land | houses | roads | green |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| kad-kong-ta | 1.13 | 159 | 39 | 1283 | 997 | 371 | 156 | 212 | 162 | 114 | 17 |
| chiangmai-walls | 1.09 | 149 | 54 | 1385 | 882 | 64 | 225 | 166 | 221 | 134 | 55 |
| bo-sang | 1.05 | 158 | 35 | 1189 | 914 | 352 | 73 | 123 | 322 | 172 | 73 |
| sunday-street at 19/0 | 1.03 | 144 | 48 | 1473 | 1061 | 90 | 111 | 179 | 305 | 139 | 66 |
| saturday-street at 19/6 | 1.02 | 144 | 39 | 1279 | 997 | 11 | 103 | 140 | 372 | 200 | 123 |
| wua-lai | 1.00 | 138 | 49 | 1288 | 923 | 91 | 80 | 218 | 186 | 121 | 46 |
| kad-kong-ta-street at 19/6 | 0.94 | 168 | 49 | 1298 | 980 | 4 | 66 | 165 | 202 | 102 | 145 |
| tha-phae | 0.92 | 150 | 39 | 1318 | 1258 | 38 | 71 | 182 | 288 | 127 | 28 |
| phra-singh | 0.90 | 142 | 59 | 1217 | 927 | 140 | 126 | 209 | 71 | 122 | 18 |
| bua-tong | 0.85 | 98 | 55 | 1051 | 807 | 153 | 34 | 290 | 1 | 19 | 73 |
| chedi-luang | 0.80 | 132 | 50 | 1464 | 1000 | 99 | 30 | 157 | 188 | 174 | 58 |
| silver-temple | 0.80 | 137 | 38 | 1325 | 1074 | 45 | 62 | 175 | 256 | 148 | 28 |
| khantoke at 19 | 0.77 | 137 | 47 | 1307 | 1089 | 69 | 200 | 149 | 161 | 60 | 50 |
| hariphunchai | 0.72 | 136 | 45 | 1364 | 806 | 120 | 35 | 144 | 92 | 134 | 55 |
| lampang-luang | 0.70 | 131 | 42 | 1290 | 795 | 136 | 142 | 162 | 37 | 72 | 50 |
| doi-suthep | 0.67 | 99 | 64 | 1176 | 781 | 194 | 41 | 241 | 12 | 43 | 3 |
| tha-pai | 0.64 | 129 | 37 | 1180 | 842 | 37 | 40 | 292 | 39 | 32 | 35 |
| ping at 19.5 | 0.59 | 122 | 55 | 1330 | 958 | 29 | 64 | 155 | 127 | 84 | 7 |
| pai-launch | 0.59 | 46 | 45 | 1083 | 603 | 1 | 28 | 274 | 0 | 3 | 154 |
| pai-springs | 0.58 | 80 | 42 | 1079 | 758 | 34 | 29 | 332 | 7 | 11 | 57 |
| pai-view | 0.51 | 80 | 45 | 1161 | 832 | 32 | 35 | 320 | 19 | 29 | 3 |

Calls are under 200 everywhere, MB at the highest moment over 1000 everywhere. Most of each picture is land, houses, roads and people.
On the packed page 60k to 100k everywhere went to one `c/…:2`: that was `js/stats.js` itself, which did not know its new name and took itself for the source of all
that has none. The first mending did not hold (the packer rewrites `import.meta.url`), the second takes the name from the stack.

## What was done
Own triangles in the main picture, the same spot and view before and after, one run each. Whole frames scatter by 0.05 to 0.1 M, so they prove nothing here.

| spot (x, z) | before | after |
| --- | --- | --- |
| ping, between the rafts (16, -12) | 125k | 46k |
| kad-kong-ta (44, -3) | 309k | 242k |
| kad-kong-ta (0, 0) | 313k | 241k |
| bo-sang (30, -20) | 345k | 289k |

- Rafts: two parts instead of one, canes of the mat with four sides, knots on every second cane.
- Merchants' houses: no hidden sides on slats, and on phones thin fretwork without sawn edges, jars and balusters with fewer sides.
- Umbrellas: from 5 m on, two rings of paper instead of four, one for the lining; ribs without their hidden ends.
- Pairs looked at: phone by day, five views, no difference found but people, cars and stamps. The railing of the bridge over the Ping is missing in the picture before: not explained yet.
  By night on a phone, and on a computer at Kad Kong Ta and Bo Sang by day and night: no difference found either.
- Taken back: the thinner mat of the rafts on a computer. By night it showed a stronger moiré in one picture. The computer has the old mat again, phones keep the light one.
- Railing of the bridge: it is of the roadside, whose things come sooner or later from run to run. Not mine, the code was the same in both.

## After the first round and a merge of `thailand`
One run each, 28 December. While it ran, other work went on beside it: the seconds are worth nothing and left out. Whole frames scatter by 0.05 to 0.1 M;
in thousands: the place itself in the main picture. Rounds of others are in it too (rows of copies sorted by `kit`).

| place | M before | M after | own before | own after | calls after | MB at most before | after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| kad-kong-ta | 1.13 | 0.89 | 303 | 200 | 156 | 1283 | 1205 |
| chiangmai-walls | 1.09 | 1.09 | 64 | 63 | 155 | 1385 | 1167 |
| bo-sang | 1.05 | 0.91 | 246 | 148 | 149 | 1189 | 1137 |
| sunday-street at 19/0 | 1.03 | 1.11 | 88 | 26 | 149 | 1473 | 1195 |
| saturday-street at 19/6 | 1.02 | 0.93 | 9 | 1 | 142 | 1279 | 1172 |
| wua-lai | 1.00 | 0.95 | 91 | 50 | 138 | 1288 | 1205 |
| kad-kong-ta-street at 19/6 | 0.94 | 0.95 | 4 | 1 | 182 | 1298 | 1078 |
| tha-phae | 0.92 | 0.99 | 32 | 16 | 147 | 1318 | 1221 |
| phra-singh | 0.90 | 0.91 | 140 | 133 | 141 | 1217 | 1184 |
| bua-tong | 0.85 | 0.72 | 144 | 121 | 87 | 1051 | 1066 |
| chedi-luang | 0.80 | 0.99 | 87 | 87 | 170 | 1464 | 1174 |
| silver-temple | 0.80 | 0.80 | 41 | 37 | 136 | 1325 | 1200 |
| khantoke at 19 | 0.77 | 0.89 | 58 | 56 | 174 | 1307 | 1221 |
| hariphunchai | 0.72 | 0.64 | 112 | 103 | 134 | 1364 | 1271 |
| lampang-luang | 0.70 | 0.69 | 135 | 126 | 132 | 1290 | 1114 |
| doi-suthep | 0.67 | 0.62 | 194 | 135 | 98 | 1176 | 1042 |
| tha-pai | 0.64 | 0.66 | 34 | 34 | 125 | 1180 | 1299 |
| ping at 19.5 | 0.59 | 0.68 | 26 | 14 | 132 | 1330 | 1285 |
| pai-launch | 0.59 | 0.59 | 1 | 1 | 47 | 1083 | 1070 |
| pai-springs | 0.58 | 0.58 | 31 | 31 | 80 | 1079 | 1133 |
| pai-view | 0.51 | 0.51 | 29 | 28 | 80 | 1161 | 1101 |

Over 0.7 M: 15 places before, 13 after. Over 1000 MB at the highest moment: all, before and after.

## Second round
Own triangles in the main picture, one run each, pairs looked at on a phone.

| spot | before | after |
| --- | --- | --- |
| doi-suthep, arrival | 134k | 134k, the stair is not in this view |
| doi-suthep, from there towards the stair (yaw 15) | 119k | 90k |
| bua-tong, arrival | 121k | 107k |
| phra-singh, arrival | 133k | 126k, with the figures that were put back later |
| phra-singh, from the street (1.7, 75) | 92k | 91k |

- Doi Suthep: the great stair fine on phones only within 45 m. From the terrace it cannot be seen.
- Bua Tong: the lime near by in steps of 18 cm instead of 14 on phones.
- Small towers (`relic` in `js/th/lanna`): bands a finger wide only from near by. Compared at 6 and 11 m.
- Taken back: thinner arms and sashes of the small figures on the library of Phra Singh. Not compared near by, and it was only some 4k at the finest.
- Pairs, old on the left of each: `chiangmai-1.jpg` Kad Kong Ta, Bo Sang; `chiangmai-2.jpg` Ping, Bua Tong; `chiangmai-3.jpg` towers, Doi Suthep. Other people, cars and light.
- Not looked at: the small towers on a computer, by night from near by; a real phone.
- Unnamed part, main picture at Doi Suthep, now by its place in the packed file: `main:6950` 54k, `main:15493` 24k. Not followed up yet.
- Tools: `tools/dev/chiangmai/lines.mjs` (which lines lay the triangles of a part), `tools/dev/worst.mjs --arrive`.

## Third round
Own triangles in the main picture, emulated phone, one run each, the packed page before (1939fc5e5) and after.

| spot | before | after |
| --- | --- | --- |
| kad-kong-ta, arrival | 198k | 184k |
| kad-kong-ta, up the street (0, 0) | 194k | 181k |
| doi-suthep, arrival | 134k | 108k |
| doi-suthep, towards the gallery (8.5, 11) | 72k | 57k |
| doi-suthep, bell frames (25.4, -6) | 76k | 61k |
| doi-suthep, lions of the west hall (4.5, -7) | 123k | 112k |
| phra-singh, arrival | 127k | 63k |
| phra-singh, towards the gate (1.7, 50) | 86k | 31k |
| phra-singh, pavilion (14, 42) | 140k | 67k |
| lampang-luang, arrival | 126k | 100k |
| lampang-luang, stalls (2, 63) | 64k | 57k |

- What cost most: things that stand far apart were one part, so all of it was at its finest for who stood near one of them. Now for themselves: street wall, gate posts and pavilions of Phra Singh, stalls of Lampang Luang, shrines, lions and bell frames of Doi Suthep (as copies).
- Kad Kong Ta: no slats on shutters at the back and on the hidden side on phones, simpler jars at the back of the shops, no hidden faces on the shelves.
- Taken back: fine houses at Kad Kong Ta only from 8 m instead of 10 on phones. It would have been 173k at arrival, but a balcony by the arrival showed a few wide bars instead of many thin ones.
- Whole frame, 16 pairs at Doi Suthep, Phra Singh and Lampang Luang: lighter in every one, 0.66 M before and 0.57 M after on average. Phra Singh 0.74 to 0.97 M before, 0.58 to 0.79 M after; its arrival is still over 0.7 M. At Kad Kong Ta (2 pairs) once lighter, once heavier (0.72 and 1.00 M at arrival): traffic and what is loaded around it weigh more there than this saves.
- Memory: highest moment 1162 MB before, 1122 MB after on average of 18 pairs, 970 to 1286 MB after. Single runs differ by more than that, so no gain is claimed; still over the limit.
- Pair: `chiangmai-4.jpg`, old on the left of each. Phone: 21 views, 5 of them by night. Computer: one view each of Kad Kong Ta and Doi Suthep, by day; Phra Singh and Lampang Luang not compared there.
- The small towers of the second round on a computer, day and night, from some 11 m: no difference seen.
- Not looked at: a real phone; the backs of the houses of Kad Kong Ta from close by.
- Looked at later on a computer, by day: Phra Singh, pavilion (144k before, 122k after), Lampang Luang, stalls (82k, 76k). No difference seen.

## Fourth round
Own triangles in the main picture, emulated phone, before (5cb518ce6) and after.

| spot | before | after |
| --- | --- | --- |
| kad-kong-ta, arrival | 185k | 171k |
| kad-kong-ta, up the street (0, 0) | 179k | 160k |
| kad-kong-ta, yellow house (44, -3) | 154k | 144k |
| bo-sang, arrival (three runs each) | 175k | 162k |
| bo-sang, arrival at 20 h | 126k | 112k |
| bo-sang, from the road (32, -34) | 112k | 92k |
| bo-sang, before the gate (32, -29) | 137k | 124k |
| bo-sang, towards the workshop (20.6, -3) | 118k | 111k |

- Kad Kong Ta: on phones no backs on fretwork and balusters that are only seen from the street; the lace under the gallery floors keeps its back, one looks up at it from the footway. One bead less on a baluster. Everywhere slats only on the side of a shutter that shows.
- Mended with it, seen on a computer: the slats on the inside of open shutters had their front left out and their back drawn. The open shutters of the yellow house now show slats at their edge.
- Bo Sang: poles and pots each for themselves, fine only near by; plainer linings on phones in the wheel over the gate.
- White specks on a balcony of Kad Kong Ta in two pictures: the visitor was being pushed by a carriage. Standing still there are none.
- A first reading of 148k at the arrival of Bo Sang (before) did not repeat; three runs give 175k.
- No gain claimed for the whole frame or memory: single runs differ by more. Highest moment 1048 to 1163 MB after, still over the limit.
- Pair: `chiangmai-5.jpg`, old on the left of each. Computer: one view of Kad Kong Ta by day; Bo Sang not looked at there.
