# Sound effects

In `sound/fx.js` import named functions from `'../sfx.mjs'`. All positions and lengths are seconds. Frequency is Hz. Gain is linear, usually 0.1 to 0.7. Pan ranges from −1 left to +1 right. The mixer adds small room reflections, soft-limits peaks and fades the last 25 ms.

```js
import {whoosh,wood,voice,save} from '../sfx.mjs'
whoosh(.08,.6,.24)
wood(1.3,.8,-.25)
voice(1.44,300,.18,.2,1.5)
save(4)
```

| Function | Purpose |
|---|---|
| `tone(at,d,f,g,pan=0,k=6,end=f,vib=0)` | Decaying tone, larger k fades faster. End frequency and vibrato depth in Hz. |
| `rub(at,d,lo,hi,g,p=0)`, `burst(at,d,lo,hi,g,p=0,k=7)` | Filtered noise, swelling or impulsive. Give lower and upper Hz. |
| `wood(at,g=1,p=0)`, `step(at,g=.35,p=0)` | Table hit or lighter footstep. |
| `cap(at,g=1,p=.24)`, `tick(at,g=.3)` | Metallic clicks. |
| `squeak(at,d,f,g)`, `crunch(at,g=.7,p=0)` | Strain or bite. |
| `whoosh(at,d=.5,g=.4,p=0)`, `pop(at,g=.5)` | Fast motion or release. |
| `ding(at,g=.3,f=1320,p=0)` | Bright ring. |
| `voice(at,f=300,d=.18,g=.2,up=1.2,p=0)` | Wordless grunt. Final pitch is f times up. |
| `smash(at,g=.8,p=0)`, `boom(at,g=1)` | Shards or a low impact. |
| `silence(a,b)` | Erase earlier cues between a and b. |
| `save(seconds)` | Write sound/fx.wav, stereo 16-bit PCM at 48 kHz. Call last. |

Run `node sound/fx.js` to audition just the mix. For the final film, hit the first frame of contact and leave a short gap before the reaction. Copy exact times from move or break marks.
