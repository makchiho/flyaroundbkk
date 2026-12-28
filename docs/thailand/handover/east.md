# The east and the coast beside Bangkok

One hand-built place in each of five provinces that had none: Rayong, Chachoengsao, Samut Sakhon, Sa Kaeo, Prachin Buri.

## Ko Samet (`js/th/ko-samet`), Rayong
- **What:** the rocky point between Hat Sai Kaeo and Ao Hin Khok with the prince who plays his flute and the mermaid who listens, after the poem of
  Sunthon Phu; granite in the surf, white sand, palms, boats, people.
- **To do:** "Play the flute". The people on the sand drop off one by one, and wake up after a while (`flute.js`). The gesture and the two ways of
  sitting are added to the open tables `ACTS` of `js/play/hero/acts.js` and `js/th/folk/acts.js` when somebody comes near; the tune is `cue('flute')`.
- **Sources:** spot, beach and paths: OpenStreetMap ("Mermaid Monument"), Overture; the point between the bays: Wikivoyage. No picture of the
  statues was used: pose, size and colour are our own.
- **Figures:** `figures.js`, bodies of one piece from `kit/flesh.js`, the head from `js/th/samila-mermaid/mermaid.js` (`head`, `sheet`, `facing` are exported now).

## Trying a place out
`tools/dev/houses/at.mjs` puts the player of `play.js` down at a point of any place, in metres of the place.

## Mahachai (`js/th/mahachai`), Samut Sakhon

- **What**: the hall in which the railway ends among counters of fish. Rails, hall, lanes and the market beside it lie where the open map has them (Overture, OpenStreetMap); posts, roof, counters, goods and ticket box are our own idea of such a hall, not a copy.
- **To do**: "Give the cat a fish" (`cats.js`). Five cats come, eat, and go back to where they lay. Each visitor has cats of their own.
- **The train** is the one of `js/th/transit`: `HANDS.mahachai` in `lines.js` stops it with its nose at the red board and leaves station and bed to this place; the timetable's `phase` moved by one second, because the train that comes is the train that goes and the test looked at just that second. `ENDS` in `signal.js` has no buffer stop there any more.
- **Clear roof sheets** are the kit's `cloth`: bright by day, dark by night. `lamp` shines at night, which such sheets do not.
- **Missing**: the ferry over the Tha Chin to Tha Chalom, where the other half of the line begins; transit has no boat there.
- **Sources**: Overture and OpenStreetMap. No photographs were copied. Names of shops and malls near by are left out on purpose.

## The pink Ganesha of Wat Saman Rattanaram (`js/th/saman-ganesha`), Chachoengsao

- **What**: he lies on the west bank of the Bang Pakong, where OpenStreetMap has "Ganesha statues", on a base with thirty-two small images. Measures (16 high, 22 long) as they are commonly given. The map does not say where he looks: west, to the yard, is our reading.
- **Two of the map's houses are left out**: the temple hall before him would have stood in the first view, the small house at his feet inside the base. There is a yard instead. The road between stays.
- **To do**: "Whisper a wish to the mouse" (`wish.js`), at either mouse. The gesture `whisper` is added to `js/play/hero/acts.js` at run time, others may use it.
- **Figures** (`figures.js`): our own, grown with `kit/flesh.js`; `head`, `lotus`, `small`, `mouse` are exported and can be used elsewhere.
- **Sources**: Overture and OpenStreetMap for the ground; that a wish is whispered to the mouse, the 32 forms, lotus and broken tusk: travel reports. No picture was copied.
