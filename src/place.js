import * as T from 'three'
import {inkU} from './ink.js'
import {kitchenSet} from './kitchen.js'
import {locationSet} from './locations.js'

const V=(...p)=>new T.Vector3(...p), clamp=x=>Math.min(1,Math.max(0,x))
export const mark=(x,z,yaw,y=0,seat=0)=>({pos:[x,y,z],yaw,seat,dir:[Math.sin(yaw),0,Math.cos(yaw)]})
export const shots=['flyIn','lowHero','faceClose','handsClose','twoShot','overShoulder','wide','whip']


export const kitchen=(scene,renderer)=>buildPlace(scene,renderer,'kitchen')
export async function buildPlace(scene,renderer,name='kitchen'){
 if(name==='town')name='street'
 const cfg=name==='kitchen'?await kitchenSet(scene):await locationSet(scene,name)
 const {room,spots,solids,chairs,ground=()=>0,flight,inside,tilt=0,surfaces}=cfg
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.NoToneMapping
 const height=renderer.domElement.height
 inkU.resH.value=height;inkU.minPx.value=height/820
 const company=new Set()
 function actorsInRoom(){
   const actors=new Set()
   scene.traverseVisible(o=>{if(o.castMember&&!o.userData.extra)actors.add(o.castMember)})
   for(const a of company)if(a.group.parent===scene&&a.group.visible)actors.add(a)
   return [...actors]
 }
 function place(a,key){
   const m=spots[key];if(!m)throw Error('Unknown '+name+' mark '+key)
   if(!a.group.parent)scene.add(a.group)
   company.add(a);a.group.position.set(...m.pos);a.group.rotation.set(tilt,m.yaw,0)
   if(m.seat){
     const c=chairs[+(key==='eastSeat')]
     c.scale.y=m.seat*a.scale/.525
     a.act('sit on chair',1)
   }
   return a
 }

 function surface(key='table',x=0,z=0){
   if(key==='ground')return {pos:[x,ground(x,z),z],side:0}
   const spec=surfaces[key]
   if(!spec)throw Error('Unknown '+name+' surface '+key)
   const [cx,y,cz,width,depth,side=0,parent=room]=spec
   const p=parent.localToWorld(V(cx+x,y,cz+z))
   return {pos:p.toArray(),side,width,depth}
 }
 function onTable(edge='front',along=0,inset=.13){
   const {width:w,depth:d}=surface()
   const v={front:[along,d/2-inset,Math.PI],back:[along,inset-d/2,0],
     left:[inset-w/2,along,Math.PI/2],right:[w/2-inset,along,-Math.PI/2]}[edge]
   if(!v)throw Error('Unknown table edge '+edge)
   return {pos:surface('table',v[0],v[1]).pos,side:v[2]}
 }
 const safe=(p,flying=false)=>{
   if(Array.isArray(p))p=V(...p)
   if(!inside(p,flying))return false
   for(const {object,box} of solids){
     let o=object;while(o?.visible)o=o.parent
     if(o)continue
     const q=object.worldToLocal(p.clone())
     if(q.x>box[0]-.07&&q.x<box[3]+.07&&q.y>box[1]-.07&&q.y<box[4]+.07&&q.z>box[2]-.07&&q.z<box[5]+.07)return false
   }
   return true
 }
 // Use the planted mark, not the animated neck. A gasp should move in the frame.
 function anchor(a,y=a.hy){return a.group.localToWorld(V(0,y*a.scale,0))}
 function shot(camera,name,{on,t=0,other,from,focus,side,actors=actorsInRoom()}={}){
   if(!shots.includes(name)||!on)throw Error('Expected shot name and on: cast member')
   if(Array.isArray(on)){actors=on;other??=on[1];on=on[0]}
   if(!actors.includes(on))actors=[on,...actors]
   const others=actors.filter(a=>a!==on&&a.group.visible)
   other??=others[0];from??=other
   const R=on.scale*on.head.children[0].geometry.parameters.radius
   const yaw=new T.Euler().setFromQuaternion(on.group.getWorldQuaternion(new T.Quaternion()),'YXZ').y
   const dir=a=>V(Math.sin(a),0,Math.cos(a)),head=anchor(on)
   const point=focus?.isVector3?focus:focus?.isObject3D?focus.getWorldPosition(V()):focus?V(...focus):null
   let aim=head.clone(),angle=yaw+(side??-1)*.43,d=R*4.4,dy=.18*R,fov=34,roll=0,cam
   const u=clamp(t/5)
   switch(name){
     case 'flyIn':angle=yaw+(flight?(side??1)*.27:.77);d=flight?2.22+R*1.6:2.7;dy=.41;aim.y-=.176;fov=37
       if(flight&&other){
         aim.lerp(anchor(other),.5);angle=yaw*.25
         d=Math.max(3.23,head.distanceTo(anchor(other))*1.63)
       }
       break
     case 'lowHero':angle=yaw+(side??-1)*(flight?.71:.93);d=R*4.38;dy=-R*.42;aim.y+=R*.08;roll=-.053;fov=48;break
     case 'faceClose':angle=yaw+(side??1)*.48;d=R*(5.31-.36*u);aim.addScaledVector(dir(angle+Math.PI/2),-R*.32);aim.y-=R*.16;dy=R*.53;roll=.024;fov=34;break
     case 'handsClose':aim=anchor(on,.85).addScaledVector(dir(yaw),.41*on.scale);angle=yaw+(side??1)*.63;dy=R*1.22;d=R*3.36;roll=.058;fov=32;break
     case 'twoShot':case 'wide':{
       const group=name==='wide'?[on,...others]:other?[on,other]:[on]
       const b=new T.Box3()
       for(const a of group){
         const r=a.scale*a.head.children[0].geometry.parameters.radius
         b.expandByPoint(anchor(a).add(V(r*1.7,r*1.45,r)))
         b.expandByPoint(anchor(a,name==='wide'?.03:.81).sub(V(r*1.7,0,r)))
       }
       aim=b.getCenter(V());const ext=b.getSize(V())
       const line=other?anchor(other).sub(head):null
       angle=line?Math.atan2(-line.z,line.x):yaw
       if(Math.cos(angle-yaw)<0)angle+=Math.PI
       angle+=(side??1)*(name==='wide'?.225:.24)
       fov=name==='wide'?39:34
       d=(flight?.61:.55)*Math.max(ext.x/camera.aspect,ext.y,Math.hypot(ext.x,ext.z)/camera.aspect)/Math.tan(fov*Math.PI/360)
       dy=name==='wide'?.76:.28;aim.y+=name==='wide'?.075:.02
       break
     }
     case 'overShoulder':{
       if(!from){
         angle=yaw+(side??1)*.73;d=R*6.7;dy=R*.62;aim.y-=R*.5
       }else{
         const back=anchor(from),v=back.clone().sub(head);v.y=0;v.normalize()
         const r=from.scale*from.head.children[0].geometry.parameters.radius
         if(flight)side??=Math.sign(v.z*Math.sin(yaw)-v.x*Math.cos(yaw))||1
         cam=back.addScaledVector(v,2.88*r).addScaledVector(V(v.z,0,-v.x),(side??1)*3.24*r)
         cam.y+=.34*r;aim.y-=R*.15;aim.addScaledVector(V(v.z,0,-v.x),-(side??1)*R*.42);fov=35
       }
       break
     }
     case 'whip':angle=yaw+(side??1)*.48;d=Math.max(1.62,R*5);dy=.24;aim.y+=.064;fov=30;break
   }
   if(point)aim.copy(point)
   const offset=a=>dir(a).multiplyScalar(d).add(V(0,dy,0))
   // Keep the sightline in the dining aisle, clear of the two banks of diners.
   if(room.name==='lunch'&&Math.abs(aim.x)<1.6){
     angle=T.MathUtils.clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-.36,.36)
     if(Math.abs(aim.x)>.95)angle=-Math.sign(aim.x)*.6
   }
   cam??=aim.clone().add(offset(angle))
   if(room.name==='lunch'){
     cam.x=T.MathUtils.clamp(cam.x,-.88,.88)
     if(name==='overShoulder'&&from){
       cam.z=Math.max(cam.z,anchor(from).z+1.25)
       cam.y=anchor(from).y+.22
     }
   }
   const heads=actors.map(a=>({p:anchor(a),r:a.scale*a.head.children[0].geometry.parameters.radius*1.34+.04}))
   const clearLens=p=>safe(p)&&heads.every(h=>p.distanceTo(h.p)>h.r)
   if(!clearLens(cam)){
     // Prefer a small lift over the tabletop, then swing around the lead.
     let best=Infinity,pick
     for(const a of [0,.22,-.22,.47,-.47,.87,-.87,1.26,-1.26,1.9,-1.9,Math.PI])
       for(const f of [1,.89,.72,.58,.43])for(const h of [0,.23,.5,.96]){
         const p=aim.clone().addScaledVector(offset(angle+a),f);p.y+=h
         const cost=p.distanceTo(cam)+Math.abs(a)*.25
         if(cost<best&&Math.abs(Math.sin(angle+a-yaw))>.12&&clearLens(p)){pick=p;best=cost}
       }
     if(!pick)throw Error('No camera clearance at '+name)
     fov=2*Math.atan(Math.tan(fov*Math.PI/360)*cam.distanceTo(aim)/pick.distanceTo(aim))*180/Math.PI
     cam=pick
   }
   if(name==='flyIn'&&flight&&t<1.42){
     const p=clamp(t/1.42),q=flight(p),v=T.MathUtils.smoothstep(p,.59,1)
     cam=V(...q.pos).lerp(cam,v)
     const settle=T.MathUtils.smoothstep(p,room.name==='hallway'?.33:.48,.93)
     aim=V(...q.look).lerp(aim,settle)
     fov+=(q.fov-fov)*(1-v);roll=q.roll*(1-v)
   }else if(name==='flyIn'&&t<1.42){
     const f=clamp(t/1.42),v=1-(1-f)**1.38
     const way=[V(2.18,1.54,-8.82),V(2.13,1.82,-4.92),V(2.14,2.04,-2.56),V(2.59,2,-.72),V(2.62,1.83,1.23),cam]
     const path=new T.CatmullRomCurve3(way)
     cam=path.getPoint(v)
     if(cam.z>= -2.06&&!clearLens(cam)){
       // Back up the path to the last clear position if a mark was moved.
       let s=v
       while(s>.4&&!clearLens(cam))cam=path.getPoint(s-=.006)
     }
     aim=V(2.11,1.7,-.35).lerp(aim,clamp((v-.23)/.54))
     fov+=24*(1-v*v);roll=.095*Math.sin(v*2*Math.PI)
   }
   if(name==='whip'){
     const f=clamp((t-.27)/.29),v=f*f*(3-2*f)
     aim=(from?anchor(from):head.clone().addScaledVector(dir(angle-Math.PI/2),d)).lerp(aim,v);fov+=4*Math.sin(v*Math.PI);roll=-.11*Math.sin(v*Math.PI)
   }
   camera.position.copy(cam);camera.lookAt(aim);camera.rotateZ(roll)
   Object.assign(camera,{near:.016,far:94,fov})
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   return camera
 }

 return {...cfg,name,place,shot,safe,surface,onTable,ground,top:surface().pos[1]}
}

export function cheeks(a,exterior=false,lunch=false){a.group.traverse(m=>{if(!m.material?.isMeshToonMaterial)return;if(lunch&&m===a.head.children[0]){
 // Preserve the painted whites, brows and blush without bleaching the room.
 m.material.customProgramCacheKey=()=>'lunchPortrait'
 m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight=diffuseColor.rgb*mix(vec3(.79,.83,1.),vec3(1.),smoothstep(-.85,-.69,inverseTransformDirection(normal,viewMatrix).y));\n#include <opaque_fragment>')}
 return
 }
 if(exterior)m.material.customProgramCacheKey=()=>'streetCast';m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 ${exterior?'outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.985,.974,1.),.88);':''}
 vec3 N=inverseTransformDirection(normal,viewMatrix);float edge=1.-abs(dot(normal,normalize(vViewPosition)));
 float rim=smoothstep(.52,.79,edge)*smoothstep(.33,.67,dot(N,normalize(vec3(.62,.45,-1.))));
 outgoingLight*=mix(vec3(.74,.81,1.),vec3(1.),smoothstep(-.81,-.71,N.y-.24*N.x));outgoingLight+=vec3(.45,.21,.052)*rim;
 #include <opaque_fragment>`)}})}

