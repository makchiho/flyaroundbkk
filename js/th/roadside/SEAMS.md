# The roadside: what others can use

Everything along the roads is laid out by rules from the map, the same for every visitor: `rules.js` in a worker, cell by cell, near the eye.

## Stands, shops, pumps (`stalls.js`)
```js
import * as stalls from '../../th/roadside/stalls.js';
stalls.near(x, z, 60)      // scene metres, nearest first
stalls.byKind('pump')      // kinds: the names in stands.js
stalls.isOpen(s)           // by the clock of all players
stalls.buy(s, item)        // pays through eaten() of js/play/hud/todo.js, plays eating or drinking; false: not enough money
play.on('stall', (what, stall, item) => {})   // 'near', 'far', 'buy', 'fuel' (item is the petrol), 'taxi' (item is the ride)
```
A stall is `{ id, kind, sells, name: { th, en }, goods: [{ id, th, en, baht, sort }], x, y, z, yaw, stand, keeper, seats, open }`; `stand`, `keeper` and each of
`seats` are `[x, z, facing]` with facing as `play.me.yaw` (0 north, clockwise). `id` is its place in whole country metres, so it means the same stand to
all players and in saved games. The key "use" already offers the wares of the nearest stand, one after the other (`play.use('order', …)`).
- **drive**: listen to `'fuel'`; the player stands beside the pump, `stall.x, stall.z` is the pump. `item.id` is the sort.
- **missions**: `'buy'` tells what was bought where; `near()` finds the stand somebody talks about.
- **people**: behind each open counter within 70 m stands somebody made with `folk.stall()`.

## Things of one's own (`pile.js`)
```js
import * as pile from '../roadside/pile.js';
pile.set('my key', { kinds: Uint16Array.of(pile.kind('spirit')), rows: Float32Array.of(x, y, z, yaw, 1, 1, 1, 0, 1, 1, 1, 0.5, 0, 0, 0, 0) });
```
Any of the models of `catalog.js` anywhere, for nothing more than its triangles: carts, tables, spirit houses, lamps, flags, signs. Places by hand
are welcome to them. Rows are scene metres and follow a change of frame by themselves. What a person bumps into: `solids.js`, or your own.

`pile.turn('my key', i, 'cartShut')` makes the i-th thing of a set into another kind on the spot; that is how stands close for the night.

## Lamplight on the ground (`glow.js`)
```js
import * as glow from '../roadside/glow.js';
glow.light('my key', Float32Array.of(x, height, z, strength, ground));   // five numbers a lamp, scene metres
glow.drop('my key');
```
A warm pool under each lamp, on slopes too, from dusk on; the 160 nearest within 170 m are drawn, all in one draw call.

## Models (`form.js`)
- `f.hang((x, y, z) => 0..1, () => { ... })`: how loose each corner is; it then moves by `windAt` of `js/shade/wind.js`. Cloth, leaves, wires, signs.
- `M.bush` and `M.crown` make a plain ball or box into dense foliage, for bushes and for trees.

## Roads
- `cables.run(key, points, seed, weight, how)`: `'town'`, `'open'`, `'low'` are the wires of the three sorts of pole here.
- `js/shade/road.js`: a road with flag 128 (no lamps) has no kerb and frays, 8 is laterite, 64 has a green crest; lanes of class 5 and up have holes and patches.
- Where `kept()` of `js/th/pads.js` says no, nothing is put. A place that lays its own streets says so with a pad.

## To look at it
- `node tools/street.mjs out.png "E,N,up,turn,tilt,field"`: a sketch of a real street in seconds. `--kinds "somtam cartGrill"` shows models.
- `node tools/test/roadside.mjs`: lays out real map tiles and checks them.
- `node tools/test/roadpage.mjs`: the whole way from cell to picture without a browser, buying at a stand included.
