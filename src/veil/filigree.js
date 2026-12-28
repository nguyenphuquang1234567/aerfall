import * as T from 'three'
import { surface, rng } from '../mesh'

// Tileable FBM, directional fibres and the two components of a curl field.
// All of the spell materials share this single mipmapped texture.
export function etching(small) {
  const n = small ? 192 : 320,
    random = rng(4037)
  const pixels = new Uint8Array(n * n * 4)
  const grid = Float32Array.from({ length: 256 * 256 }, random)
  const f = new Float32Array(n * n)
  function octave(x, y, l, h) {
    x *= l
    y *= h
    const i = Math.floor(x),
      j = Math.floor(y),
      k = (i + 1) % l,
      m = (j + 1) % h
    x -= i
    y -= j
    x *= x * (3 - 2 * x)
    y *= y * (3 - 2 * y)
    return (
      (1 - y) * ((1 - x) * grid[i + 256 * j] + x * grid[k + 256 * j]) +
      y * ((1 - x) * grid[i + 256 * m] + x * grid[k + 256 * m])
    )
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n,
        k = i + n * j
      f[k] =
        0.48 * octave(x, y, 5, 5) +
        0.27 * octave(x, y, 13, 13) +
        0.15 * octave(x, y, 29, 29) +
        0.07 * octave(x, y, 61, 61) +
        0.03 * octave(x, y, 125, 125)
      pixels[4 * k] = Math.round(255 * f[k])
      pixels[4 * k + 1] = Math.round(
        255 * (0.55 * octave(x, y, 5, 41) + 0.3 * octave(x, y, 11, 89) + 0.15 * octave(x, y, 29, 173)),
      )
    }
  const pack = (x) => Math.max(0, Math.min(255, Math.round(128 + x * n * 7)))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j
      pixels[4 * k + 2] = pack(f[i + n * ((j + 1) % n)] - f[i + n * ((j + n - 1) % n)])
      pixels[4 * k + 3] = pack(f[((i + n - 1) % n) + j * n] - f[((i + 1) % n) + j * n])
    }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
export const brush = `
uniform sampler2D grain;
vec2 ink(vec2 uv,float t){
 vec2 flow=(texture2D(grain,uv*.57).ba-.5)*.27;
 float a=fract(t), b=fract(t+.5);
 return mix(texture2D(grain,uv+a*flow).rg,texture2D(grain,uv+b*flow).rg,abs(2.*a-1.));
}
float filament(float x,float width){
 return 1.-smoothstep(width,width+max(.001,.91*fwidth(x)),abs(x));
}
`
export const markDistance = `float distMark(vec2 p,vec4 a,vec4 b){
 vec2 v=p-a.xy;
 float u=abs(dot(v,vec2(a.z,-a.w))),z=dot(v,a.wz);
 if(b.z==6.)return b.x-length(vec2(u+b.y,z));
 if(b.z==1.)return b.x-u-abs(z)*b.x/b.y;
 if(b.z==2.)return min(z-b.y,b.x+z*b.w-u);
 if(b.z==5.)return b.x*(.91+.09*cos(6.*atan(u+.000001,z)))-length(v);
 if(b.z==4.)return b.x-length(vec2(u,max(0.,abs(z)-b.y)));
 if(b.z==3.)return min(b.x-max(u,abs(z)),1.41421356*b.x-u-abs(z));
 return min(b.x-u,b.y-abs(z));
}
`
export const shelterCapacity = 5
export const contact = `
uniform sampler2D depthMap;
uniform vec2 size,origin;
uniform vec3 player;
uniform float time,quiet;
uniform vec4 shelters[${shelterCapacity}],bounds[${shelterCapacity}];
uniform int activeShelters;
${markDistance}
// Preserve the playable side of the exact shelter boundaries below head height.
float clearFloor(vec3 w){
 vec2 x=w.xz+origin;
 float r=1.-smoothstep(13.54,13.8,length(x));
 if(activeShelters>0){
  float d=-100.;
  for(int i=0;i<${shelterCapacity};i++)if(i<activeShelters)d=max(d,distMark(x,shelters[i],bounds[i]));
  r*=1.-smoothstep(-.17,.02,d);
 }
 return mix(r,1.,smoothstep(.52,2.51,w.y));
}
float separation(){
 float z=texture2D(depthMap,gl_FragCoord.xy/size).r;
 return 10.8/max(.001,180.-179.94*z)-1./gl_FragCoord.w;
}
// Carve a soft sightline through tall opaque summons to the player.
float sightline(vec3 w){
 vec3 ray=w-cameraPosition, toHero=player-cameraPosition;
 float t=dot(ray,toHero)/max(.001,dot(ray,ray));
 vec3 d=ray*t-toHero;
 return mix(1.,.035+.965*smoothstep(.52,1.06,length(d*vec3(1.,.48,1.))),smoothstep(.99,1.08,t));
}
`
const vertex = `
attribute vec4 startA,ctrlB,ctrlC,endD,shadow,direction;
uniform float time;
varying vec3 world;
varying vec4 dye,style;
varying vec2 q;
void main(){
 float t=uv.x,v=uv.y*2.-1.,k=1.-t;
 vec3 ab=mix(startA.xyz,ctrlB.xyz,t),bc=mix(ctrlB.xyz,ctrlC.xyz,t),cd=mix(ctrlC.xyz,endD.xyz,t);
 vec3 left=mix(ab,bc,t),right=mix(bc,cd,t);
 vec3 path=mix(left,right,t);
 vec3 tangent=normalize(right-left+vec3(1e-5));
 vec3 side=direction.xyz;
 if(dot(side,side)<.01)side=cross(tangent,cameraPosition-(modelMatrix*vec4(path,1.)).xyz);
 side=normalize(side-tangent*dot(side,tangent)+vec3(1e-5));
 vec3 depth=cross(side,tangent);
 float type=ctrlC.w,seed=ctrlB.w;
 float turn=direction.w*t;
 float span=max(.0,sin(3.1415926*t));
 float taper=pow(max(.0001,span),.57);
 float arch=.39*(1.-v*v);
 if(type>.5&&type<1.5){
   // A vaulted quill with a split vane, camber and an asymmetrical tip.
   taper*=1.36-.72*t;
   arch=.37*abs(v)+.15*sin(3.14*t);
 }else if(type>1.5&&type<2.5){
   path+=side*span*startA.w*(.28*sin(10.*t+seed+time*4.)+.09*sin(22.*t+seed-time*5.));
 }else if(type>2.5&&type<3.5){
   float f=sin(46.*t+seed+floor(time*23.));
   path+=(side*f+depth*sin(t*92.+seed*6.))*span*startA.w*1.16;
 }
 vec3 p=path+startA.w*taper*(v*(side*cos(turn)+depth*sin(turn))+arch*(depth*cos(turn)-side*sin(turn)));
 world=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 dye=shadow; style=vec4(type,seed,endD.w,taper);
 q=vec2(t,v);
}`
const fragment = `
varying vec3 world;
varying vec2 q;
varying vec4 dye,style;
uniform float hit;
${brush}
${contact}
void main(){
 float gap=separation();
 if(gap<-.01)discard;
 float type=style.x, seed=style.y, t=q.x, v=q.y, r=abs(v);
 vec3 color=dye.rgb, warm=vec3(1.,.86,.68);
 float alpha=style.z;
 vec3 c;
 float scroll=t*.97+seed-time*.64;
 vec2 noise=ink(vec2(scroll,.29*v+seed+.047*sin(8.*t-3.*time)),time*.81+seed);
 float thread=noise.g+.55*(noise.r-.5);
 float edge=1.-r;
 if(type<.5){
   // Luminous inner blade inside a broken, dark painted stroke.
   float d=abs(v+.105*(noise.r-.5)+.025*sin(18.*t+seed));
   float shreds=smoothstep(.01,.15,edge+.68*(thread-.61));
   c=mix(vec3(.008,.002,.023),color*(.2+1.17*thread),smoothstep(.08,.65,edge));
   c+=color*(.62*filament(v+.34,.027)+.41*filament(v-.52,.018));
   c+=mix(color,warm,.86)*dye.w*(filament(d,.067)+.46*exp(-11.*d));
   alpha*=shreds;
 }else if(type<1.5){
   float x=t-.18*r-.09*v*v;
   float barbs=sin(186.*x+seed*8.+3.*sin(x*29.));
   float notch=fract(x*8.+seed);
   alpha*=smoothstep(.0,.055,edge+.025*barbs-.32*smoothstep(.93,.99,notch));
   float cut=filament(t-.154*r-.705,.01)+filament(t-.154*r-.752,.004);
   float tip=smoothstep(.54,.99,x+.12*noise.r);
   c=mix(vec3(.006,.002,.024),color,(.06+.13*noise.r+.076*barbs+.63*tip)*(v>0.?1.:.41));
   c+=mix(color,warm,.58)*dye.w*(.28*cut+.27*filament(v,.019)+.64*filament(edge,.031)+tip*tip*.57);
 }else if(type<2.5){
   float heat=.97*thread+edge*.48-.47*t;
   float hot=smoothstep(.6,1.,heat);
   c=mix(vec3(.009,.002,.024),color,smoothstep(.22,.68,heat)) +mix(color,warm,.74)*hot*hot*dye.w;
   c+=color*.76*filament(heat-.53,.015);
   alpha*=smoothstep(.19,.41,heat)*smoothstep(.0,.21,edge);
 }else if(type<3.5){
   c=mix(color,warm,filament(v,.147)*.9)*dye.w;
   alpha*=.25*edge+.75*filament(v,.45);
 }else if(type>5.5){
   float weave=sin(68.*t+time*14.-seed*3.);
   float cord=abs(v-.38*weave);
   c=mix(vec3(.031,.002,.039),color,smoothstep(.02,.44,edge));
   c+=mix(color,warm,.71)*dye.w*(.66*filament(cord,.074)+.73*filament(v+.38*weave,.045));
   c+=dye.w*color*.36*pow(max(.001,.5+.5*cos(17.*t-9.*time)),6.);
   alpha*=smoothstep(.0,.17,edge);
 }else if(type>4.5){
   // A long glass cusp. One broad enamel face and a sharp white keel.
   float h=abs(v-.18*(noise.r-.5)*r);
   float sheen=exp(-h*5.);
   c=mix(vec3(.26,.005,.014),color*1.33,1.-h);
   c+=warm*dye.w*(.72*sheen+.64*filament(h,.081));
   alpha*=1.-smoothstep(.26,1.,h);
   if(seed>.5){
     float cut=v+.18*(noise.r-.5)+.19*sin(6.*t);
     float k=abs(cut);
     float hot=exp(-k*9.);
     c=mix(vec3(.052,.002,.018),color,smoothstep(.08,.73,edge)*(.63+.51*noise.g));
     c+=vec3(2.3,.93,.12)*(hot+.53*filament(cut+.23,.015));
     c+=vec3(2.8,1.46,.61)*filament(cut,.036);
     alpha*=smoothstep(.0,.26,1.-k+.41*(thread-.51)-.5*t);
   }
 }else{
   // Black cut through space, with uneven heated lips on opposite faces.
   float ridge=v+.08*(noise.g-.5);
   float crack=filament(ridge-.68,.027)+filament(ridge+.81,.009);
   c=vec3(.005,.001,.012)+color*(.18*thread+.49*r)*r+warm*dye.w*crack;
   c+=color*.86*filament(ridge-.34,.014);
   alpha*=smoothstep(.0,.16,edge+.33*(thread-.55));
 }
 float rim=1.-smoothstep(.015,.19,gap);
 c+=color*(.73*rim+hit*.054);
 // Restrain secondary strokes. White belongs to the split itself.
 if(type>1.5&&type<2.5){
   c*=.58;
   alpha*=.84;
 }
 if(type<.5||type>1.5)alpha*=clearFloor(world);
 alpha*=smoothstep(-.01,.085,gap)*sightline(world)*smoothstep(.55,2.,1./gl_FragCoord.w);
 if(alpha<.012)discard;
 gl_FragColor=vec4(clamp(c,vec3(.0),vec3(5.8)),min(1.,alpha));
}`
// Each instance describes an entire curved, ridged stroke. No curve
// resampling, temporary meshes or per-frame allocations on the CPU.
export function strokes(group, uniforms, small) {
  const geom = surface(small ? 20 : 36, small ? 4 : 6, (u, v) => [u, v, 0])
  const cap = small ? 196 : 324
  const fields = ['startA', 'ctrlB', 'ctrlC', 'endD', 'shadow', 'direction'].map((name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage)
    geom.setAttribute(name, a)
    return a
  })
  const m = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
  })
  const batch = new T.InstancedMesh(geom, m, cap),
    tint = new T.Color()
  batch.name = 'RiftFX.Veyra.Quills'
  batch.renderOrder = 4
  batch.frustumCulled = false
  group.add(batch)
  function draw(
    type,
    col,
    power,
    alpha,
    width,
    seed,
    x,
    y,
    z,
    bx,
    by,
    bz,
    cx,
    cy,
    cz,
    dx,
    dy,
    dz,
    sx = 0,
    sy = 0,
    sz = 0,
    twist = 0,
  ) {
    if (alpha < 0.004 || width < 0.001 || batch.count >= cap) return
    const n = batch.count++
    fields[0].setXYZW(n, x, y, z, width)
    fields[1].setXYZW(n, bx, by, bz, seed)
    fields[2].setXYZW(n, cx, cy, cz, type)
    fields[3].setXYZW(n, dx, dy, dz, alpha)
    tint.setHex(col)
    fields[4].setXYZW(n, tint.r, tint.g, tint.b, power)
    fields[5].setXYZW(n, sx, sy, sz, twist)
  }
  draw.start = () => {
    batch.count = 0
  }
  draw.end = () => {
    batch.visible = batch.count > 0
    if (batch.visible) for (let i = 0; i < fields.length; i++) fields[i].needsUpdate = true
  }
  return draw
}
