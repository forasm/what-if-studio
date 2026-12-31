// Times here are seconds from the cut. No integration or last-frame state.
import * as T from 'three'
const V=(...p)=>new T.Vector3(...p), up=V(0,1,0)
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const point=o=>o?.head?o.head.getWorldPosition(V()):o?.isObject3D?o.getWorldPosition(V()):o?.isVector3?o.clone():V(...o)
const visible=o=>o&&o.visible!==false&&(!o.parent||visible(o.parent))
function guard(k,actors,extra,flight){
 const heads=actors.filter(a=>a.head&&visible(a.group)).map(a=>{
   const skull=a.head.children[0]||a.head,r=(skull.geometry?.parameters?.radius??.36)*Math.max(...skull.getWorldScale(V()).toArray())
   return new T.Sphere(point(a),1.32*r+.04)
 })
 const boxes=[...(!k.safe?k.solids||[]:[]),...extra].flatMap(s=>{
   if(s.isBox3)return [s.clone().expandByScalar(.07)]
   const m=s.object||s
   if(!visible(m))return []
   if(!s.box)return [new T.Box3().setFromObject(m).expandByScalar(.07)]
   m.updateWorldMatrix(true,false)
   const inv=m.matrixWorld.clone().invert(),b=new T.Box3(V(...s.box),V(...s.box.slice(3)))
   b.expandByVector(V(.07,.07,.07).divide(m.getWorldScale(V())))
   return [{containsPoint:p=>b.containsPoint(p.clone().applyMatrix4(inv))}]
 })
 return p=>(!k.safe||k.safe(p,flight))&&!heads.some(s=>s.containsPoint(p))&&!boxes.some(b=>b.containsPoint(p))
}
// Keep the landing. Shorten a blocked dolly from the far end and transfer
// the lost change of scale to the lens. Even a seek starts from that landing.
function clearEnd(p,a,ok){
 if(ok(p))return p
 const v=p.clone().sub(a)
 for(const yaw of [0,.25,-.25,.55,-.55,1,-1,1.57,-1.57,2.3,-2.3,Math.PI]){
   const d=v.clone().applyAxisAngle(up,yaw)
   for(const f of [1,.85,1.15,.65,.45,1.5])for(const h of [0,.22,.5,-.25,1]){
     const q=a.clone().addScaledVector(d,f);q.y+=h
     if(ok(q))return q
   }
 }
 throw Error('No clear camera landing. Move the mark or specify eye.')
}
function frame(c,k,shot,o,target){
 const on=o.on||shot.on||(target?.head?target:null),focus=o.focus||shot.focus
 if(!o.eye&&on?.group&&k.shot&&(!target||o.like)){
   k.shot(c,o.like||'faceClose',{...shot,...o,on,from:o.shoulder||shot.from,focus,t:5})
   const p=c.position.clone(),d=c.getWorldDirection(V())
   const subject=focus?point(focus):on.group.localToWorld(V(0,on.hy*on.scale,0))
   return [p,p.clone().addScaledVector(d,Math.max(.1,subject.sub(p).dot(d))),o.fov??c.fov,c.quaternion.clone()]
 }
 const a=point(focus||target||on)
 let offset=o.offset?point(o.offset):null
 if(!o.eye&&!offset){
   if(target?.head){
     // Run on a parallel track, a little ahead of the performer's shoulder.
     offset=V((o.side??1)*2.4,.11,1.22).multiplyScalar(target.scale*target.group.getWorldScale(V()).y)
       .applyQuaternion(target.group.getWorldQuaternion(new T.Quaternion()))
   }else{
     const d=o.range??1
     offset=V(.15,.19,1).multiplyScalar(d)
   }
 }
 return [o.eye?point(o.eye):a.clone().add(offset),a,o.fov??34]
}
function build(kind,o={},target){
 // A plain chase sizes itself to the prop at setup. Explicit camera
 // marks and named kitchen presets take priority.
 if(kind==='chase'&&target?.isObject3D&&!o.like&&!o.eye&&!o.offset){
   target.updateWorldMatrix(true,true)
   const bounds=new T.Box3().setFromObject(target,true)
   if(!bounds.isEmpty()){
     const size=bounds.getSize(V())
     o={range:Math.max(.15,3.1*Math.max(size.y,size.x*.67,size.z)),bias:bounds.getCenter(V()).sub(point(target)),...o}
   }
 }
 const start=o.delay??0, duration={diveIn:.94,whipTo:.27,chase:.6,crashZoom:.2,swing:.86,pullOut:.75,follow:1.3,snapStill:.17}
 const dur=Math.max(.001,Math.min(o.dur??duration[kind],kind==='whipTo'?.3:kind==='crashZoom'?.2:Infinity))
 const track=kind==='chase'||kind==='follow',still=kind==='snapStill'
 const move=(c,u,t,{k,scene,shot={}})=>{
   const cast=new Set(o.actors||shot.actors||[])
   for(const a of [o.on,shot.on,shot.other,target])if(a?.head)cast.add(a)
   scene?.traverseVisible(m=>{if(m.castMember)cast.add(m.castMember)})
   const safe=guard(k,[...cast],o.solids||[],!!o.flight)
   const x=clamp((u-start)/dur),r=smooth((x-.84)/.16)
   const v=track?x:smooth(x/.84)*1.025-.025*r
   const [end,aim,fov,rotation]=frame(c,k,shot,o,target)
   let a=aim.clone(),p=end.clone(),lens=fov,roll=0,route,rail
   const arm=end.clone().sub(aim),distance=arm.length()
   if(track){
     const sample=f=>point(o.path(t-u+start+f*dur))
     const subject=o.path?sample(x):x===1&&o.land?point(o.land):point(target)
     const delta=subject.clone().sub(o.land?point(o.land):aim)
     if(o.bias)delta.add(point(o.bias))
     // A named shot is an exact landing even if the prop and actor diverge.
     if(o.like)delta.multiplyScalar(1-smooth((x-.64)/.36))
     p.add(delta);a.add(delta)
     if(o.path&&!o.like)rail=y=>sample(1-(1-x)*y).sub(subject).add(p)
     else if(o.land||o.like)rail=y=>end.clone().lerp(p,y)
     const kick=Math.sin(Math.PI*clamp((u-start-dur)/.13))
     p.addScaledVector(arm,-.018*kick)
     
   }else if(still){
     const hit=clamp((u-(o.hit??start))/.19)
     const amp=(o.shake??.014)*distance*(1-hit)**3
     p.x+=amp*Math.sin(hit*20);p.y+=amp*1.4*Math.sin(hit*29)
   }else if(kind==='whipTo'){
     a.copy(point(o.from||shot.from)).lerp(aim,v)
     lens+=5*Math.sin(v*Math.PI);roll=-.047*Math.sin(v*Math.PI)
   }else if(kind==='crashZoom'){
     lens+=(Math.min(91,o.wide??fov*2.45)-fov)*(1-v)
     if(o.from)a.copy(point(o.from)).lerp(aim,v)
   }else if(kind==='swing'){
     p.copy(arm).applyAxisAngle(up,(o.arc??Math.PI/2)*(1-v)).add(aim)
   }else if(kind==='pullOut'){
     const detail=point(o.detail||target||aim)
     a.copy(detail).lerp(aim,v+(o.lead??0)*Math.sin(Math.PI*Math.min(v,1)))
     p.copy(o.start?point(o.start):detail.clone().addScaledVector(arm,o.ratio??.22)).lerp(end,v)
     lens+=((o.startFov??26)-fov)*(1-v)
   }else{
     const marks=[...(o.via||[aim.clone().addScaledVector(arm,3.2)]).map(point),end]
     route=new T.CatmullRomCurve3(marks)
     p.copy(route.getPoint(Math.min(1,v)))
     if(v>1)p.addScaledVector(arm,1-v)
     if(o.from)a.copy(point(o.from)).lerp(aim,smooth((x-.12)/.55))
     lens+=((o.wide??64)-fov)*(1-v)
     roll=.048*Math.sin(2*Math.PI*v)
   }
   // Optional lead-in: the lens initially holds a slightly wider frame.
   // This lets an actor lean in before a fast move or impact.
   if(o.pre)lens+=o.pre*(1-smooth(u/(start||dur)))
   if(o.settle){
     const y=1-smooth((u-start-dur)/o.settle)
     lens+=(o.trim??2.4)*y
   }
   const want=p.distanceTo(a),landing=rail?rail(0):track?p:end,base=clearEnd(landing,a,safe)
   if(!base.equals(landing)||track&&!rail)p.copy(base)
   if(!p.equals(base)||!safe(p)){
     // Check the actual curve, not a chord across the centre of an orbit.
     const path=y=>{
       if(rail)return rail(y)
       if(route&&v<=1)return route.getPoint(1-(1-v)*y)
       if(kind==='swing')return arm.clone().applyAxisAngle(up,(o.arc??Math.PI/2)*(1-v)*y).add(aim)
       return base.clone().lerp(p,y)
     }
     const length=route&&v<=1?route.getLength()*(1-v)*route.points.length:kind==='swing'?distance*Math.abs((o.arc??Math.PI/2)*(1-v)):p.distanceTo(base)
     const steps=Math.max(rail&&o.path?32:1,Math.ceil(length/.045))
     for(let i=1;i<=steps;i++)if(!safe(path(i/steps))){
       let lo=(i-1)/steps,hi=i/steps
       for(let j=0;j<9;j++){
         const mid=(lo+hi)/2
         if(safe(path(mid)))lo=mid
         else hi=mid
       }
       p.copy(path(lo));break
     }
   }
   if(!safe(p))p.copy(base)
   const scale=want/Math.max(.01,p.distanceTo(a))
   c.fov=Math.min(105,Math.max(6,2*Math.atan(Math.tan(lens*Math.PI/360)*scale)*180/Math.PI))
   c.position.copy(p);c.up.copy(up);c.lookAt(a);c.rotateZ(roll)
   if(rotation&&x===1&&p.distanceTo(end)<1e-7&&a.distanceTo(aim)<1e-7)c.quaternion.copy(rotation)
   c.updateProjectionMatrix();c.updateMatrixWorld()
   return c
 }
 move.blur=u=>!still&&u>=start&&u<start+dur*(track?1:.84)
 move.fast=still?0:dur*(track?1:.78);move.delay=start
 return move
}
export const diveIn=o=>build('diveIn',o)
export const whipTo=(from,o={})=>build('whipTo',from?.head||from?.isObject3D||from?.isVector3||Array.isArray(from)?{...o,from}:from)
export const chase=(obj,o)=>build('chase',o,obj)
export const crashZoom=o=>build('crashZoom',o)
export const swing=o=>build('swing',o)
export const pullOut=(detail,o={})=>build('pullOut',detail?.isObject3D||detail?.isVector3||Array.isArray(detail)?{...o,detail}:detail)
export const follow=(person,o)=>build('follow',o,person)
export const snapStill=o=>build('snapStill',o)
export function plan(shots){
 let fast=0,calm=0,prev=0
 for(const s of shots){
   const cam=s.cam,d=s.to-prev,f=Math.max(0,Math.min(d-(cam?.delay||0),cam?.fast??({flyIn:1.3,whip:.29}[cam]||0)))
   fast+=f;prev=s.to;calm=f?0:calm+1
   if(calm===3)console.warn('Three calm shots in a row ending at '+s.to+'s')
 }
 if(fast<.15*prev)console.warn('Under 15% fast camera time. Try racing the action to its stop.')
 return shots
}
