# Fast: sound

28 December. All on one machine without a graphics card, so the shares of a core are true for it and not for a phone; before and after ran on it with the
same tool, one after the other. Frames there come at 40 a second, not 60.

**How measured**: `node tools/dev/sound/live.mjs steps PORT` on an open page (`live.mjs open PORT`; `PHONE=1` for the desk of a phone, `ISOLATED=8801` for a
server that sends COOP and COEP, without which the browser's clock is too coarse). It times every call of `update()` for 25 s, each of the jobs that take
turns, what is handed to Web Audio, and what happened since the page came to the place. That is the source, not the packed page: the tool has to reach into
the modules. The packed page was used for the start.

## What sound costs a frame

`update()` of js/mod/sound.js, milliseconds. "before" is the commit 30c76e908.

| desk, place | mean | 99 of 100 below | worst |
| --- | --- | --- | --- |
| phone, Yaowarat at night | 0.28 -> 0.27 | **2.14 -> 0.83** | 3.07 -> 1.75 |
| phone, START | 0.26 -> 0.27 | **2.37 -> 0.95** | 2.78 -> 1.47 |
| laptop, Yaowarat at night | 0.33 -> 0.28 | **2.43 -> 0.80** | 4.15 -> 1.06 |
| laptop, START | 0.29 -> 0.25 | **2.44 -> 0.80** | 2.98 -> 1.02 |

One run each; a second "before" on the phone's desk gave 2.23 and 2.56 for the slowest hundredth. The mean of the phone did not move: the same work is
spread, not saved. The middle frame got dearer for it, 0.1 -> 0.23 ms.

Everything around the page's own work: the browser's sound thread takes 3 to 5 % of a core, the page's thread about 1.2 % with sound on. Both as before.

- **It takes turns** (js/sound/rota.js). All that is looked at ten times and twice a second was done in one frame. Now each job has its own place in the round.
- **Engines are told in one letter a frame** instead of one each, and not at all of what nobody would hear.
- **Roofs** are looked up again only when the ear has gone 30 cm or houses have come or gone. **Trains of the city** are no longer placed for a list that
  threw them away (`passing(..., false)` in js/th/transit/index.js): that turn went from about 0.6 ms to 0.16.
- **Echoes are kept** (three on a phone, five on a laptop): handing one to Web Audio took the page 3 to 14 ms, each time one went through a door. The first
  time it still does.
- **The trees of a cell** are counted by number, not by word: 0.79 -> 0.57 ms a cell of 9000 trees (in Node). This is the only work done with sound off.

By the way it sounds better: a passing car's pitch was worked out from its way since the last frame, while cars move ten times a second. For a car at
50 km/h passing six metres away it was 68 cents off half the time and jumped by up to 206 from one frame to the next; now 3 and 39.

## Before the first step

Packed page, `tools/build.mjs`, the first scripts (`js/c/main-*.js`):

| | bytes | compressed (gzip) |
| --- | --- | --- |
| before | 3,186,964 | 1,232,668 |
| after | 2,988,190 | 1,151,107 |
| | **-199 KB** | **-82 KB** |

More than the 110 KB of sound itself, for what only sound needed goes with it. It now comes with the other late parts (`LATER` in js/mods.js), asked for as soon
as the city is on show. It cannot wait for the button: an iPhone lets a page sound only inside the touch, so all of it has to be there by then. What has to
listen from the first cell of the map on, roads, trees and houses, stays in the first scripts: js/sound/around.js. No context is made and nothing is decoded
until sound is switched on; then come the worker (233 KB, 89 compressed) and the worklet (11 KB, 5 compressed).

Between the picture and its arrival lie 5 to 8 s on this machine, where the page is slow. Tried on the packed page: pressed once it is there, it sounds
within 1.5 s; pressed too early, with the file held back for 25 s, it begins when the file comes; if the file never comes, the button goes back and a line
says so. **Weak**: on an iPhone who presses too early will have to touch the page once more; not tried on one.

## Playing at once

Yaowarat at night: 5 loops, 3 beds, some 3 single sounds, 3 engines on a phone and 6 on a laptop. START: 3 loops, 4 beds, 1 or 2 single, the same engines.
The caps are 22 on a phone and 32 on a laptop. New nodes: some 4 gains, 2 filters, 2 panners and 1 source a second.

## Memory

**Not changed by this round.** What the desk of a phone adds to the page's process, without the city (`node tools/dev/sound/alone.cjs`), two runs each:

| | before | after |
| --- | --- | --- |
| just switched on | +7 | +8 MB |
| START, after 70 s | +35, +34 | +38, +35 MB |
| guitars at night, after 70 s | +41, +36 | +40, +45 MB |
| and the radio for a minute | +63, +78 | +88, +62 MB |
| switched off | +11, +15 | +15, +15 MB |

Of that 11 to 16 MB are unpacked sounds; the cap on a phone is 16 MB, on a laptop 90 (35 in Yaowarat, 53 at START). The rest is the worker, the sound thread
and what the browser keeps. This page changes no rooms, so the echoes that are kept now are not in it: by their length well under 1 MB for three.

**What nobody hears goes already.** The page as a phone, looked at every 5 s for 100 s: never a byte that had not been heard for 30 s. Unpacked in all: up to
15.8 MB on arriving, 10 to 11 MB after a minute. Of these 2 to 4 MB were silent at the moment, voices, birds and pans heard 5 to 30 s before, which come again. To let
them go sooner would have the worker make the same sounds over and over. So nothing was changed. `desk.stock()` now says how long each has been silent.

## Arriving

While a place loads, single turns of `update()` still take 5 to 15 ms on this machine, once 38: the page is at its busiest then, and code runs for the first
time. I have not separated what is sound's share of that. Handing over a decoded sound (`copyToChannel`) takes 0.1 to 0.3 ms, at worst 5 while arriving.

## Does it still sound the same

Tapes of 25 to 45 s on the laptop's desk, before and after: Yaowarat -24.5 and -25.1 LUFS, a beach -32.9 and -32.1, rain on roofs -28.4 and -28.4, each octave
within 1 dB. Two takes of the same place differ by that much anyway. A passing train was two different trains, so that pair says little. Nobody has listened.

## Tried, or left

- Spreading the work did not lower the mean; I had hoped the shorter letters to the engines would. What is left there is spread thin.
- The sorting in `mix()` (0.2 to 0.3 ms, ten times a second) and the look at the stalls (0.5 ms, twice) are the dearest turns left. Neither is worth a risk yet.
