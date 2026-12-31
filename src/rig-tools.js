import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cel, inked, tube, canvasTex, INK } from './ink.js';


const V=(...p)=>new T.Vector3(...p), {sin,cos,PI,abs,max,min,sqrt}=Math, TAU=2*PI;
const clamp=x=>min(1,max(0,x)), mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const sides=[-1,1], white='#fffefe', gold='#ffbf37', slate='#393453', glove='#302944';
function group(p,...xyz){const g=new T.Group();p.add(g);if(xyz.length)g.position.set(...xyz);return g}
function add(p,geo,c,w=.014,pos=[0,0,0],outline){
  const m=c.isMaterial?c:cel(c),o=w?inked(geo,m,w,outline):new T.Mesh(geo,m);
  p.add(o);o.position.set(...pos);return o
}
const sphere=new T.SphereGeometry(1,36,24);
function oval(p,pos,scale,c,w,angle=0){const o=add(p,sphere,c,w,pos);o.scale.set(...scale);o.rotation.z=angle;return o}
function line(p,path,r,c,w=.007){return add(p,tube(path.map(q=>V(...q)),typeof r==='number'?()=>r:r,22,12),c,w)}
function box(p,pos,size,c,r=.015,w=.008){return add(p,new RoundedBoxGeometry(...size,3,r),c,w,pos)}
function poly(x,fill,pts,lw=9,stroke=INK){
  x.beginPath();for(const q of pts)q.length===2?x.lineTo(...q):q.length===4?x.quadraticCurveTo(...q):x.bezierCurveTo(...q);
  if(fill){x.closePath();x.fillStyle=fill;x.fill()}if(lw){x.lineWidth=lw;x.strokeStyle=stroke;x.stroke()}
}
function dot(x,a,b,r,c,lw=0,ry=r){x.beginPath();x.ellipse(a,b,r,ry,0,0,TAU);x.fillStyle=c;x.fill();if(lw){x.lineWidth=lw;x.strokeStyle=INK;x.stroke()}}
function paint(c,draw){return cel('#fff',{map:canvasTex(1024,512,(x,w,h)=>{
  x.fillStyle=c;x.fillRect(0,0,1024,512);x.lineCap=x.lineJoin='round';x.translate(512,0);draw(x)
})})}
// Surface of revolution with a movable seam, hem and crown. UV origin at the back.
function surface(rows,fn,n=80,reverse=false){
  const P=[],U=[],I=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
    const q=fn(i/rows,(j/n-.5)*TAU,i);P.push(...q.slice(0,3));U.push(j/n,q[3]??i/rows);
    if(i&&j){let d=i*(n+1)+j,b=d-n-1;I.push(b-1,b,d,b-1,d,d-1)}
  }
  if(reverse)I.reverse();
  const g=new T.BufferGeometry();g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();
  const N=g.attributes.normal;
  for(let i=0;i<=rows;i++){let j=i*(n+1),v=V().fromBufferAttribute(N,j).add(V().fromBufferAttribute(N,j+n)).normalize();for(let k of [j,j+n])N.setXYZ(k,...v)}
  return g
}
function lathe(p,profile,c,w=.015){
  const y0=profile[0][1],y1=profile.at(-1)[1];
  return add(p,surface(profile.length-1,(_,a,i)=>{const [r,y,d=r,z=0]=profile[i];return [r*sin(a),y,d*cos(a)+z,(y-y0)/(y1-y0)]}),c,w)
}
function hairCap(p,end,c,depth=.41,bob=false){
  // Return lip tucks under the cap, so the fringe has a single dark contour.
  const g=surface(34,(v,a,i)=>{
    const edge=end(a),f=1-max(0,i-2)/32,t=min(1.58,edge)*f;
    const r=depth*(i===0?.85:i===1?.98:1),l=max(0,edge-1.58)*depth;
    const k=bob?1+.044*sin(PI*f)-.03*f:1;
    return [sin(a)*sin(t)*r*k,cos(t)*r-l*f**3+(i===0?.018:0),cos(a)*sin(t)*r-.018]
  },bob?224:144);return add(p,g,c,.012)
}
export {group,add,oval,line,box,poly,dot,paint,surface,lathe,hairCap}
