# Acting and poses

```js
import {makeHero} from "./hero.js"
const kid = k.place(makeHero({age:"child",name:"Pip",thing:"none"}),"left")
kid.act('hands together begging', .95, seconds)
kid.face({ mood:'begging', look:[.4,-.7], talk:.25, blush:.6 })
```

Feet at origin, facing +Z. Move and turn `group` in the scene. `head` is the local head pivot. Each call to `act` or `pose` sets a complete pose and leaves the expression alone.

**Face** · `face('happy')` or `face({mood, look:[x,y], lid, brow:[left,right], mouth, talk, tear, blush})`. Look ranges from −1 to 1, positive right and down. Each brow accepts a height or [height, slope]. Lid goes from open at 0 to shut at 1. Talk, tear and blush run from 0 to 1. Use `face({})` to reset.

- Moods · neutral, happy, proud, worried, begging, shocked, sad, straining, tired, fake pain, laughing
- Mouth · smile, grin, smirk, flat, o, gasp, teeth, frown, laugh, wail

**Motion** · `act(name, amount = 1, seconds = 0)` returns the pose. Use 0–1 for progress, seconds for breathing. Names accept spaces, hyphens or camelCase.

- Loop in place · walk, run, crawl, wave both arms
- Pose from rest · stand, sit on chair, sit on ground, kneel, push, pull with both arms, hold with one hand, hands together begging, hands behind back, cheer, point, hug, hold finger
- Scrub · lift overhead, arm wrestle (center at .5), fall off chair, lie on ground, throw (release around .6), knock (reverse to withdraw)

**Custom pose** · `const p = kid.act('kneel',1); kid.pose({...p, headRot:[-.3,.2,0]})`. Radians, unscaled actor space. Positive hip lowers the body. Props belong to the scene. Chair seat around .29 × actor.scale, wrestling table top around .60 × actor.scale. Wrist frames are `kid.hands[i].g`.

```js
kid.pose({ hip:0, lean:0, twist:0, tilt:0, headRot:[0,0,0],
  feet:[[-.11,0,0,0],[.11,0,0,0]], // x, z, lift, yaw
  arms:[{to:[-.32,.83,.34], elbow:[-.34,.65,.10],
         dir:[0,1,0], palm:[0,0,1], hand:'open'}, {pocket:true}] })
```

Index 0 is screen left in front view. Optional `knees` uses two XYZ targets, `pitch` two shoe angles. Hand shapes include relaxed, open, fist, point, shoulder, cover, shovel (grip) and phone.
