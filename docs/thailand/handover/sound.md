# sound: what the country sounds like, and its radio

The job: everything one hears, made in code with Web Audio. Nothing downloaded, no melody and no lyric that belongs to anyone, no words sung or spoken. (1) a mixer with buses, distance, direction, walls, echo by surroundings, ducking, a limiter, at most about 32 voices, silent when the page is hidden; (2) ambience by place as a pure function of land, town, region, hour, weather and season; (3) radio stations composed by code while one listens, good enough that people leave them on, and the small cues of the game; (4) judged offline by numbers and pictures, since nobody here can listen; (5) under 5 % of one core of a laptop, half the voices on phones. Unpleasant sound is worse than none, so levels are modest. Temples with respect: suggested, never imitated word for word.

**The most important fact: no human has ever listened to any of it as far as this branch knows.** Everything below was judged by loudness, spectra, pitch, onsets and harmony. A tour of seven stations went to the owner; no word yet. When wishes about the music come, they go before everything else here.

## What stands, and where
- `js/mod/sound.js`: the public interface; its head is the documentation (play, loop, engine, step, place, duck, inside, cue, radio, thunder, probe). It listens to the world (`hear()`: land, roads, town, water, sea, weather, roof, parks), sets beds and calls, the player's own steps, stories, trains and stalls.
- `js/sound/place.js`: `ambience(world)` -> `{ beds, calls, lid }`, pure, no Web Audio. `CALLS` says for each how far it carries, how high it sits, how long it lasts, and `g`, how much louder than life. `due()` gives the calls of a moment from the shared clock: every player hears the same koel.
- `js/sound/mixer.js`: the desk. Buses world, vehicles, voices, own, music, interface; levels in `SHARE`; caps in `CAP` (laptop 32 voices, 9 loops, 5 engines, 4 with HRTF, 90 MB; phone 16, 5, 2, 0, 40 MB).
- `js/sound/worker.js`: makes every sound, room and song off the main thread. `worklet.js` + `engine.js`: 19 engines, by rpm, load, speed, slip.
- `js/sound/bank/*.js`: how each of the 168 sounds is made (air, wild, town, hand, tools). Names and what they are: `js/sound/names.md`, written by `node tools/sound/names.mjs`.
- `js/sound/rooms.js` (echoes), `voice.js` (wordless voices), `standing.js` (what famous places sound like, by hour, and the `rows.sounds` of `kit`), `passers.js` (trains, boats, planes from `passing()` of js/th/transit; stalls of js/th/roadside).
- `js/play/radio/`: `list.js` the dial, `station.js` programme by the shared clock (all players hear the same bar), `song.js`, `theory.js`, `hands.js` how songs are written, `inst.js`, `drums.js` the band, `air.js` sounds of the bank inside a song, `mix.js` the desk of the record, `host.js` announcers without words, `score.js`, `under.js` music under stories, `cues.js` the small signs, `stations/*.js` one file each.
- Eight fixed stations; seven more that stories give (`77.7`, `77.7-live`, `forest`, `morlam`, `baba`, `i-saew`, `khaen`): a mission writes the id into `gives.radio`, sound.js reads `play.story.book.s.radio` and the station appears on the dial. Never change the order in `list.js`: the number decides what is played.
- Lines in other people's files: `tools/build.mjs` packs `sound/worker.js` and `sound/worklet.js`.

## How to look at it, and how to listen
Once, after `tools/dev/setup.sh sound`: `tools/dev/sound/setup.sh` (four seconds: a real Web Audio engine for Node, so that the very code of the page plays into a wav without a browser). Then:
- `node tools/test/sound.mjs`: the test, 20 s. All sounds of the bank, ambience, dial, stations, seams. Run it after every change. `node tools/test/page.mjs`: the whole page in Node.
- `tools/dev/sound/bench.sh NAME "js" ...`: the sound of the page in a pretended country, with loudness and the number of events that stand out of the background. Example in its head. Quickest way to judge ambience.
- `tools/dev/sound/country.sh [bkk|park|north|forest|beach|isan]`: the real page with the real data in Node, no browser. **Start here**, see the first step below.
- `node tools/sound/song.mjs STATION SEED OUT.wav [from] [seconds] [only,these,parts]`; `tools/dev/sound/seam.mjs` the change of programmes with the announcer; `tour.sh` five minutes of the gift stations as mp3.
- `tools/sound/look.py out.png a.wav ... --max 9000 --w 15 --h 3` spectrograms (`--w`, `--h` are inches, not pixels); `tools/sound/judge.py a.wav` octave bands beside a typical record, width, beat, scale; `tools/dev/sound/alive.py` events a minute.
- `tools/dev/sound/clash.mjs` half steps against the harmony; `pitch.py` whether instruments are in tune; `score.mjs`, `engines.mjs`; `tools/sound/band.mjs`, `bank.mjs` levels.
- `js/sound/test.html` with `S/tools/page.js`: buttons for everything, in a browser.

## What has really been checked, and what never
- In a real browser: only `js/sound/test.html` (worker, worklet, desk, radio). The whole city crashed three times in the browser of the old machine for want of memory, once of them with no sound at all, so not because of the sound. **The game with sound has never run in a browser.**
- With the real page and real data in Node: four places in Bangkok at 17:24, before the last change of levels. No complaints, 0.45 to 0.81 ms a frame on the main thread, worst 31 ms (first frame of a place). The other places waited for memory and never ran.
- In the pretended country (`docs/thailand/shots/sound-places.jpg`: town before and after, paddy at 21:00, forest at 6:12): town 22 to 36 events a minute, forest at dawn 8, paddy at night frogs and crickets half of the time.
- Songs: -21 to -23 LUFS, no clicks, morlam 135 beats a minute without a hole. Processor 0.7 to 3.6 % of a core, on a machine that was always overloaded: measure again.
- Never: loudspeakers, headphones, a phone, Safari (its AudioWorklet and its rule about a first touch), Bluetooth delay in the game of rhythm.

## Known faults, worst first
1. Trusted least, because an ear judges them in a second and numbers do not: all wordless voices (i-saew, 77.7, announcers, vendor calls, chanting); cat, dog and elephant; the skid of tyres; the khaen, perhaps too bright. If one sounds ridiculous, take it out rather than leave it.
2. Bangkok was a wall of traffic noise: the wash stood at full level everywhere and nothing was heard in front of it. The last commit lowers it by 6 dB, makes it follow the nearness of streets, brings the small things of a street nearer (`g` in `CALLS`), and gives the big parks (`CITY.parks`) their birds. Checked only in the pretended country.
3. `road` was only 0 to 0.18 at the four real places, though two of them lie beside big roads. Either the traffic list was still empty in Node or `road: cl(0.24 * R.sum ** 0.62)` in `hear()` is too shy.
4. The forest at dawn is very quiet (-47.8 LUFS against -37 in town). Quiet is right, but gibbons and barbets should fill a valley at six.
5. Half steps against the harmony: 77.7 flute 14 % of its time, khim 9 %, forest flute 7 %; others under 4 %.
6. The first bed of a place takes up to a second of the worker. Nothing stutters, but the sound comes late after a jump.

## Decisions, and dead ends not to walk again
- Measure stations **with** the announcer between the songs: for a day all of them were 6 to 9 dB too loud with three seconds of silence before, because only songs had been measured. The owner's tour was made from songs alone and does not have this fault.
- `gain` in a song does nothing, since an automatic hand levels every song; use `trim`.
- Pads need overlapping bars and long attacks, or they are cut at every chord.
- Songs are rendered in the worker into buffers, not live in a worklet: cheaper, and no drop-outs when the page is busy.
- Convolution only for a few shared rooms; HRTF only for the four nearest.
- Captions of the talking stations (`song.lines`) change the title on the dial; that is how a station without words tells its story.

## Who waits for whom
- `missions`: all moods and noises it names exist (`node tools/test/missions.mjs --cues`). Gift ids as above.
- `hud`: draws `radio.list` and `radio.now()` as an old tuner (js/play/hud/dial.js); its first try with the real radio is open.
- `drive`: js/play/horn.js is the only file that calls engines. `inside(0..1)` closes the cabin.
- `transit`: sound.js already reads `passing(E, N, r, t, f)`; trains, boats and planes (kind `plane`) then sound by themselves. Not tried since that function came.
- `kit`: `rows.sounds` is read; the kinds are in names.md. `animals`: calls exist, `play(name, { x, y, z })` for single beasts. `sky`: rain, wind and thunder follow the weather and the lightning.

## The next ten steps
1. `tools/dev/sound/country.sh`, all six. Read beds, calls and complaints of each; repair what is empty, too loud or in the wrong place; settle `road` (fault 3).
2. The city in the browser with sound on, by `S/tools/play.js`: no error, cost of a frame with and without sound.
3. Ride a car, a tuk-tuk and a longtail by script and record what comes out: engine, wind, tyres, cabin, radio in the cabin.
4. The dial of `hud` with the real radio: station, needle, hiss, captions, a gift that appears after a story.
5. Trains, boats and planes of `transit` passing by: level, Doppler, squeal, horn at the crossing.
6. Forest at dawn and at dusk: a chorus that swells and dies (fault 4). Then the beach, surf in time with the waves.
7. Second round for every voice (fault 1), with spectrograms beside what is known of real ones.
8. Loudness of everything against one another: walking -38 to -30 LUFS, driving about -22, radio -21, nothing above -12.
9. Phone: caps, 32 kHz, memory; Safari's first touch; hidden page and coming back.
10. New ideas once that is safe: rain on tin roofs when one stands under one, a night market one can find by ear, a temple bell that all players hear at the same moment.

Postcards of this part are sounds, thirty seconds each, for the owner to hear: (1) six in the morning on a forest ridge, gibbons across the valley; (2) a storm coming over a soi at dusk, first drops on tin, thunder, frogs afterwards; (3) a night drive with the window down, luk thung on the radio, a train far off.
