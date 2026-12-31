import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {browserPath,ffmpegPath,encoder} from './tools.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
try{
 if(+process.versions.node.split('.')[0]<22)throw Error('Install Node.js 22 or newer with npm, then reopen Claude or Codex.')
 browserPath()
 const ff=ffmpegPath()
 console.log('Video encoder:',encoder(ff,1920,1080)[1])
 const win=process.platform==='win32'
 const args=['ci','--ignore-scripts','--include=optional','--no-fund','--no-audit','--prefer-offline']
 const npm=spawnSync(win?'cmd.exe':'npm',win?['/d','/c','npm.cmd',...args]:args,{stdio:'inherit',windowsHide:true})
 if(npm.status!==0)throw Error('Package install failed. Check npm -v, internet access and folder permissions, then run node setup.mjs again.')
 const {run}=await import('./render.mjs')
 await run('look',['1.8','960x540','ready'])
 console.log('READY. Open pics/ready.jpg. Next, tell your AI your film idea.')
}catch(e){console.error('Setup stopped.',e.message);process.exitCode=1}
