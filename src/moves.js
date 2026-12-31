// One fixed, level actor frame per cue. Distances in the solver are rig units.
// Only stage(), placement and the surface tests cross the metre boundary.
import * as T from 'three'
import {inked} from './ink.js'
import {makeHand} from './hands.js'
import {V,Y,ink,yaw,orient,glove,clamp,smooth,bounds,gap,support,vertices,field} from './contact.js'
const staged=new WeakMap(),last=new WeakMap(),state=new WeakMap()
const {max,min,abs,sin,cos,PI,sqrt}=Math, both=f=>[-1,1].map(f)
const mix=(a,b,k)=>a+(b-a)*k
const timing={
 grab:[.39,.59,.94],putDown:[.60,.66,.96],twist:[.31,.67,.95],
 push:[.28,.66,.95],pull:[.29,.67,.95],point:[.41,.52,.94],
 tap:[.51,.55,.93],fall:[.62,.68,.95],sit:[.69,.74,.96],eat:[.51,.58,.97]
}
const xyz=o=>o.getWorldPosition(V())
function put(o,p){
  o.position.copy(o.parent?o.parent.worldToLocal(p.clone()):p)
  o.updateWorldMatrix(false,true)
}
function frame(origin,angle,scale){
  const q=yaw(angle),m=new T.Matrix4().compose(origin,q,V(scale,scale,scale)),inv=m.clone().invert()
  return {origin,angle,q,inv,world:x=>x.clone().applyMatrix4(m),local:x=>x.clone().applyMatrix4(inv)}
}
function placePerson(a,f,pos=V()){
  put(a.group,f.world(pos))
  a.group.quaternion.copy(f.q)
  if(a.group.parent)a.group.quaternion.premultiply(a.group.parent.getWorldQuaternion(new T.Quaternion()).invert())
  a.group.updateWorldMatrix(true,true)
}
function measure(obj,f,k){
  const b=bounds(obj,f.inv,k)
  return {b,c:b.getCenter(V()),d:b.getSize(V())}
}
export function stage(a,kind,obj,opt={}){
  if(!timing[kind])throw Error('Unknown move '+kind)
  const direction=a.group.getWorldDirection(V())
  const k=a.scale,side=opt.side??Math.atan2(direction.x,direction.z)
  const angle=typeof side==='number'?side:Array.isArray(side)?Math.atan2(-side[0],-side.at(-1)):({left:PI/2,right:-PI/2,front:PI,back:0}[side]??0)
  const floor=opt.floor??0
  let base=xyz(a.group);base.y=floor
  const s=opt.hand===0?-1:1
  if(obj&&kind!=='fall'){
    const f=frame(V(0,floor,0),angle,k)
    const {c,d}=measure(kind==='sit'?obj.userData.contact||obj:obj,f,k)
    const r=d.z/2,reach=a.skeleton.arm
    let x=0,z=reach*.94
    switch(kind){
      case 'grab':case 'putDown':case 'eat':x=s*.155;z=max(.41,r+.298);break
      case 'twist':z=max(.43,r+.32);break
      case 'tap':x=s*.24;z=.425;break
      case 'push':z=r+reach+(obj.geometry?.type==='SphereGeometry'?0:.024);break
      case 'pull':z=r+reach-.054;break
      case 'point':x=s*.674;z=r+1.026;break
      case 'sit':z=-(d.z*.5+.116);break
    }
    base=f.world(V(c.x-x,0,c.z-z))
  }
  const f=frame(base,angle,k)
  placePerson(a,f)
  staged.set(a,{f,kind,obj,opt})
  return a
}
// Project a preferred bend direction onto the joint circle. The pole never
// scales the chain. Shortening reach changes the bend, not the bone length.
function solve(A,target,pole,length,ratio,warn){
  const n=target.clone().sub(A),d=n.length(),limit=length*ratio
  if(d>limit+1e-7)warn(d-limit)
  if(d<1e-8)n.set(0,-1,0);else n.divideScalar(d)
  const D=min(d,limit),W=A.clone().addScaledVector(n,D)
  pole.addScaledVector(n,-pole.dot(n))
  if(pole.lengthSq()<1e-6)pole.crossVectors(n,abs(n.x)<.9?V(1,0,0):Y)
  const E=A.clone().lerp(W,.5).addScaledVector(pole.normalize(),.5*sqrt(max(0,length**2-D**2)))
  return [A,E,W]
}
function handShape(a,i,key){
  const h=a.hands[i]
  // A stage press flattens the hand. Keep its mesh separate from an acting cover.
  if(!h.o[key]){
    const g=h.o[key]=makeHand(2*i-1,key==='press'?'cover':key,false,a.handTint)
    h.g.add(g)
    if(key==='press'){
      g.position.z=.033
      // Flatten the original cover sculpt against the plane, including its
      // normally protruding thumb. Never modify the shared template.
      g.traverse(m=>{
        if(!m.isMesh||m.userData.ink)return
        const geo=m.geometry=m.geometry.clone(),pos=geo.attributes.position
        for(const edge of m.children)if(edge.userData.ink)edge.geometry=geo
        for(let j=0;j<pos.count;j++)pos.setZ(j,min(pos.getZ(j),.03))
        geo.computeVertexNormals()
      })
    }
  }
  h.o[key].visible=true
  return h.o[key]
}
function wristTip(hand,rotation,scale){
  const tip=V(0,Infinity,0)
  const m=new T.Matrix4().makeRotationFromQuaternion(rotation)
  hand.parent.updateWorldMatrix(true,false)
  m.multiply(hand.parent.matrixWorld.clone().invert())
  vertices(hand,m,p=>{if(p.y<tip.y)tip.copy(p)},scale)
  return tip
}
function extras(a){
  if(a.cueParts)return a.cueParts
  let seat=a.skeleton.seat
  if(!seat){
    seat=inked(new T.SphereGeometry(1,32,18),a.skeleton.legs[0].material,.011)
    seat.position.y=.488;seat.scale.set(.19,.111,.15)
    a.body.add(seat)
  }
  const skin=a.head.children[0].geometry
  const neutral=skin.attributes.position.clone()
  let previousPuff=0
  function cheek(side,puff){
    if(previousPuff===side*puff)return
    previousPuff=side*puff
    const dir=V(side*.674,-.332,.672).normalize(),v=V()
    for(let i=0;i<neutral.count;i++){
      v.fromBufferAttribute(neutral,i)
      const falloff=smooth(v.dot(dir)/a.skeleton.hr,.868,1)
      v.addScaledVector(dir,.086*puff*falloff)
      skin.attributes.position.setXYZ(i,v.x,v.y,v.z)
    }
    skin.attributes.position.needsUpdate=true
    skin.computeVertexNormals()
  }
  // Measure both shoes in their own frame, so pitching the toe can leave
  // the heel on the floor. Retain only the lower hull support per pitch.
  const soles=a.skeleton.shoes.map(shoe=>{
    const points=[]
    shoe.updateWorldMatrix(true,true)
    const m=new T.Matrix4().makeScale(shoe.scale.x,shoe.scale.y,shoe.scale.z).multiply(shoe.matrixWorld.clone().invert())
    vertices(shoe,m,p=>points.push(p.clone()),a.scale)
    return (pitch,angle)=>{
      const rot=new T.Euler(pitch,angle,0),q=V()
      let low=Infinity
      for(const p of points)low=min(low,q.copy(p).applyEuler(rot).y)
      return -low
    }
  })
  return a.cueParts={seat,cheek,soles}
}
// Project occupied faces before settling on a pointing line. The optional
// lens is important for an over-the-shoulder shot with other actors.
function pointLane(direction,S,root,hip,f,o,a){
  const camera=o.camera
  if(!camera)return direction
  camera.updateMatrixWorld()
  const aspect=camera.aspect||1
  const project=p=>{const v=p.clone().project(camera);return new T.Vector2(v.x*aspect,v.y)}
  const right=V(1,0,0).applyQuaternion(camera.getWorldQuaternion(new T.Quaternion()))
  const faces=(o.faces||[]).filter(p=>p!==a&&p.group.visible).map(p=>{
    const c=xyz(p.head),uv=project(c)
    return {uv,r:uv.distanceTo(project(c.addScaledVector(right,p.skeleton.hr*p.scale+.065*a.scale)))}
  })
  if(!faces.length)return direction
  let best=direction,score=Infinity
  for(const drop of [0,.12,.24,.39,.55,.72]){
    const dir=direction.clone();dir.y-=drop;dir.normalize()
    let penalty=drop
    for(const length of [.62,.95,1.18,1.46]){
      const v=S.clone().add(root).addScaledVector(dir,a.skeleton.arm*length)
      v.y-=hip
      const p=project(f.world(v))
      for(const {uv,r} of faces)penalty+=max(0,r-p.distanceTo(uv))*40
    }
    if(penalty<score){best=dir;score=penalty}
    if(score===0)break
  }
  return best
}
function cue(kind,a,obj,options={}){
  let saved=staged.get(a)
  const prev=last.get(a)
  if(saved?.kind===kind&&saved.obj===obj&&options.hand!==undefined&&options.hand!==(saved.opt.hand??1)){
    stage(a,kind,obj,{...saved.opt,side:saved.f.angle,hand:options.hand})
    saved=staged.get(a)
  }
  const planned=saved?.kind===kind&&saved.obj===obj
  const o={...(planned?saved.opt:{}),...options}
  const {t0=0,dur=2,hand=1,strength=1,stand=false}=o
  if(!(dur>0))throw Error('dur must be positive')
  const [touch,effort,done]=kind==='sit'&&stand?[.18,.43,.93]:timing[kind]
  const marks={touch:t0+dur*touch,effort:t0+dur*effort,done:t0+dur*done}
  const k=a.scale,h=hand===0?-1:1,sk=a.skeleton,extra=extras(a)
  const previous=prev&&t0>=prev.end-1e-7&&o.chain!==false?prev:null
  const facing=a.group.getWorldDirection(V())
  const f=planned?saved.f:frame(xyz(a.group),Math.atan2(facing.x,facing.z),k)
  const initial=obj?xyz(obj):V(),scale=obj?.scale.clone(),lid=obj?.userData.lid??obj?.getObjectByName('lid')
  const lidAngle=lid?.rotation.y??0,contact=obj?.userData.contact??obj
  const info=x=>measure(x,f,k)
  if(kind==='putDown'&&o.surface!=null){
    const top=typeof o.surface==='number'?o.surface:bounds(o.surface).max.y
    initial.y+=top-bounds(obj).min.y
    put(obj,initial)
  }
  const center=obj?info(obj).c:null
  const base=obj?info(contact):null
  let seatTop=0
  if(kind==='sit'){
    // A chair's back is usually the highest point. Find the seat under a
    // downward probe through its centre. A cushion mesh can also be passed.
    const origin=f.world(V(base.c.x,base.b.max.y+.03,base.c.z))
    const probe=new T.Raycaster(origin,V(0,-1,0))
    const hit=probe.intersectObject(contact,true).find(x=>!x.object.userData.ink)
    const top=hit?hit.point.y+ink(hit.object):f.world(base.b.max).y
    seatTop=((o.height??top)-f.origin.y)/k
  }
  const warned=new Set()
  const problem=(key,d)=>{
    if(!warned.has(key)){console.warn(a.id+' '+kind+' '+key+' is short by '+(k*d).toFixed(4)+' metres.');warned.add(key)}
  }
  const carry=kind==='grab'||kind==='putDown'||kind==='eat'
  const load=kind==='push'||kind==='pull',push=kind==='push'
  const sitting=kind==='sit',falling=kind==='fall',twisting=kind==='twist'
  const brace=twisting&&strength>=1.15
  const footrest=o.footrest??obj?.userData.footrest
  const block=brace&&footrest?info(footrest):null
  const start=previous?.finish
  const entering=start&&start.obj===obj&&start.held&&carry
  const held=V(h*.19,kind==='eat'?.855:.905,.431+(kind==='eat'?0:.043*clamp((sk.hr-.38)/.05)))
  const offset=base?f.local(initial).sub(base.c):V()
  function sample(t){
    const u=clamp(Math.round((t-t0)/dur*1e12)/1e12),e=(i,j)=>smooth(u,i,j)
    const pulse=(i,j,l)=>e(i,j)-e(j,l)
    const look=e(0,.085),nod=e(.05,.22),wind=pulse(.085,.2,.34)
    const power=pulse(.32,.685,.95)*strength
    const grip=e(touch,touch+.126),reach=e(.135,touch)
    const lift=e(.5,.81)+.121*pulse(.69,.81,.96)
    const release=e(.635,.748),withdraw=e(.75,.96)
    const bite=e(.55,.64),chew=sin((u-.61)*PI*15)*pulse(.61,.69,.99)
    const turn=h*(.19*pulse(.31,.43,.58)-.59*e(.43,.7)+.154*e(.7,.91))
    const sit=stand?1-e(.18,.81):e(.16,.69)
    const flop=e(.24,.62),bounce=pulse(.62,.716,.818),kick=pulse(.44,.7,.95)
    const join=start?e(0,.16):1
    const move=e(.4,.835)+.055*pulse(.74,.835,.96)
    const travel=(push?1:-1)*move*.165
    const headTilt=sin(PI*u)
    let hip=.032+.018*wind,lean=.075*nod-.13*wind,twist=0,tilt=0,z=0,x=0
    let head=[.2*nod,h*.14*nod,.04*h*headTilt],mood='neutral',face={}
    let closed=0,follow=reach,world=initial.clone(),shrinking=1
    if(obj){
      obj.scale.copy(scale);put(obj,initial)
      if(lid)lid.rotation.y=lidAngle
    }
    if(carry){
      let p=base.c.clone()
      if(kind==='grab'){
        closed=grip
        p.lerp(held,lift);p.y-=.018*pulse(.5,.59,.72)*strength*lift
        p.z+=.03*pulse(.55,.73,.94)
        hip+=.033*pulse(.24,.52,.75)
        lean+=.057*pulse(.16,.42,.72)-.168*pulse(.57,.8,.98)-.109*lift-.078*pulse(.24,.5,.68)*clamp((sk.hr-.38)/.05)
        head[0]+=.118*reach-.239*lift
        mood=u>.51&&u<.71?'worried':u>.75?'happy':'neutral'
      }else if(kind==='putDown'){
        const down=e(.175,touch)
        p=(entering?f.local(start.world).sub(offset):held.clone()).lerp(p,down)
        p.y+=.03*wind;lean-=.109*(1-down)
        closed=1-release;follow=1-withdraw
        hip+=.051*pulse(.28,.62,.94);lean+=.117*pulse(.22,.6,.93)-.094*pulse(.32,.57,.78)*clamp((sk.hr-.38)/.05)
        head[0]+=.144*down;mood=u>.7?'proud':'neutral'
      }else{
        const feed=e(.17,.51)-.92*e(.65,.855)
        const from=entering?f.local(start.world).sub(offset):held.clone()
        const radius=sk.hr
        head=[.171*nod+.09*pulse(.44,.59,.688)+.026*chew,h*.114*nod,-h*.088*feed]
        lean=.017*nod-.064*pulse(.29,.52,.79)
        const angle=.438+head[0]
        const food=info(obj), lip=food.b.max.y-base.c.y
        const bitePoint=V(h*.043,a.hy-hip-radius*sin(angle)-lip+.022,(a.hy-.65)*sin(lean)+radius*cos(angle)+base.d.z*.48)
        p=from.lerp(bitePoint,feed);p.y-=.049*wind+.084*e(.66,.873)
        shrinking=1-.39*bite;closed=follow=1
        mood=u>.548?'happy':'neutral'
        face={talk:clamp(pulse(.245,.506,.58)+.28*max(0,chew)),lid:.21+.79*pulse(.44,.553,.72),blush:.72*bite}
      }
      world=f.world(p.addScaledVector(offset,shrinking))
      obj.scale.copy(scale).multiplyScalar(shrinking);put(obj,world)
    }else if(twisting){
      closed=grip;hip+=.047*power;lean=.096*nod-(a.design&&brace?.014:.092)*power
      tilt=-h*.149*power;twist=-turn*.408
      head=[.32*nod-.135*power,h*.081*nod,h*.165*power]
      mood=u>.413&&u<.76?'straining':u>.77?'proud':'worried'
      if(lid)lid.rotation.y=lidAngle+turn
      if(obj.userData.stamp)obj.userData.stamp.rotation.y=lidAngle+turn
    }else if(load){
      hip=.036+(push?.099:.048)*pulse(.12,.48,1)+.031*e(.25,.6)
      lean=(push?.125:-.14)*reach+(push?.076:-.19)*power-.051*wind
      z=travel+(push?-.005:-.026)*power
      closed=grip
      world=f.world(f.local(initial).add(V(0,0,travel)));put(obj,world)
      mood=u>.34&&u<.831?'straining':u>.84?'tired':'worried'
      head=[.17*nod-.16*power,h*.32*nod,-h*.072*power]
    }else if(kind==='point'){
      twist=-h*.32*reach;tilt=h*.098*reach
      lean+=.106*pulse(.21,.473,.8)
      head=[.109*nod,h*.5*nod,-h*.097*reach]
      mood=u>.35?'proud':'neutral';face={mouth:u>.329&&u<.576?'o':'smile'}
    }else if(kind==='tap'){
      follow=e(.14,.376);lean+=.087*pulse(.31,.516,1)
      head=[.315*nod,h*.263*nod,-h*.088*nod]
      mood=u>.568?'proud':'neutral'
    }else if(falling){
      hip+=.068*wind+(extra.seat.position.y-extra.seat.scale.y-.011/k-.032)*flop-.052*bounce
      z=-.443*flop+.038*wind
      lean=.161*wind-.61*e(.16,.618)+.42*e(.635,.89)-.046*pulse(.73,.867,.98)
      tilt=.117*h*pulse(.14,.29,.59)
      head=[-.463*pulse(.197,.659,.86)+.274*e(.684,.92),h*.12*nod,-h*.155*kick]
      mood=u<.105?'neutral':u<.574?'shocked':u<.735?'fake pain':'worried'
      face={tear:.58*e(.712,.908)}
    }else if(sitting){
      const bottom=extra.seat.position.y-extra.seat.scale.y-.011/k
      const shift=stand?pulse(.044,.27,.88):pulse(.134,.44,.82)
      z=(base.b.max.z-.061)*sit
      hip=mix(.028,bottom-seatTop,sit)
      lean=.355*shift-.097*sit+.081*pulse(.67,.798,.965)
      head=[.243*shift-.092*sit,h*.176*nod,.032*nod]
      mood=shift>.71?'worried':u>.7?'happy':'neutral'
    }
    // Low grips lower the pelvis. High grips get the available leg extension.
    if(base&&!sitting&&!falling&&!load&&kind!=='point'){
      const level=kind==='tap'?base.b.max.y+.225:f.local(world).sub(offset).y
      hip+=clamp(.72-level,0,.32)*follow-clamp(level-1.09,0,.071)*follow
    }
    let root=V(x,0,z)
    if(start&&join<1){
      root.lerp(f.local(start.root),1-join)
      lean=mix(start.lean,lean,join);hip=mix(start.hip,hip,join)
      twist=mix(start.twist,twist,join);tilt=mix(start.tilt,tilt,join)
      head=head.map((v,j)=>mix(start.head[j],v,join))
    }
    const facingFrame=start&&join<1
      ?frame(f.origin,start.frame.angle+join*Math.atan2(sin(f.angle-start.frame.angle),cos(f.angle-start.frame.angle)),k):f
    const oldLocal=world=>world.clone().sub(start.root).applyQuaternion(start.frame.q.clone().invert()).divideScalar(k)
    const footStates=both((s,i)=>{
      const front=s===h
      let fx=s*(a.stance+(a.design&&twisting&&!brace?.010:.034)),fz=0,pitch=0,air=0,angle=s*.112
      if(a.design&&twisting)fz=-.029
      if(load){
        const slip=e(.45,.55)*.063+e(.6,.725)*.07
        fz=(front?.127:-.196)*e(0,.24)-travel+(push?1:-1)*slip
        if(push&&!front){fz-=.164*power;pitch=.227*power}
        if(!push)pitch=-.232*power
      }else if(brace&&front){
        let up=e(.341,.518)
        fx=mix(fx,block?.c.x??s*.37,up);fz=mix(fz,(block?.c.z??.296)-(a.design?.105:.043),up)
        air=(block?.b.max.y??0)*e(.255,.39)+.079*pulse(.277,.411,.518)
      }else if(falling){
        fx+=s*.069*flop;fz=-z+.027*flop
        pitch=-1.12*flop-.25*kick;air=(.155+s*h*.066)*kick+.016*flop
      }else if(sitting){fz=-z;fx+=s*.025*sit}
      if(start&&join<1){
        const prev=start.feet[i],p=oldLocal(prev.p)
        fx=mix(p.x,fx,join);fz=mix(p.z,fz,join)
        pitch=mix(prev.pitch,pitch,join);air=mix(prev.air,air,join)
      }
      return {fx,fz,pitch,angle,air,y:extra.soles[i](pitch,angle)+air}
    })
    // A planted foot takes priority over a requested hip height.
    for(const [i,b] of footStates.entries()){
      const dx=b.fx-(i*2-1)*a.stance
      b.ankle=.033+(a.design&&load?.055:0)+.02*abs(sin(b.pitch))+(load?.05:0)*smooth(abs(b.fz),.125,.327)
      b.heel=falling?.092*flop:0
      const reach=sqrt(max(0,(sk.leg*1.048)**2-dx*dx-(b.fz-b.heel)**2))
      const missing=.586-b.ankle-b.y-reach-hip
      if(missing>0&&sitting){
        // On a tall chair the seat supports the pelvis. Let the feet hang.
        b.air+=missing;b.y+=missing
      }else hip=max(hip,.586-b.ankle-b.y-reach)
    }
    const rotation=new T.Euler(lean,twist,tilt,'YXZ')
    const shoulders=both(s=>V(s*sk.shoulder,.315,0).applyEuler(rotation).add(V(0,.65,0)))
    const plans=both((s,i)=>{
      const active=i===hand,rest=V(s*(Math.max(.308,Math.abs(a.rest[i].to[0]))),.604,.06)
      const idle=orient(V(s*.21,-1,.31),V(-s,0,0))
      let rot=idle.clone(),W=rest.clone(),key='relaxed',target=null,normal=null
      let pole=V(s*.59,-1,-.21)
      const gripAt=(item,level,amount,angle=0,band=1)=>{
        const {c,d}=info(item)
        let radius=d.x/2,profile='round',edge=0
        const q=yaw(angle),center=c.clone()
        center.y=level??c.y
        const type=item.geometry?.type
        if(type==='SphereGeometry'){
          profile='sphere'
          const elevation=clamp((center.y-c.y)/radius,-.72,.72)
          q.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),s*Math.asin(elevation)))
          center.copy(c)
          band=min(band,clamp(radius/.134,.58,1))
        }else if(type==='BoxGeometry'||type==='RoundedBoxGeometry'||!item.isMesh&&!item.children.length){
          // Choose the closest side face in the prop's own orientation.
          const localQ=f.q.clone().invert().multiply(item.getWorldQuaternion(new T.Quaternion()))
          const X=V(1,0,0).applyQuaternion(localQ)
          const facing=Math.atan2(-X.z,X.x)
          const a=facing+Math.round((angle-facing)/(PI*.5))*PI*.5
          q.copy(yaw(a))
          const aligned=measure(item,frame(f.origin,f.angle+a,k),k)
          profile='flat';radius=aligned.d.x*.5;edge=max(0,aligned.d.z*.5+.004)
        }
        const {offset:r}=glove(a,i,radius,closed,band,profile,edge)
        key='curl'
        const near=center.add(r.applyQuaternion(q)).sub(root);near.y+=hip
        normal=V(s,0,0).applyQuaternion(q)
        near.addScaledVector(normal,(1-amount)*.11)
        W.lerp(near,amount)
        // Lift clear of the table before reaching across it.
        const clear=sin(PI*amount)
        W.y+=.198*clear
        W.z-=.098*clear
        rot=new T.Quaternion().setFromAxisAngle(V(1,0,0),1.07*(1-amount)).premultiply(q)
        if(!load)pole=V(s*1.38,-.41,-.53)
        if(amount===1)target=item
      }
      if((carry&&active)||twisting){
        const top=active&&twisting
        const item=top&&lid?lid:contact
        let level=info(item).c.y,band=1
        if(top){
          if(!lid)level=base.b.max.y-.044
          band=.61;pole=V(s*1.2,-.28,-.19)
        }else if(twisting)level+=.002
        gripAt(item,level,follow,top?turn:0,band)
        if(kind==='putDown')W.x+=s*.088*sin(PI*withdraw)
      }else if(load){
        const handle=obj.userData.handles?.[i]
        if(!push)gripAt(handle||contact,handle?null:clamp(.73,base.b.min.y,base.b.max.y),reach)
        else{
          key='press';normal=V(0,0,-1)
          const g=handShape(a,i,key),surf=info(contact)
          const x=s*min(.185,surf.d.x*.32),y=clamp(.728-hip,surf.b.min.y+.02,surf.b.max.y-.23)
          const anchor=V(surf.c.x+x,y+.108,surf.b.min.z)
          if(contact.geometry?.type==='SphereGeometry'){
            normal=V(x,0,-sqrt(max(0,surf.d.z**2*.25-x*x))).normalize()
            anchor.copy(surf.c).addScaledVector(normal,surf.d.z*.5)
          }else if(contact.geometry?.type==='BoxGeometry'){
            const ray=new T.Raycaster(f.world(anchor.clone().add(V(0,0,-1))),V(0,0,1).applyQuaternion(f.q))
            const hit=ray.intersectObject(contact,false)[0]
            if(hit){
              normal=hit.face.normal.clone().transformDirection(contact.matrixWorld).applyQuaternion(f.q.clone().invert())
              anchor.copy(f.local(hit.point))
            }
          }
          if(contact.geometry?.type==='SphereGeometry'){
            // Cup the pads just enough for the tangent of the round face.
            const mesh=g.children[0].children[0],geo=mesh.geometry,pos=geo.attributes.position
            if(!mesh.userData.pad)mesh.userData.pad=pos.clone()
            for(let j=0;j<pos.count;j++){
              const y=pos.getY(j)-.117
              pos.setZ(j,mesh.userData.pad.getZ(j)+min(.034,y*y/max(.08,surf.d.x)))
            }
            pos.needsUpdate=true;geo.computeVertexNormals()
          }else{
            const mesh=g.children[0].children[0]
            if(mesh.userData.pad){
              mesh.geometry.attributes.position.copy(mesh.userData.pad)
              mesh.geometry.attributes.position.needsUpdate=true
              mesh.geometry.computeVertexNormals()
              delete mesh.userData.pad
            }
          }
          const q=orient(Y,normal.clone().negate())
          const depth=support(g,q,k,normal.clone().negate())
          const w=anchor.addScaledVector(normal,depth).sub(root);w.y-=contact.geometry?.type==='SphereGeometry'?.125:.108
          w.y+=hip;W.lerp(w,reach);rot.slerp(q,e(.102,.211))
          W.z-=.081*sin(PI*reach)
          if(reach===1)target=contact
        }
      }else if(active&&kind==='point'){
        // Open the index once the hand is aimed at the target.
        key=reach>.80?'point':'fist'
        const aim=center.clone().sub(root);aim.y+=hip
        const dir=pointLane(aim.sub(shoulders[i]).normalize(),shoulders[i],root,hip,f,o,a)
        const w=shoulders[i].clone().addScaledVector(dir,sk.arm*(.943+.055*pulse(.355,.488,.718)))
        w.x+=s*.036;W.lerp(w,reach)
        rot.slerp(orient(dir,V(0,-1,0)),reach)
      }else if(active&&kind==='tap'){
        key='point';normal=Y
        const q=orient(V(0,-1,0),V(-s,0,0)),g=handShape(a,i,key)
        const tip=wristTip(g,q,k),len=-tip.y
        const w=V(base.c.x-tip.x,base.b.max.y+len+hip+.057*(1-e(.389,touch)+e(.741,.903)),base.c.z-tip.z).sub(root)
        W.lerp(w,follow);W.y+=.205*sin(PI*follow);W.z-=.085*sin(PI*follow);rot.slerp(q,follow);pole=V(s*1.4,-1,.07)
        if(u>=touch&&u<=.741)target=contact
      }else if(falling){
        const row=pulse(.098,.302,.656),phase=PI*3.6*u+.47*s*h
        const dir=V(s*(.52+.31*row),-.8+row*(1.1+.93*cos(phase)),.19+.93*row*sin(phase)-.61*flop).normalize()
        W=shoulders[i].clone().addScaledVector(dir,sk.arm*.924)
        const pad=e(.389,.603)
        W.lerp(V(s*.314,.553,-.197),pad)
        rot=orient(dir,V(0,0,1)).slerp(orient(V(s*.45,0,-1),V(0,-1,0)),pad);key='open'
      }else if(sitting){
        W.z+=.193*wind+.155*sit;W.y+=.144*wind+.04*sit
        rot.slerp(orient(V(0,-.19,1),V(0,-1,0)),sit)
      }else{
        W.z+=.059*power+.042*wind;W.y+=.114*power
        W.x+=s*.055*wind
      }
      if(start&&join<1){
        let p=oldLocal(start.wrists[i].p);p.y+=start.hip
        W.lerp(p,1-join)
        rot.slerp(start.frame.q.clone().invert().multiply(start.wrists[i].q),1-join)
        const old=start.arms[i]
        const bend=old[1].clone().sub(old[0].clone().lerp(old[2],.5))
        if(bend.lengthSq()>1e-8)pole.normalize().lerp(bend.normalize(),1-join)
        if(join===0)key=start.plans[i].key
      }
      return {W,rot,pole,key,target,normal}
    })
    // Translate the entire stance before resorting to a reach warning.
    if(!sitting&&!falling&&join===1){
      let forward=0
      for(const [i,b] of plans.entries())if(b.target){
        const q=b.W.clone().sub(shoulders[i])
        const dz=sqrt(max(0,(sk.arm*1.067)**2-q.x*q.x-q.y*q.y))
        forward=max(forward,min(.34,q.z-dz))
      }
      if(forward){
        root.z+=forward
        for(const b of plans)if(b.target)b.W.z-=forward
      }
    }
    placePerson(a,facingFrame,facingFrame.local(f.world(root)))
    const legs=both((s,i)=>{
      const b=footStates[i]
      return solve(V(s*a.stance,.586,0),V(b.fx,b.y+hip+b.ankle,b.fz-b.heel),V(s*(brace&&s===h?(a.design?1.35:.81):.096),.08,1),sk.leg,1.049,n=>problem('leg '+i,n))
    })
    const arms=[]
    const p={hip,lean,twist,tilt,hemFloor:sitting?seatTop:0,headRot:head,hips:falling||sitting||brace,
      feet:footStates.map((b,i)=>{let v=legs[i][2];return [v.x,v.z+b.heel,v.y-hip-b.ankle,b.angle]}),
      pitch:footStates.map(b=>b.pitch),legPaths:legs.map(L=>L.map(v=>v.toArray()))}
    function pose(){
      p.arms=plans.map(({W,rot,pole,key},i)=>{
        const chain=arms[i]=solve(shoulders[i],W,pole.clone(),sk.arm,1.079,n=>problem('arm '+i,n))
        const [,E,B]=chain
        return {to:B.toArray(),elbow:E.toArray(),dir:B.clone().sub(E).normalize().toArray(),hand:key}
      })
      p.move=true
      a.pose(p)
      extra.seat.visible=!!p.hips
      plans.forEach((b,i)=>a.hands[i].g.quaternion.copy(b.rot))
      a.group.updateWorldMatrix(true,true)
    }
    pose()
    for(let pass=0;pass<3;pass++){
      let adjust=false
      plans.forEach((b,i)=>{
        if(!b.target)return
        const dist=gap(a.hands[i].g,b.target)
        if(isFinite(dist)&&abs(dist)>.00045&&abs(dist)<.13){
          b.W.addScaledVector(b.normal,-dist/k);adjust=true
        }
      })
      if(!adjust)break
      pose()
    }
    a.tick?.(t)
    const puff=kind==='eat'?bite*(1-.24*chew):0
    extra.cheek(h,puff)
    const expression={mood,look:[h*(kind==='point'?.98:.42)*look,(falling?-.69:kind==='point'?.13:.77)*look],...face}
    const override=typeof o.face==='function'?o.face(t,u):o.face
    a.face(typeof override==='string'?override:{...(start&&join===0?start.expression:expression),...override})
    const result={obj,kind,closed,u,seatTop,sit,frame:f,expression,brace,hand,stand,arms,legs,plans,footStates,hip,lean,twist,tilt,head,
      block,world,root:xyz(a.group),held:kind==='grab'||kind==='eat',floor:f.origin.y,
      feet:sk.shoes.map((shoe,i)=>({p:xyz(shoe),pitch:footStates[i].pitch,air:footStates[i].air})),
      wrists:a.hands.map(({g})=>({p:xyz(g),q:g.getWorldQuaternion(new T.Quaternion())}))}
    state.set(a,result)
    return result
  }
  sample.marks=marks
  const finish=sample(t0+dur)
  last.set(a,{finish,end:t0+dur})
  sample(t0)
  return sample
}
export const grab=(a,b,o)=>cue('grab',a,b,o)
export const putDown=(a,b,o)=>cue('putDown',a,b,o)
export const twist=(a,b,o)=>cue('twist',a,b,o)
export const push=(a,b,o)=>cue('push',a,b,o)
export const pull=(a,b,o)=>cue('pull',a,b,o)
export const point=(a,b,o)=>cue('point',a,b,o)
export const tap=(a,b,o)=>cue('tap',a,b,o)
export const fall=(a,b,o)=>cue('fall',a,b,o)
export const sit=(a,b,o)=>cue('sit',a,b,o)
export const eat=(a,b,o)=>cue('eat',a,b,o)

export function check(a,furniture=[]){
  const b=state.get(a),sk=a.skeleton,out=[]
  for(const i of [0,1]){
    for(const [part,chain,rest,limit] of [['arm',b.arms[i],sk.arm,1.08],['leg',b.legs[i],sk.leg,1.05]]){
      const end=part==='arm'?a.hands[i].g.position:chain[2]
      const ratio=(chain[0].distanceTo(chain[1])+chain[1].distanceTo(end))/rest
      if(ratio>limit)out.push(a.id+' '+part+' '+i+' reaches '+ratio.toFixed(4)+' times rest length.')
    }
    const {target,key}=b.plans[i]
    if(target){
      const dist=gap(a.hands[i].g,target)
      if(!(abs(dist)<=.006))out.push(a.id+' '+key+' hand '+i+' is '+(1000*abs(dist)).toFixed(2)+' mm '+(dist<0?'inside':'off')+' the '+b.kind+' target.')
    }
    if(key==='press'&&target){
      const g=a.hands[i].g,inv=g.matrixWorld.clone().invert(),sdf=field(target),v=V()
      let palm=Infinity,tips=Infinity
      vertices(g,new T.Matrix4(),p=>{
        v.copy(p).applyMatrix4(inv)
        if(v.y>.15)tips=min(tips,sdf(p))
        if(v.y>.032&&v.y<.096&&abs(v.x)<.044)palm=min(palm,sdf(p))
      })
      if(!(abs(palm)<=.006&&abs(tips)<=.006))out.push(a.id+' flat hand '+i+' has a palm gap of '+(palm*1000).toFixed(2)+' mm and a finger gap of '+(tips*1000).toFixed(2)+' mm.')
    }
    if(key==='point'&&b.kind==='tap'&&target){
      const g=a.hands[i].g
      const toLocal=g.matrixWorld.clone().invert(),sdf=field(target),v=V()
      let tip=Infinity
      vertices(g,new T.Matrix4(),p=>{if(v.copy(p).applyMatrix4(toLocal).y>.21)tip=min(tip,sdf(p))})
      if(!(abs(tip)<=.006))out.push(a.id+' index fingertip misses the button by '+(tip*1000).toFixed(2)+' mm.')
    }
    if(key==='curl'&&target&&b.closed>=.999){
      const parts=a.hands[i].o.curl.children
      for(let j=0;j<parts.length;j++){
        const d=gap(parts[j],target)
        if(!(abs(d)<=.006))out.push(a.id+' hand '+i+' '+(j?'digit '+j:'palm')+' misses contact by '+(d*1000).toFixed(2)+' mm.')
      }
    }
    const floor=bounds(sk.shoes[i]).min.y-b.floor
    const lifted=(b.kind==='sit'&&b.footStates[i].air>0)||(b.kind==='fall'&&b.u>.24)||(b.brace&&i===b.hand&&b.u>.255&&b.u<.518)
    const supportHeight=b.brace&&i===b.hand&&b.u>=.518?(b.block?.b.max.y??0)*a.scale:0
    if(floor<-.0001||(!lifted&&abs(floor-supportHeight)>.0001))out.push(a.id+' shoe '+i+' is '+(floor*1000).toFixed(2)+' mm above the floor.')
  }
  const parts=[a.head,a.coat,...sk.legs,...sk.arms,...sk.shoes,...a.hands.map(h=>h.g),a.cueParts.seat]
  const labels=['head','coat','left leg','right leg','left sleeve','right sleeve','left shoe','right shoe','left hand','right hand','seat']
  const extents=parts.map(p=>p.visible?bounds(p):new T.Box3())
  if((b.kind==='sit'&&b.sit===1)||(b.kind==='fall'&&b.u>=.818)){
    const error=extents.at(-1).min.y-b.floor-b.seatTop*a.scale
    if(abs(error)>.0001)out.push(a.id+' is '+(error*1000).toFixed(2)+' mm above the landing surface.')
  }
  for(const [i,box] of extents.entries()){
    if(box.min.y<b.floor-.0001)out.push(a.id+' '+labels[i]+' is '+((b.floor-box.min.y)*1000).toFixed(2)+' mm below the floor.')
  }
  for(const m of furniture){
    const box=bounds(m)
    if(!extents.some(b=>b.intersectsBox(box)))continue
    const sdf=field(m)
    for(const [i,p] of parts.entries()){
      if(!extents[i].intersectsBox(box))continue
      let minD=0
      vertices(p,new T.Matrix4(),v=>{if(box.containsPoint(v))minD=min(minD,sdf(v))})
      if(minD<-.0001)out.push(a.id+' '+labels[i]+' intersects '+m.name+' by '+(-minD*1000).toFixed(2)+' mm.')
    }
  }
  return out
}

