import * as T from 'three'
import {INK,cel,canvasTex} from './ink.js'
import {group,add,oval,line,poly,dot,paint,lathe,hairCap} from './rig-tools.js'
import {makeRig,features} from './rig.js'
import {things,crown} from './things.js'
export {things,registerThing} from './things.js'
export {actions,moods} from './rig.js'

const {PI,sin,cos,abs,max,min}=Math, sides=[-1,1]
const cream='#fff6dc',gold='#ffc341'
const sizes={'small child':.53,child:.7,teen:.93,adult:1.05,grandparent:.94}
// Relative height, shoulder position, waist radius, depth, cuff and leg radii.
const cuts={
 'tall and thin':[1.17,.152,.157,.136,.064,.072],
 'short and round':[.86,.234,.297,.212,.09,.111],
 average:[1,.177,.203,.162,.074,.088],
 athletic:[1.06,.245,.192,.168,.09,.094],
 pear:[.96,.172,.249,.191,.077,.105],
 broad:[1.09,.263,.288,.206,.099,.111]
}
const eyes={bright:[1.04,1.06,-.18],sleepy:[1.12,.94,.19],button:[.74,.78,-.32],sharp:[.84,1.09,.06],round:[1.27,1.08,-.31]}
export const options={
 age:Object.keys(sizes),body:Object.keys(cuts),eyes:Object.keys(eyes),brows:['soft','thick','straight','arched'],
 hair:['bald','bun','braids','afro','long','spiky','headscarf','curls','bob','mohawk','pigtails','swoop'],
 top:['hoodie','tee','cardigan','sailor','sweater','jacket','tunic','overalls'],
 bottom:['trousers','shorts','skirt','leggings','joggers'],mark:['none','stripe','star','heart','dots','bolt'],thing:things
}
function normalize(o){
 const item=(v,key,defaults)=>({...defaults,...(typeof v==='string'?{[key]:v}:v)})
 const age=typeof o.age==='number'?(o.age<6?'small child':o.age<13?'child':o.age<20?'teen':o.age<61?'adult':'grandparent'):o.age??'adult'
 const hair=item(o.hair,'style',{style:o.body==='broad'?'bob':'swoop',color:age==='grandparent'?'#b9c0da':'#592449'})
 const face=item(o.face,'eyes',{eyes:'bright',brows:'soft',freckles:false,beard:o.beard??false,glasses:o.glasses??false})
 const top=item(o.top,'kind',{kind:o.body==='broad'?'jacket':'sailor',color:o.body==='broad'?'#4554ae':'#008890',mark:'none'})
 const bottom=item(o.bottom,'kind',{kind:'joggers',color:'#303050'})
 const h={name:o.name??'',age,body:o.body??'average',skin:o.skin??(o.body==='broad'?'#ac7055':'#ffba84'),hair,face,top,bottom,shoes:o.shoes??'#fff7df',thing:o.thing??'sprout'}
 h.thing=h.thing.replace(/ on (the )?head$/,'').replace(/^(tiny )?cloud( that rains)?$/,'rain cloud')
 for(const [key,value] of Object.entries({age,body:h.body,hair:hair.style,top:top.kind,bottom:bottom.kind,mark:top.mark,eyes:face.eyes,brows:face.brows}))
   if(!options[key].includes(value))throw Error('Unknown '+key+' '+value+' — choose '+options[key].join(', '))
 return h
}
const descriptions=new WeakMap()
export function describe(person){
 if(!descriptions.has(person))throw Error('Expected a makeHero character')
 return structuredClone(descriptions.get(person))
}
export function randomHero(seed= Math.random()){
 let state=2166136261
 for(const c of String(seed))state=Math.imul(state^c.charCodeAt(0),16777619)
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const pick=a=>a[Math.floor(rand()*a.length)],opt=k=>pick(options[k])
 const age=opt('age'),adult=['adult','grandparent'].includes(age)
 const palette=pick([['#df384e','#362e59'],['#299bab','#56264c'],['#9148ba','#33254c'],['#ff9f27','#234577'],['#429058','#67294a'],['#3967d7','#ffb539'],['#ec6280','#223653']])
 const body=opt('body')
 if(body==='broad')palette[0]=pick(['#147a87','#7151bb','#546bc0'])
 return makeHero({age,body,skin:pick(['#fffffa','#fff1db','#ffb97d','#d88b60','#9d563b','#7bdcca','#efa8dc','#b0b1ff']),
   hair:{style:opt('hair'),color:age==='grandparent'?pick(['#fff0e0','#9896b5','#dad7ef']):pick(['#442040','#281c37','#b34422','#f3b02b','#80344a','#294672'])},
   top:{kind:opt('top'),color:palette[0],mark:opt('mark')},bottom:{kind:opt('bottom'),color:palette[1]},shoes:pick([cream,palette[0],'#413456']),
   face:{eyes:opt('eyes'),brows:opt('brows'),freckles:rand()<.32,beard:adult&&rand()<.28,glasses:rand()<.33},thing:opt('thing')})
}

function hairstyle(g,{style,color:c}){
 if(style==='bald')return .36
 const cap=style==='headscarf',big=style==='afro'
 const puff=(x,y,z,r,h=r,d=r,col=c,angle=0)=>oval(g,[x,y,z],[r,h,d],col,.009,angle)
 const lock=(path,r,col=c)=>line(g,path,u=>r*(1-u**2)+.007,col,.008)
 hairCap(g,a=>(cap?.978:.87)+.77*min(1,max(0,(abs(a)-.68)/.72))+.47*min(1,max(0,(abs(a)-1.5)/.64))+.043*cos(a*6),c,cap?.408:.395)
 if(big||style==='curls'){
   const rad=big?.138:.084
   for(let j=0;j<17;j++){
     const a=2*PI*j/17,b=min(a,2*PI-a),t=(big?.67:.823)+.87*min(1,max(0,(b-.68)/.79))+.068*sin(7*a)
     puff(.379*sin(a)*sin(t),.38*cos(t),.369*cos(a)*sin(t),rad+.012*sin(8*a))
   }
   for(let j=0;j<9;j++)puff(.204*sin(j*2.4),big?.358:.323,.195*cos(j*2.4),rad)
   puff(0,big?.387:.344,0,rad)
   return big?.514:.425
 }
 if(style==='bun'){
   puff(-.234,.314,-.147,.176,.164,.155)
   puff(-.238,.297,-.011,.106,.033,.043,gold,.57)
 }
 if(style==='mohawk')for(let j=-2;j<=2;j++)puff(.012,.397-.037*j*j,j*.123,.085,.121,.107)
 if(style==='swoop'||style==='bun'){
   lock([[.18,.281,.101],[.051,.312,.207],[-.157,.262,.253],[-.345,.136,.168]],.119)
   lock([[.204,.247,.133],[.264,.204,.204],[.36,.014,.104]],.074)
 }
 if(style==='spiky')for(let j=-3;j<=3;j++){
   const x=.098*j,y=.309-.012*j*j
   lock([[x*.78,y-.04,.038],[x,y+.052,.072],[1.48*x+.054,y+.177+.037*cos(j*3),.051]],.098)
 }
 // A separate pivot keeps the ends behind the shoulders during a head turn.
 if(style==='long'||style==='braids')g=group(g)
 if(style==='long'){
   for(let j=-2;j<=2;j++){
     const x=j*.125
     line(g,[[x,.171,-.208],[x*1.16,-.164,-.304],[x*1.24,-.408,-.352],[x*1.3+.05,-.589+.036*abs(j),-.378]],.117,c,.011)
   }
 }
 for(const s of sides){
   if(style==='pigtails'){
     puff(s*.375,.13,-.106,.07,.09,.076,gold)
     puff(s*.471,.122,-.132,.126,.159,.131,c,-s*.56)
   }
   if(style==='braids'){
     for(let i=0;i<5;i++)puff(s*(.322+.027*sin(i*3.6)),.068-i*.095,-.132-.049*i,.084,.093,.086,c,s*(i%2?.62:-.62))
     puff(s*.327,-.405,-.345,.065,.041,.061,gold)
     lock([[s*.327,-.391,-.34],[s*.322,-.465,-.36],[s*.397,-.51,-.374]],.059)
   }
   if(style==='bob')puff(.312*s,-.025,-.106,.112,.245,.182,c,s*.095)
   if(cap){
     line(g,[[0,.255,.302],[s*.218,.176,.285],[s*.35,-.016,.137],[s*.336,-.224,-.111],[s*.208,-.295,-.22]],.064,c,.01)
     line(g,[[0,.276,.355],[s*.204,.202,.337],[s*.333,.061,.247],[s*.393,-.041,.093]],.012,gold,.004)
   }
 }
 if(cap)puff(.343,-.121,.157,.05,.05,.04,gold)
 return style==='mohawk'?.507:style==='spiky'?.423:cap?.405:.39
}

function faceStyle(h){
 const f=h.face,[w,v,lid]=eyes[f.eyes]
 return {eyeScale:[w,v],lid,weight:f.brows==='thick'?26:14,arch:({soft:17,arched:32,straight:1,thick:14})[f.brows],
  detail(x){
    x.save()
    for(const s of sides){
      if(f.freckles)for(const [a,b] of [[186,68],[223,81],[195,102],[157,91]])dot(x,a*s,b,6,'#943e38')
      if(h.age==='grandparent'){
        for(let j=0;j<2;j++)poly(x,null,[[s*188,30+23*j],[s*233,22+37*j]],6,'#95666a')
      }
    }
    if(f.beard)poly(x,h.hair.color,[[-510,-60],[-390,-51],[-282,141,-163,147],[-111,247,0,244],[111,247,163,147],[282,141,390,-51],[510,-60],[516,525],[-516,525]],8)
    x.restore()
  }}
}
function specs(p){
 for(const s of sides){
   const rim=add(p,new T.TorusGeometry(.111,.011,10,52),INK,0,[s*.132,-.008,.366])
   rim.rotation.y=s*.27;rim.scale.y=.94
   line(p,[[s*.238,-.005,.338],[s*.339,-.01,.196],[s*.37,.028,0]],.01,INK,0)
 }
 line(p,[[-.032,0,.397],[0,.01,.403],[.032,0,.397]],.01,INK,0)
}

function shirt(root,h,d){
 const [,,,s,b,w,y,z]=d,{kind,color,mark}=h.top
 const trim=new T.Color(color).multiplyScalar(.54).getStyle()
 const tex=paint(color,x=>{
   const band=(a,l,c)=>{x.fillStyle=c;x.fillRect(-512,a,1024,l)}
   const path=(c,...pts)=>poly(x,c,pts,7)
   const stripe=(a,c)=>{band(a,42,c);band(a+53,10,c)}
   if(kind==='sweater'){stripe(398,trim);for(let i=-512;i<512;i+=37)path(null,[i,456],[i,512])}
   if(kind==='tee'){band(0,79,trim);band(80,15,cream)}
   if(kind==='tunic'){band(360,62,trim);path(gold,[-32,356],[32,356],[32,425],[-32,425]);band(480,15,cream)}
   if(kind==='cardigan'||kind==='jacket'){
     path(kind==='jacket'?trim:cream,[-121,0],[0,202],[121,0])
     path(null,[0,196],[0,512])
     for(let i=0;i<4;i++)dot(x,0,221+73*i,10,gold,4)
     if(kind==='jacket')for(const s of sides)path(cream,[s*126,5],[s*172,88],[s*93,90],[s*113,125],[0,200])
   }
   if(kind==='sailor'){
     path('#242349',[-217,0],[0,213],[217,0]);path(cream,[-147,0],[0,157],[147,0])
     path('#fc4942',[0,152],[-33,231],[0,274],[33,231])
     stripe(431,cream)
   }
   if(kind==='overalls'){
     const denim=h.bottom.color
     band(178,334,denim)
     for(const s of sides){
       path(denim,[s*131,0],[s*77,0],[s*77,180],[s*131,180])
       dot(x,s*103,164,15,gold,5)
     }
     path(null,[-85,238],[85,238],[85,358],[0,408],[-85,358],[-85,238])
   }
   if(kind==='hoodie'){
     path(trim,[-154,452],[-87,321],[87,321],[154,452])
     for(const s of sides){path(null,[s*72,46],[s*64,189]);dot(x,s*64,193,12,cream,5)}
   }
   const badge=['cardigan','jacket','sailor'].includes(kind)
   if(mark==='stripe'){
     stripe(kind==='overalls'?279:242,cream)
     if(badge&&kind!=='sailor')path(null,[0,232],[0,312])
   }
   if(mark==='dots')for(let i=-3;i<=3;i++)dot(x,i*79,264,18,cream)
   const offset=badge?113:0
   x.save();x.translate(offset,kind==='overalls'?304:251)
   if(offset)x.scale(.67,.67)
   if(mark==='heart')path('#ff4d60',[0,66],[-138,-29,-47,-92,0,-39],[47,-92,138,-29,0,66])
   if(mark==='star')path(gold,...Array.from({length:10},(_,i)=>[sin(i*PI/5)*(i%2?32:72),-cos(i*PI/5)*(i%2?32:72)]))
   if(mark==='bolt')path(gold,[0,-81],[-63,11],[-4,11],[-16,79],[64,-20],[8,-20],[42,-81])
   x.restore()
   if(h.bottom.kind==='skirt'){band(323,195,h.bottom.color);band(323,10,INK);band(454,20,cream)}
 })
 if(kind==='hoodie')oval(root,[0,.895,-.121],[s+.058,.127,.15],trim,.013)
 return lathe(root,[[.001,y],[w*.94,y,z],[w,y+.032,z*1.07],[w*.98,y+.079,z*1.06],[b,.731,z],[b,.836,z],[s+.036,.924,z*.94],[s,.975,z*.77],[.088,1.032,.08],[.001,1.04]],tex)
}

export function makeHero(input={}, {background=false}={}){
 const h=normalize(input),[height,s,b,z,r,lr]=cuts[h.body],small=h.age.includes('child')
 const scale=height*sizes[h.age],skirt=h.bottom.kind==='skirt',width=skirt?max(b+.045,.283):b+(h.body==='pear'?.043:.009)
 const hr=small?.407:h.age==='teen'?.378:h.age==='grandparent'?.37:.354
 const d=[scale,1.36,hr,s,b,width,skirt?.292:.502,z,r,h.top.color,h.bottom.color]
 let wag,tails,style=faceStyle(h),time=0
 const halo=({afro:.525,pigtails:.562,curls:.476,spiky:.47,bald:.36})[h.hair.style]??.425
 const design={lr,style,shoes:h.shoes,clearance:halo*hr/.36,depth:z,
   motion(p){
     const lean=p.lean||0,tilt=p.tilt||0,twist=p.twist||0
     wag(time,lean,tilt)
     if(tails){
       const [pitch,yaw,roll]=p.headRot??[lean,twist,0]
       tails.rotation.set(min(.78,max(-.12,lean-pitch)),.76*(twist-yaw),.65*(tilt-roll),'YXZ')
     }
   },
   fabric(mesh,leg){
     const kind=leg?h.bottom.kind:h.top.kind
     const short=kind==='tee'||kind==='shorts',cuff=kind==='joggers'||kind==='hoodie'||kind==='jacket',slim=kind==='leggings'
     if(!short&&!cuff&&!slim)return
     // A nearest-sampled cloth strip keeps cuffs crisp across moving elbows.
     // tube() builds 25 rings of 14 vertices, then one pole at each end.
     const geo=mesh.geometry,mat=mesh.material
     if(!mat.map){
       const bytes=new Uint8Array(24*4),base=new T.Color(leg?h.bottom.color:h.top.color)
       const edge=new T.Color(short?h.skin:cream)
       for(let i=0;i<24;i++){
         const band=i>=(short?11:slim?15:17)&&(!slim||i<17)
         const c=(band?edge:base).clone().convertLinearToSRGB()
         bytes.set([c.r*255,c.g*255,c.b*255,255],4*i)
       }
       const strip=new T.DataTexture(bytes,1,24)
       strip.colorSpace=T.SRGBColorSpace;strip.needsUpdate=true
       mat.map=strip;mat.color.set(0xffffff)
     }
     const uv=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2)
     for(let j=0;j<uv.count;j++){
       const ring=j<350?Math.floor(j/14):j===350?0:24
       uv.setXY(j,.5,ring/24)
     }
     geo.setAttribute('uv',uv)
   }}
 function portrait(parent){
   const head=group(parent),map=background?canvasTex(512,256,x=>x.scale(.25,.25)):canvasTex(2048,1024,()=>{})
   add(head,new T.SphereGeometry(hr,64,44),cel('#fff',{map}),.016)
   const hair=group(head);hair.scale.setScalar(hr/.36)
   const y=hairstyle(hair,h.hair)
   if(['long','braids'].includes(h.hair.style))tails=hair.children.at(-1)
   wag=crown(hair,h.thing,y)
   if(h.face.glasses){const frames=group(head);frames.scale.setScalar(hr/.36);specs(frames)}
   return {head,face:features(map,h.skin,{},style)}
 }
 const a=makeRig({id:h.name||'custom',d,portrait,clothing:root=>shirt(root,h,d),handTint:h.skin,design})
 a.group.name=h.name
 a.headpiece=wag.pivot
 a.tick=t=>{time=t;wag(t,a.body.children[0].rotation.x,a.body.children[0].rotation.z)}
 descriptions.set(a,h)
 return a
}
