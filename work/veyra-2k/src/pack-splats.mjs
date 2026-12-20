import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read = name => fs.readFileSync(name,'utf8')
const {views}= JSON.parse(read('reference/hair48.json'))
assert.equal(views.length,48)
const jpg=views.map(({file,sha256})=>{
  const b=fs.readFileSync('bake/hair48/'+file)
  assert.equal(createHash('sha256').update(b).digest('hex'),sha256)
  return b.toString('base64')
})
let html=read('src/splats.html')
  .replace('%%RIG%%',()=>fs.readFileSync('output/Veyra-Rig-2K.glb','base64'))
  .replace('%%SOURCES%%',()=>JSON.stringify(jpg))
  .replace('%%CODE%%',()=>read('src/splats.js'))
fs.writeFileSync('output/Veyra-Nano-48.html',html)
console.log('Packed 48 original JPEGs + rig',html.length)

