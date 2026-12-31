// Acting in cast units. Time is always measured from the cue, including on seeks.
import * as T from 'three'
import { INK, canvasTex } from './ink.js'

const {sin,cos,PI,abs,max,min}=Math
const both=f=>[-1,1].map(f), clamp=x=>max(0,min(x,1))
export function ease(a,b,t){let x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const lerp=(a,b,u)=>a+(b-a)*u, mix=(a,b,u)=>a.map((v,i)=>lerp(v,b[i]??0,u))
const arm=(to,dir,hand='relaxed',palm=[0,0,1],elbow)=>({to,dir,hand,palm,elbow})
const cache=new WeakMap()
// Use a separate face map so the cast's cached expression stays intact after the shot.
function rigFor(a){
 if(cache.has(a))return cache.get(a)
 const [skull,hair]=a.head.children,mat=skull.material,original=mat.map
 const specs=hair.children.some(m=>m.geometry?.type==='TorusGeometry')?hair.children.slice(-5):[]
 const home=specs.map(m=>m.position.clone())
 const map=canvasTex(a.design?2048:1024,a.design?1024:512,()=>{}),ctx=map.image.getContext('2d')
 const pose=a.pose,face=a.face
 a.face=(...args)=>{mat.map=original;return face(...args)}
 a.pose=(p={})=>{
   r.pose=p
   hair.rotation.set(0,0,0);hair.position.set(0,0,0)
   specs.forEach((m,i)=>m.position.copy(home[i]))
   a.rig.position.x=a.rig.position.z=0
   a.rig.scale.setScalar(a.scale)
   pose(p)
 }
 const r={hair,mat,map,ctx,specs,home};cache.set(a,r);return r
}
const white='#fffefe'
function draw(a,f){
 const r=rigFor(a),{ctx:x,map,mat}=r
 mat.map=map
 const hash=JSON.stringify(f)
 if(hash===r.hash)return
 r.hash=hash
 const {look:[dx,dy]=[0,0],eyes='normal',mouth='smile',heat=0,wet=0,tear=0,blush=0,brow=0,slope=0,size=1}=f
 x.save();if(!a.design)x.scale(.5,.5);x.lineWidth=15;x.lineJoin=x.lineCap='round';x.strokeStyle=INK
 x.fillStyle=a.handTint??white;x.fillRect(0,0,2048,1024)
 x.globalAlpha=clamp(heat);x.fillStyle='#ff373c';x.fillRect(0,0,2048,1024);x.globalAlpha=1
 x.translate(512,520)
 const style=a.design?.style;style?.detail(x)
 const dot=(u,v,w,h,c=INK,line=false)=>{
   x.beginPath();x.ellipse(u,v,w,h,0,0,PI*2);x.fillStyle=c;x.fill();if(line)x.stroke()
 }
 const path=(fill,...pts)=>{
   x.beginPath();for(const p of pts)p.length===2?x.lineTo(...p):p.length===4?x.quadraticCurveTo(...p):x.bezierCurveTo(...p)
   if(fill){x.closePath();x.fillStyle=fill;x.fill()}x.stroke()
 }
 const drop=(u,v,k)=>{
   x.save();x.translate(u,v);x.scale(k,k);x.lineWidth=7
   path('#88ddff',[0,-60],[-9,-26,-31,-5,-30,19],[-29,58,35,55,30,11],[26,-8,7,-32,0,-60])
   dot(-11,13,7,13,white);x.restore()
 }
 both((s,i)=>{
   x.save();x.translate(108*s,0)
   const e=Array.isArray(eyes)?eyes[i]:eyes
   if(blush){x.globalAlpha=clamp(blush);dot(s*49,76,54,26,'#ff7983');x.globalAlpha=1}
   const by=-106-47*(Array.isArray(brow)?brow[i]:brow),sl=-s*29*slope
   x.lineWidth=style?.weight??15;path(null,[-47,by-sl],[0,by-(style?.arch??19),47,by+sl]);x.lineWidth=15
   if(e==='tight')path(null,[s*54,-39],[-s*41,5],[s*56,42])
   else if(e==='joy')path(null,[-53,15],[0,-63,53,15])
   else if(e==='closed')path(null,[-52,7],[0,44,52,7])
   else if(e==='line')path(null,[-54,5],[54,5])
   else if(e==='pop'||e==='round'){
     const rad=e==='pop'?87:65
     x.lineWidth=11;dot(0,1,rad,rad*1.04,white,true)
     dot(dx*rad*.52,dy*rad*.5,e==='pop'?18:23,e==='pop'?23:30)
   }else if(e==='plead'){
     dot(dx*18,dy*15,66,77);dot(dx*18+22,dy*15-26,19,22,white);dot(-17,24,10,10,white)
   }else{
     const y=e==='thin'?31:e==='wide'?-55:e==='sleep'?18:-12+124*(style?.lid??0)
     x.save();x.beginPath();x.rect(-86,y,172,112);x.clip()
     dot(dx*32,dy*16,41*(style?.eyeScale[0]??1),60*(style?.eyeScale[1]??1));x.restore()
     if(style&&y<0)dot(dx*32+10,y+16,7,8,white)
     path(null,[-56,y],[56,y])
     if(e==='sleep'){x.lineWidth=7;path(null,[-32,65],[0,88,35,63])}
   }
   if(i&&tear>0){
     x.lineWidth=5;x.strokeStyle='#475495'
     const h=62+113*tear
     path('#88ddff',[14,51],[51,48],[43,84,60,h],[70,h+48,7,h+45,19,h],[31,94,14,51])
     dot(33,h+14,7,10,white)
   }
   x.restore()
 })
 if(wet){drop(-237,-66+42*wet,wet);drop(228,-12+56*wet,.69*wet)}
 x.translate((f.mouthLook?.[0]??dx)*13,137+(f.mouthLook?.[1]??dy)*9+(f.fall||0))
 x.scale(size,size)
 if(mouth==='flat')path(null,[-38,0],[38,0])
 else if(mouth==='smile')path(null,[-42,-9],[0,32,42,-9])
 else if(mouth==='smirk')path(null,[-40,-2],[14,26,55,-25])
 else if(mouth==='frown')path(null,[-48,14],[0,-31,48,14])
 else if(mouth==='teeth'){
   path(white,[-80,21],[-79,-62,78,-62,80,21],[57,33,6,6,-50,23],[-70,30,-80,21])
   x.lineWidth=5;for(let u of [-34,3,40])path(null,[u,-25],[u,12])
 }else if(mouth==='lick'){
   path('#ff7983',[-40,-9],[43,-9],[46,95,-46,84,-40,-9])
 }else{
   const [w,h]=({o:[23,27],gasp:[49,61],laugh:[99,68],wail:[88,86],talk:[44,25]})[mouth]||[60,60]
   x.beginPath()
   if(mouth==='laugh'){x.moveTo(-w,-h*.68);x.quadraticCurveTo(0,-h*.4,w,-h*.68);x.bezierCurveTo(w*.75,h*1.75,-w*.75,h*1.75,-w,-h*.68)}
   else x.ellipse(0,0,w,h,0,0,PI*2)
   x.fillStyle=INK;x.fill();x.stroke();x.clip()
   if(h>29){dot(0,h*.82,w*.82,h*.48,'#fb778d');if(w>70)dot(0,-h,w,h*.57,white)}
 }
 x.restore();map.needsUpdate=true
}

// Re-solve sleeves without resetting the current face or the secondary motion.
export function refit(a,arms,p){
 const r=rigFor(a),base=p||r.pose||{}
 const next={...base,arms:arms.map((v,i)=>v||base.arms?.[i]||a.rest[i])}
 const saved=[a.rig.position.clone(),a.rig.scale.clone(),r.hair.position.clone(),r.hair.rotation.clone(),...r.specs.map(m=>m.position.clone())]
 a.pose(next)
 a.rig.position.copy(saved[0]);a.rig.scale.copy(saved[1]);r.hair.position.copy(saved[2]);r.hair.rotation.copy(saved[3])
 r.specs.forEach((m,i)=>m.position.copy(saved[i+4]))
 return next
}
// Extra transforms belong to the rig only. The shot owns the group transform.
export function perform(a,p,f,fx={}){
 const {hair,specs,home}=rigFor(a)
 a.pose(p)
 const {stretch=0,lag=0,hop=0,x=0,z=0}=fx
 a.rig.scale.set(1-stretch*.47,1+stretch,1-stretch*.47).multiplyScalar(a.scale)
 a.rig.position.x=x*a.scale;a.rig.position.z=z*a.scale
 hair.rotation.z=lag*.65;hair.rotation.x=lag*.35;hair.position.y=abs(lag)*.13
 specs.forEach((m,i)=>{m.position.copy(home[i]);m.position.y+=hop})
 draw(a,f)
 return p
}
export const reactions='gasp scream panicWave beg fakePain proud laughDown freeze slowRealize strain guilty tiredYawn suspicious whisper cheerJump hiccup quietSad holdBack hugFinger'.split(' ')
export function gaze(a,to){
 if(!to)return [0,0]
 if(Array.isArray(to)&&to.length===2)return to
 const v=to.head||to.group||to
 const point=v.isObject3D?v.getWorldPosition(new T.Vector3()):v.isVector3?v.clone():new T.Vector3(...v)
 a.group.worldToLocal(point).divideScalar(a.scale);point.y-=a.hy
 return [Math.tanh(point.x*1.6),-Math.tanh(point.y*1.7)]
}
export function listen(a,speaker,t){
 a.tick?.(t)
 const [x,y]=gaze(a,speaker),q=a.id.split('').reduce((n,c)=>n+c.charCodeAt(),0)*.131+a.group.position.x
 const u=t+q,k=sin(2.7*u),nod=max(0,cos(2*u))**12
 return perform(a,{hip:.007*k,lean:.034+.02*nod,twist:x*.12,headRot:[.32*y+.09*nod,.56*x+.019*k,.057*sin(u)],wind:.009*k},
 {look:[x*.8,y*.8],brow:[.15*nod,.12+.16*k],eyes:cos(2.13*u)>.994?'closed':'normal',mouth:'flat'})
}
export function react(a,name,t,{to,strength=1}={}){
 if(!reactions.includes(name))throw Error('Unknown reaction '+name)
 t=max(0,t)
 a.tick?.(t)
 const e=(l,r)=>ease(l,r,t),pulse=(l,m,r)=>e(l,m)-e(m,r)
 const [dx,dy]=gaze(a,to),s=max(0,min(1.5,strength)),S=a.stance
 const W=max(.34,S*2.98,a.design?a.waist+.12:0),b=sin(3.7*t),j=sin(39*t),wave=sin(17*t),c=cos(17*t)
 const anticipate=pulse(0,.11,.225),attack=e(.095,.265),snap=pulse(.15,.255,.47),land=pulse(.34,.46,.61)
 let u=attack+.105*snap-.04*land,force=1,delay=.14,lag=.125*snap-.081*land
 let stretch=-.084*anticipate+.072*snap-.04*land
 let p={lean:.04,hip:.014,headRot:[dy*.32,dx*.45,.06]},f={look:[dx,dy]},fx={}
 const wide=(d=.1)=>both(k=>[k*(S+d),k*.06,0,k*.21])
 const sky=(h=1.42,w=.51,hand='open')=>both(k=>arm([k*w,h,.1],[k*.55,1,0],hand))
 const chest=()=>both(k=>arm([k*.136,.768,.28],[-k*.48,.83,.31],'fist',[-k,0,0],[k*W,.641,.09]))
 switch(name){
 case 'gasp':case 'scream':case 'freeze':{
   const scream=name==='scream',frozen=name==='freeze'
   const jump=frozen?0:pulse(.11,.255,.45)
   p={lean:frozen?-.08:-.23,hip:.055+.09*land,headRot:[scream?-.22:-.08,.35*dx,scream?.066*wave:-.085],
     feet:wide(.158),raise:.23*jump,arms:scream?sky(1.24+.07*wave,.61):frozen?both(k=>arm([k*.405,.69,.24],[k,-.38,.32],'open')):chest()}
   fx.z=-.24*e(.11,.42)*(frozen?0:1)
   if(scream)fx.x=.021*j
   f={eyes:frozen?'round':'pop',brow:1,mouth:frozen?'flat':scream?'wail':'gasp',wet:scream?.91:0,fall:scream?44:24,size:scream?.96+.074*wave:1,look:[dx,dy]}
   if(frozen){u=e(.09,.17);stretch=lag=0;force=0}
   break
 }
 case 'panicWave':case 'cheerJump':{
   const panic=name==='panicWave',q=min(panic?4.91:1.96,max(0,t-.12)*(panic?2.43:1.9)),beat=q%1
   const rest=e(panic?1.96:1,panic?2.34:1.28)
   const jump=max(0,sin(PI*beat*1.27))*(1-rest),squat=max(0,-sin(PI*beat*1.27))/.75*(1-rest)
   const swing=sin(q*PI*2+.32)*(1-rest),sway=sin(q*PI)*(1-rest)
   p={raise:(panic?.22:.34)*jump,hip:.136*squat,tilt:.095*sway,lean:.086,twist:.12*swing,
     headRot:[panic?.09:-.2,dx*.38+.1*sway,-.14*sway],feet:both(k=>[k*(S+.06+.09*jump),k*.06,.09*jump*(1+k*sway)]),
     arms:both(k=>{
       const m=sin(q*PI*2+k*.92)*(1-rest)+rest*.66
       return arm([k*((a.design?max(.59,a.design.clearance+.1):.59)+.16*m)-.07*sway,1.31-.36*m+.17*jump,(a.design?.264:.16)+.07*k*swing],[k*(1.48*m+.35),1-.65*m,.14],panic?'open':'fist',[0,0,1],[k*(a.design?max(.53,a.design.clearance+.04):.53),1.06-.2*m,a.design?.18:.07])
     })}
   stretch+=.048*jump-.058*squat;lag+=.08*swing
   f=panic?{eyes:'pop',brow:1,slope:-.85,mouth:'teeth',wet:.83+.12*swing,look:[dx,.56]}:{eyes:'joy',brow:.58,mouth:'laugh',blush:.74}
   break
 }
 case 'beg':
   p={hip:.25+.026*c,lean:.29,headRot:[-.36,dx*.28,.16*b],feet:both(k=>[k*S,-.27,.16]),pitch:[1.35,1.35],
     knees:both(k=>[k*S,.35,.137]),arms:both(k=>arm([k*.043,.79+.042*wave,.52],[0,1,.2],'cover',[-k,0,0],[k*.31,.59,.22]))}
   f={eyes:'plead',brow:.57,slope:-1,look:[dx,-.54],blush:.78,mouth:'o',size:1.25+.42*wave,tear:.55*e(.37,.8)}
   break
 case 'fakePain':{
   const check=pulse(.66,.82,1.31)* (1-e(1.16,1.31)),peek=check>.33
   const drama=1-check,flop=pulse(1.16,1.34,1.59)
   p={hip:.11*drama,lean:-.148*drama+.08*check,tilt:.17*drama,twist:.13,
     headRot:[-.25*drama+.09*check,.39*check*(dx||1),.31*drama+.095*flop+.025*wave*drama],
     arms:[arm([-.407,1.45-.25*check,.32],[.88,.52,-.18],'cover',[0,0,-1],[-.666,1.07,.212]),
           arm([.24,.72,.26],[-1,.29,.29],'shoulder',[0,0,-1],[.46,.64,.12])]}
   f={eyes:['tight',peek?'round':'tight'],brow:[.39,peek?1:.39],slope:peek?0:-1,look:[dx||1,.1],
     mouth:peek?'flat':'wail',size:peek?.68:1+.085*wave+.24*flop,tear:peek?0:drama*.86,blush:.53*drama}
   lag+=.096*flop
   break
 }
 case 'slowRealize':{
   const fall=e(.78,1.16),pop=pulse(.75,.93,1.26)
   u=fall;force=fall;delay=0;stretch=-.07*pop;lag=-.09*pop
   p={lean:.19,hip:.115,headRot:[.23,.11,-.08],arms:both(k=>arm([k*(W+.04),.47,.16],[k*.29,-1,.09],'open'))}
   f={look:[(dx||1)*(e(.16,.23)-e(.5,.57)),.65*(e(.35,.4)-e(.65,.77))],
     eyes:t<.64?'normal':t<.71?'line':t<1.08?'pop':'round',brow:-.35*fall+.98*pop,slope:-fall,
     mouth:t<.74?'smile':t<.94?'flat':'gasp',size:1+.21*pop,fall:33*fall,wet:.76*fall}
   break
 }
 case 'proud':
   p={lean:-.112,hip:-.024,tilt:-.075,headRot:[-.24,.31*dx,-.115],feet:wide(.043),
     arms:both(k=>arm([k*(a.design?a.waist+.101:W-.085),.65,a.design?a.design.depth*.86+.04:.098],[-k,.17,.28],'fist',[-k,0,0],[k*(W+.105),.78,.02]))}
   f={eyes:'thin',brow:[.63,.05],slope:.48,mouth:'smirk',look:[dx,.16]}
   break
 case 'laughDown':{
   const fall=e(.43,1.03),flail=sin(PI*fall),rock=.042*c
   p={rollZ:(1.40+rock*.37)*fall,raise:.275*fall+.084*flail,lean:.24+.105*wave,hip:.145*(1-fall),
     headRot:[-.145+.138*wave,.1,.121],arms:both(k=>arm([k*.187,.708+.04*c,.39],[-k,.21,.17],'shoulder',[0,0,-1],[k*(W-.055),.67,.218])),
     feet:both(k=>[k*(S+.068),k*.052,.16*fall*(1+k*wave)])}
   f={mouth:'laugh',size:1.05+.17*wave,eyes:'joy',blush:1,tear:.5*fall,brow:.44}
   fx.x=.32*fall;lag+=.07*wave
   break
 }
 case 'strain':
   p={hip:.21+.018*j,lean:.34,feet:wide(.07+.21*e(.23,.91)),headRot:[-.17+.032*j,dx*.29,-.046*j],
     arms:both(k=>arm([k*.33,.84+.02*j,.56],[0,.94,.3],'fist',[-k,0,0]))}
   f={eyes:'tight',brow:-.47,slope:1,mouth:'teeth',wet:.9,heat:e(.1,.58),size:1.14}
   fx.x=.021*j
   break
 case 'guilty':case 'quietSad':case 'holdBack':{
   const restrained=name==='holdBack',quiet=name==='quietSad'
   const clench=restrained?max(0,wave)*.026:0
   p={hip:restrained?.126:.064,lean:restrained?.38:.15,tilt:.066,headRot:[restrained?.044+.05*wave:.25,dx*(restrained?.93:.31),.116],
     arms:restrained?both(k=>arm([k*.103,.64+k*.042,-.39],[-k,-.13,0],k<0?'fist':'shoulder',[0,-k,0],[k*W,.73,-.15-clench])):
     quiet?both(k=>arm([k*W,.48,.17],[k*.16,-1,.21])):both(k=>arm([k*(a.design?.179:.147),.645,a.design?.359:.27],[-k,-.28,.08],'point',[0,0,1]))}
   f={eyes:restrained?'tight':quiet?'sleep':'normal',brow:.07,slope:-.98,mouth:restrained?'teeth':'frown',
     look:[quiet?0:Math.tanh(5*b),.5],blush:restrained?.83:.28,wet:quiet?0:.76,tear:quiet?e(.27,.91):restrained?.65:0}
   if(restrained)fx.x=.014*j
   break
 }
 case 'tiredYawn':case 'whisper':{
   const sleepy=name==='tiredYawn',y=sleepy?pulse(.12,.5,1.02):0
   p={lean:sleepy?.11-.19*y:.2,hip:.06,tilt:sleepy?-.07:-.2,headRot:[sleepy?.23-.52*y:.025,dx*.52,-.14],
     arms:[arm([sleepy?-.038:.07,.962+.125*y,.445],[.49,1,-.15],'cover',[0,0,-1],[-.37,.673,.279]),a.rest[1]]}
   f={eyes:sleepy?(y>.39?'closed':'sleep'):'thin',brow:[.5,.05],mouth:sleepy?'gasp':'talk',size:sleepy?.38+1.07*y:.74+.32*wave,look:[dx,dy],tear:.44*y}
   break
 }
 case 'suspicious':{
   const under=pulse(.06,.28,.65),knock=pulse(.52,.61,.72)+pulse(.72,.8,.93),lick=pulse(.93,1.1,1.39)
   p={hip:.31*under,lean:.35+.25*under+.44*lick,twist:.19,headRot:[-.49*under+.095,dx*.29-.12,-.27*under],
     arms:[arm([-.307,.94-.315*under-.281*lick,.45+.399*knock-.181*under],[0,1,.34],'fist',[1,0,0]),arm([W,.639,.19],[-1,-.38,.48])]}
   f={eyes:['thin','normal'],brow:[-.44,.51],look:[dx,-.53*under],mouth:lick>.42?'lick':'flat'}
   break
 }
 case 'hiccup':{
   const h=pulse(.13,.214,.39),v=pulse(.19,.328,.485)
   p={raise:.163*h,hip:.085*land,lean:.12-.31*h,headRot:[.16-.47*h,.09,.07],arms:chest()}
   f={eyes:h>.15?'tight':v>.15?'pop':'round',mouth:'o',size:1+1.23*h,brow:.72,blush:.7}
   fx.hop=.131*v;stretch+=.094*h;break
 }
 case 'hugFinger':
   p={hip:.035,lean:.15,headRot:[.12,-.18,.14],arms:both(k=>arm([k*.081,.773,.417],[0,1,.1],'shovel',[0,0,1]))}
   f={eyes:'tight',mouth:'teeth',slope:.99,heat:.82*attack,wet:.71}
   break
 }
 const weight=clamp(s*u),energy=u*s
 for(const k of ['lean','tilt','twist','raise','rollZ'])p[k]=(p[k]||0)*energy
 p.hip=(p.hip||0)*energy+s*(.079*anticipate*force+.009*b*force)
 p.headRot=p.headRot.map((v,i)=>energy*v+(i===2?lag*.41:i===0?.017*b*force:0)*s)
 if(p.feet)p.feet=p.feet.map((foot,i)=>mix([(i?1:-1)*S,0,0,(i?1:-1)*.16],foot,weight))
 if(p.pitch)p.pitch=p.pitch.map(v=>v*weight)
 if(p.knees)p.knees=p.knees.map((v,i)=>mix([(i?1:-1)*S,.344,.017],v,weight))
 if(p.arms)p.arms=p.arms.map((v,i)=>{
   const rest=a.rest[i],k=i?1:-1
   if(!weight)return rest
   if(v.pocket||weight===1)return v
   return {...v,to:mix(rest.to||[k*.16,.58,.126],v.to,weight),elbow:v.elbow&&mix([k*W,.76,0],v.elbow,weight),
     dir:mix([0,-1,.32],v.dir||[0,-1,.08],weight),hand:weight<.37?'relaxed':v.hand}
 })
 p.swing=-lag*.52*s;p.wind=-lag*.41*s;p.lag=lag*1.42*s
 if(t<delay||!s)f=t>.061&&s?{eyes:'line',mouth:'flat'}:{}
 return perform(a,p,f,{...fx,x:(fx.x||0)*s,z:(fx.z||0)*s,stretch:stretch*s,lag:lag*s})
}




