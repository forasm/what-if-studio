# Breaks | Let the prop go once

Import `* as B from './breaks.js'`. Make each cue once, after adding its prop to the scene. Use metres and film seconds. Call cues from `play(t)` even on a backward seek. The object origin is the contact point at its base.

```js
// mug is on the table and dad is in the scene
const spot = k.onTable('left', .1)
mug.position.set(...spot.pos)
M.stage(dad,'grab',mug,{side:spot.side,hand:1})
const lift = M.grab(dad,mug,{hand:1,t0:.25,dur:1.4})
const t0 = 1.65
const from = lift(t0).world.clone()
const fall = B.drop(mug,{from,to:spot.pos,t0,dur:.32})
const crack = B.smash(mug,{t:fall.marks.hit,pieces:10,floor:k.top,spread:.14})
function play(t) {
  if (t<t0) lift(t)
  else {
    react(dad,'gasp',t-t0,{to:mug})
    fall(t)
  }
  crack(t) // restores visibility on rewind
}
```

If Dad sidesteps, apply that shift to both the actor and the object before saving the world position. End the hold at release. Time a chase with `C.chase(mug,{path:fall.at,dur:.32,offset:[0,.12,.7]})` in a shot starting at `t0`.

| Cue | Use |
|---|---|
| `drop(o,{from,to,t0,bounce:.35})` | Gravity to XYZ or a destination Y. Bounce is the fraction of vertical speed retained. Default 0. |
| `toss(o,{from,to,t0,dur:.73,spin:6.28})` | Arc to a mark. Spin is total radians about Z or an XYZ triple. Optional `height` adds lift above the straight line at halfway. |
| `smash(o,{t,pieces,floor})` | Hides the original. Inked shards use its material colours. Set `at:[x,y,z]` for a custom impact. Otherwise it uses the preceding flight or the setup position. |
| `topple(o,{t0,over:.46,dir:[1,0,0]})` | Tips around the bottom edge, then rocks back. `over` is seconds to impact. Use limit(angle,t) to clamp rotation. |
| `splash(o,{t,floor,radius:.26,height:.5})` | Sends drops up from `at` and leaves a puddle. Use `color` and `count` to change the liquid. |

For a dry landing use `B.dust(o,{t,floor,radius:.36,count:7})`.

**Sound.** Read `cue.marks.hit` and `.done`. Flights also give `.release` and `.bounces`. Copy those seconds into `sound/fx.js`. Leave room around the first hit.

**Surface.** Use a flat horizontal surface. Keep the scatter radius inside its edge. Shards settle by their lowest vertex. They do not simulate collisions with other props. Use a fresh `badge` mesh for a recognizable central fragment and `fragments:{2:handle}` for a custom piece.
