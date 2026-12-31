import {makeHero} from './hero.js'
import {react} from './react.js'
import {crashZoom} from './camera.js'
export const place='kitchen'
const length=4
export function film({k}){
 const cook=k.place(makeHero({name:'Pip',age:'child',skin:'#ffffff',hair:'bob',top:{kind:'hoodie',color:'#008996',mark:'star'},thing:'none'}),'table')
 cook.group.position.x=.54
 const cake=k.room.cake
 cake.position.x=-.22
 const cam=crashZoom({eye:[.38,1.94,2.63],focus:[.02,1.53,.05],fov:39,wide:58,dur:.19})
 return {people:[cook],shots:[
    {to:length*.5,cam:'flyIn',on:cook,important:[]},
    {to:length,cam,on:cook}
 ],play(t){
   const s=4*t/length
   const jump=Math.max(0,1-((s-2.73)/.48)**2)
   k.joke(.70*jump)
   if(s<2.25){
     cook.act('hands together begging',.8,t)
     cook.face({mood:'happy',look:[-.4,.9]})
   }else if(s<3.28)react(cook,'gasp',s-2.25,{to:cake})
   else react(cook,'freeze',s-3.28,{to:cake})
 }}
}

