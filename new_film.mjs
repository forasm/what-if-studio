import {cpSync,mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const [name,arg='4']=process.argv.slice(2),example=arg==='--example'
const seconds=example?10:Number(arg)
function stop(msg){console.error(msg);process.exit(1)}
if(!name||!/^([\p{L}\p{M}\p{N}_ -]+)$/u.test(name)||name.trim()!==name||/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name))stop('Choose a film name with letters, spaces, numbers, underscores or hyphens.')
if(!Number.isFinite(seconds)||seconds<.1||!Number.isInteger(Math.round(seconds*30*1e7)/1e7))stop('Use a positive length in 30 fps frames, for example 4 or 10.5 seconds.')
const dir=join('films',name)
mkdirSync('films',{recursive:true})
if(existsSync(dir))stop('That film already exists. Pick another name to protect it.')
mkdirSync(dir)
for(const file of ['src','docs','START.md','film.mjs','tools.mjs','render.mjs','build.mjs','sfx.mjs'])cpSync(file,join(dir,file),{recursive:true})
mkdirSync(join(dir,'sound'))
mkdirSync(join(dir,'pics'))
writeFileSync(join(dir,'scene.json'),JSON.stringify({name,seconds},null,2)+'\n')
for(const path of ['src/film.js','sound/fx.js']){
 const source=readFileSync((example?'examples/tea/':'')+path,'utf8')
 writeFileSync(join(dir,path),example?source:source.replace('const length=4','const length='+seconds))
}
if(example)cpSync('docs/props-example.js',join(dir,'src/my-props.js'))
console.log('Created '+dir+'. Inside it, run node film.mjs sheet.')
