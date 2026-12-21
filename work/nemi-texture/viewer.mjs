import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
document.body.append(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.005,50)
const orbit=new OrbitControls(camera,renderer.domElement)
orbit.minDistance=.21
orbit.maxDistance=10
orbit.autoRotateSpeed=1.6
const draw=()=>renderer.render(scene,camera)
orbit.addEventListener('change',draw)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 draw()
}
window.onresize=resize
resize()
const button=id=>document.getElementById(id)
function focus(y,z,d){
 orbit.target.set(0,y,z)
 camera.position.set(0,y,z+d*Math.max(1,1/camera.aspect))
 orbit.update()
 draw()
}
button('face').onclick=()=>focus(1.635,.04,.99)
button('head').onclick=()=>focus(1.65,0,1.83)
button('body').onclick=()=>focus(.99,0,4.55)
button('nape').onclick=()=>{
 orbit.target.set(0,1.546,-.115)
 const distance=.39*Math.max(1,1.62/camera.aspect)
 camera.position.copy(orbit.target).addScaledVector(new T.Vector3(0,-.48,-.88),distance)
 orbit.update()
 draw()
}
button(location.hash==='#nape'?'nape':'head').click()
const models=[]
let selected=1
function show(){
 models.forEach((m,i)=>m.visible=i===selected)
 button('swap').textContent=selected?'Xem bản gốc':'Xem bản mới'
 button('label').textContent=selected?'NEMI  /  MỚI · 4K':'NEMI  /  GỐC'
 draw()
}
button('swap').onclick=()=>{selected=1-selected;show()}
function tick(){
 if(!orbit.autoRotate)return
 orbit.update()
 requestAnimationFrame(tick)
}
button('spin').onclick=()=>{
 orbit.autoRotate=!orbit.autoRotate
 button('spin').textContent=orbit.autoRotate?'Dừng':'Tự xoay'
 tick()
}
orbit.addEventListener('start',()=>{if(orbit.autoRotate)button('spin').click()})
scene.add(new T.HemisphereLight(0xffffff,0xe2deff,2.49))
const light=new T.DirectionalLight(0xfff8f1,1.02)
light.position.set(2,4,5)
scene.add(light)
const loader=new GLTFLoader()
async function load(){
 for(const i of [1,0]){
 const bytes=Uint8Array.from(atob(button('model'+i).textContent.trim()),s=>s.charCodeAt(0))
 const gltf=await loader.parseAsync(bytes.buffer,'')
 models[i]=gltf.scene
 scene.add(gltf.scene)
 show()
 }
 button('swap').disabled=false
}
load().catch(e=>{button('label').textContent=e.message;console.error(e)})
