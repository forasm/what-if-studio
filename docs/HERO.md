# Make a hero

Use the studio scene and lights with Three.js and a browser canvas. Feet start at the origin, facing +Z.

```js
import {makeHero, randomHero, describe, registerThing} from './hero.js'
const me = makeHero({
  age:'teen', body:'tall and thin', skin:'#c98b62',
  hair:{style:'curls',color:'#5b2a18'},
  top:{kind:'hoodie',color:'#ff8a3c',mark:'stripe'},
  bottom:{kind:'shorts',color:'#2f3a66'}, shoes:'#fff',
  thing:'cactus on the head', face:{eyes:'sleepy',brows:'thick',freckles:true}
})
k.place(me,'left')
const saved = JSON.stringify(describe(me))
const same = makeHero(JSON.parse(saved))
const friend = randomHero('kitchen-07')
```

Every field is optional. Hair, top, bottom and face also accept just the style, kind or eyes string. Use CSS colours for skin, hair, top, bottom and shoes.

| Field | Choices |
|---|---|
| age | small child, child, teen, adult, grandparent or years |
| body | tall and thin, short and round, average, athletic, pear, broad |
| hair.style | bald, bun, braids, afro, long, spiky, headscarf, curls, bob, mohawk, pigtails, swoop |
| top.kind | hoodie, tee, cardigan, sailor, sweater, jacket, tunic, overalls |
| top.mark | none, stripe, star, heart, dots, bolt |
| bottom.kind | trousers, shorts, skirt, leggings, joggers |
| face.eyes | bright, sleepy, button, sharp, round |
| face.brows | soft, thick, straight, arched |
| face.freckles, face.glasses, face.beard | true or false |
| thing | cactus, fried egg, traffic cone, rain cloud, fishbowl, windmill, cherries, rocket, bunny ears, magnet, sprout, rubber duck, lightning, teapot, key or none |

Call `me.act('walk', phase, t)` and `me.face('proud')`, or use REACT.md. Use MOVES.md for contact. Stage with props scaled to `me.scale` and allow extra clearance above hair. Call `me.tick(t)` after manual poses to animate the headpiece. Include the hero in the film's people list.

For your own thing, register the same name before making or restoring the hero in every film. The pivot sits on the hair. Build upwards in units where the head radius is 0.36. The mount fits the initial mesh. Return an optional function of absolute seconds and keep its motion above the hair.

```js
import {inked,cel} from './ink.js'
registerThing('gem',(pivot,T)=>{
  const gem=inked(new T.OctahedronGeometry(.14),cel('#24cedf'),.009)
  pivot.add(gem)
  gem.position.y=.125
  return t=>{ gem.rotation.y=2*t }
})
```

Base scales in age order are 0.53, 0.70, 0.93, 1.05 and 0.94. Multiply by 1.17 for tall and thin, 0.86 for short and round, 1.06 for athletic, 0.96 for pear or 1.09 for broad. Give every lead a name. Lift the camera target about 0.2 m for a tall headpiece and frame wider. The stock fish is decorative. Use registerThing for an acting one.

To transfer a hat, sample the release pose once and save `me.headpiece.matrixWorld.clone()` after `me.group.updateMatrixWorld(true)`. Clone the headpiece into the scene and decompose that matrix into its position, quaternion and scale. Capture the new wearer’s mount the same way at landing. Each frame restore the original before release, show only the flying copy during travel and only the receiving mount afterwards. Account for hair and scale. Set visibility on every seek.
