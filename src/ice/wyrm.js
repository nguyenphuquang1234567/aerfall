import * as T from 'three'
import { smooth as s } from '../combat'
import { breathJet } from './breath'
import { gate } from './actor'
import { enamel, exhibit } from './enamel'
import { dragonBody, links, length, joints } from './dragon'
import { snowCrystal } from './sigil'
import { iceField, powder } from './fault'

const { sin, cos, PI, max, min, atan2 } = Math
const count = joints.chain + links
const skin = `
  int j=int(carve.y);
  mat4 frame=spine[j];
  if(j>=${joints.chain}){
    float f=clamp(-p.z*${((links - 1) / length).toFixed(6)},.0,${links - 1}.0-.0001);
    int a=int(f)+${joints.chain};
    frame=spine[a]*(1.-fract(f))+spine[a+1]*fract(f);
    p.z=min(0.,p.z+${length}.);
  }
  n=mat3(frame)*n;
  p=(frame*vec4(p,1.)).xyz;
  band.w=charge;
  band.z=carve.z;
  if(j>=${joints.wing} && j<${joints.arm}){
    float d=max(0.,abs(position.x)-2.04);
    p.y+=.012*d*d*sin(play*4.7-.9*d);
  }
`
const material = `
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(.00000001));
  if(dot(N,v)<0.)N=-N;
  vec3 facet=normalize(mix(n,N,.38)+vec3(.0000001));
  vec3 ref=reflect(-v,facet);
  float shell=1.-clamp(dot(v,facet),0.,1.);
  float sun=smoothstep(-.29,.84,dot(facet,vec3(-.43,.77,.46)));
  float white=smoothstep(.46,.96,facet.y+.11*facet.x);
  float shimmer=pow(max(.0001,1.-abs(ref.y-.34*ref.x-.32)),16.);
  float hi=pow(max(.0001,dot(ref,vec3(-.41,.8,.44))),37.);
  vec4 grain=texture2D(frost,(model.xy+model.z*vec2(.65,.2))*.27);
  float vein=pow(max(.0001,1.-grain.r),8.);
  float scale=.081+.34*sun+.14*white+.098*grain.b;
  float cut=band.x>5.5?.94:.56;
  float tip=smoothstep(.65,.99,band.z);
  float base=smoothstep(0.,.29,band.z);
  vec3 pearl=vec3(.62,.83,1.18);
  vec3 frostLight=vec3(.06,.39,1.);
  vec3 deep=vec3(.011,.031,.118);
  c=mix(deep,albedo,scale*(.64+.36*base));
  c+=pearl*(.036*vein+.18*shimmer+.19*sq(shell)+.58*hi+.076*tip)*cut;
  c+=vec3(.041,.096,.213)*sq(shell)+vec3(.029,.057,.124)*smoothstep(.24,.98,ref.y);
  vec4 speck=texture2D(frost,model.xy*.131+model.z*vec2(.093,.219)+ref.xy*.054);
  float sharp=pow(max(.0001,1.-speck.r),6.);
  float fleck=smoothstep(.41,.89,speck.b)*smoothstep(.71,.91,grain.b);
  c*=.55+.37*base+.24*speck.b;
  c+=vec3(.21,.37,.53)*sharp*(.13+.74*tip);
  c+=vec3(.42,.62,1.19)*fleck*(.36+.44*tip);
  if(band.y>=2.&&band.y<4.){
    // Blue through the thick roots and almost clear at the razor edge.
    vec3 thin=vec3(.05,.36,.73);
    c*=.68+.42*base;
    c+=thin*(.18*grain.b+.23*shimmer+.18*sharp+.21*tip);
    c+=pearl*(.16*tip+.14*smoothstep(.64,.86,band.z)*white);
  }
  if(band.x>5.5)c+=pearl*(.11*tip+.29*white*tip+.013*vein+.06*shell);
  if(band.x>6.5){
    float glow=band.w;
    float fade=1.-smoothstep(4.14,6.47,-model.z);
    float pulse=1.-smoothstep(.11,1.4,abs(model.z+(1.-fract((play-8.39)/1.2))*6.));
    if(play>8.39 && play<20.3)glow+=pulse*.74;
    float front=1.-smoothstep(.16,.88,abs(model.x));
    float lamp=fade*(.15+.56*front);
    vec3 under=c;
    c=vec3(.003,.041,.147)+vec3(.014,.63,1.22)*(.031+.37*sun+.19*grain.b+.31*glow)*lamp;
    c+=vec3(.68,1.19,1.51)*(.41*tip+.26*vein+.028+.18*sq(shell))*(.47+.54*glow)*lamp;
    c+=vec3(.01,.37,.87)*lamp*(.1+glow*sharp+.26*base);
    c=mix(under*vec3(.56,.59,.81),c,fade*(.19+.81*front));
    c*=.49+.61*base;
    c+=vec3(.12,.46,.71)*tip*fade;
    if(band.x>7.5)c=vec3(.06,2.83,4.2)+albedo*1.89;
    if(band.x>8.5)c=albedo*(.34+.28*sun);
  }
  if(band.y>=${joints.chain}.&&-model.z<6.8) {
    float ventral=smoothstep(.16,.94,-model.y)*exp(-abs(model.x)*1.91);
    c+=frostLight*ventral*(.03+.17*band.w)*(1.-smoothstep(4.05,6.47,-model.z));
  }
  float death=smoothstep(21.43,22.33,play);
  if(death>.0){
    float fracture=death*1.76+.37*abs(wp.x)*.23-.73*grain.b-.49*grain.g-.21;
    if(fracture>.48)discard;
    c+=pearl*exp(-abs(.46-fracture)*17.);
  }
  c+=frostLight*flare*.066;
`
export function wyrm(ctx) {
  const { spark, pipe } = ctx
  const spine = Array.from({ length: count }, () => new T.Matrix4())
  const charge = { value: 0 }
  const mat = enamel(
    ctx,
    { spine: { value: spine }, charge },
    `uniform mat4 spine[${count}];uniform float play,charge;`,
    skin,
    material,
  )
  const mesh = exhibit(ctx, 'Ice dragon · sovereign', dragonBody(pipe.touch), mat)
  // Reflect the same articulated mesh in the ice without rendering the
  // entire scene twice. Reject projected reflections outside the lake.
  const echo = pipe.touch
    ? null
    : exhibit(
        ctx,
        'Ice dragon · lake reflection',
        mesh.geometry,
        new T.ShaderMaterial({
          uniforms: mat.uniforms,
          vertexColors: true,
          side: T.DoubleSide,
          transparent: true,
          depthWrite: false,
          vertexShader: mat.vertexShader.replace(
            'wp=(modelMatrix*vec4(p,1.)).xyz;',
            `
      wp=(modelMatrix*vec4(p,1.)).xyz;
      wp.y=-wp.y;
      wp.x+=.012*sin(wp.y*37.+wp.z*3.3);
   `,
          ),
          fragmentShader: `
     uniform sampler2D depthMap,frost; uniform vec2 size; uniform float play;
     varying vec3 wp,normalW,albedo,model;
     void main(){
       vec3 d=cameraPosition-wp;
       float t=-wp.y/max(.01,d.y);
       vec3 hit=wp+t*d;
       float depth=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94);
       float z=(1.-t)/max(.001,gl_FragCoord.w);
       if(t<.0||depth<z-.09||z>depth+.25)discard;
       float ripple=texture2D(frost,hit.xz*vec2(.11,.42)).g;
       vec3 col=mix(vec3(.034,.13,.26),albedo,.27);
       float life=smoothstep(3.54,5.67,play)*(1.-smoothstep(21.34,22.34,play));
       gl_FragColor=vec4(col,life*(.18+.11*ripple)*exp(.66*wp.y));
     }`,
        }),
      )
  if (echo) echo.material.forceSinglePass = true
  const sigil = snowCrystal(ctx)
  const spray = breathJet(ctx)
  const banks = iceField(ctx, 'bank', 6, 'frozen breath')
  const fan = iceField(ctx, 'crown', 1, 'breath finale')
  const pts = Array.from({ length: 19 }, () => new T.Vector3())
  const path = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)
  const Y = new T.Vector3(0, 1, 0)
  const p = new T.Vector3(),
    v = new T.Vector3(),
    tangent = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3()
  const head = new T.Vector3(),
    look = new T.Vector3(),
    target = new T.Vector3(),
    mouth = new T.Vector3(),
    eye = new T.Vector3()
  const turn = new T.Quaternion(),
    angles = new T.Euler(),
    scale = new T.Vector3()
  const coil = (u, t, out) => {
    const theta = (t - 3.39) * 2.89 + 2.18 - 5.36 * u
    return out.set(1.27 + 3.87 * cos(theta), 3.01 + 2.04 * sin(theta), -2.8 - 1.62 * sin(theta + 0.61))
  }
  function joint(i, x, y, z, pitch, yaw, roll, k, H = k) {
    turn.setFromEuler(angles.set(pitch, yaw, roll, 'YXZ'))
    spine[i].compose(p.set(x, y, z), turn, scale.set(k, H, k))
  }
  function rotate(i, src, x, y, z, pitch, yaw, roll, k) {
    p.set(x, y, z).applyMatrix4(spine[src])
    turn.setFromEuler(angles.set(pitch, yaw, roll, 'YXZ'))
    spine[i].compose(p, turn, scale.setScalar(k))
  }
  function world(out, a) {
    const x = out.x,
      z = out.z
    out.x = a.x + x * a.c + z * a.s
    out.z = a.z + z * a.c - x * a.s
    return out
  }
  return (a, t, f, budget) => {
    sigil(a, t, budget)
    if (echo) echo.visible = false
    spray.jet.visible = mesh.visible = false
    spray.mist.reset()
    banks.reset()
    fan.reset()
    if (a?.id !== 'wyrm') return
    if (t < 3.04 || t >= a.length - 0.04) return
    const appear = s(3.04, 3.84, t),
      land = s(4.76, 6.13, t)
    const roar = gate(t, 5.71, 6.48, 6.76, 7.24)
    const ready = gate(t, 7.88, 8.67, 8.94, 9.46)
    const bow = gate(t, 20.55, 21.76, 22.18, 22.71)
    const flight = gate(t, 12.54, 13.76, 15.49, 16.48)
    const pass = gate(t, 12.56, 14.25, 15.14, 16.49)
    const heave = gate(t, 18.66, 19.29, 19.43, 20.08)
    const reach = gate(t, 8.41, 9.32, 20.33, 21.13)
    const breathe = 0.06 * sin(t * 3.09)
    let shot = 0,
      draw = 0,
      focus = 0,
      weight = 0,
      advance = 0,
      intensity = 1
    target.set(0, 0.14, 0)
    for (const m of a.spots) {
      const d = t - m.time
      const end = m.i === a.beats.length - 1
      if (m.breath) {
        // Carry the neck between locked sites. A moving sweep crosses
        // the exact centre of its printed footprint at the damage beat.
        const w = gate(t, m.start + 0.04, m.time - 0.57, m.time + 0.38, m.time + 0.79)
        const across = m.sweep * 0.81 * m.h * (2 * s(-0.43, 0.43, d) - 1)
        const X = m.x + m.s * across,
          Z = m.z + m.c * across
        const k = min(1, 13.47 / max(0.001, Math.hypot(X, Z)))
        target.x += (X * k - a.x) * w
        target.z += (Z * k - a.z) * w
        weight += w
        focus = max(focus, w)
        const start = end ? -0.77 : m.sweep ? -0.66 : -0.48
        const flame = gate(
          d,
          start,
          start + 0.17,
          end ? 0.46 : m.sweep ? 0.31 : 0.19,
          end ? 0.76 : m.sweep ? 0.51 : 0.435,
        )
        if (flame > shot) {
          shot = flame
          advance = 1.19 * s(start, start + (m.sweep ? 0.29 : end ? 0.67 : 0.425), d)
          intensity = end ? 1.26 : m.sweep ? 1.1 : 1
        }
        draw = max(draw, gate(d, -1.02, -0.52, -0.34, 0.08))
      }
      if (d < -0.56 || d > 1.54) continue
      if (end && m.breath) fan.plant(m.x, m.z, m.yaw, 1.11, d, 0.96)
      else
        banks.plant(
          m.x,
          m.z,
          m.yaw,
          m.echo ? (end ? 0.71 : 0.44) : 0.88 + 0.08 * (m.i % 3),
          d,
          end ? 0.89 : m.sweep ? 0.48 : m.echo ? 0.23 : 0.36,
          m.i % 2 ? -1 : 1,
          m.w / 3,
          m.h / 4.7,
          m.sweep,
        )
      const seed = 1250 + 709 * m.i
      powder(ctx, m.x, m.z, m.w * 0.94, d, budget * (m.echo ? 0.49 : 1), seed, end ? 1.16 : 0.91)
      spray.mist.plume(m, d, budget)
    }
    if (weight > 0) {
      const x = target.x / weight,
        z = target.z / weight
      target.set(x * a.c - z * a.s, 0.14, x * a.s + z * a.c)
    }
    mesh.visible = true
    mesh.position.set(a.x, 0, a.z)
    mesh.rotation.y = a.yaw
    if (echo && t > 3.54) {
      echo.visible = true
      echo.position.copy(mesh.position)
      echo.rotation.y = a.yaw
    }
    // A low veil rolls out along the lake from the landing point.
    const frost = gate(t, 3.14, 5.3, 21.17, 22.4)
    for (let j = 0; j < 102 * budget; j++) {
      const k = j * 4 + 723
      const life = (t * 0.53 + ctx.noise[k]) % 1
      const across = (ctx.noise[k + 1] - 0.5) * (9.32 + 3.15 * life)
      const deep = -5.58 + 6.2 * ctx.noise[k + 3]
      const w = ctx.noise[k + 2]
      spark(
        a.x + across * a.c + deep * a.s,
        0.11 + 0.38 * w + 0.37 * life,
        a.z - across * a.s + deep * a.c,
        0.69 + 1.54 * w + 0.97 * life,
        0,
        0.18,
        0.034 * frost * sin(PI * life),
        j + life * 0.41,
      )
    }
    const ang = 0.59 - 0.17 * roar - 0.46 * bow - 0.44 * reach
    const c = cos(ang),
      b = sin(ang)
    const ox = 1.22 - 6.27 * pass,
      oz = -3.94 - 1.21 * flight
    const altitude = flight * (2.49 + 0.27 * sin(5.6 * t))
    const h = altitude + 1.69 + 0.17 * roar + 0.11 * ready - 0.26 * reach - 0.19 * bow + breathe * 0.63
    const lift = 1.19 * heave + 0.71 * roar + 0.36 * ready + breathe - 1.02 * reach - 1.23 * bow
    const extend = 2.11 * reach + 1.99 * bow
    const neck = 5.33 + lift - 0.41 * reach - 2.07 * bow + 0.37 * draw
    const bodyX = 0.25 * roar + 0.82 * reach
    head.set(
      ox + 1.48 * b + 1.14 - 0.52 * roar + 0.32 * bow + 2.47 * reach * (1 - pass),
      neck + altitude,
      oz + 1.28 * c + extend,
    )
    look
      .set(sin(ang + 0.21), -0.18 + 0.79 * roar - 0.68 * bow + 0.044 * sin(t * 6), cos(ang + 0.21))
      .normalize()
    if (weight > 0) {
      // Lean from one side of the target, keeping the glowing throat
      // and the opening between the jaws in profile even at melee range.
      const clearance = max(0, 4.11 - (target.z - head.z))
      head.z -= min(1.58, clearance) * focus
      head.x += 0.063 * focus * (target.x - head.x)
      v.subVectors(target, head).normalize()
      look.lerp(v, focus).normalize()
    }
    if (bow > 0) look.lerp(v.set(-0.2, -0.59, 0.71), bow).normalize()
    if (land < 1) {
      head.lerp(coil(0, t, v), 1 - land)
      look
        .lerp(
          tangent
            .set(
              -3.87 * sin((t - 3.39) * 2.89 + 2.18),
              2.04 * cos((t - 3.39) * 2.89 + 2.18),
              -1.62 * cos((t - 3.39) * 2.89 + 2.79),
            )
            .normalize(),
          1 - land,
        )
        .normalize()
    }
    pts[0].copy(head)
    pts[1].copy(head).addScaledVector(look, -0.83)
    pts[2].set(
      ox + 0.92 + b + 1.37 * reach * (1 - pass),
      4.66 + 0.88 * lift + 0.56 * bow,
      oz + 0.62 * c + 0.85 * extend,
    )
    pts[3].set(
      ox + 0.64 + 0.56 * b + 0.97 * reach * (1 - pass),
      4.06 + 0.74 * lift,
      oz + 0.76 + 0.58 * extend,
    )
    pts[4].set(ox + 0.54 + bodyX, 3.42 + 0.62 * lift, oz + 0.62 * c + 0.48 * extend)
    pts[5].set(ox + 0.24, 2.89 + 0.51 * lift, oz + 0.42 + 0.35 * extend)
    pts[6].set(ox, 2.22 + 0.31 * lift, oz - 0.03 + 0.21 * extend)
    for (let i = 2; i < 7; i++) pts[i].y += altitude
    // Distribute the bend from jaw to shoulder instead of folding
    // several scales together behind the skull during a lateral pass.
    v.lerpVectors(pts[1], pts[4], 0.31)
    v.y += 0.36
    v.z -= 0.56
    pts[2].lerp(v, reach)
    v.lerpVectors(pts[1], pts[4], 0.68)
    v.y += 0.14
    v.z -= 0.62
    pts[3].lerp(v, reach)
    pts[7].set(ox - 0.17, h + 0.16, oz - 0.73)
    pts[8].set(ox - 0.66, h - 0.33, oz - 1.54)
    for (let i = 9; i < pts.length; i++) {
      const u = (i - 8) / 10,
        q = 1.327 + u * 3.98
      const curl = (0.17 + 0.74 * u) * sin(t * 2.39 - u * 4.71)
      const sweep = 1.51 + u * 2.81
      pts[i].set(
        ox - 1.48 + (4.33 + 0.39 * u) * cos(sweep),
        altitude * (1 - 0.42 * u) + max(0.37, 1.18 - 1.42 * u + u ** 4 * 2.94 + curl),
        oz - 0.31 - 3.31 * sin(sweep),
      )
      pts[i].lerp(
        v.set(ox - 0.36 + 4.54 * cos(q + 0.3), 0.66 - 0.52 * u, oz + 0.87 - 4.11 * sin(q + 0.3)),
        bow,
      )
    }
    for (let j = 1; j < pts.length; j++) if (land < 1) pts[j].lerp(coil(j / 18, t, v), 1 - land)
    const skullSize = appear * (0.67 + 0.31 * land)
    const yaw = atan2(look.x, look.z),
      pitch = -Math.asin(T.MathUtils.clamp(look.y, -1, 1))
    const gape = 0.021 + 0.81 * roar + 0.11 * draw + 0.69 * shot + 0.06 * (1 - land)
    joint(0, head.x, head.y, head.z, pitch - 0.28 * gape, yaw, 0.04 * sin(t * 3), skullSize)
    spine[1].makeRotationX(gape).premultiply(spine[0])
    for (let j = 0; j < links; j++) {
      const u = j / (links - 1)
      path.getPoint(u, p)
      path.getPoint(min(1, u + 0.001), tangent)
      path.getPoint(max(0, u - 0.001), v)
      tangent.subVectors(v, tangent).normalize()
      if (u < 0.024) tangent.lerp(look, 1 - s(0, 0.024, u)).normalize()
      // Transport the side axis down the neck to avoid a flip at the apex.
      if (!j) right.set(cos(yaw), 0, -sin(yaw))
      right.addScaledVector(tangent, -right.dot(tangent)).normalize()
      if (land > 0.0 && u > 0.3) {
        v.crossVectors(Y, tangent).normalize()
        right.lerp(v, s(0.3, 0.43, u) * land).normalize()
      }
      up.crossVectors(tangent, right).normalize()
      right.crossVectors(up, tangent).normalize()
      const w =
        s(3.03 + u * 0.72, 3.72 + u * 0.72, t) * (1 - (1 - land) * (0.16 + 0.47 * s(0.09, 0.24, u)))
      spine[j + joints.chain].makeBasis(right, up, tangent).scale(scale.setScalar(w)).setPosition(p)
    }
    const stance = s(5.24, 5.94, t),
      wing = s(5.61, 6.51, t)
    const flap =
      flight * 0.43 * sin(t * 5.62) +
      0.21 * heave +
      0.137 * cos((t - 6.81) * 4.71) +
      0.236 * roar +
      0.21 * ready +
      0.11 * reach
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      const shoulder = pts[4],
        hip = pts[7]
      const armYaw = ang + side * 0.075,
        armTilt = -0.17 - 0.81 * roar - 0.58 * draw + 0.43 * reach + 0.5 * bow
      const sx = shoulder.x + side * 0.73 * c,
        sz = shoulder.z - side * 0.73 * b
      const w = wing * (1 - 0.14 * bow)
      joint(
        joints.wing + i,
        sx,
        shoulder.y + 0.22,
        sz - 0.45,
        0.12,
        ang * 0.31 + side * (1.14 * (1 - wing) + 0.71 * bow),
        side * (flap - 0.28 * bow),
        w,
      )
      joint(joints.arm + i, sx, shoulder.y, sz, armTilt, armYaw, side * 0.17, stance)
      rotate(
        joints.hand + i,
        joints.arm + i,
        side * 0.74,
        -1.23,
        0.99,
        0.71 - 0.49 * roar,
        armYaw,
        side * 0.33,
        stance,
      )
      const x = hip.x + side * 0.56,
        z = hip.z - side * 0.56 * b
      joint(joints.haunch + i, x, hip.y, z, 0, 0, 0, stance, ((hip.y - 0.19 - altitude) / 1.71) * stance)
      joint(
        joints.foot + i,
        x + side * 0.59,
        0.19 + altitude,
        z + 0.237,
        0.46 * flight,
        side * 0.25,
        0,
        stance,
      )
      world(eye.set(0.586 * side, 0.157, 0.71).applyMatrix4(spine[0]), a)
      spark(eye.x, eye.y, eye.z, 0.42 * skullSize, 2, 0, 0.42 * appear)
    }
    charge.value = 0.33 + 0.77 * roar + 0.65 * draw + 0.46 * shot
    if (roar > 0) {
      world(mouth.set(0, -0.36, 1.18).applyMatrix4(spine[0]), a)
      spark(mouth.x, mouth.y, mouth.z, 0.73, 2, 0.04, 0.4 * roar)
    }
    if (weight > 0 && shot > 0.001) {
      world(target, a)
      world(mouth.set(0, -0.24 - 0.32 * gape, 1.37).applyMatrix4(spine[0]), a)
      spray.draw(mouth, target, shot, budget, t, advance, intensity)
      spark(mouth.x, mouth.y, mouth.z, 1.16, 2, 0, shot * 0.67)
      spark(target.x, 0.51, target.z, 3.14, 0, 0.07, 0.32 * shot * s(0.79, 1, advance))
    }
    const vapor = gate(t, 2.04, 3.95, 5.88, 7.82) + gate(t, 20.45, 21.22, 22.07, 22.4)
    if (vapor) ctx.breath(a.x - 2 * a.s, a.z - 2 * a.c, 4.52, t, vapor * 0.76)
    if (t > 3.19 && t < 6.48) {
      for (let j = 0; j < 146 * budget; j++) {
        const u = ctx.noise[j],
          o = spine[joints.chain + Math.floor(u * (links - 1))]
        world(v.set(0.51 * cos(j), 0.74 * sin(j), 0.0).applyMatrix4(o), a)
        const q = gate(t, 3.23, 3.76, 5.63, 6.45) * sin(t * 4 + j) ** 4
        spark(v.x, v.y, v.z, j % 4 ? 0.53 : 0.09, j % 4 ? 0 : 1, 0.06, 0.41 * q, t + u)
      }
    }
    if (t > 5.06 && t < 6.95)
      powder(ctx, a.x - 3.49 * a.s, a.z - 3.49 * a.c, 3.3, t - 5.41, budget, 5173, 0.68)
  }
}
