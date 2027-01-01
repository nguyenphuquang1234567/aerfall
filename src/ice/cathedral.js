import * as T from 'three'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { rim } from '../rift/duel'
import { clipLane, ridgeCells } from './polarSpan'
import { icePhase } from './rime'
import { enamel, exhibit } from './enamel'
import { cathedralStone, greatsword, shelf, lancet } from './tracery'
import { advance, traverse, elevation, stepTimes, plunge, collapse } from './ascent'
const { sin, cos, PI, abs, exp, sqrt, max, min } = Math

const stone = `
  float birth=smoothstep(2.37,3.69,play);
  float ruin=smoothstep(14.03,15.35,play);
  float grain=cloud(tex*.84)+.63*flake.b;
  float crest=(birth-ruin)*36.-5.12-model.y+grain*2.38-.17*abs(model.x);
  float retreat=smoothstep(4.72,5.6,play);
  if(crest<0. || model.z+retreat*15.3>21.+grain && band.y>.5)discard;
  float filigree=exp(-abs(crest)*2.12);
  float trace=pow(max(.0001,1.-flake.r),5.);
  float gleam=exp(-abs(length((model.xy-vec2(0.,15.48))*vec2(1.,.76))-(play-3.13)*12.)*1.3);
  vec3 pearl=vec3(.61,.79,1.29);
  vec3 moon=vec3(.19,.33,.88);
  float glass=cloud(model.xy*.38+vec2(0.,-play*.12));
  if(band.x>2.5){
    vec3 pane=albedo*(.33+.73*glass+.34*flake.g);
    c=pane+moon*(.26*strand+.41*trace+.39*pow(max(.0,sin(tex.y*2.1+tex.x*.67)),8.));
    c+=pearl*sq(fres)*.34;
  }else if(band.x>.5){
    c=albedo*(.54+.34*light+.43*strand)+pearl*(fres*.64+1.58*spec+.27*trace);
    if(band.x>1.5)c+=pearl*(.57+1.05*gleam);
  }else{
    c=c*.68+moon*(.22*sheen+.13*flake.g+.19*fres);
  }
  c+=pearl*(.31*gleam+filigree*2.86);
  float depthLight=smoothstep(13.,35.,z);
  c=mix(c,vec3(.19,.22,.57),.18*depthLight);
  float shadow=smoothstep(9.91,10.81,play)*(1.-smoothstep(11.94,13.71,play));
  c*=.83-.57*retreat;
  c*=.69+.31*smoothstep(.5,8.,abs(model.x)+abs(model.y-7.)*.24);
  c+=vec3(.14,.18,.39)*(.62+.44*grain)*(1.-smoothstep(-.1,6.,model.y));
  c*=1.-.82*shadow;
  c+=vec3(.037,.054,.127)*shadow;
  c+=moon*(.17*glass+.034)*depthLight*(1.-shadow);
`
const steel = `
  // Ice strikes from the quillons to the point, then unmakes itself
  // from the lake up. The small afterimage reuses this exact silhouette.
  float draw=abs(model.y-8.5)+.76*abs(model.x);
  float line=10.*smoothstep(10.48,11.04,play)-draw+.47*flake.b;
  if(play<15. && (line<0.||model.y+2.*flake.g<16.*smoothstep(14.1,14.52,play)))discard;
  float flank=pow(max(.0001,1.-flake.r),4.)+.17*strand;
  float fire=exp(-abs(line)*1.62)+exp(-abs(play-11.86)*13.);
  vec3 pearl=vec3(.54,.84,1.19);
  if(band.x<.5){
    c=c*.74+vec3(.037,.18,.59)*(.54+flake.b)+pearl*(.47*flank+.53*fres);
  }else{
    c=albedo*(.55+.54*light+.37*strand)+pearl*(fres+.34*sheen+.27*flank);
    if(band.x>1.5)c+=pearl*.43;
  }
  if(band.x<.5)c*=.47+.29*smoothstep(.7,2.51,abs(model.x));
  c+=pearl*(fire*1.46+exp(-abs(model.y-8.54)*1.62)*.22);
  c*=.61-.27*smoothstep(12.,12.87,play)*(1.-smoothstep(14.,14.32,play));
`
const glass = `
  vec3 vein=vec3(.43,.79,1.22);
  float etched=pow(max(.0001,1.-flake.r),4.);
  if(band.x<1.5)c=mix(c,albedo*(.75+.64*key)+vein*fres,.55);
  c+=vein*(.25*etched+.37*fres+.18*strand);
  c*=.69;
  if(band.y>1.5){
    vec3 facet=texture2D(sceneMap,clamp(uv+R.xz*.018,.001,.999)).rgb;
    float feather=smoothstep(.42,.9,length(model.xz));
    c=mix(c,vec3(.077,.134,.44)+facet*.27+.28*albedo*key,.74-.28*feather);
    c+=vein*(.21*strand+.41*etched+.58*feather*fres+(band.x==2.?.68:0.));
  }
`

// A translucent mantle caught in the slipstream. Four folds share each
// sample of the flight curve. Rebuild them from time so scrubbing, hit stop
// and variable frame rates never produce a straight line across a gap.
function mantle(ctx) {
  const { pipe } = ctx
  const n = pipe.touch ? 30 : 56
  const layers = pipe.touch ? 2 : 4
  const count = layers * (n + 1) * 2
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  positions.setUsage(T.DynamicDrawUsage)
  const coords = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const indices = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < layers; j++) {
      const l = (i * layers + j) * 2
      coords.setXYZ(l, i / n, 0, j)
      coords.setXYZ(l + 1, i / n, 1, j)
      const r = l + 2 * layers
      if (i < n) indices.push(l, l + 1, r, r, l + 1, r + 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('fold', coords)
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: { ...ctx.u, size: pipe.size, depthMap: pipe.depth, wind: { value: 0 } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 fold;
      varying vec3 q;
      void main(){
        q=fold;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float play,wind;
      uniform sampler2D depthMap,frost;
      uniform vec2 size;
      varying vec3 q;
      void main(){
        float d=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94);
        float z=1./max(.00001,gl_FragCoord.w);
        float occlusion=smoothstep(-.08,.34,d-z);
        vec2 p=vec2(q.x*.91-play*.23,q.y*.49+q.z*.21);
        vec4 branch=texture2D(frost,p*.63);
        float wave=sin(18.*q.x+5.*q.z-4.*play)+.54*sin(q.x*27.+play*6.1+q.z);
        float u=q.y-.49-.081*wave-.194*branch.g+.104;
        float v=abs(u);
        vec4 thin=texture2D(frost,vec2(p.x*.44,p.y+wave*.07+branch.b*.08));
        float fleck=pow(max(.0,1.-thin.r),3.);
        float braid=exp(-v*23.)+.37*exp(-abs(u+.14)*47.)+.52*exp(-abs(u-.09)*59.);
        float fog=exp(-v*v*39.)*(.12+.48*thin.b+.25*fleck);
        float seam=braid*(.14+branch.b*branch.b+.12*fleck);
        float envelope=smoothstep(0.,.12,q.x)*(1.-smoothstep(.19,1.,q.x+thin.g*.21));
        vec3 colour=mix(vec3(.19,.31,.93),vec3(.66,.91,1.36),clamp(1.19*seam+.52*branch.g,0.,1.));
        gl_FragColor=vec4(colour,wind*occlusion*envelope*(fog+seam));
      }`,
  })
  material.forceSinglePass = true
  const cloth = exhibit(ctx, 'Rime · windborne frost', geometry, material)
  return (a, t, budget) => {
    cloth.visible = false
    if (a?.id !== 'ballet') return
    const wind =
      gate(t, 0.56, 0.91, 1.32, 1.72) * 0.44 +
      gate(t, 1.8, 2.31, 2.62, 3.56) * 0.69 +
      gate(t, 4.23, 4.88, 10.23, 11.18) +
      gate(t, 11.39, 11.87, 11.92, 12.32) * 0.87 +
      gate(t, 14.04, 14.49, 14.62, 15.02) * 0.73
    if (wind < 0.01) return
    cloth.visible = true
    material.uniforms.wind.value = wind * (budget < 0.4 ? 0.59 : 0.83)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        when = t - 0.82 * u
      const x = traverse(when),
        y = elevation(when),
        z = advance(when)
      const vx = traverse(when + 0.066) - traverse(when - 0.066)
      const vy = elevation(when + 0.066) - elevation(when - 0.066)
      const norm = 1 / sqrt(0.036 + vx * vx + vy * vy)
      for (let j = 0; j < layers; j++) {
        const angle = when * 5.61 + 2.39 * j + u * 4.5
        const radial = (0.18 + u * 0.41) * sin(angle) + 0.078 * sin(angle * 2.34)
        const width = 0.19 + (u + 0.36) * (0.23 + 0.053 * j)
        for (let k = 0; k < 2; k++) {
          const r = radial + width * (2 * k - 1)
          const across = x - vy * norm * r
          const forward = z - 0.24 - (0.19 + 0.47 * u) * cos(angle) + 0.13 * r
          const height = y + 0.84 - 0.65 * u * u + vx * norm * r + 0.14 * cos(angle * 1.81)
          positions.setXYZ(
            (i * layers + j) * 2 + k,
            a.x + across * a.c + forward * a.s,
            height,
            a.z - across * a.s + forward * a.c,
          )
        }
      }
    }
    positions.needsUpdate = true
  }
}

export function cathedral(ctx, kit) {
  const cloak = mantle(ctx)
  const { pipe, noise, spark, gem, boss, shatter, wake } = ctx
  const small = pipe.touch
  const church = exhibit(ctx, 'Rime · high choir', cathedralStone(small), enamel(ctx, {}, '', '', stone))
  const sword = exhibit(ctx, 'Rime · judgment', greatsword(small), enamel(ctx, {}, '', '', steel))
  const platforms = exhibit(
    ctx,
    'Rime · stepping stones',
    shelf(small),
    enamel(ctx, {}, '', '', glass),
    3,
  )
  const walls = exhibit(ctx, 'Rime · windows', lancet(small), enamel(ctx, {}, '', '', glass), 48)
  const middle = boss.root.getObjectByName('mixamorigRightHandMiddle1')
  const palm = new T.Vector3()
  const tmp = new T.Object3D()
  function place(mesh, x, y, z, yaw, w, h, d) {
    tmp.position.set(x, y, z)
    tmp.rotation.set(0, yaw, 0)
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    mesh.setMatrixAt(mesh.count++, tmp.matrix)
  }
  function submit(mesh) {
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
  }

  function flight(a, t, budget) {
    const light = gate(t, 0.31, 0.72, 14.47, 15.27)
    if (!light) return
    for (let j = 0; j < stepTimes.length; j++) {
      const time = stepTimes[j],
        age = t - time
      if (age < -0.62 || age > 0.93) continue
      const u = traverse(time),
        v = advance(time)
      const x = a.x + u * a.c + v * a.s,
        z = a.z - u * a.s + v * a.c,
        y = elevation(time)
      const w = gate(age, -0.55, -0.04, 0.12, 0.51)
      const drop = s(0.13, 0.68, age)
      if (w > 0.003)
        place(
          platforms,
          x,
          y - 0.031 - 0.83 * drop,
          z,
          a.yaw + j * 2.14,
          w * (j ? 1.19 : 1.43),
          w * 0.94,
          w * (j ? 1 : 1.28),
        )
      spark(x, y - 0.09, z, 1.52, 2, 0.08, w * 0.11)
      spark(x, y, z, 1.91, 1, 0.03, exp(-abs(age) * 13) * 0.29, j)
      // Crystal flakes coalesce under the boot, then shear off.
      for (let k = 0; k < 57 * budget; k++) {
        const i = k * 5 + j * 129
        const b = noise[i] * 6.283
        const q = age - noise[i + 1] * 0.15
        const d = 0.41 + 0.54 * noise[i + 2] + min(1.62, abs(q) * (1.62 + noise[i + 3]))
        const X = x + d * cos(b),
          Z = z + d * sin(b) * 0.87
        const Y = y - 0.057 + noise[i + 1] * 0.14 + q * noise[i + 2] * 1.31 - 3.85 * q * q
        const r = (0.02 + 0.066 * noise[i + 4] ** 3) * gate(q, -0.58, -0.23, 0.07, 0.66)
        if (k % 3) gem(X, Y, Z, r, r * 1.99, r * 0.75, 2.11 * q, b, 3.91 * q, k % 2 ? 0xbfdfff : 0x4386ed)
        else spark(X, Y, Z, 0.46 + d * 0.28, 0, 0.1, r * 1.96, b)
      }
    }
    // Analytic history keeps the wake attached at variable frame rates.
    for (let k = 0; k < 264 * budget; k++) {
      const i = k * 6
      const b = (noise[i] + t * 0.98) % 1,
        age = 0.77 * b,
        when = t - age
      const width = 0.19 + 0.72 * b
      const wind = 6.28 * noise[i + 1] + when * 3.24
      const u = traverse(when) + width * sin(wind),
        v = advance(when) - 0.14 + width * cos(wind)
      const x = a.x + u * a.c + v * a.s,
        z = a.z - u * a.s + v * a.c
      const y = elevation(when) + 0.32 + noise[i + 2] * 0.52 - 0.96 * b * b + 0.17 * cos(wind)
      const fade = sin(b * PI) * light
      if (k % 4 === 0) spark(x, y, z, 0.39 + 0.43 * b, 0, 0.03, fade * 0.047, wind)
      else if (k % 3)
        spark(
          x,
          y,
          z,
          0.062 + noise[i + 4] ** 3 * 0.29,
          1,
          0.1,
          fade * (0.13 + 0.56 * noise[i + 3]),
          wind,
        )
      else {
        const r = (0.01 + 0.033 * noise[i + 3]) * fade
        gem(x, y, z, r, r * (1 + noise[i + 5] * 2), r * 0.54, wind, when, k, 0x96dfff)
      }
    }
  }

  // Flanking crystals answer the first lift. At heel contact the centre
  // rises behind her, then clears before the first aisle is telegraphed.
  function apse(a, t) {
    if (t < 0.39 || t > 4.58) return
    const sideAge = t - 0.39
    for (let side = -1; side <= 1; side += 2) {
      const u = sideAge - (side > 0 ? 0.184 : 0)
      const life = icePhase(u, 0, 0.31, 1.83, 2.54)
      if (life < 0.001) continue
      const x = a.x + side * 1.81 * a.c + 0.59 * a.s
      const z = a.z - side * 1.81 * a.s + 0.59 * a.c
      kit.rime(x, z, 2.36, a.yaw + (side > 0 ? PI : 0), 0.581, life, exp(-u * 9), 7)
      if (u < 0.96) shatter(x, 0.07, z, u, 0.56, 0, side > 0 ? 807 : 17, true)
    }
    const rise = icePhase(t, 1.58, 2.09, 3.6, 4.52)
    if (rise < 0.001) return
    const x = a.x - 2.14 * a.s,
      z = a.z - 2.14 * a.c
    const height = 3.99 + 5.59 * s(1.78, 2.63, t)
    kit.rime(x, z, height, a.yaw, 0.5, rise, exp(-abs(t - 1.72) * 6), 8)
    const bank = icePhase(t, 1.95, 2.42, 3.54, 4.11)
    for (let j = -3; j <= 3; j++) {
      const along = j * 1.31,
        forward = 1.74 - 0.079 * j * j
      const h = 0.78 + 0.91 * noise[802 + j]
      kit.rime(
        x + along * a.c + forward * a.s,
        z - along * a.s + forward * a.c,
        h,
        a.yaw + (j > 0 ? PI : 0) + 0.19 * j,
        noise[927 + j],
        bank,
        0.11,
      )
    }
    if (t < 2.79) shatter(x, 0.12, z, t - 1.62, 2.13, 0, 2583, true)
    if (t > 3.56) shatter(x, 1.28, z, t - 3.56, 1.47, 0, 3256, true)
  }

  function procession(m, age, budget) {
    // Fit the glass to the chord of the lake at the actual strike.
    const axis = m.center + (m.half + 0.31) * m.side
    const reach = sqrt(max(0.01, rim * rim - axis * axis))
    const span = small ? 1.95 : 1.33
    const count = Math.ceil((reach * 2) / span)
    // Keep the crystal roots outside the arches. Sample independently
    // of the column spacing, which is wider than the foot of a fan.
    const width = min(0.81, m.w - 0.27)
    const ridgeAxis = axis + (width + 0.04) * m.side
    const halfLength = sqrt(max(0, rim * rim - ridgeAxis * ridgeAxis))
    if (width > 0 && halfLength > 0) {
      const sections = Math.ceil((2 * halfLength) / (small ? 1.04 : 0.807))
      const step = (2 * halfLength) / sections
      for (let j = 0; j < sections; j++) {
        const l = (j + 0.5) * step - halfLength
        const key = 691 + j * 13 + m.i * 213 + m.side * 49
        const u = age - 0.021 * noise[key] - 0.003 * abs(l)
        const life = icePhase(u, 0, 0.089, 0.228, 0.566)
        const crest = 0.52 + 0.48 * cos(0.986 * l + 2.1 * m.side)
        const h = (1.48 + 0.56 * crest + 0.9 * noise[key + 1] ** 2) * (m.i === 6 ? 1.21 : 1)
        kit.ridge(
          ridgeAxis * m.c + l * m.s,
          -ridgeAxis * m.s + l * m.c,
          m.yaw + (m.side > 0 ? PI : 0),
          step,
          h,
          noise[key + 2],
          life,
          min(1, life) * exp(-max(0, u) * 9),
        )
      }
    }
    for (let j = 0; j < count; j++) {
      const along = reach * ((2 * (j + 0.5)) / count - 1)
      const x = axis * m.c + along * m.s,
        z = -axis * m.s + along * m.c
      const i = (j + 8) * 23 + m.i * 109
      const q = age - 0.061 * noise[i]
      const launch = s(-0.079, 0.061, q)
      const sink = s(0.143, 0.486, q)
      const scale = launch * (1 - sink)
      if (scale > 0.001) {
        const h = (0.81 + 0.41 * noise[i + 2]) * (m.i === 6 ? 1.34 : 1)
        place(
          walls,
          x,
          -0.11 - 2.86 * h * sink,
          z,
          m.yaw + (m.side < 0 ? PI : 0),
          1,
          h * launch,
          (reach * 2) / (count * 1.23),
        )
        spark(x, 0.54, z, 1.33, 2, 0.01, 0.069 * scale)
      }
      for (let k = 1; k < 15 * budget; k++) {
        if (k % 3 === 0) continue
        const l = i + 87 * k
        const u = q - 0.06 * noise[l + 1]
        if (u < 0) continue
        const d = (noise[l + 2] * 2.56 + 0.61) * m.side
        const X = x + m.c * d + m.s * (noise[l + 3] - 0.5) * 1.63
        const Z = z - m.s * d + m.c * (noise[l + 3] - 0.5) * 1.63
        if (X * X + Z * Z > rim * rim) continue
        if (k % 3 === 1) {
          const w = (0.03 + noise[l + 7] * 0.073) * (1 - s(0.24, 0.65, u))
          gem(
            X,
            0.16 + (2.9 + 5.4 * noise[l + 5]) * u - 10.3 * u * u,
            Z,
            w,
            w * 1.87,
            w * 0.56,
            u * 4.5,
            i,
            u * 7.4,
            0xcceaff,
          )
        } else spark(X, 0.37 + u, Z, 0.51 + 0.59 * u, 0, 0, 0.065 * (1 - s(0.08, 0.62, u)), l)
      }
    }
  }

  const swordSpan = { start: 0, end: 0 }
  function fracture(m, age, budget) {
    if (!clipLane(m, 0, swordSpan)) return
    const steps = ridgeCells(swordSpan, small)
    const stride = (swordSpan.end - swordSpan.start) / steps
    for (let j = 0; j <= steps; j++) {
      const along = swordSpan.start + j * stride
      const x = m.x + m.s * along,
        z = m.z + m.c * along
      const q = age - abs(along) * 0.009
      const i = 2971 + 71 * j + 19 * m.axis
      const fall = s(0.186, 0.72, q)
      const life = icePhase(q, -0.059, 0.073, 0.19, 0.69)
      const height = 2.09 + 1.03 * noise[i] ** 2 + 1.46 * exp(-0.48 * abs(along))
      kit.ridge(x, z, m.yaw + (along < 0 ? PI : 0), stride, height, noise[i + 21], life, exp(-abs(q) * 9))
      const h = height * gate(q, -0.059, 0.073, 0.19, 0.69)
      spark(x, 0.16, z, 1.26, 0, 0.02, 0.13 * gate(q, -0.1, 0.07, 0.14, 0.68), i)
      spark(x, 0.69 * h, z, 0.48, 1, 0.13, 0.11 * h, i + q)
      if (q > 0 && q < 0.68)
        for (let k = 0; k < 8 * budget; k++) {
          const w = (0.021 + 0.067 * noise[i + 5 + k]) * (1 - fall)
          const d = (noise[i + 28 + k] - 0.5) * (2 * m.w + q * 3.8)
          const l = (noise[i + 36 + k] - 0.5) * stride
          gem(
            x + d * m.c + l * m.s,
            0.11 + (2 + 7 * noise[i + 44 + k]) * q - 11 * q * q,
            z - d * m.s + l * m.c,
            w,
            w * 2.3,
            w * 0.58,
            i + q * 7 + k,
            m.yaw,
            11 * q + k,
            0xdafaff,
          )
        }
    }
  }

  function judgment(a, t, f, budget, m) {
    const age = t - plunge
    const drop = s(11.52, plunge, t)
    const X = m.x,
      Z = m.z
    const height = 2.69 + 0.45 * s(10.57, 11.57, t) - 3.64 * drop ** 1.71
    sword.visible = t > 10.47 && t < 14.54
    if (!sword.visible) return
    sword.position.set(X, height, Z)
    sword.rotation.y = a.yaw - 0.44 + 0.57 * s(10.47, 11.61, t)
    sword.scale.setScalar(0.745)
    const charge = gate(t, 10.47, 11.33, 11.76, 12.28)
    wake(X, 0.24, Z, charge * 0.64 + 0.19)
    spark(X, height + 6.45, Z, 3.83, 2, 0.13, charge * 0.13)
    spark(X, height + 6.45, Z, 2.73, 1, 0.09, charge * 0.34, 1.04)
    if (age < 0.31)
      for (let j = 0; j < 273 * budget; j++) {
        const i = 6 * j
        const u = (noise[i] + t * 1.09) % 1
        const r = (1 - u) ** 1.66 * (0.71 + noise[i + 1] * 3.83)
        const theta = noise[i + 2] * 2 * PI + u * 1.58
        const y = height + 8.23 * noise[i + 3] + 0.21 + (1 - u) * (1.34 + 3.12 * drop)
        const x = X + r * cos(theta),
          z = Z + r * sin(theta)
        const w = charge * sin(u * PI)
        if (j % 4 === 0)
          gem(
            x,
            y,
            z,
            0.047 * w,
            (0.29 + drop * 0.73) * w,
            0.028 * w,
            0.28 * cos(theta),
            theta,
            0.27 * sin(theta),
            0xd3f2ff,
          )
        else spark(x, y, z, 0.112 + 0.39 * noise[i + 4], 1, 0.06, w * 0.62, theta)
      }
    shatter(X, 0.04, Z, age, 3.11, 0, 731, true)
    shatter(X, 0.04, Z, t - 13.01, 1.86, 0, 1318, true)
    shatter(X, 3.47, Z, t - collapse, 1.91, 0, 436, true)
  }

  return (a, f, budget) => {
    sword.visible = church.visible = platforms.visible = walls.visible = false
    cloak(a, a?.t || 0, budget)
    platforms.count = walls.count = 0
    if (a?.id !== 'ballet') return
    const t = a.t
    apse(a, t)
    church.visible = t > 2.37 && t < 15.36
    const drift = s(4.7, 6.1, t)
    const distance = 17.11 + drift * 6.42
    church.position.set(
      a.x - a.s * distance,
      0.67 + 1.4 * s(2.37, 3.75, t) - 4.1 * s(14.01, 15.3, t),
      a.z - a.c * distance,
    )
    church.rotation.y = a.yaw
    church.scale.setScalar(1.12)
    const reveal = gate(t, 1.83, 2.32, 2.69, 4.65)
    if (reveal > 0) {
      wake(f.ox, elevation(t) + 1.28, f.oz, 0.21 * reveal)
      const crest = s(2.11, 3.64, t)
      const depth = 6 + 9 * crest
      spark(a.x - depth * a.s, 5.73 + 8.2 * crest, a.z - depth * a.c, 8.87, 2, 0.18, reveal * 0.29)
      for (let j = 0; j < 390 * budget; j++) {
        const i = j * 8
        const b = noise[i] * PI * 2
        const d = 1 + crest * (4.31 + noise[i + 1] * 15.12)
        const along = -noise[i + 2] * 12
        const x = a.x + d * sin(b) * a.c + along * a.s,
          z = a.z - d * sin(b) * a.s + along * a.c
        const y = 6.76 + d * cos(b) + t * noise[i + 4]
        const w = reveal * (0.038 + 0.193 * noise[i + 3] ** 3)
        if (j % 3 === 0) gem(x, y, z, w, w * (1.58 + 3 * noise[i + 5]), w * 0.21, b + t, b, -b, 0x9abfff)
        else spark(x, y, z, w * 3.62, 1, 0.14, 0.86 * reveal, b + t)
      }
    }
    // Backlighting is caught by the frost falling from the lower pinnacles.
    const haze = gate(t, 2.41, 3.28, 5.1, 6.4) + 0.42 * gate(t, 13.57, 14.41, 14.86, 15.92)
    if (haze)
      for (let j = 0; j < 153 * budget; j++) {
        const i = 3863 + j * 5
        const v = (noise[i] + t * 0.44) % 1
        const side = (noise[i + 1] - 0.5) * 37.8
        const x = a.x + side * a.c - (9.63 + noise[i + 3] * 7.7) * a.s
        const z = a.z - side * a.s - (9.63 + noise[i + 3] * 7.7) * a.c
        const y = 1.04 + noise[i + 4] * 5.42 - 1.26 * v
        if (j % 3 === 1) spark(x, y, z, 2.71 + v * 3.62, 0, 0.17, 0.16 * haze * sin(PI * v), i)
        else
          spark(x, y + v * 12, z, 0.19 + 0.43 * noise[i + 2], 1, 0.12, haze * sin(PI * v) * 0.96, i + t)
      }
    let blade
    for (const m of a.spots) {
      if (m.i < a.clearedBeats) continue
      const age = t - m.time
      if (m.sword) blade ??= m
      if (age < -0.087 || age > 0.96) continue
      if (m.sword) fracture(m, age, budget)
      else procession(m, age, budget)
    }
    if (blade) judgment(a, t, f, budget, blade)
    flight(a, t, budget)
    shatter(a.x, 0.16, a.z, t - 14.68, 1.16, 0, 2008)
    if (t > 15.08 && t < 16.48) {
      const hand = middle.getWorldPosition(palm).lerp(boss.right, 0.23)
      const x = f.ox + hand.x,
        y = hand.y + 0.082,
        z = f.oz + hand.z
      const life = gate(t, 15.08, 15.49, 15.84, 16.21)
      sword.visible = life > 0.005
      sword.position.set(x, y, z)
      sword.rotation.y = a.yaw + (t - 15.27) * 2.32
      sword.scale.setScalar(0.0234 * life)
      spark(x, y + 0.092, z, 0.29, 2, 0.06, 0.29 * life)
      spark(x, y + 0.17, z, 0.15, 1, 0.16, 0.32 * life, t)
    }
    submit(walls)
    submit(platforms)
  }
}
