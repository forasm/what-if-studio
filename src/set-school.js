import * as T from 'three'
import {cel,inkMat} from './ink.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI,sqrt,abs,max,min}=Math,H=PI/2,S=[-1,1],V=(...a)=>new T.Vector3(...a)
const oak=0x975130,walnut=0x583126,brass=0xf6ae44,iron=0x324561,cream=0xffedcb,red=0xc83726,blue=0x26658c,ink=0x201e30
let seed=71
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(rnd()*a.length)]
const put=(p,o,x=0,y=0,z=0)=>{p?.add(o);o.position.set(x,y,z);return o}
const group=(p,...v)=>put(p,new T.Group(),...v)
function pivot(p,...v){const g=group(p,...v);g.live=true;return g}
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,12,8),stone=new T.DodecahedronGeometry(),leafGeo=new T.SphereGeometry(1,6,4)
const colors=new Map(),pigment=c=>{if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
// Bake local transforms into indexed colour batches, retaining each live pivot.
// Finishes: 1 masonry, 2 timber, 3 lamp, 4 porcelain faces, 5 paving, 6 outdoor stone.
function shape(p,geo,x,y,z,c,w=.009,k=0){
 const o=put(p,new T.Object3D(),x,y,z);o.part={geo,c,w,k};return o
}
const scaled=(o,a,b,d)=>{o.scale.set(a,b,d);return o}
const box=(p,x,y,z,a,b,d,c,w=.009,k=0)=>scaled(shape(p,cube,x,y,z,c,w,k),a,b,d)
const wood=(p,x,y,z,a,b,d,c=oak,w=.01)=>box(p,x,y,z,a,b,d,c,w,2)
const round=(p,x,y,z,a,b,d,r,c,w=.01,k=0)=>shape(p,new RoundedBoxGeometry(a,b,d,2,r),x,y,z,c,w,k)
const ball=(p,x,y,z,a,b,d,c,w=.008,k=0)=>scaled(shape(p,orb,x,y,z,c,w,k),a,b,d)
const rock=(p,x,y,z,a,b,d,c,w=.005)=>scaled(shape(p,stone,x,y,z,c,w),a,b,d)
const cyl=(p,x,y,z,r,h,c,w=.007,b=r,k=0,n=16)=>shape(p,new T.CylinderGeometry(r,b,h,n),x,y,z,c,w,k)
const ring=(p,x,y,z,r,t,c,w=.005)=>shape(p,new T.TorusGeometry(r,t,7,24),x,y,z,c,w)
const path=(pts,C=T.Shape)=>new C(pts.map(q=>new T.Vector2(...q)))
function extr(p,s,z,d,c,w=.008,k=0){
 return shape(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:20}),0,0,z,c,w,k)
}
function rod(p,a,b,r,c,w=.004){
 const A=V(...a),B=V(...b),o=cyl(p,...V().lerpVectors(A,B,.5).toArray(),r,A.distanceTo(B),c,w,r,0,8)
 o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return o
}
function line(p,pts,r,c,w=0){
 return shape(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),pts.length*3,r,6),0,0,0,c,w)
}
function surface(){
 const data=new Uint8Array(256*256);for(let i=0;i<data.length;i++)data[i]=rnd()*255
 const grain=new T.DataTexture(data,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter;grain.generateMipmaps=grain.needsUpdate=true
 const mat=cel('white',{vertexColors:true,toneMapped:false})
 mat.onBeforeCompile=s=>{
 s.uniforms.paper={value:grain}
 const vary='varying vec3 wp; varying vec3 wn; flat varying float finish;\n'
 s.vertexShader=vary+'attribute float kind;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 point=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 point=instanceMatrix*point;
 #endif
 wp=(modelMatrix*point).xyz;wn=inverseTransformDirection(transformedNormal,viewMatrix);finish=kind;`)
 s.fragmentShader=vary+'uniform sampler2D paper;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 n=normalize(wn);
 vec3 base=diffuseColor.rgb;
 vec2 uv=abs(n.y)>.72?wp.xz:vec2(abs(n.z)>.65?wp.x:wp.z,wp.y);
 float noise=texture2D(paper,uv*.19).r-.5;
 float fine=texture2D(paper,uv*.87).r-.5;
 float rough=texture2D(paper,uv*.036).r-.5;
 float sun=smoothstep(.01,.56,reflectedLight.directDiffuse.r/max(.001,base.r));
 float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
 float ao=.58+.42*smoothstep(0.,.57,wp.y+.5*abs(n.y));
 float tone=.93+.13*n.y+.11*rough+.12*noise+.075*fine;
 if(finish==1.||finish==5.||finish==6.){
   vec2 brick=uv/(finish==5.?vec2(.83,.56):finish==6.?vec2(.62,.29):vec2(.94,.46));
   brick+=.004*noise+.008*rough;
   brick.x+=floor(brick.y)*.5;
   vec2 st=fract(brick);
   float v=texture2D(paper,(floor(brick)+.5)/256.).r;
   tone+=.23*(v-.5)+.15*rough+.09*noise;
   vec2 dist=min(st,1.-st)*vec2(2.,1.);
   float seam=min(dist.x,dist.y),aa=min(.04,fwidth(seam));
   tone*=.25+.75*smoothstep(.012,.022+aa*.55,seam);
   tone+=.17*(1.-smoothstep(.018,.033+aa,seam))*step(.5,st.y);
 }else if(finish==2.){
   tone+=.33*(texture2D(paper,uv*vec2(.012,.28)+.0025*rough).r-.5);
 }
 if(finish==5.)tone*=.91;
 if(finish==1.||finish==5.||finish==2.){
   float warm=max(0.,1.-abs(wp.y-3.55)*.51);
   tone+=.07*warm;
 }
 if(finish==1.&&abs(n.z)>.9)tone*=.84+.23*smoothstep(0.,3.8,wp.y);
 vec3 shade=vec3(.246,.299,.495)+vec3(.095,.032,.012)*max(n.z,0.);
 vec3 lit=base*vec3(1.52,1.085,.67)+vec3(.055,.023,.004);
 outgoingLight=mix(base*shade+vec3(.002,.006,.023),lit,sun)*ao*tone;
 outgoingLight+=edge*sun*vec3(.33,.155,.04);
 if(finish==3.)outgoingLight=base*1.34;
 if(finish==4.)outgoingLight=mix(vec3(.82,.84,.93),vec3(1.,.957,.87),clamp(.85+.8*n.y+sun,0.,1.))*base;
 outgoingLight=mix(outgoingLight,vec3(.55,.68,.76),.44*smoothstep(11.,44.,length(vViewPosition)));
 #include <opaque_fragment>`)
 }
 return mat
}
function pen(){
 const m=inkMat(.01,0x20192a)
 m.vertexShader='attribute float width;attribute vec3 outline;\n'+m.vertexShader.replace('normalMatrix*normal','normalMatrix*outline').replace('max(w,minPx*px)','(width>0.?max(width,min(width*2.0,minPx*px*.94)):0.)')
 return m
}
let paint,stroke
function bake(root){
 root.updateWorldMatrix(true,true)
 function batch(g){
  const items=[],keep=[],inv=g.matrixWorld.clone().invert()
  let nv=0,ni=0
  function walk(o){
   if(o.live||o.isMesh||o.isPoints){keep.push(o);return}
   if(o.part){const {geo}=o.part;items.push(o);nv+=geo.attributes.position.count;ni+=geo.index?.count??geo.attributes.position.count}
   o.children.forEach(walk)
  }
  g.children.forEach(walk)
  for(const a of keep)if(a.parent!==g)g.attach(a)
  for(const a of [...g.children])if(!keep.includes(a))g.remove(a)
  for(const a of keep)if(a.live)batch(a)
  if(!nv)return
  const geo=new T.BufferGeometry(),ix=new (nv>65535?Uint32Array:Uint16Array)(ni)
  const attr=(name,size)=>{const a=new Float32Array(nv*size);geo.setAttribute(name,new T.BufferAttribute(a,size));return a}
  const P=attr('position',3),N=attr('normal',3),O=attr('outline',3),C=attr('color',3),K=attr('kind',1),W=attr('width',1)
  const v=V(),mat=new T.Matrix4(),nm=new T.Matrix3(),r=new T.Quaternion()
  let j=0,i=0,hasInk=false
  for(const o of items){
   const {geo:b,c,w,k}=o.part,{position:p,normal:n}=b.attributes
   mat.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(mat);mat.decompose(v,r,v)
   const rgb=pigment(c);hasInk||=!!w
   const count=b.index?.count??p.count
   for(let a=0;a<count;a++)ix[j++]=i+(b.index?b.index.array[a]:a)
   for(let a=0;a<p.count;a++,i++){
    v.fromBufferAttribute(p,a).applyMatrix4(mat).toArray(P,3*i)
    v.fromBufferAttribute(n,a).applyNormalMatrix(nm).toArray(N,3*i)
    if(b===cube||b===stone)v.fromBufferAttribute(p,a).normalize().applyQuaternion(r)
    v.toArray(O,3*i);rgb.toArray(C,3*i);K[i]=k;W[i]=w
   }
  }
  geo.setIndex(new T.BufferAttribute(ix,1))
  const m=put(g,new T.Mesh(geo,paint));m.castShadow=m.receiveShadow=true
  if(hasInk){const l=put(m,new T.Mesh(geo,stroke));l.userData.ink=true}
 }
 batch(root)
}
const rigs=new WeakMap()
export function light(scene,name,opts={}){
 let old=rigs.get(scene)
 if(old){scene.remove(...old);old[1].shadow.dispose()}
 const a=new T.AmbientLight(0xfff9f3,PI*.89),sun=new T.DirectionalLight(0xffdea5,PI*.85)
 const dir=opts.dir||(name==='hospital'?[-.63,.49,-1]:name==='hallway'?[-1,.47,.74]:[-1,.48,.43])
 sun.position.set(...dir).normalize().multiplyScalar(26);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00028;sun.shadow.normalBias=.014;sun.shadow.radius=1.2
 const d=name==='hospital'?8:10
 Object.assign(sun.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:1,far:56})
 sun.shadow.camera.updateProjectionMatrix()
 const lights=[a,sun,sun.target];rigs.set(scene,lights);scene.add(...lights);scene.background=new T.Color(0xffc588)
 return sun
}
function place(name,camera,aim,spots){
 const g=group();g.name=name;g.spots={lead:[0,0,0],camera,aim,fov:36,...spots}
 g.light=(s,o,b)=>light(s,name,typeof o==='string'?b:o)
 g.loops=[];g.tick=t=>{for(const fn of g.loops)fn(t)}
 return g
}


function sky(root){
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:`varying vec3 ray;
 float ridge(float a){return sin(a)*.045+sin(a*3.8)*.024+sin(a*9.)*.015+sin(a*31.)*.003+sin(a*67.)*.001;}
 void main(){
 vec3 d=normalize(ray);float h=d.y,a=atan(d.x,-d.z);
 vec3 c=mix(vec3(1.,.58,.31),vec3(.032,.46,.65),smoothstep(.052,.29,h));
 float cloud=sin(80.*h+4.*a+sin(6.*a))+.35*sin(200.*h+11.*a)+.6*sin(17.*a);
 c=mix(c,vec3(1.,.73,.46),smoothstep(1.42,1.63,cloud)*.74);
 float ds=min(distance(d,normalize(vec3(-.123,.102,-1.)))-.036,distance(d,normalize(vec3(.012,.175,-1.)))-.018);
 c+=vec3(.38,.26,.045)*exp(-max(ds,0.)*18.);
 c=mix(vec3(1.,.94,.42),c,smoothstep(0.,.002,ds));
 if(h<.028+ridge(8.*a+2.))c=vec3(.27,.39,.53);
 if(h<-.009+ridge(11.*a))c=vec3(.1,.29,.34);
 if(h<-.072+ridge(17.*a))c=vec3(.22,.38,.16);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
 const m=put(root,new T.Mesh(new T.SphereGeometry(60,40,24),mat));m.frustumCulled=false;m.renderOrder=-10
}
function arch(x,r,y,b=0,C=T.Shape){
 const a=new C();a.moveTo(x-r,b);a.lineTo(x+r,b);a.lineTo(x+r,y);a.absarc(x,y,r,0,PI,false);a.closePath();return a
}
function surround(p,x,y,z,r,b=0,c=0xe3bb83){
 const g=group(p,x,y,z),d=r*.16+.05
 for(const s of S)for(let j=0;j<5;j++)box(g,s*(r+d*.5),(b-y)*(j+.5)/5,0,d,(y-b)/5-.01,.29,c)
 for(let j=0;j<13;j++){
  const a=j*PI/13,u=(j+1)*PI/13-.008,R=r+d*(j===6?1.32:1)
  extr(g,path([[r*cos(a),r*sin(a)],[R*cos(a),R*sin(a)],[R*cos(u),R*sin(u)],[r*cos(u),r*sin(u)]]),-.14,.29,c)
 }
}
function sprig(p,x,y,z,s=1,flowers=false,count=18){
 for(let i=0;i<count;i++){
  const a=i*2.4,R=s*(.1+rnd()*.35),X=x+R*cos(a),Z=z+R*sin(a),Y=y+s*(.38*rnd()+.07)
  const o=scaled(shape(p,leafGeo,X,Y,Z,pick([0x83952a,0xb9bc29,0x547727,0x42632c]),.004),s*.097,s*.232,s*.058)
  o.rotation.set(sin(a)*1.2,a,cos(a))
  if(flowers&&i%3===0){
   for(let j=0;j<5;j++)ball(p,X+.054*s*cos(j*1.26),Y+.12*s+.054*s*sin(j*1.26),Z,.048*s,.047*s,.035*s,i%2?cream:0xff6061,0)
   ball(p,X,Y+.12*s,Z+.03*s,.04*s,.04*s,.04*s,brass,0)
  }
 }
}
function contact(p,x,y,z,w,d){
 const o=shape(p,new T.CircleGeometry(1,24),x,y+.002,z,0x53403a,0,0)
 o.scale.set(w,d,1);o.rotation.x=-H
}
function pot(root,p,x,y,z,s=1){
 contact(p,x,y,z,.26*s,.225*s)
 cyl(p,x,y+.23*s,z,.27*s,.46*s,0xc45f35,.009,.19*s)
 cyl(p,x,y+.45*s,z,.3*s,.09*s,0xef9252)
 const g=pivot(p,x,y+.45*s,z);sprig(g,0,0,0,s,true,21)
 root.loops.push(t=>g.rotation.z=.105*sin(t*2+x+z))
}
function fabric(root,p,x,y,z,w,h,c,folds=3){
 const g=pivot(p,x,y,z)
 for(let j=0;j<3;j++){
  const geo=new T.PlaneGeometry(w,h,24,12);if(j===1){geo.scale(-1,1,1);geo.rotateY(PI)}
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)/w+.5,v=.5-pos.getY(i)/h,f=j===2?.86+.05*v:v
   pos.setXYZ(i,(u-.5)*w,-f*h-.06*sin(u*PI),.055*sin(u*folds*6.28+f)+f*f*.11+(j===2?.006:0))
  }
  geo.computeVertexNormals();shape(g,geo,0,0,0,j===2?blue:c,0)
 }
 root.loops.push(t=>g.rotation.x=.16*sin(t*2.1+x*2)+.055*cos(t*3+z))
}
function clothes(root,p,x,y,z){
 for(const s of S)wood(p,x+2.97*s,(y-2.9)/2,z,.105,y+3.36,.105,walnut);rod(p,[x-3,y,z],[x+3,y,z],.014,walnut)
 for(const a of [-1.7,-.6,.57,1.68]){
  fabric(root,p,x+a,y,z,.97,.92+.16*sin(a),0xfff6db)
  for(const s of S)wood(p,x+a+s*.41,y,z,.05,.2,.065,0xcd8347)
 }
}
function cottage(p,x,y,z,near,roofs){
 const g=group(p,x,y,z),c=pick([0xffd697,0xd1b890,0xe7cca0,0xe3b47e])
 g.rotation.y=(rnd()-.5)*.48;box(g,0,-.58,0,4,6,3.6,c,.02,6)
 extr(g,path([[-2,2.42],[2,2.42],[0,3.79]]),-1.8,3.6,c,.014,6)
 const door=pick([blue,red])
 extr(g,arch(0,.42,1.16),1.8,.12,door)
 ball(g,.24,.67,1.94,.067,.067,.06,brass)
 for(const s of S){
  const roof=group(g,s*1.08,3.08,0);roof.rotation.z=-s*.59
  wood(roof,0,0,0,2.69,.16,4.12,0xab3b23,.02)
  roofs.push([roof,s])
  for(const side of S){
   const w=group(g,s*1.22,1.48,side*1.83);if(side<0)w.rotation.y=PI
   box(w,0,0,0,.69,.98,.1,walnut);box(w,0,0,.05,.55,.82,.04,iron)
   for(const j of S)wood(w,j*.5,0,.05,.29,.94,.08,door)
   wood(w,0,0,.11,.045,.9,.035,brass,0);wood(w,0,0,.11,.58,.04,.03,brass,0)
   wood(w,0,-.48,.15,.89,.14,.34)
   if(near)sprig(w,0,-.48,.21,.69,false,12)
  }
 }
 box(g,1.34,3.27,.55,.59,1.65,.6,c,.014,6)
 box(g,1.34,4.1,.55,.72,.17,.74,cream)
 for(const s of S)cyl(g,1.34+.14*s,4.32,.55,.105,.34,0xb54c26)
}
// Roofs share one pair of draws per town, including the ink hull.
function tiles(p,roofs){
 const proto=group()
 for(let a=0;a<7;a++)for(let b=0;b<11;b++)
  box(proto,(a-3)*.38,.117,(b-5)*.375,.395,.097,.365,pick([0xff7031,0xec632b,0xda4824,0xc83d1f]),.012).rotation.z=.13
 bake(proto)
 const geo=proto.children[0].geometry
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert()
 const penTiles=stroke.clone()
 penTiles.vertexShader=penTiles.vertexShader.replace('modelViewMatrix*vec4','modelViewMatrix*instanceMatrix*vec4').replace('normalMatrix*outline','normalMatrix*mat3(instanceMatrix)*outline')
 for(const mat of [paint,penTiles]){
  const m=put(p,new T.InstancedMesh(geo,mat,roofs.length))
  m.castShadow=m.receiveShadow=mat===paint
  m.userData.ink=mat!==paint
  roofs.forEach(([roof,s],i)=>{
   const local=inv.clone().multiply(roof.matrixWorld)
   if(s<0)local.multiply(new T.Matrix4().makeRotationY(PI))
   m.setMatrixAt(i,local)
  })
 }
}
function town(root,p){
 const roofs=[]
 sky(p)
 box(p,0,-4.4,-20,80,2,44,0x88a442,0)
 for(let j=0;j<5;j++)for(let i=-4;i<=4;i++){
  if(!i&&j<2)continue
  const x=i*4.9+(j%2)*.86,y=j<2?-2.95:-3.67+(j-2)*.82+rnd()*1.3,z=-6-j*5.4+rnd()*.44
  cottage(p,x,y,z,j<2&&abs(i)<=2,roofs)
  for(let a=0;a<7;a++)rock(p,x+2.38+.65*cos(a),y+1.7*rnd()+1.52,z+1.18*sin(a),.81,.86,.78,pick([0x548424,0x809a29,0xaaa729,0x466629]),.012)
  if(j<3&&i%2&&i!==-1){
   for(let a=0;a<5;a++){
    const puff=pivot(p);ball(puff,0,0,0,.26,.19,.21,0xffebcb,0,3)
    root.loops.push(t=>{const q=(a+t*.87)%5;puff.position.set(x+1.34+q*q*.04,y+4.42+q*.21,z+.55);puff.scale.setScalar((.53+q*.25)*min(1,5-q))})
   }
  }
 }
 tiles(p,roofs)
 // Terraced bell tower and cypresses above the valley.
 for(const [x,z,y] of [[-9.3,-29,6.55],[-12.4,-33,5.47],[8.2,-32,4.33]]){
  box(p,x,y/2-1,z,1.83,y+2,1.83,0xffcf93,.017,6)
  box(p,x,y,z,2.12,.29,2.12,cream,.025)
  cyl(p,x,y+1.41,z,.035,2.77,red,.016,1.56,0,4).rotation.y=.785
  const face=group(p,x,y-1.66,z+.93)
  extr(face,arch(0,.42,.69),0,.031,iron)
  rod(p,[x,y+2.6,z],[x,y+3.42,z],.035,brass)
  ball(p,x,y+3.42,z,.105,.105,.105,brass)
 }
 for(let i=0;i<24;i++){
  const x=(rnd()-.5)*39,z=-17-16*rnd()
  rock(p,x,1.23,z,.44,1.62+rnd()*1.92,.46,0x315c3a,.014)
 }
 for(const s of S){
  box(p,2.29*s,-1.9,-8,.32,2.28,11,0xe0bc82,.02,1)
  for(let j=0;j<8;j++)sprig(p,2.29*s,-.81,-3.4-j*1.28,1.4,false)
  box(p,1.75*s,-.2,-10,.59,3.32,.7,0xe4b681,.012,6)
  box(p,1.75*s,1.43,-10,.75,.19,.84,cream)
  cyl(p,1.75*s,1.7,-10,.195,.48,red)
 }
 for(let i=0;i<22;i++)box(p,0,-1.14-.108*i,-3.2-i*.55,4.3,.26,.55,0xe9bc82)
 clothes(root,p,0,3.52,-6.5);clothes(root,p,.1,1.03,-13.6)
 for(let i=0;i<6;i++){
  const bird=pivot(p),wings=S.map(s=>{const wing=pivot(bird);ball(wing,s*.23,0,0,.26,.037,.122,ink,0);return wing})
  root.loops.push(t=>{bird.position.set((t*2.8+i*1.16)%32-16,4.6+.55*sin(t+i),-16-i*1.15);wings.forEach((w,j)=>w.rotation.z=S[j]*.84*sin(7*t+i))})
 }
}
function lamp(root,p,x,y,z,h){
 rod(p,[x,h,z],[x,y+.57,z],.018,ink)
 for(let j=0;j<6;j++){
  const a=j*PI/3,X=x+.33*cos(a),Z=z+.33*sin(a)
  if(j%2)rod(p,[x,y+.62,z],[X,y+.18,Z],.018,ink)
  rod(p,[X,y-.17,Z],[X,y+.17,Z],.023,ink)
 }
 for(const s of S)cyl(p,x,y+s*.16,z,.373,.062,iron,.009,.373,0,12)
 cyl(p,x,y,z,.327,.31,0xffbd44,0,.327,3,12)
 const flame=pivot(p,x,y-.225,z)
 ball(flame,0,0,0,.084,.11,.084,brass,.004,3)
 root.loops.push(t=>flame.scale.y=1+.14*sin(t*12+x))
}
function shell(root,w,h,back,front,side=true){
 box(root,0,-.14,(front+back)/2,2*w,.28,front-back,0xd7b493,.006,5)
 wood(root,0,h+.12,(front+back)/2,2*w,.24,front-back,walnut)
 box(root,0,h/2,front,2*w,h,.36,0xdcb88a,.01,1)
 box(root,w,h/2,(front+back)/2,.38,h,front-back,0xdcb88a,.01,1)
 for(let z=back+.3;z<front;z+=3.22){
  wood(root,0,h-.14,z,2*w,.29,.26)
  for(const s of S){
   wood(root,s*(w-.26),h/2,z,.2,h,.24,walnut)
   wood(root,s*(w-.74),h-.63,z,.21,1.52,.2).rotation.z=-s*.8
  }
 }
 if(!side){box(root,-w,h/2,(front+back)/2,.38,h,front-back,0xdcb88a,.01,1);return}
 const wall=group(root,-w,0,back);wall.rotation.y=H
 const length=front-back,a=path([[-length,0],[0,0],[0,h],[-length,h]])
 for(let d=1.9;d<length-1.24;d+=3.22){
  a.holes.push(arch(-d,1.22,2.85,.8,T.Path));surround(wall,-d,2.85,.17,1.22,.8)
  box(wall,-d,.77,.16,2.89,.17,.65,0xeccb91)
  for(const x of [-.46,.46])wood(wall,-d+x,2.39,0,.068,3.18,.11,walnut)
  for(const y of [1.96,2.87])wood(wall,-d,y,0,2.43,.067,.11,walnut)
  pot(root,wall,-d+.87,.87,.26,.68)
 }
 extr(wall,a,-.19,.38,0xe0b783,.012,1)
 const out=group(root,-w+2,0,2.4);out.rotation.y=H;town(root,out)
}


function bottle(p,x,y,z,s,c){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 cyl(g,0,.136,0,.096,.272,c)
 ball(g,0,.267,0,.096,.064,.096,c)
 cyl(g,0,.334,0,.046,.093,c)
 cyl(g,0,.393,0,.062,.045,brass)
 cyl(g,0,.138,0,.099,.12,cream,.002)
 for(const a of [0,H])box(g,0,.14,.102,.023,.079,.007,red,0).rotation.z=a
 ball(g,-.054,.247,.075,.012,.052,.008,0xffe49c,0,3)
}
function glove(){
 const g=pivot();g.name='glove'
 const steel=0x58789c,joint=0x23334d
 for(let i=0;i<3;i++)cyl(g,0,.05+i*.068,0,.145-i*.013,.066,i===1?brass:steel,.006,.155-i*.011)
 round(g,0,.283,0,.304,.23,.164,.056,steel)
 for(const s of S)ball(g,s*.113,.25,.083,.017,.017,.012,brass,.003)
 const fingers=[]
 for(let i=0;i<5;i++){
  const f=pivot(g,i===4?-.136:(i-1.5)*.075,i===4?.249:.385,0)
  if(i===4)f.rotation.z=.75
  const b=pivot(f,0,i===0?.135:.082,0);fingers.push([f,b])
  for(const a of [f,b]){
   const l=a===f?b.position.y:i===0?.146:.092
   ball(a,0,0,0,.037,.037,.037,joint,.004)
   cyl(a,0,l*.5,0,.035,l*.85,steel,.004,.041)
   ball(a,0,l*.52,.037,.009,.021,.005,0xb8d3dc,0)
   if(a===b)ball(a,0,l*.9,0,.034,.035,.034,steel,.004)
  }
 }
 g.bend=x=>{fingers.forEach(([a,b],i)=>{a.rotation.x=i?.94:-x*.22;b.rotation.x=i?1.19:-x*1.55});return g}
 return g.bend(0)
}
function ward(){
 const root=place('hospital',[2.65,1.83,4.69],[0,1.24,-.25],{lead:[-1.57,0,.08],patient:[-.65,.85,0],visitor:[1.54,0,.32]})
 shell(root,4.45,4.7,-2.32,6.15,false)
 const a=path([[-4.45,0],[4.45,0],[4.45,4.7],[-4.45,4.7]]),x=-1.23
 a.holes.push(arch(x,1.51,2.45,1.07,T.Path));extr(root,a,-2.47,.39,0xe6b98c,.01,1)
 surround(root,x,2.45,-2.06,1.51,1.07)
 box(root,x,1.02,-2.15,3.54,.16,.94,0xffd299,.014,1)
 town(root,root)
 const win=root.window=pivot(root,x,0,-2.06)
 for(const s of S){
  const g=group(win,s*1.48,0,0);g.rotation.y=-s*1.48
  for(const X of [0,.67,1.39])wood(g,-s*X,1.79,0,.067,1.39,.095)
  for(const y of [1.12,1.79,2.46])wood(g,-s*.7,y,0,1.45,.07,.095)
  ball(g,-s*1.3,1.65,.074,.04,.05,.06,brass)
 }
 for(let i=0;i<12;i++)sprig(root,-2.96+.088*i,1.86+i*.202,-1.78,.56,false,9)
 pot(root,root,-2.32,1.12,-1.89,.53)
 // Linen cupboard, open apothecary shelves and a brass instrument cart.
 for(const X of [1.48,3.25]){
  wood(root,X,.58,-1.74,1.73,1.16,.69)
  wood(root,X,1.93,-2.02,1.7,1.58,.11,walnut)
  for(const s of S){
   wood(root,X+s*.403,.57,-1.38,.768,.96,.087,0xbf703c)
   ball(root,X+s*.12,.66,-1.3,.046,.047,.048,brass)
   wood(root,X+s*.81,1.99,-1.77,.085,1.71,.55)
  }
  for(let j=0;j<4;j++){
   const y=1.18+.55*j
   wood(root,X,y,-1.75,1.75,.072,.64,0xb56a37)
   if(j===3){pot(root,root,X,y+.042,-1.73,.65);continue}
   if(j===0||j===2&&X>2){
    for(let n=0;n<3;n++)round(root,X-.22,y+.117+n*.13,-1.66,.85,.136,.44,.061,n===1?0xb9d5de:cream,.004)
    bottle(root,X+.48,y+.04,-1.6,1,blue)
   }else for(let n=0;n<5;n++)bottle(root,X-.62+n*.31,y+.04,-1.62,.67+rnd()*.46,pick([0x9d4518,0x368b86,0x536890]))
  }
 }
 rod(root,[3.7,3.28,-1.19],[3.7,3.28,2.7],.035,brass)
 const curtain=group(root,3.7,0,0);curtain.rotation.y=H
 fabric(root,curtain,.38,3.2,0,2.45,2.92,blue,8)
 for(let j=0;j<9;j++)ring(root,3.7,3.24,-1.53+j*.29,.079,.014,brass).rotation.y=H
 const cart=root.cart=pivot(root,-2.28,0,.77)
 for(const y of [.26,1.04])box(cart,0,y,0,1.01,.07,.66,0x879bad)
 for(const s of S)for(const a of S){
  cyl(cart,s*.45,.65,a*.272,.027,1.19,brass)
  ball(cart,s*.45,.091,a*.272,.089,.088,.054,ink)
 }
 const tools=root.tools=pivot(cart)
 for(let i=0;i<3;i++)bottle(tools,-.33+i*.28,1.08,-.1,1.33-i*.19,i?0x589699:0x9a4219)
 cyl(tools,.32,1.2,.156,.106,.26,iron)
 for(const s of S){rod(tools,[.32,1.26,.15],[.32+s*.065,1.55,.15],.013,cream);ring(tools,.32+s*.073,1.59,.15,.044,.01,brass)}
 fabric(root,cart,0,1.075,.33,.51,.57,cream)
 root.glove=put(root,glove(),1.366,1.364,-1.39);root.glove.rotation.z=H
 const bed=root.bed=pivot(root)
 contact(bed,0,0,0,1.31,.69)
 wood(bed,0,.452,0,2.46,.188,1.19,oak,.016)
 round(bed,0,.665,0,2.39,.255,1.12,.109,cream)
 round(bed,.464,.782,0,1.39,.139,1.17,.061,0xffdfad)
 for(const a of [-.106,-.047,.99,1.05])round(bed,a,.785,0,.032,.155,1.185,.014,0x497ba7,.002)
 round(bed,-.775,.812,0,.785,.216,1.065,.105,0xfff1cd).rotation.z=-.115
 for(const s of S){
  const g=group(bed,s*1.178,0,0);g.rotation.y=H
  const y=s===1?.86:1.12
  for(const j of S){
   cyl(g,j*.56,y/2,0,.062,y,oak,.01)
   cyl(g,j*.56,y-.068,0,.068,.066,brass)
   ball(g,j*.56,y+.038,0,.085,.085,.085,0xc27536)
   ball(g,j*.56,.068,0,.077,.077,.077,iron)
  }
  const pts=Array.from({length:13},(_,i)=>[(i-6)*.088,y+.133*sin(i*PI/12)])
  extr(g,path([[-.528,.46],...pts,[.528,.46]]),-.047,.094,oak,.011,2)
  line(g,pts.map(([X,Y])=>[X,Y,0]),.052,0xcc7536,.007)
 }
 wood(bed,0,.88,-.573,2.36,.078,.082,0xc6793b)
 for(let i=-5;i<=5;i++)cyl(bed,i*.199,.698,-.573,.027,.364,oak)
 lamp(root,root,1.45,3.34,2.88,4.7)
 // Beeswax tapers in the top shelf's brass sockets.
 for(let i=0;i<3;i++){
  const X=.89+i*.17,Y=2.89+.108*sin(i*4)+.3,Z=-1.61
  cyl(root,X,2.923,Z,.075,.086,brass)
  cyl(root,X,(2.96+Y)/2,Z,.04,Y-2.96,cream,.004)
  const wick=pivot(root,X,Y,Z)
  ball(wick,0,.071,0,.041,.086,.041,0xff872b,0,3)
  ball(wick,0,.049,.022,.027,.045,.027,0xffed83,0,3)
  root.loops.push(t=>{wick.rotation.z=.18*sin(6*t+i);wick.scale.y=.92+.15*cos(t*14+i)})
 }
 pot(root,root,2.64,0,2.09,1.35)
 return root
}
export async function build(THREE_unused){
 seed=71;paint=surface();stroke=pen()
 const places={hospital:ward(),hallway:hall(),lunch:dining()}
 for(const g of Object.values(places)){bake(g);g.tick(0)}
 places.props={glove:places.hospital.glove}
 return {places,drone,light}
}


function gate(root,wooden){
 const hinge=pivot(root,-.19,0,-1.3),g=group(hinge,1.32,0,0),d=wooden?.085:.26
 hinge.name=wooden?'wood':'iron-900kg';hinge.open=r=>{hinge.rotation.y=-r;return hinge}
 extr(g,arch(0,1.31,2.32,.015),-d,d,wooden?0xd88641:0x3b5872,.017,wooden?2:0)
 for(const s of S){
  const face=group(g,0,0,s>0?0:-d);if(s<0)face.rotation.y=PI
  for(let i=-3;i<=3;i++){
   const x=i*.33,h=2.32+sqrt(1.31**2-x*x)
   box(face,x,h/2,.008,.018,h,.012,wooden?walnut:ink,0)
   box(face,x+.02,h/2,.007,.013,h,.008,wooden?0xf6b765:0x6b90ab,0)
  }
  for(const y of [.51,2.41]){
   box(face,0,y,.048,2.59,.205,.086,wooden?oak:ink)
   for(let i=-4;i<=4;i++)ball(face,i*.282,y,.101,.042,.042,.031,brass)
  }
  ball(face,s*.54,1.51,.063,.15,.196,.067,iron)
  ring(face,s*.54,1.34,.203,.188,.043,brass)
  ring(face,s*.54,1.53,.162,.081,.033,brass).rotation.y=H
  ring(face,0,2.96,.055,.325,.038,brass)
  for(const j of S)wood(face,j*.098,2.96,.083,.18,.239,.035,cream).rotation.z=j*.195
 }
 for(const y of [.5,1.55,2.42])cyl(hinge,0,y,0,.09,.37,brass)
 return hinge
}
function banner(p,x,y,z,c){
 const g=group(p,x,y,z)
 rod(g,[-.64,0,0],[.64,0,0],.041,brass)
 for(const s of S)ball(g,.65*s,0,0,.073,.073,.073,brass)
 for(const [d,col] of [[0,brass],[.045,c]])extr(g,path([[-.48+d,0],[.48-d,0],[.48-d,-1.87+d*2],[0,-1.52+d*2],[-.48+d,-1.87+d*2]]),d*.4,.018,col)
 ring(g,0,-.73,.061,.27,.034,brass)
 for(const s of S)wood(g,s*.084,-.72,.074,.16,.196,.02,cream).rotation.z=s*.21
}
function hall(){
 const root=place('hallway',[-1.3,1.44,6.8],[0,1.71,-.55],{lead:[1.77,0,-.45],handle:[1.67,1.34,-1.097],through:[1.13,0,-2.2]})
 shell(root,4.85,5.45,-8,12)
 const wall=path([[-1.77,0],[4.85,0],[4.85,5.45],[-1.77,5.45]])
 wall.holes.push(arch(1.13,1.35,2.32,.001,T.Path))
 extr(root,wall,-1.73,.38,0xfbd299,.012,1)
 surround(root,1.13,2.32,-1.34,1.35)
 box(root,-3.19,4.74,-1.55,2.94,1.42,.4,0xffd59c,.01,1)
 doorTrim(root,1.13,-7.805,red,1.66)
 wood(root,1.13,1.62,-7.73,3.5,.074,.49)
 for(const s of S){
  rod(root,[1.13+s*1.68,1.046,-4.68],[1.13+s*1.68,2.57,-7.6],.058,walnut)
  for(let i=0;i<10;i++)cyl(root,1.13+s*1.68,.61+i*.174,-4.7-i*.32,.035,.88,iron)
 }
 for(const z of [.36,3.58,6.8])shaft(root,-4.62,3.22,z)
 root.iron=gate(root,false);root.wood=gate(root,true)
 root.use=type=>{root.wood.visible=type==='wood';root.iron.visible=!root.wood.visible;return root.door=root.wood.visible?root.wood:root.iron}
 root.use('iron')
 banner(root,-1.12,3.58,-1.244,red)
 const sign=group(root,3.67,2.39,-1.24)
 wood(sign,0,0,0,1.25,1.51,.13,walnut)
 box(sign,0,0,.075,1.13,1.39,.035,iron)
 ring(sign,0,.392,.145,.134,.039,brass)
 cyl(sign,0,.125,.136,.234,.32,brass,.006,.32)
 box(root,0,2.7,-8,9.7,5.4,.35,0xe6c095,.009,1)
 for(let i=0;i<10;i++)wood(root,1.13,i*.087,-4.7-i*.32,3.46,.18+i*.174,.33,0xd3ab7a)
 for(const z of [-4.3,.46,4.6,8.75]){
  lamp(root,root,-1.03,3.49,z,5.45)
  const g=group(root,4.64,0,z+1.12);g.rotation.y=-H
  extr(g,arch(0,.89,2.21),0,.09,z>3?red:blue)
  surround(g,0,2.21,0,.89)
  for(let j=-3;j<=3;j++)wood(g,.22*j,1.11,.106,.017,2.2,.012,walnut,0)
  ball(g,.54,1.23,.138,.076,.076,.088,brass)
  pot(root,g,-1.33,0,.45,1.38)
 }
 for(const [x,z] of [[-1.15,-.63],[-3.81,2.91],[3.59,-.62],[-3.69,7.55]])pot(root,root,x,0,z,1.42)
 return root
}
function fracture(root,z,scale){
 const g=pivot(root,0,0,z),intact=pivot(g),broken=pivot(g)
 const points=[[-.33,1.55],[-.43,1.83],[-.32,2.09],[-.097,2.19],[.19,2.16],[.4,1.96],[.41,1.7],[.32,1.54],[.73,1.69],[.87,1.67],[.97,1.51],[.83,1.36],[.37,1.14],[.35,.87],[.59,.42],[.52,.27],[.28,.24],[0,.57],[-.31,.24],[-.55,.29],[-.59,.46],[-.33,.9],[-.35,1.16],[-.84,1.35],[-.95,1.49],[-.89,1.66],[-.69,1.69]].map(([x,y])=>[x*scale,y*scale])
 for(const p of [intact,broken]){
  const a=path([[-5.4,0],[5.4,0],[5.4,5.65],[-5.4,5.65]])
  if(p===broken)a.holes.push(path(points,T.Path))
  extr(p,a,-.17,.34,scale>1?0xf0bf7e:0xb2a99d,.01,1)
 }
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length]
  rod(broken,[...a,.172],[...b,.172],.023,ink,0)
  if(i%3===0){
   const [x,y]=a,s=Math.sign(x),dy=y>1.9?.48:.12
   const fork=[x+s*.34,y+dy,.175]
   line(broken,[[x,y,.175],fork,[x+s*.55,y+dy-.056,.175],[x+s*.83,y+dy+.22,.175]],.011,walnut)
   line(broken,[fork,[x+s*.43,y+dy+.18,.175],[x+s*.4,y+dy+.29,.175]],.008,walnut)
  }
 }
 const stones=[]
 for(let i=0;i<26;i++){
  const b=pivot(broken),r=.055+rnd()*.175,[x,y]=points[i]
  rock(b,0,0,0,r*1.29,r,r*1.12,pick([0xb28358,0xc19a73,0xf5c27e]),.009)
  stones.push({b,x,y,r,v:rnd(),side:i%2?1:-1})
 }
 let at=0
 g.break=(on=true,t=root.time||0)=>{if(on&&!broken.visible)at=t;intact.visible=!on;broken.visible=on;g.fall(0);return g}
 g.fall=t=>{for(const {b,x,y,r,v,side} of stones){
  const u=max(0,t-v*.052),hit=sqrt(2*(y-r)/9.81),f=min(hit+.3,u)
  b.position.set(x+Math.sign(x||side)*(.54+v)*f*1.08,u<hit?y-4.905*u*u:r+.11*abs(sin(16*(u-hit)))*max(0,1-(u-hit)*3.4),.22+f*(.2+1.84*v))
  b.rotation.set(f*6,v+f*5,v*f*9)
 }}
 root.loops.push(t=>{if(broken.visible)g.fall(t-at)})
 return g.break(false)
}


function soup(p,x,y,z){
 const g=group(p,x,y,z)
 contact(g,0,0,0,.171,.123)
 const profile=[[0,0],[.105,0],[.167,.06],[.201,.135],[.21,.18],[.192,.18],[.181,.14],[0,.14]]
 shape(g,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),22),0,0,0,0xffcf90,.007)
 cyl(g,0,.152,0,.186,.01,0xf57719,0)
 ring(g,0,.178,0,.201,.012,walnut,.003).rotation.x=H
 for(let i=0;i<5;i++){
  const a=i*1.257
  ball(g,.026*cos(a),.091+.026*sin(a),.18+.012*sin(a),.019,.018,.013,red,0)
  ball(g,.116*cos(a),.162,.092*sin(a),.021,.006,.014,i%2?0xffd474:0x427628,0)
 }
}
function dining(){
 const root=place('lunch',[.15,1.72,5.5],[0,1.28,-.6],{lane:[0,0,1],impact:[0,0,-1.83],exit:[0,0,-4.4]})
 shell(root,5.36,5.65,-4.3,9.2)
 root.walls=[fracture(root,-2,1.48),fracture(root,-4,1)]
 root.settings=pivot(root)
 root.childrenEating=[]
 let prev='eat',frozen=0,turn=0
 root.room=(t,mode='eat')=>{
  root.time=t;root.tick(t)
  if(mode==='eat'||prev==='eat')frozen=t
  if(mode==='stare'&&prev!=='stare')turn=prev==='freeze'?t:t-.33
  prev=mode
  root.childrenEating.forEach(fn=>fn(t,mode,frozen,turn))
 }
 for(const s of S){


  for(let row=0;row<4;row++){
   const x=2.713*s,z=-.32+1.87*row
   for(const j of S){
    wood(root,x+j*1.431,.374,z,.142,.74,.51,walnut)
    wood(root,x+j*1.431,.222,z-.648,.171,.444,.344)
   }
   contact(root,x,0,z-.2,1.69,.64)
   wood(root,x,.696,z,3.378,.134,.716,walnut)
   box(root,x,.788,z,3.45,.112,.86,0xefbe91,.014)
   wood(root,x,.424,z-.648,3.35,.104,.389)
   for(let k=-1;k<=1;k++){
    const X=x+1.08*k
    soup(root.settings,X,.847,z-.036)

   }
   const g=group(root.settings,x+.54*s,.846,z+.114)
   cyl(g,0,.11,0,.089,.22,cream)
   ring(g,.094,.11,0,.058,.016,blue)
   cyl(g,0,.22,0,.081,.011,walnut)
   if(row!==1)lamp(root,root,s*2.34,3.77,z,5.65)
  }
  banner(root,s*3.18,4.82,-1.71,s>0?red:blue)
  for(let j=0;j<11;j++)sprig(root,s*(1.9+j*.244),5.21-.49*sin(j*.37),-1.68,.86,false,11)
  doorTrim(root,s*4.25,-1.81,s===1?blue:red)
 }
 for(let i=0;i<3;i++)shaft(root,-5.14,3.24,.83+i*3.22)
 root.room(0);return root
}
function doorTrim(p,x,z,c,y=0){
 const g=group(p,x,y,z)
 extr(g,arch(0,.735,2.13),0,.063,c)
 surround(g,0,2.13,0,.735)
 for(let i=-2;i<=2;i++)wood(g,i*.246,1.08,.069,.013,2.16,.01,ink,0)
 wood(g,0,2.124,.078,1.438,.085,.064,walnut)
 for(let j=-2;j<=2;j++)rod(g,[j*.25,2.16,.101],[0,2.8,.101],.019,brass)
 ball(g,.451,1.03,.137,.052,.052,.063,brass)
}
// Sunlight through the upper glazing. Tapered open shafts fade into the room.
function shaft(p,x,y,z){
 const g=new T.BufferGeometry(),v=[]
 for(const a of [[0,.08],[-.55,.36],[.63,.24]]){
  const [o,w]=a
  for(const [u,s] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]])
   v.push(u*6.3,-u*3.03+s*w,o+s*w-u*2.71)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'varying float a;void main(){a=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying float a;void main(){gl_FragColor=vec4(1.,.65,.23,.14*(1.-smoothstep(0.,6.3,a)));}'})
 put(p,new T.Mesh(g,m),x,y,z)
}
// Camera keys are [eye, target, vertical field of view, bank in radians].
const routes={
 laundry:[
 [[1.56,2.48,-12.59],[-2.46,1.05,-21],58,.082],
 [[.94,1.83,-9.87],[-2.23,1.67,-18],61,.036],
 [[-.34,2.03,-6.43],[-1.31,1.64,-15],58,-.071],
 [[-1.31,1.94,-2.37],[-1.65,2.19,-10],52,-.028],
 [[-1.09,1.88,-.13],[-1.03,1.74,-3.47],49,.038],
 [[-.38,1.58,1.48],[-.55,1.31,-.32],45,.023],
 [[-.54,1.41,2.34],[-.54,1.32,0],37,0]],
 rounds:[
 [[-3.71,1.29,2.92],[-2.29,1.18,.79],51,.06],
 [[-2.9,1.41,1.53],[-1.57,1.28,.33],57,.025],
 [[-1.96,1.36,1.24],[-.39,1.24,-.04],55,-.085],
 [[-.85,1.22,1.02],[-.47,1.15,0],54,-.032],
 [[.025,1.28,1.14],[-.4,1.19,0],47,.036],
 [[-.13,1.57,2.02],[-.45,1.27,0],39,0]],
 iron:[
 [[-2.9,3.69,10.79],[-1.39,2.48,4.14],62,.065],
 [[-1.66,3.32,8.36],[.86,1.73,-1.29],58,-.057],
 [[-.35,2.06,5.53],[1.31,1.71,-1.18],49,-.058],
 [[.21,1.03,3.32],[1.49,1.49,-1],53,.054],
 [[1.77,1.17,2.92],[1.77,1.15,-.45],40,0]],
 timber:[
 [[.99,1.53,-4.43],[1.53,1.47,-1.18],55,.036],
 [[1.25,1.48,-2.19],[2.28,1.41,-.46],60,.082],
 [[1.27,1.25,-.92],[2.46,1.3,-.52],62,.052],
 [[1.32,1.17,.23],[2.23,1.19,-.51],55,-.063],
 [[1.92,1.38,1.48],[1.78,1.21,-.47],52,-.06],
 [[1.77,1.48,3.61],[1.77,1.32,-.45],46,0]],
 supper:[
 [[-4.56,2.48,6.25],[-2.065,1.15,5.29],53,.032],
 [[-3.61,2.21,5.8],[-1.52,1.11,5.16],60,-.02],
 [[-2.21,2.05,5.54],[-.38,1.24,4.74],58,-.063],
 [[-.53,1.48,5.11],[.5,1.18,2.5],55,-.042],
 [[.24,1.57,3.62],[0,1.07,.03],49,.038],
 [[0,1.18,2.56],[0,.89,0],43,0]],
 breach:[
 [[.1,3.57,8.42],[0,1.54,-1.85],59,-.037],
 [[.63,2.68,6.2],[-.18,1.27,-1.91],53,.054],
 [[-.34,1.66,4.58],[0,1.43,-1.82],52,.043],
 [[-.38,.88,3.36],[0,1.2,-1.82],49,-.037],
 [[0,1.04,2.84],[0,1.03,-.42],44,0]]
}
export function drone(name,p){
 const a=routes[name]
 if(!a)throw new Error('Unknown school flight '+name)
 const t=T.MathUtils.clamp(p,0,1),q=max(0,(t-.69)/.31)
 const u=(t+.31*q*q*(1-q))*(a.length-1),i=min(a.length-2,Math.floor(u)),f=u-i
 const keys=[a[max(0,i-1)],a[i],a[i+1],a[min(a.length-1,i+2)]]
 const val=(k,j)=>{const [A,B,C,D]=keys.map(row=>j===undefined?row[k]:row[k][j])
  return B+(C-B)*f*f*(3-2*f)+.5*f*(1-f)*((C-A)*(1-f)-(D-B)*f)}
 const vec=k=>[0,1,2].map(j=>val(k,j))
 return {pos:vec(0),look:vec(1),fov:val(2),roll:val(3)}
}

