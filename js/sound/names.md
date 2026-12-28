# What can be played

Names for `sound.play(name, …)` and `sound.loop(name, …)` of js/mod/sound.js. Written by `node tools/sound/names.mjs`, do not edit.
`n`: so many different ones, chosen by chance (or `k`). `goes on`: made for `loop`; `play` cuts out a piece (`last` seconds).
The loudness is in LUFS at so many metres; beyond the last number it is not heard at all.

## for the famous places

`P.sound(kind, x, y, z, { r, gain, every })` of js/th/kit/place.js knows these kinds. Each is several sounds that come and go with the hour
(js/sound/standing.js). `r`: clearly heard within so many metres, gone at two and a half times as many. `every`: seconds between two strokes or
calls, on the common clock; leave it out for what suits the kind. Any name of the lists below may be a kind as well.
Say `canal` for still water, `stream`, `fountain` or `waterfall` for water that runs; plain `water` is a stream, from r = 65 on a waterfall.

- `bell`: temple.bell every 45 s
- `far bell`: temple.bell every 45 s
- `bells`: temple.chimes
- `beach bar`: 
- `street music`: 
- `wild`: 
- `still`: 
- `gong`: temple.gong every 90 s
- `chinese shrine`: sticks.shake every 31 s, blocks.fall every 23 s, temple.gong every 140 s, talk.woman every 34 s
- `drum`: temple.drum every 70 s
- `chant`: temple.chant
- `market`: crowd.market, crowd.night, vendor.call every 19 s, talk.woman every 8 s, mortar every 16 s, knife every 11 s
- `flower market`: crowd.market, talk.woman every 7 s, talk.man every 13 s, knife every 11 s, laugh.woman every 45 s, vendor.call every 38 s
- `night market`: crowd.night, fry, wok.clank every 9 s, vendor.call every 23 s, laugh.woman every 26 s
- `crowd`: crowd.hall, talk.man every 12 s, talk.woman every 11 s, laugh.child every 40 s
- `party street`: crowd.night, laugh.woman every 9 s, laugh.man every 11 s, shout.man every 40 s, shout.woman every 60 s, crowd.cheer every 50 s
- `kitchen`: fry, wok.clank every 8 s, mortar every 14 s, knife every 9 s
- `river kitchen`: water.lap, crowd.night, fry, plates every 5 s, talk.woman every 9 s, talk.man every 11 s, wok.clank every 13 s, laugh.woman every 37 s, laugh.man every 53 s
- `shadow play`: 
- `northern band`: band.north
- `ghost drums`: dance.ghosts
- `ghost bells`: dance.bells
- `giant bells`: dance.giants
- `candle drums`: dance.candles
- `rocket drums`: dance.candles
- `school`: crowd.school
- `station`: station.speaker every 50 s, station.chime every 100 s
- `water`: water.stream
- `waterfall`: water.fall
- `fire`: fire.kiln
- `water film`: water.film
- `stream`: water.stream
- `canal`: water.lap
- `fountain`: water.stream
- `surf`: sea.wave every 7 s, water.lap
- `far sea`: sea.far, sea.swell
- `bamboo floor`: 
- `old planks`: 
- `wet rock`: 
- `soft masts`: 
- `noodle shop`: pot.simmer, ladle.pot every 12 s, wok.clank every 21 s, stool.drag every 17 s, talk.woman every 26 s, radio.news
- `wind pump`: wind.pump
- `salt birds`: bird.stilt every 11 s, bird.wader every 8 s
- `hollows`: wind.hollow, water.lap, drip every 7 s
- `drip`: drip every 3 s
- `birds`: bird.bulbul every 13 s, bird.dove every 21 s, bird.myna every 24 s, bird.koel every 47 s, bird.owl every 70 s
- `mountain birds`: bird.forest every 14 s, bird.hill every 34 s, bird.bulbul every 29 s, bird.owl every 90 s
- `pigeons`: bird.dove every 9 s, bird.flap every 21 s
- `forest`: bird.forest every 11 s, bird.barbet every 28 s, bird.hill every 31 s, gecko.tokay every 60 s, cicada.forest
- `cicadas`: cicada.noon
- `crickets`: cricket
- `frogs`: frog.paddy, frog.tree every 13 s
- `monkeys`: monkey.chatter every 17 s
- `elephants`: elephant.rumble every 34 s, elephant.trumpet every 210 s
- `dogs`: dog.bark every 55 s
- `rooster`: bird.rooster every 40 s, bird.hen every 23 s
- `wind`: wind.high
- `leaves`: wind.leaves
- `bamboo`: bamboo every 12 s, wind.leaves
- `boats`: water.stroke every 9 s, water.lap
- `tv`: tv


## bird
- `bird.koel` n 4, -28 at 25 m, to 500 m
- `bird.bulbul` n 6, -31 at 8 m, to 130 m
- `bird.myna` n 5, -31 at 8 m, to 120 m
- `bird.stilt` n 5, -31 at 10 m, to 220 m
- `bird.wader` n 5, -35 at 8 m, to 160 m
- `bird.sparrow` n 6, -36 at 6 m, to 70 m
- `bird.dove` n 4, -32 at 8 m, to 140 m
- `bird.spotted` n 3, -31 at 10 m, to 200 m
- `bird.barbet` n 3, -34 at 15 m, to 260 m
- `bird.hill` n 4, -31 at 20 m, to 350 m
- `bird.forest` n 7, -33 at 12 m, to 240 m
- `bird.nightjar` n 3, -34 at 14 m, to 260 m
- `bird.owl` n 3, -35 at 15 m, to 260 m
- `bird.hornbill` n 3, -28 at 25 m, to 500 m

## flame
- `flame.breath` n 5, -36 at 1.2 m, to 14 m

## bats
- `bats.wings` goes on, -29 at 32 m, to 420 m
- `bats.call` n 6, -43 at 10 m, to 80 m

## bird
- `bird.wings` n 2, -28 at 12 m, to 320 m
- `bird.rooster` n 5, -24 at 12 m, to 420 m
- `bird.hen` n 5, -35 at 4 m, to 40 m
- `bird.duck` n 4, -31 at 6 m, to 90 m
- `bird.flap` n 4, -33 at 4 m, to 50 m

## gecko
- `gecko.tokay` n 4, -27 at 6 m, to 160 m
- `gecko.house` n 5, -36 at 3 m, to 40 m

## dog
- `dog.bark` n 8, -26 at 6 m, to 260 m
- `dog.howl` n 3, -30 at 10 m, to 420 m
- `dog.whine` n 3, -36 at 3 m, to 40 m

## cat
- `cat.meow` n 6, -32 at 4 m, to 60 m

## monkey
- `monkey.chatter` n 4, -30 at 7 m, to 130 m

## gibbon
- `gibbon` n 3, -27 at 90 m, to 1800 m

## buffalo
- `buffalo` n 3, -28 at 6 m, to 260 m

## cow
- `cow` n 3, -27 at 7 m, to 380 m

## goat
- `goat` n 3, -30 at 6 m, to 160 m

## elephant
- `elephant.trumpet` n 4, -19 at 12 m, to 900 m
- `elephant.rumble` n 3, -28 at 6 m, to 260 m

## frog
- `frog.tree` n 4, -31 at 5 m, to 90 m

## cicada
- `cicada.dusk` n 4, -32 at 15 m, to 320 m
- `cicada.noon` goes on, -33 at 3 m, to 200 m
- `cicada.tree` goes on, -30 at 9 m, to 230 m
- `cicada.forest` goes on, -35 at 3 m, to 200 m

## chorus
- `chorus.forest` goes on, -39 at 3 m, to 200 m
- `chorus.village` goes on, -37 at 3 m, to 200 m

## insect
- `insect.forest` goes on, -44 at 3 m, to 200 m

## cricket
- `cricket` goes on, -41 at 3 m, to 200 m

## frog
- `frog.bull` goes on, -32 at 3 m, to 200 m
- `frog.paddy` goes on, -34 at 3 m, to 200 m

## water
- `water.stream` goes on, -33 at 3 m, to 90 m
- `water.film` goes on, -33 at 9 m, to 160 m
- `water.fall` goes on, -26 at 12 m, to 700 m
- `water.lap` goes on, -36 at 3 m, to 60 m

## raft
- `raft.under` goes on, -35 at 2.5 m, to 45 m
- `raft.creak` n 6, -39 at 2.5 m, to 40 m

## wind
- `wind.pump` goes on, -34 at 5 m, to 130 m

## sea
- `sea.far` goes on, -35 at 3 m, to 200 m
- `sea.swell` goes on, -35 at 3 m, to 200 m
- `sea.wave` n 5, -25 at 14 m, to 420 m
- `sea.ripple` n 5, -30 at 10 m, to 260 m

## water
- `water.under` goes on, -30 at 3 m, to 200 m

## reef
- `reef.crackle` goes on, -35 at 3 m, to 200 m

## breath
- `breath.under` n 4, -33 at 1 m, to 8 m

## splash
- `splash.small` n 4, -30 at 3 m, to 60 m
- `splash` n 4, -24 at 5 m, to 160 m

## paddle
- `paddle.pull` n 6, -34 at 2.5 m, to 40 m

## water
- `water.stroke` n 5, -32 at 3 m, to 40 m

## drip
- `drip` n 5, -38 at 2 m, to 25 m

## wind
- `wind.leaves` goes on, -36 at 3 m, to 200 m
- `wind.palm` goes on, -37 at 3 m, to 200 m
- `wind.hollow` goes on, -37 at 6 m, to 160 m
- `wind.high` goes on, -32 at 3 m, to 200 m
- `wind.low` goes on, -33 at 3 m, to 200 m

## rush
- `rush` goes on, -28 at 3 m, to 200 m

## bamboo
- `bamboo` n 5, -36 at 6 m, to 60 m

## thunder
- `thunder.near` n 3, -16 at 3 m, to 200 m
- `thunder.mid` n 3, -19 at 3 m, to 200 m
- `thunder.far` n 3, -24 at 3 m, to 200 m
- `thunder.horizon` n 3, -30 at 3 m, to 200 m

## rain
- `rain.air` goes on, -31 at 3 m, to 200 m
- `rain.drops` goes on, -33 at 3 m, to 200 m
- `rain.splash` goes on, -33 at 3 m, to 200 m
- `rain.leaves` goes on, -33 at 3 m, to 200 m
- `rain.roof` goes on, -27 at 3 m, to 200 m
- `rain.plink` goes on, -34 at 3 m, to 200 m
- `rain.roofs` goes on, -32 at 3 m, to 200 m
- `rain.tile` goes on, -32 at 3 m, to 200 m
- `rain.cloth` goes on, -33 at 3 m, to 200 m
- `rain.car` goes on, -30 at 3 m, to 200 m
- `rain.eaves` goes on, -37 at 3 m, to 200 m

## city
- `city.wash` goes on, -37 at 3 m, to 200 m
- `city.far` goes on, -38 at 3 m, to 200 m

## road
- `road.tyres` goes on, -31 at 3 m, to 200 m
- `road.wet` goes on, -33 at 3 m, to 200 m

## crowd
- `crowd.market` goes on, -31 at 5 m, to 160 m
- `crowd.night` goes on, -32 at 5 m, to 160 m
- `crowd.hall` goes on, -34 at 6 m, to 120 m
- `crowd.school` goes on, -33 at 15 m, to 260 m

## talk
- `talk.man` n 8, -29 at 1.6 m, to 30 m
- `talk.woman` n 8, -29 at 1.6 m, to 30 m
- `talk.child` n 5, -29 at 1.6 m, to 30 m

## say
- `say.man` n 38, -25 at 2 m, to 45 m
- `say.woman` n 38, -25 at 2 m, to 45 m
- `say.child` n 38, -25 at 2 m, to 45 m

## oh
- `oh.man` n 4, -26 at 2 m, to 45 m

## yelp
- `yelp.man` n 4, -27 at 2 m, to 45 m

## oh
- `oh.woman` n 4, -26 at 2 m, to 45 m

## yelp
- `yelp.woman` n 4, -27 at 2 m, to 45 m

## greet
- `greet.man` n 4, -29 at 1.6 m, to 25 m
- `greet.woman` n 4, -29 at 1.6 m, to 25 m

## laugh
- `laugh.man` n 4, -30 at 2 m, to 30 m
- `laugh.woman` n 4, -30 at 2 m, to 30 m
- `laugh.child` n 3, -30 at 2 m, to 30 m

## shout
- `shout.man` n 4, -25 at 2.5 m, to 90 m
- `shout.woman` n 4, -25 at 2.5 m, to 90 m

## vendor
- `vendor.call` n 6, -26 at 4 m, to 110 m
- `vendor.truck` n 3, -27 at 6 m, to 200 m

## crowd
- `crowd.cheer` n 3, -25 at 6 m, to 200 m

## applause
- `applause` n 3, -27 at 5 m, to 120 m

## tv
- `tv` goes on, -37 at 2 m, to 35 m

## fry
- `fry` goes on, -34 at 2 m, to 32 m

## pot
- `pot.simmer` goes on, -39 at 1.6 m, to 22 m

## ladle
- `ladle.pot` n 5, -34 at 2 m, to 38 m

## glass
- `glass.stir` n 5, -37 at 1.6 m, to 28 m

## plates
- `plates` n 6, -34 at 2 m, to 45 m

## radio
- `radio.news` goes on, -39 at 1.6 m, to 26 m

## fire
- `fire.kiln` goes on, -31 at 3 m, to 70 m

## wok
- `wok.clank` n 6, -33 at 2 m, to 40 m

## mortar
- `mortar` n 5, -30 at 2 m, to 60 m

## knife
- `knife` n 4, -34 at 2 m, to 35 m

## bamboo
- `bamboo.clack` n 3, -29 at 4 m, to 160 m

## hand
- `hand.bell` n 3, -31 at 4 m, to 150 m

## broom
- `broom.stroke` n 6, -33 at 2 m, to 30 m

## stool
- `stool.drag` n 5, -35 at 2 m, to 34 m

## bus
- `bus.sigh` n 4, -21 at 5 m, to 120 m
- `bus.doors` n 4, -25 at 4 m, to 80 m

## broom
- `broom` n 4, -37 at 2 m, to 30 m

## aircon
- `aircon` goes on, -38 at 2 m, to 25 m

## bottles
- `bottles` n 4, -34 at 2 m, to 35 m

## shop
- `shop.door` n 1, -32 at 3 m, to 40 m

## school
- `school.bell` n 1, -27 at 15 m, to 400 m

## temple
- `temple.bell` n 5, -25 at 8 m, to 900 m
- `temple.gong` n 3, -24 at 8 m, to 900 m
- `temple.drum` n 3, -22 at 8 m, to 900 m
- `temple.chimes` goes on, -39 at 6 m, to 90 m
- `temple.chant` goes on, -33 at 12 m, to 330 m

## horn
- `horn.scooter` goes on, -25 at 3 m, to 160 m
- `horn.car` goes on, -21 at 4 m, to 300 m
- `horn.tuktuk` goes on, -23 at 4 m, to 220 m
- `horn.truck` goes on, -18 at 6 m, to 600 m
- `horn.bus` goes on, -20 at 6 m, to 450 m
- `horn.boat` goes on, -19 at 12 m, to 1500 m
- `horn.ship` goes on, -18 at 30 m, to 5000 m
- `horn.train` goes on, -17 at 15 m, to 2500 m
- `horn.bell` n 3, -29 at 3 m, to 80 m
- `horn.far` n 6, -36 at 60 m, to 900 m

## rail
- `rail.joints` goes on, -27 at 6 m, to 500 m
- `rail.aboard` goes on, -26 at 3 m, to 200 m
- `rail.fans` goes on, -40 at 3 m, to 200 m
- `rail.squeal` goes on, -32 at 8 m, to 260 m
- `rail.diesel` goes on, -25 at 8 m, to 900 m
- `rail.electric` goes on, -28 at 8 m, to 400 m

## metro
- `metro.whine` goes on, -32 at 7 m, to 320 m
- `metro.wheels` goes on, -25 at 8 m, to 420 m
- `metro.air` goes on, -35 at 3 m, to 200 m
- `metro.tone` n 2, -30 at 3.5 m, to 70 m
- `metro.chime` n 1, -28 at 6 m, to 160 m

## crossing
- `crossing.bell` goes on, -26 at 6 m, to 350 m

## station
- `station.chime` n 1, -30 at 6 m, to 160 m
- `station.speaker` n 4, -31 at 6 m, to 130 m

## rail
- `rail.hiss` n 3, -25 at 5 m, to 180 m
- `rail.door` n 5, -25 at 3 m, to 120 m
- `rail.jerk` n 4, -25 at 5 m, to 260 m

## hoof
- `hoof.road` n 8, -29 at 4 m, to 140 m

## harness
- `harness.bells` n 6, -37 at 3 m, to 90 m

## carriage
- `carriage.wheels` goes on, -39 at 3 m, to 60 m

## whistle
- `whistle.school` n 4, -26 at 3 m, to 130 m
- `whistle.guard` n 3, -22 at 3 m, to 320 m

## station
- `station.announce` n 6, -24 at 7 m, to 190 m

## mast
- `mast.tune` n 3, -13 at 45 m, to 2300 m
- `mast.murmur` n 6, -11 at 45 m, to 2300 m

## awning
- `awning.fold` n 6, -30 at 2.5 m, to 60 m
- `awning.open` n 6, -30 at 2.5 m, to 60 m

## shutter
- `shutter.down` n 3, -20 at 3 m, to 100 m
- `shutter.up` n 3, -23 at 3 m, to 90 m
- `shutter.boards` n 3, -27 at 2.5 m, to 60 m

## sticks
- `sticks.shake` n 3, -33 at 3 m, to 45 m

## blocks
- `blocks.fall` n 4, -32 at 3 m, to 45 m

## lift
- `lift.ding` n 2, -33 at 2 m, to 35 m
- `lift.hum` goes on, -38 at 2 m, to 35 m

## doors
- `doors.slide` n 2, -32 at 3 m, to 40 m

## plane
- `plane.jet` goes on, -15 at 60 m, to 6000 m
- `plane.prop` goes on, -24 at 25 m, to 2500 m

## heli
- `heli` goes on, -22 at 25 m, to 2500 m

## rocket
- `rocket.rise` n 2, -20 at 30 m, to 1500 m
- `rocket.burst` n 4, -21 at 60 m, to 4000 m

## firecrackers
- `firecrackers` n 3, -19 at 10 m, to 900 m

## step
- `step.asphalt` n 7, -37 at 1.6 m, to 26 m
- `step.concrete` n 7, -37 at 1.6 m, to 26 m
- `step.tile` n 7, -36 at 1.6 m, to 26 m
- `step.wood` n 7, -34 at 1.6 m, to 26 m
- `step.wet` n 7, -38 at 1.6 m, to 26 m
- `step.bamboo` n 7, -36 at 1.6 m, to 26 m
- `step.plank` n 7, -35 at 1.6 m, to 26 m
- `step.metal` n 7, -34 at 1.6 m, to 26 m
- `step.earth` n 7, -38 at 1.6 m, to 26 m
- `step.gravel` n 7, -34 at 1.6 m, to 26 m
- `step.sand` n 7, -39 at 1.6 m, to 26 m
- `step.grass` n 7, -39 at 1.6 m, to 26 m
- `step.leaves` n 7, -36 at 1.6 m, to 26 m
- `step.mud` n 7, -36 at 1.6 m, to 26 m
- `step.water` n 7, -33 at 1.6 m, to 26 m

## body
- `body.jump` n 4, -38 at 1.6 m, to 20 m
- `body.land` n 4, -31 at 1.6 m, to 30 m
- `body.fall` n 4, -29 at 2 m, to 35 m
- `body.climb` n 5, -37 at 1.6 m, to 20 m

## breath
- `breath` n 4, -42 at 1 m, to 8 m

## door
- `door.car` n 4, -30 at 2 m, to 60 m

## car
- `car.wiper` n 2, -37 at 1 m, to 12 m

## door
- `door.van` n 3, -30 at 2 m, to 70 m
- `door.house` n 4, -34 at 2 m, to 40 m

## starter
- `starter` n 2, -28 at 2 m, to 60 m

## gear
- `gear` n 4, -36 at 1.5 m, to 20 m

## indicator
- `indicator` goes on, -42 at 1 m, to 8 m

## bump
- `bump` n 5, -23 at 4 m, to 120 m
- `bump.big` n 4, -17 at 5 m, to 300 m

## land
- `land` n 3, -22 at 3 m, to 90 m

## scrape
- `scrape` goes on, -26 at 3 m, to 100 m

## skid
- `skid` goes on, -25 at 4 m, to 200 m
- `skid.loose` goes on, -28 at 3 m, to 90 m

## glass
- `glass` n 3, -24 at 3 m, to 120 m

## fuel
- `fuel` goes on, -36 at 1.5 m, to 20 m

## coin
- `coin` n 4, -34 at 1.5 m, to 20 m

## camera
- `camera` n 2, -33 at 1.5 m, to 20 m

## paper
- `paper` n 4, -37 at 1.5 m, to 12 m

## stamp
- `stamp.thump` n 2, -26 at 1.5 m, to 12 m

## phone
- `phone.buzz` n 1, -36 at 1 m, to 8 m

## ui
- `ui.tap` n 2, -41 at 3 m, to 200 m
- `ui.on` n 1, -39 at 3 m, to 200 m
- `ui.off` n 1, -39 at 3 m, to 200 m
- `ui.no` n 1, -38 at 3 m, to 200 m
- `ui.tick` n 1, -42 at 3 m, to 200 m
- `ui.beep` n 1, -34 at 3 m, to 200 m
- `ui.go` n 1, -32 at 3 m, to 200 m

## band
- `band.north` goes on, -24 at 4 m, to 130 m

## dance
- `dance.ghosts` goes on, -23 at 7 m, to 260 m
- `dance.bells` goes on, -27 at 5 m, to 150 m
- `dance.giants` goes on, -28 at 5 m, to 150 m
- `dance.candles` goes on, -24 at 6 m, to 200 m
- `dance.lep` goes on, -24 at 6 m, to 130 m
- `dance.dap` goes on, -23 at 6 m, to 130 m
- `dance.tian` goes on, -27 at 6 m, to 130 m
- `dance.drum` goes on, -20 at 6 m, to 130 m
- `dance.mai` goes on, -24 at 6 m, to 130 m
- `dance.wong` goes on, -23 at 6 m, to 130 m

## street
- `street.trio` goes on, -23 at 4 m, to 70 m
- `street.alone` goes on, -24 at 3.5 m, to 70 m

## clap
- `clap.few` n 3, -30 at 3 m, to 50 m

## shadow
- `shadow.pi` goes on, -26 at 6 m, to 170 m
- `shadow.band` goes on, -21 at 6 m, to 170 m
- `shadow.clown` n 12, -20 at 5 m, to 75 m
- `shadow.hermit` n 3, -22 at 5 m, to 75 m
- `shadow.giant` n 3, -20 at 5 m, to 75 m

## rocket
- `rocket.fizz` n 1, -28 at 12 m, to 260 m

## hit
- `hit.plastic` n 4, -23 at 4 m, to 110 m
- `hit.wood` n 4, -21 at 4 m, to 130 m
- `hit.metal` n 4, -21 at 4 m, to 160 m
- `hit.clay` n 3, -22 at 4 m, to 110 m
- `hit.cloth` n 3, -28 at 4 m, to 60 m
- `hit.leaves` n 3, -26 at 4 m, to 80 m

## fall
- `fall.plastic` n 4, -30 at 3 m, to 60 m
- `fall.wood` n 4, -29 at 3 m, to 70 m
- `fall.metal` n 4, -28 at 3 m, to 90 m

## engines

`sound.engine(kind)`: scooter, bigbike, tuktuk, car, taxi, sports, suv, pickup, songthaew, van, bus, truck, etan, longtail, speedboat, jetski, ferry, loco, electric, bicycle, samlor, rowboat

surfaces: asphalt, concrete, paving, wood, earth, gravel, rock, sand, mud, grass, water

## stories

`sound.cue(mood, 'music')`: plays on until the next mood, `none`, or the end of the mission; silent while the radio is on.

quiet, home, dusk, dawn, garden, lotus, lake, light, stars, wonder, krathong, bell, fog, night-train, relay-end, drive, dawn-drive, errand, city, market, river, sea, mek, mountain, fly, kite, kolae, baba, monkey, train-pass, finale, chase, race, rival, river-race, night-chase, relay, launch, storm, sneak, ghosts, forest, naga, nang, morlam, khaen, likay, nora, drums

`sound.cue(tune, { bpm, beats, rounds })`, the numbers of a step to be pressed in time: cook, paint, match, nora, krathong, khaen, flute, drums

## radio

- `molam` เพลงหมอลำ (Northeast Folk), 91.4: folk songs from the northeast
- `lukthung` เพลงลูกทุ่ง (Thai Country), 95.2: country songs
- `citypop` เพลงป๊อปกรุงเทพ (Bangkok Pop), 98.6: pop songs
- `reggae` เร็กเก้เกาะ (Island Reggae), 101.3: reggae
- `piphat` ดนตรีไทยเดิม (Thai Classical), 92.8: old Thai music
- `lofi` เพลงฟังสบาย (Calm Music), 104.7: slow and quiet
- `southern` เพลงพื้นบ้านใต้ (Southern Folk), 89.9: drums and dances of the south
- `news` ข่าวและจราจร (News and Traffic), 106.1: news and traffic
- `77.7` ประกาศของหาย 77.7 (Lost and Found 77.7), 77.7: a voice reads out lost things at night. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
- `forest` เสียงป่าเขาใหญ่ (Khao Yai Forest Sounds), 88.1: sounds of the forest. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
- `morlam` หมอลำซิ่ง (Mor Lam Dance Songs), 90.6: fast dance music from the northeast. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
- `baba` เพลงเต้นรำยุคเก่า (Old Dance Music), 94.3: old dance music. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
- `i-saew` เพลงอีแซว ร้องโต้กัน (Singing Contest), 97.0: two singers answer each other. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
- `khaen` เดี่ยวแคน (Khaen Mouth Organ), 93.5: a bamboo mouth organ. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
- `77.7-live` ประกาศของที่ได้คืน 77.7 (Found Things 77.7), 77.7: a voice reads out found things. A gift of a story: on the dial once `sound.radio.given(ids)` has its id
