import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { smooth as s } from '../combat'
import { atelier, enamel, exhibit } from './enamel'
import { gate } from './actor'
const { sin, cos, exp, max, min, abs, PI } = Math

// The broad pads of both mirrored hands meet on this local +Z plane.
const contact = 0.34

// Sculpt the webbing, knuckles and palm pads as one closed surface. Only
// sample cells near each bone. The scratch volume is released after baking
// the single geometry shared by both hands and all three strikes.
function palm(small) {
  const N = small ? 68 : 102,
    radius = 4,
    step = (2 * radius) / N
  const volume = new MarchingCubes(N, new T.MeshBasicMaterial(), false, false, 48000)
  const field = volume.field
  field.fill(-2)
  volume.isolation = 0
  function stroke(nodes, blend = 0.09, depth = 1) {
    for (let k = 1; k < nodes.length; k++) {
      const [x, y, z, r] = nodes[k - 1],
        [X, Y, Z, R] = nodes[k]
      const dx = X - x,
        dy = Y - y,
        dz = (Z - z) / depth
      const inv = 1 / max(0.0001, dx * dx + dy * dy + dz * dz)
      const margin = max(r, R) + blend + step * 2
      const lo = (v) => max(0, Math.floor((v - margin + radius) / step))
      const hi = (v) => min(N - 1, Math.ceil((v + margin + radius) / step))
      const x0 = lo(min(x, X)),
        x1 = hi(max(x, X)),
        y0 = lo(min(y, Y) - 3),
        y1 = hi(max(y, Y) - 3)
      for (let b = lo(min(z, Z)); b <= hi(max(z, Z)); b++) {
        const w = (b * step - radius - z) / depth
        for (let a = y0; a <= y1; a++) {
          const v = a * step - radius + 3 - y
          let idx = (b * N + a) * N + x0
          for (let j = x0; j <= x1; j++, idx++) {
            const u = j * step - radius - x
            const h = max(0, min(1, (u * dx + v * dy + w * dz) * inv))
            const next =
              r + (R - r) * h - Math.sqrt((u - h * dx) ** 2 + (v - h * dy) ** 2 + (w - h * dz) ** 2)
            const d = max(0, blend - abs(field[idx] - next))
            field[idx] = max(field[idx], next) + (0.25 * d * d) / blend
          }
        }
      }
    }
  }
  // Continuous heel, palm and metacarpals. The back keeps its rounded
  // knuckles while the pads and the extended fingers share a flat face.
  stroke(
    [
      [0, 0.34, -0.76, 0.44],
      [0, 1.06, -0.28, 0.73],
      [0, 1.67, -0.03, 0.82],
      [0, 2.5, -0.04, 1.13],
      [0.04, 2.88, -0.06, 1.19],
    ],
    0.24,
    0.4,
  )
  stroke(
    [
      [-0.23, 1.62, 0.03, 0.54],
      [-0.7, 2.19, 0.05, 0.5],
      [-0.84, 2.93, 0.075, 0.46],
    ],
    0.24,
    0.72,
  )
  stroke(
    [
      [0.32, 1.76, 0.04, 0.56],
      [0.59, 2.23, -0.02, 0.64],
      [0.75, 2.59, 0.05, 0.5],
    ],
    0.25,
    0.74,
  )
  for (const [x, y, len, r, spread] of [
    [-0.97, 3.21, 1.81, 0.252, -0.12],
    [-0.35, 3.52, 2.37, 0.293, -0.05],
    [0.31, 3.66, 2.58, 0.307, 0.01],
    [0.94, 3.51, 2.28, 0.284, 0.07],
  ]) {
    stroke(
      [
        [x * 0.49, 1.92, -0.19, r * 1.34],
        [x * 0.87, 2.93, -0.11, r * 1.47],
        [x, y, 0.055, r * 1.21],
      ],
      0.17,
      0.94,
    )
    stroke(
      [
        [x, y, 0.09, r * 1.12],
        [x + spread * 0.3, y + len * 0.27, contact - 0.74 * r, r * 0.91],
        [x + spread * 0.47, y + len * 0.47, contact - 0.78 * r, r * 0.98],
        [x + spread * 0.62, y + len * 0.62, contact - 0.66 * r, r * 0.82],
        [x + spread * 0.77, y + len * 0.77, contact - 0.68 * r, r * 0.84],
        [x + spread * 0.94, y + len * 0.94, contact - 0.5 * r, r * 0.68],
        [x + spread, y + len, contact - 0.47 * r, r * 0.44],
      ],
      0.056,
    )
  }
  // Thumb lies along the index side, clear of the opposite palm.
  stroke(
    [
      [0.65, 1.99, 0.012, 0.53],
      [1.16, 2.47, 0.059, 0.409],
      [1.48, 3.01, 0.079, 0.36],
      [1.62, 3.52, 0.134, 0.29],
      [1.63, 3.94, 0.18, 0.227],
      [1.6, 4.06, 0.2, 0.135],
    ],
    0.16,
  )
  volume.update()
  const count = volume.count
  const g = new T.BufferGeometry()
  for (const name of ['position', 'normal'])
    g.setAttribute(
      name,
      new T.BufferAttribute(volume.geometry.attributes[name].array.slice(0, count * 3), 3),
    )
  g.scale(radius, radius, radius).translate(0, 3, 0)
  const { position, normal } = g.attributes
  for (let i = 0; i < count; i++) {
    const z = position.getZ(i)
    if (z <= contact) continue
    position.setZ(i, contact)
    const bevel = s(contact, contact + 0.044, z)
    normal.setXYZ(i, normal.getX(i) * (1 - bevel), normal.getY(i) * (1 - bevel), normal.getZ(i) + bevel)
  }
  g.normalizeNormals()
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(count * 3).fill(1), 3))
  g.setAttribute('carve', new T.BufferAttribute(new Float32Array(count * 4), 4))
  volume.geometry.dispose()
  volume.material.dispose()
  return g
}

// A spray of long, broken facets replaces the forearm at the wrist.
function cuff(small) {
  const { grid, finish } = atelier(small)
  for (let i = 0; i < 29; i++) {
    const theta = i * 2.39996,
      r = 0.39 + 0.42 * sin(i * 53) ** 2
    const length = 0.62 + 1.38 * sin(i * 24.1) ** 4
    grid(5, 6, 0xa6edff, 6, (u, a, c, b) => {
      const w = (0.092 + 0.22 * r) * sin(PI * u) ** 0.54
      return [
        cos(theta) * r * (0.64 + u) + w * c,
        1.94 - r * 0.56 - u * length + w * b,
        -0.15 + sin(theta) * r * 0.41 - u * length * 0.97 - 0.52 * u + w * c * 0.51,
      ]
    })
  }
  return finish()
}
const skin = `
  uniform vec4 phase;
  varying vec4 state;
`
const pose = `
  state=phase;
  float squeeze=phase.x;
  float t=smoothstep(3.39,6.37,p.y);
  p.x*=1.+.31*t*(1.-squeeze);
  p.y-=.84*(1.-phase.y);
`
const glass = `
  vec3 F=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1e-8));
  if(dot(v,F)<0.)F=-F;
  vec3 facet=normalize(mix(n,F,band.x>5.?.96:.24)+vec3(1e-7));
  vec3 ref=reflect(-v,facet);
  float thin=1.-clamp(dot(v,facet),.0,1.);
  vec2 facetUV=vec2(model.x+.7*model.z,model.y-.36*model.z);
  vec4 frostA=texture2D(frost,facetUV*.113+.016*flake.gb);
  vec4 frostB=texture2D(frost,facetUV*.273+frostA.gb*.019+.012*ref.xy);
  float grain=frostA.b*.62+.38*frostB.g;
  // Warp a second fracture through the refracted scene. Give the long
  // edges a dark lip beneath a much finer, brilliant silver edge.
  vec2 planes=facetUV+vec2(frostB.g-.5,frostA.g-.5)*.08;
  vec4 fracture=texture2D(frost,mat2(.215,.051,-.084,.149)*planes);
  float hair=pow(max(.0001,1.-fracture.r),9.);
  float join=pow(max(.0001,1.-frostA.r),9.);
  float fine=pow(max(.0001,1.-frostB.r),5.);
  float show=state.y*1.51-.166*model.y+.26*(grain-.58);
  float breaking=state.z*1.64-.73*frostA.b-.31*frostB.g-.2;
  if(show<.0||breaking>.0)discard;
  vec3 crystal=vec3(.62,.92,1.33);
  float sun=smoothstep(-.46,.91,facet.y-.4*facet.x);
  float fillet=exp(-abs(ref.y-.4*ref.x-.33)*13.);
  float reflected=smoothstep(.5,.95,ref.y+.23*ref.z);
  vec3 scene=texture2D(sceneMap,clamp(uv+ref.xy*.032,.002,.998)).rgb;
  float focus=smoothstep(.62,1.,frostB.b+.15*ref.y);
  float top=smoothstep(3.18,6.29,model.y);
  float ice=clamp(.46*sun+.23*grain+.23*top+.17*reflected,0.,1.);
  c=mix(vec3(.003,.018,.081),vec3(.041,.258,.72),ice*ice);
  c+=min(scene,vec3(1.1))*(.16+.13*thin);
  c+=vec3(.058,.21,.48)*(.52*focus+.53*reflected+top*.34);
  c+=crystal*(.84*thin*thin+.36*fillet+.06*focus+.61*spec+.145*top);
  float split=smoothstep(.006,.27,state.z);
  c*=1.-split*.95*smoothstep(.16,.48,join);
  c+=crystal*(.54*join+.31*fine)*(.42+.74*focus+.42*thin+.4*state.w);
  c+=crystal*(exp(-show*16.)+exp(breaking*18.)+split*exp(-abs(frostA.r-.24)*23.));
  float terrace=smoothstep(.59,.84,fracture.b+.13*frostB.g);
  float sliver=pow(max(.0001,1.-abs(ref.y+.21*ref.z-.62*ref.x-.21)),24.);
  c*=vec3(.57,.68,.91)*(.62+.39*fracture.b+.27*top);
  c+=vec3(.014,.087,.21)*terrace*(.37+.54*sun);
  c+=crystal*(.23*sliver+.13*terrace*thin+.092*top);
  c*=1.-.53*exp(-abs(.28-fracture.r)*12.)*(.36+.64*split);
  c+=vec3(.69,.97,1.25)*hair*(.39+.37*thin+.41*split);
  c+=vec3(.66,.93,1.25)*smoothstep(.83,.97,frostB.a)*focus*(.28+thin);
  if(band.x>5.)c*=.62;
  // Fenestrated snow crystal inside the palm, visible through both faces.
  vec2 p=vec2(model.x,model.y-2.62)+.062*ref.xy;
  float rad=length(p);
  float ang=abs(mod(atan(p.x+.00001,p.y)+.523599,1.047198)-.523599);
  vec2 leaf=rad*vec2(sin(ang),cos(ang));
  float stem=leaf.x;
  for(int j=0;j<3;j++){
    float b=float(j);
    vec2 l=leaf-vec2(.0,.27+b*.213);
    vec2 tip=vec2(.19-b*.031,.215);
    stem=min(stem,length(l-tip*clamp(dot(l,tip)/dot(tip,tip),.0,1.)));
  }
  float mark=(1.-smoothstep(.82,1.09,rad))*(exp(-stem*39.)+.29*exp(-stem*9.));
  float glow=exp(-2.67*rad*rad);
  c+=(vec3(.016,.31,.62)*glow+vec3(1.07,1.58,2.1)*(mark+.23*glow*glow*glow))*(.72-.4*state.x);
  // Compressed ice darkens along the seam. Light bursts into the
  // fractures on the backs of the hands, leaving two readable edges.
  float pad = smoothstep(.19,${contact},model.z);
  c*=1.-state.x*(.15+.59*pad)*(1.-split);
  c+=crystal*state.w*(.033+.42*join+.14*hair)*(1.-pad);
`

export function glacierHands(ctx) {
  const { noise, gem, spark, pipe } = ctx
  const hand = palm(pipe.touch),
    shards = cuff(pipe.touch)
  const phase = { value: new T.Vector4() }
  const mat = enamel(ctx, { phase }, skin, pose, glass)
  mat.fragmentShader = 'varying vec4 state;\n' + mat.fragmentShader
  const pair = [-1, 1].map((side) => {
    const handMesh = exhibit(ctx, 'Glacial Clap · palm ' + side, hand, mat)
    const wrist = exhibit(ctx, 'Glacial Clap · wrist ' + side, shards, mat)
    return { side, handMesh, wrist }
  })
  return (a, budget) => {
    for (const part of pair) part.handMesh.visible = part.wrist.visible = false
    if (a?.id !== 'maw') return
    for (const m of a.spots) {
      const d = a.t - m.time,
        age = a.t - m.start
      if (d > 0.96 || m.i < a.clearedBeats) continue
      const build = s(0, m.i ? 0.46 : 0.81, age)
      // Cock back, align, accelerate through the last frame, then hold
      // the entire contact face still before the rebound breaks it apart.
      const travel = max(0, min(1, 1 + d / 0.286))
      const drive = travel * travel * (1.36 - 0.36 * travel)
      const squeeze = s(-0.52, -0.146, d)
      const decay = s(0.096, m.i === 2 ? 0.39 : 0.23, d)
      const hit = gate(d, -0.021, 0, 0.032, 0.17)
      const wind = gate(d, -0.73, -0.405, -0.29, -0.165)
      const size = 0.92 + 0.067 * m.i
      const gap = (m.w + 0.52 * wind) * (1 - drive) + size * (contact + 0.52 * decay) * drive
      if (decay < 1 && age > 0.006) ctx.u.palms.value.set(m.x, m.z, m.c * gap, m.s * gap)
      // Orient the mirrored palms around the *locked player*, never the
      // caster. Freeze the plane of contact through the 96 ms hold.
      for (const { side, handMesh, wrist } of pair) {
        if (decay < 1 && age > 0.006) {
          phase.value.set(squeeze, build, decay, hit)
          const turn = PI * 0.5 - 0.61 * (1 - squeeze) + 0.06 * (1 - build) - 0.12 * wind
          handMesh.visible = wrist.visible = true
          handMesh.rotation.set(
            0.09 * (1 - build),
            m.yaw - side * turn,
            side * 0.042 * (1 - squeeze),
            'YXZ',
          )
          handMesh.position.set(
            m.x + side * m.c * gap,
            0.03 + 0.22 * build - 0.21 * drive,
            m.z - side * m.s * gap,
          )
          handMesh.scale.set(side * size, size, size)
          wrist.position.copy(handMesh.position)
          wrist.quaternion.copy(handMesh.quaternion)
          wrist.scale.copy(handMesh.scale)
        }
        const frost = (1 - decay) * build
        if (frost) {
          const x = m.x + side * m.c * gap,
            z = m.z - side * m.s * gap
          spark(x, 2.7 * size, z, 1.74, 2, 0, frost * 0.083)
          for (let j = 0; j < 42 * budget; j++) {
            const k = j * 5 + 403
            const u = (noise[k] + age * 0.84) % 1
            const along = (noise[k + 1] - 0.5) * m.h * 1.63
            const dist = side * (gap + u * noise[k + 2] * 1.91)
            const X = m.x + m.c * dist + m.s * along,
              Z = m.z - m.s * dist + m.c * along
            spark(X, 0.16 + 0.78 * u, Z, 0.72 + u * 1.14, 0, 0.07, 0.072 * frost * sin(PI * u), j + u)
            if (j % 2)
              spark(
                X,
                0.3 + u * 4.27,
                Z,
                0.083 + 0.24 * noise[k + 4],
                1,
                0,
                0.63 * frost * sin(PI * u),
                age + j,
              )
            else {
              const radius = (0.019 + noise[k + 4] * 0.082) * frost * sin(PI * u)
              const h = 0.18 + 2.59 * noise[k + 2] * (1 - u)
              gem(
                X,
                h,
                Z,
                radius,
                radius * (1.3 + noise[k] * 2.4),
                radius * 0.57,
                u * 3,
                j,
                age + j,
                0x87d2ff,
              )
            }
          }
        }
        if (d < 0 || d > 0.94) continue
        // A fan of thin splinters shoots out of the closing seam ahead
        // of the heavier chunks. Each follows its own ballistic arc.
        if (d < 0.36) {
          const burst = 1 - s(0.081, 0.36, d)
          for (let j = 0; j < 33 * budget; j++) {
            const k = 4710 + 5 * j + (side + 1) * 157
            const fan = (noise[k] - 0.34) * 1.52
            const r = (0.24 + 1 - exp(-7.4 * d)) * (0.78 + 3.26 * noise[k + 1])
            const across = side * r * cos(fan)
            const along = (noise[k + 2] - 0.5) * (3.81 + r)
            const x = m.x + across * m.c + along * m.s
            const y = size * (1.36 + noise[k + 3] * 3.83) + r * sin(fan) - 9 * d * d
            const z = m.z - across * m.s + along * m.c
            const width = burst * (0.009 + 0.035 * noise[k + 4])
            const length = width * (4 + 12 * noise[k + 1]) * (1 - s(0.04, 0.25, d) * 0.82)
            if (y > 0)
              gem(
                x,
                y,
                z,
                width,
                length,
                width,
                0,
                m.yaw,
                side * (fan - PI / 2),
                j % 3 ? 0xc7f8ff : 0x579dea,
              )
          }
        }
        // Chips tear from the fingers and scatter normal to the seam.
        for (let j = 0; j < 99 * budget; j++) {
          const k = 2038 + 8 * j + (side + 1) * 419
          const r = noise[k],
            q = noise[k + 1],
            air = d - 0.053 - 0.14 * r
          const later = max(0, air)
          const along = (q - 0.5) * m.h * (1.55 + later * 1.45)
          const dist = side * (0.06 + noise[k + 2] * (0.67 + 5.41 * (1 - exp(-4 * later))))
          const X = m.x + dist * m.c + along * m.s,
            Z = m.z - dist * m.s + along * m.c
          const Y = 0.42 + noise[k + 3] * 5.44 + later * (noise[k + 4] * 4.82 - 1) - 11.7 * later * later
          if (Y < 0) continue
          if (j % 16 === 0) spark(X, Y, Z, 0.77, 1, 0, hit * 0.14, r + 1.44)
          if (air <= 0) continue
          const w = (0.051 + 0.276 * noise[k + 5] ** 3) * gate(air, 0, 0.05, 0.32, 0.79)
          gem(
            X,
            Y,
            Z,
            w,
            w * (1.29 + 2.46 * r),
            w * 0.78,
            air * 8 + j,
            q * 7,
            air * 16 + j,
            j % 4 === 0 ? 0xd6faff : j % 3 ? 0x418ae1 : 0x23479c,
          )
          if (j % 3 === 0)
            spark(X, Y, Z, 0.71 + later * 1.9, 0, 0, 0.16 * gate(air, 0, 0.08, 0.19, 0.68), r * 6)
        }
      }
    }
  }
}
