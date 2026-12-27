import * as T from 'three'
import { smooth as s } from '../combat'
import { TAU } from '../mesh'
import { rim } from '../rift/duel'
import { gate } from './actor'
import { atelier, enamel, exhibit } from './enamel'
const { sin, cos, PI, max, min, sqrt, hypot, exp } = Math

// Cut the six pointed compass, two bands of individual runes and the
// forked ice fern once. The mip chain keeps hairlines stable at oblique angles.
function engrave(small) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = small ? 768 : 1536
  const pen = canvas.getContext('2d')
  pen.translate(canvas.width / 2, canvas.height / 2)
  pen.scale(canvas.width / 1024, canvas.height / 1024)
  pen.strokeStyle = pen.fillStyle = '#ffffff'
  pen.lineJoin = 'miter'
  function stroke(width, ...path) {
    pen.beginPath()
    pen.moveTo(path[0], path[1])
    for (let i = 2; i < path.length; i += 2) pen.lineTo(path[i], path[i + 1])
    pen.lineWidth = width
    pen.stroke()
  }
  function edge(r, w) {
    pen.beginPath()
    pen.arc(0, 0, r, 0, TAU)
    pen.lineWidth = w
    pen.stroke()
  }
  for (const [r, w] of [
    [218, 3],
    [249, 4],
    [258, 2],
    [333, 3],
    [373, 5],
    [387, 2],
  ])
    edge(r, w)
  for (let i = 0; i < 6; i++) {
    pen.rotate(PI / 3)
    stroke(9, 0, 0, 0, 183)
    stroke(4, 0, 177, -11, 192, 0, 215, 11, 192, 0, 177)
    for (const side of [-1, 1]) {
      pen.save()
      pen.scale(side, 1)
      stroke(5, 0, 25, 31, 54, 0, 87)
      stroke(4, 0, 40, 19, 55, 0, 72)
      stroke(8, 0, 87, 51, 130)
      stroke(5, 24, 107, 52, 105)
      stroke(5, 24, 107, 24, 137)
      stroke(7, 0, 134, 33, 161)
      stroke(5, 0, 158, 21, 175)
      stroke(4, 0, 260, 20, 293, 0, 316, 26, 352, 0, 400, 93, 355)
      stroke(3, 0, 321, 59, 356, 0, 392, 0, 480, 18, 417, 0, 394)
      stroke(5, 0, 373, 32, 354)
      stroke(3, 0, 386, 133, 291, 171, 297)
      pen.restore()
    }
    stroke(4, 0, 282, 0, 431)
    pen.save()
    pen.rotate(PI / 6)
    stroke(4, 0, 314, -13, 348, 0, 411, 13, 348, 0, 314)
    stroke(3, -47, 384, 0, 369, 47, 384)
    pen.restore()
  }
  for (const [r, n] of [
    [233, 84],
    [353, 102],
  ]) {
    for (let k = 0; k < n; k++) {
      pen.rotate(TAU / n)
      if (r === 353 && k % (n / 6) < 2) continue
      pen.save()
      pen.translate(0, r)
      if (k % 3) pen.scale(-1, 1)
      const w = r === 353 ? 3.5 : 2.7
      stroke(w, -4, -7, -4, 7)
      stroke(w, -4, k % 2 ? 5 : 0, 4, k % 5 ? 0 : 7, 4, -7)
      if (k % 4) stroke(w, -4, k % 3 ? -6 : 1, 3, k % 3 ? -4 : 6)
      pen.restore()
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}

function seal(ctx) {
  const { pipe, boss, spark, gem } = ctx
  const pattern = engrave(pipe.touch)
  const reveal = { value: new T.Vector3() }
  const mat = new T.ShaderMaterial({
    uniforms: { ...ctx.u, pattern: { value: pattern }, reveal, depthMap: pipe.depth, size: pipe.size },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec2 size;
      uniform vec3 reveal;
      uniform float play;
      uniform sampler2D frost,pattern,depthMap;
      varying vec2 coord;
      void main() {
        vec2 p=coord*2.-1.;
        float r=length(p);
        if(r>.995)discard;
        float gap=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94)-1./max(.00001,gl_FragCoord.w);
        if(gap<.0)discard;
        vec4 snow=texture2D(frost,coord*.85);
        float front=reveal.x-r+.14*(snow.g-.5);
        float end=reveal.z*1.58-.67*snow.b-.65*r;
        if(front<0.||end>0.)discard;
        float line=texture2D(pattern,coord).a;
        float shine=texture2D(pattern,coord,2.6).a;
        float core=exp(-r*r*15.);
        float filigree=clamp(line*1.59,.0,1.);
        float pulse=exp(-abs(front)*19.)+exp(-abs(end)*15.)+.51*reveal.y;
        float base=(1.-smoothstep(.69,.79,r))*(.23+.19*snow.r+.14*core);
        vec3 c=vec3(.006,.063,.27)+vec3(.009,.61,1.29)*(.14*core+shine*.67);
        c+=vec3(.37,1.46,2.61)*filigree*(.88+.57*pulse+.25*sin(4.*play-11.*r));
        c+=vec3(.45,.94,1.48)*pulse*(.64*line+.23*base);
        float alpha=clamp(base+line*1.93+.94*shine,.0,1.);
        gl_FragColor=vec4(c,alpha*smoothstep(.0,.14,gap)*smoothstep(.0,.06,front));
      }`,
  })
  mat.forceSinglePass = true
  mat.map = pattern
  const disk = exhibit(ctx, 'Bullet Rain · royal seal', new T.PlaneGeometry(2, 2), mat)
  const point = new T.Vector3()
  return (a, f) => {
    disk.visible = false
    if (a?.id !== 'bloom') return
    const t = a.t,
      grow = s(0.36, 1.36, t),
      melt = s(7.03, 7.75, t)
    if (!grow || melt === 1) return
    let flare = 0
    for (const time of a.beats)
      flare = max(flare, gate(t, time - 0.68, time - 0.46, time - 0.31, time - 0.12))
    const r = 1.61 + 1.72 * grow + 0.17 * flare + 0.57 * gate(t, 6.06, 6.69, 7.06, 7.72)
    const hand = boss.right
    disk.visible = true
    disk.position.set(
      hand.x + f.ox - 0.073 * cos(f.yaw),
      hand.y + 0.58 + 1.03 * grow + 0.21 * melt,
      hand.z + f.oz + 0.073 * sin(f.yaw),
    )
    disk.rotation.set(-1.31, f.yaw, 0.18 + 0.174 * sin(t * 0.96), 'YXZ')
    disk.scale.setScalar(r)
    reveal.value.set(1.21 * grow, flare, melt)
    disk.updateMatrix()
    for (let i = 0; i < 6; i++) {
      const angle = (i * PI) / 3
      point.set(0.849 * sin(angle), 0.849 * cos(angle), 0).applyMatrix4(disk.matrix)
      const size = s(0.57, 0.96, grow) * (1 - melt)
      gem(point.x, point.y, point.z, 0.088 * size, 0.27 * size, 0.074 * size, 0.29, t + i, 0.16, 0x91ecff)
      spark(point.x, point.y, point.z, 0.78, 1, 0.04, size * (0.45 + 0.53 * flare), i + t * 0.16)
    }
    spark(
      disk.position.x,
      disk.position.y,
      disk.position.z,
      0.94,
      2,
      0,
      grow * (1 - melt) * (0.31 + 0.32 * flare),
    )
  }
}

// The point is local y=0. This is also the origin of every instance,
// so the point and the frozen coordinates coincide at ground contact.
function dart(small) {
  const { grid, finish } = atelier(small)
  grid(8, 6, 0x78ccff, 6, (u, a, c, b) => {
    const r = [0, 0.36, 0.79, 1, 0.86, 0.68, 0.59, 0.33, 0.012][Math.round(u * 8)]
    return [r * c, u + 0.032 * b * sin(u * PI), r * b]
  })
  return finish()
}
const bullet = `
  if(z<2.35)discard;
  vec3 face=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1e-8));
  if(dot(face,v)<.0)face=-face;
  vec3 ref=reflect(-v,face);
  float plane=smoothstep(-.19,1.06,face.y-.71*face.x);
  float silver=pow(max(.0001,1.-abs(ref.y-.36*ref.x-.21)),11.);
  float spine=exp(-abs(fract(band.w*6.+.5)-.5)*17.);
  float cap=smoothstep(.62,.98,model.y);
  float crack=pow(max(.0001,1.-flake.r),5.);
  float rim=sq(1.-abs(dot(v,face)));
  c=mix(vec3(.008,.046,.24),vec3(.097,.64,1.31),plane);
  c+=vec3(.68,1.,1.43)*(.51*rim+.65*silver+.32*cap+.55*spine+.25*crack+.56*spec);
  c+=vec3(.33,.79,1.27)*smoothstep(.19,.88,ref.y+.44*ref.z);
  c+=vec3(.65,1.12,1.71)*exp(-model.y*5.);
`

// Fine streamers refract into frost along the axis of each dart.
// Share the launch transform with the solid tip, including in slow motion.
function streamers(ctx, count) {
  const mesh = new T.CylinderGeometry(0.07, 1, 1, 6, 4, true).translate(0, 0.5, 0)
  const flight = new T.InstancedBufferAttribute(new Float32Array(2 * count), 2)
  flight.setUsage(T.DynamicDrawUsage)
  mesh.setAttribute('flight', flight)
  const mat = new T.ShaderMaterial({
    uniforms: { ...ctx.u, depthMap: ctx.pipe.depth, size: ctx.pipe.size },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float play;
      attribute vec2 flight;
      varying vec3 plume;
      varying vec2 contact;
      void main(){
        vec3 p=position;
        float angle=flight.y*56.+play*8.+p.y*9.;
        plume=vec3(uv.x,p.y,flight.y);
        contact=flight;
        p.y=.48+p.y*(1.43+2.3*flight.y);
        p.xz*=1.11;
        p.xz+=vec2(sin(angle),cos(angle))*.28*p.y;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D depthMap,frost;
      uniform vec2 size;
      uniform float play;
      varying vec3 plume;
      varying vec2 contact;
      void main(){
        float gap=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94)-1./max(.00001,gl_FragCoord.w);
        vec2 q=plume.xy*vec2(.17,.29)+vec2(plume.z,plume.z*5.-play*1.21);
        vec4 mist=texture2D(frost,q);
        float fade=pow(max(.0,1.-plume.y),1.46)*smoothstep(.0,.37,gap);
        float alpha=contact.x*fade*(.011+.156*mist.b+.123*mist.g)*smoothstep(2.3,6.,1./max(.0001,gl_FragCoord.w));
        gl_FragColor=vec4(mix(vec3(.19,.64,1.06),vec3(.74,1.07,1.46),mist.b),alpha);
      }`,
  })
  mat.forceSinglePass = true
  return exhibit(ctx, 'Bullet Rain · slipstreams', mesh, mat, count)
}

export function bulletRain(ctx) {
  const { spark, noise, gem, pipe } = ctx
  const cast = seal(ctx)
  // A fading curtain and the next launch can share a frame.
  const cap = 4 * 15 * (pipe.touch ? 3 : 5)
  const darts = exhibit(
    ctx,
    'Bullet Rain · falling spears',
    dart(pipe.touch),
    enamel(ctx, {}, '', '', bullet),
    cap,
  )
  const tails = streamers(ctx, cap)
  const flight = tails.geometry.attributes.flight
  const obj = new T.Object3D(),
    axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  return (a, f, budget) => {
    cast(a, f)
    tails.visible = darts.visible = false
    if (a?.id !== 'bloom') return
    let n = 0
    for (const m of a.spots) {
      const d = a.t - m.time
      if (d < -0.69 || d > 0.73 || m.i < a.clearedBeats) continue
      const last = m.i === 6
      const side = (m.i % 2 ? -1 : 1) * (last && m.yaw !== a.spots.at(-1).yaw ? -1 : 1)
      const rows = last ? 15 : 12
      const cols = pipe.touch ? 3 : 5
      const bearing = a.yaw + side * 1.16
      const windX = sin(bearing),
        windZ = cos(bearing)
      // One cell per tip, jittered within its lane. Vary the descent
      // speeds instead of applying staggered damage behind the warning.
      for (let j = 0; j < rows * cols; j++) {
        const k = (j * 11 + 817 * m.i + (side < 0 ? 1200 : 0)) % 8110
        const q = noise[k + 1],
          strength = noise[k + 2]
        const x = m.w * ((2 * ((j % cols) + 0.13 + 0.74 * noise[k + 3])) / cols - 1)
        const z = m.h * ((2 * (Math.floor(j / cols) + 0.13 + 0.74 * noise[k + 4])) / rows - 1)
        const X = m.x + m.c * x + m.s * z,
          Z = m.z - m.s * x + m.c * z
        if (hypot(X, Z) > rim - 0.04) continue
        const impact = d - (j % 3 === 0 ? 0 : 0.078 * q)
        const speed = (last ? 1.09 : 1) * (6.82 + 23.73 * strength * strength)
        const height = max(0, -impact * speed)
        if (height > 13.4) continue
        const release = s(-0.69, -0.42, d)
        const fade = 1 - s(0.12 + 0.14 * q, 0.45 + 0.21 * q, impact)
        const life = release * fade
        if (life < 0.002) continue
        const lean = 0.38 + 0.41 * noise[k + 5]
        const pitch = windX * lean + 0.15 * (strength - 0.5),
          yaw = windZ * lean + 0.16 * (q - 0.5)
        const len = (j % 7 === 0 ? 1.97 : 0.74 + 0.83 * noise[k + 6]) * (last ? 1.21 : 1)
        const size = len * (0.043 + 0.032 * noise[k + 7])
        const plunge = s(0.0, 0.123, impact)
        const aX = X + pitch * height,
          aZ = Z + yaw * height
        const y = height - 0.24 * len * plunge
        obj.position.set(aX, y, aZ)
        obj.quaternion.setFromUnitVectors(up, axis.set(pitch, 1, yaw).normalize())
        obj.rotateY(q * TAU + 0.71 * height)
        obj.scale.set(size * life, len * life, size * life)
        obj.updateMatrix()
        darts.setMatrixAt(n, obj.matrix)
        tails.setMatrixAt(n, obj.matrix)
        flight.setXY(n++, release * (1 - s(-0.021, 0.047, impact)), q)
        if (impact < 0) {
          if (j % 2 === 0) spark(aX, y + 0.16, aZ, size * 3.24, 1, 0, 0.49 * life, bearing)
          if (j % 3 === 0)
            spark(
              aX + pitch * len,
              y + len,
              aZ + yaw * len,
              0.39 + q * 0.41,
              0,
              0.02,
              0.148 * life,
              bearing,
            )
          continue
        }
        const flash = exp(-impact * 13.6)
        spark(X, 0.15, Z, 0.67 + q * 0.51, 2, 0.01, flash * 0.32)
        if (j % 2 === 0)
          spark(X, 0.23 + impact * 0.91, Z, 0.65 + impact * 2.73, 0, 0.03, 0.23 * fade, 7 * q)
        for (let h = 0; h < 3 * budget; h++) {
          const angle = j * 2.4 + h * 2.05
          const speed = 1.5 + 4.35 * noise[k + 8 + h]
          const Y = impact * (speed - 9 * impact)
          if (Y < 0) continue
          const r = (0.024 + 0.079 * noise[k + h]) * fade
          const u = impact * (1.2 + 2.16 * q)
          const bx = X + u * (sin(angle) - pitch),
            bz = Z + u * (cos(angle) - yaw)
          gem(
            bx,
            Y,
            bz,
            r,
            r * (1.4 + 2.1 * strength),
            r * 0.64,
            impact * 8 + j,
            angle,
            impact * 11 + h,
            j % 3 ? 0x70cfff : 0xbbefff,
          )
          if (h === 0) spark(bx, Y, bz, r * 4.69, 1, 0, fade * 0.62, angle + impact)
        }
      }
    }
    if (n) {
      tails.visible = darts.visible = true
      tails.count = darts.count = n
      tails.instanceMatrix.needsUpdate = darts.instanceMatrix.needsUpdate = flight.needsUpdate = true
    }
  }
}
