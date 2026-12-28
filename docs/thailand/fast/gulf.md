# Fast: the places round the Gulf

What each costs an emulated iPhone 14 on the packed page, 28 December, one run each: `tools/dev/gulf/phone-table.cjs`. The page opens 1.5 km away, then
jumps to the gate. Triangles and calls are the largest of twelve frames, shadow maps and mirrors counted in. The seconds are those of a machine without a
graphics card. Card: as the page hands it to WebGL. Limits: 700k triangles, 200 calls, 250 MB on the card, 8 s until all stands.

## Before

| place (@hour) | stands after | all done | triangles | calls | card: buffers + textures + targets | page |
| --- | --- | --- | --- | --- | --- | --- |
| maeklong | 6 s | 27 s | 1448k | 214 | 421 = 126 + 287 + 8 MB | 958 MB |
| hua-hin-night@20 | 11 s | 30 s | 1290k | 214 | 366 = 82 + 276 + 8 MB | 993 MB |
| mahathat-nakhon | 10 s | 35 s | 1068k | 210 | 372 = 90 + 274 + 8 MB | 935 MB |
| sanctuary | 23 s | 26 s | 883k | 132 | 371 = 91 + 272 + 8 MB | 870 MB |
| hua-hin | 9 s | 30 s | 864k | 172 | 365 = 73 + 284 + 8 MB | 883 MB |
| songkhla-old-town | 6 s | 27 s | 798k | 117 | 379 = 85 + 287 + 8 MB | 838 MB |
| samui | 18 s | 27 s | 785k | 104 | 349 = 68 + 273 + 8 MB | 798 MB |
| amphawa@19 | 22 s | 29 s | 782k | 130 | 420 = 135 + 277 + 8 MB | 957 MB |
| floating-market | 27 s | 35 s | 725k | 117 | 418 = 129 + 281 + 8 MB | 964 MB |
| pattaya@20 | 19 s | 25 s | 651k | 109 | 380 = 88 + 283 + 8 MB | 951 MB |
| phraya-nakhon | 22 s | 35 s | 622k | 67 | 344 = 54 + 279 + 11 MB | 755 MB |
| nang-yuan | 2 s | 25 s | 577k | 61 | 341 = 52 + 278 + 11 MB | 767 MB |
| nang-talung | 7 s | 29 s | 565k | 141 | 353 = 70 + 276 + 8 MB | 869 MB |
| thale-noi | 26 s | 29 s | 529k | 59 | 349 = 63 + 278 + 8 MB | 864 MB |
| plai-laem | 6 s | 19 s | 511k | 89 | 355 = 71 + 277 + 8 MB | 768 MB |
| ang-thong | 1 s | 29 s | 511k | 45 | 311 = 44 + 259 + 8 MB | 741 MB |
| samila-mermaid | 8 s | 11 s | 504k | 74 | 328 = 53 + 264 + 11 MB | 1003 MB |
| hin-ta | 13 s | 15 s | 486k | 58 | 320 = 52 + 260 + 8 MB | 813 MB |

Every place is over the limit for the card, and 259 to 287 MB of that are textures, also where a place has hardly any of its own: that is the page, not the place.

## Where the triangles go

- `tools/dev/gulf/frame-split.cjs`: one frame by pass and by thing. Land and sea alone take 150k to 300k wherever these places are.
- `tools/dev/gulf/copies.cjs`: what the place itself draws. A row of copies is drawn whole as soon as any of it is in view. Drawn / of that in view:
  Maeklong 183k / 46k, night market of Hua Hin 142k / 46k, Amphawa 38k / 8k, floating market 13k / 3k.
