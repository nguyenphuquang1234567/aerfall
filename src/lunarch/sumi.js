import * as T from 'three'
import { clamp, smooth as S } from '../combat.js'

const { min, max, sin, PI } = Math
const V = T.Vector3

// Effects are drawn after the opaque pass. Depth is in metres, including
// when an effect has crossed the camera's near plane.
const surface = /* glsl */ `
uniform sampler2D depthMap, atlas;
uniform vec2 resolution;
varying vec2 st;
float room(){
  float z=texture2D(depthMap,gl_FragCoord.xy/max(resolution,vec2(1.))).r;
  return 10.8/max(.001,180.-179.94*z)-1./max(.0001,gl_FragCoord.w);
}
float line(float d,float width){
  float aa=max(.0001,.62*fwidth(d));
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
void paint(vec3 color,float alpha,float feather){
  float d=room();
  float edge=1.-smoothstep(.0,feather*2.,d);
  gl_FragColor=vec4(clamp(color+vec3(.57,.045,.018)*edge,0.,5.),
    clamp(alpha,0.,1.)*smoothstep(-.002,feather,d));
}
`
const vertex = /* glsl */ `
varying vec2 st;
varying vec3 posVS;
void main(){
 st=uv;
 posVS=(modelViewMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`
export function wash(parent, pipe, atlas, name, order, geo, fragment, uniforms, vert = vertex) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      depthMap: pipe.depth,
      heroView: pipe.heroView || { value: new V() },
      resolution: pipe.size || pipe.resolution,
      atlas: { value: atlas },
      ...uniforms,
    },
    vertexShader: vert,
    fragmentShader: surface + fragment,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.name = name
  mesh.renderOrder = order
  parent.add(mesh)
  return mesh
}

// A dragged brush separates into clumps of hair as it runs dry. The
// longitudinal strata move with the swing, only the wet margin advances.
// The hot stroke ends early, leaving pigment and gaps at the tail.
const brush = /* glsl */ `
uniform float weight, phase;
uniform vec3 heroView;
varying vec3 posVS;
void main(){
  float u=st.x, v=st.y;
  float belly=sin(u*3.14159);
  float q=v+.037*sin(5.6*u-1.2*v)+.028*sin(8.*u+v*3.);
  vec2 grain=texture2D(atlas,vec2(u*1.74-phase,q*.94)).rg-.5;
  vec2 hair=texture2D(atlas,vec2(u*3.3-phase,q*3.4+grain.y*.15)).rg-.5;
  float split=texture2D(atlas,vec2(u*.56-phase,q*6.71)).g-.5;
  float drag=.48*grain.y+.36*hair.y+.16*split;
  float dry=u*u+.44*(1.-weight);
  float ink=q+.095*grain.x+.04*hair.x+(.55+.76*dry)*drag;
  float pool=.25+.12*u-.08*belly;
  float tooth=1.-smoothstep(.78,.88,v+.035*grain.x+.061*drag);
  float print=smoothstep(pool-.04,pool+.06,ink)*tooth;
  float streak=.5+drag+.12*hair.x;
  float seam=abs(q-.54-.08*sin(u*7.21)+drag*.35);
  float refill=smoothstep(.24,.48,u);
  float skip=smoothstep(.388,.55,streak+.045*(1.-dry)+.09*(v-.38)-.22*dry);
  skip*=smoothstep(.008,.084,seam+.069*(1.-refill));
  float body=print*skip;
  float bite=smoothstep(.16,.37,hair.x+.64*grain.x);
  body*=1.-bite*smoothstep(.08,.72,u);
  float fringe=smoothstep(.55,.66,streak)*smoothstep(.015,.16,v)*tooth;
  float mark=v-.735-.057*belly+.022*grain.x;
  float wash=1.-smoothstep(.04,.53,abs(mark));
  float dye=smoothstep(.51,.74,ink+.052*sin(4.*u)+hair.y*.39);
  vec3 black=vec3(.005,.002,.011);
  vec3 oxblood=vec3(.235,.002,.014);
  vec3 vermilion=vec3(.82,.003,.027);
  vec3 c=mix(black,oxblood,smoothstep(.34,.55,ink+.15*hair.y));
  c=mix(c,vermilion,dye*(.78+.22*wash));
  c=mix(c,black,.94*smoothstep(.54,.67,streak)*smoothstep(.08,.71,u));
  float vein=line(mark+.135*belly+.19*drag,.012+.03*belly);
  c=mix(c,vec3(1.37,.055,.029),vein);
  float fleck=smoothstep(.63,.74,streak+.3*grain.x)*tooth;
  float edge=line(mark,.038*(1.-u)+.008);
  float flash=(1.-smoothstep(.03,.63,u+.56*hair.y))*weight;
  float gold=max(fleck*.51,edge*flash);
  c=mix(c,vec3(3.42,2.01,1.13),gold);
  float taper=(1.-smoothstep(.74,1.,u+.13*drag))*smoothstep(0.,.05,u);
  float alpha=max(max(body,fringe),max(fleck*.88,edge*flash));
  vec2 sep=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float overlap=1.-smoothstep(.18,.78,length(sep*vec2(1.,.66)));
  float clear=1.-.81*overlap*smoothstep(-.25,.19,posVS.z-heroView.z);
  paint(c,weight*taper*alpha*clear,.057);
}`

// Nodes are ordered from newest to oldest during evaluation. Use cubic
// Hermite interpolation in seconds, limiting derivatives where a fast
// throw stops or reverses. Sampling never advances the clock.
export function history(capacity = 64) {
  const points = Array.from({ length: capacity }, () => new V())
  const time = new Float64Array(capacity)
  const m0 = new V(),
    m1 = new V()
  let head = 0,
    count = 0,
    cursor = 0
  const idx = (i) => (head + capacity - i) % capacity
  return {
    reset() {
      count = 0
    },
    push(t, point) {
      const delta = t - time[head]
      if (delta < 0 || delta > 0.115 || points[head].distanceToSquared(point) > 81) count = 0
      if (!count || delta > 1e-6) {
        head = (head + 1) % capacity
        count = min(count + 1, capacity)
      }
      points[head].copy(point)
      time[head] = t
      cursor = 0
      return t - time[idx(count - 1)]
    },
    at(t, out) {
      if (!count) return out.set(0, 0, 0)
      if (time[idx(cursor)] < t) cursor = 0
      while (cursor < count - 1 && time[idx(cursor + 1)] > t) cursor++
      const i = idx(cursor)
      if (cursor === count - 1 || t >= time[i]) return out.copy(points[i])
      const j = idx(cursor + 1),
        a = idx(max(0, cursor - 1)),
        b = idx(min(count - 1, cursor + 2))
      const dt = time[i] - time[j]
      const u = clamp((time[i] - t) / max(1e-6, dt))
      const limit = 1.46 * points[i].distanceTo(points[j])
      m0.subVectors(points[j], points[a])
        .multiplyScalar(dt / max(1e-6, time[a] - time[j]))
        .clampLength(0, limit)
      m1.subVectors(points[b], points[i])
        .multiplyScalar(dt / max(1e-6, time[i] - time[b]))
        .clampLength(0, limit)
      return out
        .copy(points[i])
        .lerp(points[j], u * u * (3 - 2 * u))
        .addScaledVector(m0, u * (1 - u) * (1 - u))
        .addScaledVector(m1, u * u * (u - 1))
    },
  }
}

export function grid(n, rows) {
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((n + 1) * (rows + 1) * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const idx = [],
    uv = []
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= rows; j++) {
      uv.push(i / n, j / rows)
      if (i && j) {
        const k = i * (rows + 1) + j
        idx.push(k - rows - 2, k - 1, k, k, k - rows - 1, k - rows - 2)
      }
    }
  }
  geo.setIndex(idx)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('position', pos)
  return { geo, pos }
}

// One continuous sheet per edge. Positions belong to the simulation, UVs
// stay attached to the rails even when a stroke reverses in camera space.
export function strip(group, pipe, atlas, name, shader = brush) {
  const n = pipe.touch ? 44 : 80
  // Split across the width too. One diagonal across a wide, tapering
  // quad produces a sawtooth in the fine brush marks.
  const rows = pipe.touch ? 3 : 6
  const { geo, pos } = grid(n, rows)
  const weight = { value: 0 },
    phase = { value: 0 }
  const mesh = wash(group, pipe, atlas, name, 5, geo, shader, {
    weight,
    phase,
  })
  const dir = new V()
  return {
    mesh,
    n,
    rails(i, center, normal, width) {
      dir.copy(center).addScaledVector(normal, -width * 0.5)
      for (let j = 0; j <= rows; j++) {
        pos.setXYZ(i * (rows + 1) + j, dir.x, dir.y, dir.z)
        dir.addScaledVector(normal, width / rows)
      }
    },
    draw(intensity, scroll) {
      mesh.visible = intensity > 0.006
      if (!mesh.visible) return
      weight.value = intensity
      phase.value = scroll
      pos.needsUpdate = true
    },
  }
}

export function bladeTrail(group, pipe, atlas, side) {
  const path = history(96),
    normals = history(96)
  const stroke = strip(group, pipe, atlas, 'Xích Nguyệt • brush ' + side)
  const head = new V(),
    origin = new V(),
    radial = new V(),
    center = new V(),
    across = new V()
  let last
  function reset() {
    path.reset()
    normals.reset()
    stroke.mesh.visible = false
    last = undefined
  }
  return {
    reset,
    draw(g, blade, intensity, life, width, detached, token) {
      if (last !== token || intensity <= 0.006) reset()
      if (intensity <= 0.006) return
      last = token
      const f = g.field,
        a = g.action,
        id = a?.id
      const j = side ^ (a?.swapFrom ?? g.moon.swapped),
        sign = j ? 1 : -1
      origin.set(f?.ox || 0, f?.oy || 0, f?.oz || 0)
      head.copy(blade.edge).lerp(blade.mesh.position, detached)
      // Physical radius of this swing at sample time. The outer edge travels
      // farther than the heel. Bank it slightly through a level waist cut.
      radial.set(head.x - g.x, head.y - (f?.elevation || 0) - g.loft - 1.17, head.z - g.z)
      radial.y += id === 'a' ? 0.17 : id === 'rise' ? 0.46 : id === 'b' ? -1.07 : -0.49
      radial.normalize()
      const yaw = a?.dir ?? g.yaw
      across.set(sign * Math.cos(yaw), 0.28, -sign * Math.sin(yaw)).normalize()
      if (id === 'r') {
        across.set(-sign * Math.cos(a.stage), 0.26, sign * Math.sin(a.stage)).normalize()
        radial.copy(across)
      } else if (id === 'dive' || g.moon.disc || id === 'pursuit') radial.copy(across)
      else if (blade.free > 0) radial.lerp(across, S(0.02, 0.56, blade.free)).normalize()
      const span = min(life, path.push(g.time, head.add(origin)), normals.push(g.time, radial))
      if (!span) {
        stroke.mesh.visible = false
        return
      }
      const gain = width * S(0.002, 0.055, span)
      const fan = id === 'r' ? 0 : id === 'b' ? 0.39 : 0.12
      for (let i = 0; i <= stroke.n; i++) {
        const u = i / stroke.n,
          t = g.time - span * u
        path.at(t, center).sub(origin)
        normals.at(t, radial).normalize()
        const pressure = max(0, sin(PI * u ** 0.76)) ** 0.78
        center.addScaledVector(radial, fan * gain * pressure)
        stroke.rails(i, center, radial, gain * pressure)
      }
      stroke.draw(intensity, side * 0.41)
    },
  }
}
