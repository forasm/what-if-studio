import * as T from 'three'
import {add,group,oval,line,box,lathe} from './rig-tools.js'
import {INK} from './ink.js'
const red='#fa4050',gold='#ffbf21',leaf='#42b46c',cream='#fff5dc',blue='#42caeb',brass='#b46734'
const {sin,cos,PI}=Math
const makers=new Map()
export function registerThing(name,build){
 if(!name || typeof build!=='function' || things.includes(name) || name==='none' || makers.has(name))throw Error('Choose a new thing name and a builder')
 makers.set(name,build)
}
export const things=['cactus','fried egg','traffic cone','rain cloud','fishbowl','windmill','cherries','rocket','bunny ears','magnet','sprout','rubber duck','lightning','teapot','key']
export function crown(parent,name,y){
 const pivot=group(parent,0,y-.018,0)
 const ball=(x,y,z,w,h,d,c,l=.008)=>oval(pivot,[x,y,z],[w,h,d],c,l)
 const rod=(points,r,c,w=.007)=>line(pivot,points,r,c,w)
 const ring=(x,y,z,r,w,c)=>add(pivot,new T.TorusGeometry(r,w,10,40),c,.006,[x,y,z])
 const disc=(y,r,h,c,t=r)=>add(pivot,new T.CylinderGeometry(t,r,h,32),c,.007,[0,y,0])
 const slab=(pts,z,c,d=.032)=>{
   const s=new T.Shape(pts.map(p=>new T.Vector2(...p)))
   return add(pivot,new T.ExtrudeGeometry(s,{depth:d,bevelThickness:.004,bevelSize:.004,bevelSegments:2}),c,.007,[0,0,z-d/2])
 }
 let move=()=>{}
 switch(name){
 case 'cactus':
  disc(.046,.088,.105,'#dd603d',.119);disc(.098,.129,.039,'#ff9352')
  rod([[0,.067,0],[0,.395,0]],.064,leaf)
  for(const s of [-1,1]){
   const h=.208+s*.04
   rod([[0,h,0],[s*.126,h+.02,0],[s*.135,h+.143,0]],.041,leaf)
   for(let j=0;j<3;j++)ball(.023*s,.156+j*.067,.06,.009,.013,.006,cream,0)
  }
  for(let j=-1;j<=1;j++)ball(.026*j,.401-.015*j*j,0,.02,.042,.024,red,.004).rotation.z=-j*.8
  break
 case 'fried egg':
  pivot.scale.set(1.17,1.21,1.17)
  for(let i=0;i<7;i++)ball(.124*cos(i*.898),.042,.082*sin(i*.898),.103+.017*sin(4*i),.045,.107,cream)
  ball(.018,.081,.035,.113,.11,.113,gold)
  ball(-.022,.127,.129,.027,.013,.01,cream,0)
  pivot.rotation.x=.33;break
 case 'traffic cone':
  box(pivot,[0,.039,0],[.39,.066,.32],'#ff5a1a')
  for(const [i,r] of [.15,.115,.08,.045].entries())disc(.114+i*.09,r,.09,i%2?cream:'#ff641f',r-.035)
  break
 case 'rain cloud':{
  for(const [x,h,r] of [[-.146,.245,.095],[.151,.245,.086],[.016,.294,.133],[-.063,.241,.102],[.065,.234,.096]])ball(x,h,0,r,r*.9,r,'#c4cdff')
  const drops=[-1,0,1].map(i=>ball(i*.118,0,.01,.016,.044,.016,blue,.004))
  move=t=>drops.forEach((d,i)=>{const u=(t*2.8+i*.39)%1;d.position.y=.162-u*.158;d.scale.y=.038*sin(PI*u)+.002})
  break}
 case 'fishbowl':
  lathe(pivot,[[.001,0],[.102,0],[.169,.074],[.19,.156],[.178,.24],[.133,.288],[.001,.288]],'#79e3ee',.009)
  disc(.29,.156,.034,'#c1f6ff')
  slab([[-.047,.156],[-.154,.221],[-.154,.097]],.152,'#ff7633')
  const fish=group(pivot,.024,.156,.171)
  fish.name='fish'
  oval(fish,[0,0,0],[.099,.066,.044],'#ff893b',.008)
  oval(fish,[.047,.015,.044],[.012,.016,.008],INK,0)
  for(let i=0;i<3;i++)ball(.132-i*.017,.211+i*.028,.153,.011,.011,.009,cream,0)
  const bubbles=[0,1].map(i=>ball(-.06+i*.085,.35,.03,.031,.031,.031,blue,.005))
  move=t=>bubbles.forEach((m,i)=>{
    const u=(t*.93+i*.5)%1
    m.position.y=.303+u*.189;m.position.x=-.041+.066*sin(5*u)
    m.scale.setScalar(.004+.031*sin(PI*u))
  })
  break
 case 'windmill':{
  disc(.145,.062,.316,brass,.034)
  const rotor=group(pivot,0,.294,.054)
  for(let i=0;i<4;i++){
   const blade=group(rotor);blade.rotation.z=i*PI/2
   box(blade,[.022,.114,0],[.081,.219,.029],i%2?red:gold,.012,.006).rotation.z=-.21
  }
  ball(0,.294,.1,.049,.049,.033,cream)
  move=t=>rotor.rotation.z=-t*3.4;break}
 case 'cherries':
  for(const s of [-1,1]){
   rod([[0,0,0],[s*.022,.136,0],[s*.132,.245,0]],.015,'#467742')
   ball(s*.139,.236+s*.04,0,.097,.098,.096,red)
   ball(s*.139-.025,.274+s*.04,.083,.028,.014,.011,cream,0)
  }
  ball(0,.129,0,.101,.041,.059,leaf).rotation.z=.35;break
 case 'rocket':
  disc(.17,.084,.215,cream,.084);disc(.346,.085,.144,red,.005)
  ball(0,.201,.079,.048,.048,.018,blue)
  for(let s of [-1,1])slab([[.05*s,.145],[.152*s,.035],[.153*s,.119],[.064*s,.203]],0,red)
  ball(0,.041,0,.043,.071,.046,gold);break
 case 'bunny ears':
  for(let s of [-1,1]){
    ball(.121*s,.152,0,.07,.231,.062,cream).rotation.z=-s*.31
    ball(.124*s,.17,.05,.037,.167,.021,'#ff8894',0).rotation.z=-s*.31
  }break
 case 'magnet':
  rod([[-.139,.354,0],[-.132,.109,0],[0,.055,0],[.132,.109,0],[.139,.354,0]],.061,red)
  for(let s of [-1,1])box(pivot,[s*.139,.327,0],[.126,.113,.127],'#bac8e2')
  break
 case 'sprout':
  rod([[0,-.016,0],[-.026,.153,0],[.014,.255,0]],.02,leaf)
  for(let s of [-1,1])ball(.112*s,.22+s*.045,0,.158,.069,.054,s<0?'#8bc831':leaf).rotation.z=s*.57
  break
 case 'rubber duck':
  pivot.scale.setScalar(1.19)
  ball(0,.088,0,.17,.096,.111,gold);ball(.084,.198,0,.099,.097,.089,gold)
  ball(-.034,.096,.083,.082,.042,.033,'#ff9419',.005).rotation.z=-.3
  ball(.18,.179,.043,.073,.03,.061,'#ff6932');ball(.119,.222,.081,.013,.017,.009,INK,0)
  ball(-.139,.13,0,.078,.033,.06,gold).rotation.z=-.58;break
 case 'lightning':
  ball(0,.014,0,.118,.039,.073,gold)
  slab([[-.092,0],[.013,.16],[-.096,.16],[.042,.415],[.163,.415],[.047,.233],[.162,.233]],0,gold,.072);break
 case 'teapot':
  ring(-.16,.143,0,.087,.023,brass)
  rod([[.063,.058,0],[.178,.098,0],[.26,.251,0]],.042,'#ef627a')
  ball(0,.127,0,.168,.14,.154,'#ef627a');disc(.234,.133,.044,gold,.091);ball(0,.287,0,.039,.039,.039,brass);break
 case 'key':
  disc(.14,.033,.302,gold);disc(.063,.084,.045,brass)
  for(let s of [-1,1])ring(s*.08,.317,0,.085,.025,gold)
  break
 case 'none':break
 default:
  if(!makers.has(name))throw Error('Unknown thing '+name)
  // Size an arbitrary builder in local units before inheriting the actor transform.
  const model=new T.Group()
  const animate=makers.get(name)(model,T)
  if(typeof animate==='function')move=animate
  const bounds=new T.Box3().setFromObject(model)
  if(!bounds.isEmpty()){
    const size=bounds.getSize(new T.Vector3()),fit=Math.min(1,.6/size.x,.62/size.y,.51/size.z)
    const mount=group(pivot)
    mount.scale.setScalar(fit)
    mount.position.set(-fit*(bounds.max.x+bounds.min.x)/2,Math.max(0,-fit*bounds.min.y),-fit*(bounds.max.z+bounds.min.z)/2)
    mount.add(model)
  }else pivot.add(model)
 }
 const animate=(t,lean,tilt)=>{
   pivot.rotation.z=.061*sin(4*t)+tilt*.28
   pivot.rotation.x=(name==='fried egg'?.33:0)+.044*cos(t*5)-lean*.16
   move(t)
 }
 return Object.assign(animate,{pivot})
}
