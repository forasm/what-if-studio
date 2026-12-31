import {populate} from './extras.js'
import * as T from 'three'
import {build as town} from './set-town.js'
import {build as school} from './set-school.js'
import {mark} from './place.js'
import {cel,inked} from './ink.js'

// Local X, Z and yaw. Keep the action in the open lanes.
const marks={
 street:{lead:[1.77,-.36,-.46],left:[-.32,0,.44],right:[.98,-.18,-.48],start:[.91,-10,0],finish:[0,5,0],
   lane:[.67,1.84,-.12],plaza:[1.63,-5,-.26],bakery:[1.86,7,-.86],crossing:[-.4,3,.18],tower:[.48,-15,.1]},
 garden:{lead:[-1.56,.7,.46],left:[-.68,2.97,.45],right:[.68,2.97,-.45],front:[0,1.72,0],
   roses:[1.58,.88,-.64],path:[-.95,3.25,.49],gate:[.97,3.25,-.42],lawn:[0,4.2,0],east:[1.6,-.86,-.33],west:[-1.63,-.84,.37]},
 lunch:{lead:[0,0,0],left:[-.53,.06,.41],right:[.53,.06,-.41],lane:[0,1,0],aisle:[0,2.03,0],
   bowls:[.55,3.47,-.35],window:[-.55,3.47,.35],rear:[0,4.65,0],front:[0,6.22,0],entry:[0,7.6,0]},
 hallway:{lead:[1.77,-.45,-.45],left:[-.48,.32,.5],right:[1.07,.32,-.5],handle:[1.6,-.53,-.21],
   arch:[-2.68,.23,.74],stairs:[1.13,-3.47,0],through:[1.13,-2.2,0],lamp:[-1.04,3.4,.38],
   window:[-3.13,4.71,.95],front:[.16,5.56,0],east:[3.32,2.81,-1.1]},
 hospital:{lead:[-1.6,.03,.78],left:[-.76,1.25,.47],right:[.76,1.25,-.47],visitor:[1.62,.21,-.77],
   window:[-1.16,-1.24,.36],cart:[-2.38,1.6,.83],curtain:[2.75,.38,-1.15],shelf:[1.72,-.74,-.33],
   lamp:[1.43,2.92,-.54],front:[0,3,0]}
}
const routes={street:'window',garden:'meadow',hallway:'iron',hospital:'rounds',lunch:'supper'}

// A short brass-trimmed pedestal for places without a worktop.
function stand(room,x,y,z){
 const g=new T.Group();room.add(g);g.position.set(x,y,z)
 for(const [r,b,h,c] of [[.18,.216,.07,'#253453'],[.094,.141,.59,'#375478'],[.154,.12,.049,'#ffbe46'],[.266,.235,.071,'#974525'],[.27,.27,.043,'#eda854']]){
   const m=inked(new T.CylinderGeometry(r,b,h,16),cel(c),.006)
   m.position.y=(g.userData.h??0)+h/2;g.userData.h=m.position.y+h/2;g.add(m)
 }
 return g
}

// The school walls use painted bounce. Change the paint and the sky together.
function schoolLight(room,scene){
 const tint={value:new T.Vector3(1,1,1)},seen=new Set()
 room.traverse(o=>{
   const m=o.material
   if(!m||seen.has(m))return
   seen.add(m)
   if(m.vertexColors&&m.isMeshToonMaterial){
     const paint=m.onBeforeCompile
     m.onBeforeCompile=s=>{
       paint(s);s.uniforms.palette=tint
       s.fragmentShader='uniform vec3 palette;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
         'if(finish!=3. && finish!=4.) outgoingLight*=palette;\n#include <opaque_fragment>')
     }
   }else if(m.fragmentShader?.includes('varying vec3 ray;')){
     m.uniforms.palette=tint
     m.fragmentShader='uniform vec3 palette;\n'+m.fragmentShader.replace('vec4(c,1.)','vec4(c*palette,1.)')
   }
 })
 let current,key
 return mode=>{
   if(current===mode)return key
   current=mode
   const dir={hospital:[-.63,.49,-1],hallway:[-1,.47,.74],lunch:[-1,.48,.43]}[room.name]
   if(mode==='noon')dir[1]=1.17
   const night=mode==='night'
   tint.value.set(...(night?[.14,.235,.51]:mode==='noon'?[.9,1.09,1.32]:[1,1,1]))
   key=room.light(scene,{dir});key.shadow.radius=.65
   if(night){key.color.set('#abcaff');scene.background.set('#203057')}
   return key
 }
}

export async function locationSet(scene,name){
 if(!Object.hasOwn(marks,name))throw Error('Unknown place '+name)
 const street=name==='street',outside=street||name==='garden'
 const {places,drone}=await (outside?town:school)(T)
 const room=places[street?'town':name]
 scene.add(room);populate(name,room);scene.fog=null
 const solids=[],surfaces={},loose=[]
 const block=(o,...box)=>solids.push({object:o,box})
 const tilt=street?Math.atan(.12):0
 const ground=(x,z)=>{
   if(street){
     const curb=Math.abs(Math.abs(x)-2.49)<.1455&&(z> -3.35||z< -16.75)
     return -.12*z+(curb?.1305/Math.cos(tilt):0)
   }
   if(name==='hallway'&&x>=-.6&&x<=2.86&&z<=-4.535&&z>=-7.745)
     return .09+.174*Math.min(9,Math.floor((-z-4.535)/.32))
   return 0
 }
 const spots=Object.fromEntries(Object.entries(marks[name]).map(([id,[x,z,yaw]])=>[id,mark(x,z,yaw,ground(x,z))]))
 const lightRig=outside?mode=>{
   const key=room.light(scene,{mode:{evening:'dawn',noon:'day',night:'night'}[mode],
     dir:[-4.5,mode==='noon'?13:4.5,9.4]})
   key.shadow.radius=.62
   return key
 }:schoolLight(room,scene)
 function light(mode='evening'){
   if(!['evening','noon','night'].includes(mode))throw Error('Unknown light '+mode)
   return lightRig(mode)
 }
 light()
 let tick=t=>outside?(room.update(t),room.walkers?.(t)):room.tick(t),joke,inside
 const flight=p=>{
   const shot=drone(routes[name],p)
   if(name==='hospital')shot.pos[2]+=1.16*T.MathUtils.smoothstep(p,.19,.54)
   if(name==='garden'){
     const drift=T.MathUtils.smoothstep(p,.24,.68)
     shot.pos[2]+=1.36*drift
     shot.pos[1]+=.34*drift
   }
   return shot
 }
 if(street||name==='garden'||name==='hallway'){
   const [x,z]=street?[1.57,.47]:outside?[-.8,2.28]:[-1.35,1.33]
   const table=stand(room,x,ground(x,z),z),h=table.userData.h
   surfaces.pedestal=surfaces.table=[0,h,0,.54,.54,0,table]
   block(table,-.25,h-.113,-.25,.25,h,.25);block(table,-.135,0,-.135,.135,h-.113,.135)
 }
 if(street){
   const van=room.van=places.truck
   room.hill.add(van);block(van,-1.12,0,-1.91,1.12,2.07,1.97)
   joke=p=>{van.position.set(-1.06,0,-9+9*p);van.roll(9*p)}
   block(room.hill,-4,-3,-26,4,0,26)
   for(const x of [-2.49,2.49])for(const [a,b] of [[-26,-16.75],[-3.35,26]])block(room.hill,x-.146,0,a,x+.146,.131,b)
   inside=(p,f)=>p.y>ground(p.x,p.z)+.08&&Math.abs(p.z)<25&&(f||Math.abs(p.x)<(p.z< -3.35&&p.z> -16.75?5.4:3.2))
   // Upstairs bakery and the two rows of window ledges either side of the slope.
   surfaces.bakery=[6.15,2.432,8.05864,1.15,2.16,-Math.PI/2]
   for(const s of [-1,1]){
     const side=s<0?'west':'east'
     for(const [j,z] of [0,6.7].entries()){
       const y=-.12*z
       surfaces[side+'Sill'+(j+1)]=[s*4.578,y+.8285,z+s*1.35864,.424,1.59,-s*Math.PI/2]
       surfaces[side+'Door'+(j+1)]=[s*4.338,y+.092,z-s*1.50552,.58,1.64,-s*Math.PI/2]
     }
   }
   surfaces.roof=[0,2.0615,-.59,1.54,1.84,0,van]
   surfaces.hood=[0,1.11,1.58,1.44,.26,0,van]
 }else if(name==='garden'){
   block(room.rock,-1.43,0,-1.16,1.43,1.58,1.16)
   block(room,-3.7,0,-2.14,3.7,.92,-1.91)
   for(const s of [-3.6,3.6])block(room,s-.11,0,-2,s+.11,.91,4)
   inside=(p,f)=>p.y>.08&&(f||Math.abs(p.x)<3.39&&p.z> -1.88&&p.z<7)
   joke=p=>room.rock.lift(2.24*p)
 }else{
   const [w,h,back,front]={lunch:[5.36,5.65,-4.3,9.2],hallway:[4.85,5.45,-8,12],hospital:[4.45,4.7,-2.32,6.15]}[name]
   inside=p=>p.y>ground(p.x,p.z)+.08&&p.y<h-.32&&Math.abs(p.x)<w-.34&&p.z>back+.35&&p.z<front-.29
   block(room,-w,-.28,back,w,0,front)
   for(const s of [-w,w])block(room,s-.19,0,back,s+.19,h,front)
   block(room,-w,0,front-.18,w,h,front+.18)
   if(name==='lunch'){
     for(const s of [-1,1])for(let i=0;i<4;i++){
       const x=2.713*s,z=-.32+1.87*i,key=(s<0?'left':'right')+(i+1)
       surfaces[key]=[x,.844,z,3.45,.86,s*Math.PI/2]
       surfaces[key+'Seat']=[x,.476,z-.648,3.35,.389]
       // Occupied benches need a lens guard above the table as well.
       for(const dx of [-1.08,1.08])block(room,x+dx-.39,.5,z-1.06,x+dx+.39,1.72,z-.32)
       block(room,x-1.725,.629,z-.43,x+1.725,.844,z+.43)
       block(room,x-1.68,.372,z-.843,x+1.68,.476,z-.453)
       for(const dx of [-1.431,1.431])block(room,x+dx-.08,0,z-.25,x+dx+.08,.7,z+.25)
     }
     surfaces.table=surfaces.right1;loose.push(room.settings)
     for(const [i,wall] of room.walls.entries()){
       const [intact,broken]=wall.children,r=i?1:1.48
       block(intact,-5.4,0,-.17,5.4,5.65,.17)
       block(broken,-5.4,0,-.17,-.94*r,5.65,.17);block(broken,.94*r,0,-.17,5.4,5.65,.17)
       block(broken,-.94*r,2.19*r,-.17,.94*r,5.65,.17)
     }
     let now=0
     tick=t=>{now=t;room.room(t)}
     joke=p=>{
       room.walls[0].break(p>0,now-p)
       if(p>0){room.walls[0].fall(p);room.childrenEating.forEach(fn=>fn(now,'stare',now-p,now-p+.18))}
     }
   }else if(name==='hallway'){
     block(room,-1.77,0,-1.73,-.22,5.45,-1.33);block(room,2.48,0,-1.73,4.85,5.45,-1.33)
     block(room,-.22,3.6,-1.73,2.48,5.45,-1.33)
     for(const g of [room.wood,room.iron])block(g,0,0,-.29,2.64,3.55,.18)
     for(const [x,z] of [[-1.15,-.63],[-3.81,2.91],[3.59,-.62],[-3.69,7.55]])block(room,x-.32,0,z-.32,x+.32,1,z+.32)
     joke=p=>room.door.open(1.51*Math.min(1,p))
   }else{
     surfaces.bed=[.46,.8515,0,1.39,1.17,0,room.bed];surfaces.table=surfaces.bed
     surfaces.sill=[-1.23,1.1,-2.15,3.54,.94];loose.push(room.tools,room.glove)
     for(const [i,y] of [.295,1.075].entries())surfaces[i?'cart':'tray']=[0,y,0,1.01,.66,0,room.cart]
     for(const [i,x] of [1.48,3.25].entries())for(let j=0;j<4;j++)
       surfaces[(i?'right':'left')+(j+1)]=[x,1.216+.55*j,-1.75,1.75,.64]
     block(room.cart,-.51,.229,-.33,.51,1.075,.33)
     block(room.tools,-.47,1.075,-.28,.43,1.56,.28)
     block(room.bed,-1.22,.35,-.59,1.22,.854,.59)
     for(const x of [-1.18,1.18])block(room.bed,x-.08,0,-.624,x+.08,x<0?1.32:1.06,.624)
     block(room,.58,0,-2.14,4.15,2.91,-1.31)
     block(room,-3,.94,-2.36,.54,1.1,-1.68)
     block(room,3.65,.24,-1.6,3.75,3.24,.86)
     joke=p=>{room.bed.position.z=3.94*p}
   }
   if(name==='hallway')for(let j=0;j<10;j++)
     surfaces['step'+(j+1)]=[1.13,.09+.174*j,-4.7-.32*j,3.46,.33]
   if(name!=='hospital')for(let i=0;back+1.9+i*3.22<front-1.24;i++)
     surfaces['sill'+(i+1)]=[-w+.16,.855,back+1.9+i*3.22,.65,2.89]
 }
 joke(0)
 return {room,spots,ground,tilt,solids,surfaces,flight,inside,light,tick,joke,clear:()=>loose.forEach(o=>o.visible=false)}
}
