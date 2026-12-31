import * as T from 'three'
import {inked,cel} from './ink.js'
const white='#fff6e7',blue='#1674ba',gold='#ffba37',red='#ef3740', PI=Math.PI
function part(g,geo,c,y=0,w=.004,x=0,z=0){
 const m=inked(geo,cel(c),w);g.add(m);m.position.set(x,y,z);return m
}
function turn(g,path,c,w=.004,start=0,arc=2*PI){
 return part(g,new T.LatheGeometry(path.map(a=>new T.Vector2(...a)),48,start,arc),c,0,w)
}
function ring(g,r,d,y,c){
 const m=part(g,new T.TorusGeometry(r,d,10,48),c,y,.0014);m.rotation.x=PI/2;return m
}
export function flower(){
 const g=new T.Group()
 for(let i=0;i<8;i++){
  const a=PI*i/4
  const petal=part(g,new T.SphereGeometry(.013,12,10),blue,.029*Math.cos(a),.001,.029*Math.sin(a),-.004*Math.sin(a)**2)
  petal.scale.set(.83,1.26,.45);petal.rotation.z=-a
 }
 part(g,new T.SphereGeometry(.014,16,10),gold,0,.001).scale.z=.5
 return g
}
function emblem(g){
 const f=flower();g.add(f);f.position.set(0,.094,.103)
}
function handle(g){
 return part(g,new T.TorusGeometry(.053,.014,14,42,PI*1.24),white,.101,.0035,-.108,0)
}
export function cup(){
 const g=new T.Group()
 const shell=turn(g,[[0,.005],[.077,.005],[.091,.022],[.101,.069],[.105,.184],[.093,.184],[.089,.07],[.076,.026],[0,.026]],white)
 g.userData.contact=shell
 ring(g,.1,.008,.183,blue);ring(g,.095,.004,.044,blue)
 handle(g).rotation.z=PI*.38
 emblem(g)
 return g
}
export function dome(){
 const g=new T.Group()
 turn(g,[[.198,.006],[.198,.027],[.19,.03],[.177,.076],[.15,.115],[.105,.146],[.056,.164],[0,.169],[0,.151],[.078,.139],[.131,.111],[.17,.051],[.184,.006],[.198,.006]],red)
 ring(g,.194,.009,.017,gold)
 g.userData.contact=part(g,new T.CylinderGeometry(.069,.069,.074,32),gold,.204)
 ring(g,.068,.007,.237,gold)
 return g
}
// Short tapered accents at the instant the porcelain comes apart.
export function impact(){
 const g=new T.Group()
 for(let i=0;i<9;i++){
  const a=(i-4)*.37
  const ray=part(g,new T.ConeGeometry(.016,.104+(i%3)*.024,4),i%2?'#ffcd36':'#fff5ca',Math.cos(a)*.224,.002,Math.sin(a)*.224,.036)
  ray.rotation.z=-a;ray.rotation.x=.23
 }
 return g
}
export function heart(){
 const a=new T.Shape()
 a.moveTo(0,-.08)
 a.bezierCurveTo(-.17,.026,-.055,.117,0,.046)
 a.bezierCurveTo(.055,.117,.17,.026,0,-.08)
 const g=new T.Group()
 part(g,new T.ExtrudeGeometry(a,{depth:.009,bevelThickness:.003,bevelSize:.004,bevelSegments:2}), '#ff5064',0,.004)
 part(g,new T.SphereGeometry(.012,12,8),'#fff9e9',.04,.0002,-.043,.012).scale.set(.85,1.26,.32)
 return g
}
