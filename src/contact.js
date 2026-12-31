import * as T from 'three'
import {inked,cel,tube,inkU} from './ink.js'
export const V=(...v)=>new T.Vector3(...v), Y=V(0,1,0)
export const yaw=a=>new T.Quaternion().setFromAxisAngle(Y,a)
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export function smooth(x,a=0,b=1){let k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
export const ink=m=>m.children.find(x=>x.userData.ink)?.material?.uniforms?.w?.value||0
// For screen verification, honour the shader's minimum pixel width too.
// Keep pose generation independent of resolution, as in the offline rig.
let pixelWidth=null
export function throughLens(camera,test){
  camera.updateMatrixWorld()
  const m=camera.matrixWorldInverse.elements
  const factor=-2*inkU.minPx.value/(camera.projectionMatrix.elements[5]*inkU.resH.value)
  const old=pixelWidth
  pixelWidth=v=>(m[2]*v.x+m[6]*v.y+m[10]*v.z+m[14])*factor
  try{return test()}finally{pixelWidth=old}
}
export function vertices(root,frame,visit,scale=1){
  root.updateWorldMatrix(true,true)
  const q=V(),n=V()
  root.traverseVisible(m=>{
    if(!m.geometry||m.userData.ink)return
    const mat=frame.clone().multiply(m.matrixWorld),normal=new T.Matrix3().getNormalMatrix(mat)
    const {position:p,normal:N}=m.geometry.attributes,w=ink(m)/scale
    const edge=m.parent?.children.find(o=>o.userData.ink&&o.geometry?.attributes.position===p)?.geometry.attributes.edge
    for(let j=0;j<p.count;j++){
      q.fromBufferAttribute(p,j).applyMatrix4(mat)
      if(w&&N)q.addScaledVector(n.fromBufferAttribute(N,j).applyMatrix3(normal).normalize(),pixelWidth?Math.max(w,pixelWidth(q)/scale):w)
      if(edge)q.addScaledVector(n.fromBufferAttribute(edge,j).applyMatrix3(normal).normalize(),edge.getW(j)/scale)
      visit(q,m)
    }
  })
}
export function bounds(root,frame=new T.Matrix4(),scale=1){
  const b=new T.Box3()
  vertices(root,frame,x=>b.expandByPoint(x),scale)
  if(b.isEmpty()){
    let size=root.userData.size??root.size
    if(!size)throw Error('Expected a visible object with geometry or userData.size')
    b.setFromCenterAndSize(V(),size.isVector3?size:V(...size)).applyMatrix4(frame.clone().multiply(root.matrixWorld))
  }
  return b
}
// Signed surface query. Primitives use their mesh dimensions, scale and outline.
// For other geometry use the closest triangle and its outward facing normal.
export function field(root){
  root.updateWorldMatrix(true,true)
  const fields=[]
  root.traverseVisible(m=>{
    if(!m.geometry||m.userData.ink)return
    const g=m.geometry,inv=m.matrixWorld.clone().invert(),s=m.getWorldScale(V()),w=ink(m)
    const p=V(),c=V(),r=V(),line=x=>w&&pixelWidth?Math.max(w,pixelWidth(x)):w
    if(!g.boundingBox)g.computeBoundingBox()
    g.boundingBox.getCenter(c);g.boundingBox.getSize(r).multiply(s).multiplyScalar(.5)
    const local=x=>p.copy(x).applyMatrix4(inv).sub(c).multiply(s)
    if(g.type==='CylinderGeometry'&&g.parameters.radiusTop===g.parameters.radiusBottom&&Math.abs(r.x-r.z)<1e-5){
      fields.push(x=>{
        local(x)
        const a=Math.hypot(p.x,p.z)-r.x,b=Math.abs(p.y)-r.y
        return Math.min(0,Math.max(a,b))+Math.hypot(Math.max(a,0),Math.max(b,0))-line(x)
      })
    }else if(g.type==='SphereGeometry'&&Math.abs(r.x-r.z)+Math.abs(r.y-r.z)<1e-5){
      fields.push(x=>local(x).length()-r.x-line(x))
    }else if(g.type==='BoxGeometry'||g.type==='RoundedBoxGeometry'){
      fields.push(x=>{
        local(x)
        const round=(g.parameters.radius||0)*Math.min(s.x,s.y,s.z)
        let a=Math.abs(p.x)-r.x+round,b=Math.abs(p.y)-r.y+round,d=Math.abs(p.z)-r.z+round
        return Math.min(0,Math.max(a,b,d))+Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(d,0))-line(x)-round
      })
    }else{
      const pos=g.attributes.position,I=g.index,tri=new T.Triangle(),v=V(),near=V(),norm=V()
      const pts=Array.from({length:pos.count},(_,i)=>V().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld))
      const at=i=>pts[I?I.getX(i):i]
      fields.push(x=>{
        let best=Infinity,sign=1
        for(let j=0;j<(I?.count??pos.count);j+=3){
          tri.set(at(j),at(j+1),at(j+2)).closestPointToPoint(x,near)
          const d=x.distanceToSquared(near)
          if(d<best){best=d;sign=v.subVectors(x,near).dot(tri.getNormal(norm))<0?-1:1}
        }
        return sign*Math.sqrt(best)-line(x)
      })
    }
  })
  if(!fields.length){
    const b=bounds(root)
    return p=>b.containsPoint(p)?-Math.min(p.x-b.min.x,b.max.x-p.x,p.y-b.min.y,b.max.y-p.y,p.z-b.min.z,b.max.z-p.z):b.distanceToPoint(p)
  }
  return p=>{let d=Infinity;for(const f of fields)d=Math.min(d,f(p));return d}
}
export function gap(hand,obj){
  let d=Infinity
  const sdf=field(obj)
  vertices(hand,new T.Matrix4(),p=>d=Math.min(d,sdf(p)))
  return d
}
// Measure a detached hand relative to the wrist before solving the elbow.
export function support(hand,rotation,scale,axis){
  let d=-Infinity
  const frame=new T.Matrix4().makeRotationFromQuaternion(rotation)
  hand.parent.updateWorldMatrix(true,false)
  frame.multiply(hand.parent.matrixWorld.clone().invert())
  vertices(hand,frame,p=>d=Math.max(d,p.dot(axis)),scale)
  return d
}
export function orient(dir,palm){
  const y=dir.clone().normalize(),x=V().crossVectors(y,palm).normalize()
  if(!x.lengthSq())x.set(1,0,0)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
}
// The palm stays at the radial tangent. Each finger continues tangentially
// when open and coils independently around the actual outside radius.
export function glove(a,i,R,closed,band=1,profile='round',edge=0){
  const h=a.hands[i],s=2*i-1,scale=a.scale
  let g=h.o.curl
  if(!g){
    g=h.o.curl=new T.Group();h.g.add(g)
    const skin=cel(a.handTint??'#fffdfa')
    const palm=inked(new T.SphereGeometry(1,28,18),skin,.005)
    g.add(palm)
    for(let j=0;j<5;j++)g.add(inked(new T.BufferGeometry(),skin,.0034))
  }
  const b=clamp(band,.58,1),rad=.038+.005/scale
  const palm=g.children[0]
  palm.scale.set(.038,.074*b,.073)
  palm.position.set(0,0,.047)
  const key=[R,closed,b,profile,edge].join()
  if(g.name!==key){
    g.name=key
    for(let j=0;j<5;j++){
      const thumb=j===4,r=(thumb?.023:.018)*b,rr=R+r+.0034/scale
      const y=thumb?.021*b:(j-1.5)*.035*b
      const path=[V(.002*s,y,thumb?.033:.064)]
      for(let k=0;k<=7;k++){
        const t=k/7,l=t*(thumb?.115:[.13,.154,.16,.148][j])
        const Y=y+(thumb?.014:-.004)*t
        const arc=profile==='sphere'?Math.sqrt(Math.max(.0001,rr*rr-Y*Y)):rr
        const angle=Math.min(l/arc,thumb?1.46:2.19)*closed
        let x=arc*Math.cos(angle),z=arc*Math.sin(angle)
        if(profile==='flat'){
          const corner=rr-R+.001
          const u=Math.max(0,(l-edge)*closed/corner)
          const theta=Math.min(Math.PI/2,u)
          x=rr-corner*(1-Math.cos(theta)+u-theta)
          z=Math.min(l,edge)*closed+corner*Math.sin(theta)
        }
        x+=(1-closed)*l*.18
        z=(z+(1-closed)*l)*(thumb?-1:1)
        path.push(V(s*(x-R-rad),Y,.053+z))
      }
      const m=g.children[j+1]
      m.geometry.dispose()
      m.geometry=m.children[0].geometry=tube(path,()=>r,20,12)
    }
  }
  return {g,offset:V(s*(R+rad),0,-.053)}
}
