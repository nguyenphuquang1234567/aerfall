import * as T from 'three'
import { rng } from '../mesh'
import { lerp, smooth } from '../combat'
import { exhibit } from './enamel'

// Four octaves of tileable density. A single trilinear fetch can then
// sample the drifting vapour from any direction, including along the jet.
function density(size) {
  const rand = rng(373521)
  const pixels = new Uint8Array(size ** 3)
  const grid = new Float32Array(size ** 3)
  for (let n = 4; n <= size; n *= 2) {
    const field = Float32Array.from({ length: n ** 3 }, rand)
    const axis = Array.from({ length: size }, (_, i) => {
      const p = (i * n) / size,
        j = Math.floor(p)
      return [j, (j + 1) % n, smooth(0, 1, p - j)]
    })
    let index = 0
    for (const [z, Z, d] of axis)
      for (const [y, Y, b] of axis)
        for (const [x, X, a] of axis) {
          const u = n * (y + n * z),
            v = n * (Y + n * z),
            w = n * (y + n * Z),
            q = n * (Y + n * Z)
          const near = lerp(lerp(field[x + u], field[X + u], a), lerp(field[x + v], field[X + v], a), b)
          const far = lerp(lerp(field[x + w], field[X + w], a), lerp(field[x + q], field[X + q], a), b)
          grid[index++] += (2 / n) * lerp(near, far, d)
        }
  }
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.min(255, 274 * grid[i])
  const tex = new T.Data3DTexture(pixels, size, size, size)
  tex.format = T.RedFormat
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

// Snow knocked out of the impact footprint, lit from behind by the
// breath. Depth testing hides the lee side behind the growing blades.
function groundMist(ctx, billow) {
  const limit = ctx.pipe.touch ? 74 : 146
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  const locations = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
  const drift = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
  geo.setAttribute('place', locations.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('drift', drift.setUsage(T.DynamicDrawUsage))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      billow: { value: billow },
      size: ctx.pipe.size,
      depthMap: ctx.pipe.depth,
      player: ctx.u.player,
    },
    vertexShader: `
      attribute vec4 place,drift;
      varying vec2 q;
      varying vec4 params;
      void main(){
        q=position.xy;
        float c=cos(drift.z),s=sin(drift.z);
        vec4 base=modelViewMatrix*vec4(place.xyz,1.);
        base.xy+=mat2(c,s,-s,c)*q*vec2(1.37,.86)*place.w;
        gl_Position=projectionMatrix*base;
        params=drift;
      }`,
    fragmentShader: `
      uniform highp sampler3D billow;
      uniform sampler2D depthMap;
      uniform vec2 size;
      uniform vec3 player;
      uniform mat4 projectionMatrix;
      varying vec2 q;
      varying vec4 params;
      void main(){
        float r=dot(q,q);
        if(r>1.)discard;
        float age=params.x;
        vec3 v=vec3(q*vec2(.39,.29)-vec2(age*.14,age*.28),params.w+.29*age);
        float density=texture(billow,v).r;
        float curl=texture(billow,v*2.47+.31*density).r;
        float vapor=smoothstep(.29,.68,density+.41*curl-r*.61);
        vec2 uv=gl_FragCoord.xy/size;
        float z=10.8/max(.001,180.-179.94*texture2D(depthMap,uv).r);
        float cover=smoothstep(-.08,.41,z-1./gl_FragCoord.w);
        vec4 hero=viewMatrix*vec4(player,1.);
        if(hero.z<-.1 && abs(z+hero.z)<1.5){
          vec2 d=(uv*2.-1.)*(-hero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          cover*=.09+.91*smoothstep(.23,.81,length((d-hero.xy)*vec2(1.,.55)));
        }
        vec3 snow=mix(vec3(.17,.34,.66),vec3(.86,1.1,1.42),.67*density+.26*curl+.14*q.y);
        gl_FragColor=vec4(snow,params.y*cover*vapor*(1.-r));
      }`,
  })
  const mesh = exhibit(ctx, 'Ice dragon · windblown powder', geo, mat)
  mesh.renderOrder = 1
  return {
    reset() {
      mesh.visible = false
      geo.instanceCount = 0
    },
    shed(p, r, age, opacity, angle, seed) {
      if (opacity < 0.002 || geo.instanceCount >= limit) return
      const i = geo.instanceCount++
      locations.setXYZW(i, p.x, p.y, p.z, r)
      drift.setXYZW(i, age, opacity, angle, seed)
      mesh.visible = true
      locations.needsUpdate = drift.needsUpdate = true
    },
    plume(m, d, budget) {
      if (d < -0.51 || d > 1.36) return
      const n = ctx.noise
      for (let j = 0; j < (m.echo ? 13 : 45) * budget && geo.instanceCount < limit; j++) {
        const k = 1800 + 4 * j + 391 * m.i
        const along = n[k] * 1.84 - 0.92
        const age = d + 0.15 - 0.22 * n[k + 1] - (m.sweep || 0) * along * 0.34
        if (age <= 0 || age > 1.15) continue
        const side = j % 2 ? 1 : -1
        const across = (0.38 + 0.32 * n[k + 2] + 0.51 * age) * Math.sqrt(1 - along * along)
        const x = m.w * side * across,
          z = m.h * along
        const X = m.x + m.c * x + m.s * z,
          Z = m.z - m.s * x + m.c * z
        if (X * X + Z * Z > 184) continue
        const life = smooth(0, 0.19, age) * (1 - smooth(0.28, 0.88, age))
        const i = geo.instanceCount++
        locations.setXYZW(
          i,
          X,
          0.14 + age * (0.37 + 2.42 * n[k + 3] ** 2),
          Z,
          (0.41 + age * 1.63 + n[k + 2] * 0.6) * (m.echo ? 0.74 : 1),
        )
        drift.setXYZW(
          i,
          age,
          life * (m.echo ? 0.26 : 0.45),
          side * (0.23 + 0.69 * n[k + 3] - 0.53 * age),
          n[k + 1],
        )
      }
      mesh.visible = geo.instanceCount > 0
      locations.needsUpdate = drift.needsUpdate = true
    },
  }
}

// The leading lip kicks heavy pieces out of the lake. A second, finer
// fall of fragments breaks loose at the height of the retreating crowns.
function fracture(ctx, m, d, budget, hold) {
  if (d < -0.43 || d > hold + 0.88) return
  const n = ctx.noise
  for (let j = 0; j < (m.echo ? 39 : 93) * budget; j++) {
    const k = 504 + 7 * j + m.i * 741
    const along = n[k] * 1.8 - 0.9,
      side = j % 2 ? 1 : -1
    const breaking = j % 3 === 0
    const delay = (m.sweep || 0) * along * (breaking ? 0.19 : 0.39)
    const age = d - delay - (breaking ? hold + 0.075 : 0.014) - 0.136 * n[k + 1]
    if (age < 0 || age > 0.86) continue
    const v = n[k + 2],
      drift = n[k + 3]
    const extent = Math.sqrt(1 - along * along)
    const x = side * (m.w * extent * (0.27 + 0.48 * n[k + 4]) + age * (0.7 + drift * 4.47))
    const z = m.h * along + age * (1.89 * n[k + 5] - 0.92)
    const X = m.x + x * m.c + z * m.s,
      Z = m.z - x * m.s + z * m.c
    if (X * X + Z * Z > 182) continue
    const speed = breaking ? 2.51 * v : 8.93 + 9.1 * v
    const h = breaking ? 0.61 + extent * 2.96 * n[k + 6] : 0.09
    const y = h + age * speed - 16.4 * age * age
    if (y < 0.03) continue
    const life = smooth(0, 0.053, age) * (1 - smooth(0.41, 0.83, age))
    const r = (0.023 + 0.147 * n[k + 6] ** 3) * life * (m.echo ? 0.72 : 1) * (breaking ? 0.78 : 1)
    ctx.gem(
      X,
      y,
      Z,
      r,
      r * (1.2 + 1.54 * drift),
      r * 0.64,
      age * 8.4 + j,
      m.yaw + v * 5,
      age * 6.52 * side + j,
      v > 0.48 ? 0xd6f5ff : 0x6d9adf,
    )
    if (j % 4 === 0) ctx.spark(X, y, Z, r * 3.6, 1, 0.02, 0.58 * life, j + age * 2.11)
  }
}

export function breathJet(ctx) {
  const { pipe, u, spark, noise } = ctx
  const power = { value: 0 },
    heading = { value: new T.Vector2() },
    lift = { value: new T.Vector2() },
    age = { value: 0 },
    exhaust = { value: 0 },
    reach = { value: 0 },
    front = { value: 0 },
    width = { value: 0 }
  const billow = density(pipe.touch ? 32 : 64)
  // Trace only the local volume from the visible face to opaque depth.
  // The box's local axis runs from the jaw socket at 0 to the ice at 1.
  const mat = new T.ShaderMaterial({
    uniforms: {
      power,
      reach,
      front,
      width,
      heading,
      lift,
      age,
      exhaust,
      depthMap: pipe.depth,
      size: pipe.size,
      player: u.player,
      billow: { value: billow },
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: T.BackSide,
    vertexShader: `
      uniform float reach,width;
      varying vec3 eye,point,world;
      void main(){
        vec3 base=modelMatrix[3].xyz;
        vec3 d=cameraPosition-base;
        eye=vec3(dot(d,modelMatrix[0].xyz),dot(d,modelMatrix[1].xyz),dot(d,modelMatrix[2].xyz)/reach);
        point=vec3(position.xy*width,position.z*reach);
        vec4 p=modelMatrix*vec4(position.xy*width,position.z,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D depthMap;
      uniform highp sampler3D billow;
      uniform vec2 size;
      uniform vec3 player;
      uniform float age,reach,front,width,power,exhaust;
      uniform vec2 heading,lift;
      uniform mat4 projectionMatrix;
      varying vec3 eye,point,world;
      void main(){
        vec3 ray=normalize(point-eye+vec3(.000001));
        vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/max(abs(ray),vec3(.000001));
        vec3 a=(vec3(-width,-width,0.)-eye)*inv;
        vec3 b=(vec3(width,width,reach)-eye)*inv;
        vec3 lo=min(a,b),hi=max(a,b);
        float start=max(max(lo.x,lo.y),max(0.,lo.z));
        vec2 uv=gl_FragCoord.xy/size;
        float floorZ=10.8/max(.001,180.-179.94*texture2D(depthMap,uv).r);
        float worldZ=floorZ*length(world-cameraPosition)*gl_FragCoord.w;
        float end=min(min(hi.x,hi.y),min(hi.z,worldZ));
        if(end<=start)discard;
        const int count=${pipe.touch ? 10 : 19};
        float stepSize=(end-start)/float(count);
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec3 p=eye+ray*(start+(.22+.56*jitter)*stepSize);
        float transmission=1.;
        vec3 scatter=vec3(0.);
        for(int i=0;i<count;i++,p+=ray*stepSize){
          float t=clamp(p.z/reach,0.,1.);
          if(t>front+.11) continue;
          // The jaw sets the outgoing tangent. The frost is pulled down
          // onto the mark as a crosswind lifts the ragged upper edge.
          float fall=1.-t;
          vec2 axis=heading*(p.z*fall*fall*fall)+lift*(1.74*t*fall);
          vec2 delta=p.xy-axis;
          float travel=.39*t+.087*t*t;
          float local=age-travel;
          float sizeAt=.184+width*(.29*t+.14*t*t);
          if(dot(delta,delta)>3.58*sizeAt*sizeAt) continue;
          // Staggered rolls of cold air separate, expand and shear. Each
          // sample sees the pressure at the time it left the throat.
          vec3 q=vec3(delta*.26/(.72+.26*sizeAt),-local*1.68);
          float base=texture(billow,q+vec3(.1,.31,-.05*age)).r;
          float eddy=texture(billow,q.yzx*1.46+vec3(.53,-.17*age,base*.58)).r;
          vec2 roll=vec2(base-.5,eddy-.5);
          vec2 v=delta/sizeAt + roll*1.55;
          float r=length(v);
          float streak=texture(billow,vec3(q.xy*4.8+roll*.93,q.z*.53-.46*age)).r;
          float shred=texture(billow,q.zxy*4.37+vec3(.43*streak,roll*.54)).r;
          float gust=.23+.77*smoothstep(-.81,.68,sin(23.*local+4.5*(base-.5))+.61*sin(41.*local));
          float plume=.49*base+.28*eddy+.16*streak+.07*shred;
          float shape=.69+.45*gust+1.59*(plume-.5)+.28*(streak-.5);
          float fog=smoothstep(-.27,.38,shape-r+.38*(shred-.5));
          float frost=smoothstep(.38,.68,plume+.39*(streak-.5)+.17*(shred-.5));
          float edge=1.-smoothstep(front-.21,front+.11,t+.24*(.5-base));
          edge*=smoothstep(exhaust-.073,exhaust+.038,t+.24*(eddy-.5));
          float ds=stepSize*edge*smoothstep(0.,.23,p.z)*(1.-smoothstep(.82,1.,t));
          float density=fog*(.09+1.94*frost)*(.21+.75*gust);
          float opacity=1.-exp(-ds*density*1.09/max(.38,sizeAt));
          // Shadowed pockets sit between the blue side light and the
          // white edges. Emission dies out within the first few metres.
          float rim=smoothstep(.02,.77,r)*(.33+.64*shred);
          float light=clamp(.13+.32*frost+.41*rim+.31*dot(v,lift)+.19*gust,0.,1.);
          vec3 col=mix(vec3(.022,.081,.24),vec3(.36,.69,1.06),light*light);
          float throat=exp(-p.z*.69)*(.18+1.16*gust)*(.34+1.22*streak);
          col+=vec3(.34,.89,1.31)*throat+vec3(.21,.48,.68)*frost*gust;
          scatter+=transmission*opacity*col;
          transmission*=1.-opacity;
          if(transmission<.021)break;
        }
        float coverage=1.-transmission;
        vec3 c=scatter/max(.0001,coverage);
        coverage*=power;
        vec4 hero=viewMatrix*vec4(player,1.);
        if(hero.z<-.1){
          vec2 d=(uv*2.-1.)*(-hero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          coverage*=.13+.87*smoothstep(.18,.89,length((d-hero.xy)*vec2(1.,.56)));
        }
        gl_FragColor=vec4(c,coverage);
      }`,
  })
  mat.addEventListener('dispose', () => billow.dispose())
  const jet = exhibit(ctx, 'Ice dragon · breath', new T.BoxGeometry(2, 2, 1).translate(0, 0, 0.5), mat)
  const mist = groundMist(ctx, billow)
  const inverse = new T.Quaternion()
  const axis = new T.Vector3(0, 0, 1),
    dir = new T.Vector3(),
    puff = new T.Vector3()
  return {
    jet,
    mist,
    freeze(m, d, budget, hold) {
      fracture(ctx, m, d, budget, hold)
      mist.plume(m, d, budget)
    },
    draw(source, target, amount, budget, t, advance, intensity, aim, beat, cutoff) {
      dir.subVectors(target, source)
      const d = Math.max(0.01, dir.length())
      jet.visible = true
      jet.position.copy(source)
      jet.scale.set(1, 1, d)
      jet.quaternion.setFromUnitVectors(axis, dir.normalize())
      inverse.copy(jet.quaternion).invert()
      puff.copy(aim).applyQuaternion(inverse)
      heading.value.set(puff.x, puff.y).clampLength(0, 0.78)
      puff.set(0, 1, 0).applyQuaternion(inverse)
      lift.value.set(puff.x, puff.y)
      age.value = t + 0.317 * beat
      exhaust.value = cutoff
      const burst = 0.5 + 0.5 * Math.sin(22.3 * t + 0.61 * Math.sin(t * 11.2))
      power.value = amount * (0.84 + 0.16 * burst)
      const land = smooth(0.83, 1.17, advance)
      u.light.value.set(target.x, target.z, land * amount * (0.39 + 0.39 * burst), 0)
      reach.value = d
      front.value = advance
      width.value = (2.88 + 0.053 * Math.min(10, d)) * intensity
      // Shredded cold vapour and entrained ice travel down the local axis.
      for (let i = 0; i < 105 * budget; i++) {
        const j = i * 4 + 2001,
          r = noise[j]
        const u = (noise[j + 1] + t * (1.41 + 0.88 * r)) % 1
        const life =
          Math.sin(Math.PI * u) *
          amount *
          (1 - smooth(advance - 0.21, advance, u)) *
          smooth(cutoff - 0.18, cutoff + 0.02, u)
        const a = noise[j + 2] * 6.283 + u * (1.9 + 1.4 * r)
        const radius = (0.14 + width.value * u * u * 0.61) * (0.39 + 0.49 * noise[j + 3])
        const lead = d * u * (1 - u) ** 3,
          rise = 1.74 * u * (1 - u)
        puff
          .set(
            radius * Math.cos(a) + heading.value.x * lead + lift.value.x * rise,
            radius * Math.sin(a) + heading.value.y * lead + lift.value.y * rise,
            d * u,
          )
          .applyQuaternion(jet.quaternion)
          .add(source)
        if (i % 4 === 0) {
          const w = (0.011 + 0.051 * r) * life
          ctx.gem(puff.x, puff.y, puff.z, w, 2.65 * w, w, u * 5, a, i, 0xc5f5ff)
        } else if (i % 2) {
          const size = (0.19 + 1.31 * u) * (0.58 + r) * intensity
          mist.shed(puff, size, u, 0.26 * life, a - u * 2.61, noise[j + 3])
        } else spark(puff.x, puff.y, puff.z, 0.12 + 0.29 * r, 1, 0.047, life * 0.52, a)
      }
    },
  }
}
