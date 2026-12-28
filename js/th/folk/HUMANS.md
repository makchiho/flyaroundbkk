# How the crowd would feed the stylised people

**Built since (27 December), see `model.js` and `drawn.js`; the hand-over says how it is now.** What follows is the plan it came from, about `js/th/humans/crowd.js` on `th/heads` as of 3f3d1f4f (`bake`, `row`, `pace`, `Crowd`, `STRIDE` = 13 numbers a person) and the rows of
`js/mod/people.js`. *Measured* means: tried in Node with the real files, never on a graphics card or in the game.

## What stays, what goes
Stays: who stands where and when (`people.js`, `who.js`, `local.js`), rounds and stepping aside (`where`, `lane.js`), scenes, minds, talk, waking within 17 m.
Goes for whoever becomes a stylised person: `figure.js`, `gait.js`, `gait-win.js` (far); `fit.js`, `worn.js`, `robes.js`, `tailor.js` and the bodies of `close.js` (near).

## One person, every picture
Row `a`, start `i` (24 numbers), `p = where(a, i, clock)`:

| `C.set(k, x, y, z, turn, a, b, w, tall, colours, shown)` | from |
| --- | --- |
| x, y, z | `p`; steps aside are already in it. `C.origin` = the player, rounded to 10 m |
| turn (0 = +z, left is more) | walking: `atan2(dx, dz)` of the way they go; standing, sitting: `a[i+7] + PI/2`; woken: `PI - yaw` |
| first row, walking | from METRES, not from time: `row(T, clip, metres / (stride * tall) * secs)`, `T.clips[clip]` = [first, rows, secs, loop, stride]. Metres = the `s` in `onRound`. The same for all players, and the feet follow when somebody is slow |
| clip, walking | `a[i+7]` under 1.15 m/s `stroll`, else `walk` (made for 0.8 and 1.2 to 1.4; ours go 0.7 to 1.7) |
| first row, standing | `row(T, clip, clock + a[i+8] * 99)`: nobody in step with the neighbour |
| second row, w | crossings (`a[i+10]` = 1) and the end of a round: 0.3 s from `walk` to `stand` and back. Otherwise w = 0 |
| tall | `0.95 + 0.1 * dice` |
| colours hair, skin, top, legs | `a[i+21]`, `a[i+20]`, `a[i+16]`, `a[i+17]`, but ours are blue-green-red and theirs `0xRRGGBB`: swap the outer bytes |
| shown, 0..1 | 1 for the crowd. Waking: the crowd's figure falls to 0 in 0.35 s while the near one gets the same number below 0 (it takes the other dots); back to the crowd the other way round. `p.shown` in `close.js` is that number today |

Which figure: female or male from the wardrobe's `fem`; the suit only for role `office`, about a third of the men there. So one `Crowd` for each figure.

| ours | clip |
| --- | --- |
| mode 0, led ones who move | `walk`, `stroll` |
| mode 2, waiting at a crossing | `stand`, `stand2`, `stand3`, `wait` by dice; `text` and `phone` where the wardrobe has a telephone in the hand; groups `talk`, `talk2`, `listen` in turn |
| mode 3 | `sit` |
| asked for a photo (`snap`) | `photo` |

Not theirs, so they stay our own figures for now: monks, school children (simple dressed figures, always), aprons, uniforms, vests, farmers, helmets and hats,
umbrellas, anything carried, and the poses 9 and 10 (bent, digging).

## Levels
`C.sort(eye, planes, [12, 40, 330])` instead of [12, 40, 150]: ours are seen to 330 m. By today's limits (377 up to 115 m, 700 beyond) that is at most about
27 x 3,000 + 80 x 700 + 970 x 150 = 280,000 triangles for the far files, and a little more for the last tenth before a step, which is drawn in both levels.
**Draws:** one for each figure and level. Nine far files lie there now: 27 draws, and our limit is 12 for everything. Decided:
at most four figures in sight at a time, chosen by region and place (a chef only where there is cooking), and beyond 40 m one woman and one man for everybody, in the
colours of whoever it is: 4 + 4 + 2 = 10 draws. All figures of a level in one buffer only if the first street looks too uniform. To be counted there: the near ones,
things in hands, shadows and our own remaining figures come on top of the ten, so 12 will be tight. Who changes figure at 40 m does so within the fade: the same sex, height and row.
Places have to be set anew in every picture, for the card no longer walks them. *Measured:* 1,000 people, round and `sort` together 0.2 ms on this machine
(without stepping aside); ten lists of 13 numbers go to the card besides. Whoever is behind the camera or not out at this hour need not be set at all.

## Near ones (woken)
Their skeleton has 52 bones with our names, without our half-way bones, eyes, lids and jaw. Ours tell each bone's turn from arms held at a slant, theirs from arms straight out: one fixed turn for
each bone in between. Reach has to be worked out with THEIR lengths of arm, or hands miss what they hold. So: clips for walking, standing, talking,
listening, sitting; our own poses (`acts.js`) laid over arms and chest for the rest. Looking at the player: turn `neck` and `head`, which a baked row cannot
do, so woken people need their bones computed one by one (`sample`, `blend`, `matrices`), as `close.js` does today. No blinking and no moving mouth: the bubble
has to say who speaks.

## Order
1. Walkers and standers in one street, far file only, behind a switch. Look at it, count triangles, draws, milliseconds.
2. The woken ones there: clips, head turned to the player, going over from one movement into the next.
3. Scenes one after the other, each only as a whole, so that old and new never sit at one table.
4. Then take out what nobody uses any more.

## Asked of `heads`, and what became of it (3f3d1f4f)
1. **Fade:** there. `FADE_GLSL`, attribute `iD` (one float at 12), first line of the dots `if (away(vD)) discard;`; `sort` softens the steps by itself.
2. **Seat:** 0.47 m, *measured* 0.466 to 0.481 on four figures. Other heights go by figure (`h.seat` before the first bake), not by person: stools of 0.28 and deck chairs of
   0.42 m (`seats.js`) need our own poses or a second table.
3. **Stride:** *measured* again, forward slide of the soles on average 0.01 to 0.02 m/s in `walk`, 0.01 to 0.05 in `stroll`. Good.
4. **Figures:** `st-shaved` has no beard; chef, nurse, mechanic, field worker and athlete have come as well, not looked at by us yet. Older people exist at the source, not converted.
5. **Still open:** no eyelids and no mouth; draws (above); a table of 9 clips is 2.3 MB for each skeleton.

## Who for which place (figures as of th/heads ad6f999d, seen by `heads` only)

Four at a time near by; which four follows from the place. A proposal, to be tried on the first street:

| place | figures |
| --- | --- |
| street in a town | `st-shirt`, `st-blouse`, `st-uncle`, `st-woman` |
| market, food stalls | `st-granny`, `st-uncle`, `st-blouse`, `st-chef` (only where there is cooking) |
| village, fields | `st-field`, `st-uncle`, `st-granny`, `st-shaved` |
| offices, stations | `st-office`, `st-blouse`, `st-woman`, `st-shirt` |

- `st-elder` is a rare visitor from abroad: about one in two hundred, never in a village or a temple. He counts as one of the four while he is there.
- `st-blossom` is meant for the player at the start, so he is not in the crowd.
- `st-uncle` has no finger bones: nothing in his hands that needs a grip seen close by.
- Shirt, trousers, hair and skin take the colours of the table; on `st-chef`, `st-mechanic` and `st-field` only hair and skin do.
- Monks, novices, school uniforms and children have no figure here: they stay as they are.
- **Temple halls:** only `st-woman`, `st-blouse`, `st-shirt` and `st-blossom` can go barefoot (`H.barefoot(h, 0)`, th/heads f8e6c2e1, not tried here), and only on
  the level of 3,000 triangles; the smaller levels wear shoes. So a hall uses these four and nobody else, and keeps the finest level up to the walls instead of 12 m.
  Barefoot people are one more draw for each figure; that has to come out of the twelve. Kneeling is not among the clips yet (`pray`, `lap`): to be asked of `heads`.
