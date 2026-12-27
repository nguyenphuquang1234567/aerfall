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
  const limit = ctx.pipe.touch ? 46 : 112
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
        float vapor=smoothstep(.16,.67,density+.41*curl-r*.61);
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

export function breathJet(ctx) {
  const { pipe, u, spark, noise } = ctx
  const power = { value: 0 },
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
      play: u.play,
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
      uniform float play,reach,front,width,power;
      uniform mat4 projectionMatrix;
      varying vec3 eye,point,world;
      void main(){
        vec3 ray=normalize(point-eye+vec3(.000001));
        vec3 inv=sign(ray)/max(abs(ray),vec3(.000001));
        vec3 a=(vec3(-width,-width,0.)-eye)*inv;
        vec3 b=(vec3(width,width,reach)-eye)*inv;
        vec3 lo=min(a,b),hi=max(a,b);
        float start=max(max(lo.x,lo.y),max(0.,lo.z));
        vec2 uv=gl_FragCoord.xy/size;
        float floorZ=10.8/max(.001,180.-179.94*texture2D(depthMap,uv).r);
        float worldZ=floorZ*length(world-cameraPosition)*gl_FragCoord.w;
        float end=min(min(hi.x,hi.y),min(hi.z,worldZ));
        if(end<=start)discard;
        const int count=${pipe.touch ? 8 : 15};
        float stepSize=(end-start)/float(count);
        float frost=0.,core=0.,wind=0.;
        vec3 p=eye+ray*(start+.5*stepSize);
        for(int i=0;i<count;i++){
          float t=clamp(p.z/reach,0.,1.);
          float edge=(1.-smoothstep(front-.24,front+.029,t))*(1.-smoothstep(.54,1.,t));
          float sizeAt=.185+width*(.35*t+.36*t*t);
          vec3 q=vec3(p.xy/(.58+.46*sizeAt),p.z*.29-play*2.8);
          float curl=texture(billow,q*.29).r;
          float lobe=texture(billow,vec3(q.xy*.62+curl*.24,q.z*.51-play*.58)).r;
          float strand=texture(billow,vec3(q.xy*1.06+curl*.39,q.z*.25-play*.51)).r;
          vec2 drift=vec2(curl-.5,lobe-.5)*1.13;
          vec2 radial=p.xy/sizeAt+drift;
          float r2=dot(radial,radial);
          float vapor=clamp(.42+2.36*(curl-.5)+1.77*(lobe-.5)+1.38*(strand-.5),.03,1.);
          float ds=stepSize*edge*smoothstep(0.,.28,p.z)/max(.18,sizeAt);
          float plume=exp(-r2*(3.56-2.86*vapor))*vapor;
          frost+=plume*ds*(1.73-.71*t);
          core+=ds*exp(-dot(p.xy,p.xy)/(sizeAt*sizeAt)*6.2)*(.47+.63*vapor)*(1.-.96*t);
          wind+=ds*exp(-r2*.81)*vapor*vapor;
          p+=ray*stepSize;
        }
        float mist=1.-exp(-frost*1.67);
        float heat=1.-exp(-2.05*core);
        vec3 c=mix(vec3(.18,.43,.95),vec3(.22,.66,1.26),mist);
        c+=vec3(1.03,.98,.91)*heat+.13*min(1.,wind);
        float coverage=(1.-exp(-1.97*frost-1.32*core-1.19*wind))*power;
        vec4 hero=viewMatrix*vec4(player,1.);
        if(hero.z<-.1 && abs(floorZ+hero.z)<1.4){
          vec2 d=(uv*2.-1.)*(-hero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          coverage*=.09+.91*smoothstep(.33,.98,length((d-hero.xy)*vec2(1.,.55)));
        }
        gl_FragColor=vec4(c,coverage);
      }`,
  })
  mat.addEventListener('dispose', () => billow.dispose())
  const jet = exhibit(ctx, 'Ice dragon · breath', new T.BoxGeometry(2, 2, 1).translate(0, 0, 0.5), mat)
  const axis = new T.Vector3(0, 0, 1),
    dir = new T.Vector3(),
    puff = new T.Vector3()
  return {
    jet,
    mist: groundMist(ctx, billow),
    draw(source, target, amount, budget, t, advance, intensity) {
      dir.subVectors(target, source)
      const d = Math.max(0.01, dir.length())
      jet.visible = true
      jet.position.copy(source)
      jet.scale.set(1, 1, d)
      jet.quaternion.setFromUnitVectors(axis, dir.normalize())
      power.value = amount
      reach.value = d
      front.value = advance
      width.value = (2.46 + 0.043 * Math.min(9, d)) * intensity * (0.65 + 0.35 * amount)
      // Shredded cold vapour and entrained ice travel down the local axis.
      for (let i = 0; i < 105 * budget; i++) {
        const j = i * 4 + 2001,
          r = noise[j]
        const u = (noise[j + 1] + t * (1.28 + 0.59 * r)) % 1
        const life = Math.sin(Math.PI * u) * amount * (1 - smooth(advance - 0.21, advance, u))
        const a = noise[j + 2] * 6.283 + u * (1.9 + 1.4 * r)
        const radius = (0.14 + width.value * u * u * 0.92) * (0.39 + 0.49 * noise[j + 3])
        puff
          .set(radius * Math.cos(a), radius * Math.sin(a), d * u)
          .applyQuaternion(jet.quaternion)
          .add(source)
        if (i % 4 === 0) {
          const w = (0.01 + 0.034 * r) * life
          ctx.gem(puff.x, puff.y, puff.z, w, 2.65 * w, w, u * 5, a, i, 0xc5f5ff)
        } else spark(puff.x, puff.y, puff.z, (0.28 + 1.21 * u) * (0.5 + r), 0, 0.072, life * 0.052, a + t)
      }
    },
  }
}
