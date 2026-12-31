# Ten acting moves

Place the prop first in metres, +Y up. Set up each cue once.

```js
import * as M from './moves.js'
import {makeHero} from './hero.js'
const p = makeHero({age:'adult'})
scene.add(p.group, jar)
const o = { t0: 1.2, dur: 1.5, hand: 1, strength: 1 }
M.stage(p, 'twist', jar, { side: Math.PI / 3, hand: o.hand, floor: 0 })
const m = M.twist(p, jar, o)
const { touch, effort, done } = m.marks
// Each frame, including after a seek
m(t) // absolute seconds
```

Use the matching move name and target in `stage`. `side` is yaw in radians from +Z. Defaults are `t0=0`, `dur=2`, `hand=1` (right in front view, 0 for left), `strength=1`. Pass `face` as a mood, object or callback `(t,u) => overrides`. Set `obj.userData.contact` to the working mesh of a compound prop.

| Call | Where to stand and what to set |
|---|---|
| `M.grab(p,jar,o)` | Offset toward the chosen hand. Leave elbow room. |
| `M.putDown(p,jar,{...o,surface})` | Face the destination. Supply its mesh or top Y. |
| `M.twist(p,jar,{...o,footrest})` | Centre the glass. Set `jar.userData.lid` to the rotating mesh. Use a low brace at strength ≥1.15. |
| `M.push(p,cart,o)` | Face a flat panel with slipping room behind. |
| `M.pull(p,cart,o)` | Face the upright grips in `cart.userData.handles=[left,right]`. |
| `M.point(p,cake,{...o,camera,faces})` | Leave space beside the arm. Pass other actors in `faces`. |
| `M.tap(p,bell,o)` | Stand over an upward-facing button. |
| `M.fall(p,null,o)` | Set the start position. Clear the floor behind. |
| `M.sit(p,seat,{...o,stand:false})` | Back onto the seat. Override top Y with `height`. Use `stand:true` to rise. |
| `M.eat(p,food,o)` | Hold the snack upright, biting end up. |

Build in time order. Sample the active cue. Keep the same hand and scene prop for grab → putDown. Use `chain:false` for cuts. Run `M.check(p,[surface])` after sampling.

## Carry a cover sideways

The complete example is in examples/tea. Its props come from docs/props-example.js, copied into src/my-props.js by `node new_film.mjs Tea --example`. A dome's origin is at its bottom. Stage against its full width. The mesh at `lid.userData.contact` is a straight knob. Only its local radius and Y interval belong in holds.

```js
const spot=k.onTable('back',-.43,.20)
lid.position.set(...spot.pos)
scene.add(server.group,lid)
k.room.bench.scale.y=.235/.525
M.stage(server,'grab',lid,{hand:1,side:spot.side,floor:.235})
const lift=M.grab(server,lid,{hand:1,t0:1.55,dur:1.45})
const down=M.putDown(server,lid,{hand:1,t0:3.82,dur:1.25,surface:k.top})
const holds=[{person:server,object:lid,hand:1,radius:.069,y:[.167,.241],
              from:lift.marks.effort,to:down.marks.touch}]
function play(t){
  if(t<3.82)lift(t)
  else down(t)
  const u=Math.min(1,Math.max(0,(t-3)/.82))
  const dx=-.43*u*u*(3-2*u)
  server.group.position.x+=dx
  lid.position.x+=dx
}
```

The move resets both positions, so always travel after sampling. For release, save `lift(3).world.clone()` and add any travel before starting a drop. Check under the cover for protruding pieces. For a bite, build grab then eat with the same hand. Restore food.visible before sampling and hide it afterwards if needed. Eat leaves 61% in hand. Raise the step for a small child if the bite goes through the plate.

