import * as T from 'three'
import { layer, haze, exposure } from './inkwake'
import { surface, V, rng } from '../mesh'
import { smooth, clamp } from '../combat'
import { breakingPoint } from './breaking'
import { pulse } from './sweetPose'
const { sin, min, max, PI } = Math

// Straight bevels mark the locked footprint, not the route of her body.
// The second mark only shows the next pair of toe corners.
const tell =
  haze +
  `
 uniform vec4 aim[2],limits[2],skid[2];
 uniform vec2 wear[2];
 uniform vec3 heel;
 void main(){
   float depth=gap();
   if(depth<-.008)discard;
   vec2 shadow=P.xz-heel.xy;
   shadow.x+=.12*heel.z*sin(shadow.y*12.-clock*32.);
   float a=.41*heel.z*exp(-3.*dot(shadow,shadow));
   vec3 col=coal;
   // Broken dry-brush scuffs behind the departing heel. Keep them below
   // the next lock, with a blunt toe and a split, cooling graphite tail.
   for(int j=0;j<2;j++){
     float age=wear[j].x;
     if(age<0.||age>.56)continue;
     vec2 track=skid[j].zw;
     vec2 q=P.xz-skid[j].xy;
     float r=dot(q,track);
     float side=dot(q,vec2(track.y,-track.x));
     if(abs(side)>.62||r<-.45||r>2.1)continue;
     float spd=wear[j].y;
     float u=(r+.41)/max(.01,.47+spd*smoothstep(0.,.135,age));
     float v=side-.12*u;
     float dent=abs(abs(v)-.156);
     float n=noise(vec2(u*.24,v*6.));
     float t=1.-smoothstep(.13,.56,age);
     float taper=smoothstep(.0,.21,u)*(1.-smoothstep(.32,1.,u));
     float gash=1.-smoothstep(.013,.096+(.08*n),dent+(.037-.06*n));
     float ember=(1.-smoothstep(.003,.017,dent))*(1.-smoothstep(.07,.32,age));
     float rough=smoothstep(.32,.74,n);
     vec3 scuff=coal+mix(ox,red,ember)*rough*(.32+ember)*t;
     float opacity=clamp(gash*taper*t*(.43+.5*rough),0.,1.);
     col=mix(col,scuff,opacity);
     a=max(a,opacity);
   }
   for(int i=1;i>=0;i--){
     vec4 b=limits[i];
     if(b.x<=0.)continue;
     vec2 q=P.xz-aim[i].xy;
     float x=dot(q,vec2(aim[i].w,-aim[i].z)),y=dot(q,aim[i].zw);
     float flank=.34+b.y*y-abs(x);
     float toe=b.x-y-.43*abs(x);
     float d=min(min(flank,toe),y-.08);
     float px=max(.012,.7*fwidth(d));
     float edge=1.-smoothstep(.009,.017+px,abs(d));
     float armed=smoothstep(.51,.99,b.z);
     float pin=1.-smoothstep(.019,.034+px,abs(d-.094));
     float body=smoothstep(-px,px,d);
     float bar=1.-smoothstep(.017,.032+px,abs(y-.12-(b.x-.24)*b.z));
     float score=pin*smoothstep(.1,.21,abs(x))*smoothstep(.3,.69,y);
     float alpha=max(edge,max(body*(.21+.09*armed),.56*score));
     if(i==1)alpha=edge*.42*(1.-smoothstep(.04,.22,max(flank,toe)));
     float power=alpha*b.w;
     col=mix(col,mix(ox,red,.14+.27*armed)+edge*(.62*red+.64*milk*armed)+
         score*vec3(.96,.087,.038)+.42*milk*bar*body*armed,clamp(power*5.,0.,1.));
     a=max(a,power);
   }
   if(a<.008)discard;
   gl_FragColor=vec4(col,a*smoothstep(-.008,.018,depth));
 }`
const steel =
  haze +
  `
 varying vec2 brush;
 uniform float power,amount;
 void main(){
   float gapZ=gap();
   if(gapZ<0.)discard;
   float u=brush.x,v=brush.y;
   float grain0=noise(vec2(u*.41-clock*.77,v*3.9));
   float split=noise(vec2(u*.63,v*10.7+.29*grain0));
   float taper=smoothstep(.0,.68,u);
   float bleed=(1.-taper)*.46+(1.-power)*.11;
   float inside=smoothstep(.01,.082,v-bleed+.27*(grain0-.48));
   float nick=1.-smoothstep(.006,.036,abs(v-.79+.051*(grain0-.45)));
   float edge=1.-smoothstep(.018,.058,abs(v-.946));
   float splitInk=1.-smoothstep(.009,.042,abs(v-.46-.16*(split-.5)));
   float hatch=smoothstep(.42,.60,split+.12*sin(59.*v+4.*u));
   float scratch=1.-smoothstep(.003,.016,abs(v-.614+.065*(grain0-.5)));
   float redline=smoothstep(.44,.78,v+grain0*.2)*(.63+.36*split);
   vec3 ink=mix(coal,ox,.51*hatch*grain0);
   ink=mix(ink,vec3(1.72,.008,.048),redline*power);
   ink=mix(ink,coal,splitInk);
   ink+=nick*red*power+edge*milk*(.32+.84*power)*(.62+.5*split)+.74*scratch*red*hatch;
   float mask=inside*smoothstep(.006,.35,u+.14*(split-.5))*amount;
   mask*=1.-.84*(1.-hatch)*(1.-taper)*(1.-edge);
   float cut=1.-smoothstep(.028,.14,gapZ);
   ink+=vec3(.87,.122,.064)*cut*edge;
   if(quiet<.5){
     vec2 uv=gl_FragCoord.xy/max(viewport,vec2(1.));
     vec2 slip=vec2(.004,-.002)*power*(split-.51)*smoothstep(.07,.45,u);
     ink=mix(texture2D(sceneColor,clamp(uv+slip,.001,.999)).rgb,ink,.89+.11*redline);
   }
   gl_FragColor=vec4(min(vec3(4.),ink),mask*smoothstep(.0,.067,gapZ)*(.71+.29*clearSight()));
 }`

// Sample both sockets in world space after IK. Subdivide along the actual
// directions to retain the curvature of a fast arc on a 30 Hz display.
function bladeStroke(root, u, boss) {
  const cap = 30,
    sub = 4,
    span = 6
  const g = new T.BufferGeometry()
  const count = cap * sub * (span + 1)
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(count * 2), 2).setUsage(T.DynamicDrawUsage)
  const indices = []
  for (let j = 1; j < cap * sub; j++)
    for (let k = 1; k <= span; k++) {
      const b = j * (span + 1) + k,
        c = b - span - 1
      indices.push(c - 1, b - 1, c, c, b - 1, b)
    }
  g.setAttribute('position', pos)
  g.setAttribute('uv', uv)
  g.setIndex(indices)
  const amount = { value: 0 },
    power = { value: 0 }
  const strip = layer(root, g, { ...u, amount, power }, steel, 'varying vec2 brush;', 'brush=uv;')
  strip.name = 'Sweet Madness · edge'
  strip.renderOrder = 8
  const history = Array.from({ length: cap }, () => ({ h: new V(), axis: new V(), time: -1 }))
  const base = new V(),
    dir = new V(),
    normal = new V(),
    v = new V()
  let tail = 0,
    n = 0,
    last = -1
  function reset() {
    last = -1
    n = 0
    tail = 0
    strip.visible = false
    g.setDrawRange(0, 0)
  }
  function sample(f, p, t, still) {
    if (!p || t < p.time - 0.173 || t > p.time + 0.249) {
      reset()
      return
    }
    if (p.index === 6 && t < p.time - 0.097) {
      reset()
      return
    }
    const d = t - p.time,
      i = p.index
    if (last !== i) {
      reset()
      last = i
    }
    if (!n || t - history[tail].time > 0.004) {
      tail = (tail + 1) % cap
      n = min(n + 1, cap)
    }
    const s = history[tail]
    s.time = t
    boss.blade.localToWorld(s.h.set(0, 0.078, 0))
    s.axis.subVectors(boss.tip, s.h)
    s.h.x += f.ox
    s.h.z += f.oz
    const end = i === 6
    const life = (end ? 0.21 : 0.117 + i * 0.006) * (still ? 0.71 : 1)
    power.value = end ? 1 : 0.73 + i * 0.043
    amount.value = smooth(-0.151, -0.038, d) * (1 - smooth(end ? 0.084 : 0.057, end ? 0.246 : 0.19, d))
    let rows = 0
    for (let j = 0; j < n - 1; j++) {
      const a = history[(tail - j + cap) % cap],
        b = history[(tail - j - 1 + cap) % cap]
      if (t - a.time > life) break
      normal.crossVectors(a.axis, b.axis).normalize()
      for (let k = 0; k < sub; k++) {
        const h = k / sub
        const u = 1 - (t - a.time + (a.time - b.time) * h) / life
        if (u < 0) break
        base.lerpVectors(a.h, b.h, h)
        dir.lerpVectors(a.axis, b.axis, h).setLength(a.axis.length())
        const width = (end ? 1.03 : 0.53 + 0.036 * i) * (0.24 + 0.76 * u)
        for (let y = 0; y <= span; y++) {
          const f = y / span,
            q = rows * (span + 1) + y
          v.copy(base)
            .addScaledVector(dir, 1 - width * (1 - f))
            .addScaledVector(normal, (end ? 0.152 : 0.124) * sin(f * PI) * u)
          pos.setXYZ(q, v.x, v.y, v.z)
          uv.setXY(q, u, f)
        }
        rows++
      }
    }
    strip.visible = rows > 1 && amount.value > 0.003
    g.setDrawRange(0, max(0, rows - 1) * span * 6)
    pos.needsUpdate = uv.needsUpdate = true
  }
  return { sample, reset }
}

// One batch of tapered chips for scuffed stone, shear lines and steel splinters.
function splinters(root, u, boss) {
  const seed = rng(110619),
    random = Float32Array.from({ length: 144 }, () => seed())
  const g = new T.OctahedronGeometry(1)
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec3 P,view,ink;
    void main(){P=(instanceMatrix*vec4(position,1.)).xyz;view=(modelViewMatrix*vec4(P,1.)).xyz;
      gl_Position=projectionMatrix*vec4(view,1.);ink=instanceColor;}`,
    fragmentShader:
      haze +
      `varying vec3 ink;
    void main(){float z=gap();if(z<0.)discard;
      gl_FragColor=vec4(ink,smoothstep(0.,.045,z)*(.5+.47*clearSight()));}`,
  })
  const grit = new T.InstancedMesh(g, mat, 48)
  grit.name = 'Sweet Madness · filings'
  grit.setColorAt(0, new T.Color())
  grit.instanceColor.setUsage(T.DynamicDrawUsage)
  grit.instanceMatrix.setUsage(T.DynamicDrawUsage)
  grit.frustumCulled = false
  grit.renderOrder = 10
  root.add(grit)
  const o = new T.Object3D(),
    col = new T.Color(),
    axis = new V(0, 1, 0),
    d = new V()
  function shard(x, y, z, dx, dy, dz, w, l, tint) {
    if (l < 0.001 || grit.count >= 48) return
    o.position.set(x, y, z)
    o.quaternion.setFromUnitVectors(axis, d.set(dx, dy, dz).normalize())
    o.scale.set(w, l, w * 0.62)
    o.updateMatrix()
    grit.setColorAt(grit.count, col.setHex(tint).multiplyScalar(tint === 0xffdeb5 ? 2.38 : 1))
    grit.setMatrixAt(grit.count++, o.matrix)
  }
  // Keep the metal filings where the steel left them as she skids away.
  const chips = Array.from({ length: 23 }, () => ({ x: 0, z: 0, at: -1 }))
  let cast,
    spawned = 0
  return (a, still, f) => {
    if (cast !== a || a.t < 5.58) {
      cast = a
      spawned = 0
    }
    grit.count = 0
    for (const p of a.marks) {
      const age = a.t - p.launch,
        end = p.index === 6
      if (age >= 0 && age < 0.329) {
        const k = 1 - smooth(0.097, 0.329, age)
        for (let j = 0; j < (still ? 4 : 9); j++) {
          const x = random[j] * 2 - 1,
            slip = age * (1 + 3 * random[22 + j])
          const y = age * (0.62 + 1.38 * random[42 + j] - 5.73 * age)
          if (y <= 0) continue
          shard(
            p.fromX + x * 0.24 - p.s * slip,
            y,
            p.fromZ - p.c * slip,
            x,
            0.23,
            -0.6,
            0.022 * k,
            0.082 * k,
            j % 3 ? 0x39212c : 0xd8996f,
          )
        }
      }
      if (!still && age > 0.029 && a.t < p.time) {
        const k = smooth(0.02, 0.096, age) * (1 - smooth(-0.063, 0, a.t - p.time))
        const dx = p.x - p.fromX,
          dz = p.z - p.fromZ,
          len = Math.hypot(dx, dz)
        if (len < 0.12) continue
        for (let j = 0; j < (end ? 7 : 4); j++) {
          const x = (j % 2 ? 1 : -1) * (0.16 + 0.17 * random[54 + j]),
            size = k * (0.21 + 0.47 * random[61 + j])
          shard(
            f.ox + p.c * x - (dx * size) / len,
            0.52 + 0.81 * random[86 + j],
            f.oz - p.s * x - (dz * size) / len,
            dx,
            0.08,
            dz,
            0.014,
            size,
            j === 2 ? 0xe34439 : 0x290c1b,
          )
        }
      }
      if (end && a.t >= p.time) {
        const t = a.t - p.time
        if (t < 0.37 && boss.tip.y < 0.1 && Math.hypot(boss.tip.x + f.ox, boss.tip.z + f.oz) < 13.89) {
          const count = Math.floor((still ? 9 : 23) * smooth(0.028, 0.34, t))
          while (spawned < count) {
            const chip = chips[spawned++]
            chip.at = a.t
            chip.x = boss.tip.x + f.ox
            chip.z = boss.tip.z + f.oz
          }
        }
        for (let j = 0; j < spawned; j++) {
          const chip = chips[j],
            h = a.t - chip.at
          const vy = 1.6 + random[j] * 3.26,
            y = 0.046 + h * (vy - 9.2 * h)
          if (y <= 0 || h > 0.5) continue
          const x = -p.slideX * (0.63 + random[j + 56]) + p.c * (random[j + 87] - 0.51) * 4
          const z = -p.slideZ * (0.68 + random[j + 66]) - p.s * (random[j + 87] - 0.51) * 4
          const k = 1 - smooth(0.085, 0.46, h)
          shard(
            chip.x + x * h,
            y,
            chip.z + z * h,
            x,
            vy - 18.4 * h,
            z,
            (j % 3 ? 0.013 : 0.04) * k,
            (0.057 + random[j + 31] * 0.139) * k,
            j % 3 ? 0xffdeb5 : 0x330d26,
          )
        }
      }
      if (!p.landed) continue
      const d = a.t - p.contactAt
      if (d < 0 || d > 0.293) continue
      for (let j = 0; j < (end ? (still ? 9 : 22) : 6); j++) {
        const sign = j % 2 ? 1 : -1,
          r = random[j + 9]
        const speed = 2.8 + random[j + 32] * 5,
          reach = (0.052 + d * speed) * (still ? 0.61 : 1)
        const x = p.c * sign + 0.38 * p.s * r,
          z = -p.s * sign + 0.38 * p.c * r,
          y = (r - 0.45) * 1.42 - 0.3 * sign
        const cut = 1 - smooth(0.01, 0.093 + r * 0.184, d)
        shard(
          p.hitX + x * reach,
          1.03 + y * reach - 5 * d * d,
          p.hitZ + z * reach,
          x,
          y - d,
          z,
          (0.009 + 0.015 * r) * cut,
          (end ? 0.32 : 0.16) * cut * (0.37 + r),
          j % 3 ? 0xee2632 : 0xffdeb5,
        )
      }
    }
    grit.visible = grit.count > 0
    if (grit.visible) {
      grit.instanceMatrix.needsUpdate = true
      grit.instanceColor.needsUpdate = true
    }
  }
}
// One folded nib per stroke, with a black backing, lacquer bevel and a
// hairline of exposed metal. Spatial anchors live in the arena. Roll the
// broad face towards the lens so even a thrust has a readable silhouette.
function accents(root, u, boss) {
  const cap = 44
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(cap * 9 * 3), 3).setUsage(T.DynamicDrawUsage)
  const ink = new T.BufferAttribute(new Float32Array(cap * 9 * 4), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', pos)
  geo.setAttribute('brush', ink)
  const indices = []
  for (let j = 0; j < cap; j++)
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const i = j * 9 + y * 3 + x
        indices.push(i, i + 1, i + 3, i + 3, i + 1, i + 4)
      }
  geo.setIndex(indices)
  const art = layer(
    root,
    geo,
    u,
    haze +
      `
    varying vec4 stroke;
    void main(){
      float depth=gap();
      if(depth<0.)discard;
      float x=stroke.x,y=abs(stroke.y),hot=stroke.z;
      float fleck=noise(vec2(x*.42-clock*.83,.48*stroke.y));
      float foil=1.-smoothstep(.028,.19+hot*.16,y);
      float ink=1.-smoothstep(.38,.78,y+.47*(fleck-.45));
      vec3 rim=mix(4.*ox,red,clamp(.46+fleck*.6,0.,1.));
      vec3 color=mix(coal,rim,ink);
      color=mix(color,vec3(4.,2.38,1.45),foil*hot);
      float a=stroke.w*(1.-smoothstep(.77,1.,y))*smoothstep(.0,.05,depth);
      gl_FragColor=vec4(color,a);
    }`,
    'attribute vec4 brush; varying vec4 stroke;',
    'stroke=brush;',
  )
  art.name = 'Sweet Madness · cut accents'
  art.renderOrder = 11
  const right = new V(),
    up = new V(),
    front = new V(),
    along = new V(),
    across = new V()
  const v = new V(),
    origin = new V(),
    tip = new V(),
    base = new V()
  const rand = rng(41234),
    seed = Float32Array.from({ length: 128 }, () => rand())
  const tilt = [0.12, -0.23, -0.91, 0.074, 0.76, -0.36]
  const level = [1.04, 0.83, 0.79, 0.97, 1.45, 0.78]
  let n = 0
  function pen(angle, shift, length, width, hot, alpha, cant = 0, offset = 0) {
    if (alpha < 0.005 || width < 0.0001 || n >= cap) return
    along.copy(right).multiplyScalar(Math.cos(angle)).addScaledVector(up, sin(angle))
    across.crossVectors(front, along)
    for (let i = 0; i < 3; i++)
      for (let j = -1; j <= 1; j++) {
        const x = i === 0 ? -1 : i === 1 ? -0.23 : 1
        const f = i === 1 ? 1 : 0.012
        v.copy(origin)
          .addScaledVector(along, shift + x * length)
          .addScaledVector(across, offset + j * width * f)
          .addScaledVector(front, cant * x + width * f * (1 - Math.abs(j)) * 0.32)
        const k = n * 9 + i * 3 + j + 1
        pos.setXYZ(k, v.x, v.y, v.z)
        ink.setXYZW(k, x, j, hot, alpha)
      }
    n++
  }
  return (f, a, camera, still) => {
    n = 0
    const t = a.poseTime ?? a.t
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    front.setFromMatrixColumn(camera.matrixWorld, 2)
    // Edge catch runs out from the guard on the two audible grip clicks.
    const end = t > 4.92
    const glint = end ? smooth(5.261, 5.414, t) : smooth(2.024, 2.218, t)
    const strength = glint * (1 - smooth(end ? 5.46 : 2.23, end ? 5.524 : 2.324, t))
    if (strength > 0) {
      boss.blade.localToWorld(base.set(0, 0.082, 0))
      tip.copy(boss.tip)
      origin.lerpVectors(base, tip, 0.08 + 0.864 * glint).addScaledVector(front, 0.042)
      origin.x += f.ox
      origin.z += f.oz
      const size = (still ? 0.56 : 1) * strength
      if (end) {
        // Squeeze inward toward the rising point. The diagonal across
        // its apex catches light for the last instant before the drop.
        const closing = 1 - glint
        for (let j = 0; j < (still ? 4 : 12); j++) {
          const dir = j * 0.52 + 0.08 * seed[j]
          pen(
            dir,
            0.11 + closing * (1.47 + seed[j + 9]),
            (0.091 + closing * 0.49) * size,
            0.031 * size,
            0.72,
            strength,
            0.03,
          )
        }
        pen(0.131, 0, 1.38 * size, 0.052 * size, 1, strength)
        pen(-1.263, 0, 0.513 * size, 0.058 * size, 1, strength)
      } else pen(0.07, 0, 0.38 * size, 0.036 * size, 1, strength)
      pen(1.189, 0, 0.197 * size, 0.034 * size, 1, strength)
      pen(-0.67, 0, 0.114 * size, 0.024 * size, 0.78, strength)
    }
    const p = a.marks[a.fired - 1]
    if (p?.landed && p.index === 6) {
      // Paired fans of torn black slips run along the cut, followed by
      // thinner flecks that drop under gravity, leaving the middle open.
      const age = a.t - p.contactAt
      const side = p.c * right.x - p.s * right.z >= 0 ? 1 : -1
      const size = (still ? 0.51 : 1) * (p.parried ? 0.69 : 1)
      if (age < 0.47) {
        for (let j = 0; j < (still ? 12 : 42); j++) {
          const k = age / (0.23 + 0.24 * seed[j + 37])
          if (k >= 1) continue
          const fade = 1 - smooth(0.17, 1, k)
          const theta = -0.722 * side + (j % 2 ? PI : 0) + (seed[j] - 0.5) * (j % 3 ? 0.8 : 2.06)
          const flight = 1 - (1 - k) ** 3
          const reach = 0.41 + seed[j + 11] * 1.94 + flight * (1.36 + seed[j + 65] * 2.15)
          const w = (j % 3 ? 0.044 : 0.122) * (0.33 + seed[j + 50]) * fade * size
          origin.set(p.hitX, 0.94 - 3.4 * age * age, p.hitZ).addScaledVector(front, 0.21)
          pen(
            theta,
            reach * size,
            (0.15 + seed[j + 16] * 0.58) * size * (1 - 0.67 * flight),
            w,
            j % 4 ? 0.02 : 1,
            fade,
            0.13,
            (seed[j + 14] - 0.5) * 0.8,
          )
        }
      }
    } else if (p?.landed) {
      const age = a.t - p.contactAt
      const life = 0.161,
        z = age / life
      if (z >= 0 && z < 1) {
        const alpha = 1 - smooth(0.23, 0.98, z),
          slash = tilt[p.index] * a.sign
        const size = (still ? 0.57 : 1) * (0.77 + p.index * 0.067)
        const out = 1 - (1 - z) ** 3
        origin.set(p.hitX, level[p.index], p.hitZ).addScaledVector(front, 0.294)
        const cut = size * (0.76 + 0.55 * out)
        pen(slash, 0.09 * cut, cut, 0.104 * size * alpha, 1, alpha, 0.076)
        pen(
          slash + 0.052,
          -0.19 * cut,
          0.66 * cut,
          0.026 * size * alpha,
          0.74,
          alpha,
          -0.031,
          0.082 * size,
        )
        pen(
          slash - 0.06,
          0.21 * cut,
          0.467 * cut,
          0.049 * size * alpha,
          0.17,
          alpha,
          0.174,
          -0.073 * size,
        )
        const shards = still ? 6 : 12
        for (let j = 0; j < shards; j++) {
          const dir = slash + (j % 2 ? PI : 0) + (seed[j] - 0.49) * (j % 4 ? 1.43 : 3.79)
          const len = (0.15 + seed[j + 34] * 0.36) * size
          const at = (0.041 + 0.43 * seed[j + 67] + out * (0.47 + seed[j + 39] * 0.86)) * size
          pen(
            dir,
            at,
            len * (1 - 0.63 * out),
            (0.018 + 0.052 * seed[j + 17]) * size * alpha,
            j % 3 ? 0.11 : 0.93,
            alpha * (0.7 + 0.3 * seed[j + 4]),
            (seed[j + 51] - 0.5) * 0.48,
          )
        }
      }
    }
    art.visible = n > 0
    geo.setDrawRange(0, n * 24)
    if (n) pos.needsUpdate = ink.needsUpdate = true
  }
}

export function sweetFX(stage, fx, pipe, grain, boss, shape) {
  const root = new T.Group()
  root.name = 'Sweet Madness'
  fx.add(root)
  const pair = () => ({ value: [new T.Vector4(), new T.Vector4()] })
  const u = {
    depthMap: pipe.depth,
    sceneColor: pipe.sceneColor,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: grain },
    clock: { value: 0 },
    quiet: { value: 0 },
    aim: pair(),
    limits: pair(),
    skid: pair(),
    wear: { value: [new T.Vector2(), new T.Vector2()] },
    heel: { value: new V() },
  }
  const floor = layer(
    root,
    surface(1, 1, (x, y) => [28 * x - 14, 0.029, 28 * y - 14]),
    u,
    tell,
  )
  floor.name = 'Sweet Madness · warning'
  const stroke = bladeStroke(root, u, boss),
    scatter = splinters(root, u, boss),
    finisher = breakingPoint(root, u, boss),
    cuts = accents(root, u, boss)
  const trace = exposure(stage, shape.skin, shape.rigid, shape.g, grain, 0.193, 0.63)
  trace.group.name = 'Sweet Madness · shutter'
  // Reuse through every interruption and rematch. Only the private batches
  // belong to this effect. The silhouette, depth and grain are shared.
  function dispose() {
    root.removeFromParent()
    for (const mesh of root.children) {
      if (mesh.isInstancedMesh) mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    trace.group.removeFromParent()
    trace.group.material.dispose()
    fx.removeEventListener('removed', dispose)
  }
  fx.addEventListener('removed', dispose)
  const touch = matchMedia('(pointer: coarse)').matches
  let previous,
    last = -1
  return (f, reduced, camera) => {
    const a = f.cast
    root.visible = a?.id === 'heir' && a.t >= 1.65 && a.t < 6.76
    if (!root.visible || a !== previous || a.t < last || a.t - last > 0.16) {
      stroke.reset()
      finisher.reset()
      trace.reset()
    }
    previous = a
    last = a?.t ?? -1
    if (!root.visible) return
    u.clock.value = a.t
    u.quiet.value = +(touch || reduced)
    u.heel.value.set(f.ox, f.oz, reduced ? 0 : pulse(a.t))
    const prev = a.marks[a.fired - 1]
    const first = prev && !prev.resolved && a.t <= prev.until ? a.fired - 1 : a.fired
    for (let j = 0; j < 2; j++) {
      const p = a.marks[first + j],
        b = u.limits.value[j]
      if (!p || p.canceled) {
        b.set(0, 0, 0, 0)
        continue
      }
      u.aim.value[j].set(p.x, p.z, p.s, p.c)
      b.set(p.r, p.flare, clamp(1 + (a.t - p.time) / p.lead), smooth(p.start, p.start + 0.074, a.t))
    }
    let step = a.marks.length - 1
    if (step >= 0 && a.marks[step].launch > a.t) step--
    let sliding = false
    for (let j = 0; j < 2; j++) {
      const p = a.marks[step - j]
      const age = p ? a.t - p.launch : -1
      const wear = u.wear.value[j]
      wear.set(-1, 0)
      if (reduced || !p || age < 0 || age > 0.56) continue
      const x = p.x - p.fromX,
        z = p.z - p.fromZ,
        len = Math.hypot(x, z)
      if (len < 0.15) continue
      u.skid.value[j].set(p.fromX, p.fromZ, x / len, z / len)
      wear.set(age, min(1.89, len * 0.75))
      sliding = true
    }
    floor.visible = !!a.marks[first] || u.heel.value.z > 0.018 || sliding
    const t = a.poseTime ?? a.t
    const p = f.current && t > f.current.time - 0.173 ? f.current : a.marks[a.fired - 1]
    stroke.sample(f, p, t, reduced)
    scatter(a, reduced, f)
    cuts(f, a, camera, reduced)
    finisher.draw(f, a, t, camera, reduced)
    const age = t - (t < 4.3 ? 2.355 : t < 4.9 ? 4.512 : 5.432)
    if (reduced || touch || age < 0 || age > 0.203) trace.reset()
    else trace.update(f, age)
  }
}
