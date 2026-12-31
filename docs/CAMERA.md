# Camera | Move to the joke, stop for the face

Build shots once in `src/film.js`. The studio samples each function after you pose the cast. `to` is the cut in film seconds. `delay`, `dur` and `hit` count from the start of that shot. Leave time after arrival for the reaction.

```js
import * as C from './camera.js'
const shots = C.plan([
  {to:1.6, on:dad, cam:C.swing({like:'twoShot',other:gran,dur:.85})},
  {to:2.7, on:gran, cam:C.whipTo(dad,{like:'faceClose',delay:.12})},
  {to:4, on:dad, cam:C.snapStill({like:'faceClose',hit:.29})}
])
```

| Use when | Camera |
|---|---|
| Entering a space or finding a tiny clue | `diveIn({via:[[0,1.2,3],[0,1.2,1.4]],like:'faceClose'})`. Start at the first point. Put two foreground props beside the second. |
| Someone else just heard it | `whipTo(dad,{like:'faceClose'})`. Start on Dad, land on the shot's `on` within .30 s. |
| A flying thing could miss | `chase(cup,{path:fall.at,dur:.34,offset:[0,.09,.62]})`. Cut at release. End the track at contact. |
| The eyes give the secret away | `crashZoom({like:'faceClose',delay:.18})`. Up to .20 s. Use `wide` for starting FOV. |
| A hand, accomplice or hiding place comes into view | `swing({arc:-Math.PI/2,like:'twoShot',other:kid})`. Signed radians. |
| A detail means something else in context | `pullOut(cup,{like:'wide',ratio:.2})`. Start close, end on the group. |
| Someone runs | `follow(kid,{side:1,dur:1})`. For a moving mark, supply `path:t=>[x(t),y,z]` in film seconds. |
| The audience needs to see a change | `snapStill({like:'faceClose',hit:.4})`. Set `shake:0` for a clean hold. |

**Framing.** `like` uses the planted camera preset for this place. Supply `on` and any `other`, `side` or `shoulder`. For an insert give `eye:[x,y,z],focus:[x,y,z],fov:34` instead. Use `important:[]` only for inserts. A track can specify `land` (the target's final XYZ), plus `eye` and `focus` for the composition there. Without a path or landing, stop the subject too. Allow .13 s for the track to settle.

**Clearance.** The lens checks cast heads, `k.safe` or `k.solids`, plus your `solids:[prop]`. Set `flight:true` for the kitchen window. Blocked moves can shorten. Check the view for occlusion. `plan` estimates pacing. Run `node film.mjs check` and `node film.mjs sheet` to measure it.

For the drone entrance, start with `{to:1.8,cam:"flyIn",on:lead,important:[]}`. Use an insert like this when only the hands matter.

```js
const detail=(camera,u,t,{k,scene,shot})=>{
  camera.position.set(.4,1.4,2.1-.3*Math.min(1,u/.25))
  camera.lookAt(0,1,.8)
  camera.fov=36
}
detail.blur=u=>u<.25
const insert={to:3.2,cam:detail,on:lead,important:[]}
```

Supply `important:[lead,friend]` for a two-shot. Keep props inside the frame yourself. The sheet estimates fast motion at 10 Hz from lens travel, rotation and field of view. It ignores shot boundaries and may count a quick zoom. It is a guide, not a score.
