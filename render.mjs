import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import {bundle} from './build.mjs'
import {browserPath,encoder,ffmpegPath} from './tools.mjs'

const jpeg=url=>Buffer.from(url.split(',')[1],'base64')
export async function run(mode,args=[]){
 if(!['check','look','sheet','final'].includes(mode))throw Error('Use node film.mjs check, sheet, final or look 0,1.5 1280x720.')
 const {seconds}=JSON.parse(fs.readFileSync('scene.json','utf8').replace(/^\uFEFF/,''))
 const frames=Math.round(seconds*30)
 if(!(seconds>0&&Number.isFinite(seconds)&&Math.abs(frames/30-seconds)<1e-7))throw Error('Set seconds in scene.json to a positive duration on the 30 fps grid.')
 const [times='0',size='1280x720',label='look']=args
 const [width,height]=(mode==='final'?'1920x1080':mode==='sheet'?'640x360':size).split('x').map(Number)
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<160||width>7680||width*9!==height*16||!/^\w+$/.test(label))throw Error('Use a 16:9 size like 1280x720 and a simple filename.')
 const samples=times.split(',').map(Number)
 if(mode==='look'&&samples.some(t=>!(t>=0&&t<seconds)))throw Error('Choose still times from 0 up to, but before, '+seconds+' seconds.')
 const html=await bundle()
 fs.mkdirSync('pics',{recursive:true})
 if(mode==='final'){
   const sound=spawnSyncSound()
   if(sound!==frames*1600)throw Error('Match save(seconds) in sound/fx.js to scene.json.')
 }
 // One private browser per command over a pipe. No open ports or shared profile.
 const browser=await chromium.launch({executablePath:browserPath(),headless:true,chromiumSandbox:true,
   args:process.platform==='win32'?['--use-angle=d3d11','--force_high_performance_gpu']:[]})
 let failure,watch
 function heartbeat(){
   clearTimeout(watch)
   watch=setTimeout(()=>{failure='Render timed out after 20 minutes without a frame.';browser.close().catch(()=>{})},1200000)
 }
 heartbeat()
 try{
   const page=await browser.newPage({viewport:{width,height}})
   page.on('pageerror',e=>{failure=e.stack||e.message})
   page.on('console',m=>{if(m.type()==='error')failure=m.text()})
   await page.route('**/*',route=>route.abort())
   await page.setContent(html,{timeout:120000})
   await page.waitForFunction(()=>globalThis.__failure||document.body.classList.contains('on'),null,{timeout:120000})
   if(failure)throw Error(failure)
   const duration=await page.evaluate(()=>globalThis.__duration)
   if(Math.abs(duration-seconds)>1e-7)throw Error('Shots end at '+duration+' s. Match scene.json ('+seconds+' s) and save() in sound/fx.js.')
   const frame=async (t,action,extra={})=>{
     heartbeat()
     const result=await page.evaluate(({t,action,extra})=>{
       const src=document.querySelector('canvas')
       if(src.getContext('webgl2').isContextLost())throw Error('WebGL lost the picture. Close other GPU apps and retry.')
       const draw=()=>__to(t)
       if(action==='check'){draw();return __check(t)}
       if(action==='look'){draw();return src.toDataURL('image/jpeg',.95)}
       if(action==='sheet'){
         draw()
         const {tile,last}=extra
         if(tile===0){
           const grid=document.createElement('canvas')
           grid.width=4*innerWidth;grid.height=4*innerHeight
           globalThis.grid=grid.getContext('2d')
         }
         const ctx=globalThis.grid,x=(tile%4)*innerWidth,y=Math.floor(tile/4)*innerHeight
         ctx.drawImage(src,x,y)
         ctx.fillStyle='#131023';ctx.fillRect(x,y,92,32)
         ctx.fillStyle='#ffde62';ctx.font='bold 20px sans-serif';ctx.fillText(t.toFixed(2)+'s',x+7,y+23)
         return last?ctx.canvas.toDataURL('image/jpeg',.93):null
       }
       if(action==='motion'){draw();return __view}
       if(!globalThis.mix){
         const dst=document.createElement('canvas');dst.width=innerWidth;dst.height=innerHeight
         globalThis.mix=dst.getContext('2d')
       }
       const n=__sub(t),ctx=globalThis.mix
       for(let i=0;i<n;i++){
         __to(t+i/(60*n))
         ctx.globalAlpha=1/(1+i);ctx.drawImage(src,0,0)
       }
       return ctx.canvas.toDataURL('image/jpeg',.97)
     },{t,action,extra})
     if(failure)throw Error(failure)
     return result
   }
   if(mode==='look'){
     for(const t of samples){
       const path='pics/'+label+(samples.length===1?'':'_'+t)+'.jpg'
       fs.writeFileSync(path,jpeg(await frame(t,'look')));console.log(path,t+'s')
     }
   }else if(mode==='check'){
     const report=[]
     for(let i=0;i<frames;i+=2)report.push({t:+(i/30).toFixed(3),found:await frame(i/30,'check')})
     fs.writeFileSync('pics/check.json',JSON.stringify(report,null,2))
     const flags=report.filter(r=>r.found.length)
     const lines=flags.flatMap(r=>r.found.map(f=>r.t+'s '+f.who+' '+f.what+' '+f.by+f.unit+' at '+f.where))
     const summary=report.length+' frames checked, '+flags.length+' flagged.'
     fs.writeFileSync('pics/check.txt',[summary,...lines].join('\n'))
     console.log(summary,'See pics/check.txt',lines.slice(0,4).join('\n'))
   }else if(mode==='sheet'){
     const n=Math.ceil(seconds*4)
     for(let i=0;i<n;i++){
       const data=await frame(i/4,'sheet',{tile:i%16,last:i%16===15||i===n-1})
       if(data){const path='pics/sheet'+(1+Math.floor(i/16))+'.jpg';fs.writeFileSync(path,jpeg(data));console.log(path)}
     }
     let prev,total=0,fast=0
     for(let i=0;i<frames;i+=3){
       const cur=await frame(i/30,'motion')
       if(prev?.shot===cur.shot){
         const dot=Math.abs(cur.rotation.reduce((v,q,j)=>v+q*prev.rotation[j],0))
         const dist=Math.hypot(...cur.eye.map((x,j)=>x-prev.eye[j]))
         const angle=2*Math.acos(Math.min(1,dot))
         if(dist>.085||angle>.045||Math.abs(cur.fov-prev.fov)>2)fast++
         total++
       }
       prev=cur
     }
     console.log('Fast camera samples (excluding cuts):',Math.round(100*fast/Math.max(1,total))+'%')
   }else await movie(frames,width,height,frame)
 }catch(e){throw Error(failure||e.message)}finally{
   clearTimeout(watch);await browser.close()
 }
}

import {spawnSync} from 'node:child_process'
function spawnSyncSound(){
 const r=spawnSync(process.execPath,['sound/fx.js'],{encoding:'utf8',windowsHide:true})
 if(r.status!==0)throw Error(r.stderr||'Could not run sound/fx.js.')
 if(!r.stdout.includes('Saved sound/fx.wav'))throw Error('End sound/fx.js with save(seconds).')
 return (fs.statSync('sound/fx.wav').size-44)/4
}
async function movie(frames,w,h,frame){
 const ff=ffmpegPath(),codec=encoder(ff,w,h),output='pics/render-'+process.pid+'.mp4'
 console.log('Rendering',frames,'frames with',codec[1])
 const child=spawn(ff,['-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-i','sound/fx.wav',
   '-map','0:v:0','-map','1:a:0',...codec,'-c:a','aac','-b:a','256k','-movflags','+faststart',output],{windowsHide:true,stdio:['pipe','ignore','pipe']})
 let err='',broken=false
 child.stderr.on('data',d=>{err+=d})
 child.stdin.on('error',()=>{broken=true})
 const done=once(child,'close')
 try{
   for(let i=0;i<frames;i++){
     const data=jpeg(await frame(i/30,'video'))
     if(broken||child.exitCode!==null)throw Error('FFmpeg stopped. '+err)
     if(!child.stdin.write(data))await once(child.stdin,'drain')
     if(i%60===59)console.log(i+1,'/',frames)
   }
   child.stdin.end()
   if((await done)[0]!==0)throw Error('FFmpeg failed. '+err)
   fs.renameSync(output,'pics/final.mp4')
   console.log('Ready: pics/final.mp4')
 }catch(e){child.kill();throw Error(err||e.message)}
}
