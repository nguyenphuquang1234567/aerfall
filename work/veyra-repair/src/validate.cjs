const fs = require('node:fs')
const path = require('node:path')
const validate = require('../../record/veyra-repair/validator/node_modules/gltf-validator')
const root = path.resolve(__dirname,'..')
const report = {}
async function run(){
 for (const file of fs.readdirSync(path.join(root,'output')).filter(x=>x.endsWith('.glb'))) {
   const { issues, info }=await validate.validateBytes(new Uint8Array(fs.readFileSync(path.join(root,'output',file))),{uri:file,maxIssues:3000})
   const counts={}
   for(const m of issues.messages) counts[m.code]=(counts[m.code]||0)+1
   report[file]={errors:issues.numErrors,warnings:issues.numWarnings,counts,triangles:info.totalTriangleCount,animations:info.animationCount,examples:issues.messages.slice(0,4)}
   console.log(file, issues.numErrors,issues.numWarnings,counts, issues.messages[0])
   if(issues.numErrors) process.exitCode=1
 }
 fs.writeFileSync(path.join(root,'qa/glTF.json'),JSON.stringify(report,null,2))
}
run()
