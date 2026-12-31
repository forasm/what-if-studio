// Studio entry. A story only needs to export film() and, optionally, place.
import * as T from 'three'
import {buildPlace,cheeks} from './place.js'
import {makeCatcher} from './catcher.js'
import * as story from './film.js'

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(innerWidth,innerHeight)
document.body.prepend(renderer.domElement)

async function reel(name,index){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,innerWidth/innerHeight,.016,94)
 const k=await buildPlace(scene,renderer,name)
 const f=await story.film({T,scene,camera,renderer,k,index})
 const shots=f.shots
 if(!shots.length||shots.some((s,i)=>!Number.isFinite(s.to)||s.to<=(shots[i-1]?.to??0)))throw Error('Give every shot a later end time in seconds.')
 f.people.forEach((a,i)=>{
   a.group.name||='Actor '+(i+1)
   cheeks(a,k.name==='street'||k.name==='garden',k.name==='lunch')
 })
 const at=t=>shots.find(s=>t<s.to)??shots.at(-1)
 const start=s=>shots[shots.indexOf(s)-1]?.to??0
 const check=makeCatcher({
   THREE:T,scene,camera,renderer,exposures:samples,floor:k.ground,people:f.people,
   solids:[...k.solids,...(f.solids??[])],objects:f.objects??[],holds:f.holds??[],points:f.points??[],
   cuts:shots.slice(0,-1).map(s=>s.to),
   important:t=>at(t).important??(at(t).cam==='handsClose'?[]:[at(t).on].filter(Boolean))
 })
 function samples(t){
   const s=at(t),u=t-start(s)
   return s.cam?.blur?.(u)||(s.cam==='flyIn'&&u<1.3)||(s.cam==='whip'&&u<.6)?8:1
 }
 function render(t){
   const s=at(t),u=t-start(s)
   k.tick(t)
   f.play(t,u,s)
   f.people.forEach(a=>a.tick?.(t))
   if(typeof s.cam==='function')s.cam(camera,u,t,{k,scene,shot:s})
   else k.shot(camera,s.cam,{...s,t:u})
   camera.updateProjectionMatrix()
   renderer.render(scene,camera)
   globalThis.__view={shot:index+"/"+shots.indexOf(s),eye:camera.position.toArray(),rotation:camera.quaternion.toArray(),fov:camera.fov}
 }
 return {render,samples,check,duration:shots.at(-1).to}
}

async function init(){
 // Separate scenes keep lights, shadow maps and catcher history local to each set.
 const names=[].concat(Reflect.get(story,'place')??'kitchen'),parts=[]
 let end=0
 for(const [i,name] of names.entries()){
   const part=await reel(name,i)
   part.start=end
   end+=part.duration
   part.end=end
   parts.push(part)
 }
 const at=t=>parts.find(p=>t<p.end-1e-8)??parts.at(-1)
 globalThis.__sub=t=>{const p=at(t);return p.samples(Math.max(0,t-p.start))}
 globalThis.__to=t=>{const p=at(t);p.render(Math.max(0,t-p.start))}
 globalThis.__check=t=>{const p=at(t);return p.check.at(Math.max(0,t-p.start))}
 globalThis.__duration=end
 __to(0)
 document.body.classList.add('on')
}
init().catch(e=>{globalThis.__failure=e.stack||String(e);console.error(__failure)})
