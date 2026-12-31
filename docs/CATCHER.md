# Camera checks

Call after posing, positioning and rendering each frame. Use increasing seconds. A seek backwards starts a fresh history. Screen coordinates are fractions from top left. Side 0 is screen left in a front view.

```js
import {makeCatcher} from './catcher.js'
const check=makeCatcher({THREE,scene,camera,renderer,people:[kid,dad],
  solids:[table], objects:[lid], cuts:[1.6,2.4],
  important:t=>t<1.6?[kid]:[kid,dad],
  holds:[{person:kid,hand:1,object:jar,from:2.1,to:4}]})
globalThis.__check=t=>check.at(t)
```

The optional renderer enables an offscreen ID buffer at 288 rows with depth testing, ignoring ink hulls. Without it, projected landmarks and sight rays approximate visibility. Provide the shot's leads for edge and size checks, or [] for a detail shot. Declare editorial cuts when possible. Otherwise large camera changes imply cuts. Pass loose moving props as objects. Call reset() after changing takes and dispose() to free the ID pass.

- A solid is an Object3D or `{object,box:[xmin,ymin,zmin,xmax,ymax,zmax]}` in object coordinates. Split hollow furniture into pieces. The grip test compares hand vertices to local bounds. For jars use radius and y:[bottom,top]. Use grip:'rim' for edge purchase, grip:'shaft' for a closed fist around a handle.
- Declare takeFrom on a hold for a transfer. This compares matching direct children of the source before and after pickup, across cuts. Supply matches(child) if geometry structure is ambiguous.
- Optional points:[{person,hand,object}] compares an extended index axis to a named target. exposures(t) supplies the count of temporal samples for the project's 30 fps half-frame shutter. The estimate uses inter-frame screen speed.
- Cast tube paths give the bent lengths including the sleeve cap. Arms are compared with each person's neutral shoulder-to-wrist path, legs with neutral stance. Arms also need visible screen length and either straightening or extreme stretch. Override limits.arm (1.58×), limits.leg (1.33×) or limits.minFace (.105 of frame height).
- Jumps use actor roots and declared objects. The 2.5 s hold test uses landmarks and, with renderer, a 128 × 72 comparison of the rendered canvas. Tiny movements may be ignored. The checker assumes a horizontal floor and cannot distinguish intentional pauses from dead shots.

## Using the report

The runner already builds the checker. Return people, objects, solids, holds and points alongside shots and play. Use unique actor names. Run `node film.mjs check`. Coordinates in pics/check.txt run from (0,0) at top left to (1,1) at bottom right. Revisit the exact time with `node film.mjs look 1.2`. Fast motion can trigger a jump warning. A clear report can still miss a cropped prop, a hidden gag, bad shadows or a duplicate object. Check the encoded film too.
