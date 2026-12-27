# sound: what the country sounds like, and its radio

The job: everything one hears, made in code with Web Audio. Nothing downloaded, no melody and no lyric that belongs to anyone, no words sung or spoken. (1) a mixer with buses, distance, direction, walls, echo by surroundings, ducking, a limiter, at most about 32 voices, silent when the page is hidden; (2) ambience by place as a pure function of land, town, region, hour, weather and season; (3) radio stations composed by code while one listens, good enough that people leave them on, and the small cues of the game; (4) judged offline by numbers and pictures, since nobody here can listen; (5) under 5 % of one core of a laptop, half the voices on phones. Unpleasant sound is worse than none, so levels are modest. Temples with respect: suggested, never imitated word for word.

**The most important fact: no human has ever listened to any of it as far as this branch knows.** Everything below was judged by loudness, spectra, pitch, onsets and harmony. A tour of seven stations went to the owner; no word yet. When wishes about the music come, they go before everything else here.

## What stands, and where
- `js/mod/sound.js`: the public interface; its head is the documentation (play, loop, engine, step, place, duck, inside, cue, radio, thunder, probe). It listens to the world (`hear()`: land, roads, town, water, sea, weather, roof, parks), sets beds and calls, the player's own steps, stories, trains and stalls.
- `js/sound/place.js`: `ambience(world)` -> `{ beds, calls, lid }`, pure, no Web Audio. `CALLS` says for each how far it carries, how high it sits, how long it lasts, and `g`, how much louder than life. `due()` gives the calls of a moment from the shared clock: every player hears the same koel.
- `js/sound/mixer.js`: the desk. Buses world, vehicles, voices, own, music, interface; levels in `SHARE`; caps in `CAP` (laptop 32 voices, 8 loops, 4 engines, 4 with HRTF, 90 MB; phone 16, 5, 2, 0, 40 MB). It runs at 32000 a second, 512 samples at a time where the browser can (`renderSizeHint`). All engines are one node with an output each. The echo is made in one channel and spread to two. What is some 44 dB below the loudest gets no voice.
- **The ear gets used to a place** (`listen()` in mixer.js): the world outside is raised by up to 11 dB where the background is quiet and lowered by up to 2 where it is loud, within some ten seconds. Own feet, own engine and radio are left alone. `desk.count.ear` says how much, `USUAL` and `EVEN` set it. Levels in the bank are still those of life: do not raise a quiet sound there because a place is quiet.
- `js/sound/switch.js`: the Sound button. The context is made and woken inside the touch itself; what is refused has a way round (`context()`, `touch()`, `build()` in mixer.js): no 32 kHz -> the device's own rate; no AudioWorklet, or none after 8 s -> a compressor for the limiter and engines as loops of the worker, played faster and slower (`Motor.plain()`); asleep after a telephone call -> the next touch anywhere wakes it; a worker that fails -> the button says so and the next press begins afresh; an iPhone switched to silent -> `navigator.audioSession`. Never wait for anything in `Switch.press` before `desk.open()`.
- `js/sound/platform.js`: a train at the platform: wordless announcement, brakes, doors, whistle, the pull through the couplings, all from the timetable, so alike for all. Chime and brass bell come from js/th/transit/platform.js. Not for the city lines (BTS, MRT).
- `js/sound/masts.js`: the loudspeakers of the villages (`masts` of js/th/roadside/index.js), at six in the morning and at six in the evening for twelve minutes by the hour of the scene: a short tune of our own, then four murmured pieces, in turns of 80 s by the shared clock. The nearest three within 2 km, each as late as its distance makes it. Where fewer are loaded, up to two are pretended 500 to 1100 m from the nearest. On a phone's desk the furthest may be dropped.
- `js/sound/worker.js`: makes every sound, room and song off the main thread. `worklet.js` + `engine.js`: 19 engines, by rpm, load, speed, slip.
- `js/sound/bank/*.js`: how each of the 180 sounds is made (air, wild, town, hand, tools). Names and what they are: `js/sound/names.md`, written by `node tools/sound/names.mjs`.
- `js/sound/rooms.js` (echoes), `voice.js` (wordless voices), `standing.js` (what famous places sound like, by hour, and the `rows.sounds` of `kit`), `passers.js` (trains, boats, planes from `passing()` of js/th/transit; stalls of js/th/roadside).
- `js/sound/crowd.js`: the people one sees are the people one hears: a murmur as thick as the crowd (`people.nearby`), single voices from where they stand, and a voice for whoever talks to the player (`game.on('say')`). `js/sound/marks.js`: what stands at Bangkok's hand-made places, by hour.
- A train that carries the player (`transit.mine`) is heard from inside: `rail.aboard`, fans, windows (`carriage()` in sound.js). js/th/transit/noise.js blows the horns, `passers.js` does all the rest of a train.
- `js/play/radio/`: `list.js` the dial, `station.js` programme by the shared clock (all players hear the same bar), `song.js`, `theory.js`, `hands.js` how songs are written, `inst.js`, `drums.js` the band, `air.js` sounds of the bank inside a song, `mix.js` the desk of the record, `host.js` announcers without words, `score.js`, `under.js` music under stories, `cues.js` the small signs, `stations/*.js` one file each.
- Eight fixed stations; seven more that stories give (`77.7`, `77.7-live`, `forest`, `morlam`, `baba`, `i-saew`, `khaen`): a mission writes the id into `gives.radio`, sound.js reads `play.story.book.s.radio` and the station appears on the dial. Never change the order in `list.js`: the number decides what is played.
- Lines in other people's files: `tools/build.mjs` packs `sound/worker.js` and `sound/worklet.js`.

## How to look at it, and how to listen
Once, after `tools/dev/setup.sh sound`: `tools/dev/sound/setup.sh` (a real Web Audio engine for Node, so that the very code of the page plays into a wav without a browser). Then:
- **The running city in a browser, with a tape on the desk**: `node tools/dev/sound/live.mjs open 8811 &` (a minute or more, then it stays), the same on 8812, then `tools/dev/sound/scenes.sh [names]`: more than a dozen scenes, from Yaowarat at night to a paddy, half on each page. Prints what was heard and how loud, writes tapes and one picture. `live.mjs NAME '{json}' PORT` records a scene of your own (at, hour, mode, a script for the hands, `auto=13` drives by itself along the lanes). `live.mjs cost PORT`: what the sound costs, `trace PORT`: which kinds of node. `live.mjs stack PORT`: where a page is busy that does not answer. After a change of the game `reload`; the page is `?still`, so no lightning comes by itself (`weather.strike({ dist })`); after a change of live.mjs itself `quit` and `open`. The first look at anything belongs here.
- `tools/dev/sound/report.py [-o out.png] [--max hz] a.wav ...`: LUFS, peak, octaves, spectrograms one above the other.
- `tools/dev/sound/postcards.sh`: the mp3 files for a person in `docs/thailand/sounds/`.
- `node tools/test/sound.mjs`: the test, 20 s. All sounds of the bank, ambience, dial, stations, seams. Run it after every change. `node tools/test/page.mjs`: the whole page in Node.
- `node tools/test/soundstart.mjs`: the first press in a real Chromium that is made to refuse one thing after the other, nine cases, a minute. Not Safari itself.
- `tools/dev/sound/bench.sh NAME "js" ...`: the sound of the page in a pretended country, with loudness and the number of events that stand out of the background. Example in its head. Quickest way to judge ambience.
- `tools/dev/sound/country.sh [bkk|park|north|forest|beach|isan]`: the real page with the real data in Node, no browser. **Start here**, see the first step below.
- `node tools/sound/song.mjs STATION SEED OUT.wav [from] [seconds] [only,these,parts]`; `tools/dev/sound/seam.mjs` the change of programmes with the announcer; `tour.sh` five minutes of the gift stations as mp3.
- `tools/sound/look.py out.png a.wav ... --max 9000 --w 15 --h 3` spectrograms (`--w`, `--h` are inches, not pixels); `tools/sound/judge.py a.wav` octave bands beside a typical record, width, beat, scale; `tools/dev/sound/alive.py` events a minute.
- `tools/dev/sound/clash.mjs` half steps against the harmony; `pitch.py` whether instruments are in tune; `score.mjs`, `engines.mjs`; `tools/sound/band.mjs`, `bank.mjs` levels.
- `js/sound/test.html` with `S/tools/page.js`: buttons for everything, in a browser.

## What has really been checked, and what never
- **The game with sound in a real browser** (headless, no loudspeaker): city, park, beach, forest by day and by night, paddy, village, a tuk-tuk and a taxi in traffic, a train from inside, the dial with the real radio (stations, off, titles, captions, needle). No errors. Pictures: `docs/thailand/shots/sound-scenes.jpg`.
- Loudness after half a minute at a place (`scenes.sh regions`), LUFS: Bangkok crossroads -31.9, Phuket beach -33.0, Ayutthaya -33.4, Chiang Mai -33.8, forest of Khao Yai -34.0, Isan at night -35.7; 3.8 LU from the loudest to the quietest (before, in Node: about 14). A paddy at night -32.4. Events (30 to 50 s): Yaowarat at night -26, tuk-tuk in traffic -26, longtail -24, train aboard -26, train at the platform -32, train passing -30 to -32, pier -29, an aeroplane overhead -29 (-21 at its loudest), storm -26. In the first seconds at a new place the ear has not got used to it yet.
- Processor. **Correction**: 7.7 -> 3.7 % (Yaowarat at night) and 6.5 -> 3.1 % (a street in Bangkok), given here before, were measured with the desk of a *phone*: the test page is a light one and got the small caps. With the desk of a laptop (`live.mjs open` now sees to that; `PHONE=1` for the other) the audio thread takes about 7 to 8 % of a core in Yaowarat at night and 5 to 6 % in the street, main thread 1.3 to 1.6 %, on the same slow machine; one reading differs from the next by up to 1. Without HRTF (`CAP.hrtf` 0) about 5 to 6.5 and 4.5 to 6: a choice between cost and front and back in headphones, left as it was. Never measured on a phone. What a kind of node costs: `live.mjs trace PORT`; switching nodes off and looking at the sum misled us. `live.mjs cost` with one browser only. The loudness and the tapes of earlier rounds were also made with the small caps (16 voices, 2 engines).
- Voices were fitted to the long-term spectrum of real speech (they had 15 to 20 dB too little above 2 kHz: people behind a curtain). i-saew, 77.7 and luk thung came nearer to the spectrum of records with it.
- Later: a train that passes nine metres away, longtail, bus, scooter at the wheel; all seven gift stations (given into the book of the story: they come on the dial, play, and 77.7 gives way to its live version); traffic in Chiang Mai.
- **Heights**: the ground lies up to 2500 m above the sea. `v.h` of a car and the `y` of whatever is on land count from the sea, the heights of roads (`ways`) and `up` from the ground. Whoever asks "is the ear high up" asks `up`, never `ear.y`: the whole north was without traffic because of that.
- **What hides a sound** is what stands for good: `ray(..., true)` leaves out vehicles (they muffled themselves when near), and nothing hides what is on the bus `own` (the river in Bangkok lies lower than the land the map knows there).
- The mast of a village near Chiang Mai at six (`scenes.sh mast`): 111 m away the headman stands 10 to 15 dB above the village between 500 and 2700 Hz; the same words come again after 2 and 3 seconds.
- A train calling at Ayutthaya from the platform, a ferry at the pier of Wat Arun from the pontoon, a jet climbing 100 m overhead at Don Mueang.
- The player's own: five grounds in a quiet lane at night, a walk down the beach into the sea until one swims, a tuk-tuk and a pickup pulling and coasting, a car door (`scenes.sh grounds walk pickup`). While the announcement speaks and one stands on the platform the vehicles are 6 dB down.
- Never: **a human ear**, loudspeakers, headphones, a phone, Safari (its AudioWorklet and its rule about a first touch), Bluetooth delay in the game of rhythm.

## Known faults, worst first
1. What only an ear can judge, and nobody has: whether the wordless voices (vendors, announcers, i-saew, 77.7, chanting) sound like people or like machines; whether cat, elephant and skid, all made anew with a pitch that wavers and a mouth that opens, are believed; the khaen, whose spectrum looks right and whose chords are very steady. If one sounds ridiculous, take it out rather than leave it.
2. Yaowarat is a wall of voices, as it is; perhaps 2 dB too loud beside everything else.
3. Places without land samples (`none` in `hear()`) count as open country: only birds and wind.
4. Once, after a script of a test had thrown, the player's place was not a number; sound.js now stays silent for that frame instead of dying. The cause was not found and it did not come back.
5. New and judged by picture only: the announcement, doors, the steps (made anew without low tones, with the slap of a sandal), guard's whistle, brake squeal. Everything the ear is lifted for in quiet places makes a forest louder than it is in life; that is a choice (`EVEN` = 0 takes it back).
6. The traffic sometimes makes a car on the lane where the player stands, four metres behind the back (Patong, 98.2950,7.8960). Its engine now comes up slowly; the car itself is a matter for `drive`.
7. Half steps against the harmony: 77.7 flute 14 % of its time, khim 9 %, forest flute 7 %; others under 4 %.
8. The first bed of a place takes up to a second of the worker. Nothing stutters, but the sound comes late after a jump.

## Decisions, and dead ends not to walk again
- Measure stations **with** the announcer between the songs: for a day all of them were 6 to 9 dB too loud with three seconds of silence before, because only songs had been measured. The owner's tour was made from songs alone and does not have this fault.
- `gain` in a song does nothing, since an automatic hand levels every song; use `trim`.
- Pads need overlapping bars and long attacks, or they are cut at every chord.
- Songs are rendered in the worker into buffers, not live in a worklet: cheaper, and no drop-outs when the page is busy.
- Convolution only for a few shared rooms; HRTF only for the four nearest.
- Captions of the talking stations (`song.lines`) change the title on the dial; that is how a station without words tells its story.

## Who waits for whom
- `missions`: all moods and noises it names exist (`node tools/test/missions.mjs --cues`). Gift ids as above.
- `hud`: draws `radio.list` and `radio.now()` as an old tuner (js/play/hud/dial.js); tried with the real radio (`live.mjs open 8811 "&hud"`), all well. The gift stations were tried by writing them into the book, not by playing a story to its end.
- `drive`: js/play/horn.js is the only file that calls engines. `inside(0..1)` closes the cabin.
- `transit`: `passing(E, N, r, t, f)` gives trains (with `long`), boats and planes; the horn is theirs, everything else of a train is `passers.js`. Trains were tried from inside and passing by, planes and boats passing by not one by one.
- `kit`: `rows.sounds` is read; the kinds are in names.md. `animals`: calls exist, `play(name, { x, y, z })` for single beasts. `sky`: rain, wind and thunder follow the weather and the lightning.

## The next steps
1. Let somebody listen to `docs/thailand/sounds/*.mp3`, and write down here what they said. Everything else waits for that.
2. A plane over the head at Don Mueang; a ship on the river.
3. A phone: caps, 32 kHz, memory; Safari's first touch; hidden page and coming back.
4. Less work for the audio thread: beds that are nearly silent could stop, sounds at the rate of the desk need no resampling.
5. New ideas once that is safe: rain on tin roofs when one stands under one, a night market one can find by ear, a temple bell that all players hear at the same moment.

Postcards of this part are sounds, thirty seconds each, for the owner to hear: (1) six in the morning on a forest ridge, gibbons across the valley; (2) a storm coming over a soi at dusk, first drops on tin, thunder, frogs afterwards; (3) a night drive with the window down, luk thung on the radio, a train far off. First versions are in `docs/thailand/sounds/`.
