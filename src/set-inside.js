// Two connected-depth interiors. +Z is towards the master camera.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {cel,inkMat,INK} from './ink.js'
const {PI:pi,sin,cos,sqrt}=Math,H=pi/2,tau=pi*2,S=[-1,1],V=T.Vector3
const oak='#b56130',pine='#df8c40',dark='#613122',beam='#80442b',blue='#23679a',navy='#203459',red='#ce3930',brass='#ffb737',cream='#fff0cb',sage='#71922b',clay='#db572c',glaze='#fff6e1'
const stones=['#dba877','#f5c792','#eebb83','#d9a77d','#ebb58a','#f2c795']
const woods=[oak,'#b45a29','#c96d32','#d67d39','#a95626']
let seed
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(rand()*a.length)]
const at=(g,o,x=0,y=0,z=0)=>{g?.add(o);o.position.set(x,y,z);return o}
const group=(g,...p)=>at(g,new T.Group(),...p)
function part(g,name,...p){let o=group(g,...p);o.name=name;o.batch=true;return o}
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,12,8),bud=new T.SphereGeometry(1,7,5),cache=new Map()
function shape(g,geo,x,y,z,c,w=.008,kind=0){
 const o=at(g,new T.Object3D(),x,y,z);o.geo=geo;o.pigment=c;o.line=w;o.kind=kind;return o
}
function box(g,x,y,z,a,b,d,c,w=.007,r=0,k=0){
 if(r)return shape(g,new RoundedBoxGeometry(a,b,d,1,r),x,y,z,c,w,k)
 const o=shape(g,cube,x,y,z,c,w,k);o.scale.set(a,b,d);return o
}
const board=(g,x,y,z,a,b,d,c=oak,w=.009,r=0)=>box(g,x,y,z,a,b,d,c,w,r,1)
function ball(g,x,y,z,a,b,d,c,w=.006,k=0){
 const o=shape(g,a<.063?bud:orb,x,y,z,c,w,k);o.scale.set(a,b,d);return o
}
function cyl(g,x,y,z,r,h,c,w=.006,b=r,k=0,n=20){
 const key=n+':'+b/r
 if(!cache.has(key))cache.set(key,new T.CylinderGeometry(1,b/r,1,n))
 const o=shape(g,cache.get(key),x,y,z,c,w,k);o.scale.set(r,h,r);return o
}
function rim(g,x,y,z,r,b,c,w=.005,horiz=false,k=0){
 const o=shape(g,new T.TorusGeometry(r,b,7,r>.6?56:24),x,y,z,c,w,k)
 if(horiz)o.rotation.x=H;return o
}
function cord(g,pts,r,c,w=.003,k=0){
 const path=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
 return shape(g,new T.TubeGeometry(path,Math.max(8,pts.length*2),r,6,false),0,0,0,c,w,k)
}
function prism(g,pts,z,d,c,w=.007,k=0){
 const sh=new T.Shape(pts.map(p=>new T.Vector2(...p)));sh.closePath()
 return shape(g,new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),0,0,z,c,w,k)
}
function sector(g,x,y,z,r,width,a,b,d,c,w=.007){
 const pts=[]
 for(const s of [0,1])for(let i=0;i<=5;i++){
  const u=a+(b-a)*(s?1-i/5:i/5)
  pts.push([x+(r+s*width)*cos(u),y+(r+s*width)*sin(u)])
 }
 return prism(g,pts,z,d,c,w)
}
// One indexed fill and one shell per independently animated group.
// Weld the outline normals at hard edges, preserving sharp normals for paint.
const smooth=new WeakMap()
function weld(geo){
 if(smooth.has(geo))return smooth.get(geo)
 const {position:p,normal:n}=geo.attributes,M=new Map(),arr=[]
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(a=>Math.round(a*100000)).join('/')
  if(!M.has(key))M.set(key,new V())
  const v=M.get(key);v.x+=n.getX(i);v.y+=n.getY(i);v.z+=n.getZ(i);arr.push(v)
 }
 for(const v of M.values())v.normalize()
 smooth.set(geo,arr);return arr
}
function assemble(root,paint,outline){
 root.updateMatrixWorld(true)
 const parts=[];root.traverse(o=>{if(o.batch)parts.push(o)})
 for(const g of parts.reverse()){
  const inv=g.matrixWorld.clone().invert(),P=[],N=[],A=[],C=[],I=[],J=[],K=[],v=new V(),m=new T.Matrix4(),n=new T.Matrix3(),q=new T.Quaternion(),sc=new V(),rot=new T.Matrix3(),col=new T.Color()
  function add(o){
   if(o!==g&&o.batch)return
   if(o.geo){
    const geo=o.geo,{position:p,normal:f}=geo.attributes,offset=P.length/3,norm=weld(geo)
    m.multiplyMatrices(inv,o.matrixWorld);n.getNormalMatrix(m);m.decompose(v,q,sc);rot.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q))
    col.set(o.pigment)
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(m);P.push(v.x,v.y,v.z)
     v.fromBufferAttribute(f,i).applyNormalMatrix(n);N.push(v.x,v.y,v.z)
     v.copy(norm[i]).applyMatrix3(rot);A.push(v.x,v.y,v.z,o.line)
     C.push(col.r,col.g,col.b);K.push(o.kind)
    }
    const ix=geo.index?.array
    for(let i=0;i<(ix?.length||p.count);i++){const id=offset+(ix?ix[i]:i);I.push(id);if(o.line)J.push(id)}
   }
   for(const a of o.children)add(a)
  }
  add(g)
  for(const a of [...g.children])if(!a.batch&&!a.isMesh)g.remove(a)
  if(!I.length)continue
  const geo=new T.BufferGeometry()
  for(const [name,data,size] of [['position',P,3],['normal',N,3],['color',C,3],['finish',K,1]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  geo.setIndex(I)
  const mesh=at(g,new T.Mesh(geo,paint));mesh.receiveShadow=true;mesh.castShadow=!g.outdoor
  if(J.length){
   const shell=new T.BufferGeometry();shell.setAttribute('position',geo.attributes.position)
   shell.setAttribute('edge',new T.Float32BufferAttribute(A,4));shell.setIndex(J)
   const l=at(g,new T.Mesh(shell,outline));l.userData.ink=true;l.renderOrder=1
  }
 }
}
function materials(room){
 const outline=inkMat(.008,'#1b1525')
 outline.vertexShader='attribute vec4 edge;\n'+outline.vertexShader.replace('normalMatrix*normal','normalMatrix*edge.xyz')
 .replace('max(w,minPx*px)','max(edge.w*1.31,minPx*min(1.,edge.w*128.)*px*1.14)')
 const tex=new T.DataTexture(Uint8Array.from({length:256*256},()=>rand()*255),256,256,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 const mat=cel('white',{vertexColors:true,toneMapped:false}),heat={value:room==='kitchen'?1:0}
 mat.shadowSide=T.DoubleSide
 mat.onBeforeCompile=s=>{
  s.uniforms.grain={value:tex};s.uniforms.fire=heat
  const vars='varying vec3 wp,wn; varying float style;\n'
  s.vertexShader=vars+'attribute float finish;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    wp=(modelMatrix*vec4(position,1.)).xyz;wn=normalize(mat3(modelMatrix)*normal);style=finish;`)
  s.fragmentShader=vars+`uniform sampler2D grain; uniform float fire;
   float nk(vec2 a){return texture2D(grain,a/256.).r-.5;}
   `+s.fragmentShader.replace('#include <color_fragment>','').replace('#include <opaque_fragment>',`
   vec3 n=normalize(wn),p=wp;
   vec3 albedo=vColor.rgb;
   float sun=smoothstep(.03,.36,reflectedLight.directDiffuse.r);
   float outfield=1.-smoothstep(-3.2,-2.5,p.z);
   float lightness=dot(n,normalize(vec3(.55,.8,.42)));
   vec2 uv=vec2(p.x+p.z*.785,p.y+p.z*.692-p.x*.077);
   float brush=.21*nk(uv*11.)+.175*nk(uv*84.)+.16*nk(uv*350.);
   if(style==1.){
     vec2 w=vec2(p.x+p.z*.31,p.z+p.y*1.1+.009*sin(12.*p.x+9.*p.z)+.013*nk(uv*7.));
     brush+=.55*nk(w*vec2(4.,136.))+.19*nk(w*vec2(1.6,41.));
   }
   float height=smoothstep(-.05,1.6,p.y);
   vec3 bounce=mix(vec3(.29,.35,.55),vec3(.59,.495,.525),height)*(.84+.43*lightness);
   bounce=mix(bounce,vec3(1.25,1.10,.91)*(.93+.36*lightness),outfield);
   vec3 wash=mix(bounce,vec3(1.83,1.38,.84),sun);
   // Broad warm bounce from the opening, split by the hanging linens.
   float pane=p.x+.71*p.z-.23*p.y;
   float shaft=smoothstep(-1.21,-1.18,pane)*(1.-smoothstep(.61,.65,pane));

   shaft*=smoothstep(.026,.043,abs(pane+.52))*smoothstep(.021,.038,abs(pane-.34));
   float deck=1.-smoothstep(.89,1.17,p.y);
   float pool=shaft*deck*(1.-outfield)*smoothstep(.45,.68,n.y)*smoothstep(-1.66,-.86,p.z);
   float bar=smoothstep(.085,.097,abs(pane+.28))*smoothstep(.037,.044,abs(pane-.485));
   float surface=deck*(1.-outfield)*smoothstep(.33,.7,n.y);
   wash=mix(wash,wash*vec3(.56,.619,.807),surface*(1.-bar)*.92);
   pool*=bar;
   wash=mix(wash,vec3(2.08,1.41,.76),pool*(.67+.118*fire));
   float lantern=1.-smoothstep(.45,2.8,length(p-vec3(2.05,2.,-2.26)));
   wash+=vec3(.35,.23,.087)*lantern*(1.-sun);
   wash*=1.-.19*smoothstep(3.,4.15,p.y)*(1.-outfield);
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   float dist=length((p-vec3(-2.98,1.02,-1.8))*vec3(.84,1.,.83));
   float firelight=fire*max(0.,1.-dist/2.65);
   wash+=vec3(2.25,.74,.087)*firelight*firelight;
   outgoingLight=albedo*wash*(1.+brush);
   float contact=(1.-smoothstep(.006,.20,p.y))*max(0.,n.y);
   vec2 foot=p.xz-vec2(-.64*(1.-min(1.,fire)),0.);
   float shade=1.-smoothstep(.70,1.3,length(foot*vec2(.66,1.)));
   outgoingLight*=1.-.48*contact*shade;
   outgoingLight+=vec3(.042,.013,.001)*max(n.y,0.)*pow(max(0.,1.-abs(n.z)),3.0);
   outgoingLight+=vec3(.012,.021,.053)*(1.-sun)*(.68-.42*height);
   outgoingLight+=vec3(1.,.44,.08)*smoothstep(.77,.87,edge)*(.31*sun+.105*firelight+.148*max(0.,n.y));
   if(style==2.) outgoingLight=albedo;
   if(style==3.) outgoingLight+=vec3(.76,.39,.11)*(smoothstep(.86,.91,dot(n,normalize(vec3(-.5,.62,.55))))+.5*smoothstep(.72,.8,n.y));
   float haze=smoothstep(10.,43.,length(vViewPosition));
   outgoingLight=mix(outgoingLight,vec3(.42,.61,.73),.32*haze);
   #include <opaque_fragment>`)
 }
 return {mat,outline,heat}
}
const rigs=new WeakMap()
export function light(scene,name,{dir=[.65,.435,-1]}={}){
 const old=rigs.get(scene)
 if(old){scene.remove(...old);old[1].shadow.dispose()}
 const ambient=new T.AmbientLight('#fff7ed',pi),sun=new T.DirectionalLight('#fff0c6',pi*.64)
 sun.position.set(...dir).normalize().multiplyScalar(16);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.bias=-.00018
 Object.assign(sun.shadow.camera,{left:-5.7,right:5.7,top:5.7,bottom:-5.7,near:4,far:30})
 sun.shadow.camera.updateProjectionMatrix()
 const rig=[ambient,sun,sun.target];scene.add(...rig);rigs.set(scene,rig)
 scene.background=new T.Color('#72c7d8');return sun
}

// Architecture. All wall sections end at the opening, including their outside faces.
function masonry(g,l,r,base,top,z){
 const rows=Math.ceil((top-base)/.38),h=(top-base)/rows
 for(let i=0;i<rows;i++){
  for(let a=l;a<r-.001;){
   let b=a+.64+.27*rand();if(a===l&&i%2)b-=.34;if(r-b<.31)b=r
   box(g,(a+b)/2,base+(i+.5)*h,z-.195-rand()*.009,b-a,h,.39,pick(stones),.004)
   a=b
  }
 }
}
function shell(room,bed,loops){
 const x=bed?1.36:2.08,y=bed?2:2.24,r=bed?1.23:1.24,z=bed?-2:-2.5,base=bed?y-r:1.04
 const wall=room.window=part(room,'window',0,0,z)
 masonry(wall,-4.35,x-r,0,4.12,0);masonry(wall,x+r,4.35,0,4.12,0)
 masonry(wall,x-r,x+r,0,base,0)
 for(const s of bed?S:[1]){
  const pts=[]
  for(let i=0;i<=48;i++){const u=pi*i/48;pts.push([x+r*cos(u),y+s*r*sin(u)])}
  const b=s<0?base:4.12;pts.push([x-r,b],[x+r,b])
  prism(wall,pts,-.39,.39,'#e5b583')
 }
 const n=bed?26:15
 for(let i=0;i<n;i++)sector(wall,x,y,-.445,r,.22,i*(bed?tau:pi)/n,(i+1)*(bed?tau:pi)/n,.51,pick(stones))
 for(const t of [-.39,.08]){
  if(bed){rim(wall,x,y,t,r,.085,beam,.011);rim(wall,x,y,t+.035,r-.043,.029,pine)}
  else{
   shape(wall,new T.TorusGeometry(r,.062,9,48,pi),x,y,t,blue)
   for(const s of S)board(wall,x+s*r,(y+base)/2,t,.13,y-base,.13,blue)
  }
 }
 if(!bed){
  board(wall,x,base,-.11,3.15,.125,.84,pine,.011,.024)
  for(const s of S){
   const wing=part(wall,s>0?"rightShutter":"leftShutter",x+s*r,base,.1);wing.rotation.y=-s*.61
   for(let i=0;i<6;i++)board(wing,s*(.09+i*.175),.76,0,.177,1.48,.06,i%2?blue:'#3786ae')
   for(const u of [.21,1.27]){board(wing,s*.53,u,.05,1.13,.09,.08,navy);ball(wing,s*.93,u,.098,.023,.023,.018,brass)}
  }
 }else{
  cyl(wall,x,3.59,.26,.032,3.94,brass).rotation.z=H
  for(const s of S){
   const curtain=part(wall,'curtain',x+s*1.32,3.58,.23)
   for(let i=0;i<7;i++){
    const a=(i-3)*.114
    rim(curtain,a,0,0,.065,.012,brass).rotation.y=H
    cord(curtain,[[a,0,0],[a*.86,-.64,.03*cos(i*3)],[a*.42+.18*s,-1.75,.1],[a*1.16+.17*s,-2.79,.25]],.099,i%2?'#32869d':'#46a4ad',.004)
   }
   ball(curtain,.18*s,-1.75,.1,.295,.068,.167,brass)
   loops.push(t=>curtain.rotation.x=.046*sin(1.8*t+s))
  }
 }
 for(let i=0;i<16;i++)for(let j=0;j<10;j++){
  const X=-4.5+.96*j+.48*(i%2),Z=z+.29+i*.58
  if(bed){if(!j)board(room,0,-.074,Z,8.7,.148,.578,pick(woods),.004)}
  else box(room,X,-.073,Z,.958,.146,.578,pick(['#c5a080','#ae8970','#d2ad8c','#c09c84']),.003)
 }
 for(const s of S){
  const side=group(room,s*4.25,0,0);side.rotation.y=-s*H
  masonry(side,s<0?-6.5:z-.384,s<0?-z+.384:6.5,0,4.12,0)
  board(side,1.77*s,.14,.06,9.34,.28,.14,beam)
  for(const u of [-5,-2,1,4].filter(u=>s*u> -2.88))board(side,u,2,.09,.19,4,.2,beam)
 }
 const front=group(room,0,0,6.44);front.rotation.y=pi;masonry(front,-4.4,4.4,0,4.12,0)
 for(let i=-7;i<=7;i++)board(room,i*.6,4.18,2,.6,.16,10,pick([beam,dark,oak]))
 for(const a of [z+.16,-.38,1.85,4.12,6.3]){
  board(room,0,3.93,a,8.6,.33,.25,beam)
  for(const s of S){
   board(room,3.38*s,3.21,a,.19,2.11,.21,oak).rotation.z=s*.77
   board(room,s*4,2,a,.22,4,.26,beam)
  }
 }
 for(const s of S)board(room,s*3.9,3.54,2,.23,.27,9,oak)
 for(const a of [-2.5,.6,2.7]){
  const door=group(front,a,0,.04)
  for(let i=-3;i<=3;i++)board(door,i*.18,1.21,0,.18,2.42,.12,a<0?red:blue)
  for(const h of [.24,2.15])board(door,0,h,.085,1.29,.135,.085,dark)
  ball(door,.42,1.1,.16,.068,.068,.08,brass)
 }
}
function leaf(g,x,y,z,s,a,c=sage){
 const o=ball(g,x,y,z,s*.41,s,s*.22,c,.003)
 o.rotation.set(rand()*.65-.33,rand()*.98-.49,a)
}
function vine(g,x,y,z,len,loops){
 const v=part(g,'vine',x,y,z)
 const dx=rand()*.36-.18
 cord(v,[[0,0,0],[.08,-len*.38,0],[dx,-len,.06]],.011,'#4e581c')
 for(let i=0;i<len*14;i++){
  const t=i/(len*14),s=i%2?1:-1
  leaf(v,s*.081+(t<.4?t*.2:.08+(dx-.08)*(t-.4)/.6),-t*len,.05+rand()*.065,.106+rand()*.05,s*.72,pick([sage,'#abba2f','#425921','#bdca39']))
 }
 loops.push(t=>v.rotation.z=.042*sin(t*2+x))
}
function flowers(g,x,y,z,s=1){
 const b=group(g,x,y,z);b.scale.setScalar(s)
 for(let i=0;i<12;i++){
  const a=i*2.4,h=.18+rand()*.18
  leaf(b,.15*cos(a),.13,.12*sin(a),.16,-cos(a),pick([sage,'#679b3a','#a6c445']))
  if(i%2)continue
  const f=group(b,.18*cos(a),h,.16*sin(a));f.rotation.x=-.41
  cyl(f,0,-h/2,0,.008,h,sage,0)
  for(let j=0;j<5;j++)ball(f,.039*cos(j*tau/5),.039*sin(j*tau/5),.02,.03,.03,.022,i%4?'#ff8590':cream,.002)
  ball(f,0,0,.041,.025,.025,.017,brass,.002)
 }
}
function sky(room){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;void main(){
 vec3 v=normalize(ray);
 vec3 col=mix(vec3(1.,.365,.16),vec3(1.,.62,.32),smoothstep(-.08,.10,v.y));
 col=mix(col,vec3(.049,.58,.81),smoothstep(.025,.222,v.y));
 float a=distance(v,normalize(vec3(.467,.404,-1.)));
 
 col+=vec3(.91,.39,.108)*exp(-a*12.);
 col=mix(col,vec3(1.,.94,.42),1.-smoothstep(.032,.034,a));

 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
 const dome=at(room,new T.Mesh(new T.SphereGeometry(74,40,24),m));dome.renderOrder=-2
 dome.onBeforeRender=(_r,_s,cam)=>{dome.position.copy(cam.position);dome.updateMatrixWorld()}
}
function cottage(g,x,y,z,size){
 const b=group(g,x,y,z);b.scale.setScalar(size)
 box(b,0,1.6,0,3.7,3.2,3.4,pick(stones),.023)
 prism(b,[[-1.85,3.2],[0,4.6],[1.85,3.2]],-1.7,3.4,pick(stones),.017)
 for(const s of S){
  const wing=group(b,s,3.87,0);wing.rotation.z=-s*.65
  board(wing,0,0,0,2.68,.16,3.99,dark,.019)
  for(let i=0;i<6;i++)for(let j=0;j<8;j++){
   box(wing,(i-2.5)*.44,.122,(j-3.5)*.50,.452,.087,.497,pick([clay,'#b63a22','#f37939','#e85f32']),.008).rotation.z=-s*.066
  }
  box(b,s*1.15,1.86,1.71,.68,.92,.16,navy)
  for(const u of S)box(b,s*1.15+.35*u,1.87,1.82,.17,.94,.1,blue)
  box(b,s*1.15,1.39,1.84,.92,.12,.26,oak)
  box(b,s*1.88,1.78,0,.13,1,.74,navy)
 }
 box(b,0,1.06,1.72,.92,2.12,.16,x<0?red:blue,.018)
 ball(b,.29,1,1.86,.066,.066,.07,brass)
 box(b,.95,4,0,.46,1.86,.51,pick(stones),.016);box(b,.95,4.92,0,.62,.18,.68,cream)
 for(let i=0;i<3;i++)box(b,0,.075+i*.15,2.33-.23*i,1.59,.15,.59,pick(stones))
}
function village(room,loops){
 sky(room)
 const g=part(room,'village');g.outdoor=true
 exterior(g,room.name==='bedroom',loops)
 box(g,0,-.42,-19,76,.66,36,'#90ba32',0)
 for(let i=0;i<25;i++){
  const x=i*3-36
  ball(g,x,-3.6,-35,10,5+rand()*4,8,i%2?'#398072':'#2c6760',.01)
  if(i%2)cottage(g,x,0,-24+rand()*4,.8+rand()*.32)
 }
 for(const [x,z,u] of [[-6.44,-12.41,.93],[7.3,-12,1.04],[-8,-6,1.16],[11,-7,.86],[-7,-17,.88],[12,-18,.89],[-1.3,-17,.64],[6.9,-19,.66]])cottage(g,x,0,z,u)
 for(let i=0;i<56;i++){
  let x=rand()*32-14,z=-5-rand()*18
  if(x< -3.5&&x> -6&&z> -13)x-=2.85
  if(x>-3.5&&x<6.4&&z>-24)continue
  const h=1+rand()*2.46
  cyl(g,x,h*.5,z,.074,h,beam,.007,.2,1,7)
  for(let j=0;j<6;j++)ball(g,x+.58*sin(3*j),h+.48*cos(j*5),z+.57*cos(3*j),.84,.88,.86,pick([sage,'#46822b','#92b824','#b4c432']),.011)
 }
 const washing=part(g,"washing")
 for(let i=0;i<32;i++)box(g,2.2,0,-3.45-i*.46,2.76,.078,.458,pick(stones))
 for(const s of S){
  for(let i=0;i<12;i++){
   const bed=i<6?part(g,"border"+i):g
   box(bed,2.17+s*1.66,.22,-3.5-i*.78,.38,.48,.78,pick(stones))
   box(bed,2.17+s*1.66,.51,-3.5-i*.78,.47,.12,.78,cream)
   for(let j=0;j<7;j++){
    const X=2.17+s*(1.94+rand()),Z=-3.5-i*.78+rand()*.7
    ball(bed,X,.39,Z,.31,.36,.33,pick([sage,'#99bc2a','#5d9225']),.005)
    ball(bed,X,.73,Z,.078,.081,.08,j%2?cream:brass,.004)
   }
  }
  cyl(washing,2+s*3.1,1.85,-8.1,.055,3.7,beam)
 }
 cord(washing,[[-1.1,3.36,-8.1],[2,3.12,-8.1],[5.1,3.36,-8.1]],.015,dark)
 for(let j=-3;j<=3;j++){
  if(j>=-1&&j<=1)continue
  const cloth=part(washing,'laundry',2+.81*j,3.12+.016*j*j,-8.1)
  const h=.97
  for(let i=-4;i<=4;i++){
   const z=sin(1.4*i)*.044
   box(cloth,.082*i,-h*.5,z,.098,h,.065,glaze,0)
   for(const y of [.07,.13])box(cloth,.082*i,-h+y,z,.1,.023,.069,j%2?blue:red,0)
  }
  for(const s of S)box(cloth,s*.28,.004,0,.043,.15,.104,pine)
  loops.push(t=>cloth.rotation.x=.28*sin(2*t+j*.68)+.23)
 }
 for(let i=0;i<6;i++){
  const puff=part(g,'smoke')
  ball(puff,0,0,0,.23,.27,.23,cream,0)
  loops.push(t=>{const f=(t*.24+i/6)%1;puff.position.set(-5.561+f*f*1.8,4.58+f*2.12,-12.41);puff.scale.setScalar(1.5*sin(pi*f))})
 }
 for(let i=0;i<4;i++){
  const bird=part(g,'swallow')
  ball(bird,0,0,0,.15,.058,.061,navy)
  for(const s of S){
   const wing=part(bird,'wing');ball(wing,0,0,s*.16,.096,.022,.18,navy)
   loops.push(t=>wing.rotation.x=s*.68*sin(t*9+i))
  }
  loops.push(t=>bird.position.set(8*sin(.46*t+.13*i),4.44+i*.29+.27*sin(2*t),-13-i))
 }
}
function roomBase(bed){
 seed=215
 const name=bed?'bedroom':'kitchen',room=part(null,name),loops=[]
 room.spots=bed?{camera:[1.6,1.63,5.25],aim:[0,1.54,-.4],lead:[.84,0,.38],cot:[-.64,.52,0],window:[1.36,2,-2],fov:36}:
 {camera:[1.45,1.74,5.15],aim:[0,1.36,-.36],lead:[-1.74,0,.2],cook:[0,0,-1.39],top:[0,.88,0],fov:36}
 room.light=(scene,arg,opts)=>light(scene,name,typeof arg==='string'?opts:arg)
 const {mat,outline,heat}=materials(name)
 shell(room,bed,loops);village(room,loops);wings(room,bed,loops)
 if(bed)nursery(room,loops);else kitchen(room,loops)
 room.tick=t=>{for(const step of loops)step(t);if(!bed)heat.value=1+.083*sin(t*12)+.061*sin(t*17)}
 assemble(room,mat,outline);meadow(room);room.tick(0);return room
}
export async function build(THREE_unused){
 const places={kitchen:roomBase(false),bedroom:roomBase(true)}
 return {places,drone,light}
}





function pot(g,x,y,z,r,h,c,jar=false){
 const p=group(g,x,y,z)
 cyl(p,0,h*.44,0,r,h*.82,c,.006,r*.82,3)
 ball(p,0,h*.765,0,r,h*.183,r,c,.004,3)
 cyl(p,0,h*.92,0,r*.68,h*.17,c,.004)
 rim(p,0,h,0,r*.72,.014,jar?brass:cream,.003,true)
 if(jar){
  cyl(p,0,h+.018,0,r*.81,.045,brass,.003)
  for(let i=0;i<4;i++)ball(p,r*.46*cos(i*2),(.23+.16*i)*h,r*.77,.031,.034,.015,i%2?pine:cream,0)
 }else{
  cyl(p,0,h,0,r*.64,.006,navy,.002)
  rim(p,-r,h*.52,0,h*.24,.018,c)
  for(let i=0;i<7;i++)ball(p,r*.25*cos(tau*i/7),h*.51+.04*sin(tau*i/7),r,.015,.017,.008,blue,0)
 }
 return p
}
function books(g,x,y,z,n){
 for(let i=0;i<n;i++){
  const h=.28+rand()*.2,u=x+i*.092
  board(g,u,y+h/2,z,.091,h,.24,pick([navy,blue,sage,red,'#c07c32',dark]),.005)
  for(const a of [.043,h-.049])box(g,u,y+a,z+.121,.076,.013,.007,brass,0)
 }
}
function plates(g,x,y,z,n,r=.19){
 for(let i=0;i<n;i++){
  cyl(g,x,y+i*.042+.024,z,r,.04,cream,.004,r*.73)
  rim(g,x,y+i*.042+.04,z,r,.008,blue,.0015,true)
 }
}
function shelf(g,x,y,z,w){
 board(g,x,y-.05,z,w,.1,.54,pine,.01,.014)
 board(g,x,y-.12,z-.18,w-.1,.13,.12,beam)
 for(const s of S)board(g,x+s*(w/2-.22),y-.212,z,.087,.48,.09,oak).rotation.x=.68
}
function pantry(g){
 const x=-.88,z=-2.23
 for(const h of [1.55,2.25,2.95])shelf(g,x,h,z,2.97)
 for(let i=0;i<4;i++)pot(g,-2.01+i*.31,2.95,z,.14,.31+.09*sin(i*2),[red,'#efa016',sage,'#c14023'][i],true)
 const vase=pot(g,-.57,2.95,z,.19,.29,glaze)
 flowers(vase,0,.27,0,1.12)
 pot(g,.035,2.95,z,.199,.41,blue)
 books(g,-1.41,2.25,z,7)
 for(let i=0;i<3;i++)pot(g,-2.092+i*.217,2.25,z,.102,.256,i%2?red:blue,true)
 for(const a of [-.4,.1]){
  cyl(g,a,2.505,z-.06,.245,.074,cream,.006).rotation.x=H
  rim(g,a,2.5,z-.012,.186,.012,blue,.003)
 }
 plates(g,-.36,1.55,z,5);plates(g,.08,1.55,z,4)
 const kettle=group(g,-1.84,1.55,z)
 ball(kettle,0,.19,0,.289,.2,.23,clay,.008,3)
 cord(kettle,[[.21,.15,0],[.36,.24,0],[.407,.343,0]],.055,pine)
 rim(kettle,0,.297,0,.208,.028,dark)
 cyl(kettle,0,.377,0,.183,.048,brass);ball(kettle,0,.436,0,.044,.047,.044,dark)
 pot(g,-1.044,1.55,z,.16,.307,cream)
 for(let i=0;i<4;i++){
  const X=-2.025+i*.73
  board(g,X,.53,z,.738,1.06,.48,beam)
  board(g,X,.58,z+.235,.65,.858,.09,i%2?oak:pine,.006,.035)
  ball(g,X+.218,.838,z+.292,.044,.044,.042,brass)
 }
 board(g,x,1.11,z,3.07,.12,.65,pine,.008,.02)
 for(let i=0;i<5;i++)ball(g,-1.75+.096*i,1.26,z,.114,.11,.115,i%2?red:brass)
 for(let j=0;j<5;j++)rim(g,-1.55,1.19+.034*j,z,.28+j*.018,.026,oak,.003,true)
}
function fireplace(g,loops){
 const p=group(g,-3.11,0,-1.99)
 box(p,0,1.14,-.388,1.9,2.28,.28,dark)
 box(p,0,1.07,-.187,1.37,1.39,.1,'#421d19')
 for(const s of S)for(let j=0;j<4;j++)box(p,s*.816,.167+j*.334,0,.298,.334,.81,pick(stones),.008,.019)
 for(let i=0;i<11;i++)sector(p,0,1.26,-.28,.659,.322,i*pi/11,(i+1)*pi/11,.72,pick(stones),.011)
 board(p,0,2.29,0,2.15,.155,.98,beam,.013,.027)
 box(p,0,2.404,0,2.21,.096,1.03,pick(stones))
 box(p,0,3.23,-.14,1.5,1.59,.76,'#d79c65')
 for(const h of [.09,.7])box(p,0,h,.1,2,.18,1.03,pick(stones),.007,.022)
 for(let i=0;i<10;i++){
  const x=-.51+i%5*.245,y=.31+Math.floor(i/5)*.234
  cyl(p,x,y,.08,.122,.72,dark).rotation.x=H
  cyl(p,x,y,.452,.102,.033,pine).rotation.x=H
  rim(p,x,y,.473,.062,.005,oak,.001)
 }
 for(let i=0;i<3;i++)cyl(p,0,.857+i*.117,.16,.079,1.2,beam).rotation.z=H+sin(i*2)*.24
 for(let i=0;i<9;i++){
  const f=part(g,'flame',-3.62+i*.13,.928,-1.88+rand()*.12)
  const h=.21+rand()*.46
  for(let j=0;j<2;j++){
   const a=.147-.06*j,b=h*(1-j*.37)
   const pts=[[-a,0],[-a*.95,.48*b],[.02,b],[a*.46,b*.51],[a*.76,b*.66],[a,b*.24],[a*.52,0]]
   prism(f,pts,j*.126,.137,j?'#fff48c':'#ff9016',0,2)
  }
  loops.push(t=>{f.scale.y=.89+.18*sin(11*t+i)+.14*sin(16*t+3*i);f.rotation.z=.16*sin(t*8+2*i)})
 }
 for(let j=0;j<3;j++)pot(p,-.52+j*.48,2.46,.343,.16,j%2?.31:.434,j%2?blue:cream)
 const broom=group(p,-.896,.04,.82);broom.rotation.z=.21
 cyl(broom,0,.95,0,.032,1.79,oak)
 for(let j=-4;j<=4;j++)cyl(broom,j*.024,.224,0,.023,.455,j%2?brass:pine).rotation.z=j*.105
 cyl(broom,0,.424,0,.085,.084,beam)
}
function copper(g,loops){
 const X=-1.72,Z=.27
 const rack=group(g,X,3.25,Z)
 rim(rack,0,0,0,1.09,.041,beam,.009,true).scale.y=.56
 for(const s of S)cord(rack,[[s*.995,.005,0],[s*.76,.55,0]],.022,navy)
 for(let i=0;i<7;i++){
  const a=.24+i*.44,x=X-1.09*cos(a),z=Z+.61*sin(a)
  const p=part(g,'hook',x,3.261,z)
  rim(p,0,0,0,.088,.018,brass,.004).rotation.y=H
  const r=[.18,.197,.232,.25,.16,.17,.182][i]
  if(i===0||i===4||i===6){
   for(let j=0;j<12;j++)leaf(p,.093*sin(j*4),-.165-.041*j,.074*cos(j*4),.13,.59*sin(j*4),i===4?'#8b599f':pick([sage,'#94ae2c','#4a6e1f']))
   cyl(p,0,-.105,0,.05,.083,brass)
  }else{
   const h=-.336-r
   cyl(p,0,-.23,0,.033,.359,dark)
   cyl(p,0,-.317,0,.037,.105,brass)
   cyl(p,0,h,0,r,.165,'#e96626',.012,r*.94,3,36).rotation.x=H
   cyl(p,0,h,.089,r*.941,.014,'#9f371e',.005,r*.925,3,36).rotation.x=H
   rim(p,0,h,.101,r,.019,'#ffad42')
   shape(p,new T.TorusGeometry(r*.88,.009,6,22,1.22),0,h,.106,brass,0).rotation.z=-1.31
  }
  loops.push(t=>{p.rotation.z=.036*sin(t*1.86+i);p.rotation.y=.89*sin(i*3.56+.3)+.11*cos(t*1.44+i)})
 }
}
function seat(g,x,z,w,chair){
 const q=part(g,chair?'chair':'bench',x,0,z)
 board(q,0,.46,0,w,.13,.49,pine,.012,.042)
 for(const s of S){
  const a=(w/2-.075)*s
  for(const t of S){
   cyl(q,a,.209,.174*t,.051,.42,oak,.009,.066)
   cyl(q,a,.095,.174*t,.07,.043,beam)
  }
  board(q,a,.22,0,.065,.073,.38,beam)
  if(chair)cyl(q,a,.87,-.192,.051,.84,oak,.011,.044)
 }
 board(q,0,.216,0,w-.09,.066,.074,oak)
 if(chair){
  for(const i of [-1,0,1])board(q,i*.111,.82,-.192,.057,.654,.064,oak,.007,.011)
  sector(q,0,.501,-.269,.626,.173,1.16,pi-1.16,.147,pine,.012)
  for(const s of S)ball(q,s*.223,1.27,-.19,.06,.061,.061,pine)
 }
 q.lift=h=>{q.position.y=h;return q}
 return q
}
function teacup(q,x,y,z,s=1){
 const p=group(q,x,y,z);p.scale.setScalar(s)
 cyl(p,0,.014,0,.172,.027,cream,.003,.12)
 rim(p,-.126,.136,0,.069,.019,glaze,.004)
 cyl(p,0,.128,0,.122,.211,glaze,.005,.083,0,36)
 cyl(p,0,.233,0,.108,.003,'#793710',.002)
 rim(p,0,.237,0,.121,.009,navy,.002,true)
 rim(p,0,.042,0,.087,.006,blue,.002,true)
 for(const u of [0,H,pi,-H]){
  const f=group(p);f.rotation.y=u
  for(let j=0;j<5;j++){
   const a=j*tau/5
   ball(f,.034*sin(a),.139+.034*cos(a),.102+.006*cos(a),.012,.022,.006,blue,0).rotation.z=-a
  }
  ball(f,0,.139,.107,.011,.011,.006,brass,0)
 }
}
function sponge(g,x,y,z,s,chocolate){
 const p=part(g,'cake',x,y,z);p.scale.setScalar(s)
 cyl(p,0,.031,0,.42,.062,cream,.006,.37,0,48)
 rim(p,0,.059,0,.41,.01,blue,.003,true)
 cyl(p,0,.191,0,.348,.252,chocolate?'#814022':'#e68b37',.006,.35,0,48)
 cyl(p,0,.184,0,.352,.056,chocolate?'#4e201a':cream,.003,.35,0,48)
 const icing=chocolate?'#62221c':glaze
 cyl(p,0,.32,0,.363,.064,icing,.005,.361,3,48)
 for(let i=0;i<22;i++){
  const a=tau*i/22,X=cos(a),Z=sin(a)
  ball(p,.318*X,.31,.318*Z,.055,.05+rand()*.068,.057,icing,.002)
  if(i%2===0){
   ball(p,.271*X,.364,.271*Z,.072,.052,.066,cream,.002)
   if(!chocolate){
    ball(p,.256*X,.409,.256*Z,.055,.081,.055,red,.004,3)
    for(let j=0;j<4;j++)ball(p,.309*X+.013*sin(4*j),.384+.017*j,.309*Z,.005,.007,.005,brass,0)
   }else ball(p,.27*X,.413,.27*Z,.04,.029,.033,pine,.003)
  }
 }
 return p
}
function dining(g){
 const p=g.table=part(g,'table')
 for(let i=-2;i<=2;i++)board(p,0,.797,i*.268,2.72,.166,.268,[oak,'#d47e3d',pine,'#ce7430',oak][i+2],.006,.012)
 for(const s of S){
  for(const t of S){
   const x=1.15*s,z=.48*t
   board(p,x,.366,z,.15,.732,.157,beam,.012,.018)
   for(const y of [.11,.57])board(p,x,y,z,.185,.086,.19,oak,.007,.012)
  }
  board(p,0,.643,s*.493,2.38,.146,.085,oak)
  board(p,1.16*s,.643,0,.085,.146,.99,oak)
 }
 const service=g.service=part(p,'table setting')
 const checks=[glaze,'#ef8c79','#b3332e']
 for(let i=0;i<7;i++)for(let j=0;j<18;j++){
  const x=.572+.111*i,z=-.61+j*.105
  const c=checks[i%2+j%2]
  if(j<13)box(service,x,.888,z,.111,.017,.105,c,0)
  else box(service,x,.835-(j-13)*.105,.693+.016*cos(i*2),.115,.108,.039,c,0)
 }
 g.bench=seat(g,0,1.05,2.23,false)
 g.chairs=S.map(s=>seat(g,.82*s,-.95,.59,true))
 g.cake=sponge(g,0,.88,0,1,false)
 g.torte=sponge(g,.96,.896,-.242,.69,true)
 teacup(service,-.595,.881,-.549,.73);teacup(service,-.986,.881,.45,.96)
 plates(service,-.86,.88,.086,2,.147)
 pot(service,-.592,.881,.55,.103,.21,cream)
}

function kitchen(g,loops){
 const fitted=part(g,'fitted')
 fireplace(fitted,loops);pantry(fitted);copper(g,loops);dining(g)
 for(const [x,l] of [[-3.69,1.56],[-3.51,1.07],[-2.44,.82],[.69,.87],[3.67,1.58]])vine(g,x,3.72,-1.42,l,loops)
 const sillPot=part(g,"sillPot")
 pot(sillPot,1.14,1.105,-2.406,.168,.204,clay)
 flowers(sillPot,1.14,1.29,-2.406,.83)
}
function nursery(g,loops){
 const q=g.crib=part(g,'crib',-.64,0,0)
 board(q,0,.29,0,1.85,.15,.94,beam,.012,.055)
 box(q,0,.43,0,1.73,.16,.86,cream,.008,.08)
 ball(q,-.55,.53,0,.29,.091,.35,glaze)
 for(const s of S){
  board(q,0,.99,.46*s,1.84,.093,.08,pine,.01,.031)
  board(q,.9*s,1.08,0,.09,.1,.94,pine,.01,.032)
  for(let i=-5;i<=5;i++)cyl(q,i*.15,.66,s*.46,.023,.63,oak,.005)
  for(let i=-2;i<=2;i++)cyl(q,s*.9,.69,i*.15,.023,.73,oak,.005)
  for(const t of S){
   cyl(q,.9*s,.59,.46*t,.054,1.18,oak,.009,.064)
   ball(q,.9*s,1.21,.46*t,.084,.084,.084,pine)
   cyl(q,.9*s,1.126,.46*t,.068,.049,brass)
  }
 }
 for(let i=0;i<5;i++)cyl(g,.51,.013+i*.004,.4,1.58-.082*i,.013,[navy,cream,blue,brass,'#428b9a'][i],.003,1.58-.082*i,0,56).scale.z*=.74
 nurseryDetails(g,q,loops)
 for(const y of [1.26,2.05,2.85]){
  shelf(g,-2.26,y,-1.73,2.83)
  books(g,-3.42,y,-1.73,6)
  pot(g,-1.25,y,-1.71,.19,.304,cream);flowers(g,-1.25,y+.286,-1.71)
 }
}


function lantern(g,x,y,z){
 const p=group(g,x,y,z)
 cyl(p,0,.35,0,.022,.68,navy)
 cyl(p,0,0,0,.11,.19,navy,.008,.26)
 cyl(p,0,-.256,0,.205,.34,'#ffcf68',.009,.163,2,8)
 for(const s of S)for(const t of S)cyl(p,.134*s,-.241,.134*t,.017,.37,dark)
 cyl(p,0,-.474,0,.21,.09,navy,.007,.108)
 ball(p,0,-.553,0,.045,.06,.045,brass)
}
function wings(g,bed,loops){
 for(const s of S){
  const wall=group(g,3.81*s,0,2.18);wall.rotation.y=-s*H
  for(let j=-2;j<=2;j++){
   board(wall,j*.81,.532,0,.807,1.064,.68,beam)
   for(let k=0;k<3;k++){
    board(wall,j*.81,.23+k*.319,.364,.76,.29,.08,oak,.008,.021)
    ball(wall,j*.81,.23+k*.319,.442,.05,.043,.05,brass)
   }
  }
  board(wall,0,1.12,0,4.18,.12,.84,pine,.011,.027)
  shelf(wall,0,2.21,-.1,3.98)
  for(let j=-2;j<=2;j++){
   if(j%2)books(wall,j*.79-.31,2.21,-.08,6)
   else {pot(wall,j*.79,2.21,-.1,.212,.42,cream);flowers(wall,j*.79,2.59,-.1,1.31)}
   pot(wall,j*.76,1.18,0,.22,.28+.28*rand(),pick([red,sage,blue,pine]),true)
  }
  lantern(g,s*2.95,3.32,1.86)
  vine(g,3.38*s,3.67,2.14,1.14,loops)
  vine(g,3.56*s,3.65,2.26,1.84,loops)
 }
 if(!bed){
  const a=group(g,2.74,0,2.86)
  cyl(a,0,.54,0,.34,1.08,oak,.012,.42,1,12)
  for(const h of [.14,.88,1.09])rim(a,0,h,0,.425-.076*h,.036,navy,.008,true)
  pot(a,0,1.1,0,.271,.401,clay);flowers(a,0,1.49,0,2.13)
 }
}
function star(g,x,y,z,r,c){
 const pts=[]
 for(let i=0;i<10;i++){
  const u=i*pi/5,a=i%2?r*.48:r;pts.push([x+a*sin(u),y+a*cos(u)])
 }
 return prism(g,pts,z-.021,.042,c,.005)
}
function bear(g,x,y,z,s){
 const b=group(g,x,y,z);b.scale.setScalar(s)
 ball(b,0,.234,0,.207,.242,.18,oak,.009)
 ball(b,0,.207,.075,.159,.174,.146,pine)
 ball(b,0,.533,0,.258,.236,.211,pine,.009)
 for(const t of S){
  ball(b,t*.194,.718,0,.099,.097,.083,oak)
  ball(b,t*.194,.718,.056,.06,.057,.036,'#ffb28c')
  ball(b,t*.089,.557,.193,.024,.03,.02,INK,0)
  ball(b,t*.182,.098,.162,.116,.105,.135,oak)
  ball(b,t*.182,.098,.262,.067,.06,.049,cream)
  ball(b,t*.227,.281,0,.084,.159,.085,oak).rotation.z=t*.5
  ball(b,t*.058,.368,.173,.079,.055,.037,red).rotation.z=t*.28
 }
 ball(b,0,.484,.201,.105,.079,.063,cream)
 ball(b,0,.509,.254,.044,.03,.022,INK)
 ball(b,0,.36,.194,.039,.04,.042,clay)
 return b
}
function duck(g,x,y,z,s){
 const p=group(g,x,y,z);p.scale.setScalar(s)
 ball(p,0,.112,0,.182,.125,.113,brass)
 ball(p,-.1,.249,0,.106,.109,.096,'#ffd347')
 for(const t of S){
  ball(p,-.143,.272,.083*t,.017,.02,.012,INK,0)
  ball(p,.031,.125,.094*t,.09,.061,.043,'#ffdf77')
  ball(p,-.218,.216,0,.079,.031,.067,clay)
 }
 return p
}
function nurseryDetails(g,q,loops){
 const m=g.mobile=part(g,'constellation',-.69,2.42,-.11)
 cyl(m,0,.81,0,.013,1.63,brass,.003)
 ball(m,0,0,0,.086,.086,.086,red)
 rim(m,0,-.214,0,.56,.024,pine,.005,true)
 for(let i=0;i<6;i++){
  const a=i*pi/3,x=.56*cos(a),z=.56*sin(a),h=.32+.14*sin(i*4)
  cord(m,[[0,0,0],[x,-.214,z],[x,-.214-h,z]],.007,dark,.001)
  ball(m,x,-.214,z,.048,.048,.048,blue)
  if(i%2===0)star(m,x,-.25-h,z,.144,brass)
  else {
   for(let j=-1;j<=1;j++)ball(m,x+.083*j,-.24-h-.028*Math.abs(j),z,.084,.105-.033*Math.abs(j),.063,glaze,.004)
  }
 }
 ball(m,0,-.31,0,.172,.172,.172,'#ffb436',.008)
 cyl(m,0,-.123,0,.009,.23,beam)
 rim(m,0,-.31,0,.221,.017,blue,.004,true).rotation.x=1.23
 loops.push(t=>m.rotation.y=t*.56)
 board(g,-2.245,.46,-1.68,2.84,.92,.615,beam)
 for(let i=-1;i<=1;i++)for(let k=0;k<2;k++){
  board(g,-2.24+i*.94,.275+k*.394,-1.345,.924,.375,.104,oak,.007,.023)
  ball(g,-2.24+i*.94,.275+k*.394,-1.26,.053,.053,.049,brass)
 }
 board(g,-2.235,.993,-1.64,2.97,.148,.76,pine,.01,.025)
 bear(g,-2.235,1.26,-1.69,.92);duck(g,-2.15,2.05,-1.681,1.54)
 for(let j=0;j<5;j++)cyl(g,-2.22,2.993+.088*j,-1.72,.293-.041*j,.116,[red,brass,sage,blue,red][j])
 cyl(g,-2.22,3.026,-1.72,.042,.23,beam)
 for(let i=0;i<2;i++)vine(g,-3.5+i*.22,3.7,-1.38,1.59-.55*i,loops)
 const chest=group(g,1.95,0,-1.2)
 board(chest,0,.33,0,1.18,.66,.72,blue,.01,.083)
 board(chest,0,.663,0,1.214,.095,.75,pine,.009,.042)
 for(const s of S)board(chest,.419*s,.342,.368,.087,.634,.045,navy)
 star(chest,0,.34,.38,.184,brass)
 bear(chest,.163,.71,0,1.04).rotation.y=-.38
 bear(g,-1.946,.002,.69,1.37).rotation.y=.52
 duck(g,1.73,.038,.588,1.12)
 for(const [i,j] of [[0,0],[1,0],[.5,1],[2.4,0]]){
  const b=group(g,1.857+i*.268,.14+j*.24,1.12)
  b.rotation.y=sin(i*8)*.5
  box(b,0,0,0,.235,.235,.235,[red,blue,brass,sage][Math.floor(i)+j],.005,.018)
  star(b,0,0,.123,.072,cream)
 }
 const quilt=group(q,.528,0,0)
 box(quilt,0,.544,0,.584,.098,.807,'#458aaa',.008,.047)
 for(const t of S)box(quilt,-.217+t*.034,.594,0,.031,.009,.741,cream,0)
 for(let i=-5;i<=5;i++){
  const x=.299+.04*i
  cord(q,[[x,.781,.323],[x,.99,.39],[x,1.05,.453],[x,1.01,.518],[x,.667,.542]],.029,Math.abs(i)===4?blue:glaze,0)
 }
}

// Each key stores camera xyz, attention xyz, vertical degrees and bank in radians.
// Both traversals of the wall use the centre of the clear aperture.
const routes={
 orchard:[
 [-1.63,4.96,-12.38, 1.52,1.7,-4.1, 60,.02],
 [-.75,4.35,-10.62, 1.85,1.68,-3.1, 63,-.1],
 [1.24,2.33,-8.35, 2.12,1.86,-2.48, 64,-.054],
 [2.14,1.62,-5.47, 1.56,1.68,-.3, 60,.06],
 [2.24,1.92,-2.5, .2,1.31,.16, 66,.106],
 [2.04,1.76,-.32, -.14,1.22,-.31, 62,.045],
 [1.75,1.36,1.85, -.29,1.18,-.54, 54,-.066],
 [.39,1.36,3.19, -.25,1.23,-.6, 42,-.034],
 [-.22,1.63,3.72, -.22,1.22,-.63, 41,0]],
 copper:[
 [.19,2.828,.135, -1.81,2.33,-1.66, 57,.058],
 [-.86,2.649,.034, -2.42,1.99,-1.74, 58,.1],
 [-1.8,2.54,-.203, -3.21,1.27,-1.91, 61,.045],
 [-2.915,2.036,-.245, -3.12,1.12,-1.78, 65,-.085],
 [-3.034,1.28,.303, -2.43,1.25,-1.44, 64,-.092],
 [-2.15,1.14,1.5, -.708,1.3,-.83, 55,-.031],
 [-1.46,1.53,2.71, -.16,1.29,-.8, 44,.024],
 [-.18,1.85,3.34, -.18,1.23,-.81, 41,0]],
 tea:[
 [-1.62,1.13,.74, -.77,1.08,.14, 54,-.065],
 [-1.16,1.217,.514, -.22,1.08,.09, 59,-.035],
 [-.674,1.404,.313, .34,1.114,.08, 60,.084],
 [-.036,1.596,.17, .88,1.05,.051, 62,.092],
 [.43,1.431,.38, 1.12,1.075,.03, 62,.022],
 [.78,1.17,.792, .66,1.161,-.266, 58,-.045],
 [.714,1.134,1.76, -.17,1.247,-.77, 48,-.058],
 [.138,1.36,2.745, -.18,1.28,-.81, 38,-.017],
 [-.18,1.427,2.676, -.18,1.259,-.83, 21.8,0]],
 round:[
 [5.78,4.859,-13.01, 2.32,1.96,-4.1, 60,-.078],
 [4.93,3.99,-10.52, 1.91,1.75,-3.12, 61,-.113],
 [3.67,1.83,-8.13, 1.58,1.84,-2.05, 63,-.021],
 [1.95,1.52,-5.2, 1.3,1.8,-1.03, 64,.088],
 [1.34,2.03,-2.01, -.526,.95,.13, 63,.095],
 [1.61,2.225,-.496, -.64,.828,.065, 61,.016],
 [1.58,1.926,1.39, -.46,.931,.026, 56,-.069],
 [.218,2.29,2.42, -.41,1.043,0, 51,-.045],
 [-.64,2.78,2.29, -.64,1.07,0, 53,0]],
 mobile:[
 [-2.99,1.566,-.871, -1.92,1.62,-1.73, 51,.045],
 [-2.339,1.896,-.458, -1.04,1.945,-.818, 56,.097],
 [-1.619,2.056,.249, -.662,1.927,-.04, 60,.032],
 [-1.103,2.214,.718, -.625,1.903,-.125, 59,-.093],
 [-.288,1.935,.884, -.645,1.319,-.091, 57,-.11],
 [.035,1.676,1.031, -.757,.807,-.001, 55,-.052],
 [-.292,1.755,1.328, -.64,.804,0, 47,.027],
 [-.64,1.828,.863, -.64,.783,0, 39,0]]
}
export const flights=Object.keys(routes)
const rails=new Map()
export function drone(name,p){
 if(!Object.hasOwn(routes,name))throw new RangeError('Unknown indoor flight '+name)
 if(!rails.has(name))rails.set(name,[0,3,6].map(i=>new T.CatmullRomCurve3(routes[name].map(row=>new V(...row.slice(i,i+3))),false,'catmullrom',.45)))
 const v=Math.min(1,Math.max(0,p)),u=v<.76?v/.88:1-(1-v)**2/.4224
 const [pos,look,lens]=rails.get(name).map(c=>c.getPoint(u).toArray())
 return {pos,look,fov:lens[0],roll:lens[1]}
}

function exterior(g,bed,loops){
 const z=bed?-2.42:-2.92
 const front=part(g,'facade',0,0,z);front.rotation.y=pi
 board(front,0,3.967,.06,9.17,.25,.18,dark,.017)
 for(const s of S){
  board(front,4.146*s,2,.094,.254,4.1,.253,beam,.016)
  board(front,3.58*s,3.37,.092,.163,1.59,.172,oak,.011).rotation.z=-s*.782
  const end=group(g,s*4.25,0,0);end.rotation.y=H
  prism(end,[[-6.49,4.07],[-1.31,6.14],[-z,4.07]],-.14,.29,pick(stones))
 }
 for(const s of S){
  const roof=group(g,0,5.12,1.31+s*3.02)
  roof.rotation.x=.328*s
  board(roof,0,0,0,9.6,.22,6.43,dark,.016)
  for(let i=0;i<11;i++)for(let j=0;j<16;j++)
   box(roof,(j-7.5)*.60,.172,(i-5)*.573,.6,.12,.587,pick([clay,'#b13d23','#eb7134','#cc4523']),.011).rotation.x=s*.074
 }
 box(g,-2.83,5.42,0,.85,2.56,.89,pick(stones),.019)
 box(g,-2.83,6.61,0,1.07,.193,1.1,cream)
 for(const a of S)cyl(g,-2.83+a*.226,6.966,0,.168,.55,clay)
 for(let j=0;j<7;j++)board(front,.55+j*.22,1.27,.088,.218,2.54,.153,j%2?red:'#ae2d22')
 for(let a of [.15,2.396])board(front,1.21,a,.171,1.6,.116,.088,beam)
 ball(front,1.72,1.17,.247,.083,.083,.091,brass)
 for(let j=0;j<3;j++)box(front,1.23,.082+j*.137,.81-j*.237,2.06,.163,.48,pick(stones))
 board(front,1.21,2.87,.47,2.33,.146,1.41,oak).rotation.x=.22
 for(const u of [.034,2.49])lantern(front,u,2.705,.383)
 for(let i=0;i<6;i++){
  const x=2.93+i*.57
  pot(front,x*.68+.5,0,.331,.25,.455,clay)
  flowers(front,x*.68+.5,.36,.339,1.66)
 }
 for(const x of [-3.73,-3.48,-.48,.01,2.83,3.41,3.97])vine(g,x,3.96,z-.34,1.2+rand()*1.66,loops)
 for(let i=-3;i<=3;i++)cottage(g,i*5.26,-.04,11+rand()*4,.91+rand()*.55)
 for(let i=-4;i<=4;i++){
  ball(g,i*6,-2,21,9,5+rand()*7,8,i%2?'#427a66':'#699647',.008)
  ball(g,i*6,-2,27,8,12+rand()*6,7,'#5d8199',.009)
 }
 box(g,0,-.456,12,48,.7,27,sage,0)
 for(const s of S)for(let i=0;i<7;i++){
  const x=s*(6+rand()*8),Z=-1+i*1.54,h=2+rand()*3
  cyl(g,x,h*.49,Z,.18,h,beam)
  for(let j=0;j<6;j++)ball(g,x+cos(j*4),h+.82*sin(j*3.6),Z+sin(j*4),1.27,1.42,1.21,pick([sage,'#517b25','#bbc238']),.008)
 }
}

// Distant grass tufts share one instanced fill and one instanced ink hull.
function meadow(room){
 const geo=new T.SphereGeometry(1,6,4),ink=inkMat(.007,'#415122')
 ink.vertexShader=ink.vertexShader.replace('modelViewMatrix*vec4(position','modelViewMatrix*instanceMatrix*vec4(position')
 .replace('normalMatrix*normal','normalMatrix*mat3(instanceMatrix)*normal').replace('minPx*px','minPx*px*.46')
 const count=1240,blades=new T.InstancedMesh(geo,cel('#ffffff'),count),edges=new T.InstancedMesh(geo,ink,count)
 edges.userData.ink=true
 const o=new T.Object3D(),color=new T.Color()
 for(let i=0;i<count;i++){
  const side=i%2?1:-1
  o.position.set(2.16+side*(2+rand()*4.8),-.062,-3.34-rand()*10)
  o.scale.set(.03+rand()*.053,.074+rand()*.246,.058)
  o.rotation.z=rand()*1.26-.63;o.updateMatrix()
  blades.setMatrixAt(i,o.matrix);edges.setMatrixAt(i,o.matrix)
  blades.setColorAt(i,color.set(pick(['#568627','#77a520','#aac237','#325823','#d4cf38'])))
 }
 room.add(blades,edges)
}

