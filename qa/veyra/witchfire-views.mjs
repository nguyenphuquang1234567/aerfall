// Step the real encounter once, then photograph those very same objects
// through all four cameras. The extra passes do not advance the simulation.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const out=process.env.OUT || 'work/record/witch3/views'
const testFrames=process.argv.slice(2).map(Number)
const frames=testFrames.length?testFrames:Array.from({length:process.env.ORBIT?450:255},(_,i)=>i)
const width=+(process.env.WIDTH||1280)
const names=process.env.ORBIT?['orbit']:['front','side','rear','high']
for(const name of names)mkdirSync(out+'/'+name,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width,height:Math.round(width*9/16)}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1400))})
 await page.goto((process.env.VEYRA_URL||'http://127.0.0.1:5177/?mode=veyra')+'&difficulty=hard&opening=witchfire&style=nightbloom')
 await page.waitForFunction(()=>window.qa&&!document.querySelector('#load'))
 await page.evaluate(async({names,bloom})=>{
  qa.freeze()
  const {frame,g,scene,effects,pipe,camera:c,hero,input,sfx}=qa
  await sfx.ready
  pipe.bloom.value=bloom
  const f=g.field, boss=scene.getObjectByName('Veyra'), fx=effects.getObjectByName('Witchfire Volley')
  const sites=fx.getObjectByName('Witchfire · blast sites')
  let player=hero.nodes.Hips
  while(player.parent!==scene)player=player.parent
  const dome=scene.children.find(o=>o.geometry?.type==='SphereGeometry'&&o.geometry.parameters.radius>100)
  f.begin(g)
  input.read=()=>f.cast?.t>2.09&&g.x<2.16?[1,0]:[0,0]
  while(!f.cast) frame(1/60,false)
  const a=f.cast
  const hash=new Uint32Array(1)
  function fingerprint(){
   hash[0]=2166136261
   for(const m of fx.children) {
    const geo=m.geometry
    for(const key of ['at','params','arc']){
     const v=geo.attributes[key].array
     const words=new Uint32Array(v.buffer)
     for(let i=0;i<geo.instanceCount*4;i++)hash[0]=Math.imul(hash[0]^words[i],16777619)
    }
   }
   return hash[0]
  }
  const smooth=(x,y,t)=>{const v=Math.max(0,Math.min(1,(t-x)/(y-x)));return v*v*(3-2*v)}
  const rad=Math.PI/180
  let k=0
  function aim(yaw,tilt,d,x,y,z,fov){
    const h=d*Math.cos(tilt*rad)
    c.position.set(x+h*Math.sin(yaw*rad),y+d*Math.sin(tilt*rad),z+h*Math.cos(yaw*rad))
    c.lookAt(x,y,z)
    c.fov=fov
  }
  function shot(view,t,frameNo) {
   const h=boss.position.y
   const launch=smooth(1.29,1.98,t)
   const follow=smooth(1.81,2.63,t)
   const relax=smooth(2.72,3.74,t)
   if(view==='orbit'){
    const u=(frameNo%150)/149
    if(frameNo<150)aim(-68+170*u,6+9*Math.sin(Math.PI*u),3.04,0,h+1.22,.12,39)
    else if(frameNo<300)aim(-110+110*u,12+16*u,5.62,0,2.49,1.95,41)
    else aim(-73+133*u,17+17*Math.sin(Math.PI*u),6,0,1,9,40)
   } else if(t<1.93){
    const d=3.59+1.83*launch
    const y=h+1.1+.08*launch
    if(view==='front')aim(11,3+10*launch,d+.59*launch,0,y,.95*launch,39)
    if(view==='side')aim(-90,3,d-.18,0,y,.14+1.52*launch,39)
    if(view==='rear')aim(164,6+13*launch,d-.94*launch,0,y,.67*launch,39)
    if(view==='high')aim(38,64,d+.98*launch,0,y,.13+1.23*launch,41)
   }else{
    const z=4.33+4.63*follow
    const y=1.91-1.09*follow
    if(view==='front')aim(8,14+9*follow,11.3+.46*relax,0,y,z,43)
    if(view==='side')aim(-90,10+15*follow,10.84+.89*relax,0,y,z,42)
    if(view==='rear')aim(171,16+6*follow,11.18+1.07*relax,0,y,z,42)
    if(view==='high')aim(7,74,14.78,0,y,z,47)
   }
   c.updateProjectionMatrix()
   c.updateMatrixWorld()
   if(dome)dome.position.copy(c.position)
   pipe.resetPulse()
   pipe.draw(0,g)
   return document.querySelector('#game').toDataURL('image/jpeg',.964).split(',')[1]
  }
  window.take=frameNo=>{
    // An additional inspection strip moves the eye through a *fixed*
    // charge, launch and explosion. No pose or particle changes in a shot.
    const target=names[0]==='orbit'?[63,112,163][Math.floor(frameNo/150)]:frameNo
    while(k<target){frame(1/60,false);k++}
    if(f.cast!==a||!fx.visible)throw Error('Cast ended prematurely')
    player.visible=false
    const geo=sites.geometry,states=geo.attributes.params
    for(let j=0;j<geo.instanceCount;j++)if(states.getX(j)<0)states.setW(j,0)
    states.needsUpdate=true
    const before=fingerprint()
    const pictures=names.map(name=>shot(name,a.t,frameNo))
    if(fingerprint()!==before)throw Error('Changing camera changed the effect')
    return {pictures,hash:before,t:a.t}
  }
 },{names,bloom:+!process.env.NB})
 const samples=[]
 for(const [i,k] of frames.entries()){
  const {pictures,hash,t}=await page.evaluate(frameNo=>window.take(frameNo),k)
  samples.push({frame:k,t,hash})
  for(const [j,file] of pictures.entries())writeFileSync(out+'/'+names[j]+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(file,'base64'))
  if(i%45===0)console.log(i,k,t)
  if(errors.length)throw Error(errors[0])
 }
 if(names[0]==='orbit'&&!testFrames.length) {
  for(let i=0;i<samples.length;i+=150)
   assert.equal(new Set(samples.slice(i,i+150).map(s=>s.hash)).size,1)
 }
 writeFileSync(out+'/angles.json',JSON.stringify({names,width,samples,errors}))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
