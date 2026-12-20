// Orthographic RGB-D point samples on the actual triangle surface.
// Every point carries one source pixel, with no reconstruction filter.
// A separate optional layer retains the outline outside the mesh and
// the background. It is never included in the reported surface count.
const S=2048,N=S*S
const $=id=>document.getElementById(id)
const host=document.querySelector('main'), canvas=host.querySelector('canvas')
const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true})
if(!gl) throw Error('Cần WebGL 2')
gl.disable(gl.BLEND)
gl.disable(gl.DITHER)
gl.enable(gl.DEPTH_TEST)
gl.depthFunc(gl.LEQUAL)
gl.clearColor(0,0,0,0)
const bytes=s=>{const a=atob(s),u=new Uint8Array(a.length);for(let i=0;i<u.length;i++)u[i]=a.charCodeAt(i);return u}
const jpgs=JSON.parse($('sources').textContent), rig=bytes($('rig').textContent)
$('sources').remove();$('rig').remove()
const len=new DataView(rig.buffer).getUint32(12,true)
const model=JSON.parse(new TextDecoder().decode(rig.subarray(20,20+len)))
const prim=model.meshes[0].primitives[0], offset=28+len
function block(id){const v=model.bufferViews[id],start=offset+(v.byteOffset||0);return rig.subarray(start,start+v.byteLength)}
function attribute(id,n){
 const a=model.accessors[id],v=model.bufferViews[a.bufferView]
 const Typed=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType]
 const raw=new Typed(rig.buffer,offset+(v.byteOffset||0)+(a.byteOffset||0),Math.floor((v.byteLength-(a.byteOffset||0))/Typed.BYTES_PER_ELEMENT))
 const stride=(v.byteStride||n*Typed.BYTES_PER_ELEMENT)/Typed.BYTES_PER_ELEMENT, out=new Typed(a.count*n)
 for(let i=0;i<a.count;i++)for(let j=0;j<n;j++)out[i*n+j]=raw[i*stride+j]
 return out
}
const v=attribute(prim.attributes.POSITION,3),uv=attribute(prim.attributes.TEXCOORD_0,2),tri=attribute(prim.indices,1)
const bounds=model.accessors[prim.attributes.POSITION]
const low=[-.395264,-.499756,-.173096],high=[.395264,.499756,.188721]
for(let i=0;i<v.length;i++){
 const k=i%3
 v[i]=(low[k]+(v[i]-bounds.min[k])/(bounds.max[k]-bounds.min[k])*(high[k]-low[k]))*S/1.075
}
const shader=(kind,src)=>{
 const s=gl.createShader(kind);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src)
 gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
const prog=gl.createProgram()
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
layout(location=0) in vec3 point;
layout(location=1) in vec3 pigment;
layout(location=2) in vec2 coord;
uniform vec2 turn;
uniform float size;
out vec3 rgb;
out vec2 st;
void main(){
 vec3 p=point;
 vec2 cs=cos(turn), sn=sin(turn);
 p.xz=mat2(cs.x,-sn.x,sn.x,cs.x)*p.xz;
 p.yz=mat2(cs.y,-sn.y,sn.y,cs.y)*p.yz;
 gl_Position=vec4(p.xy/1024.,-p.z/2048.,1.);
 gl_PointSize=size;
 st=coord; rgb=pigment;
}`))
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
uniform sampler2D albedo;
uniform bool points;
in vec3 rgb;
in vec2 st;
out vec4 color;
void main(){color=points?vec4(rgb,1.):texture(albedo,st);}
`))
gl.linkProgram(prog)
if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog)
const loc=name=>gl.getUniformLocation(prog,name)
const turn=loc('turn'),size=loc('size'),points=loc('points')
const array=()=>{const a=gl.createVertexArray();gl.bindVertexArray(a);return a}
function attr(id,width,type,normalize=false){
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b)
 gl.vertexAttribPointer(id,width,type,normalize,0,0);gl.enableVertexAttribArray(id)
 return data=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)}
}
function indices(data){
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW)
}
const splat=array(), xyz=attr(0,3,gl.FLOAT), rgb=attr(1,3,gl.UNSIGNED_BYTE,true)
const mesh=array(),position=attr(0,3,gl.FLOAT)
attr(2,2,gl.FLOAT)(uv);indices(tri)
const plane=array()
attr(0,3,gl.FLOAT)(new Float32Array([-1024,-1024,0,1024,-1024,0,1024,1024,0,-1024,1024,0]))
attr(2,2,gl.FLOAT)(new Float32Array([0,1,1,1,1,0,0,0]))
indices(new Uint16Array([0,1,2,2,3,0]))
const img=async data=>createImageBitmap(new Blob([data]),{colorSpaceConversion:'none'})
function texture(linear){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST)
 return t
}
const atlas=texture(true),map=await img(block(model.images[0].bufferView))
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);map.close()
const original=texture(false)
const ctx=Object.assign(document.createElement('canvas'),{width:S,height:S}).getContext('2d',{willReadFrequently:true})
const depth=new Float32Array(N), projected=new Float32Array(v.length)
const extended=new Float32Array(N),indicesNear=new Int32Array(N)
const cloud=new Float32Array(N*3),colors=new Uint8Array(N*3)
let chosen=12,mode=3,count=0,source,axes,serial=0,dx=0,dy=0,zoom=1,cx=0,cy=0,area='hair'
const tag=k=>String(k).padStart(2,'0')
const stats=new Map()
const view=k=>[k%16*22.5,k>=32?-24:k>=16?28:0]
const fmt=n=>n.toLocaleString('vi-VN')
function geometry(k){
 const [a,e]=view(k).map(n=>n*Math.PI/180),sa=Math.sin(a),ca=Math.cos(a),se=Math.sin(e),ce=Math.cos(e)
 axes=[ca,0,-sa,-sa*se,ce,-ca*se,sa*ce,se,ca*ce]
 for(let i=0;i<v.length;i+=3){
   for(let r=0;r<3;r++)projected[i+r]=v[i]*axes[3*r]+v[i+1]*axes[3*r+1]+v[i+2]*axes[3*r+2]
 }
 position(projected);depth.fill(-Infinity)
 for(let t=0;t<tri.length;t+=3){
   const ia=tri[t]*3,ib=tri[t+1]*3,ic=tri[t+2]*3
   const ax=projected[ia]+1024,ay=1024-projected[ia+1],az=projected[ia+2]
   const bx=projected[ib]+1024,by=1024-projected[ib+1],bz=projected[ib+2]
   const cx=projected[ic]+1024,cy=1024-projected[ic+1],cz=projected[ic+2]
   const l=Math.max(0,Math.floor(Math.min(ax,bx,cx))),r=Math.min(S,Math.ceil(Math.max(ax,bx,cx)))
   const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(S,Math.ceil(Math.max(ay,by,cy)))
   const u=bx-ax,w=by-ay,m=cx-ax,n=cy-ay,det=u*n-w*m
   if(Math.abs(det)<1e-10)continue
   for(let y=top;y<bottom;y++)for(let x=l;x<r;x++){
     const p=x+.5-ax,q=y+.5-ay,b=(p*n-q*m)/det,c=(u*q-w*p)/det
     if(b<0||c<0||b+c>1)continue
     const j=y*S+x
     depth[j]=Math.max(depth[j],az+(bz-az)*b+(cz-az)*c)
   }
 }
 count=0
 for(let i=0;i<N;i++)if(depth[i]>-Infinity)count++
 // Extend only the nearest depth for the off-mesh contour. RGB and
 // coordinates are never dilated or resampled. Distant pixels are a
 // separate background at the far plane, not part of the character.
 extended.set(depth)
 let end=0
 for(let j=S+1;j<N-S-1;j++)if(depth[j]>-Infinity&&
     (depth[j-1]===-Infinity||depth[j+1]===-Infinity||depth[j-S]===-Infinity||depth[j+S]===-Infinity))indicesNear[end++]=j
 let start=0
 for(let d=0;d<14;d++){
    const limit=end
    while(start<limit){
      const j=indicesNear[start++]
      for(const h of [j-1,j+1,j-S,j+S])if(h>=0&&h<N&&extended[h]===-Infinity){
         extended[h]=extended[j];indicesNear[end++]=h
      }
    }
 }
 let on=0,off=count*3
 for(let j=0;j<N;j++){
   const surface=depth[j]>-Infinity
   const i=surface?on:off
   cloud[i]=(j%S)+.5-1024;cloud[i+1]=1024-((j/S)|0)-.5
   cloud[i+2]=extended[j]>-Infinity?extended[j]:-1850
   colors[i]=source[j*4];colors[i+1]=source[j*4+1];colors[i+2]=source[j*4+2]
   if(surface)on+=3;else off+=3
 }
 xyz(cloud);rgb(colors)
}
function draw(which=mode){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform2f(turn,which?dx:0,which?dy:0);gl.uniform1i(points,which===1||which===3)
 gl.uniform1f(size,dx||dy?1.8:1)
 if(which===1||which===3){
   gl.bindVertexArray(splat);gl.drawArrays(gl.POINTS,0,which===3?N:count)
 }else{
   gl.bindTexture(gl.TEXTURE_2D,which?atlas:original);gl.bindVertexArray(which?mesh:plane)
   gl.drawElements(gl.TRIANGLES,which?tri.length:6,which&&tri.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0)
 }
}
function check(){
 const tmp=new Uint8Array(N*4)
 function compare(which){
   draw(which)
   gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,tmp)
   let delta=0,coverage=0,written=0
   for(let j=0;j<N;j++){
     const i=(j^(S*(S-1)))*4, visible=tmp[i+3]!==0
     if(visible)written++
     if(visible!==(which!==1||depth[j]>-Infinity))coverage++
     if(visible&&(tmp[i]!==source[j*4]||tmp[i+1]!==source[j*4+1]||tmp[i+2]!==source[j*4+2]))delta++
   }
   return {written,coverage,delta}
 }
 const result={id:chosen,points:count,offMesh:N-count,source:compare(0),projected:compare(1),fullFrame:compare(3)}
 stats.set(chosen,result)
 return result
}
function status(){
 const s=stats.get(chosen)
 const changed=dx||dy
 $('status').textContent=mode===0?'JPEG gốc · 2.048 × 2.048':mode===2?'UV 2K dùng chung · tư thế gốc, không chiếu sáng':
   changed?'Đang xoay lớp điểm của góc '+tag(chosen)+' · vùng khuất chưa có điểm':
   mode===3?fmt(count)+' trên lưới + '+fmt(N-count)+' ngoài lưới và nền'+(s?' · '+fmt(s.fullFrame.delta+s.fullFrame.coverage)+' lệch':''):
   fmt(count)+' điểm trên lưới'+(s?' · '+fmt(s.projected.delta)+' lệch màu · '+fmt(s.projected.coverage)+' lệch vị trí':'')
}
function resize(){
 const scale=zoom/devicePixelRatio
 canvas.style.transform='scale('+scale+') translate('+(-1024-cx)+'px,'+(-1024-cy)+'px)'
}
function frame(which=area){
 area=which; dx=dy=0
 const [a,e]=view(chosen).map(x=>x*Math.PI/180)
 cx=which==='full'?0:105*Math.sin(a)
 cy=which==='full'?0:-Math.cos(e)*355-110*Math.sin(e)
 zoom=which==='native'?1:devicePixelRatio*Math.min(host.clientWidth/(which==='full'?1790:705),host.clientHeight/(which==='full'?2048:775))
 resize();status();draw()
}
function show(n){
 mode=n;dx=dy=0
 for(const b of document.querySelectorAll('[data-show]'))b.setAttribute('aria-pressed',String(+b.dataset.show===n))
 status();draw()
}
async function load(k,verify=true){
 const job=++serial
 $('status').textContent='Đang chiếu góc '+tag(k)+'…'
 const bmp=await img(bytes(jpgs[k]))
 if(job!==serial){bmp.close();return}
 chosen=k;$('angle').value=k;ctx.drawImage(bmp,0,0);bmp.close()
 source=ctx.getImageData(0,0,S,S).data
 gl.bindTexture(gl.TEXTURE_2D,original)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(source.buffer))
 dx=dy=0;geometry(k)
 const result=verify?check():null
 frame();return result
}
function save(data,type,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type}));a.download='Veyra-'+tag(chosen)+name
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('jpg').onclick=()=>save(bytes(jpgs[chosen]),'image/jpeg','.jpg')
$('ply').onclick=()=>{
 const head=new TextEncoder().encode('ply\nformat binary_little_endian 1.0\nelement vertex '+count+'\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n')
 const out=new Uint8Array(head.length+15*count), data=new DataView(out.buffer)
 out.set(head)
 for(let j=0;j<count;j++){
    const i=j*3,p=head.length+j*15
    for(let k=0;k<3;k++){
      const value=cloud[i]*axes[k]+cloud[i+1]*axes[3+k]+cloud[i+2]*axes[6+k]
      data.setFloat32(p+k*4,value*1.075/S,true);out[p+12+k]=colors[i+k]
    }
 }
 save(out,'application/octet-stream','.ply')
}
for(let k=0;k<48;k++){
 const [a,e]=view(k)
 $('angle').add(new Option(tag(k)+' · '+a+'° / '+(e>0?'+':'')+e+'°',k))
}
$('angle').onchange=e=>load(+e.target.value)
const step=d=>load((+$('angle').value+d+48)%48)
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('hair').onclick=()=>frame('hair');$('full').onclick=()=>frame('full');$('one').onclick=()=>frame('native')
for(const b of document.querySelectorAll('[data-show]'))b.onclick=()=>show(+b.dataset.show)
host.ondblclick=()=>frame()
host.onwheel=e=>{
 e.preventDefault()
 const z=zoom;zoom=Math.max(.15,Math.min(12,z*Math.exp(-e.deltaY*.002)))
 const b=host.getBoundingClientRect(),d=devicePixelRatio*(1/z-1/zoom)
 cx+=(e.clientX-b.left-b.width/2)*d;cy+=(e.clientY-b.top-b.height/2)*d;resize()
}
let drag=null
host.onpointerdown=e=>{host.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
host.onpointerup=host.onpointercancel=()=>drag=null
host.onpointermove=e=>{
 if(!drag)return
 const u=e.clientX-drag[0],v=e.clientY-drag[1];drag=[e.clientX,e.clientY]
 if(e.shiftKey||!mode){cx-=u*devicePixelRatio/zoom;cy-=v*devicePixelRatio/zoom;resize();return}
 dx+=u*.005;dy+=v*.005;draw();status()
}
window.onresize=()=>frame()
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT')return
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='ArrowRight')step(1)
 if('1234'.includes(e.key))show([0,3,1,2][+e.key-1])
}
await load(12)
window.veyra={load,show,frame,stats,triangles:tri.length/3}

