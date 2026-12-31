// Contact geometry and wrist solves in prop-local coordinates
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {inked,cel,tube,INK} from './ink.js'
import {perform,ease,refit} from './react.js'
const V=(...p)=>new T.Vector3(...p),{PI,sin,cos,abs,max,min}=Math
const both=fn=>[-1,1].map(fn)
const steel='#8196bc',bright='#e1f4ff',dark='#41486b',wood='#b96837',gold='#ffb631',ivory='#fff9ed'
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
function mesh(g,geo,color,pos,w=.008){
 const m=inked(geo,cel(color),w);m.position.set(...pos);g.add(m);return m
}
const box=(g,p,s,c,r=.015,w)=>mesh(g,new RoundedBoxGeometry(...s,2,r),c,p,w)
const ball=(g,p,s,c,w)=>{const m=mesh(g,new T.SphereGeometry(1,28,18),c,p,w);m.scale.set(...s);return m}
const pipe=(g,pts,r,c,w)=>mesh(g,tube(pts.map(p=>V(...p)),()=>r,24,12),c,[0,0,0],w)
const disk=(g,p,r,h,c,b=r)=>mesh(g,new T.CylinderGeometry(r,b,h,40),c,p)
const ring=(g,p,r,w,c)=>{const m=mesh(g,new T.TorusGeometry(r,w,9,48),c,p,.004);m.rotation.x=PI/2;return m}
const rod=(p,axis,r,dir=Z,mode='grip')=>({p,axis,r,dir,mode})
const flat=(p,dir,palm=Y)=>({p,dir,palm,mode:'flat'})
export const holds={
 spoon:k=>rod([0,0,0],Y,.016),
 bumper:k=>rod([k*.246,0,0],X,.052,[0,-.45,1]),
 finger:k=>rod([k*.033,0,0],X,.013,[0,.65,1]),
 cake:k=>rod([k*.308,0,0],Z,.021,[-k,.1,0],'rim'),
 door:k=>rod([k*.048,0,.27],Y,.035,[-k*.6,0,1]),
 rock:k=>flat([k*.455,0,0],[-k*.41,0,1]),
 bus:k=>flat([k*.48,0,0],Z),
 chair:k=>rod([k*.18,0,0],X,.033),
 phone:k=>rod([k*.078,0,0],Y,.014,[-k,0,0],'case'),
 bag:k=>rod([k*.075,0,0],X,.022),
 bowl:k=>rod([k*.211,0,0],Z,.017,[-k*.43,1,0],'cup')
}
export function makeProp(kind){
 if(!holds[kind])throw Error('No grip for '+kind)
 const g=new T.Group();g.name=kind;g.userData.kind=kind
 switch(kind){
 case 'spoon':
   disk(g,[0,-.018,0],.015,.355,bright)
   ball(g,[0,.145,0],[.026,.05,.016],steel,.005)
   ball(g,[0,-.237,0],[.079,.104,.03],steel)
   ball(g,[0,-.236,.014],[.062,.086,.024],bright,.004)
   ball(g,[-.019,-.217,.031],[.022,.043,.009],'#ffffff',.001)
   break
 case 'bumper':
   box(g,[0,0,0],[1.85,.105,.087],steel,.036,.013)
   box(g,[0,.029,.04],[1.77,.016,.009],bright,.004,.001)
   both(k=>{
     pipe(g,[[k*.81,0,0],[k*.953,0,-.018],[k*1.035,0,-.128],[k*1.058,0,-.294]],.055,steel,.011)
     box(g,[k*.774,0,0],[.113,.174,.146],dark,.035)
     ball(g,[k*.774,0,.074],[.025,.025,.01],bright,.004)
     box(g,[k*1.055,0,-.271],[.128,.127,.057],dark)
   })
   box(g,[0,0,-.067],[.26,.136,.073],dark)
   break
 case 'finger':
   box(g,[-.733,-.047,0],[.641,.136,.14],'#373051',.038)
   pipe(g,[[-.31,0,0],[-.095,0,0],[.089,0,0]],.013,steel,.003)
   for(let x of [-.184,-.132,-.079])box(g,[x,0,0],[.055,.043,.045],dark,.011,.004)
   box(g,[-.28,-.046,0],[.163,.153,.124],steel,.041)
   for(let i=0;i<3;i++)box(g,[-.204,-.043-i*.04,.026],[.081,.039,.077],dark,.016,.004)
   box(g,[-.402,-.047,0],[.12,.18,.185],dark,.028)
   for(let y of [-.092,.002])ball(g,[-.377,y,.092],[.012,.012,.007],gold,.003)
   break
 case 'cake':
   disk(g,[0,0,0],.309,.035,ivory);ring(g,[0,0,0],.307,.021,bright)
   disk(g,[0,.107,0],.226,.174,wood);disk(g,[0,.112,0],.229,.034,ivory)
   disk(g,[0,.205,0],.238,.041,ivory)
   for(let i=0;i<10;i++)ball(g,[.175*cos(i*.628),.247,.175*sin(i*.628)],[.042,.046,.042],i%2?ivory:'#f1394c')
   break
 case 'door':
   box(g,[0,.12,-.42],[.095,.82,1.46],wood,.026)
   for(let h of [-.17,.02,.21,.4])box(g,[0,h,-.42],[.105,.014,1.42],'#88452b')
   both(k=>{box(g,[0,.101,-.42+k*.59],[.133,.86,.082],'#8b4734');ball(g,[k*.087,.06,.045],[.059,.059,.059],gold)})
   break
 case 'rock':{
   const geo=new T.DodecahedronGeometry(1.09,1),p=geo.attributes.position
   for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*1.24,max(0,.61+.8*y+.08*sin(7*x+2*z)),z)}
   geo.computeVertexNormals();mesh(g,geo,'#897888',[0,0,0],.015)
   break
 }
 case 'bus':
   box(g,[0,.104,0],[2.53,.208,.29],dark)
   box(g,[0,.31,-.18],[2.71,.33,.88],gold)
   box(g,[0,.319,.27],[2.704,.06,.022],INK)
   both(k=>{box(g,[k*.914,.09,0],[.14,.2,.37],steel);ball(g,[k*.912,.087,.19],[.037,.037,.016],bright)})
   break
 case 'chair':
   pipe(g,[[-.341,0,0],[0,0,0],[.341,0,0]],.033,wood)
   box(g,[0,-.43,.197],[.607,.089,.51],wood)
   both(k=>{
     box(g,[k*.265,-.4,0],[.06,.93,.068],wood)
     box(g,[k*.265,-.647,.394],[.067,.436,.067],wood)
   })
   break
 case 'phone':
   box(g,[0,0,0],[.156,.293,.028],gold,.014,.006)
   box(g,[0,0,.016],[.132,.258,.007],dark,.004,.002)
   ball(g,[0,-.136,.017],[.008,.008,.004],ivory,.001)
   box(g,[.044,.102,-.02],[.041,.061,.015],dark)
   break
 case 'bag':
   pipe(g,[[-.171,-.153,0],[-.126,0,0],[0,0,0],[.126,0,0],[.171,-.153,0]],.022,wood)
   box(g,[0,-.277,0],[.44,.322,.167],'#915238',.04)
   box(g,[0,-.222,.084],[.442,.181,.04],wood,.026)
   box(g,[0,-.221,.111],[.19,.115,.023],gold)
   pipe(g,[[-.09,-.17,.123],[0,-.23,.123],[.09,-.17,.123]],.007,INK,.001)
   break
 case 'bowl':
   disk(g,[0,-.089,0],.212,.175,ivory,.113);ring(g,[0,0,0],.211,.017,'#4767a6')
   disk(g,[0,-.002,0],.197,.01,'#f78527')
   break
 }
 return g
}
// Curved fingertips and opposed thumb. Contact line is X through (0,.114,.044+r).
function fingers(a,i,r,mode){
 const h=a.hands[i],key=mode+':'+r.toFixed(3)
 if(h.o[key])return key
 const g=new T.Group(),skin=a.handTint??'#fff'
 const side=i?-1:1
 ball(g,[0,.058,0],[.077,.079,.044],skin,.006)
 const z=r+.044,y=.114
 for(let n=0;n<4;n++){
   let x=(n-1.5)*.038*side
   if(mode==='pinch'&&n<3){
     pipe(g,[[x,.057,0],[x,.11,.002],[x,.128,.027],[x,.084,.047]],.021,skin,.004)
     continue
   }
   if(mode==='case'||mode==='cup'){
     const end=mode==='case'?.198:.121
     pipe(g,[[x,.052,0],[x,.082,.012],[x,.107,.022],[x,end,.018]],.021,skin,.004)
     continue
   }
   const R=r+.018,pts=[[x,.049,0],[x,.095,.014]]
   for(let j=0;j<=6;j++){
     const theta=(mode==='rim'?.52:1.1)*PI*j/6
     pts.push([x,y+R*sin(theta),z-R*cos(theta)])
   }
   pipe(g,pts,.021,skin,.004)
 }
 pipe(g,[[.04*side,.035,0],[.083*side,.068,.033],[.066*side,.088,z+r+.02],[(mode==='pinch'?.047:.007)*side,.112,z+r+.023]],.025,skin,.005)
 h.g.add(g);h.o[key]=g
 return key
}
function contact(a,obj,i,anchor,reach){
 const {p,axis,dir,palm,r,mode}=anchor
 const M=new T.Matrix4().copy(a.body.matrixWorld).invert().multiply(obj.matrixWorld)
 const target=V(...p).applyMatrix4(M),d=V(...dir).transformDirection(M)
 let normal,hand,wrist
 if(mode==='flat'){
   normal=V(...palm).transformDirection(M)
   hand='cover';wrist=target.addScaledVector(d,-.117).addScaledVector(normal,-.043)
 }else{
   const axisLocal=V(...axis).transformDirection(M)
   d.addScaledVector(axisLocal,-d.dot(axisLocal)).normalize()
   normal=V().crossVectors(axisLocal,d).normalize()
   if((mode==='rim'||mode==='cup')&&normal.y<0)normal.negate()
   if(mode==='case'&&normal.dot(V(0,0,1).transformDirection(M))<0)normal.negate()
   const radius=r/normal.clone().applyMatrix3(new T.Matrix3().setFromMatrix4(M).invert()).length()
   hand=fingers(a,i,radius,mode)
   wrist=target.addScaledVector(d,-.114).addScaledVector(normal,-.044-radius)
 }
 const k=i?1:-1,rest=a.rest[i].to||[k*.298,.545,.117]
 if(reach<1){
   wrist.lerp(V(...rest),1-reach)
   wrist.x+=k*.071*sin(PI*reach)
   d.lerp(V(0,-1,.36),1-reach).normalize()
   hand=reach>.53?'open':'relaxed'
 }
 const high=wrist.y>1.53
 return {to:wrist.toArray(),dir:d.toArray(),palm:normal.toArray(),hand,
   out:high?.156:.076,drop:high?.027:obj.userData.kind==='bumper'?.098:.068,forward:high?.063:.01}
}
export function hold(a,obj,{kind=obj.userData.kind,hand,anchors,reach=1,pose,mode}={}){
 if(!holds[kind]&&!anchors)throw Error('Supply a grip kind or local anchors')
 const one=['door','phone','spoon','bag'].includes(kind)
 const which=hand??(one?1:'both')
 if(pose)a.pose(pose)
 a.body.updateWorldMatrix(true,false);obj.updateWorldMatrix(true,false)
 const arms=both((k,i)=>{
   if(which!=='both'&&which!==i)return null
   const pin=anchors?.[i]??holds[kind](k)
   return contact(a,obj,i,mode?{...pin,mode}:pin,reach)
 })
 return refit(a,arms,pose)
}

function place(obj,a,pos,rot=[0,0,0]){
 a.group.updateWorldMatrix(true,false)
 const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot))
 m.setPosition(V(...pos).multiplyScalar(a.scale)).premultiply(a.group.matrixWorld)
 if(obj.parent){
   obj.parent.updateWorldMatrix(true,false)
   m.premultiply(obj.parent.matrixWorld.clone().invert())
 }
 obj.position.setFromMatrixPosition(m);obj.quaternion.setFromRotationMatrix(m.extractRotation(m))
}
// Defaults in unscaled actor space. Keep long objects along the same axis as their grips.
const places={
 spoon:[.36,.915,.53],bumper:[0,.826,.59],finger:[0,.385,.565],cake:[0,.717,.551],
 door:[.327,.701,.186],rock:[0,2.016,.12],bus:[0,1.976,.164],
 chair:[0,.945,.49],phone:[.365,1.044,.413],bag:[.364,.686,.263],bowl:[0,.789,.452]
}
export function carry(a,obj,{pos,rot,hand,...options}={}){
 const kind=options.kind||obj.userData.kind
 let p=pos||places[kind]
 if(kind==='finger'&&!pos)p=[0,.776,.536]
 if(!pos&&hand===0)p=[-p[0],p[1],p[2]]
 place(obj,a,p,rot)
 return hold(a,obj,{...options,hand})
}

export function makeBench(){
 const g=new T.Group(),cut=-.558,z=.81,w=.145
 for(const k of [-1,1]){
   const x0=k<0?-1.34:cut+w,x1=k<0?cut-w:1.34
   box(g,[(x0+x1)/2,.449,z],[x1-x0,.126,.48],wood,.014)
   box(g,[(x0+x1)/2,.422,z+.239],[x1-x0-.03,.018,.006],'#83422d',.003,.002)
   box(g,[k*1.167,.207,z],[.136,.414,.385],'#844135')
   for(const x of [k*1.167,k*.84])ball(g,[x,.46,z+.241],[.022,.022,.01],gold,.004)
 }
 const plug=box(g,[cut,.449,z],[2*w,.126,.48],wood,.005,.002)
 const shards=[]
 for(let i=0;i<18;i++){
   const chip=box(g,[0,0,0],[.024+.018*(i%3),.061+.036*(i%4),.033],i%2?wood:'#f9b054',.006,.004)
   shards.push(chip)
 }
 const split=new T.Group();g.add(split)
 for(const k of [-1,1])for(let j=0;j<4;j++){
   const shard=mesh(split,new T.ConeGeometry(.033,.124,4),j%2?'#f3a552':wood,[cut+k*w,.43,z+(j-1.5)*.126],.005)
   shard.rotation.z=k*2.5
 }
 g.breakAt=dt=>{
   const broken=dt>=0;plug.visible=!broken;split.visible=broken
   shards.forEach((m,i)=>{
     m.visible=broken
     const u=min(max(0,dt),.7),k=i%2?1:-1,vel=i%3===0?2.1:-.5
     const y=.48+vel*u-6.3*u*u
     m.position.set(cut+k*(.038+u*(.45+.24*(i%6))),max(.028,y),z+sin(9*i)*(.17+u*.73))
     m.rotation.set(i,y<.029?0:u*9,y<.029?PI/2:i+k*11*u)
   })
 }
 g.breakAt(-1);return g
}
function receiverFall(a,kind,t){
 const spoon=kind==='spoon',bumper=kind==='bumper'
 const e=(l,r)=>ease(l,r,t),drop=e(.47,.695),strike=e(.64,.782),shock=e(.714,.777)-e(.78,.877)
 const stare=e(.822,.911),strain=e(.41,.62),j=sin(86*t)
 const effort=e(.36,.49)-drop,breath=.008*sin(t*19)
 let p={lean:.102+.08*strain,headRot:[.2,-.37,.08],hip:.021+breath,feet:both(k=>[k*.155,0])}
 const f={eyes:'normal',look:[-.76,.32],mouth:'smirk',brow:[.48,0]}
 if(t>.425)Object.assign(f,{eyes:'pop',mouth:'o',brow:.76,look:[-.5,.82]})
 if(t>.568)Object.assign(f,{eyes:'tight',mouth:'teeth',slope:1,heat:strain,wet:strain,brow:-.23,size:1.22})
 if(spoon){
   // The spoon beats the face to the seat. Brace too late, bounce, then make eye contact.
   p.lean=.097+.46*drop+.577*strike+.055*shock
   p.hip=.018+.062*drop-.045*strike+.028*shock
   p.headRot=[.15+.33*drop+.53*strike-1.14*stare,-.36+.05*stare,.12*strike]
   p.arms=[a.rest[0],{to:[.345+.124*drop,.50+.155*effort+.098*drop,.116+.625*drop],dir:[.24*drop,-1+drop,drop],palm:[0,-1,0],hand:drop>.24?'cover':'relaxed'}]
   p.feet=both(k=>[k*(.154+.114*drop),-.09*drop,.082*shock])
   if(stare>.33)Object.assign(f,{eyes:'round',look:[.04,0],brow:[.64,.13],heat:.16,mouth:'flat',size:.83,slope:-.25,wet:.93})
 }else if(bumper){
   p.lean=.101-.147*effort+1.35*drop+.086*shock
   p.hip=.033+.209*drop+.055*shock
   p.headRot=[ .18+.36*drop-.794*strike+.026*j*strike,-.13-.42*strike,-.073*drop]
   p.feet=both(k=>[k*(.142+.202*drop),- .673*drop,.04*effort+drop*(.82+.214*k*sin(44*t))])
   p.pitch=both(k=>drop*(1.08+.21*k*j))
   p.knees=both(k=>[k*.157,.35+.373*drop,-.382*drop])
 }else{
   p.hip+=.31*drop+.049*shock;p.lean+=.18*drop
   p.feet=both(k=>[k*(.14+.137*drop),-.128*drop])
 }
 perform(a,p,f,{lag:shock*.15-.066*drop*(1-strike),x:.012*j*strain*(bumper?1:1-stare),stretch:-.064*shock})
}
// Return an absolute-time sampler, so a scrub, a cut and a replay all get the same contacts.
export function give(from,to,obj,t0,t1){
 if(!(t1>t0))throw Error('give needs t1 > t0')
 const kind=obj.userData.kind,spoon=kind==='spoon',bumper=kind==='bumper'
 return time=>{
   const t=max(0,min(1,(time-t0)/(t1-t0))),e=(l,r)=>ease(l,r,t)
   const present=e(0,.297),reach=e(.135,.317),release=e(.403,.539),drop=e(.47,.695)
   const bounce=e(.688,.734)-e(.734,.799),offer=present*(1-release)
   const heavy=obj.userData.heavy===true
   const weight=heavy?drop:0
   perform(from,{twist:.22*offer,lean:.104*offer,hip:.009*sin(t*12),headRot:[.076+.26*weight,.45,.04-.16*weight]},
     {eyes:weight>.48?'round':'normal',look:[.81,.25+.49*weight],mouth:weight>.42?'o':'smile',brow:[.26,0]})
   if(heavy)receiverFall(to,kind,t)
   else perform(to,{lean:.103*reach,hip:.038*(drop-bounce),headRot:[.173,-.29,.11]},{look:[-.74,.33],mouth:'smile'})
   // A shared object, with separate contact patches for the giver and receiver.
   const z=spoon?.81:bumper?.565:.61
   const x0=spoon?-.558:bumper?-.28:-.32
   const x=x0-(spoon?.316:.255)*(1-present)+(spoon?0:-x0*e(.439,.698))
   const y=1.073+.034*sin(present*PI)-.07*present-(bumper?.214:0)
   const pitch=spoon?-.12*(1-present):0
   let position=[x,y-.22*weight,z]
   if(bumper)position=[x,y-.686*weight+.049*bounce*weight,z+.71*weight]
   if(spoon)position=[x,y+.131-.738*weight+.028*bounce*weight,z]
   place(obj,to,position,[pitch,0,spoon?-.45*(1-present):-.057*(1-present)])
   const giver=spoon?rod([0,.124,0],Y,.016,[.72,0,.69],'pinch'):
     bumper?rod([-.621,0,0],X,.052,[0,.47,1]):holds[kind](-1)
   const receive=spoon?[rod([0,-.054,0],Y,.016),null]:bumper?both(k=>rod([k*.188,0,0],X,.052,[0,-.55,1])):null
   hold(from,obj,{hand:1,anchors:[null,giver],reach:1-release})
   hold(to,obj,{hand:spoon?0:bumper?'both':1,anchors:receive,reach})
   if(spoon&&obj.bench)obj.bench.breakAt(heavy?(t-.555)*(t1-t0):-1)
   return {reach,release,weight}
 }
}





