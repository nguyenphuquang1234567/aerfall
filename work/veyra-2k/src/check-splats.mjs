import { chromium } from 'playwright'
import { fileURLToPath,pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const {views}=JSON.parse(fs.readFileSync('reference/hair48.json'))
const html='output/Veyra-Nano-48.html'
const browser = await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-webgl']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:950,height:1020}})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,240))})
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250))})
 await p.goto(pathToFileURL(process.cwd()+'/'+html).href)
 await p.waitForFunction(()=>!!window.veyra)
 const n=await p.evaluate(()=>veyra.triangles);assert.equal(n,31900)
 const checks=[]
 for(const k of [12,...Array.from({length:48},(_,i)=>i).filter(k=>k!==12)]){
  const r=await p.evaluate(async k=>k===12?veyra.stats.get(12):await veyra.load(k),k)
  console.log(k,JSON.stringify(r))
  assert.equal(r.source.written,2048*2048)
  assert.equal(r.source.delta+r.source.coverage,0)
  assert.equal(r.fullFrame.written,2048*2048)
  assert.equal(r.fullFrame.delta+r.fullFrame.coverage,0)
  assert.equal(r.projected.delta+r.projected.coverage,0)
  assert.equal(r.projected.written,r.points);assert(r.points>180000)
  if([0,4,8,12].includes(k)){
    for(const mode of [0,1,2,3]){
     const png=await p.evaluate(mode=>{veyra.show(mode);return document.querySelector('canvas').toDataURL().split(',')[1]},mode)
     fs.writeFileSync('bake/literal/'+['raw','points','static','frame'][mode]+'-'+String(k).padStart(2,'0')+'.png',Buffer.from(png,'base64'))
    }
    await p.evaluate(()=>veyra.show(1))
  }
  checks.push({...r,sha256:views[k].sha256})
  if(process.argv[2]==='test')break
 }
 await p.getByText('Splat trên lưới').click()
 await p.mouse.move(480,500);await p.mouse.down();await p.mouse.move(515,460);await p.mouse.up()
 await p.screenshot({path:'bake/literal/orbit.png'})
 await p.getByText('Tóc và tay áo').click()
 await p.getByText('Toàn thân').click()
 await p.locator('#angle').selectOption('12')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('lệch màu'))
 await p.getByText('Tóc và tay áo').click()
 await p.screenshot({path:'bake/literal/pixelviewer.png'})
 const [jpg]=await Promise.all([p.waitForEvent('download'),p.locator('#jpg').click()])
 assert.equal(createHash('sha256').update(fs.readFileSync(await jpg.path())).digest('hex'),views[12].sha256)
 const [ply]=await Promise.all([p.waitForEvent('download'),p.locator('#ply').click()])
 const b=fs.readFileSync(await ply.path())
 assert.equal(b.byteLength-b.indexOf('end_header\n')-11,checks[0].points*15)
 assert.deepEqual(errors,[])
 const total=checks.reduce((acc,r)=>acc+r.points,0)
 console.log('projected',total,'archive',checks.length*2048*2048)
 if(checks.length===48)fs.writeFileSync('qa/Nano-48.json',JSON.stringify({html,triangles:n,totalOnSurface:total,totalSource:48*2048*2048,
  note:'RGB comparison in the browser against the decoded original at 2048 by 2048. Projected is surface only. FullFrame includes off-mesh contour and background points. UV mode is not included in this equality test.',checks:checks.sort((a,b)=>a.id-b.id)},null,2)+'\n')
}finally{await browser.close()}
