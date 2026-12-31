// Exterior stages. All coordinates in metres, +Z downhill.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {cel, inkMat, INK} from './ink.js'

const {PI:pi,sin,cos,atan,sqrt}=Math, H=pi/2, TAU=2*pi, sides=[-1,1], V=T.Vector3
const wood='#8c492a', oak='#bb6a32', dark='#472934', metal='#26283b', gold='#ffb324', white='#fff9ef', leaf='#609031', grass='#91b83d', tile='#d94822', blue='#23659a', red='#c43221', stone='#e9c695'
function group(p,x=0,y=0,z=0,yaw=0){
 const g=new T.Group(); if(p)p.add(g)
 g.position.set(x,y,z);g.rotation.y=yaw;return g
}
function place(name,camera,aim,spots){
 const p=group();p.name=name;p.spots={camera,aim,fov:36,...spots};return p
}
export async function build(THREE_unused){
 let seed=453271
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const town=place('town',[1.52,1.95,7.72],[0,1.53,-2],{lead:[1.68,0,0],start:[0,1.2,-10],finish:[0,-.6,5],curb:[2.5,0,0]})
 const garden=place('garden',[-1.3,1.46,5.7],[0,.93,0],{lead:[-1.53,0,.7],under:[0,0,0]})
 const truck=place('truck',[4,2.4,5],[0,1,0],{lead:[1.56,0,.61],driver:[0,.83,.74],flight:[-4.3,1.68,4.8]})
 const places={town,garden,truck}
 const clock={value:0}, night={value:0}, sunrise={value:0}
 const tick=[]
 // Instance the recurring solids. Bake static transforms relative to the closest
 // moving pivot. Outlines use ink.js with the instance inverse scale on normals.
 const cube=new T.BoxGeometry(), orb=new T.SphereGeometry(1,12,8), bud=new T.IcosahedronGeometry(1,0), round=new T.IcosahedronGeometry(1,1)
 const rod=new T.CylinderGeometry(1,1,1,10), taper=new T.CylinderGeometry(.7,1,1,12), cone=new T.ConeGeometry(1,1,9)
 const solids=[], roots=new Set(), mats=new Map(), lines=new Map()
 function pivot(...args){let g=group(...args);roots.add(g);return g}
 function part(p,geo,x,y,z,w,h,d,c,style='edge',rx=0,ry=0,rz=0){
  const m=new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(w,h,d))
  solids.push({p,geo,m,c,style})
 }
 const box=(p,...a)=>part(p,cube,...a), ball=(p,...a)=>part(p,orb,...a), lump=(p,...a)=>part(p,bud,...a)
 const pole=(p,x,y,z,r,h,c,st='edge',rx=0,rz=0)=>part(p,rod,x,y,z,r,h,r,c,st,rx,0,rz)
 function beam(p,a,b,r,c,st='edge'){
  const A=new V(...a),B=new V(...b),m=A.clone().lerp(B,.5),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),B.clone().sub(A).normalize())
  solids.push({p,geo:rod,m:new T.Matrix4().compose(m,q,new V(r,A.distanceTo(B),r)),c,style:st})
 }
 function rounded(p,x,y,z,w,h,d,r,c,st='edge'){part(p,new RoundedBoxGeometry(w,h,d,2,r),x,y,z,1,1,1,c,st)}
 function extrude(shape,d){return new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:9})}
 function arch(r,y,b=0){
  const a=new T.Shape();a.moveTo(-r,b);a.lineTo(r,b);a.lineTo(r,y);a.absarc(0,y,r,0,pi,false);a.closePath();return a
 }
 function surface(style){
  if(mats.has(style))return mats.get(style)
  let mat=cel('white')
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uTime:clock,uNight:night,uDawn:sunrise})
   s.vertexShader='varying vec3 vTown; uniform float uTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vTown=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    ${style==='wind'?'transformed.x+=.14*sin(uTime*2.4+vTown.z*2.+vTown.x*2.+vTown.y);':''}
    ${style==='cloth'?'transformed.z+=(1.1-position.y)*(.68*sin(position.x*12.+uTime*2.+position.y*2.)+.58*sin(position.x*4.+uTime*3.));':''}
    #include <project_vertex>`)
   s.fragmentShader=`varying vec3 vTown; uniform float uTime,uNight,uDawn;
    float grain(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    `+s.fragmentShader.replace('#include <gradientmap_pars_fragment>',`
    vec3 getGradientIrradiance(vec3 n,vec3 l){
     float v=dot(n,l);return vec3(.66*smoothstep(.03,.08,v)+.34*max(0.,v));}`)
    .replace('#include <opaque_fragment>',`
     ${style==='cloth'?`
       
       float fold=.81+.18*dot(normal,normalize(vec3(.6,.42,.43)));
       outgoingLight*=fold;
       if(vTown.y>1. && vTown.y<4. && abs(vTown.z-4.89)<.3 && abs(vTown.x)>1.8){
        float stitch=abs(vTown.y-2.99-vTown.x*vTown.x*.021);
        if(stitch<.027 || abs(stitch-.086)<.016)outgoingLight*=vTown.x>0.?vec3(.27,.49,.81):vec3(.9,.26,.14);
       }`:''}
     ${style==='glass'?'outgoingLight=mix(outgoingLight,vec3(1.,.44,.072),uNight*.94+uDawn*.48);':''}
     ${style==='fire'?'outgoingLight=vec3(1.,.59,.12)*(.94+.06*sin(10.*uTime+vTown.x));':''}
     ${style==='face'?'outgoingLight=mix(outgoingLight,vec3(1.,.966,.90),.66-uNight*.32);':''}
     ${style==='masonry'||style==='tile'||style==='ground'||style==='paving'||style==='edge'? `
      float fleck=grain(floor(vTown*94.))-.5;
      outgoingLight*=1.+.225*fleck+.134*(grain(floor(vTown*24.))-.5);`:''}
     // Bounce around the bakery table and amber pools under the gas lamps.
     vec3 room=vTown-vec3(6.41,2.87,8.);
     float warmth=max(0.,1.-dot(room,room)*.106)*smoothstep(4.6,5.4,vTown.x);
     outgoingLight+=warmth*diffuseColor.rgb*vec3(.57,.27,.085);
     vec2 lamp=vec2(abs(vTown.x)-3.406,mod(vTown.z+sign(vTown.x)*2.64+3.35,6.7)-3.35);
     float pool=max(0.,1.-.113*dot(lamp,lamp)-.091*pow(abs(vTown.y+vTown.z*.12-1.33),2.));
     outgoingLight+=uNight*pool*pool*diffuseColor.rgb*vec3(.96,.353,.081);
     float depth=length(vViewPosition);
     ${style==='paving'?`outgoingLight=mix(outgoingLight,outgoingLight*vec3(.76,1.,1.34),1.-smoothstep(.0,.11,reflectedLight.directDiffuse.r));`:''}
     outgoingLight=mix(outgoingLight,mix(vec3(.375,.611,.735),vec3(.032,.071,.168),uNight),.7*smoothstep(10.,74.,depth));
     #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>style
  mats.set(style,mat);return mat
 }
 function outline(style){
  if(lines.has(style))return lines.get(style)
  let m=inkMat(style==='tile'?.01:style==='fine'?.005:.019,style==='tile'?'#66291d':INK)
  m.vertexShader=m.vertexShader.replace('modelViewMatrix*vec4','modelViewMatrix*instanceMatrix*vec4')
   .replace('normalMatrix*normal','normalMatrix*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)))')
   .replace('minPx*px',style==='tile'?'.39*px':'.82*px')
  lines.set(style,m);return m
 }
 function bake(){
  const data=new Map(),local=new Map()
  function frame(p){
   if(local.has(p))return local.get(p)
   let f={root:p,m:new T.Matrix4()}
   if(!roots.has(p)&&p.parent){let up=frame(p.parent);p.updateMatrix();f={root:up.root,m:up.m.clone().multiply(p.matrix)}}
   local.set(p,f);return f
  }
  for(let a of solids){
   let f=frame(a.p),key=[f.root.id,a.geo.id,a.style].join('/')
   if(!data.has(key))data.set(key,{...f,list:[]})
   a.m.premultiply(f.m);data.get(key).list.push(a)
  }
  for(let {root,list} of data.values()){
   const {geo,style}=list[0], mesh=new T.InstancedMesh(geo,surface(style),list.length)
   mesh.castShadow=!['ground','paving','glass','fire','tiny'].includes(style);mesh.receiveShadow=true
   list.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
   root.add(mesh)
   if(['edge','tile','fine','face'].includes(style)){
    const l=new T.InstancedMesh(geo,outline(style),list.length);l.instanceMatrix=mesh.instanceMatrix;l.userData.ink=true;root.add(l)
   }
  }
  // Transform-only construction frames no longer belong in the render traversal.
  for(const p of [...local.keys()].reverse())if(!p.children.length&&!roots.has(p))p.removeFromParent()
  solids.length=0
 }
 const rig=group();const ambient=new T.AmbientLight(),sun=new T.DirectionalLight()
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-16,right:16,bottom:-15,top:15,near:1,far:76})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00028;sun.shadow.normalBias=.024
 rig.add(ambient,sun,sun.target)
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uNight:night,uDawn:sunrise,uTime:clock},
 vertexShader:`varying vec3 eye; void main(){eye=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
 fragmentShader:`varying vec3 eye;uniform float uNight,uDawn,uTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(37.1,17.7)))*4375.231);}

 float noise(vec2 p){vec2 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
  vec3 d=normalize(eye);float y=d.y;
  vec3 horizon=mix(vec3(1.,.52,.285),vec3(1.,.273,.13),uDawn);
  vec3 c=mix(horizon,vec3(.034,.46,.654),smoothstep(.012,.43+uDawn*.21,y));
  c=mix(c,vec3(.015,.26,.56),smoothstep(.46,.98,y));
  c=mix(c,mix(vec3(.078,.177,.337),vec3(.003,.015,.071),smoothstep(.0,.48,y)),uNight);
  vec2 uv=d.xz/(max(y,0.)+.065)*vec2(2.,7.)+vec2(uTime*.013,0.);
  float v=noise(uv)+.42*noise(uv*2.4)+.14*noise(uv*6.);
  c=mix(c,mix(vec3(1.,.8,.56),vec3(.081,.14,.27),uNight),smoothstep(.96,1.04,v)*smoothstep(.015,.17,y)*.73);
  c+=uNight*step(.9982,hash(floor(d.xy*410.)))*.67;
  for(int i=0;i<2;i++){
   vec3 a=normalize(i==0?vec3(-.24,.221-uDawn*.053,1.):vec3(-.105,.145-uDawn*.047,1.));
   float r=i==0?.046:.026,dist=length(a-d);
   c+=mix(vec3(.74,.315,.08),vec3(.18,.35,.85),uNight)*exp(-max(0.,dist-r)*19.);
   c=mix(c,mix(vec3(1.,.947,.58),vec3(.86,.97,1.),uNight),1.-smoothstep(r-.001,r+.001,dist));
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`})
 for(const p of [town,garden]){
  let sky=new T.Mesh(new T.SphereGeometry(1,32,16),skyMat);sky.frustumCulled=false;sky.renderOrder=-100;p.add(sky)
 }
 let mode='day'
 // Direct light("night") also works when the caller only added a set.
 for(let p of [town,garden])p.addEventListener('added',()=>{
  if(p.parent?.isScene)light(p.parent,p.name)
 })
 function light(scene,name,opts={}){
  if(typeof scene==='string'){name=scene;scene=null}
  if(['day','night','dawn','space'].includes(name))mode=name
  if(opts.mode)mode=opts.mode
  const n=night.value=+(mode==='night'),d=sunrise.value=+(mode==='dawn')
  ambient.color.setRGB(...(n?[.055,.125,.318]:d?[.25,.295,.5]:[.187,.263,.512]))
  ambient.intensity=sun.intensity=pi
  sun.color.setRGB(...(n?[.115,.235,.522]:d?[1.02,.565,.31]:[1.044,.731,.45]))
  sun.target.position.set(0,0,name==='garden'?0:-3)
  sun.position.set(...(opts.dir||[-3.85,d?4.3:6.4,9.4])).normalize().multiplyScalar(36).add(sun.target.position)
  if(scene){scene.add(rig);scene.background=new T.Color(mode==='space'?'#080e26':n?'#173664':'#ffc08a')}
  return sun
 }
 for(const p of Object.values(places))p.light=(scene,arg,opts)=>typeof scene==='string'?light(scene):typeof arg==='string'?light(scene,arg,opts):light(scene,p.name,arg)
 light('day')

 const greens=['#345921','#578421','#789921','#acbf27','#c3c83a']
 const petals=['#fff7db','#ffd21b','#ff8b68','#f93c4e']
 const bricks=['#e5bd90','#ecc699','#f1d4a6','#dab48c','#f1cb9d','#e9c6a1']
 function bouquet(p,x,y,z,size=.5,count=18){
  let c=pick(petals)
  for(let i=0;i<count;i++){
   const t=i*2.4,r=size*sqrt(rand()),X=x+r*cos(t),Z=z+r*sin(t),Y=y+size*(.65-.52*r/size+rand()*.24)
   lump(p,X,Y-.1,Z,.132,.185,.107,pick(greens),'wind',0,t,cos(t))
   const shade=i%5?c:'#ffd527'
   for(let j=0;j<5;j++){
    const u=j*1.257
    lump(p,X+.047*cos(u),Y+.034*sin(u),Z+.033*sin(u),.049,.04,.046,shade,'tiny',0,u)
   }
   lump(p,X,Y+.025,Z+.028,.03,.027,.03,'#f78c0d','tiny')
  }
 }
 function hedge(p,x,y,z,r=1){
  part(p,round,x,y,z,r,.69*r,.77*r,'#406425','edge')
  for(let i=0;i<42;i++){
   const t=2.4*i,h=rand(),a=sqrt(1-h*h)
   lump(p,x+r*a*cos(t),y+r*h*.66,z+r*a*sin(t)*.77,r*.245,r*.21,r*.157,greens[Math.floor(h*3+rand()*2)],'wind',t,h,t)
  }
 }
 function tree(p,x,y,z,r=1){
  const a=group(p,x,y,z);a.scale.setScalar(r)
  part(a,taper,0,1.65,0,.205,3.3,.21,wood)
  for(let j=0;j<6;j++){
   let x=1.24*cos(2.4*j),z=1.22*sin(j*2.4),h=3.1+j*.32
   beam(a,[0,1.75+.19*j,0],[x,h,z],.095,dark)
   hedge(a,x,h,z,1.45)
   for(let i=0;i<64;i++){
    let t=i*2.4,b=rand()*2-1,k=sqrt(1-b*b)
    lump(a,x+1.48*k*cos(t),h+b*.86,z+1.28*k*sin(t),.115,.224,.069,pick(greens),'wind',t,t,b*2)
   }
  }
 }
 function pot(p,x,y,z){
  part(p,taper,x,y+.214,z,.238,.41,.238,'#ab4c2d','edge',pi)
  pole(p,x,y+.41,z,.269,.08,'#ed8550');bouquet(p,x,y+.42,z,.31,14)
 }
 const doorGeo=extrude(arch(.588,1.54),.102), windowArch=extrude(arch(.62,1.47),.22)
 function door(p,x,c){
  const a=group(p,x,0,.024)
  part(a,doorGeo,0,0,0,1,1,1,c)
  for(let j=-3;j<=3;j++){
   let X=j*.166,h=1.54+sqrt(.346-X*X)
   box(a,X,h/2,.106,.012,h,.009,dark,'tiny')
  }
  for(let j=0;j<=10;j++){
   const t=(j+.5)*pi/11
   box(a,.704*cos(t),1.54+.704*sin(t),.035,.197,.226,.203,pick(bricks),'fine',0,0,t+H)
  }
  for(let s of sides)for(let i=0;i<5;i++)box(a,s*.705,.151+i*.307,.034,.217,.303,.21,pick(bricks),'fine')
  box(a,0,.69,.145,.37,.079,.057,gold,'fine')
  ball(a,.392,1,.162,.078,.078,.087,gold,'fine')
  box(a,0,.046,.258,1.64,.092,.58,stone)
 }
 const curtainGeo=new T.BoxGeometry(1,1,1,14,9,1)
 function windowBay(p,x,y,c,open,flowers=true){
  const a=group(p,x,y,0)
  box(a,0,-.048,.042,1.59,.113,.424,stone)
  for(let s of sides){
   box(a,s*.666,.78,0,.084,1.57,.213,wood)
   let sh=group(a,s*.72,0,.142,-s*.21)
   for(let j=0;j<4;j++)box(sh,(.066+j*.133)*s,.785,0,.129,1.54,.071,c,'fine')
   for(let h of [.22,1.32])box(sh,.26*s,h,.047,.556,.109,.046,c,'fine')
   box(sh,.071*s,.77,.064,.081,.14,.04,metal,'fine')
   if(open)box(a,s*.539,.78,-.099,.18,1.54,.077,white,'cloth')
  }
  box(a,0,1.56,0,1.45,.121,.207,wood)
  if(!open){
   box(a,0,.76,-.152,1.27,1.55,.066,'#30516a','glass')
   box(a,0,.77,-.074,.056,1.54,.071,oak,'fine')
   box(a,0,.92,-.074,1.26,.057,.075,oak,'fine')
  }
  if(flowers){
   box(a,0,-.14,.254,1.36,.256,.269,wood)
   for(const i of [-.44,0,.44])bouquet(a,i,.018,.25,.24,9)
   for(let i=0;i<28;i++){
    let t=i%3
    lump(a,cos(t*3.4)*.57+sin(i)*.081,-.047-i*.029,.408,.085,.142,.061,pick(greens),'wind',0,i*.7,sin(i))
   }
  }
 }
 const gableShape=new T.Shape();gableShape.moveTo(-1,0);gableShape.lineTo(1,0);gableShape.lineTo(0,1);gableShape.closePath()
 const gable=extrude(gableShape,1)
 function roof(p,w,d,h,rise,detail=true){
  part(p,gable,0,h,-d,w/2,rise,d,stone)
  if(detail){
   pole(p,0,h+.615,.04,.272,.071,wood,'fine',H)
   pole(p,0,h+.615,.089,.208,.057,'#25394a','glass',H)
   for(let j=-1;j<=1;j++)box(p,0,h+.617+.097*j,.127,.391,.03,.03,oak,'fine')
  }
  let angle=atan(rise*2/w),L=(w*.5+.29)/cos(angle),nx=Math.ceil(L/.31),nz=Math.ceil((d+.61)/.39)
  for(let s of sides){
   let a=group(p,0,h+rise,-d/2);a.rotation.z=-s*angle
   box(a,s*L/2,0,0,L,.158,d+.63,dark)
   for(let k of sides)box(a,s*L/2,-.014,k*(d/2+.34),L,.18,.102,wood)
   if(detail){
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
     const u=L/nx,v=(d+.62)/nz
     box(a,s*(i+.52)*u,.116,(j+.5-nz/2)*v,u-.008,.094,v-.012,pick([tile,'#e86228','#be3e22','#f46529','#d63e1a']),'tile',0,0,.069*s)
    }
   }else box(a,s*L/2,.102,0,L,.083,d+.64,pick([tile,red,'#536277']))
  }
  pole(p,0,h+rise+.135,-d/2,.136,d+.81,'#ff7d37','edge',H)
 }
 function chimney(p,x,y,z,smoking){
  box(p,x,y-.77,z,.608,1.52,.64,stone)
  for(let i=0;i<5;i++)box(p,x,y-.134-.265*i,z,.625,.258,.65,pick(bricks),'fine')
  box(p,x,y,z,.773,.169,.775,'#f8d5aa')
  for(let s of sides){
   pole(p,x+s*.166,y+.282,z,.123,.42,tile)
   pole(p,x+s*.166,y+.487,z,.14,.062,oak,'fine')
   pole(p,x+s*.166,y+.523,z,.106,.015,dark,'tiny')
  }
  if(smoking && (p.parent!==town || y<7)){
   for(let i=0;i<7;i++){
    let a=pivot(p)
    part(a,round,0,0,0,.219,.241,.231,'#fff2d8','tiny')
    tick.push(t=>{
     let k=(t*.29+i/7)%1;a.position.set(x+.9*k+.1*sin(10*k+t),y+.53+k*1.81,z-.63*k)
     a.scale.setScalar(.13+sin(pi*k)*.966)
    })
   }
  }
 }
 // Thin mortar bed and individual coursed blocks ending at each opening.
 function facade(p,w,h,bays,entry,c){
  const rects=[...bays.map(([x,y])=>[x-.62,x+.62,y,y+1.55]),[entry-.59,entry+.59,0,2.1]]
  const cuts=[...new Set([0,h,...rects.flatMap(q=>q.slice(2))])].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
   let lo=cuts[i-1],hi=cuts[i],x=-w/2
   for(let [a,b] of [...rects.filter(r=>r[2]<=lo&&r[3]>=hi).sort((a,b)=>a[0]-b[0]),[w/2,w/2]]){
    if(a>x){
     box(p,(a+x)/2,(hi+lo)/2,-.15,a-x,hi-lo,.236,'#aa795b','masonry')
     let ny=Math.ceil((hi-lo)/.34),dy=(hi-lo)/ny
     for(let j=0;j<ny;j++){
      let X=x
      while(X<a-.004){
       let next=Math.min(a,X+.48+.4*rand())
       if(a-next<.19)next=a
       box(p,(X+next)/2,lo+(j+.5)*dy,-.015,next-X-.012,dy-.011,.058,pick(bricks),'masonry')
       X=next
      }
     }
    }
    x=b
   }
  }
  door(p,entry,c)
  for(let [x,y,o,f] of bays)windowBay(p,x,y,c,o,f)
 }
 function house(p,w,d,h,c,kind=''){
  const tall=h>4, entry=-w*.246, upper=h-2.08
  let bays=[[w*.222,.82,false,true]]
  if(tall)bays.push([entry,upper,kind==='loft',true],[w*.222,upper,kind==='room',kind!=='room'])
  facade(p,w,h,bays,entry,c)
  box(p,0,h/2,-d+.11,w,h,.22,stone)
  for(const s of sides){
   box(p,s*(w/2-.11),h/2,-d/2,.22,h,d-.44,pick(bricks))
   let side=group(p,s*w/2,0,-d/2,s*H)
   for(let i=0;i<Math.floor(h/.34);i++){
    box(side,0,i*.34,.003,d,.012,.012,'#b39072','tiny')
    for(let j=-2;j<2;j++)box(side,.97*(j+.19+.5*(i%2)),i*.34+.17,.003,.014,.34,.012,'#bd9770','tiny')
   }
   for(let j=0;j<(tall?2:1);j++)windowBay(group(side,0,0,.19),0,j?upper:.82,c,false,false)
  }
  box(p,0,.02,-d/2,w,.12,d,wood)
  if(tall)box(p,0,upper-.794,-d/2,w,.16,d,oak)
  box(p,0,h-.09,-d/2,w+.15,.182,d+.15,wood)
  roof(p,w,d,h,1.55)
  chimney(p,-1.28,h+1.87,-d*.36,kind!=='room')
  if(kind==='pair')chimney(p,1.26,h+1.93,-d*.45,false)
  if(kind==='room')room(p,w*.222,upper)
  
  pot(p,w*.407,.03,.462)
  return p
 }
 function lamp(p,x,y,z){
  const a=group(p,x,y,z)
  pole(a,0,1.21,0,.058,2.42,metal)
  for(const [h,r,l] of [[.187,.134,.374],[.41,.1,.08],[2.21,.095,.14],[2.32,.184,.083],[2.839,.284,.078]])pole(a,0,h,0,r,l,metal)
  part(a,taper,0,2.573,0,.239,.461,.239,gold,'fire',pi)
  part(a,cone,0,2.982,0,.322,.252,.322,metal)
  ball(a,0,3.134,0,.063,.088,.063,gold)
  for(let s of sides)for(let j of sides)beam(a,[s*.112,2.364,j*.112],[s*.17,2.838,j*.17],.022,metal,'fine')
 }
 function washing(p,x,y,z,len){
  const a=group(p,x,y,z)
  const f=k=>-.46*(1-(2*k/len)**2)
  for(let i=-6;i<6;i++){
   let k=i*len/12;beam(a,[k,f(k),0],[k+len/12,f(k+len/12),0],.022,wood,'fine')
  }
  for(let j=-3;j<=3;j++){
   if(j===0&&z!==4.89)continue
   let X=j*len/8,h=.91+.56*rand()
   const g=group(a,X,f(X),0);g.rotation.z=3.68*X/(len*len)
   part(g,curtainGeo,0,-h/2,0,len*.109,h,.118,'#fff5df','cloth')
   for(let s of sides)box(g,s*.04*len,0,0,.051,.172,.18,oak,'fine')
  }
 }

 function village(p,base,gardenView=false){
  // Receding orchards, outlying cottages, aqueduct and high ridges, all in relief.
  box(p,0,base-2,0,158,3.9,156,grass,'ground')
  for(let i=0;i<58;i++){
   let t=TAU*i/58,r=63+rand()*8,h=6+rand()*15
   lump(p,r*cos(t),base-4,r*sin(t),13,h,14,pick(['#48759a','#436382','#497f87']),'ground',.16,t,.16)
   part(p,round,47*cos(t),base-5,47*sin(t),12,7+rand()*6,12,pick(greens),'ground')
  }
  const aqueduct=group(p,0,base,35,.18)
  const sp=new T.Shape();sp.moveTo(-2.51,0);sp.lineTo(-2.51,7);sp.lineTo(2.51,7);sp.lineTo(2.51,0);sp.lineTo(1.97,0);sp.lineTo(1.97,3.92);sp.absarc(0,3.92,1.97,0,pi,false);sp.lineTo(-1.97,0);sp.closePath()
  const span=extrude(sp,1.2)
  for(let i=-9;i<=9;i++)part(aqueduct,span,i*5,0,0,1,1,1,stone)
  box(aqueduct,0,7,0,96,.38,1.73,wood)
  for(let i=0;i<115;i++){
   let t=i*2.4,r=15+rand()*32,x=cos(t)*r,z=sin(t)*r
   if(!gardenView&&Math.abs(x)<11&&Math.abs(z)<32)continue
   if(Math.abs(z-35+.18*x)<2)continue
   let h=3+rand()*6
   const g=group(p,x,base,z,t+.83)
   box(g,0,h/2,-1.9,4.9,h,3.8,pick(bricks))
   roof(g,4.9,3.8,h,1.44,false)
   box(g,1,h+1,-1,.56,1.86,.57,stone)
   for(let s of sides){
    box(g,s*1.04,h-1.4,.046,.89,1.32,.098,'#2b3e56','glass')
    for(let k of sides)box(g,s*1.04+k*.622,h-1.4,.061,.337,1.32,.115,i%2?blue:red)
   }
   box(g,0,1,.075,.948,2,.127,i%3?red:blue)
  }
  for(let i=0;i<280;i++){
   let t=i*2.4,r=12+rand()*43,x=r*cos(t),z=r*sin(t)
   if(Math.abs(x)<10&&Math.abs(z)<30&&!gardenView)continue
   let h=2+rand()*7
   part(p,round,x,base+h*.31,z,i%3?1.78:.66,h*.7,i%3?1.78:.66,pick(greens),'masonry')
  }
  for(let i=0;i<7;i++){
   let b=pivot(p),wings=sides.map(s=>{let g=pivot(b);lump(g,s*.183,0,0,.26,.051,.112,metal,'tiny');return g})
   ball(b,0,0,0,.073,.066,.22,metal,'tiny')
   tick.push(t=>{let a=t*.16+i*.138;b.position.set(sin(a)*19,8+sin(i*13)+sin(t*.6+i),cos(a)*12+4);b.rotation.y=a+H
    wings.forEach((w,k)=>w.rotation.z=sides[k]*sin(i+8*t)*.61)})
  }
 }
 function street(){
  const hill=town.hill=pivot(town);hill.rotation.x=atan(.12)
  town.at=z=>[0,-.12*z,z]
  village(town,-4.5)
  box(hill,0,-1.78,0,24,3.46,60,'#654849','ground')
  for(let j=-87;j<88;j++){
   let z=j*.304,wide=z< -3.3&&z> -16.75?7.1:4.95
   for(let i=-Math.ceil(wide/.482);i<=Math.ceil(wide/.482);i++){
    let x=(i+j%2*.5)*.482
    const depth=.088+rand()*.012
    box(hill,x,-depth/2,z,.466,depth,.291,pick(['#daa881','#eabd99','#e0b58c','#d5a582','#e9bb91','#f4c99e']),'paving',0,rand()*.018)
   }
  }
  for(let s of sides){
   for(let j=-4;j<=3;j++){
    let plaza=j===-1||j===-2,x=plaza?6.92:4.62,z=j*6.7,y=-z*.12
    let a=group(town,s*x,y,z,-s*H)
    box(a,0,-1.109,-2.47,6.7,2.19,5.58,stone)
    house(a,6.12,4.86,(j===0||j===1||j===-1)?5.28:pick([3.08,4.84,5.25]),(j+s)%3?red:blue,
     j===1&&s===1?'room':j===-1?'loft':j===0&&s===-1?'pair':'')
    for(let k=0;k<5;k++)box(a,1.83-k*.93,-.364+.065*k,.54,.95,.56,.59,stone)
    if(j>=-2&&j<=1){
     if(j===0||j===1){
      for(let i=0;i<5;i++){
       let h=.085*i
       box(a,-.056-s*2.948,h*.5+.02,1.45-i*.319,.793,h+.13,.319,pick(bricks),'fine')
      }
     }
     for(let k=0;k<8;k++){
      let X=-2.8+k*.79,Y=-.12*X*s
      if(Math.abs(X+1.53)<1.03)continue
      hedge(a,X,Y+.338,1.062,.63)
      if(k%2)bouquet(a,X,Y+.59,1.35,.28,12)
     }
     lamp(a,-2.64,.308*s,1.214)
    }
    if(j!==-1&&j!==-2){
     for(let i=-3;i<=3;i++)box(hill,2.49*s,.053,z+.95*i,.291,.155,.933,stone,'fine')
     if(j!==0&&j!==1&&j!==2)tree(town,3.63*s,y+.26,z-2.65,.87+rand()*.28)
    }
   }
  }
  tree(town,-3.79,-.16,2.93,.77)
  tree(town,3.81,-1.2,11.54,.74)
  // Upper street terminates at a bell tower and a stepped orchard.
  let end=group(town,0,3.1,-27.38)
  box(end,0,1.95,-1.107,9,4,3.24,stone)
  for(let i=0;i<13;i++)box(end,0,i*.102-.07,3.97-i*.274,6,.15,.326,pick(bricks),'fine')
  box(end,1.2,4.88,-1.2,2.68,8.43,2.52,stone)
  for(let s of sides)part(end,windowArch,1.2+s*.55,6.65,.107,.56,.868,.33,metal)
  box(end,1.2,9.08,-1.2,3,.242,2.95,wood)
  part(end,new T.ConeGeometry(2.083,3.33,4),1.2,10.78,-1.2,1,1,1,tile,'edge',0,.785)
  for(let s of sides)tree(end,s*3.818,0,1,.994)
  for(let z of [4.89,12.3,-13.1]){
   washing(town,0,4.86-z*.12,z,9.47)
   for(let s of sides){
    pole(town,s*4.478,2.48-z*.12,z,.047,4.96,wood)
    ball(town,s*4.478,4.98-z*.12,z,.08,.109,.08,gold)
   }
  }
  // Trailing vines along the eaves, and the wild growth on the curb.
  for(let s of sides){
   for(let j=-2;j<=1;j++){
    let x=s*(j<0?6.723:4.442),z=j*6.7
    for(let k=0;k<6;k++){
     const Z=z+2.49-k*.872,Y=5.139-z*.12-rand()*.15
     let len=5+Math.floor(rand()*14)
     if(s===1&&j===1&&Math.abs(Z-8.059)<.7)len=Math.min(14,len)
     for(let i=0;i<len;i++){
      lump(town,x-s*.045*sin(i),Y-i*.094,Z+.132*sin(i*.94),.064,.143,.116,pick(greens),'wind',sin(i)*.72,0,-s*.246)
     }
    }
   }
   for(let j=0;j<63;j++){
    let z=-2.96+rand()*12.73,x=s*(2.67+rand()*.424)
    for(let k=0;k<8;k++)lump(town,x+rand()*.174,.08-z*.12,z+rand()*.227,.027,.145,.038,pick(greens),'wind',rand()-.5,0,rand()-.5)
    if(j%4===0)bouquet(town,x,.165-z*.12,z,.16,5)
   }
  }
 }
 function yard(){
  village(garden,-2.38,true)
  box(garden,0,-.89,0,29,1.78,29,grass,'ground')
  for(let s of sides){
   house(group(garden,6.96*s,0,-6.9,-s*.41),6.12,4.6,3.22,s>0?red:blue)
   tree(garden,4.5*s,0,2,.91)
   tree(garden,3.6*s,0,-3.72,1.15)
  }
  for(let i=-5;i<=5;i++)hedge(garden,i,0,-3.12,.97)
  function fence(p,n){
   for(let h of [.24,.621])box(p,0,h,0,n*.32,.106,.081,wood)
   for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*.32,h=.73+rand()*.06
    box(p,x,h/2,.066,.229,h,.073,oak)
    part(p,gable,x,h,.03,.115,.136,.071,oak,'fine')
    for(let y of [.24,.621])pole(p,x,y,.112,.023,.02,metal,'tiny',H)
   }
  }
  fence(group(garden,0,0,-2.05),23)
  for(let s of sides){
   fence(group(garden,3.6*s,0,1,H),19)
   for(let i=0;i<16;i++){
    const x=s*(2.4+rand()),z=-1.61+rand()*5.9
    hedge(garden,x,0,z,.42);bouquet(garden,x,.237,z,.371,14)
   }
  }
  for(let i=0;i<66;i++){
   const x=(i%2?1:-1)*(1.84+rand()*.93),z=rand()*4.1-1.42,h=.31+rand()*.315
   pole(garden,x,h/2,z,.014,h,leaf,'tiny')
   for(let s of sides)lump(garden,x+s*.073,h*.66,z,.055,.147,.058,leaf,'wind',0,0,-s*.719)
   let c=pick(petals)
   for(let j=0;j<7;j++){
    let a=j*TAU/7
    ball(garden,x+.064*cos(a),h+.058*sin(a),z+.032*sin(a),.047,.061,.026,c,'tiny',.4,0,a-H)
   }
   ball(garden,x,h,z+.025,.051,.049,.031,gold,'tiny')
  }
  for(let i=0;i<5700;i++){
   let x=(rand()-.5)*14,z=(rand()-.5)*14
   if(Math.abs(x)<1.75&&Math.abs(z)<1.31)continue
   const height=.055+rand()*.136
   lump(garden,x,.035,z,.024,(Math.abs(x)<1.75&&z>1.3&&z<4.7)?.032:height,.029,pick(greens),'wind',rand()*.43,0,(rand()-.5)*1.3)
  }
  for(let i=0;i<2000;i++){
   let x=rand()*22-11,z=rand()*22-11
   if(Math.abs(x)>6||Math.abs(z)>6)lump(garden,x,.04,z,.04,.15,.04,pick(greens),'wind',0,0,rand()-.5)
  }
  const rock=garden.rock=pivot(garden);rock.lift=y=>rock.position.y=y
  const geo=new T.SphereGeometry(1,13,5,0,TAU,0,H),pt=geo.attributes.position
  for(let i=0;i<pt.count;i++){
   const v=new V().fromBufferAttribute(pt,i),a=1+.073*sin(v.x*13+v.z*7+v.y*9)
   pt.setXYZ(i,v.x*1.48*a,v.y*1.62*a,v.z*1.2*a)
  }
  let shell=geo.toNonIndexed();shell.computeVertexNormals()
  part(rock,shell,0,0,0,1,1,1,'#96979d','edge')
  const inside=shell.clone(),q=inside.attributes.position
  for(let i=0;i<q.count;i+=3){
   let a=new V().fromBufferAttribute(q,i),b=new V().fromBufferAttribute(q,i+1)
   q.setXYZ(i,...b);q.setXYZ(i+1,...a)
  }
  inside.computeVertexNormals()
  part(rock,inside,0,0,0,.92,.94,.92,'#353749','masonry')
  // Project the original spiral onto the irregular facets, and close the lip.
  let surfaceMesh=new T.Mesh(shell,new T.MeshBasicMaterial()),ray=new T.Raycaster(),last
  for(let i=0;i<95;i++){
   let t=i*.117,r=.004*i
   ray.set(new V(-.36+r*cos(t),.85+r*sin(t),2),new V(0,0,-1))
   const hit=ray.intersectObject(surfaceMesh)[0]
   if(hit){
    let q=hit.point;q.z+=.009
    if(last)beam(rock,last,q.toArray(),.015,'#363747','tiny')
    last=q.toArray()
   }
  }
  surfaceMesh.material.dispose()
  for(let i=0;i<13;i++){
   let a=new V().fromBufferAttribute(pt,70+i),b=new V().fromBufferAttribute(pt,71+i)
   beam(rock,a.clone().multiplyScalar(.96).toArray(),b.clone().multiplyScalar(.96).toArray(),.063,'#575869')
   if(i%3===0)for(let j=0;j<4;j++)lump(rock,a.x*.974+.082*sin(j),.071+.096*j,a.z*.968,.111,.092,.109,pick(greens),'tiny')
  }
  for(let s of sides)part(garden,round,s*1.16,.116,.88,.262,.19,.236,'#84868b')
 }

 const flights=routes()
 street();yard();postal();bake()
 town.update=garden.update=t=>{clock.value=t;tick.forEach(fn=>fn(t))}
 town.update(0)
 return {places,light,drone}


 function postal(){
  const p=truck, navy='#293456', trim='#465578',chrome='#c3bab1',rubber='#252232'
  function badge(g,y,z,wings){
   rounded(g,0,y,z,.558,.342,.04,.02,gold,'fine')
   for(let s of sides){
    beam(g,[0,y-.017,z+.025],[s*.261,y+.152,z+.025],.011,metal,'tiny')
    beam(g,[s*.121,y+.047,z+.023],[s*.259,y-.156,z+.023],.006,wood,'tiny')
    if(wings)for(let i=0;i<3;i++)ball(g,s*(.511-.041*i),y+.131-.086*i,z,.232-.042*i,.059,.025,white,'tiny',0,0,s*.366)
   }
  }
  // Rounded cargo shell, lower ladder frame, axles and independent wheel pivots.
  rounded(p,0,1.232,-.586,1.941,1.659,2.26,.198,navy)
  rounded(p,0,1.089,.883,1.847,1.616,1.163,.193,navy)
  rounded(p,0,.762,1.453,1.864,.697,.817,.186,trim)
  box(p,0,.396,.014,1.5,.216,3.279,rubber)
  rounded(p,0,1.422,1.44,1.599,.586,.087,.041,'#648394')
  box(p,0,1.419,1.493,.054,.608,.038,navy)
  for(let i=0;i<5;i++)box(p,0,.563+i*.067,1.872,.663,.03,.029,metal,'fine')
  badge(p,.947,1.866,false)
  for(let s of sides){
   rounded(p,0,.37,s>0?1.873:-1.79,2.106,.193,.19,.077,chrome)
   for(let k of sides)rounded(p,.632*k,.378,s>0?1.939:-1.853,.106,.25,.128,.046,'#8d8c96')
  }
  p.wheels=[];p.thrusters=[]
  for(let z of [-1.07,1.07])pole(p,0,.37,z,.091,1.82,metal,'edge',0,H)
  for(let s of sides){
   for(let z of [-1.07,1.07]){
    let w=pivot(p,.965*s,.36,z);p.wheels.push(w)
    pole(w,0,0,0,.36,.298,rubber,'edge',0,H)
    for(let k of sides)pole(w,k*.061,0,0,.367,.016,INK,'fine',0,H)
    pole(w,.154*s,0,0,.228,.028,'#ffe0a7','edge',0,H)
    pole(w,.18*s,0,0,.146,.067,chrome,'fine',0,H)
    for(let i=0;i<5;i++)pole(w,.214*s,.098*cos(i*TAU/5),.098*sin(i*TAU/5),.019,.02,metal,'tiny',0,H)
    part(p,new T.TorusGeometry(.438,.079,8,24,pi),.98*s,.36,z,1,1,1,navy,'edge',0,H,0)
   }
   for(let k of [0,1])pole(p,s*.641,.78,1.841+.045*k,.165-.044*k,.061,k?'#ffda75':gold,k?'fire':'edge',H)
   const side=group(p,s*.971,0,0,s*H)
   rounded(side,-s*.896,1.439,-.038,.807,.581,.072,.032,'#83a8bc')
   box(side,-s*.905,.965,-.012,.777,.023,.029,gold,'tiny')
   beam(side,[-s*1.228,1.21,-.04],[-s*1.34,1.41,.179],.023,metal)
   rounded(side,-s*1.34,1.467,.192,.154,.26,.089,.044,navy)
   badge(side,1.396,.017,true)
   box(side,s*.576,.867,.002,1.869,.034,.024,gold,'fine')
   const back=group(p,.414*s,0,-1.717,pi)
   rounded(back,0,1.273,0,.812,1.38,.047,.021,navy,'fine')
   rounded(back,0,1.654,.031,.638,.393,.048,.019,chrome,'fine')
   rounded(back,0,1.656,.055,.592,.336,.04,.019,rubber,'fine')
   for(let i=0;i<2;i++){
    const h=.111+.113*((i+(s+1)*.5)%2),X=i*.278-.133
    box(back,X,1.501+h/2,.081,.255,h,.028,oak,'fine')
    box(back,X,1.501+h/2,.099,.018,h,.009,stone,'tiny')
    box(back,X,1.48+h,.099,.25,.016,.01,wood,'tiny')
    box(back,-s*.388,.934+i*.624,.06,.107,.111,.061,chrome,'fine')
   }
   rounded(p,s*.858,.673,-1.705,.156,.244,.115,.053,gold,'fine')
   rounded(p,s*.858,.673,-1.757,.124,.196,.072,.035,'#ff3012','fine')
   const jet=pivot(p,s*.564,.43,-1.682);p.thrusters.push(jet)
   pole(jet,0,0,-.15,.191,.334,metal,'edge',H)
   ball(jet,0,0,-.518,.124,.123,.439,gold,'fire')
   ball(jet,0,0,-.55,.079,.079,.623,white,'face')
   tick.push(t=>jet.scale.z=1+.079*sin(t*32))
  }
  badge(group(p,0,0,-1.773,pi),1.129,0,true)
  p.fly=on=>{for(let w of p.wheels)w.visible=!on;for(let j of p.thrusters)j.visible=!!on}
  p.roll=d=>p.wheels.forEach(w=>w.rotation.x=d/.36)
  p.fly(false)
  let space=p.space=group(),pts=[]
  for(let i=0;i<1700;i++)pts.push(rand()*38-19,rand()*38-19,rand()*38-19)
  space.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({color:white,size:.044})))
  ball(space,.45,2.69,-6,1.56,1.56,1.56,blue)
  part(space,new T.TorusGeometry(2.24,.095,9,48),.45,2.69,-6,1,1,1,gold,'edge',1.261,0,-.36)
  ball(space,6.7,.3,.14,.32,.32,.32,stone)
 }
 function room(p,x,y){
  const g=group(p,x,y,0)
  box(g,0,-.029,-1.53,2.16,.13,1.15,oak)
  for(let s of sides){
   for(let z of [-1.12,-1.94])box(g,s*.936,-.374,z,.127,.69,.127,wood)
   for(let j=0;j<2;j++){
    const a=group(g,(.352+.27*j)*s,.061,-1.19-.43*j,s*.87)
    pole(a,0,.019,0,.188,.031,white,'fine')
    part(a,taper,0,.137,0,.129,.21,.129,j?blue:white,'fine',pi)
    pole(a,0,.246,0,.115,.011,wood,'tiny')
    pole(a,0,.189,0,.126,.018,j?white:blue,'tiny')
    part(a,new T.TorusGeometry(.066,.015,6,12),.132,.148,0,1,1,1,j?blue:white,'fine')
   }
  }
  for(let j=0;j<3;j++){
   box(g,-2.8,.15+j*.607,-.644,2.83,.094,.431,wood)
   for(let i=0;i<8;i++){
    let h=.229+rand()*.19,X=-3.94+i*.32
    pole(g,X,.2+j*.607+h/2,-.644,.129,h,pick([red,blue,grass,gold,white]))
    pole(g,X,.224+j*.607+h,-.644,.141,.051,oak,'fine')
   }
  }
  for(let z of [-.58,-2.85,-4.38])box(p,0,5.05,z,5.93,.226,.226,wood)
  pot(g,.976,-.708,-.702)
 }
 function routes(){
  // Coordinates of each photographic beat: lens XYZ, gaze XYZ, vertical degrees, bank.
  const tracks={
   tiles:[
    [-10.83,11.57,.11, -.2,2.1,-7.84,62,.097],
    [-8.48,8.38,.06, -1.55,3.29,-4.29,68,.135],
    [-6.26,8.02,.08, -1.32,3.36,-6.41,65,.029],
    [-3.38,7.02,.17, -.92,3.29,-7,56,-.107],
    [-.84,4.73,.55, -.44,3.12,-7.29,52,-.082],
    [.421,2.74,2.489, .941,1.382,-2.165,49,.021],
    [1.68,1.12,3.32,1.68,1,0,41,0]],
   mail:[
    [-.19,8.37,-16.8, -.1,1.92,-4.96,61,-.052],
    [.034,4.28,-13.69, -.096,2.32,-5.595,64,.034],
    [.239,3.992,-10.33, 1.01,2.14,-4.315,64,.102],
    [.012,2.612,-7.243, -.1,1.13,.311,56,-.069],
    [-.715,1.277,-4.785, .069,.914,1.569,55,-.117],
    [-1.974,.698,-2.533, .463,1.11,1.14,53,-.04],
    [-1.984,.401,-1.228, .405,1.025,.993,54,0]],
   window:[
    [7.94,2.819,8.05, 4.4,2.974,8.092,65,-.025],
    [6.259,2.745,8.041, 4,2.921,8.079,66,.041],
    [4.621,2.921,8.059,1,2.179,7.26,66,.08],
    [2.346,2.586,7.713, .151,1.519,4.27,63,.146],
    [.821,1.984,6.642, .977,1.392,1.38,57,.059],
    [.912,1.325,4.337,1.49,1.126,.15,51,-.051],
    [1.68,1.165,2.832,1.68,1.03,0,42,0]],
   lamps:[
    [-1.3,6.49,6.08,-2.51,7.24,13.38,56,.046],
    [-.98,5.643,8.98,1.72,5.018,14.63,61,.167],
    [.25,4.298,10.39,4.74,3.311,10.916,65,.201],
    [1.436,2.694,10.249,3.31,1.977,7.712,65,.135],
    [2.24,1.31,8.91,1.67,1.466,4.013,59,.074],
    [1.537,.99,6.257,.172,1.514,1.161,52,.012],
    [1.012,1.64,4.273,1.252,1.33,0,48,-.049],
    [1.68,1.302,3.287,1.68,1.03,0,43,0]],
   meadow:[
    [6.79,5.744,8.37, 0,1.279,-.44,57,.068],
    [4.84,3.41,6.636, .534,1.072,.58,59,.069],
    [3.297,1.432,4.859,.142,.74,.274,61,.022],
    [1.623,.57,3.974, -.62,.64,.427,59,-.093],
    [-.232,.328,3.72,-.846,.81,.19,54,-.06],
    [-1.133,.572,3.744,-.56,.918,.35,51,.033],
    [-1.53,1.056,3.991,-.68,.872,.407,46,0]]
  }
  return tracks
 }
 function drone(name,p){
  const keys=flights[name]
  if(!keys)throw new RangeError('Unknown flight '+name)
  p=T.MathUtils.clamp(p,0,1)
  const f=(keys.length-1)*(p+p*p*(1-p)*.85),i=Math.min(keys.length-2,Math.floor(f)),u=f-i
  const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)]
  const vals=b.map((x,k)=>
   x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(-a[k]+3*x-3*c[k]+d[k]))))
  return {pos:vals.slice(0,3),look:vals.slice(3,6),fov:vals[6],roll:vals[7],
   set:name==='meadow'?'garden':'town',mode:name==='lamps'?'night':name==='meadow'?'dawn':'day'}
 }
}





