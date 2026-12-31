try{
 const {run}=await import('./render.mjs')
 await run(process.argv[2],process.argv.slice(3))
}catch(e){
 console.error(e.code==='ERR_MODULE_NOT_FOUND'?'Missing studio files. Run node setup.mjs in the original studio folder. '+e.message:e.message)
 process.exitCode=1
}
