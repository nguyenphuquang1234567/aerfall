import * as T from 'three'
import { rng } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { depthGLSL } from './inlay'
import { automaton, quill, lacquer } from './automaton'
import { lastNote, noteIndex } from './keepsake'
const { exp, PI, sin, cos, max } = Math

// Sheets of water curl outwards from the wing stroke. The lower edge is
// clipped by scene depth, the lip broken up by the court's shared curl atlas.
function spray(group, pipe, atlas) {
  const u = {
    zBuffer: pipe.depth,
    pixels: pipe.size,
    dye: { value: atlas },
    time: { value: 0 },
    night: { value: 0 },
    blaze: { value: 0 },
  }
  const geo = new T.PlaneGeometry(1, 1, pipe.touch ? 22 : 46, pipe.touch ? 8 : 17)
  const curtain = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      varying vec2 st; varying float phase;
      uniform float time;
      void main(){
        float x=uv.x*2.-1., y=uv.y;
        float seed=instanceMatrix[3].x+instanceMatrix[3].z*.59;
        float v=sin(13.*x+seed-2.1*time);
        float ridge=.96+.064*v+.051*sin(8.*x+2.3*time+seed)+.029*cos(x*29.+seed);
        float h=(1.-x*x)*y*ridge;
        vec3 p=vec3(x*(1.+.29*y*y)+.23*y*y*sin(seed),h-.04,.26*x*x-.76*y*y+.054*v*y);
        st=uv;phase=seed;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
      fragmentShader: `${depthGLSL}
      varying vec2 st; varying float phase;
      uniform sampler2D dye;
      uniform float time,night,blaze;
      void main(){
        float depth=clearance();
        if(depth<0.) discard;
        vec2 p=st*vec2(1.7,.64)+vec2(.27*phase,-.51*time);
        vec2 curl=texture2D(dye,p*.47).gb-.5;
        float n=texture2D(dye,p+curl*.27).r;
        float ridges=texture2D(dye,p*vec2(3.7,1.7)+curl*.42).r;
        float edge=st.y+.41*(n-.55)+.15*ridges;
        float lace=1.-smoothstep(.004,.032,abs(edge-.88));
        float foam=smoothstep(.67,.92,edge)*smoothstep(.34,.82,ridges)+.44*lace;
        float contact=(1.-smoothstep(.0,.41,depth));
        float alpha=(1.-smoothstep(.93,1.06,edge))*smoothstep(.01,.14,depth);
        alpha*=min(1.,.19+foam*.72+n*.29+contact*.4);
        vec3 water=mix(vec3(.01,.15,.43),vec3(.06,.79,1.3),ridges);
        water=mix(water,mix(vec3(.07,.009,.13),vec3(.64,.08,.41),ridges),night);
        vec3 hot=mix(vec3(.36,.87,1.24),vec3(1.16,.41,.38),night);
        vec3 color=water*(.46+.59*st.y)+hot*(foam+contact*.45);
        color=mix(color,mix(vec3(.29,.067,.139),vec3(2.13,1.29,.56),st.y)+vec3(1.68,.91,.46)*foam,blaze);
        gl_FragColor=vec4(color,alpha);
      }`,
    }),
    32,
  )
  curtain.frustumCulled = false
  curtain.material.forceSinglePass = true
  curtain.renderOrder = 2
  curtain.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(curtain)
  const tmp = new T.Object3D()
  let count
  function sheet(x, z, yaw, w, h, l) {
    if (h < 0.041) return
    tmp.position.set(x, 0.029, z)
    tmp.rotation.set(0, yaw, 0)
    tmp.scale.set(w, h, l)
    tmp.updateMatrix()
    curtain.setMatrixAt(count++, tmp.matrix)
  }
  return (a, f, reduced) => {
    count = 0
    curtain.visible = a?.id === 'swan'
    if (!curtain.visible) return
    const t = a.t,
      e = t - lastNote
    u.time.value = t * (reduced ? 0.49 : 1)
    u.night.value = gate(t, 7.96, 8.8, 14.11, 14.36)
    u.blaze.value = gate(e, -0.02, 0.115, 0.42, 0.97)
    const hall = gate(t, 1.72, 2.31, 2.47, 3.8) + gate(t, 8.1, 8.6, 8.74, 9.69)
    const finale = gate(e, -0.074, 0.113, 0.24, 1.28)
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 0; j < 5; j++) {
        const x = side * (2.91 + 2.27 * j + finale * 1.26),
          z = -9.51 + 0.33 * j * j
        let stroke = 0
        for (let k = 0; k < 6; k++) {
          const d = t - a.beats[k] - j * 0.054
          if (d > -0.2 && d < 0.8) stroke += gate(d, -0.18, 0.066, 0.09, 0.76) * (k < 3 ? 1.22 : 3.17)
        }
        const height =
          (0.51 + 0.49 * sin(1.54 + j * 1.71) ** 2) *
          (hall * 4.68 +
            stroke +
            finale * (6.21 + 1.22 * j) +
            (s(2.24, 3.26, t) - s(13.89, 14.6, t)) * (0.16 + 0.098 * sin(4 * t + j)))
        sheet(
          x * a.c + z * a.s,
          z * a.c - x * a.s,
          a.yaw - side * j * 0.32,
          2.7,
          height,
          1.6 + height * 0.35,
        )
      }
    }
    for (let i = 0; i < 6; i++) {
      const d = t - a.beats[i],
        p = a.spots[noteIndex(i)]
      if (!p || d < -0.05 || d > 0.79) continue
      const k = gate(d, -0.05, 0.067, 0.11, 0.75)
      const r = i < 3 ? 0.59 + 1.69 * s(-0.05, 0.59, d) : 2.06 + 0.85 * s(0, 0.65, d)
      for (let h = -1; h <= 1; h += 2) {
        const x = p.x - f.ox + h * r * p.c,
          z = p.z - f.oz - h * r * p.s
        sheet(x, z, p.yaw - h * 1.57, 1.66 * k + 0.09, k * (i < 3 ? 1.43 : 2.37), 1.48 * k)
      }
    }
    curtain.count = count
    curtain.visible = count > 0
    curtain.instanceMatrix.needsUpdate = true
  }
}

// Each ribbon is evaluated along the same swept curve as its hooked quill.
// The leading position arrives at the floor at the simulation crossing.
function pins(solid, mist, pipe, tips, atlas) {
  const mat = lacquer(),
    u = mat.uniforms
  const needles = new T.InstancedMesh(quill(!pipe.touch), mat, 3)
  needles.frustumCulled = false
  needles.instanceMatrix.setUsage(T.DynamicDrawUsage)
  solid.add(needles)
  const N = pipe.touch ? 29 : 58,
    verts = new Float32Array((N + 1) * 6 * 3),
    coords = [],
    idx = []
  for (let k = 0; k < 3; k++)
    for (let j = 0; j <= N; j++) {
      coords.push(j / N, 0, j / N, 1)
      const i = k * (N + 1) * 2 + 2 * j
      if (j < N) idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    }
  const geo = new T.BufferGeometry(),
    points = new T.BufferAttribute(verts, 3).setUsage(T.DynamicDrawUsage)
  geo.setIndex(idx)
  geo.setAttribute('position', points)
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  const shade = {
    zBuffer: pipe.depth,
    pixels: pipe.size,
    atlas: { value: atlas },
    age: { value: 0 },
    pull: { value: 0 },
    alpha: { value: 0 },
  }
  const silk = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      depthTest: false,
      uniforms: shade,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${depthGLSL}
      varying vec2 st;uniform sampler2D atlas;uniform float age,pull,alpha;
      void main(){
        float z=clearance();if(z<0.)discard;
        float n=texture2D(atlas,vec2(st.x*1.62-age*3.7,st.y*.29)).r;
        float q=abs(st.y*2.-1.);
        float core=exp(-q*9.);
        vec3 base=mix(vec3(.79,.013,.079),vec3(.029,.42,.88),pull);
        vec3 col=base*(.43+1.24*n)+vec3(2.7,1.34,.58)*(core+.34*(1.-smoothstep(.0,.47,z)));
        gl_FragColor=vec4(col,alpha*(1.-smoothstep(.53,.95,q+.48*n))*smoothstep(0.,.14,z)*smoothstep(0.,.38,st.x));
      }`,
    }),
  )
  silk.renderOrder = 4
  silk.frustumCulled = false
  silk.material.forceSinglePass = true
  mist.add(silk)
  const tmp = new T.Object3D(),
    pos = new T.Vector3(),
    tint = new T.Color(),
    aim = new T.Vector3(),
    side = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  function curve(v, w, x, y, z, tip, h, dx, dz, shift) {
    const r = 1 - w,
      arch = 4 * w * r
    const billow = h * (1.51 + shift) * arch
    return v.set(
      tip.x * r + x * w + dx * billow,
      tip.y * r + y * w + arch * (3.86 + shift),
      tip.z * r + z * w - dz * billow,
    )
  }
  return (a, f, camera) => {
    silk.visible = needles.visible = false
    if (a?.id !== 'swan') return
    const t = a.t
    let count = 0
    u.player.value.set(f.x - f.ox, 1, f.z - f.oz)
    u.hour.value = t
    u.eclipse.value = -1
    u.force.value = 0.54
    for (let i = 0; i < a.spots.length; i++) {
      const p = a.spots[i],
        d = t - a.beats[i],
        out = t - a.beats[5 - i]
      if (out > 0.57) continue
      const h = (i === 1 ? -1 : 1) * a.side,
        tip = tips[h > 0 ? 1 : 0]
      const x = p.x - f.ox,
        z = p.z - f.oz,
        y = 0.088 + 0.053 * sin(t * 4 + i)
      const returning = out > -0.62
      const move = returning ? 1 - s(-0.007, 0.58, out) : s(-0.69, 0.016, d)
      const u = returning ? 1 - move : move
      const scale =
        (gate(d, -0.75, -0.54, 0.051, 0.37) * 0.88 +
          0.36 * s(-0.68, -0.24, d) +
          0.41 * gate(out, -0.66, -0.21, 0.01, 0.52)) *
        (1 - s(0.33, 0.57, out))
      curve(pos, move, x, y, z, tip, h, a.c, a.s, 0)
      curve(aim, move - 0.001, x, y, z, tip, h, a.c, a.s, 0)
        .sub(pos)
        .normalize()
      aim
        .lerp(side.set(0.24 * p.c, 0.94, -0.24 * p.s), s(-0.016, 0.31, d) * (1 - s(0, 0.27, out)))
        .normalize()
      tmp.position.copy(pos)
      tmp.quaternion.setFromUnitVectors(up, aim)
      tmp.rotateY(a.yaw + 0.68 * h + sin(t * 2.8 + i) * 0.21)
      tmp.scale.set(0.46 * scale, 3.11 * scale, 0.43 * scale)
      tmp.updateMatrix()
      needles.setMatrixAt(count, tmp.matrix)
      tint.set(d < 0 ? 0xff485b : out > -1.78 ? 0x4affff : 0xffc776).multiplyScalar(1.46)
      needles.setColorAt(count++, tint)
      if (u <= 0.001 || u >= 0.999) continue
      silk.visible = true
      shade.pull.value = returning ? 1 : 0
      shade.age.value = t
      shade.alpha.value = gate(u, 0, 0.14, 0.87, 1)
      side.setFromMatrixColumn(camera.matrixWorld, 0)
      for (let k = 0; k < 3; k++) {
        const len = k === 0 ? 0.57 : 0.81
        for (let m = 0; m <= N; m++) {
          const v = m / N,
            r = max(0, u - (1 - v) * len)
          const shift = k === 0 ? 0 : k === 1 ? 1.09 : -0.88
          curve(pos, returning ? 1 - r : r, x, y, z, tip, h, a.c, a.s, shift * (1 - v))
          const w = (k === 0 ? 0.58 : 0.183) * (0.22 + 0.78 * sin(PI * v)) * s(0, 0.21, r)
          const j = (k * (N + 1) + m) * 6
          pos.addScaledVector(side, -w).toArray(verts, j)
          pos.addScaledVector(side, 2 * w).toArray(verts, j + 3)
        }
      }
      points.needsUpdate = true
    }
    needles.visible = count > 0
    needles.count = count
    needles.instanceMatrix.needsUpdate = true
    if (count) needles.instanceColor.needsUpdate = true
  }
}

export function lake(solid, mist, pipe, atlas) {
  const tips = [new T.Vector3(), new T.Vector3()]
  const swan = automaton(solid, pipe, tips)
  const whitecaps = spray(mist, pipe, atlas),
    pin = pins(solid, mist, pipe, tips, atlas)
  const rand = rng(46173),
    n = pipe.touch ? 49 : 97
  const seed = Float32Array.from({ length: 5 * n }, rand)
  const mat = lacquer(),
    u = mat.uniforms
  const loose = new T.InstancedMesh(quill(false), mat, n)
  loose.name = 'Swan • fall of gold'
  loose.frustumCulled = false
  loose.instanceMatrix.setUsage(T.DynamicDrawUsage)
  solid.add(loose)
  const tmp = new T.Object3D(),
    tint = new T.Color()
  for (let i = 0; i < n; i++)
    loose.setColorAt(i, tint.set(i % 3 === 0 ? 0xffb93f : i % 3 === 1 ? 0xfffaf7 : 0x7ccfff))
  return (a, f, boss, camera, reduced) => {
    const active = a?.id === 'swan'
    if (active) swan(a, f, boss, reduced)
    pin(a, f, camera)
    whitecaps(a, f, reduced)
    if (!active) return
    const t = a.t,
      d = t - lastNote
    u.hour.value = t
    u.eclipse.value = -1
    u.player.value.set(f.x - f.ox, f.cueing ? -100 : 1.04, f.z - f.oz)
    u.force.value = 0.51 * exp(-5 * max(0, d))
    const reverse = gate(t, 7.74, 8.23, 9.33, 10.23)
    const finish = gate(d, -0.12, 0.074, 1.04, 1.94)
    const show = gate(t, 1.63, 2.37, 3.43, 4.89) + finish + reverse
    loose.visible = show > 0.001
    if (!loose.visible) return
    loose.count = d > -0.1 ? n : Math.ceil(0.57 * n)
    for (let i = 0; i < loose.count; i++) {
      const j = i * 5,
        r = seed[j],
        h = i % 2 ? 1 : -1,
        v = seed[j + 1],
        l = seed[j + 2],
        m = seed[j + 3],
        c = seed[j + 4]
      // The two flights are the same ballistic arc played in opposite directions.
      const age =
        d > -0.12
          ? max(0, d + 0.06 - v * 0.18)
          : reverse
            ? max(0, 9.87 - t - 0.41 * v)
            : max(0, t - 1.88 - 0.54 * v)
      const speed = finish ? 1.29 : 1
      const x = h * (2 + 5.7 * m + speed * age * (1.47 + r * 5.12)),
        y = 1.56 + r * 1.5 + age * (7.8 + v * 5.71 - 6.94 * age)
      const z = -6.44 + 1.61 * c + (2.27 + 7.56 * l) * age * speed
      tmp.position.set(a.c * x + a.s * z, y, a.c * z - a.s * x)
      const spin = (reduced ? 0.58 : 1) * age
      tmp.rotation.set(
        PI * (c + spin * l),
        a.yaw + 4.6 * m + spin * 3.5,
        h * (0.71 + r * 0.7 + spin * (m + 1.86)),
      )
      const scale = show * (0.39 + 0.81 * l) * s(-0.31, 0.47, y)
      tmp.scale.set(0.168 * scale, 1.27 * scale, 0.37 * scale)
      tmp.updateMatrix()
      loose.setMatrixAt(i, tmp.matrix)
    }
    loose.instanceMatrix.needsUpdate = true
  }
}
