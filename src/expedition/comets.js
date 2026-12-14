import { fieldDepth, depthUniforms } from './fieldShader.js'
import * as T from 'three'
import { surface, TAU } from '../mesh.js'

// The three strands use identical parabolic motion. Trailing rings sample earlier
// times and taper at both ends, so even a long shot is one continuous silhouette.
export function cometPool(root, pipe) {
  const capacity = 60
  const geo = surface(36, 7, (u, v) => [u, Math.sin(TAU * v), Math.cos(TAU * v)])
  const attr = () =>
    new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
  const from = attr(),
    to = attr(),
    flight = attr(),
    hue = attr()
  geo.setAttribute('source', from)
  geo.setAttribute('targetPoint', to)
  geo.setAttribute('flight', flight)
  geo.setAttribute('hue', hue)
  const material = new T.ShaderMaterial({
    uniforms: depthUniforms(pipe),
    depthTest: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `attribute vec4 source,targetPoint,flight,hue;
     varying vec4 colorVal; varying vec2 st;
     void main(){
       st=uv;
       float sampleTime=flight.x-uv.x*flight.y;
       float u=clamp(sampleTime,0.,1.);
       float strand=source.w;
       vec3 delta=targetPoint.xyz-source.xyz;
       vec3 point=source.xyz+delta*u;
       point.y+=4.*targetPoint.w*u*(1.-u);
       vec3 along=normalize(delta+vec3(0.,4.*targetPoint.w*(1.-2.*u),.00001));
       vec3 side=normalize(vec3(along.z,0.,-along.x)+vec3(.00001));
       vec3 up=cross(along,side);
       float phase=flight.w+uv.x*8.7;
       float k=1.-uv.x;
       float onPath=smoothstep(-.01,.04,sampleTime)*(1.-smoothstep(.99,1.01,sampleTime));
       vec3 center=point+strand*flight.z*(1.28-.35*uv.x)*(cos(phase)*side+sin(phase)*up);
       float width=flight.z*mix(.625,.17,abs(strand))*k*onPath;
       center+=width*(side*position.y+up*position.z);
       colorVal=vec4(hue.rgb,hue.a*onPath*k);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(center,1.);
     }`,
    fragmentShader: `${fieldDepth}
varying vec4 colorVal;varying vec2 st;
     void main(){
       float gap=clearance(); if(gap<0.) discard;
       float thread=pow(abs(sin(st.y*6.283185+st.x*2.4)),7.);
       gl_FragColor=vec4(colorVal.rgb*(1.13+1.4*thread)+.11*thread,colorVal.a*smoothstep(0.,.072,gap));
     }`,
  })
  const mesh = new T.InstancedMesh(geo, material, capacity)
  mesh.name = 'WildFX.Comet'
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  mesh.count = 0
  root.add(mesh)
  const color = new T.Color()
  return {
    begin() {
      mesh.count = 0
    },
    add(start, h, y, peak, progress, span, radius, spin, [base, edge, core]) {
      if (mesh.count + 3 > capacity) return
      for (let s = -1; s <= 1; s++) {
        const i = mesh.count++
        from.setXYZW(i, start.x, start.y, start.z, s)
        to.setXYZW(i, h.x, y, h.z, peak)
        flight.setXYZW(i, progress, span, radius, spin)
        color.set(s === 0 ? base : s === 1 ? core : edge)
        hue.setXYZW(i, color.r, color.g, color.b, s === 0 ? 0.94 : 0.89)
      }
    },
    end() {
      mesh.visible = !!mesh.count
      if (mesh.count) for (const a of [from, to, flight, hue]) a.needsUpdate = true
    },
  }
}
