// Tea for one. The cup cracks like an egg and a little heart hatches.
import {diveIn} from './camera.js'
import {makeHero} from './hero.js'
import {react,ease} from './react.js'
import * as M from './moves.js'
import * as B from './breaks.js'
import {dome,cup,heart,impact} from './my-props.js'
export function film({k,scene}){
 k.clear()
 const server=makeHero({name:'Rue',age:'adult',hair:'bob',skin:'#fff',top:{kind:'jacket',color:'#1466aa',mark:'stripe'},thing:'none'})
 const guest=makeHero({name:'Bee',age:'teen',hair:'bun',skin:'#e9a37b',top:{kind:'hoodie',color:'#ff9b22'},thing:'none'})
 const lid=dome(),mug=cup(),spark=impact(),surprise=heart()
 scene.add(server.group,guest.group,lid,mug,spark,surprise)
 const floor=.235
 k.room.bench.scale.y=floor/.525
 guest.group.position.set(.62,floor,-.14)
 guest.group.rotation.y=-.45
 const spot=k.onTable('back',-.43,.20)
 lid.position.set(...spot.pos)
 lid.name='Cover'
 mug.position.copy(lid.position)
 mug.scale.setScalar(.58)
 M.stage(server,'grab',lid,{side:spot.side,hand:1,floor})
 const lift=M.grab(server,lid,{hand:1,t0:1.55,dur:1.45})
 const down=M.putDown(server,lid,{hand:1,t0:3.82,dur:1.25,surface:k.top})
 const landing=[-.06,k.top,.83]
 const flight=B.toss(mug,{t0:5.65,dur:.75,to:landing,spin:-Math.PI*2,height:.62})
 const crack=B.smash(mug,{t:6.4,floor:k.top,spread:.26})
 const puff=B.dust(mug,{t:6.4,floor:k.top,radius:.25})
 spark.position.set(...landing)
 const close=(cam,u)=>{
   const zoom=ease(0,.32,u)-ease(2.48,2.94,u)
   cam.position.set(.12,1.98,4.26-zoom*1.02)
   cam.lookAt(-.13,1.51-.055*zoom,.28)
   cam.fov=37
 }
 close.blur=u=>u<.32||(u>2.48&&u<2.94)
 return {people:[server,guest],objects:[mug,lid],
  holds:[{person:server,object:lid,hand:1,radius:.069,y:[.167,.241],from:lift.marks.effort,to:down.marks.touch}],
  shots:[{to:4.45,cam:diveIn({via:[[-2.4,2.8,4.9],[-1.8,1.22,3.3]],eye:[-1.18,1.9,2.92],focus:[-.17,1.39,.14],fov:37,wide:52,dur:1.28}),on:server,other:guest,important:[server,guest]},
         {to:10,cam:close,on:guest,important:[guest,server]}],
  play(t){
   lid.visible=true
   if(t<3.82)lift(t)
   else down(t)
   const dx=-.43*ease(3,3.82,t)
   server.group.position.x+=dx
   lid.position.x+=dx
   flight(t);crack(t);puff(t)
   spark.visible=t>=6.4&&t<6.54
   surprise.visible=t>6.45
   surprise.position.set(-.06,k.top+.1+.51*ease(6.45,7.23,t)+.04*Math.sin(6*t),.83)
   surprise.scale.setScalar(.01+1.74*ease(6.45,6.95,t))
   surprise.rotation.z=.12*Math.sin(5*t)
   const target=t>6.4?surprise:mug
   if(t>=5.65)react(server,t<7.4?'gasp':'proud',t-(t<7.4?5.47:7.4),{to:target})
   if(t<5.65)react(guest,'slowRealize',Math.max(0,t-3),{to:target})
   else if(t<7.42)react(guest,'gasp',t-5.47,{to:target})
   else react(guest,'cheerJump',t-7.42,{to:target})
  }}
}


