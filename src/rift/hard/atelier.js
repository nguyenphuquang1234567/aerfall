import { fold, silk } from './counterpoint'
// Parametric surfaces in local space. All props share a depth-aware HDR
// material, with engraved, woven, paper and fractured enamel finishes.
import * as T from 'three'
import { surface, TAU } from '../../mesh'
const { sin, cos, abs, max, PI } = Math
const swell = (u) => Math.max(0, sin(PI * u))
const shapes = {
  // Tapered crystal with two different end profiles.
  fleck: () =>
    surface(4, 5, (u, v) => {
      const r = [0, 0.64, 1, 0.42, 0][u * 4]
      return [cos(TAU * v) * r, u - 0.5, sin(TAU * v) * r]
    }),
  petal: () =>
    surface(18, 8, (u, v) => {
      const w = v * 2 - 1,
        k = swell(u) ** 0.61
      return [
        k * w * (0.51 + 0.53 * u),
        u - 0.068 * k * swell(v),
        k * (w * w * 0.39 - 0.28) + u * u * 0.45,
      ]
    }),
  // A three-dimensional scythe-shaped wake, thick spine, razor edge.
  slash: (boss) =>
    surface(48, 8, (u, v) => {
      const a = 3.58 * (u - 0.5),
        k = swell(u) ** 0.72,
        r = 1 + k * (cos(v * TAU) - 0.53) * (boss === 'ilyra' ? 0.044 : 0.19)
      return [r * sin(a), 0.12 * k * sin(v * TAU), r * cos(a)]
    }),
  innerFan: () => shapes.fan(null, true),
  fan: (_, inner = false) => surface(inner ? 40 : 80, 42, (u, v, j) => [0, Math.abs((j % 8) - 4) / 4, v]),
  plume: () =>
    surface(32, 10, (u, v) => {
      const h = 2 * v - 1,
        w = swell(u) ** 0.69
      return [h * w * (0.75 + 0.21 * u), u, 0.28 * w * (1 - h * h) + 0.42 * u * u]
    }),
  spray: () => shapes.fleck(),
  organ: () =>
    surface(20, 24, (u, v, j) => {
      const r = [
        0.04, 0.4, 0.45, 0.38, 0.37, 0.56, 0.53, 0.36, 0.37, 0.38, 0.39, 0.4, 0.48, 0.49, 0.47, 0.49,
        0.65, 0.76, 0.81, 0.71, 0.36,
      ][j]
      return [r * cos(TAU * v), Math.min(1, u * 1.079) - (j === 20 ? 0.139 : 0), r * sin(TAU * v)]
    }),
  stave: () =>
    surface(80, 6, (u, v) => {
      const z = (u - 0.5) * 28
      return [2.25 + 2.15 * sin(0.34 * z) + 0.033 * cos(v * TAU), sin(v * TAU) * 0.035, z]
    }),
  cog: () =>
    surface(144, 8, (u, v) => {
      const tooth = 0.91 + 0.09 * Math.max(-1, Math.min(1, cos(TAU * 24 * u) * 1.88))
      const r = [0.59, 0.63, tooth - 0.04, tooth, tooth, tooth, tooth - 0.04, 0.63, 0.59][8 * v]
      return [
        r * sin(TAU * u),
        [0, -0.094, -0.094, -0.05, 0, 0.05, 0.094, 0.094, 0][8 * v],
        r * cos(TAU * u),
      ]
    }),
  glass: () =>
    surface(40, 48, (u, v) => {
      const h = 2 * u - 1,
        r = 0.079 + 0.96 * Math.pow(abs(sin(h * PI * 0.57)), 1.55)
      return [r * cos(TAU * v), h, r * sin(TAU * v)]
    }),
  thread: () =>
    surface(24, 6, (u, v) => [0.027 * cos(TAU * v), 0.026 * sin(TAU * v) + 0.14 * swell(u), u - 0.5]),
  moon: () =>
    surface(36, 64, (u, v) => {
      const a = PI * u * 0.5,
        r = sin(a)
      return [cos(a), r * cos(TAU * v), r * sin(TAU * v)]
    }),
  star: () =>
    surface(10, 8, (u, v, j) => {
      const a = u * TAU,
        r = (j % 2 ? 0.44 : 1) * swell(v)
      return [r * sin(a), r * cos(a), 0.34 * cos(v * PI) * (j % 2 ? 0.7 : 1)]
    }),
  page: () =>
    surface(12, 12, (u, v) => {
      const x = 2 * u - 1,
        z = 2 * v - 1
      return [
        x * (1 - 0.055 * z ** 8),
        0.098 * x * x - 0.048 * z + 0.061 * sin(TAU * v) * x,
        z * (1 - 0.055 * x ** 8),
      ]
    }),
}
const vertexShader = `
 attribute vec4 tint;
 varying vec4 dye;
 varying vec2 st;
 varying vec3 eye;

 #ifdef CLIP_TO_STAGE
 varying vec2 stage;
 uniform vec2 origin;
 #endif
 void main(){
   st=uv;dye=tint;
   vec3 local=position;
   #ifdef PLEATS
   ${fold}
   #endif
   vec4 p=modelViewMatrix*instanceMatrix*vec4(local,1.);
   #ifdef CLIP_TO_STAGE
   stage=(instanceMatrix*vec4(local,1.)).xz+origin;
   #endif

   eye=-p.xyz;
   gl_Position=projectionMatrix*p;
 }`
const fragmentShader = `
 uniform float t;
 uniform vec4 fanAxes;
 uniform int finish;
 uniform sampler2D depthMap;
 uniform mat4 projectionMatrix;
 uniform vec2 size;
 uniform vec3 heroView;
 varying vec4 dye;
 varying vec2 st;
 varying vec3 eye;

 #ifdef CLIP_TO_STAGE
 varying vec2 stage;
 uniform vec2 origin;
 #endif
 float line(float d,float w){return 1.-smoothstep(w,w+clamp(fwidth(d),.001,.055),abs(d));}
 void main(){
   #ifdef CLIP_TO_STAGE
   if(length(stage)>13.5)discard;
   #endif
   #ifdef FAN_DETAIL
   vec2 rel=stage-fanAxes.xy;
   float lateral=abs(dot(rel,fanAxes.zw)),forward=dot(rel,vec2(-fanAxes.w,fanAxes.z));
   float gapToFan=lateral-.42*forward-.72;
   if(forward<0.||lateral>2.5*forward+1.6||(dye.r<0.?gapToFan>0.:gapToFan<0.))discard;
   #endif
   vec2 uv=gl_FragCoord.xy/size;
   float gap=10.8/max(.001,180.-texture2D(depthMap,uv).r*179.94)-eye.z;
   vec2 hero=(uv*2.-1.)*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
   float fade=mix(.065+.935*smoothstep(.53,1.47,length(hero*vec2(1.,.61))),1.,smoothstep(.16,1.7,eye.z+heroView.z));
   float alpha=dye.a*smoothstep(.0,.106,gap)*smoothstep(.8,2.6,eye.z)*fade;
   if(alpha<.006)discard;
   vec3 normal=normalize(cross(dFdx(eye),dFdy(eye))+vec3(1.e-8));
   float grazing=1.-abs(dot(normal,normalize(eye+.00001)));
   float light=abs(dot(normal,vec3(.39,.82,.41)));
   float u=st.x,v=st.y;
   float wave=sin(u*23.-t*6.+sin(v*18.+t*2.));
   float flow=.5+.5*sin(u*9.4-v*8.+wave*.49-t*5.);
   vec3 body=abs(dye.rgb)*(.26+.66*light+.17*flow);
   float gild=.0,shine=grazing*grazing;
   vec3 gold=vec3(1.88,1.09,.39);
   #ifdef PLEATS
     ${silk}
   #else
   if(finish==2){
     gild=line(u-.29,.019)+line(u-.67,.023)+line(u-.81,.013)+line(u-.872,.018);
     float mouth=step(.59,u)*step(u,.76)*step(.63,v)*step(v,.86);
     body*=1.-.86*mouth;
     body+=gold*pow(max(.001,light),14.)*.6;
   }else if(finish==3){
     float vein=line(v-.5,.018)+.6*line(fract((u-abs(v-.5)*.57)*6.+.5)-.5,.029);
     gild=line(abs(v-.5)-.456,.01)+vein*.39;
     body*=.8+.2*wave;
   }else if(finish==4){
     float sand=.5+.5*sin(68.*u+sin(22.*v+t)*3.+t*14.);
     gild=line(abs(u-.5)-.43,.009)+line(abs(u-.5)-.46,.005)+.33*line(fract(17.*v)-.5,.035);
     alpha*=clamp(.19+shine*1.9+gild+.23*sand,.12,1.);
     body+=vec3(1.,.52,.39)*flow;
   }else if(finish==5){
     float seam=line(u-.992,.009)+line(u-.93,.005);
     float scar=abs(sin(12.*u+sin(42.*v+wave*.3)*.36+sin(u*19.+v*23.)*.54));
     body+=vec3(1.52,.02,.037)*(seam+.57*line(scar,.027)*flow);
     gold=vec3(2.2,.15,.079);
     shine*=1.8;
   }else if(finish==6){
     vec2 p=st-.5;
     float edge=max(abs(p.x),abs(p.y));
     float star=length(p)-.185-.065*cos(5.*atan(p.x,p.y+.0001));
     gild=line(edge-.459,.012)+line(edge-.39,.004)+line(star,.012)+.4*step(star,0.);
     body+=.18*wave*dye.rgb;
   }else{
     body+=abs(dye.rgb)*(.32+.52*flow);
     gild=line(u-.54-.32*sin(6.28*v+t*3.),.012)*.32;
   }
   body=mix(body,gold,clamp(gild,0.,1.));

     body+=gold*(shine*.65+(.43+.41*flow)*(1.-smoothstep(.04,.36,gap)));
   #endif
   gl_FragColor=vec4(body,alpha);
 }`

const batches = {
  common: { fleck: 180, petal: 96, slash: 16 },
  ilyra: { plume: 40, spray: 156, fan: 2, innerFan: 2, organ: 36, stave: 12 },
  mirelle: { glass: 2, cog: 14, thread: 20 },
  sayo: { thread: 36, moon: 2 },
  nemi: { star: 60, page: 86 },
}
export function atelier(effects, pipe, boss) {
  const time = { value: 0 },
    origin = { value: new T.Vector2() },
    fanAxes = { value: new T.Vector4() },
    pools = [],
    obj = new T.Object3D(),
    frame = new T.Matrix4()
  const tools = {}
  for (const [name, cap] of Object.entries({ ...batches.common, ...batches[boss] })) {
    const geo = shapes[name](boss),
      tint = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4)
    geo.setAttribute('tint', tint.setUsage(T.DynamicDrawUsage))
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines:
        name === 'fan' || name === 'innerFan'
          ? { CLIP_TO_STAGE: 1, PLEATS: name === 'fan' ? 1 : 2 }
          : (boss === 'nemi' && (name === 'page' || name === 'star')) ||
              ['stave', 'plume', 'spray'].includes(name)
            ? { CLIP_TO_STAGE: 1 }
            : {},
      uniforms: {
        fanAxes,
        origin,
        t: time,
        depthMap: pipe.depth,
        size: pipe.size,
        heroView: pipe.heroView,
        finish: {
          value: { plume: 3, organ: 2, petal: 3, glass: 4, moon: 5, page: 6 }[name] || 0,
        },
      },
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthTest: false,
      depthWrite: false,
    })
    if (name === 'plume' || name === 'spray') material.defines.FAN_DETAIL = 1
    const batch = new T.InstancedMesh(geo, material, cap)
    batch.name = 'RiftFX.Hard.' + name
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.visible = false
    batch.count = 0
    batch.renderOrder =
      name === 'fleck' || name === 'spray' ? 8 : name === 'slash' || name === 'plume' ? 6 : 3
    effects.add(batch)
    pools.push(batch)
    tools[name] = (x, y, z, w, h, d, yaw, pitch, roll, color, opacity) => {
      if (opacity < 0.003 || batch.count === cap) return
      obj.position.set(x, y, z)
      obj.rotation.set(pitch, yaw, roll, 'YXZ')
      obj.scale.set(w, h, d)
      obj.updateMatrix()
      batch.setMatrixAt(batch.count, obj.matrix.premultiply(frame))
      tint.setXYZW(batch.count++, color[0], color[1], color[2], opacity)
    }
  }
  tools.lockFans = (m) => fanAxes.value.set(m.x, m.z, cos(m.yaw), -sin(m.yaw))
  tools.place = (x, z, yaw) => frame.makeRotationY(yaw).setPosition(x, 0, z)
  tools.begin = (t, x, z) => {
    origin.value.set(x, z)
    time.value = t
    frame.identity()
    for (const b of pools) b.count = 0
  }
  tools.end = () => {
    for (const b of pools) {
      b.visible = b.count > 0
      if (!b.visible) continue
      b.instanceMatrix.needsUpdate = b.geometry.attributes.tint.needsUpdate = true
    }
  }
  return tools
}
