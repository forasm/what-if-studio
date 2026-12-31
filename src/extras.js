import {makeHero} from './hero.js'
import {cheeks} from './place.js'

// Add live rigs after static geometry is merged. Keep the middle seats free.
function extra(parent,i,outside){
 const actor=makeHero({
   name:'Extra '+(i+1),age:outside?'adult':'teen',thing:'none',
   skin:['#fff','#ac6951','#ffcb92','#fff','#804537'][i%5],
   hair:{style:['bob','swoop','bun','mohawk','pigtails','spiky'][i%6],color:['#2d2040','#632b46','#222334'][i%3]},
   top:{kind:'sweater',color:['#199284','#ffac38','#495ac5','#c73c85'][i%4]}
 },{background:true})
 actor.group.userData.extra=true
 parent.add(actor.group)
 cheeks(actor,outside,!outside)
 return actor
}
export function populate(name,room){
 if(name==='street'){
   const walkers=[-1,1].map((side,i)=>{
     const a=extra(room.hill,i,true)
     a.group.rotation.y=i?Math.PI:0
     return t=>{
       a.group.position.set(side*2.986,.01,side*(7-t%18))
       a.act('walk',(t*1.3+i*.5)%1,t)
     }
   })
   room.walkers=t=>walkers.forEach(fn=>fn(t))
 }
 if(name!=='lunch')return
 for(const side of [-1,1])for(let row=0;row<4;row++)for(const offset of [-1.08,1.08]){
   const i=room.childrenEating.length,a=extra(room,i,false)
   a.group.position.set(side*2.713+offset,.476-.29*a.scale,-1.003+row*1.87)
   a.act('sit on chair',1)
   room.childrenEating.push((t,mode='eat',frozen=t,turn=0)=>{
     const beat=mode==='eat'?t:frozen
     const stare=mode==='stare'?Math.min(1,Math.max(0,(t-turn-.024*(i%3))*4)):0
     a.head.rotation.set((.28+.2*Math.sin(beat*3+i))*(1-stare),-side*(.14+stare*1.04),.04*Math.sin(i+beat))
     a.face(stare>.5?'shocked':'happy')
   })
 }
}

