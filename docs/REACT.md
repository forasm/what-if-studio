# Acting and grips

Use the existing cast, ink lighting and metre scale. Add actors and props to the scene once. Place the actors with `group`, facing +Z. Sample every frame, including after a seek.

```js
import { react, listen } from './react.js'
import { makeProp, makeBench, hold, carry, give } from './hold.js'

react(dad, 'panicWave', secondsSinceCue, { to: kid, strength: 1 })
listen(kid, dad, secondsSinceCue)
```

**Acting.** Time is in seconds. `to` accepts another cast member, an Object3D, world XYZ or gaze [right, down] from −1 to 1. Strength scales motion from 0 to 1.5. Both calls return a cast pose. Call `person.face(...)` afterwards for dialogue, or `person.act('stand',1)` and `person.face({})` to reset.

| Cue | Action |
|---|---|
| gasp / scream / freeze | Hop and pull hands in, throw arms up or stop with wide eyes. A later face() can replace the expression. |
| panicWave / cheerJump | Rapid arm flaps settling by 2.34 s or two happy hops. |
| beg / fakePain | Kneel and plead or clutch the head, peek at .82–1.16 s and resume crying. |
| slowRealize / proud | Eyes dart before the body drops at .78 s, or hands on hips and smirk. |
| laughDown / strain | Rock, then fall sideways from .43 to 1.03 s, or brace and shake. |
| guilty / quietSad / holdBack | Avoid a gaze, droop or try to hold in tears. |
| tiredYawn / whisper | Cover an open mouth or lean in to talk. |
| suspicious / hiccup | Look under, knock twice and lick, or jump and settle within half a second. |
| hugFinger | Squeeze with both arms and close the eyes. |


**Grips.** Create `const obj = makeProp(kind)` and `scene.add(obj)`. After acting, call `carry(person,obj)` to place it and solve the wrists. Use `hold(person,obj)` for an already staged prop. Options include `hand:0` (screen left), `1` or `'both'`, and `reach:0…1`. Carry also accepts `pos:[x,y,z]` in unscaled actor units and `rot:[x,y,z]` in radians. Props keep their own size.

- `spoon` uses a fist, or pass `{mode:'pinch'}`. `bumper` takes both hands, or pass `{hand:1}`. `finger` goes with the smaller actor’s hugFinger.
- `cake`, `bowl`, `chair`, `rock`, `bus` use both hands. The last two rest on flat palms. `door`, `phone`, `bag` default to one arm.
- For custom geometry, pass `{kind}` with the same local origin, or `{anchors:[left,right]}`. Each entry is `{p,axis,r,dir,mode:'grip'}` for a shaft or `{p,dir,palm,mode:'flat'}` for a surface. Vectors are prop-local triples. Use perpendicular finger and shaft directions. For a fresh cast pose, pass it as `pose`.

**Transfer.** Give owns both performances. Set it up once, then call the returned function with absolute seconds. Stage the giver on the left, yaw +0.366. Use the same spoon object for both.

```js
const spoon = makeProp('spoon')
spoon.bench = makeBench()                  // optional, local to receiver's feet
scene.add(spoon)
receiver.group.add(spoon.bench)
spoon.bench.scale.setScalar(receiver.scale)
const pass = give(giver, receiver, spoon, 0, 2.76)
pass(sceneSeconds)                         // each frame, no extra react call
```

Both hold from 31.7% to 40.3%. Weight arrives at 47%. For a heavy take set `spoon.userData.heavy=true` before give().

