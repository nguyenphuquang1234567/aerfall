// Mist and suspended droplets only. All silhouettes underneath are meshes.
// An emitter is a vertex on the animated lip, sampled at the instant of
// separation. Droplets keep travelling even after the lip folds back.
import * as T from 'three'
import { V, rng } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'
import { sampleBreaker, splashTime } from './breaker.js'

const vert = /*glsl*/ `
attribute vec4 location;
attribute vec4 drift;
attribute vec2 kind;
varying vec2 st;
varying vec3 data;
varying vec3 posVS;
void main(){
 st=position.xy;
 vec3 v=mat3(modelViewMatrix)*drift.xyz;
 vec2 along=normalize(v.xy+vec2(.00001));
 vec2 across=vec2(along.y,-along.x);
 data=vec3(kind,drift.w);
 posVS=(modelViewMatrix*vec4(location.xyz,1.)).xyz;
 posVS.xy+=across*st.x*location.w+along*st.y*(location.w+length(v.xy));
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const frag = /*glsl*/ `
varying vec3 data;
varying vec3 posVS;
uniform vec3 heroView;
uniform sampler2D plate;
void main(){
 float r=dot(st,st);
 if(r>1.)discard;
 float k=data.x;
 vec3 col;
 float alpha=data.z;
 if(k<.5){
   // Specks of sun on the spray.
   col=mix(vec3(.23,1.64,2.85),vec3(3.52,3.06,2.17),smoothstep(.77,1.,data.y));
   alpha*=exp(-3.3*r);
 }else if(k<1.5){
   // White spray separates into flecks with a soft mist underneath.
   vec2 uv=st*vec2(.27,.21)+data.y;
   vec2 g=texture2D(atlas,uv).rg;
   float flow=texture2D(atlas,uv*2.49+g*.09).r;
   float n=.73*g.r+.27*flow;
   float fleck=smoothstep(.58,.83,texture2D(atlas,uv*5.81+g*.16).r);
   alpha*=smoothstep(.31,.75,n+.21*(g.g-.5))*(1.-smoothstep(.0,.95,r))*(.056+1.55*fleck);
   col=mix(vec3(.012,.52,1.12),vec3(1.36,1.91,2.19),.47*n+.53*fleck);
 }else if(k<2.5){
   float spec=exp(-36.*length(st-vec2(.18,.49)));
   col=mix(vec3(.005,.21,.72),vec3(.34,1.36,1.93),smoothstep(.38,.79,r));
   col+=vec3(1.62,2.27,2.84)*(spec+smoothstep(.12,.69,st.y)*(1.-abs(st.x)));
   alpha*=(.42+.72*r)*(1.-smoothstep(.74,1.,r));
 }else if(k<3.5){
   // A crest tears into streaks with a denser tip and a ragged tail.
   // Warp the strands across the projected velocity, never along it.
   vec2 uv=vec2(.43*st.y,.28*st.x)+data.y;
   vec2 warp=texture2D(atlas,uv).rg;
   vec2 jet=texture2D(atlas,uv*vec2(1.42,2.33)+.122*warp).rg;
   float tear=jet.g*.71+.29*jet.r+.21*warp.r;
   float head=1.-smoothstep(.04,.86,r+.14*(.43-st.y));
   float mask=smoothstep(.51,.83,tear);
   float fleck=texture2D(atlas,uv*4.8+jet*.18).r;
   col=mix(vec3(.01,.21,.63),vec3(.97,1.51,1.94),mask);
   alpha*=head*mask*smoothstep(.28,.61,fleck+.14*st.y);
 }else if(k<4.5){
   // Thin splashes peel off in the direction of the crest velocity.
   // Refraction stays inside the broken outline. Only the sunward
   // edges go white as the water separates into smaller drops.
   vec2 uv=st*vec2(.44,.28)+data.y;
   vec2 n=texture2D(atlas,uv).rg-.5;
   vec2 fold=texture2D(atlas,uv*2.7+.21*n).rg-.5;
   float lip=r-.37+1.13*n.x+.49*fold.g+.27*(.19-st.y)+.24*abs(st.x);
   float rim=1.-smoothstep(.016,.045+fwidth(lip),abs(lip));
   float glint=smoothstep(-.08,.39,n.y+.67*fold.r+.19*st.y);
   vec2 sampleAt=gl_FragCoord.xy/max(resolution,vec2(1.))+.039*(st+.44*n);
   vec3 glass=texture2D(plate,clamp(sampleAt,.002,.998)).rgb;
   col=vec3(.01,.046,.36)+min(glass,vec3(1.))*vec3(.21,.38,.73);
   col+=vec3(.03,.77,1.62)*exp(-11.*abs(lip))*(.28+.72*glint);
   col+=vec3(1.39,1.92,2.38)*rim*(.08+1.17*glint);
   alpha*=((1.-smoothstep(-.057,.027,lip))*.41+.86*rim)*(1.-smoothstep(.69,1.,r));
 }else{
   // Foamy water overtakes the impact point in short, ragged fans.
   vec2 uv=vec2(st.x*.63,st.y*.32)+data.y;
   vec2 eddy=texture2D(atlas,uv).rg-.5;
   vec2 spray=texture2D(atlas,uv*3.46+.26*eddy).rg-.5;
   float mist=texture2D(atlas,uv*9.2+.31*spray).r-.5;
   float foam=.72*eddy.r+.56*spray.g+.41*mist;
   float lace=exp(-24.*abs(foam-.085));
   float body=smoothstep(-.17,.26,foam+.12*st.y);
   col=mix(vec3(.016,.19,.61),vec3(.61,1.02,1.35),body);
   col+=vec3(.54,.7,.86)*lace*(.39+.71*body);
   alpha*=smoothstep(-.16,.21,foam-.17*r)*(1.-smoothstep(.16,.95,r+.24*eddy.g));
 }
 vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
 alpha*=1.-.82*(1.-smoothstep(.23,.74,length(delta*vec2(1.,.67))))*smoothstep(.0,.27,posVS.z-heroView.z);
 paint(col,alpha,k>.5 && k<1.5?.29:.026);
}`

export function spray(root, pipe, wave) {
  const count = pipe.touch ? 340 : 980
  const geo = new T.InstancedBufferGeometry()
  geo.instanceCount = 0
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  function attr(name, size) {
    const a = new T.InstancedBufferAttribute(new Float32Array(size * count), size)
    geo.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const loc = attr('location', 4),
    vel = attr('drift', 4),
    style = attr('kind', 2)
  const mist = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Spindrift',
    62,
    geo,
    frag,
    { plate: pipe.sceneColor },
    vert,
  )
  const random = rng(178991)
  const seed = Float32Array.from({ length: 4096 }, random)
  const steam = new V(),
    velocity = new V(),
    temp = new V()
  const { uv } = wave.attributes
  const shoulder = [],
    lip = [],
    edge = []
  for (let j = 0; j < uv.count; j++) {
    if (uv.getY(j) <= 0.05 || uv.getY(j) >= 0.95) continue
    if (uv.getX(j) >= 0.69 && uv.getX(j) <= 0.81) shoulder.push(j)
    if (uv.getX(j) > 0.84) lip.push(j)
    if (uv.getX(j) === 1) edge.push(j)
  }
  function add(p, v, r, alpha, mode, key) {
    if (geo.instanceCount >= count || alpha <= 0.003) return
    const i = geo.instanceCount++
    loc.setXYZW(i, p.x, p.y, p.z, r)
    vel.setXYZW(i, v.x, v.y, v.z, alpha)
    style.setXY(i, mode, key)
  }
  return {
    release(m, x, z, age, reach, height, span, key, strength) {
      const high = height > 2
      // Spend the existing particle pool on the rolling lip. Most of the
      // shallow water is foam in the floor material.
      const n = high ? (pipe.touch ? 108 : 324) : pipe.touch ? 58 : 172
      for (let i = 0; i < n; i++) {
        const k = (i * 13 + Math.floor(3471 * key)) % 4080
        const bounce = i % 3 === 1 || (high && i % 12 === 0)
        const wind = i % 3 === 0
        const source = bounce ? edge : wind ? shoulder : lip
        const j = source[Math.floor(source.length * seed[k + 2])]
        const impact = splashTime(uv.getY(j), key)
        const birth = bounce
          ? impact + (high ? 0.081 * seed[k] : 0.046) * seed[k]
          : high
            ? impact * (0.29 + 0.68 * seed[k])
            : 0.07 + (impact - 0.18) * seed[k]
        const life = high
          ? (bounce ? 0.151 : 0.136) + 0.11 * seed[k + 1]
          : (bounce ? 0.14 : 0.19) + 0.17 * seed[k + 1]
        const t = (age - birth) / life
        if (t <= 0 || t >= 1) continue
        sampleBreaker(steam, temp, wave.attributes, j, birth, key).applyMatrix4(m)
        const sheet = high && !bounce && birth < 0.43 && i % 7 === 3
        const puff = !sheet && i % 5 === 0
        const jet = i % 5 === 2
        if (high && bounce) {
          // The falling jet splits. Most of the spray races ahead, some
          // rebounds into the hollow and meets the advancing wall.
          const back = seed[k + 7] < 0.32
          velocity.copy(x).multiplyScalar((back ? -1 : 1) * (0.64 + 2.32 * seed[k + 4]))
          velocity.addScaledVector(z, 2.14 * (seed[k + 3] - 0.5))
          velocity.y = 1.17 + 2.32 * seed[k + 5]
        } else {
          // A detached drop inherits the local tangent at release.
          sampleBreaker(velocity, temp, wave.attributes, j, birth - 0.008, key).applyMatrix4(m)
          velocity.subVectors(steam, velocity).multiplyScalar(life / 0.008)
          velocity
            .multiplyScalar(bounce ? 0.37 : 0.62 + 0.36 * seed[k + 10])
            .addScaledVector(x, reach * ((seed[k + 3] - 0.45) * 0.37 - (wind ? 0.29 : 0)))
            .addScaledVector(z, span * (seed[k + 4] - 0.5) * (bounce ? 0.44 : 0.25))
          if (bounce) velocity.y = (0.22 + height * 0.64) * (0.48 + seed[k + 5])
          else velocity.y += height * (0.13 + 0.46 * seed[k + 5])
          if (sheet) {
            velocity.multiplyScalar(0.74)
            velocity.addScaledVector(x, -(0.12 + seed[k + 4] * 0.41) * reach)
          } else if (puff) velocity.multiplyScalar(0.58)
          if (high) velocity.clampLength(0, 1.47 + seed[k + 4])
        }
        const gravity =
          high && bounce
            ? (velocity.y + 0.48) * t
            : (height + 0.55) * life * life * (puff && !high ? 2.9 : 6.4) * t
        steam.addScaledVector(velocity, t)
        steam.y -= gravity * t
        velocity.y -= 2 * gravity
        if (steam.y < 0) continue
        const width = (0.009 + 0.023 * seed[k + 6] ** 2) * (0.61 + 0.13 * height)
        const alpha = strength * s(0, 0.11, t) * (1 - s(0.27, 1, t)) * (1 - s(0.81, 1, age))
        if (high && bounce) {
          // A broken fringe of water fans out at the advancing contact.
          // Vary the splash width along the bank to avoid a line of beads.
          const fan = seed[k + 9] < 0.63
          velocity.multiplyScalar(fan ? 0.134 : 0.094)
          add(
            steam,
            velocity,
            (0.123 + 0.236 * seed[k + 11]) * (1 - 0.42 * t),
            alpha * (fan ? 0.73 : 0.86),
            fan ? 5 : 3,
            seed[k + 8],
          )
          velocity.multiplyScalar(fan ? 0.09 : 0.23)
          add(steam, velocity, width * (0.48 + 0.52 * seed[k + 7]), alpha, 2, seed[k + 6])
        } else if (sheet) {
          const r = (0.056 + height * 0.018) * (0.53 + seed[k + 6]) * (1 - 0.67 * t)
          velocity.multiplyScalar(0.108)
          add(steam, velocity, r, alpha, 4, seed[k + 7])
        } else if (puff) {
          velocity.multiplyScalar(0.13)
          add(
            steam,
            velocity,
            (0.09 + height * 0.034) * (0.62 + t),
            alpha * (high ? 0.45 : 0.71),
            1,
            seed[k + 7],
          )
          if (high) {
            // Strands pull off the same point before drifting apart.
            steam.addScaledVector(velocity, -0.71).addScaledVector(z, t * (seed[k + 6] - 0.5))
            velocity.multiplyScalar(0.54)
            add(steam, velocity, 0.027 + width, alpha, 3, seed[k + 11])
            steam.addScaledVector(velocity, 1.27).addScaledVector(x, 0.11 * t)
            velocity.multiplyScalar(0.31)
            add(steam, velocity, width * 0.77, alpha, 2, seed[k + 9])
          }
        } else if (jet) {
          // The head pulls free first. Two smaller beads keep the same
          // birth velocity but fall behind as the water breaks apart.
          const r = (0.041 + height * 0.022) * (0.74 + seed[k + 6]) * (1 - 0.67 * t)
          const lag = 0.089 * (1 - 0.74 * t)
          steam.addScaledVector(velocity, -lag)
          velocity.multiplyScalar(lag)
          add(steam, velocity, r, alpha * 0.76, 3, seed[k + 7])
          steam.add(velocity)
          velocity.multiplyScalar(0.095)
          add(steam, velocity, width, alpha, 2, seed[k + 9])
          steam.addScaledVector(velocity, 1.43)
          add(steam, velocity, width * 0.49, alpha * 0.9, 2, seed[k + 9])
        } else {
          velocity.multiplyScalar(0.014 * seed[k + 8])
          add(steam, velocity, width * (1 - t * 0.53), alpha, i % 3 === 0 ? 2 : 0, seed[k + 9])
        }
      }
    },
    skim(path, axis, alpha, size) {
      const n = pipe.touch ? 19 : 43
      for (let i = 0; i < n; i++) {
        const k = i * 7
        const j = 1 + Math.floor(seed[k] * (path.length - 2))
        const u = j / (path.length - 1)
        velocity.subVectors(path[j + 1], path[j - 1]).normalize()
        steam
          .copy(path[j])
          .addScaledVector(axis[j], size * (0.16 + (seed[k + 1] - 0.61) * (0.21 + 0.39 * u)))
        steam.y += 0.13 * u * (seed[k + 2] - 0.5)
        const fade = alpha * s(0.06, 0.36, u) * (1 - s(0.41, 1, u))
        velocity.multiplyScalar((0.009 + 0.091 * seed[k + 3] ** 2) * size)
        add(steam, velocity, 0.0035 + 0.0075 * seed[k + 4], fade * 0.89, 0, seed[k + 5])
      }
    },
    clear() {
      mist.visible = false
      geo.instanceCount = 0
    },
    draw() {
      mist.visible = geo.instanceCount > 0
      if (mist.visible) loc.needsUpdate = vel.needsUpdate = style.needsUpdate = true
    },
  }
}
