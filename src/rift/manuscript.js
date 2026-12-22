import * as T from 'three'
import { surface, rng, TAU } from '../mesh'
import { smooth } from '../combat'
import { widths } from './lastBow'
import { advection } from './lacquer'
const { sin, cos, PI, max, abs, sqrt } = Math

// A seamless bar of handwritten notation. Use the same impression on the
// playable floor, the folded score and the loose leaves of the manuscript.
export function manuscript(touch) {
  const canvas = document.createElement('canvas')
  canvas.width = touch ? 256 : 384
  canvas.height = canvas.width / 3
  const p = canvas.getContext('2d')
  p.scale(canvas.width / 384, canvas.width / 384)
  p.fillStyle = '#000'
  p.fillRect(0, 0, 384, 128)
  function stroke(path, w, c = '#fff') {
    p.strokeStyle = c
    p.lineWidth = w
    p.stroke(new Path2D(path))
  }
  for (let i = 0; i < 5; i++) stroke('M0 ' + (40 + 12 * i) + 'h384', 2.1, '#a2a2a2')
  stroke(
    'M30 73 C12 61 51 46 52 71 C53 93 9 103 11 69 C11 49 52 34 35 14 C18 38 51 96 36 108 Q31 113 25 107',
    4.8,
  )
  stroke('M370 39v51 M378 39v51', 3.5)
  const notes = [2, 3, 5, 6, 4, 1, 2, 0, 3, 5, 6, 7]
  p.fillStyle = '#fff'
  for (let j = 0; j < notes.length; j++) {
    const x = 72 + j * 25,
      y = 88 - 6 * notes[j]
    p.beginPath()
    p.ellipse(x, y, 8, 5, -0.46, 0, TAU)
    p.fill()
    stroke('M' + (x + 6.3) + ' ' + y + 'v-34', 3.5)
    if (j % 2 === 0)
      stroke('M' + (x + 6.3) + ' ' + (y - 31) + 'l25 ' + -6 * (notes[j + 1] - notes[j]), 6.3)
  }
  stroke('M67 92 Q137 115 182 81 M245 98 Q298 94 354 63', 2.5)
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = T.RepeatWrapping
  tex.anisotropy = 4
  return { value: tex }
}

const header = `
  varying vec2 st;
  varying vec3 world;
  varying float z;
  varying vec4 info;
  uniform float time;
`
const vertex =
  header +
  `
  attribute vec4 part;
  void main(){
    vec3 p=position;
    float u=uv.x, v=uv.y;
    info=part;
    #if STYLE==0
      // Split crop: long sheets peel from either side of a struck line.
      float age=part.x;
      float t=clamp((age+.018-.051*u)/.82,.0,1.);
      float curl=(1.-t)*2.35;
      float cut=part.y;
      float stroke=sin(3.14159*pow(max(.0001,t),.55));
      float roll=v*curl-t*1.68;
      float edge=sin(u*43.+cut)*.12+sin(81.*u)*.064;
      p.x=cut*(.03+v*(.93-stroke*.58)+stroke*(.59*sin(roll)+t*.72));
      p.y=stroke*v*(.93+edge+.28*sin(15.*u+cut+t*4.)+.24*cos(roll));
      p.y+=.002;
    #elif STYLE==1
      p.z+=.17*sin(u*4.5+time*4.+part.z)*v+.14*cos(4.4*v+part.z+time*4.);
    #elif STYLE==2
      float height=part.x;
      p.y+=v*.25*sin(u*41.+part.z+time*2.29);
      p.x+=sin(4.1*v+time*2.+part.z)*v*.14;
      p.z+=.19*sin(u*65.+v*5.+part.z+time)*v+.41*v*v;
      p.y*=height;
    #endif
    world=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
    vec4 mv=viewMatrix*vec4(world,1.);
    #if STYLE==3
      mv=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      mv.xy+=position.xy*length(instanceMatrix[0].xyz);
    #endif
    gl_Position=projectionMatrix*mv;
    z=-mv.z;
    st=uv;
  }
`
const fragment =
  header +
  advection +
  `
  uniform sampler2D paper,depthMap;
  uniform mat4 projectionMatrix;
  uniform vec3 heroView;
  uniform vec2 size;
  float rule(float x,float w){return 1.-smoothstep(w,w+max(.001,fwidth(x)),abs(x));}
  void main(){
    vec2 uv=gl_FragCoord.xy/max(size,vec2(1.));
    float floorZ=10.8/max(.001,180.-texture2D(depthMap,uv).r*179.94);
    float gap=floorZ-z;
    #if STYLE==4
      // Clip the illuminated water column to the first opaque surface.
      // Integrate a soft, inclined shaft along the visible segment of the
      // eye ray. The closest-point calculation is in the light's XZ plane.
      vec3 ray=world-cameraPosition;
      float extent=length(ray);
      ray/=max(.001,extent);
      float endT=extent*min(1.,floorZ/max(.001,z));
      vec2 tilt=info.xy;
      vec2 org=cameraPosition.xz-cameraPosition.y*tilt;
      vec2 dr=ray.xz-ray.y*tilt;
      float proj=max(.001,dot(dr,dr));
      float nearT=clamp(-dot(org,dr)/proj,0.,endT);
      vec2 hit=org+nearT*dr;
      float high=cameraPosition.y+nearT*ray.y;
      float r=length(hit)/max(.48,1.56-.047*high);
      float path=min(endT,nearT+1.44)-max(.0,nearT-1.44);
      float shafts=texture2D(cloth,hit*.068+time*.022).r;
      float flick=texture2D(cloth,hit*.33+vec2(time*.031,.0)).a;
      float beam=exp(-1.18*r*r)*(.26+.64*shafts+.21*flick);
      float dust=smoothstep(.58,.94,flick)*exp(-.47*r*r);
      float wash=smoothstep(-.16,.17,high)*(1.-smoothstep(11.,18.,high));
      float alpha=(beam+.11*dust)*.37*path*wash*info.w;
      gl_FragColor=vec4(mix(vec3(.13,.49,.57),vec3(1.,.49,.157),info.z),alpha);
      return;
    #endif
    if(gap<.001)discard;
    vec2 screen=(uv*2.-1.)*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
    float keep=smoothstep(.57,1.48,length(screen*vec2(1.,.71)));
    float a=info.w*smoothstep(.0,.126,gap)*smoothstep(.38,1.12,z);
    if(time>2.24)a*=mix(.071+.929*keep,1.,smoothstep(.16,1.06,z+heroView.z));
    #if STYLE==0 || STYLE==2
      vec3 focus=(viewMatrix*vec4(.0,1.13,.0,1.)).xyz;
      vec2 actor=(uv*2.-1.)*(-focus.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-focus.xy;
      float clear=smoothstep(.62,1.31,length(actor*vec2(.91,.64)));
      a*=mix(.12+.88*clear,1.,smoothstep(.24,.96,z+focus.z));
    #endif
    float u=st.x,v=st.y;
    vec3 c=vec3(0.);
    #if STYLE==0
      float age=info.x;
      vec2 stain=flow(vec2(4.3*u+info.y*.28,.46*v-.47*age),age*.86);
      float tear=stain.x*.46+stain.y*.124+.42*(1.-v)-smoothstep(.052,.79,age);
      float edge=abs(fract(u*12.+.03*stain.x)-.5);
      tear-=.36*smoothstep(.38,.49,edge)*smoothstep(.04,.34,age);
      float note=texture2D(paper,vec2(u*info.z,v)).r;
      float hem=rule(v-.943,.014)+rule(v-.081,.007);
      float tearEdge=1.-smoothstep(.06,.16,tear);
      float flash=1.-smoothstep(.012,.118,age);
      vec3 dye=mix(vec3(.031,.003,.017),vec3(.46,.012,.034),smoothstep(.3,.87,stain.x+v*.43));
      float back=abs(dot(normalize(cross(dFdx(world),dFdy(world))+vec3(1e-5)),vec3(.38,.76,.52)));
      c=dye*(.34+.83*back)+vec3(.76,.42,.135)*(note+.27*hem);
      c+=vec3(1.83,.78,.23)*(tearEdge*(.17+.67*stain.y)+flash*.41);
      c+=vec3(.13,.22,.17)*smoothstep(.65,.95,stain.y);
      a*=.29+.71*smoothstep(1.16,2.91,length(world.xz));
      a*=smoothstep(.0,.11,tear)*smoothstep(0.,.12,v)*(1.-smoothstep(.926,1.,v));
      a*=1.-smoothstep(13.28,13.55,length(world.xz));
    #elif STYLE==1
      float m=texture2D(paper,vec2(u,fract(4.*v))).r;
      float x=min(u,1.-u);
      float y=min(v,1.-v);
      float border=rule(x-.044,.008)+rule(y-.052,.007);
      m*=smoothstep(.021,.083,x);
      vec3 n=normalize(cross(dFdx(world),dFdy(world))+vec3(1e-5));
      vec3 backing=mix(vec3(.064,.139,.189),vec3(1.36,1.02,.505),info.y);
      c=backing*(.56+.44*abs(n.y)+.31*sin(7.*v+time*4.+info.z));
      c=mix(c,info.y>.5?vec3(.21,.043,.028):vec3(.537,1.01,.98),m);
      c+=vec3(.69,.34,.047)*border;
      a*=smoothstep(.0,.042,min(x,y));
    #elif STYLE==2
      vec2 wash=flow(vec2(u*2.75+info.z*.35,v*.46-time*.41),time*.45);
      float crest=wash.x*.79+.29*wash.y+.26*sin(18.85*u+time)-v;
      float foam=smoothstep(.34,.92,v+wash.x*.39)*wash.y;
      float wet=rule(crest-.08,.05);
      if(info.y<1.5)a*=1.-smoothstep(13.05,13.7,length(world.xz));
      c=mix(vec3(.006,.031,.096),vec3(.016,.39,.44),wash.x);
      c+=vec3(.43,1.27,1.24)*(foam+.47*wet);
      a*=smoothstep(.0,.16,crest)*smoothstep(.00,.09,v)*(1.-smoothstep(.89,1.,v));
    #elif STYLE==3
      vec2 q=st*2.-1.;
      float r=length(q);
      float l=1.-smoothstep(.0,1.,r);
      float inner=1.-smoothstep(.0,.79,abs(q.x*q.y)*11.+r*.68);
      c=vec3(1.84,.49,.073)*l+vec3(1.35,1.31,.82)*inner;
      a*=l*(.49*l+inner);
    #endif
    c+=vec3(.11,.37,.43)*(1.-smoothstep(.02,.25,gap));
    gl_FragColor=vec4(clamp(c,vec3(0.),vec3(5.)),clamp(a,0.,1.));
  }
`

export function leaves(effects, pipe, uniforms) {
  const small = pipe.touch
  const pools = [],
    o = new T.Object3D(),
    random = rng(251143)
  const seed = Array.from({ length: 90 }, () => [random(), random(), random(), random()])
  const shared = { ...uniforms, size: pipe.size, depthMap: pipe.depth, heroView: pipe.heroView }
  function pool(title, geo, n, style, order) {
    const part = new T.InstancedBufferAttribute(new Float32Array(4 * n), 4).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('part', part)
    const mesh = new T.InstancedMesh(
      geo,
      new T.ShaderMaterial({
        uniforms: shared,
        defines: { STYLE: style },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        side: style === 4 ? T.BackSide : T.DoubleSide,
        forceSinglePass: true,
        depthTest: false,
        depthWrite: false,
        blending: style >= 3 ? T.AdditiveBlending : T.NormalBlending,
      }),
      n,
    )
    mesh.frustumCulled = false
    mesh.name = 'RiftFX.Bow.' + title
    mesh.renderOrder = order
    mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pools.push(mesh)
    effects.add(mesh)
    return (x, y, z, w, h, d, yaw, pitch, bank, k, q, r, a) => {
      if (a < 0.002 || mesh.count >= n) return
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.rotation.set(pitch, yaw, bank, 'YXZ')
      o.updateMatrix()
      mesh.setMatrixAt(mesh.count, o.matrix)
      part.setXYZW(mesh.count++, k, q, r, a)
    }
  }
  const strip = pool(
    'Reprise',
    surface(small ? 50 : 94, small ? 10 : 20, (u) => [0, 0, u - 0.5]),
    4,
    0,
    4,
  )
  const leaf = pool(
    'Loose parts',
    surface(6, 7, (u, v) => [u - 0.5, v - 0.5, 0]),
    90,
    1,
    6,
  )
  const foam = pool(
    'Breakers',
    surface(small ? 36 : 68, 8, (u, v) => [u - 0.5, v, 0]),
    16,
    2,
    3,
  )
  const beam = pool('Followspot', new T.BoxGeometry(), 1, 4, 2)
  const pin = pool('Baton', new T.PlaneGeometry(1, 1), 2, 3, 7)
  function evaluateAt(a, ilyra, cam, salute) {
    for (const m of pools) m.count = 0
    if (a?.id === 'lastBow') {
      const t = a.t,
        reduced = cam.reduced,
        yaw = a.yaw
      const c = cos(yaw),
        s = sin(yaw)
      const fade = a.release ? 1 - smooth(0.53, 1.09, t - a.release) : 1
      const start = smooth(0.77, 1.53, t) - smooth(2.08, 2.93, t)
      const end = smooth(7.56, 8.42, t) - smooth(8.66, 9.58, t)
      const catchLight = smooth(5.78, 6.77, t) - smooth(7.21, 7.43, t)
      const curtain = smooth(7.55, 8.16, t) - smooth(8.45, 9.26, t)
      const shine = 0.32 * start + 0.72 * catchLight + 0.31 * curtain
      beam(
        0,
        8,
        0,
        18,
        20,
        18,
        0,
        0,
        0,
        0.17 * c - 0.12 * s,
        -0.17 * s - 0.12 * c,
        catchLight,
        fade * shine,
      )
      // Lace of seawater crawling off each rising desk.
      for (let j = -3; j <= 3; j++) {
        const b = j * 0.401,
          y = yaw - b
        const x = -sin(y) * 16.12,
          z = -cos(y) * 16.12
        const l = start + end
        foam(
          x,
          -0.06,
          z,
          7.25,
          1.1 + 0.45 * cos(j * 3.79),
          1.72,
          y,
          0,
          0,
          l * 2 + 0.57,
          2,
          j * 0.8,
          fade * (l * 0.73 + 0.33 * smooth(1, 2, t) * (1 - smooth(7.5, 9.1, t))),
        )
      }
      for (let j = 0; j < 2 && !a.release; j++) {
        const h = ilyra.limbs[j].fan.socket
        const power =
          0.93 * start +
          1.27 * (smooth(5.73, 6.93, t) - smooth(7.26, 7.44, t)) +
          0.52 * (j === 1 ? 1 - smooth(0.0, 0.36, abs(t - 0.85)) : 0)
        const sz = 0.18 + 0.193 * power
        pin(h.x, h.y, h.z, sz, sz, 1, 0, 0, 0, 0, 0, 0, power * (reduced ? 0.34 : 0.85))
      }
      // Loose paper starts exactly at each fan tip. Once released, sweep
      // it behind her so it frames her face without crossing her eyeline.
      for (let i = 0; i < (small ? 14 : 26) && !salute && !a.release; i++) {
        const [q, b, v, k] = seed[i],
          side = i % 2 ? 1 : -1
        const p = ilyra.limbs[i % 2].fan.socket
        const life = t < 3 ? t - 0.882 - q * 0.85 : t - 5.93 - q * 1.12
        const u = smooth(0, 1.41, life)
        const alpha = smooth(0, 0.135, life) - smooth(0.81, 1.42, life)
        const x = side * (1.39 + 5.87 * u + v * 1.34),
          y = 1.86 + sin(u * PI) * (0.39 + 2.72 * b) + u * (k * 5 - 2),
          z = -u * (3 + 6.7 * k)
        const w = 0.165 + 0.29 * v
        leaf(
          p.x + (x * c + z * s - p.x) * u,
          p.y + (y - p.y) * u,
          p.z + (z * c - x * s - p.z) * u,
          w,
          0.13 + 1.08 * w,
          w,
          yaw + k + life * 4,
          life * 2 + v * 6.2,
          side * (0.34 + life * 3),
          0,
          i % 3 === 0 ? 0 : 1,
          q * TAU,
          alpha * 0.78,
        )
      }
      if (salute) {
        // Loose parts drift past the conductor’s hand as the last desk sinks.
        for (let i = 0; i < 18; i++) {
          const [q, b, v, k] = seed[i]
          const life = t - 7.72,
            u = life / (1.33 + b * 0.57)
          const x = (i % 2 ? 1 : -1) * (0.71 + 2.86 * b) + 0.45 * sin(life * 2.67 + k * 6)
          const z = -0.65 + v * 1.12
          const y = (2.44 + 1.74 * q) * (1 - u) + 0.22 * sin(k * 23 + life * 3.21)
          leaf(
            x * c + z * s,
            y,
            z * c - x * s,
            0.24,
            0.31,
            0.24,
            yaw + q * 6 + 2 * u,
            life * 2.31 + v,
            k * 3 + u,
            0,
            i % 3 ? 1 : 0,
            k * 6,
            1 - smooth(0.74, 1, u),
          )
        }
      }
      for (let i = 0; i < 3 && !salute; i++) {
        const age = t - a.beats[i]
        const final = i === 2
        if (age < -0.08 || age > 1.93) continue
        for (let n = final ? 0 : i; n <= (final ? 1 : i); n++) {
          const p = a.spots[n]
          if (!p) continue
          const w = widths[i],
            offset = (p.x - a.x) * p.c - (p.z - a.z) * p.s
          const X = offset * p.c,
            Z = -offset * p.s
          const length = 2 * sqrt(max(0.01, 13.55 ** 2 - max(0, abs(offset) - w) ** 2))
          const opacity = (smooth(-0.056, 0.035, age) - smooth(0.45, 0.82, age)) * (reduced ? 0.56 : 1)
          for (let sign = -1; sign <= 1; sign += 2) {
            strip(
              X,
              0.027,
              Z,
              w,
              final ? 3.31 : 2.16,
              length,
              p.angle,
              0,
              0,
              age,
              sign,
              length / (w * 2.69),
              opacity * 0.93,
            )
            const r = sign * w * (0.67 + 0.39 * smooth(0, 0.46, age))
            foam(
              X + p.c * r,
              -0.03,
              Z - p.s * r,
              length,
              final ? 3.08 : 1.97,
              0.64,
              p.angle - PI / 2,
              0,
              0,
              sin(PI * smooth(-0.07, 0.73, age)),
              sign,
              i + sign,
              opacity,
            )
          }
          const count = small ? 12 : 24
          for (let j = 0; j < count; j++) {
            const [q, b, v, k] = seed[38 + 2 * j + n]
            const u = (age - q * 0.155) / (1.14 + 0.66 * k)
            if (u < 0 || u > 1) continue
            const l = (j + 0.12 + b * 0.76) / count - 0.5
            const x = (v - 0.5) * w * (1.21 + 2.23 * u),
              z = l * (length - 1.8) + 1.67 * u
            const y = 4 * u * (1 - u) * (final ? 5.2 : 2.92) * (0.32 + 0.9 * b)
            const size = (final ? 0.59 : 0.42) * (0.38 + 0.76 * q)
            leaf(
              X + x * p.c + z * p.s,
              y + 0.024,
              Z + z * p.c - x * p.s,
              size,
              size * 1.29,
              size,
              p.angle + u * 6,
              u * 6.4 + v * 2,
              b + u * 7.29,
              0,
              j % 3 === 2 ? 0 : 1,
              k * 6,
              (1 - smooth(0.48, 1, u)) * 0.94 * fade,
            )
          }
        }
      }
    }
    for (const m of pools) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = m.geometry.attributes.part.needsUpdate = true
    }
  }
  function dispose() {
    for (const m of pools) {
      m.removeFromParent()
      m.dispose()
      m.geometry.dispose()
      m.material.dispose()
    }
  }
  return { evaluateAt, dispose }
}
