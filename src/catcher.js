// Checks an already posed scene. All measurements are world metres or frame fractions.
// Cast stores the actual tube control points on each regenerated mesh.
const clamp=x=>Math.max(0,Math.min(1,x)), round=x=>+x.toFixed(4)
const path=m=>m.name.split('|').map(q=>q.split(',').map(Number))
const shown=o=>!!o&&o.visible&&(!o.parent||shown(o.parent))
const id=a=>a.group.name||a.id
const pair=[0,1]
const length=pts=>pts.slice(1).reduce((s,p,i)=>s+p.distanceTo(pts[i]),0)
function parts(a){
 const [leg0,leg1,arm0,arm1]=a.body.children.slice(2,6)
 return {arms:[arm0,arm1],legs:[leg0,leg1],feet:a.rig.children.slice(1,3)}
}

// Optional depth-tested flat ID pass. No change to the main colour or depth buffer.
function masks(T,renderer,scene,camera){
 const materials=[],h=288,w=Math.round(h*(camera.aspect||1.778)),pixels=new Uint8Array(w*h*4)
 const target=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 function paint(n){
   return materials[n]??=new T.MeshBasicMaterial({color:new T.Color((n&255)/255,(n>>8)/255,0),side:T.DoubleSide,toneMapped:false})
 }
 function sample(roots){
   const ids=new Map(roots.map((o,i)=>[o,i+1])),old=[],prev=renderer.getRenderTarget(),bg=scene.background,auto=renderer.shadowMap.autoUpdate,override=scene.overrideMaterial
   function walk(o,n){
     if(!o.visible)return
     n=ids.get(o)||n
     if(o.material){
       old.push([o,o.material])
       if(o.userData.ink||!o.isMesh||o.material.visible===false||o.material.transparent&&o.material.opacity<.5||o.material.depthWrite===false)o.material=hidden
       else o.material=paint(n)
     }
     for(const c of o.children)walk(c,n)
   }
   try{
     scene.background=new T.Color(0);scene.overrideMaterial=null;renderer.shadowMap.autoUpdate=false
     walk(scene,0)
     renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera)
     renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
   }finally{
     renderer.setRenderTarget(prev);scene.background=bg;scene.overrideMaterial=override;renderer.shadowMap.autoUpdate=auto
     for(const [o,m] of old)o.material=m
   }
   const count=new Uint32Array(roots.length+1)
   for(let i=0;i<pixels.length;i+=4)count[pixels[i]+256*pixels[i+1]]++
   return {seen:o=>count[ids.get(o)]>=5,area:o=>(count[ids.get(o)]||0)/(h*h),at:p=>{
     const x=Math.floor(p.x*w),y=h-1-Math.floor(p.y*h),k=(y*w+x)*4
     return x>=0&&x<w&&y>=0&&y<h?roots[pixels[k]+256*pixels[k+1]-1]:null
   }}
 }
 const hidden=new T.MeshBasicMaterial({visible:false})
 return {sample,dispose(){target.dispose();hidden.dispose();materials.forEach(m=>m.dispose())}}
}

export function makeCatcher({THREE:T,scene,camera,people=[],solids=[],holds=[],objects=[],important,
                            cuts=[],floor=0,renderer,limits={},points=[],exposures}){
 const V=(...q)=>new T.Vector3(...q),pos=o=>V().setFromMatrixPosition(o.matrixWorld)
 const world=(o,...q)=>V(...q).applyMatrix4(o.matrixWorld)
 const mask=renderer&&masks(T,renderer,scene,camera)
 const props=[...new Set([...objects,...holds.map(h=>h.object),...points.map(h=>h.object),...holds.map(h=>h.takeFrom).filter(Boolean)])]
 const rest=new Map(),ray=new T.Raycaster(),stock=new Map()
 // Compare copies by their geometry structure, ignoring the object's pose and name.
 function inventory(spec){
   const signature=o=>[o.type,o.geometry?.type,o.geometry?.attributes.position?.count,o.children.length].join('/')
   const shape=o=>signature(o)+'|'+o.children.filter(c=>!c.userData.ink).map(signature).join('|')
   const match=shape(spec.object)
   return spec.takeFrom.children.filter(o=>o.visible&&(spec.matches?spec.matches(o):shape(o)===match)).length
 }
 let previous,still,anchor,lastPicture
 const mini=renderer&&typeof document!=='undefined'?document.createElement('canvas'):null
 if(mini){mini.width=128;mini.height=72}
 const ctx=mini?.getContext('2d',{willReadFrequently:true})
 const started=new Map()
 function localBox(o){
   const b=new T.Box3(),inv=o.matrixWorld.clone().invert()
   o.traverseVisible(m=>{
     if(!m.isMesh||m.userData.ink)return
     const g=m.geometry
     if(!g.boundingBox)g.computeBoundingBox()
     b.union(g.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)))
   })
   return b
 }
 function volume(spec){
   const o=spec.object||spec,b=spec.box
   const box=b?.isBox3?b:b?new T.Box3(V(...b.slice(0,3)),V(...b.slice(3))):localBox(o)
   const inv=o.matrixWorld.clone().invert(),scale=o.matrixWorld.getMaxScaleOnAxis()
   const cyl=spec.radius??o.geometry?.parameters?.radiusTop
   const y=spec.y||[box.min.y,box.max.y]
   function sdf(p){
     const q=p.clone().applyMatrix4(inv)
     if(cyl!=null){
       const r=Math.hypot(q.x,q.z)-cyl,v=Math.max(y[0]-q.y,q.y-y[1])
       return (Math.hypot(Math.max(r,0),Math.max(v,0))+Math.min(0,Math.max(r,v)))*scale
     }
     const a=box.min,b=box.max
     if(!box.containsPoint(q))return box.distanceToPoint(q)*scale
     return Math.max(a.x-q.x,q.x-b.x,a.y-q.y,q.y-b.y,a.z-q.z,q.z-b.z)*scale
   }
   return {o,sdf,inv,cyl,scale}
 }
 function at(t){
   scene.updateMatrixWorld(true);camera.updateWorldMatrix(true,false)
   const eye=pos(camera),aspect=camera.aspect||1,found=[],tracks=new Map()
   const dt=t-previous?.t
   const cut=!previous||dt<=0||dt>.5||cuts.some(c=>previous.t<c&&t>=c)||
     (!cuts.length&&(eye.distanceTo(previous.eye)>Math.max(.55,dt*7)||camera.quaternion.angleTo(previous.q)>.45||Math.abs(camera.fov-previous.fov)>9))
   if(cut)started.clear()
   if(dt<=0)stock.clear()
   function persists(key,seconds){
     const e=started.get(key)
     const start=e&&e.last===previous?.t?e.start:t
     started.set(key,{start,last:t})
     return t-start>=seconds
   }
   const project=p=>{
     const q=p.clone().project(camera)
     return {x:(q.x+1)/2,y:(1-q.y)/2,z:q.z}
   }
   const inside=(p,r=0)=>p.z>=-1&&p.z<=1&&p.x>=-r/aspect&&p.x<=1+r/aspect&&p.y>=-r&&p.y<=1+r
   const dist=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y)
   const size=(p,r)=>Math.abs(camera.projectionMatrix.elements[5]*r*.5/(camera.isOrthographicCamera?1:p.clone().applyMatrix4(camera.matrixWorldInverse).z))
   const cast=people.filter(a=>shown(a.group)).map(a=>({a,...parts(a)}))
   const roots=[...cast.flatMap(({a,legs,arms,feet})=>[a.group,a.head,...legs,...arms,...feet,...a.hands.map(h=>h.g)]),...props,...new Set(solids.map(b=>b.object||b))]
   const view=mask?.sample(roots)
   const seen=(o,p,r=.02)=>{
     if(!shown(o))return false
     if(view)return view.seen(o)
     if(!inside(project(p),size(p,r)))return false
     const d=p.distanceTo(eye)
     ray.set(eye,p.clone().sub(eye).normalize());ray.far=d-r
     return !ray.intersectObjects(scene.children,true).some(h=>shown(h.object)&&!h.object.userData.ink&&h.object.material?.depthWrite!==false)
   }
   function warn(what,who,by,p,unit='m',side){
     if(!Number.isFinite(by))return
     const q=p.isVector3?project(p):p
     found.push({what,who,by:round(by),unit,where:[round(clamp(q.x)),round(clamp(q.y))],side})
   }
   function track(o,who,p,jump=false){
     const q=project(p)
     tracks.set(o,{p,q})
     const last=previous?.tracks.get(o)
     if(jump&&!cut&&last&&p.distanceTo(last.p)>Math.max(.22,dt*5)&&dist(q,last.q)>.13)
       warn('jump without cut',who,p.distanceTo(last.p),q)
   }
   const blocks=solids.filter(s=>shown(s.object||s)).map(volume)
   for(const b of blocks)if(b.sdf(eye)<0)warn('camera inside solid',b.o.name||'solid',-b.sdf(eye),{x:.5,y:.5})
   const hands=[],heads=[]
   const leads=typeof important==='function'?important(t):important
   for(const {a,legs,arms,feet} of cast){
     const who=id(a),scale=a.body.matrixWorld.getMaxScaleOnAxis(),center=pos(a.head)
     const R=a.head.children[0].geometry.parameters.radius*a.head.matrixWorld.getMaxScaleOnAxis()
     const q=project(center),r=size(center,R),headSeen=seen(a.head,center,R)
     const priority=leads?leads.includes(a)||leads.includes(who):true
     const torso=world(a.body,0,.73,0),bodySeen=seen(a.group,torso,.18*scale)
     if(eye.distanceTo(center)<R)warn('camera inside head',who,R-eye.distanceTo(center),{x:.5,y:.5})
     if(headSeen||bodySeen)track(a.group,who,pos(a.group),true)
     if(headSeen){
       track(a.head,who,world(a.head,0,0,R/scale))
       // A sliver of hair through a window does not establish a visible reaction.
       if(!view||view.area(a.head)>.18*Math.PI*r*r)heads.push({a,R,center,r})
       const over=Math.max(-q.x*aspect,(q.x-1)*aspect,-q.y,q.y-1)+r
       if(priority&&r<.32&&over>.18*r)warn('face cut at edge',who,clamp(over/(2*r)),q,'diameter')
       if(priority&&inside(q)&&r*2<(limits.minFace??.105))warn('face too small',who,2*r,q,'height')
     }
     if(bodySeen){
       for(const b of blocks){
         for(const y of [.54,.74,.91]){
           const pt=world(a.body.children[0],0,y-.65,0),depth=.12*scale-b.sdf(pt)
           if(depth>.047*scale&&inside(project(pt))){warn('body in furniture',who,depth,pt);break}
         }
       }
     }
     if(!rest.has(a)){
       // Undo chest lean/twist before measuring the neutral shoulder to wrist.
       const inv=a.body.children[0].matrix.clone().invert()
       const shoulders=arms.map(m=>V(...path(m)[0]).applyMatrix4(inv).add(V(0,.65,0)))
       const spans=a.rest.map((v,i)=>v.to?length([shoulders[i],V(...v.to).lerp(shoulders[i],.5).add(V((i?1:-1)*(v.out??.1),-v.drop||0,0)),V(...v.to)]):0)
       rest.set(a,{arms:spans.map((n,i)=>n||spans[1-i]||.47),leg:Math.hypot(.586-.344,.017)+Math.hypot(.344-.033,.017)})
     }
     for(const i of pair){
       const hand=a.hands[i].g,wrist=pos(hand),palm=world(hand,0,.105,0),hp=project(palm),hr=size(palm,.103*scale)
       const vis=seen(hand,palm,.1*scale),arm=arms[i],leg=legs[i],shoe=feet[i]
       if(vis)track(hand,who,palm)
       if(shown(hand)){
         hands.push({a,i,hand,palm,hp,hr,vis,scale})
         if(view&&priority&&!vis&&headSeen&&inside(hp)&&view.seen(arm)&&r>.17){
           const blocker=blocks.find(b=>b.o===view.at(hp)||b.sdf(palm)<.12*scale||b.sdf(wrist)<.09*scale)
           if(blocker&&size(palm,.08*scale)>.035){
             // Only an exposed sleeve touching the occluder is a composition issue.
             let gap=Infinity
             for(let j=0;j<24;j++)for(let k=1;k<=4;k++){
               const test={x:hp.x+Math.sin(j*.262)*hr*k*.71/aspect,y:hp.y+Math.cos(j*.262)*hr*k*.71}
               if(view.at(test)===arm)gap=Math.min(gap,k*.71*hr)
             }
             if(gap<Infinity)warn('sleeve ends at furniture',who,gap,hp,'height',i)
           }
         }
         if(priority&&headSeen&&r<.19&&inside(q)&&seen(arm,wrist,.08*scale)&&
            Math.max(-hp.x*aspect,(hp.x-1)*aspect) > -.25*hr&&hp.z<1&&hp.y>0&&hp.y<1&&persists(hand,.18))
           warn('outer hand cropped',who,Math.max(-hp.x*aspect,(hp.x-1)*aspect)+hr,hp,'height',i)
       }
       for(const [m,kind] of [[leg,'leg'],[arm,'arm']]){
         if(!shown(m))continue
         const points=path(m).map(v=>V(...v).applyMatrix4(m.matrix)),worldPts=points.map(p=>p.clone().applyMatrix4(m.parent.matrixWorld))
         const mid=worldPts[Math.floor(points.length/2)]
         if(!seen(m,mid,.08*scale))continue
         const isArm=m===arm,side=i?1:-1
         const [start,joint]=points,end=points.at(-1)
         const span=length(points),ratio=span/(isArm?rest.get(a).arms[i]+.036:rest.get(a).leg)
         const straight=start.distanceTo(end)/span
         const inView=worldPts.every(p=>inside(project(p)))
         const imageLength=worldPts.slice(1).reduce((sum,p,j)=>sum+dist(project(worldPts[j]),project(p)),0)
         const readsLong=!isArm||imageLength>size(mid,(rest.get(a).arms[i]+.036)*scale)*1.16
         const projectedSpan=dist(project(worldPts[0]),project(worldPts.at(-1)))
         // A long arm coming straight at the lens can be effectively invisible.
         const clearBend=!view||[.25,.45,.6,.75].some(u=>{
           const p=worldPts[0].clone().lerp(mid,u)
           return view.at(project(p))===m
         })
         // Reject slivers behind other objects even if all joints project inside the frame.
         const exposed=!view||view.area(m)>.25*imageLength*size(mid,.14*scale)
         if(inView&&exposed&&readsLong&&clearBend&&projectedSpan>.055&&ratio>(isArm?(limits.arm??1.58):(limits.leg??1.33))&&
            (!isArm||straight>.94||ratio>2.25)&&(!isArm||vis||!shown(hand)))
           warn(kind+' too long',who,ratio,mid,'x rest',i)
         if(!isArm){
           const delta=start.distanceTo(V(side*a.stance,.535,0))
           if(delta>.18&&inside(project(worldPts[0])))warn('leg detached from hip',who,delta*scale,worldPts[0],'m',i)
           if(joint.y>.73&&start.y>.48&&end.y>.5&&inside(project(mid)))warn('knee exits shirt',who,(joint.y-start.y)*scale,mid,'m',i)
         }else if(points.length===3){
           const bend=joint.clone().sub(start.clone().lerp(end,.5))
           if(inside(project(mid))&&(side*bend.x<-.16&&side*joint.x<0||bend.z>.18&&end.z<.16&&end.y<start.y)&&straight<.9)
             warn('elbow reversed',who,bend.length()*scale,mid,'m',i)
         }
       }
       const foot=pos(shoe)
       if(seen(shoe,foot,.105*scale)){
         track(shoe,who,foot)
         // Exact vertical support of both transformed shoe ellipsoids.
         const sole=shoe.children.map(m=>{
           const e=m.matrixWorld.elements
           return V(-e[1],-e[5],-e[9]).normalize().applyMatrix4(m.matrixWorld)
         }).sort((a,b)=>a.y-b.y)[0]
         const level=typeof floor==='function'?floor(sole.x,sole.z):floor
         if(sole.y<level-.018*scale&&inside(project(sole)))warn('foot below floor',who,level-sole.y,sole,'m',i)
       }
     }
   }
   for(const h of hands.filter(h=>h.vis)){
     for(const k of hands){
       if(h.a===k.a||k.vis&&hands.indexOf(h)>hands.indexOf(k)||!inside(k.hp,k.hr))continue
       const overlap=1-dist(h.hp,k.hp)/(h.hr+k.hr)
       if(overlap>.17&&(k.vis||!view||view.at(k.hp)===h.hand))warn('hands overlap',id(h.a)+' / '+id(k.a),overlap,h.hp,'span')
     }
     for(const {a,R,center,r} of heads){
       for(const sign of (h.a===a?[-1,1]:[-1,1,-2,2,0])){
         const cheek=Math.abs(sign)===2
         const p=(cheek?V(Math.sign(sign)*.39,-.29,.874):sign?V(sign*.325,-.03,.944):V(0,-.38,.925)).multiplyScalar(R).applyQuaternion(a.head.getWorldQuaternion(new T.Quaternion())).add(center)
         if(p.clone().sub(center).dot(eye.clone().sub(p))<0||p.distanceTo(eye)<h.palm.distanceTo(eye)-.06*h.scale)continue
         const q=project(p),gap=dist(q,h.hp)
         if(!inside(q,.2*r)||gap>1.9*h.hr+.27*r)continue
         // Open fingertips extend well beyond the palm. Sample the eye's disc.
         let hits=0,n=0
         for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++)if(x*x+y*y<=10){
           const sample={x:q.x+x*r*.074/aspect,y:q.y+y*r*.074,z:q.z}
           if(!inside(sample))continue
           n++
           if(view?view.at(sample)===h.hand:dist(sample,h.hp)<h.hr)hits++
         }
         if(hits>=3&&hits/n>.09){
           warn(cheek?'hand across cheek':sign?'hand across eye':'hand across mouth',id(h.a)+' / '+id(a),hits/n,q,'area',h.i);break
         }
       }
     }
   }
   for(const o of props)if(shown(o)){
     const depth=blocks.some(b=>b.o===o)?0:-volume(o).sdf(eye)
     if(depth>0)warn('camera inside solid',o.name||'prop',depth,{x:.5,y:.5})
     if(seen(o,pos(o),.1))track(o,o.name||'prop',pos(o),true)
   }
   for(const {person,hand,object,tolerance=15} of points){
     const h=hands.find(k=>k.a===person&&k.i===hand)
     if(!h?.vis||!h.hand.children.some(o=>o.visible&&o===person.hands[hand].o.point)||!tracks.has(object))continue
     const v=world(h.hand,0,1,0).sub(pos(h.hand)).normalize()
     const error=v.angleTo(pos(object).sub(h.palm))*180/Math.PI
     if(error>tolerance)warn('point misses target',id(person)+' / '+object.name,error,h.hp,'deg',hand)
   }
   for(const spec of holds){
     if(spec.takeFrom&&t<spec.from&&tracks.has(spec.takeFrom))stock.set(spec,inventory(spec))
     if(t<(spec.from??-Infinity)||t>(spec.to??Infinity)||!shown(spec.object))continue
     const h=hands.find(k=>k.a===spec.person&&k.i===spec.hand)
     if(!h||(!h.vis&&!seen(spec.object,pos(spec.object),.1)))continue
     if(h.vis&&stock.get(spec)>0&&tracks.has(spec.object)&&tracks.has(spec.takeFrom)){
       const excess=inventory(spec)-stock.get(spec)+1
       if(excess>0)warn('source count unchanged',id(h.a)+' / '+spec.object.name,excess,pos(spec.takeFrom),'extra',h.i)
     }
     const {sdf,inv,cyl}=volume(spec)
     let depth=Infinity,point,reach=0
     h.hand.traverseVisible(m=>{
       if(!m.isMesh||m.userData.ink)return
       const attr=m.geometry.attributes.position,v=V()
       for(let j=0;j<attr.count;j++){
         v.fromBufferAttribute(attr,j).applyMatrix4(m.matrixWorld)
         const d=sdf(v)
         if(d<depth){depth=d;point=v.clone()}
         if(spec.grip==='rim'&&d<.013){const l=v.clone().applyMatrix4(inv);reach=Math.max(reach,Math.hypot(l.x,l.z))}
       }
     })
     if(!point||!inside(project(point)))continue
     if(view&&!h.vis&&view.at(project(point))!==spec.object)continue
     const who=id(h.a)+' / '+(spec.object.name||'prop')
     // A closed shaft grip encloses the handle. Its palm, unlike the fingers,
     // should still be outside. Keep the surface test for missed grips.
     const intrusion=spec.grip==='shaft'?sdf(h.palm):depth
     if(intrusion<-(spec.tolerance??.004))warn('hand inside prop',who,-intrusion,point,'m',h.i)
     else if(h.vis&&tracks.has(spec.object)&&depth>(spec.gap??.018))warn('grip misses prop',who,depth,point,'m',h.i)
     if(h.vis&&cyl&&spec.grip==='rim'&&depth<.013&&reach<cyl*.88)warn('grip misses rim',who,cyl-reach,point,'m',h.i)
   }
   // The supplied exporter averages M samples over half a 30 fps frame.
   // Estimate the spacing between silhouettes, never infer blur from a cut.
   const samples=exposures?.(t)??1
   if(!cut&&samples>1){
     let max=limits.ghost??.012,where
     for(const [o,{q}] of tracks){
       const last=previous.tracks.get(o)
       if(!last||!inside(last.q)||!inside(q))continue
       const step=dist(q,last.q)/(dt*60*samples)
       if(step>max){max=step;where=q}
     }
     if(where)warn('exposure spacing','shot',max,where,'height')
   }
   // Catch unregistered movement and facial texture changes in a locked shot.
   let changed=false
   if(ctx){
     ctx.drawImage(renderer.domElement,0,0,128,72)
     const pic=ctx.getImageData(0,0,128,72).data
     if(lastPicture){
       let n=0
       for(let i=0;i<pic.length;i+=4)if(Math.abs(pic[i]-lastPicture[i])+Math.abs(pic[i+1]-lastPicture[i+1])+Math.abs(pic[i+2]-lastPicture[i+2])>65)n++
       changed=n>12
     }
     if(changed||cut||!lastPicture)lastPicture=pic
   }
   if(cut||changed||eye.distanceTo(previous.eye)>.003||camera.quaternion.angleTo(previous.q)>.002||Math.abs(camera.fov-previous.fov)>.02||!anchor||tracks.size!==anchor.size||[...tracks].some(([o,v])=>!anchor.has(o)||dist(v.q,anchor.get(o).q)>.006)){
     still=t;anchor=tracks
   }else if(t-still>2.5)warn('static frame','shot',t-still,{x:.5,y:.5},'s')
   previous={t,eye,tracks,q:camera.quaternion.clone(),fov:camera.fov}
   return found
 }
 return {at,dispose(){mask?.dispose()},reset(){previous=anchor=lastPicture=undefined;stock.clear()}}
}
