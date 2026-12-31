// Each cue is a pure function of film seconds. Positions are world metres.
import * as T from 'three'
import {inked,cel} from './ink.js'
const V=(...p)=>new T.Vector3(...p),tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x)), ease=x=>clamp(x)**2*(3-2*clamp(x))
const pos=o=>o?.isVector3?o.clone():o?.isObject3D?o.getWorldPosition(V()):V(...o)
const put=(obj,p)=>obj.position.copy(obj.parent?obj.parent.worldToLocal(p.clone()):p)
const cue=(fn,marks,extra)=>Object.assign(fn,{marks},extra)
// Remember only construction-time trajectory data. A later smash can be
// staged before the first animation frame without sampling the live object.
const arrivals=new WeakMap()
const random=i=>{const a=Math.sin(876.51*i+3.1)*421.13;return a-Math.floor(a)}
function flight(obj,o,throwing){
 const {t0=0,bounce=0,spin=0}=o
 const a=pos(o.from??obj),b=typeof o.to==='number'?V(a.x,o.to,a.z):pos(o.to??[a.x,0,a.z])
 const d=o.dur??(throwing?.65:Math.sqrt(2*Math.max(.001,a.y-b.y)/9.81))
 if(!(d>0))throw Error("Flight dur must be positive")
 const rise=o.height??(throwing?9.81*d*d/8:(a.y-b.y)/4)
 const q=obj.quaternion.clone(),rot=typeof spin==='number'?V(0,0,spin):pos(spin)
 const hits=[t0+d],rebounds=[]
 let restitution=Math.min(.82,bounce===true?.36:Math.max(0,bounce))
 let vy=Math.max(0,(a.y-b.y+4*rise)/d)*restitution
 for(let i=0;i<6&&vy>.13;i++){
   const dur=2*vy/9.81
   rebounds.push([hits.at(-1),dur,vy]);hits.push(hits.at(-1)+dur);vy*=restitution
 }
 function at(t){
   const u=clamp((t-t0)/d),p=a.clone().lerp(b,u)
   p.y+=4*rise*u*(1-u)
   for(const [s,len,v] of rebounds)if(t>s&&t<s+len)p.y+=v*(t-s)*(1-(t-s)/len)
   return p
 }
 arrivals.set(obj,{at,t0})
 return cue(t=>{
   const u=clamp((t-t0)/d),p=at(t)
   obj.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(rot.x*u,rot.y*u,rot.z*u)))
   put(obj,p);return p
 },{release:t0,hit:hits[0],bounces:hits.slice(1),done:hits.at(-1)},{at})
}
export const drop=(obj,o={})=>flight(obj,o,false)
export const toss=(obj,o={})=>flight(obj,o,true)

// Gather physical vertices once. Expanded back-face ink is decorative.
function vertices(obj){
 obj.updateWorldMatrix(true,true)
 const inv=obj.matrixWorld.clone().invert(),v=[]
 obj.traverse(m=>{
   if(!m.isMesh||m.userData.ink)return
   const a=m.geometry.attributes.position,mat=inv.clone().multiply(m.matrixWorld)
   for(let i=0;i<a.count;i++)v.push(V().fromBufferAttribute(a,i).applyMatrix4(mat))
 })
 return v
}
export function topple(obj,{t0=0,over=.46,dir=[1,0,0],floor,angle=Math.PI/2,limit}={}){
 const direction=pos(dir);direction.y=0
 if(!direction.lengthSq()||!(over>0))throw Error("Topple needs a horizontal direction and positive duration")
 direction.normalize()
 const axis=V(0,1,0).cross(direction),q=obj.getWorldQuaternion(new T.Quaternion()),p=pos(obj)
 const scale=obj.getWorldScale(V()),vs=vertices(obj).map(v=>v.multiply(scale).applyQuaternion(q))
 if(!vs.length)throw Error("Topple needs a mesh")
 let low=Infinity,right=-Infinity
 for(const v of vs)low=Math.min(low,v.y)
 for(const v of vs)if(v.y<low+.002)right=Math.max(right,v.dot(direction))
 const pivot=direction.clone().multiplyScalar(right);pivot.y=low
 const y=floor??p.y+low
 return cue(t=>{
   const u=clamp((t-t0)/over),w=clamp((t-t0-over)/.16)
   const free=angle*(.16*u+.84*u*u)-.069*4*w*(1-w)
   const rot=new T.Quaternion().setFromAxisAngle(axis,limit?limit(free,t):free)
   const root=p.clone().add(pivot).sub(pivot.clone().applyQuaternion(rot))
   let min=Infinity
   const normal=V(0,1,0).applyQuaternion(rot.clone().invert())
   for(const v of vs)min=Math.min(min,normal.dot(v))
   root.y=y-min
   obj.quaternion.copy(rot).multiply(q)
   if(obj.parent)obj.quaternion.premultiply(obj.parent.getWorldQuaternion(new T.Quaternion()).invert())
   put(obj,root);return root
 },{start:t0,hit:t0+over,done:t0+over+.16})
}
function attach(obj,o){
 const parent=o.parent||obj.parent
 if(!parent)throw Error('Add the prop to the scene before building the effect')
 const g=new T.Group();parent.add(g);g.visible=false
 // Keep scattered material horizontal, including on rotated parent groups.
 g.matrixAutoUpdate=false
 const arrival=arrivals.get(obj)
 const p=pos(o.at??(arrival&&o.t>=arrival.t0?arrival.at(o.t):obj));p.y=o.floor??p.y
 return {g,p,show(active){
   g.visible=active
   if(!active)return
   parent.updateWorldMatrix(true,false)
   g.matrix.copy(parent.matrixWorld).invert().multiply(new T.Matrix4().makeTranslation(p.x,p.y,p.z))
   g.matrixWorldNeedsUpdate=true
 }}
}
function shard(i,r,c){
 const s=new T.Shape()
 for(let j=0;j<5;j++){
   const a=tau*j/5,d=r*(.6+.36*random(13*i+j))
   s[j?'lineTo':'moveTo'](d*Math.cos(a),d*Math.sin(a))
 }
 s.closePath()
 const geo=new T.ExtrudeGeometry(s,{depth:r*.27,bevelEnabled:true,bevelThickness:r*.045,bevelSize:r*.035,bevelSegments:2})
 geo.rotateX(-Math.PI/2);geo.center()
 return inked(geo,cel(c),r*.091)
}
export function smash(obj,o={}){
 const {t=0,pieces=11}=o,{g,p,show}=attach(obj,o)
 const size=new T.Box3().setFromObject(obj,true).getSize(V()),colors=[]
 obj.traverse(m=>{
   if(m.userData.ink)return
   for(const material of [m.material].flat()){
     const c=material?.color
     if(c&&!colors.some(v=>v.equals(c)))colors.push(c)
   }
 })
 if(!colors.length)colors.push(new T.Color('#fff6ec'))
 const spread=o.spread??Math.max(size.x,size.z,size.y)*1.12
 const parts=[]
 for(let i=0;i<pieces;i++){
   const a=o.badge&&i ? tau*(i-1)/(pieces-1)+.33 : i*2.39996+.41
   const rad=spread*(i&&o.badge ? .73+.09*(i%2) : Math.sqrt(i/pieces))
   const r=spread/Math.sqrt(pieces)*(o.badge ? .58+.28*random(i) : .43+.12*random(i))
   const m=(i===0&&o.badge)||o.fragments?.[i]||shard(i,r,colors[i%3===0?0:i%colors.length])
   g.add(m)
   const vs=vertices(m).map(v=>v.multiply(m.scale)),rest=m.quaternion.clone()
   const dir=V(Math.cos(a),0,Math.sin(a)),end=dir.clone().multiplyScalar(rad)
   const d=.21+.165*random(31+i)
   parts.push(u=>{
     const f=clamp(u/d),b=clamp((u-d)/(d*.3)),travel=.91*f+.09*b
     m.quaternion.copy(rest).premultiply(new T.Quaternion().setFromEuler(new T.Euler(
       (1-travel)*(i%2?5:i?-4:-1.31),i?(o.fragments?.[i] ? -a+Math.PI/2+(1-travel)*4 : i+travel*4):0,(1-travel)*a*.2)))
     const normal=V(0,1,0).applyQuaternion(m.quaternion.clone().invert())
     let low=Infinity
     for(const v of vs)low=Math.min(low,v.dot(normal))
     m.position.copy(end).multiplyScalar(travel)
     m.position.y=-low+size.y*(1-f)*(.14+.61*random(20+i))+4.905*d*d*(f*(1-f)+.09*b*(1-b))
   })
 }
 return cue(time=>{
   const u=time-t
   obj.visible=u<0;show(u>=0)
   if(u>=0)for(const animate of parts)animate(u)
 },{hit:t,done:t+.533},{group:g,at:p})
}
// Narrow tip, coloured rim and a separate glint. Rotate through the ballistic arc.
export function splash(obj,o={}){
 const {t=0,count=16,color='#41bffc',radius=.36,height=.36}=o,{g,show}=attach(obj,o)
 if(!(height>0&&radius>0))throw Error("Splash height and radius must be positive")
 const profile=[[0,-1],[.55,-.86],[.83,-.52],[.89,-.2],[.74,.28],[.36,.86],[0,1.6]]
 const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),14)
 const round=new T.SphereGeometry(1,20,12)
 const highlight=new T.MeshBasicMaterial({color:'#e4ffff'})
 const drops=Array.from({length:count},(_,i)=>{
   const m=inked(geo,cel(color),.0025);g.add(m)
   const shine=new T.Mesh(round,highlight);m.add(shine)
   shine.position.set(-.32,.04,.7);shine.scale.set(.18,.36,.13)
   const a=i*2.4,d=radius*(.32+.68*random(i+19)),h=height*(.23+.77*random(i+120))
   const r=.018*radius/.36*(.55+random(i+4)),dur=Math.sqrt(8*h/9.81)
   return u=>{
     const x=clamp(u/dur),w=ease((u-dur)/.08)
     m.rotation.set(.68*Math.sin(a)*(1-2*x),0,-.68*Math.cos(a)*(1-2*x))
     m.scale.set(r*(1+w),r*(1.5-1.45*w),r)
     m.position.set(x*d*Math.cos(a),4*h*x*(1-x)+m.scale.y,x*d*Math.sin(a))
   }
 })
 const pool=inked(round,cel(color),.002);g.add(pool)
 const ripple=new T.Mesh(new T.TorusGeometry(.68,.045,6,32),highlight)
 g.add(ripple);ripple.rotation.x=Math.PI/2
 return cue(time=>{
   show(time>=t);if(time<t)return
   const u=time-t,s=Math.max(.0001,radius*ease(u/.34))
   pool.position.y=.004;pool.scale.set(.63*s,.004,.43*s)
   ripple.position.y=.008;ripple.scale.set(.63*s,.43*s,.003);ripple.visible=u<.42
   for(const animate of drops)animate(u)
 },{hit:t,done:t+Math.sqrt(8*height/9.81)+.08},{group:g})
}
export function dust(obj,o={}){
 const {t=0,radius=.36,count=7,color='#ffe4b5'}=o,{g,show}=attach(obj,o)
 const puffs=Array.from({length:count},(_,i)=>{
   const cloud=new T.Group(),a=i*2.4
   g.add(cloud)
   for(const side of [-1,0,1]){
     const p=inked(new T.DodecahedronGeometry(side?.63:.8,1),cel(side?'#d89263':color),.003)
     cloud.add(p);p.position.set(.55*side,side?.58:1,.09)
   }
   return u=>{
     const v=clamp((u-.016*i)/.54),r=radius*(.15+.12*random(i))*Math.sin(Math.PI*v)
     cloud.visible=v>0&&v<1
     cloud.scale.setScalar(r)
     cloud.position.set(Math.cos(a)*radius*v,v*v*.17,Math.sin(a)*radius*v)
     cloud.rotation.y=-a
   }
 })
 const end=.54+.016*(count-1)
 return cue(time=>{
   show(time>=t&&time<t+end)
   if(g.visible)puffs.forEach(fn=>fn(time-t))
 },{hit:t,done:t+end},{group:g})
}

