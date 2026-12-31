import * as T from 'three'
import {build} from './set-inside.js'
import {mark} from './place.js'
export {kitchen,shots} from './place.js'

export async function kitchenSet(scene){
 const {places:{kitchen:room}}=await build(T)
 scene.add(room);scene.fog=null
 const {table,bench,chairs,cake,torte,service}=room
 table.position.z=.86;bench.position.z=-.145;bench.scale.y=1.4
 cake.position.set(-.119,.881,.295);cake.scale.setScalar(.64)
 torte.position.z+=.86
 for(const [i,c] of chairs.entries()){
   c.position.set(i?1.57:-1.57,0,1.97);c.rotation.y=i?-2.32:2.32
 }
 const spots={
   table:mark(.204,-.15,-.22,.735),left:mark(-1.33,-.17,.51),right:mark(1.57,-.79,-.92),
   window:mark(2.12,-1.52,-.68),hearth:mark(-2.77,-.71,.88),pantry:mark(-.99,-1.21,.32),
   door:mark(-.6,5.57,2.76),aisle:mark(2.48,.89,-1.15),front:mark(-.1,2.26,2.94),
   westSeat:mark(-1.47,1.88,2.32,0,.29),eastSeat:mark(1.47,1.88,-2.32,0,.29)
 }
 const solids=[]
 function block(object,...box){solids.push({object,box})}
 block(table,-1.36,.714,-.67,1.36,.88,.67)
 for(const x of [-1.15,1.15])for(const z of [-.48,.48])block(table,x-.09,0,z-.095,x+.09,.734,z+.095)
 block(bench,-1.115,.395,-.245,1.115,.525,.245)
 for(const c of chairs){block(c,-.295,.395,-.245,.295,.525,.245);block(c,-.3,.52,-.27,.3,1.31,-.13)}
 block(room,-4.22,0,-2.49,-2.13,2.47,-1.36)
 block(room,-2.39,0,-2.49,.64,1.18,-1.9)
 block(room,-2.39,1.48,-2.49,.64,3.39,-1.93)
 block(room,2.31,0,2.43,3.17,2.42,3.29)
 for(const s of [-1,1])block(room,s<0?-4.25:3.31,0,.04,s<0?-3.31:4.25,3.4,4.3)
 block(room,-4.3,-.2,-2.5,4.3,0,6.44)
 block(room,-4.3,0,6.24,4.3,4.2,6.55)
 block(room,-4.3,0,-2.96,.87,4.2,-2.35)
 block(room,3.27,0,-2.96,4.3,4.2,-2.35)
 block(room,.87,0,-2.96,3.27,1.105,-2.18)
 block(room,.87,3.4,-2.96,3.27,4.2,-2.35)
 for(const c of [cake,torte])block(c,-.41,0,-.41,.41,.46,.41)
 function clear(){for(const o of [cake,torte,service])o.visible=false}

 // Change the painted bounce as well as the physical key. Keep the cast on its own white fill.
 const night={value:0},noon={value:0},painted=new Set()
 room.traverse(m=>{
   const mat=m.material
   if(!mat||painted.has(mat))return
   if(mat.isMeshToonMaterial&&mat.vertexColors){
     const base=mat.onBeforeCompile
     mat.onBeforeCompile=s=>{
       base(s);Object.assign(s.uniforms,{night,noon})
       s.fragmentShader='uniform float night,noon;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         outgoingLight*=mix(vec3(.79,.79,.91),vec3(1.),max(sun,outfield));
         outgoingLight=mix(outgoingLight,outgoingLight*vec3(.99,1.08,1.23)+albedo*.085,noon);
         vec3 dusk=outgoingLight*mix(vec3(.13,.19,.38),vec3(.042,.08,.22),outfield);
         dusk+=albedo*(vec3(1.14,.33,.053)*firelight+vec3(.85,.35,.09)*lantern);
         outgoingLight=mix(outgoingLight,dusk,night);
         #include <opaque_fragment>`)
     }
     painted.add(mat)
   }else if(mat.isShaderMaterial&&mat.fragmentShader.includes('varying vec3 ray;')){
     Object.assign(mat.uniforms,{night,noon})
     mat.fragmentShader='uniform float night,noon;\n'+mat.fragmentShader.replace('gl_FragColor=vec4(col,1.);',`
       col=mix(col,vec3(.19,.69,1.)+.29*(1.-v.y),noon);
       col=mix(col,vec3(.026,.052,.17)+vec3(.97,1.,.88)*(1.-smoothstep(.03,.034,a)),night);
       gl_FragColor=vec4(col,1.);`)
     painted.add(mat)
   }
 })
 let current,sun
 function light(mode='evening'){
   const dir={evening:[.6,.43,-1],noon:[.38,.95,-1],night:[.46,.52,-1]}[mode]
   if(!dir)throw Error('Unknown light '+mode)
   if(current===mode)return sun
   current=mode;night.value=+(mode==='night');noon.value=+(mode==='noon')
   sun=room.light(scene,{dir});sun.shadow.radius=.65
   const fill=scene.children.filter(o=>o.isAmbientLight).at(-1)
   fill.color.set(night.value?'#f6f5ff':'#fffdfb')
   sun.color.set(night.value?'#aecfff':noon.value?'#fffdec':'#ffe5ac')
   sun.intensity=Math.PI*.51
   return sun
 }
 light()
 // Keep the lens clear of the dressed table, stool legs and the window shutters.
 for(const d of [[-.595,-.549,.145,.19],[-.986,.45,.18,.25],[-.86,.086,.16,.084],[-.592,.55,.13,.23]]){
   const [x,z,r,h]=d;block(service,x-r,.88,z-r,x+r,.88+h,z+r)
 }
 block(room,-3.08,2.39,.22,-.45,3.44,1.11)
 for(const x of [-1.04,1.04])for(const z of [-.174,.174])block(bench,x-.06,0,z-.06,x+.06,.42,z+.06)
 for(const c of chairs)for(const x of [-.22,.22])for(const z of [-.174,.174])block(c,x-.06,0,z-.06,x+.06,.42,z+.06)
 for(const s of [-1,1])block(room.getObjectByName(s<0?'leftShutter':'rightShutter'),s<0?-1.11:0,0,-.05,s<0?0:1.11,1.52,.12)
 block(room,.91,1.1,-2.64,1.38,1.83,-2.15)

 const inside=(p,flight)=>flight&&p.z< -2.06
   ?p.z>=-9&&p.x>1.42&&p.x<3&&p.y>1.26&&p.y<2.71
   :Math.abs(p.x)<=3.31&&p.z<=6.15&&p.z>=-2.06&&p.y>=.09&&p.y<=3.5
 const surfaces={
   table:[0,.88,0,2.72,1.34,0,table],bench:[0,.525,0,2.23,.49,0,bench],
   westSeat:[0,.525,0,.59,.49,0,chairs[0]],eastSeat:[0,.525,0,.59,.49,0,chairs[1]],
   sill:[2.08,1.1025,-2.61,3.15,.84],counter:[-.88,1.17,-2.23,3.07,.65],
   mantel:[-3.11,2.452,-1.99,2.21,1.03]
 }
 for(const [i,y] of [1.55,2.25,2.95].entries())surfaces['shelf'+(i+1)]=[-.88,y,-2.23,2.97,.54]
 for(const s of [-1,1]){
   const key=s<0?'west':'east'
   surfaces[key+'Counter']=[s*3.81,1.18,2.18,.84,4.18,-s*Math.PI/2]
   surfaces[key+'Shelf']=[s*3.91,2.21,2.18,.54,3.98,-s*Math.PI/2]
 }
 // Launch the birthday cake. Zero restores its exact dressed transform.
 function joke(p=0){
   cake.position.y=.881+1.15*p
   cake.rotation.z=-.33*p
 }
 return {room,light,spots,solids,clear,chairs,inside,surfaces,joke,tick:t=>room.tick(t)}
}
