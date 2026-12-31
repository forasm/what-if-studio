import {group,add,oval,line,box} from './rig-tools.js'
import * as T from 'three'
import {INK} from './ink.js'
const {PI,max,min,abs,sqrt}=Math,clamp=x=>min(1,max(0,x)),gold='#ffbf37',white='#fffefe',glove='#302944'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
const library=new Map();
export const gestures=['open','fist','relaxed','point','phone','shovel','shoulder','cover'];
function sculpt(kind){
  if(library.has(kind))return library.get(kind);
  if(!gestures.includes(kind))throw Error('Unknown hand '+kind);
  const open=kind==='open',cover=kind==='cover',phone=kind==='phone',hold=kind==='shovel',point=kind==='point',rest=kind==='relaxed',touch=kind==='shoulder';
  const n=68,field=new MarchingCubes(n,null,false,false,36000),F=field.field;
  F.fill(-999);field.isolation=0;
  // Compact smooth unions. Only sample cells inside the padded segment bounds.
  const unit=360/n,centre=[0,116,20];
  function put(A,B,r,k=9,scale=[1,1,1]){
    const [a,b,c]=A,[l,m,h]=B,[sx,sy,sz]=scale,dx=(l-a)/sx,dy=(m-b)/sy,dz=(h-c)/sz;
    const len=dx*dx+dy*dy+dz*dz||1;
    const lo=A.map((v,i)=>max(0,Math.floor((min(v,B[i])-(r+k)*scale[i]-centre[i])/unit+n/2)));
    const hi=A.map((v,i)=>min(n-1,Math.ceil((max(v,B[i])+(r+k)*scale[i]-centre[i])/unit+n/2)));
    for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
      let X=((x-n/2)*unit-a)/sx,Y=((y-n/2)*unit+116-b)/sy,Z=((z-n/2)*unit+20-c)/sz;
      let u=clamp((dx*X+dy*Y+dz*Z)/len),d=r-sqrt((X-u*dx)**2+(Y-u*dy)**2+(Z-u*dz)**2);
      let i=x+n*(y+n*z),f=F[i];F[i]=max(f,d)+max(0,k-abs(f-d))**2/(4*k)
    }
  }
  function chain(pts,r,k){for(let j=1;j<pts.length;j++)put(pts[j-1],pts[j],r,k)}
  put([0,29,0],[0,80,0],46,12,[1.37,1,.87]);
  put([-44,94,0],[43,103,0],38,19,[1,1,.89]);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*39,L=[194,217,229,215][i],y=107-(i===0?9:0);
    let pts=[[x*.9,y-18,0],[x,y+20,0]];
    if(open||cover||(point&&i===3)){
      let delta=open?x*.55:cover?x*.035:5;
      pts.push([x+delta*.58,L-35,cover?9:0],[x+delta,L,cover?16:4])
    }else if(rest||touch)pts.push([x,L-52,9],[x*.94,L-(touch?27:42),touch?37:44],[x*.92,L-(touch?22:51),touch?65:72]);
    else if(phone)pts.push([x,161,19],[x,171,59],[x,154,84],[x,135,86]);
    else if(hold)pts.push([x,161,26],[x,165,61],[x,143,95],[x,109,101],[x,89,83]);
    else pts.push([x,y+27,21],[x,y+14,38],[x,y-17,36]);
    chain(pts,i===0?20:21,4);
  }
  const thumb=open?[[52,51,9],[88,78,23],[122,119,25]]:
    phone?[[49,49,13],[85,51,65],[63,81,97],[21,105,96]]:
    hold?[[49,49,13],[85,75,67],[65,95,111],[18,90,116]]:
    point||kind==='fist'?[[50,50,15],[73,72,47],[46,85,74],[-8,89,74]]:
    [[52,51,8],[78,79,35],[80,120,cover?31:65]];
  chain(thumb,25,13);field.update();
  const src=field.geometry,g=new T.BufferGeometry(),ix=src.index.array.slice(0,src.drawRange.count);
  let size=0;for(let i of ix)size=max(size,i+1);
  g.setIndex(new T.BufferAttribute(ix,1));
  for(let key of ['position','normal'])g.setAttribute(key,new T.BufferAttribute(src.attributes[key].array.slice(0,size*3),3));
  g.scale(.18,.18,.18);g.translate(0,.116,.02);src.dispose();library.set(kind,g);return g
}
function signet(p){
  const G=group(p,-.019,.129,-.035);
  const band=add(G,new T.TorusGeometry(.022,.007,10,32),gold,.002,[0,0,.026]);band.rotation.x=PI/2;
  oval(G,[0,0,-.005],[.045,.051,.016],'#d77c28',.005);
  oval(G,[0,0,-.014],[.041,.046,.014],'#ffda66',.002);
  const jewel=group(G,0,0,-.027);
  oval(jewel,[0,0,0],[.033,.038,.017],'#ac1239',.003);
  oval(jewel,[.003,.005,-.006],[.028,.031,.014],'#f22f48',0);
  oval(jewel,[.011,.017,-.017],[.009,.005,.002],'#fff0b7',0,-.61);
  oval(jewel,[.021,.007,-.015],[.003,.003,.002],white,0);
  G.name='signet';return G
}
export function makeHand(side=-1,kind='relaxed',black=false,tint){
  const g=new T.Group(),p=group(g);p.scale.x=-side;
  add(p,sculpt(kind),tint??(black?glove:white),.008);
  if(black&&side===-1)signet(p);
  if(kind==='cover'){
    for(let i=-1;i<=1;i++){
      const xx=i*.039;
      const top=[.191,.211,.211][i+1];
      line(p,[[xx,.13,.018],[xx,top-.01,.026],[xx,top,.028]],.0029,INK,0)
    }
  }
  if(kind==='phone'){
    box(p,[0,.113,.059],[.303,.126,.028],'#ffb731',.014,.006);
    box(p,[0,.113,.074],[.287,.115,.005],'#23244e',.006,.002);
    box(p,[.116,.145,.039],[.042,.055,.012],'#393052',.008,.003);
    for(let y of [.134,.157])oval(p,[.116,y,.031],[.009,.009,.003],'#181431',.002)
  }
  return g
}

