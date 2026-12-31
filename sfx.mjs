// Deterministic stereo sound effects. Times in seconds, frequencies in Hz.
import fs from 'node:fs'
const rate=48000,pi=Math.PI,cues=[]
let seed=7214
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function add(at,d,g,pan,wave){
 if(![at,d,g,pan].every(Number.isFinite)||at<0||d<=0||Math.abs(pan)>1)throw Error('Check sound time, duration, gain and pan (-1 to 1).')
 const data=Float32Array.from({length:Math.round(d*rate)},(_,i)=>wave(i/rate,i/(rate*d))*g)
 for(const [delay,gain,p] of [[0,1,pan],[.022,.08,-pan],[.039,.05,pan*.64],[.069,.04,-pan]]){
   cues.push({data,start:Math.round((at+delay)*rate),left:gain*Math.sqrt(1-p),right:gain*Math.sqrt(1+p)})
 }
}
export function tone(at,d,f,g,pan=0,k=6,end=f,vib=0){
 let phase=0
 add(at,d,g,pan,(t,u)=>{
   phase+=2*pi*(end+(f-end)*Math.exp(-4*u)+vib*Math.sin(91*t))/rate
   return Math.sin(phase)*Math.exp(-k*u)*Math.min(1,t*2300,(d-t)*330)
 })
}
function noise(lo,hi){
 let low=0,high=0
 const a=1-Math.exp(-2*pi*lo/rate),b=1-Math.exp(-2*pi*hi/rate)
 return ()=>{
   const v=rand()*2-1
   low+=a*(v-low);high+=b*(v-high)
   return (high-low)*Math.sqrt(rate/hi)*.78
 }
}
export function rub(at,d,lo,hi,g,p=0){
 const n=noise(lo,hi)
 add(at,d,g,p,(_,u)=>n()*Math.sin(pi*u)**1.9)
}
export function burst(at,d,lo,hi,g,p=0,k=7){
 const n=noise(lo,hi)
 add(at,d,g,p,(_,u)=>n()*Math.exp(-k*u))
}
export function wood(at,g=1,p=0){
 burst(at,.15,290,3100,.43*g,p,12)
 tone(at,.26,238,.29*g,p,6,98)
 tone(at,.15,534,.12*g,p,6,317)
 tone(at,.324,104,.17*g,p,6,54)
}
export function cap(at,g=1,p=.24){
 burst(at,.055,1640,7200,.26*g,p)
 for(const [f,v,d] of [[958,.14,.285],[1894,.093,.19],[2931,.068,.11],[4515,.044,.281]])tone(at,d,f,v*g,p)
}
export function squeak(at,d,f,g){
 let phase=0
 const n=noise(1800,4100)
 add(at,d,g,0,(t,u)=>{
   phase+=2*pi*f*(1+.38*u+.063*Math.sin(t*104)+t*t)/rate
   return (Math.sin(phase)+.31*Math.sin(2*phase)+n()*.37)*Math.sin(pi*u)**1.5
 })
}
export function crunch(at,g=.7,p=0){
 for(let i=0;i<16;i++){
   const u=rand()*.128
   burst(at+u,.037,920,9600,g*(.14+.32*rand())*(1-5*u),p)
 }
 tone(at,.066,675,g*.21,p,6,142);burst(at,.174,173,1260,g*.45,p,6)
}
export function whoosh(at,d=.5,g=.4,p=0){rub(at,d,102,1874,g,p)}
export function step(at,g=.35,p=0){wood(at,g,p)}
export function ding(at,g=.3,f=1320,p=0){tone(at,.5,f,g,p);tone(at,.35,f*2.01,g*.4,p)}
export function tick(at,g=.3){cap(at,g);tone(at,.12,511,g*.2,.2,6,269)}
export function pop(at,g=.5){tone(at,.16,124,g,0,6,697);burst(at,.12,700,7310,g*.7)}
export function voice(at,f=300,d=.18,g=.2,up=1.2,p=0){tone(at,d,f,g,p,3,f*up,18)}
export function smash(at,g=.8,p=0){
 burst(at,.3,900,9600,g,p,9)
 for(let i=0;i<9;i++)cap(at+.02+rand()*.48,g*(.1+.4*rand()),rand()*1.2-.6)
}
export function boom(at,g=1){
 tone(at,.86,129,g,.01,6.6,38);burst(at,.7,43,393,g*1.3);burst(at,.38,621,7138,g*.8)
}
export function silence(a,b){cues.push({start:Math.round(a*rate),stop:Math.round(b*rate)})}
export function save(seconds){
 const n=Math.round(seconds*rate),mix=new Float32Array(n*2)
 for(const {data,start,stop,left,right} of cues){
   if(!data){mix.fill(0,start*2,stop*2);continue}
   for(let i=0,j=start;i<data.length&&j<n;i++,j++){
     mix[2*j]+=data[i]*left;mix[2*j+1]+=data[i]*right
   }
 }
 const wav=Buffer.alloc(44+4*n)
 wav.write('RIFF');wav.writeUInt32LE(36+4*n,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22)
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34)
 wav.write('data',36);wav.writeUInt32LE(4*n,40)
 for(let i=0;i<mix.length;i++){
   if(!Number.isFinite(mix[i]))throw Error('Check the sound arguments. A sample was invalid.')
   const fade=Math.min(1,(mix.length-1-i)/2400)
   wav.writeInt16LE(Math.round(28100*Math.tanh(1.38*mix[i])*fade),44+i*2)
 }
 fs.writeFileSync('sound/fx.wav',wav)
 console.log('Saved sound/fx.wav',seconds,'seconds')
}
