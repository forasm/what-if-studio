import * as T from 'three'
import {tube,INK} from './ink.js'
import {group,add,oval,poly,dot} from './rig-tools.js'
const V=(...p)=>new T.Vector3(...p), {sin,cos,PI,abs,max,min,sqrt}=Math, TAU=2*PI;
const clamp=x=>min(1,max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const sides=[-1,1], white='#fffefe';
const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
import {makeHand} from './hands.js'
// lid, eyebrow elevation and inward slope, mouth
const expressions={
 neutral:[.41,0,0,'smile'],happy:[.13,.22,0,'grin'],proud:[.54,.26,.56,'smirk'],
 worried:[.21,.14,-.86,'frown'],begging:[0,.34,-.87,'o'],shocked:[0,.7,0,'gasp'],
 sad:[.56,-.08,-.9,'frown'],straining:[1,-.35,1,'teeth'],tired:[.74,-.23,-.25,'flat'],
 fakepain:[1,.13,-1,'wail'],laughing:[1,.34,0,'laugh']
}
export const moods=Object.keys(expressions)
export function features(tex,base,{mouthY=132,flat=false}={},style){
 const x=tex.image.getContext('2d')
 let previous
 function face(o={}){
   if(typeof o==='string')o={mood:o}
   const hash=JSON.stringify(o);if(hash===previous)return;previous=hash
   const m=key(o.mood||'neutral'),[lid,h,t,mouth]=expressions[m]||expressions.neutral
   const [dx,dy]=o.look||[0,0],strain=m==='straining',pain=m==='fakepain',plead=m==='begging'
   const l=clamp(o.lid??(pain?.99:lid+(m==='neutral'?style?.lid??0:0))),tear=o.tear??(pain||m==='sad'?.82:0),blush=o.blush??(plead||m==='happy'?.6:0)
   x.save();x.lineCap=x.lineJoin='round'
   x.fillStyle=strain?'#ff3938':base;x.fillRect(0,0,2048,1024)
   x.translate(512,520);style?.detail(x)
   const stroke=(...pts)=>poly(x,null,pts,15)
   for(let [i,s] of sides.entries()){
     x.save();x.translate(s*108,0)
     if(blush){x.globalAlpha=clamp(blush);dot(x,s*50,76,50,'#ff8392',0,24);x.globalAlpha=1}
     let b=o.brow?.[i]??[h+(m==='proud'&&i?.48:0),-s*t]
     if(typeof b==='number')b=[b,0]
     const by=-112-b[0]*47
     poly(x,null,[[-49,by-26*b[1]],[0,by-(style?.arch??17),49,by+26*b[1]]],style?.weight??15)
     x.translate(dx*32,dy*24)
     let y=-62+124*l
     if(style && l<=.9)x.scale(...style.eyeScale)
     if(l>.9){
       if(strain||pain&&i===0)stroke([s*46,-28],[-s*37,9],[s*46,40])
       else stroke([-49,22],[0,m==='laughing'?-46:66,49,22])
     }else{
       x.save();x.beginPath();x.rect(-80,y,160,154);x.clip()
       dot(x,0,0,plead?59:m==='shocked'?28:41,INK,0,plead?73:62)
       if(l<.5){dot(x,12,y+(plead?34:18),plead?18:8,white,0,plead?19:10);if(plead)dot(x,-19,29,9,white)}
       x.restore();if(l>.055)stroke([-52,y],[52,y])
     }
     if(tear&&i){
       const end=58+clamp(tear)*132
       poly(x,'#76dafa',[[18,47],[52,42],[44,100,65,end],[74,end+38,8,end+44,18,end],[35,99,18,47]],6,'#475495')
       dot(x,33,end+9,7,white)
     }
     x.restore()
     if(strain||pain&&!i){
       x.save();x.translate(s*243,i?-97:-39)
       poly(x,'#82dfff',[[0,-55],[-20,-14,-31,9,-27,26],[-21,61,35,48,27,12],[0,-55]],7)
       dot(x,-13,22,7,white,0,11);x.restore()
     }
   }
   x.translate(dx*16,mouthY+dy*12)
   const shape=o.mouth??(flat&&m==='neutral'?'flat':mouth)
   if(o.talk>0||['laugh','wail','o','gasp'].includes(shape)){
     const ry=o.talk?7+45*clamp(o.talk):shape==='o'?23:51,rx=o.talk?41:({o:19,gasp:37,wail:52,laugh:77})[shape]
     dot(x,0,0,rx,INK,0,ry)
     if(ry>29)dot(x,0,ry*.45,rx*.61,'#fa7f8b',0,ry*.29)
   }else if(shape==='teeth'||shape==='grin'){
     poly(x,white,shape==='grin'?[[-66,-15],[66,-15],[0,85,-66,-15]]:[[-65,16],[-60,-48,60,-48,65,16],[0,4,-65,16]],12)
   }else if(shape==='smirk')stroke([-34,4],[20,15,53,-22])
   else if(shape==='frown')stroke([-40,11],[0,-24,40,11])
   else if(shape==='smile')stroke([-43,-9],[0,31,43,-9])
   else stroke([-28,0],[28,0])
   x.restore();tex.needsUpdate=true
 }
 face();return face
}

export function makeRig({id,d,portrait,clothing,kid=false,handTint,design}) {
  const [scale,hy,hr,shoulder,b,h,hem,depth,r,color,pants]=d,G=new T.Group(),rig=group(G),body=group(rig),chest=group(body,0,.65,0),cloth=group(chest,0,-.65,0);
  rig.scale.setScalar(scale);
  const {head,face}=portrait(body,id,d),coat=clothing(cloth,id,d);
  const restMesh=coat.geometry.attributes.position.array.slice();
  function drape(swing,wind,yaw,hip,lean,step,hemFloor){
    let P=coat.geometry.attributes.position;
    for(let i=0;i<P.count;i++){
      const x=restMesh[3*i],y=restMesh[i*3+1],z=restMesh[i*3+2],weight=clamp((.869-y)/(.869-hem))**2;
      const a=weight*yaw,fold=sin(6*Math.atan2(x,z))*weight*.018;
      let Y=y+(step?.065*weight:0)+fold*abs(swing)*11,Z=z*cos(a)-x*sin(a)+weight*swing+fold
      // Fold long skirts forward when seated. Keep the back hem at the floor.
      if(hem<.4&&hip>.12){
        const gather=clamp((hip-.12)/.33)*clamp((.661-y)/.39)
        Z+=gather*(.207+.77*z)
        Y+=gather*(.186+.7*z)
        Y=max(Y,.65+(hip+.022-.65+Z*sin(lean))/max(.31,cos(lean)))
      }
      // In a deep pose gather the fabric against the seat or floor.
      // Invert the chest transform so this meets the support in rig space.
      const X=x*cos(a)+z*sin(a)+wind*weight
      if(hemFloor!=null){
        const e=chest.matrix.elements
        Y=max(Y,.65+(hemFloor+.015/scale+hip-.65-e[1]*X-e[9]*Z)/max(.1,e[5]))
      }
      P.setXYZ(i,X,Y,Z)
    }
    P.needsUpdate=true;coat.geometry.computeVertexNormals()
  }
  const wide=b>.28;
  const stance=design?Math.max(.093,Math.min(.122,design.lr+.012)):wide?.156:kid?.089:.106,lr=design?.lr??(wide?.152:kid?.073:.088);
  const limb=m=>add(body,new T.BufferGeometry(),m,.013);
  const legs=sides.map(()=>limb(pants)),arms=sides.map(()=>limb(color));
  const shoes=sides.map(()=>{
    const shoe=group(rig);shoe.scale.setScalar(design?Math.min(1,stance*9.5):wide?1.22:kid?.87:1);
    oval(shoe,[0,.065,.038],[.108,.076,.146],design?.shoes??white,.013);
    oval(shoe,[0,.023,.04],[.106,.023,.145],'#d5ceed',.009);return shoe
  });
  const hands=sides.map(s=>({g:group(body),o:{},side:s}));
  const rest=sides.map(s=>({to:[s*(wide?.383:kid?.322:.272),kid?.464:.555,.086],out:.047,drop:.006,hand:'relaxed'}));
  for(let a of rest)a.to[0]=Math.sign(a.to[0])*Math.max(h+.064,b+r+.008);
  function reshape(m,pts,rad){
    const key=pts.map(p=>p.toArray().join()).join('|');if(key===m.name)return;m.name=key;
    m.geometry.dispose();m.geometry=m.children[0].geometry=tube(pts,rad,24,14)
    design?.fabric(m,legs.includes(m))
  }
  // Optional exposed trouser seat for the step up. The leg starts below
  // the hem and exits the seat at the hip, even when the torso rotates.
  const seat=kid||design?oval(body,[0,.463,0],[.184,.112,.143],pants,.011):null
  function pose(p={}){
    if(design && !p.move)person.cueParts?.cheek(1,0)
    design?.motion(p)
    if(seat)seat.visible=!!p.hips
    rig.rotation.set(p.rollX||0,0,p.rollZ||0);rig.position.set(0,(p.raise||0)*scale,0);
    const hip=p.hip||0,lean=p.lean||0;body.position.y=-hip;
    chest.rotation.set(lean,p.twist||0,p.tilt||0,'YXZ');chest.updateMatrix();
    drape((p.swing||0)+lean*max(0,.62-hem)*max(0,1-lean),p.wind||0,p.lag||0,hip,lean,p.hips,p.hemFloor);
    const upper=(x,y,z)=>V(x,y-.65,z).applyMatrix4(chest.matrix);
    head.position.copy(upper(0,hy,0));head.rotation.set(...(p.headRot||[lean,p.twist||0,0]),'YXZ');
    sides.forEach((s,i)=>{
      let [fx,fz,lift=0,yaw=s*.16]=p.feet?.[i]||[s*stance,0];
      shoes[i].position.set(fx,lift,fz);shoes[i].rotation.set(p.pitch?.[i]||0,yaw,0);
      reshape(legs[i],p.legPaths?.[i]?p.legPaths[i].map(q=>V(...q)):[V(s*stance,.586,0),p.knees?.[i]?V(...p.knees[i]):V((fx+s*stance)/2,.344+(hip+lift)*.48,fz*.5+.017+hip*.74+lift),V(fx,hip+lift+.033,fz)],u=>lr*(1-.1*u));
      const a=p.arms?.[i]||rest[i],S=upper(s*shoulder,.965,0);

      let W=a.pocket?upper(s*(b*.85),.576,depth*.77):V(...a.to);
      let E=a.elbow?V(...a.elbow):S.clone().lerp(W,.5).add(a.pocket?V(s*(wide?.205:.155),-.016,.007):V(s*(a.out??.1),-(a.drop??.06),a.forward||0));
      const D=a.dir?V(...a.dir).normalize():W.clone().sub(E).normalize();if(!D.lengthSq())D.set(0,-1,0);
      reshape(arms[i],[S,...(a.via?a.via.map(v=>V(...v)):[E]),W.clone().addScaledVector(D,r*(a.hand==="press"?.29:.48))],u=>r*(1-(design?.245:.135)*u));
      const hand=hands[i];hand.g.visible=!a.pocket;if(a.pocket)return;
      const kind=a.hand||'relaxed';
      if(!hand.o[kind]){hand.o[kind]=makeHand(s,kind,false,handTint);hand.g.add(hand.o[kind])}
      for(const [k,obj] of Object.entries(hand.o))obj.visible=k===kind;
      hand.g.position.copy(W);
      if(a.rot)hand.g.rotation.set(...a.rot);
      else {
        let Z=V(...(a.palm||[-s,0,-.32])),X=V().crossVectors(D,Z);
        if(X.lengthSq()<1e-6)X.crossVectors(D,abs(D.z)>.9?V(1,0,0):V(0,0,1));
        X.normalize();hand.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,D,V().crossVectors(X,D)));
        if(a.roll)hand.g.rotateY(a.roll)
      }
    });
  }
  const person={group:G,head,face,pose,hands,rig,body,coat,rest,scale,id,stance,hy,waist:b,handTint,design};
  // Optional discovery by the camera rig.
  Object.defineProperty(G,'castMember',{value:person});
  // Physical landmarks for moves.js. Use the unslouched, non-pocket side
  // for both arms. Measure joint to joint, excluding the mitten and shoe.
  const A=V(-shoulder,.965,0), B=V(...rest[0].to);
  const C=A.clone().lerp(B,.5).add(V(-rest[0].out,-rest[0].drop,0));
  person.skeleton={arms,legs,shoes,seat,shoulder,hr,r,lr,
    arm:A.distanceTo(C)+C.distanceTo(B),
    leg:Math.hypot(.586-.344,.017)+Math.hypot(.344-.033,.017)};
  person.act=(action,t=1,time=0)=>perform(person,key(action),clamp(t),time);
  pose();return person
}



export const actions=['stand','walk','run','sit on chair','sit on ground','kneel','crawl','push','pull with both arms','lift overhead','hold with one hand','arm wrestle','fall off chair','lie on ground','wave both arms','hands together begging','hands behind back','cheer','throw','point','knock','hug','hold finger']
const verbs={sitonchair:'sit',sitchair:'sit',sitonground:'ground',sitground:'ground',pullwithbotharms:'pull',liftoverhead:'lift',holdwithonehand:'hold',holdone:'hold',armwrestle:'wrestle',falloffchair:'fall',fallchair:'fall',lieonground:'lie',lieground:'lie',wavebotharms:'wave',handstogetherbegging:'beg',begging:'beg',handsbehindback:'behind',behindback:'behind',holdfinger:'finger'}
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
function perform(a,verb,u,time){
 const id=verbs[verb]||verb,S=a.stance,B=a.waist,wide=B>.28,W=max(.301,B+.109),H=max(.45,W+.055,a.design?max(a.design.clearance+.053,a.skeleton.hr+.168):0)
 const q=TAU*u,k=sin(q),c=cos(q),breath=.007*sin(time*2.86),e=ease(0,1,u)
 const both=fn=>sides.map(fn)
 const arm=(to,dir,hand='relaxed',palm,elbow)=>({to,dir,hand,palm,elbow})
 const spread=both(s=>[s*(S+.095),s*.155])
 const seat={hip:.217,feet:both(s=>[s*(S+.041),.271]),knees:both(s=>[s*(S+.041),.57,.274]),arms:both(s=>arm([s*(B+.036),.676,.22],[0,-.42,1])),lean:.071}
 let p={},transition=true
 switch(id){
 case 'stand':p.headRot=[breath,0,0];break
 case 'walk':case 'run':{
   transition=false
   const run=id==='run',stride=run?.395:.205
   p.feet=both(s=>[s*S,s*k*stride-(run?.103:0)*max(0,-s*c),max(0,s*c)*(run?.225:.115)+(run?.078*k*k:0)])
   p.pitch=both(s=>run?.83*max(0,-s*k)-.48*max(0,s*k):-.19*s*k)
   p.knees=both((s,i)=>[s*S,.343+p.feet[i][2]*.64+.113*max(0,s*k),p.feet[i][1]*.45+.061+max(0,s*c)*.216])
   p.hip=run?.044*c*c-.038*k*k:.019*cos(2*q)
   p.lean=run?.407:.074;p.twist=.19*k;p.headRot=[.009,-.1*k,.038*c]
   p.wind=.038*k;p.swing=run?-.093:.038*c
   p.arms=both(s=>run?arm([s*W,.869-s*k*.12,.15-s*k*.397],[0,.3-s*k,.86],'fist',[-s,0,0],[s*W,.692,-s*k*.226]):{to:[s*W,.545+.061*k*k,-s*k*.248],out:.031,drop:.012})
   break
 }
 case 'sit':p=seat;break
 case 'ground':
   p={hip:.463,lean:-.13,feet:both(s=>[s*(S+.124),.545,.11]),pitch:[-1.25,-1.25],knees:both(s=>[s*(S+.088),.657,.287]),arms:both(s=>arm([s*(W+.073),.544,-.125],[0,0,1],'cover',[0,-1,0]))};break
 case 'kneel':
   p={hip:.295,lean:.128,feet:both(s=>[s*S,-.29,.166]),pitch:[1.47,1.47],knees:both(s=>[s*S,.39,.067]),arms:both(s=>arm([s*(S+.044),.603,.254],[0,-.85,.41]))};break
 case 'crawl':
   transition=false
   p={hip:.265,lean:1.207,headRot:[.132,0,-.053*k],swing:-.09,
     feet:both(s=>[s*S,-.38+s*k*.125,.167]),pitch:[1.43,1.43],
     knees:both(s=>[s*S,.357+.073*max(0,s*c),-.108+s*k*.135]),
     arms:both(s=>arm([s*W,.326+.097*max(0,-s*c),.484-s*k*.154],[0,-.05,1],'cover',[0,-1,0],[s*W,.526,.269-s*k*.151]))};break
 case 'push':case 'pull':{
   const push=id==='push'
   p={feet:spread,lean:push?.446:-.32,hip:.104,headRot:[.065,0,0],
     arms:both(s=>push?arm([s*(S+.105),.86,.711],[0,1,0],'cover',[0,0,1],[s*W,.759,.409]):arm([s*.181,.789,.371],[0,.25,1],'shovel',[0,-1,.2],[s*(W+.05),.619,.092]))}
   break
 }
 case 'lift':
   transition=false
   p={feet:spread,hip:.191*(1-e),lean:.19-.34*e,headRot:[-.49*e,0,0],
     arms:both(s=>arm([s*(H+(a.design?.094:.044)*sin(PI*e)),.632+1.29*e,.389-(a.design?.24:.32)*e],[-s*.6,0,.7],'cover',[0,1,0],[s*(H+.055),.606+.825*e,.241-.188*e]))};break
 case 'hold':p={twist:.17,arms:[arm([-W,.836,.381],[0,.49,1],'shovel',[1,0,0],[-W,.653,.126]),{pocket:true}]};break
 case 'wrestle':
   transition=false
   p={feet:spread,twist:.36,lean:.15,tilt:.143*(1-2*e),headRot:[.22,.17,.138*(1-2*e)],
     arms:[arm([-.111+.293*sin(2.24*(e-.5)),.68+.293*cos(2.24*(e-.5)),.462],[sin(2.24*(e-.5)),cos(2.24*(e-.5)),0],'shovel',[0,0,1],[-.111,.68,.462]),arm([W,.714,.325],[0,0,1],'fist',[0,-1,0])]};break
 case 'fall':case 'lie':{
   transition=false
   const f=id==='lie'?1:e,flail=sin(PI*f)
   p={hip:.217*(1-f),rollX:-(PI*.5-.233)*f,raise:.106*f+.105*flail,
     lean:.071*(1-f),feet:both(s=>[s*(S+.066),.271*(1-f)+.19*flail,.046*f]),headRot:[.04,.38*f,0],
     arms:both((s,i)=>arm(blend(seat.arms[i].to,[s*(W+.187),.735+s*.102,-.184],f).map((v,j)=>v+[s*.149,.616,.523][j]*flail),[s,.12+flail,0],flail>.21?'open':'relaxed',[0,0,1]))}
   break
 }
 case 'wave':case 'cheer':{
   const wave=id==='wave'
   transition=!wave
   p={hip:wave?.01*c:0,tilt:wave?.068*k:0,headRot:[-.126,0,wave?.109*k:.114],
     arms:both(s=>arm([s*(H+.095)+(wave?(a.design?.061:.103)*k:0),1.418+(wave?s*.079*c:.092),a.design?.253:.113],[s*.235+(wave?.58*k:0),1,0],wave?'open':'fist',[0,0,1],[s*(H+.041),1.092,a.design?.192:.097]))}
   break
 }
 case 'beg':p={lean:.173,headRot:[-.28,0,.135],arms:both(s=>arm([s*.059,.786,.418],[0,1,.21],'cover',[-s,0,0],[s*W,.616,.229]))};break
 case 'behind':p={lean:.145,headRot:[.042,0,-.15],arms:both(s=>arm([s*.093,.647,-.318],[-s,-.21,0],'relaxed',[0,0,-1],[s*W,.752,-.114]))};break
 case 'throw':{
   transition=false
   const release=ease(.28,.79,u),load=sin(PI*ease(0,.674,u)),arc=sin(PI*release)
   p={feet:spread,twist:-.52*load+.64*release,lean:-.18*load+.407*release,headRot:[-.116,0,0],
     arms:[arm([-W-.154*arc,.756+.51*load+.479*arc,-.361*load+.703*release],[0,1-release,release],release>.63?'open':'fist',[1,0,0]),arm([W,.761+.207*load,.328*load-.252*release],[1,-.42,.4])]};break
 }
 case 'point':p={twist:-.375,headRot:[-.06,-.65,0],arms:[arm([-.689,1.019,.206],[-1,.15,.27],'point',[0,-1,0],[-.415,.969,.174]),{pocket:true}]};break
 case 'knock':
   transition=false
   p={lean:.103,arms:[arm([-W,1.074,.38+.186*e],[0,1,.35],'fist',[1,0,0],[-W,.779,.282]),a.rest[1]]};break
 case 'hug':
   p={lean:.137,headRot:[.174,.35,.219],arms:both(s=>arm([s*.151,.859+s*.086,.588],[-s,-.13,-.11],'shoulder',[0,0,-1],[s*(W+.143),.828,.353]))};break
 case 'finger':p={headRot:[-.49,-.208,0],arms:[arm([-H,1.275,.183],[0,1,0],'shovel',[1,0,0],[-H,.987,.145]),a.rest[1]]};break
 default:throw Error('Unknown action '+verb)
 }
 if(transition&&e<1){
   for(const k of ['lean','hip','tilt','twist'])if(p[k])p[k]*=e
   if(p.headRot)p.headRot=p.headRot.map(v=>v*e)
   if(p.pitch)p.pitch=p.pitch.map(v=>v*e)
   if(p.feet)p.feet=p.feet.map((v,i)=>blend([sides[i]*S,0,0], [...v,0],e))
   if(p.knees)p.knees=p.knees.map((v,i)=>blend([sides[i]*S,.344,.017],v,e))
   if(p.arms)p.arms=p.arms.map((v,i)=>{
     const s=sides[i],rest=a.rest[i]
     if(!e)return rest
     if(v.pocket)return v
     return {...v,to:blend(rest.to||[s*B,.58,.127],v.to,e),elbow:v.elbow&&blend([s*W,.76,0],v.elbow,e),dir:v.dir&&blend([0,-1,.21],v.dir,e),hand:e<.36?'relaxed':v.hand}
   })
 }
 p.hip=(p.hip||0)+(p.rollX?0:breath)
 a.tick?.(time)
 a.pose(p)
 return p
}

