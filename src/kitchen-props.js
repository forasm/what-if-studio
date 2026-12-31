import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {inked,cel} from './ink.js'
const gold='#ffba32',cream='#fff2cf',red='#d63741',blue='#247998',wood='#a2522c',trim='#ec994c',dark='#37243d'
export function make(g,geo,c,x,y,z,w=.004){
  const m=inked(geo,cel(c),w);m.position.set(x,y,z);g.add(m);return m
}
const box=(g,x,y,z,w,h,d,c,r=.012,line)=>make(g,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,line)
const cyl=(g,x,y,z,r,h,c,line)=>make(g,new T.CylinderGeometry(r,r,h,56),c,x,y,z,line)
export function ball(g,x,y,z,w,h,d,c,line){
  const m=make(g,new T.SphereGeometry(1,24,16),c,x,y,z,line)
  m.scale.set(w,h,d);return m
}
const group=(g,x=0,y=0,z=0)=>{let m=new T.Group();g.add(m);m.position.set(x,y,z);return m}
const sides=[-1,1]
export function jar(g,berry,k){
  const body=g.userData.contact=cyl(g,0,.11,0,.098,.21,berry?'#cf3647':'#3b9b84',.005)
  body.name='preserve glass'
  cyl(g,0,.109,0,.099,.087,cream,.001)
  for(const s of sides){
    ball(g,0,.113,s*.1,.024,.026,.003,berry?'#f04533':'#81b82d',.001)
    ball(g,.01,.139,s*.101,.012,.006,.003,'#427c43',.001).rotation.z=.36
    for(const j of [-1,1])ball(g,j*.046,.111,s*.089,.009,.009,.003,gold,.001)
  }
  cyl(g,0,.028,0,.0985,.012,'#ffd581',.0015)
  const lid=g.userData.lid=cyl(g,0,.248,0,.111,.064,gold,.004)
  const detail=group(g,0,.248,0);g.userData.stamp=detail
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16
    const rib=box(detail,.111*Math.sin(a),0,.111*Math.cos(a),.009,.044,.003,j%8===0?red:'#c16a1b',.001,.0004)
    rib.rotation.y=a
  }
  cyl(detail,0,.033,0,.081,.004,cream,.001)
  ball(detail,0,.036,.045,.021,.002,.02,red,.001)
  // Limit contact queries to the cylindrical wall. The stamp and ribs are
  // inset into its outline and rotate with the disk.
  g.position.y=.635+.005/k-.005;return g
}
export function trolley(g,pull,k){
  const side=box(g,0,.49,.025,.72,.69,.528,blue,.026,.007)
  side.name='cart front';g.userData.contact=side
  for(const s of sides){
    for(const t of sides){
      const wheel=group(g,s*.311,.113+.005/k,.025+t*.17)
      cyl(wheel,0,0,0,.113,.064,dark,.005).rotation.z=Math.PI/2
      cyl(wheel,s*.034,0,0,.069,.012,gold,.004).rotation.z=Math.PI/2
      cyl(wheel,s*.045,0,0,.023,.014,trim,.003).rotation.z=Math.PI/2
    }
    for(let i=0;i<4;i++)box(g,s*.362,.332+i*.122,.025,.015,.098,.45,wood,.006,.002)
    for(const y of [.244,.777])box(g,s*.37,y,.025,.017,.031,.492,gold,.005,.002)
  }
  const lip=box(g,0,.859,.045,.789,.065,.537,trim,.016);lip.name='cart lip';g.userData.lip=lip
  for(let j=0;j<5;j++){
    let x=(j%3-1)*.19,z=j<3?-.061:.125
    ball(g,x, .959,z+.063,.098,.095,.094,j%2?'#bcdb49':red)
    ball(g,x+.025,1.052,z+.063,.048,.019,.022,'#558630',.002).rotation.z=.49
  }
  if(pull){
    g.userData.handles=sides.map(s=>{
      for(const y of [.553,.859])box(g,s*.153,y,-.346,.072,.052,.235,gold)
      const rod=cyl(g,s*.153,.723,-.444,.033,.344,'#ffcf68')
      rod.name='cart handle';return rod
    })
  }
}
export function stand(g,k,top,seat,solids){
  const width=seat?.68:.47,depth=seat?.49:.425
  const slab=box(g,0,top-.043-.005/k,0,width,.086,depth,trim,.021,.005)
  slab.name=seat?'stool':'worktop'
  solids.push(slab)
  for(const s of sides)for(const t of sides){
    const leg=box(g,s*(width/2-.064),(top-.077)/2,t*(depth/2-(seat?.054:.091)),.075,top-.077,.075,wood)
    leg.name='wooden leg';solids.push(leg)
    box(g,leg.position.x,.066,leg.position.z,.082,.025,.082,gold,.004)
  }
  return slab
}
export function tart(g){
  cyl(g,0,.04,0,.224,.068,blue)
  cyl(g,0,.128,0,.195,.139,trim)
  cyl(g,0,.122,0,.197,.028,red)
  cyl(g,0,.214,0,.21,.05,cream)
  for(let j=0;j<9;j++)ball(g,.157*Math.cos(j*.698),.248,.157*Math.sin(j*.698),.048,.053,.048,j%2?cream:red)
  ball(g,0,.285,0,.074,.084,.074,red);return g
}
export function setup(kind,a,hand,scene,angle){
  const k=a.scale,root=group(scene,.26,0,kind==='point'?1.34:1.03),solids=[]
  root.rotation.y=angle;root.scale.setScalar(k)
  const obj=group(root)
  if(['grab','putDown','twist','tap','point'].includes(kind)){
    const station=group(root,0,0,kind==='point'?0:kind==='twist'?.128:.107)
    stand(station,k,kind==='tap'?.497:.635,false,solids)
    if(kind==='point'){
      obj.position.y=.635;tart(obj)
    }else if(kind==='tap'){
      obj.position.y=.497
      cyl(obj,0,.026,0,.154,.046,wood)
      cyl(obj,0,.052,0,.134,.022,gold)
      ball(obj,0,.064,0,.117,.112,.117,'#ffa626')
      cyl(obj,0,.175,0,.022,.066,dark)
      obj.userData.contact=cyl(obj,0,.209,0,.061,.021,red,.003)
    }else jar(obj,kind==='grab'||!hand,k)
    if(kind==='twist'){
      const rest=box(root,(hand?1:-1)*.391,.077-.007/k,-.142,.213,.154,.245,wood,.017,.007)
      obj.userData.footrest=rest;rest.name='footrest';solids.push(rest)
    }
  }else if(kind==='push'||kind==='pull'){
    trolley(obj,kind==='pull',k);solids.push(obj.userData.contact,obj.userData.lip)
  }else if(kind==='sit'){
    obj.userData.contact=stand(obj,k,.254,true,solids)
  }else if(kind==='eat'){
    obj.userData.contact=cyl(obj,0,0,0,.081,.196,'#d78138',.004)
    cyl(obj,0,.079,0,.082,.028,'#733320',.002)
    cyl(obj,0,.107,0,.077,.036,'#ffb845',.003)
    for(let i=0;i<7;i++)ball(obj,.052*Math.cos(i*.898),.127,.052*Math.sin(i*.898),.016,.008,.015,'#713320',.001)
  }
  return {root,obj:kind==='fall'?null:obj,solids}
}

