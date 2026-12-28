# Where the map sets one down in the 77 provinces

Seen on 28 December 2026 at 10:00, all 77 by the way the map itself takes (`play.jump` on foot, cold), looking ahead. The rule: one stands on a pavement and looks along a
street with shops and people, or before the thing the province is famous for; never into a wall, a yard or a meadow. "Set to" is what `FIRST` in js/play/hud/arrive.js says: the id of
a famous place (js/play/hud/thailand.js) or a point in country metres. A point without a bearing was found by `node tools/dev/eyes/street.mjs` (streets with shops near the middle of the
town); js/play/spot.js then takes the best few steps of that street, on either pavement, and the way with more house fronts. It looks at what stands at that moment, so a second visit
can begin some metres further on.

| Province | The line on the map | Set to | What one sees |
| --- | --- | --- | --- |
| Bangkok | River, canals, ten thousand restaurants. | `yaowarat` | Yaowarat among the people |
| Samut Prakan | Where the river meets the sea. | its own pin | fair: a mouth of a lane with workshops, nobody in it |
| Nonthaburi | Durian orchards and the potters of Ko Kret. | E -1903, N 13531 | fair: a street of houses, few shops |
| Pathum Thani | Lotus ponds and boat noodles. | E -2042, N 28696 | good: a street with shops |
| Phra Nakhon Si Ayutthaya | Capital for four centuries, now brick and grass. | `wat-mahathat` | the place itself, whole before one |
| Ang Thong | Big Buddhas and drum makers. | E -9323, N 93712 | good: a street with shops |
| Lop Buri | Monkeys on the ruins, sunflowers in winter. | `lopburi` | the place itself, whole before one |
| Sing Buri | Fish from the Chao Phraya, grilled whole. | E -14027, N 127695 | good: a street with shops |
| Chai Nat | A great dam and straw birds. | its own pin | good: a street with shops |
| Saraburi | Limestone, waterfalls and curry puffs. | E 39898, N 87303 | good: main road, a lawn on one side |
| Chon Buri | Beaches, oysters and buffalo races. | E 50016, N -44120 | good: a street with shops |
| Rayong | Fruit in June, Ko Samet all year. | E 82087, N -117228 | good: a street with shops |
| Chanthaburi | Gems, durian and an old street by the river. | `chanthaboon` | fair: the lane behind the river, a house on posts beside one |
| Trat | The last islands before Cambodia. | its own pin | fair: wide and quiet |
| Chachoengsao | Mango country on the Bang Pakong. | E 59415, N -5569 | good: a street with shops |
| Prachin Buri | White water in the rains. | E 90259, N 33160 | good: a street with shops |
| Nakhon Nayok | Waterfalls an hour from Bangkok. | E 73188, N 51513 | good: a street with shops |
| Sa Kaeo | Border markets and sandstone temples. | E 166271, N 10514 | fair: a lawn on one side |
| Nakhon Ratchasima | Gate to Isan: Khao Yai and Phimai. | `phimai` | Phimai |
| Buri Ram | A temple on a volcano, football below it. | `phanom-rung` | Phanom Rung |
| Surin | Elephants and silk. | E 317367, N 130613 | fair: under a house on posts, the main road beside it |
| Si Sa Ket | Durian from volcanic soil. | E 406949, N 157876 | good: a street with shops |
| Ubon Ratchathani | First sunrise of the country, candles in July. | E 465163, N 172005 | good: a street with shops |
| Yasothon | Rockets shot at the sky for rain. | E 386057, N 232794 | good: a street with shops |
| Chaiyaphum | Fields of Siam tulips. | E 159156, N 230207 | good: a street with shops |
| Amnat Charoen | Rice, silk and forest monks. | E 437604, N 241125 | good: a street with shops |
| Bueng Kan | Three rocks shaped like whales. | E 326617, N 517109 | good: a street with shops |
| Nong Bua Lam Phu | Shells older than the hills. | its own pin | good: a street with shops |
| Khon Kaen | Dinosaurs, universities and grilled chicken. | E 243669, N 301200 | good: a street with shops |
| Udon Thani | A lake that turns red with lotus. | `red-lotus` | the place itself, whole before one |
| Loei | Cold nights, a flat-topped mountain, ghosts with masks. | `dan-sai` | the place itself, whole before one |
| Nong Khai | Fireballs over the Mekong. | E 232167, N 461549 | good: a street with shops |
| Maha Sarakham | The navel of Isan. | E 293566, N 274779 | good: shops on one side, a market roof on the other |
| Roi Et | A tower shaped like a flute. | E 331897, N 261111 | good: shops along the main road |
| Kalasin | Dinosaur bones and praewa silk. | E 316516, N 303015 | good: a street with shops |
| Sakon Nakhon | Indigo and castles of wax. | E 380151, N 384823 | good: a street with shops |
| Nakhon Phanom | Cycling along the Mekong. | E 450054, N 412855 | good: a street with shops |
| Mukdahan | A bridge to Laos and a market below it. | E 444795, N 317323 | good: a street with shops |
| Chiang Mai | Old walls, new coffee, mountains all round. | `tha-phae` | Tha Phae gate |
| Lamphun | Longan and a golden chedi. | E -164631, N 533762 | good: a street with shops |
| Lampang | Horse carriages and rooster bowls. | its own pin | fair: a crossing with stalls |
| Uttaradit | Langsat orchards on the Nan river. | E -49999, N 430301 | good: a street with shops |
| Phrae | Teak houses and indigo shirts. | its own pin | before the old teak house |
| Nan | Whispering murals at the end of the road. | `wat-phumin` | the place itself, whole before one |
| Phayao | Sunset over a lake with a temple under it. | `kwan-phayao` | the place itself, whole before one |
| Chiang Rai | White temple, blue temple, black house. | `white-temple` | the place itself, whole before one |
| Mae Hong Son | 1864 bends and sea of mist. | E -273948, N 614186, yaw 268 | at the lake, the temples before one |
| Nakhon Sawan | Two rivers become the Chao Phraya. | E -43765, N 216272 | good: a street with shops |
| Uthai Thani | Raft houses and quiet mornings. | `sakae-krang` | the place itself, whole before one |
| Kamphaeng Phet | Walls of diamond and sweet bananas. | `kamphaeng` | the place itself, whole before one |
| Tak | Forest roads to the biggest waterfall. | E -152250, N 345734 | fair: shops on one side, bare ground on the other |
| Sukhothai | The dawn of happiness, and lotus ponds. | `sukhothai` | the place itself, whole before one |
| Phitsanulok | Flying morning glory. | its own pin | good: beside a market |
| Phichit | A crocodile called Chalawan. | its own pin | good: a street with shops |
| Phetchabun | Cabbages above the clouds. | E 63732, N 296692 | good: a street with shops |
| Ratchaburi | Dragon jars and floating markets. | E -77214, N -23234 | good: a street with shops |
| Kanchanaburi | A bridge, a railway, emerald water. | `kwai` | the place itself, whole before one |
| Suphan Buri | A hundred-year-old market and country songs. | its own pin | good: shops of a lane |
| Nakhon Pathom | The tallest chedi, and sweet pomelo. | `pathom-chedi` | before the great chedi |
| Samut Sakhon | Fishing boats and a train through the harbour. | E -26633, N -21527 | good: a street with shops |
| Samut Songkhram | A market that folds up for the train. | `maeklong` | the place itself, whole before one |
| Phetchaburi | Palm sugar and a hill of temples. | E -62932, N -71063 | good: a street with shops |
| Prachuap Khiri Khan | Three bays in a row, the country at its narrowest. | E -79589, N -214777 | fair: a street of houses, no shops |
| Nakhon Si Thammarat | Shadow puppets and a great relic. | `wat-mahathat-nst` | the place itself, whole before one |
| Krabi | Cliffs that stand in the sea. | `railay` | the place itself, whole before one |
| Phangnga | A bay full of stone towers. | `samet-nangshe` | the place itself, whole before one |
| Phuket | Beaches, tin barons’ houses, sunset at the cape. | `phuket-town` | the place itself, whole before one |
| Surat Thani | Samui, Pha-ngan, Tao, and rambutan. | E -129989, N -509704 | good: a street with shops |
| Ranong | Hot springs and four hundred days of rain. | E -207896, N -419516 | good: a street with shops |
| Chumphon | Coffee, coral and the road south. | E -145688, N -359571 | good: a street with shops |
| Songkhla | A golden mermaid between lake and sea. | `samila` | the place itself, whole before one |
| Satun | Fossils half a billion years old, Ko Lipe. | `ko-lipe` | the place itself, whole before one |
| Trang | Roast pork for breakfast. | its own pin | good: a street with shops |
| Phatthalung | Water buffalo swimming in the lake. | its own pin | before the shadow theatre |
| Pattani | Painted boats and an old mosque. | E 83674, N -760346 | good: shops at a crossing |
| Yala | Streets laid out like a wheel, mist at Betong. | E 87276, N -797244 | good: a street with shops |
| Narathiwat | Peat forest and songbirds. | E 146946, N -808256 | good: a street with shops |

## Famous places

Seen in the same way. Set right (`SPOTS` in the same file): Ko Samet (Wong Duean), Ko Chang (White Sand Beach), Ko Kut (Khlong Chao), Ko Lan (Tawaen), Cha-am (on the sand), Phu Thap Boek (its pin now lies at js/th/cabbage-hill).

Not to be mended by another point, because what they are famous for has not been made: **Thi Lo Su** and **Haew Narok** have no falling water, only the river; **Aiyerweng, Betong** has no glass
walkway and no mist, one stands on a forest road; at the **Pa Sak dam** there is a lake but no dam, one stands at a field.
