import fs from 'node:fs'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
export async function bundle(){
 const result=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',write:false,target:'es2022',legalComments:'none'})
 const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
 return fs.readFileSync('src/page.html','utf8').replace('/*APP*/',()=>js)
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 fs.writeFileSync('index.html',await bundle())
 console.log('Built index.html')
}
