import fs from 'node:fs'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const tiles=[]
const info=[]
for(let k=0;k<48;k++){
 const name='bake/hair48/layer-'+String(k).padStart(2,'0')
 const frame=fs.readFileSync(name+'.raw')
 const img=await sharp(frame,{raw:{width:896,height:1152,channels:4}}).webp({lossless:true,effort:2}).toBuffer()
 const decoded=await sharp(img).ensureAlpha().raw().toBuffer()
 // WebP discards RGB in fully transparent (unused) padding only.
 let used=0
 for(let i=0;i<frame.length;i+=4){
   if(decoded[i+3]!==frame[i+3])throw Error('Changed depth')
   if(frame[i+3]===0)continue
   used++
   if(decoded.readUInt32LE(i)!==frame.readUInt32LE(i))throw Error('Changed RGB')
 }
 info.push({view:k,used,bytes:img.length,sha256:createHash('sha256').update(img).digest('hex')})
 tiles.push(img)
}
const header=Buffer.alloc(4*49)
let off=header.length
for(const [j,t] of tiles.entries()){header.writeUInt32LE(off,j*4);off+=t.length}
header.writeUInt32LE(off,48*4)
const data=Buffer.concat([header,...tiles]);assert.equal(off,data.length)
fs.writeFileSync('bake/hair48/veyra-views.bin',data)
fs.writeFileSync('qa/Projection-layers.json',JSON.stringify({samples:info.reduce((t,s)=>t+s.used,0),sourceSize:2048,crop:[576,0,896,1152],sha256:createHash('sha256').update(data).digest('hex'),info},null,2)+'\n')
console.log('Verified all 48 native crops,',off,'bytes')

