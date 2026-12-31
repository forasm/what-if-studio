import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'

const win=process.platform==='win32', mac=process.platform==='darwin'
function onPath(name){
 const r=spawnSync(win?'where.exe':'which',[name],{encoding:'utf8',windowsHide:true})
 return r.stdout?.split(/\r?\n/).find(file=>file&&existsSync(file))
}
const first=paths=>paths.find(p=>p&&existsSync(p))
export function browserPath(){
 const candidates=win?[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
   .filter(Boolean).flatMap(p=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe','Chromium/Application/chrome.exe'].map(file=>join(p,file)))
   :mac?['/Applications',join(homedir(),'Applications')].flatMap(p=>['Google Chrome','Microsoft Edge','Chromium'].map(n=>join(p,n+'.app/Contents/MacOS',n))):[]
 const file=first([process.env.STUDIO_BROWSER,...candidates])||['google-chrome','chromium','chromium-browser','microsoft-edge','chrome','msedge'].map(onPath).find(Boolean)
 if(!file)throw Error('Install Chrome, Edge or Chromium and reopen your coding app. For a custom location set STUDIO_BROWSER to the browser executable.')
 return file
}
export function ffmpegPath(){
 const file=first([process.env.STUDIO_FFMPEG])||onPath('ffmpeg')||first(win?
   [join(process.env.LOCALAPPDATA||homedir(),'Microsoft/WinGet/Links/ffmpeg.exe')]:['/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg','/usr/bin/ffmpeg'])
 if(!file||spawnSync(file,['-version'],{windowsHide:true}).status!==0)
   throw Error('Install FFmpeg and reopen your coding app. If already installed, set STUDIO_FFMPEG to the ffmpeg executable.')
 return file
}
export function encoder(ffmpeg,w,h){
 for(const [codec,...opts] of [['h264_nvenc','-preset','p5','-b:v','24M'],...(mac?[['h264_videotoolbox','-b:v','24M']]:[]),['libx264','-preset','veryfast','-crf','16']]){
   const args=['-c:v',codec,...opts,'-pix_fmt','yuv420p']
   const r=spawnSync(ffmpeg,['-v','error','-f','lavfi','-i','color=size='+w+'x'+h+':rate=30','-frames:v','3',...args,'-f','null','-'],{timeout:20000,windowsHide:true})
   if(r.status===0)return args
 }
 throw Error('Use an FFmpeg build with libx264. None of the H.264 encoders could encode three frames.')
}
