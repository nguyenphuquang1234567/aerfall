import * as T from 'three'
import { smooth as s } from '../combat'
import { undertow } from './solstice'
import { flightPath } from './flight'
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
  if(carve.x>9.5 && carve.x<10.5 && tide>.5){
      float w=carve.z*carve.z;
      p.xy+=w*vec2(.27*sin(5.4*play-8.4*carve.z+position.y),.36*sin(6.71*play-8.96*carve.z+position.x));
  }
  n=mat3(frame)*n;
  p=(frame*vec4(p,1.)).xyz;
  if (carve.x>9.5 && tide<.5) p=vec3(0.);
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
    float pulse=smoothstep(.42,.93,grain.g+.28*speck.r+.21*sin(model.z*4.2+7.3*play));
    glow*=.39+.47*pulse+.16*vein;
    float front=1.-smoothstep(.16,.88,abs(model.x));
    float lamp=fade*(.091+.39*front)*(.58+.56*speck.b+.21*pulse);
    vec3 under=c;
    c=vec3(.003,.041,.147)+vec3(.014,.63,1.22)*(.031+.37*sun+.19*grain.b+.31*glow)*lamp;
    c+=vec3(.68,1.19,1.51)*(.41*tip+.26*vein+.028+.18*sq(shell))*(.47+.54*glow)*lamp;
    c+=vec3(.01,.37,.87)*lamp*(.1+glow*sharp+.26*base);
    c=mix(under*vec3(.56,.59,.81),c,fade*(.19+.81*front));
    c*=.49+.61*base;
    c+=vec3(.046,.14,.23)*tip*fade;
    c+=vec3(.13,.44,.82)*glow*lamp*(.32+1.17*sharp)*(.27+.85*pulse);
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
  vec3 moon=vec3(.51,.72,1.08);
  float edgeLight=smoothstep(.37,.94,dot(facet,vec3(.54,.57,-.61)));
  c+=moon*(.35*edgeLight+.093*shell)*(.27+.73*tip);
  c+=frostLight*flare*.066;
  if(tide>.5){
    // Deep blue ice core, light caught inside each plate, then a moonlit
    // silver edge. Leave the sockets dark so the eyes read at player scale.
    float wave=smoothstep(.57,1.,.5+.5*cos(.93*model.z+play*5.4));
    float lip=smoothstep(.66,1.,band.z);
    float rim=pow(max(.001,shell),2.);
    float glass=.23*rim+.13*vein+.2*white+.33*shimmer+.19*sharp;
    vec3 milky=vec3(.44,.84,1.32);
    vec3 glacial=vec3(.018,.44,1.1);
    if(band.x<7.5){
      c*=vec3(.43,.62,.92);
      c+=glacial*(.11*glass+.041*wave+.086*sharp);
      c+=milky*(.08*glass+.16*rim+lip*(.14+.41*wave)*(.24+.6*sun));
      if(band.x>5.5)c+=milky*lip*glass;
    }else if (band.x>9.5) {
      float barbel=1.-smoothstep(.017,.062,abs(model.y-.1));
      c=mix(vec3(.013,.086,.26),vec3(.17,.56,.94),base*.65+glass*.41);
      c+=milky*(lip*.54+.37*shimmer+.38*rim+.07*barbel);
      if (band.x<10.5)c*=vec3(.37,.59,.87)+.36*lip;
      if(band.x<10.5 && model.z>-.92)c+=vec3(.2,.48,.7)*(.7+wave);
    }
  }
`
export function wyrm(ctx, silk) {
  const { spark, pipe } = ctx
  const spine = Array.from({ length: count }, () => new T.Matrix4())
  const charge = { value: 0 },
    tide = { value: 0 }
  const mat = enamel(
    ctx,
    { spine: { value: spine }, charge, tide },
    `uniform mat4 spine[${count}];uniform float play,charge,tide;`,
    skin,
    material,
  )
  mat.fragmentShader = 'uniform float tide;\n' + mat.fragmentShader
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
  const swim = undertow(ctx, mesh, spine, charge, spray, banks, silk)
  const pts = Array.from({ length: 19 }, () => new T.Vector3())
  const path = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)
  const pose = flightPath(pts)
  const aim = new T.Vector3()
  const Y = new T.Vector3(0, 1, 0)
  const p = new T.Vector3(),
    v = new T.Vector3(),
    tangent = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3()
  const head = new T.Vector3(),
    look = new T.Vector3(),
    target = new T.Vector3(),
    impact = new T.Vector3(),
    mouth = new T.Vector3(),
    eye = new T.Vector3()
  const turn = new T.Quaternion(),
    angles = new T.Euler(),
    scale = new T.Vector3()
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
    tide.value = a?.id === 'solstice' ? 1 : 0
    sigil(a, t, budget)
    if (echo) echo.visible = false
    mesh.visible = false
    spray.reset()
    banks.reset()
    fan.reset()
    if (a?.id === 'solstice') return swim(a, t, budget)
    if (a?.id !== 'wyrm') return
    if (t < 3.04 || t >= a.length - 0.04) return
    const appear = s(3.04, 3.84, t),
      land = s(4.74, 5.72, t)
    const roar = gate(t, 5.93, 6.57, 6.96, 7.56)
    const bow = s(20.55, 21.76, t)
    const flight = gate(t, 12.54, 13.76, 15.49, 16.48)
    const heave = gate(t, 18.66, 19.29, 19.43, 20.08)
    const reach = gate(t, 8.41, 9.32, 20.33, 21.13)
    let shot = 0,
      draw = 0,
      focus = 0,
      breathAge = 0,
      site = 0,
      exhaust = 0,
      advance = 0,
      intensity = 1
    aim.set(0, 0.14, 0)
    target.copy(aim)
    for (let i = 0; i < a.spots.length; i++) {
      const m = a.spots[i]
      const d = t - m.time
      const end = m.i === a.beats.length - 1
      if (m.breath) {
        // Carry the neck between locked sites. A moving sweep crosses
        // the exact centre of its printed footprint at the damage beat.
        const w = s(m.start, m.time - 0.29, t)
        const across = m.sweep * 0.79 * m.h * (2 * s(-0.59, 0.59, d) - 1)
        const X = m.x + m.s * across,
          Z = m.z + m.c * across
        const k = min(1, 13.47 / max(0.001, Math.hypot(X, Z)))
        const x = X * k - a.x,
          z = Z * k - a.z
        target.lerp(v.set(x * a.c - z * a.s, 0.14, x * a.s + z * a.c), w)
        const dx = m.x - a.x,
          dz = m.z - a.z
        aim.lerp(v.set(dx * a.c - dz * a.s, 0.14, dx * a.s + dz * a.c), s(m.start, m.time - 0.08, t))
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
          breathAge = d - start
          // The neck may already be leading the next tell. Keep the
          // outgoing frost on this beat until the last wisp dissipates.
          site = i
          impact.set(X * k, 0.14, Z * k)
          exhaust = s(end ? 0.29 : m.sweep ? 0.15 : 0.049, end ? 0.76 : m.sweep ? 0.51 : 0.435, d)
          advance = 1.19 * s(start, start + (m.sweep ? 0.29 : end ? 0.78 : 0.425), d)
          intensity = end ? 1.26 : m.sweep ? 1.1 : 1
        }
        draw = max(draw, gate(d, -1.02, -0.52, -0.34, 0.08))
      }
      if (d < -0.56 || d > 1.54) continue
      const hold = end ? a.finalHold - 0.19 : m.sweep ? 0.48 : m.echo ? 0.23 : 0.36
      if (end && m.breath) fan.plant(m.x, m.z, m.yaw, 1.11, d, hold, 1, m.w, m.h)
      else
        banks.plant(
          m.x,
          m.z,
          m.yaw,
          m.echo ? (end ? 0.94 : 0.78) : 0.96 + 0.06 * (m.i % 3),
          d,
          hold,
          m.i % 2 ? -1 : 1,
          m.w,
          m.h,
          m.sweep,
        )
      const seed = 1250 + 709 * m.i
      powder(ctx, m.x, m.z, m.w * 0.94, d, budget * (m.echo ? 0.31 : 0.67), seed, end ? 1.16 : 0.91)
      spray.freeze(m, d, budget, hold)
    }
    focus *= 1 - s(20.58, 21.79, t)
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
    const hop = gate(t, 7.71, 8.36, 8.39, 8.98)
    const climb = gate(t, 18.53, 19.61, 20.32, 21.35)
    const hover = s(0, 4.73, -aim.z) * focus
    const altitude = 1.31 * hover + flight * (2.38 + 0.25 * sin(5.6 * t)) + hop * 0.97 + climb * 1.83
    pose(t, target, aim, focus, flight, roar, draw, heave, bow, reach, shot, altitude)
    head.copy(pts[0])
    look.subVectors(head, pts[1]).normalize()
    const ang = atan2(pts[4].x - pts[6].x, pts[4].z - pts[6].z)
    const c = cos(ang),
      b = sin(ang)
    ctx.u.haunch.value.set(pts[7].x, pts[7].z, ang * 0.52, altitude)
    const bank = 0.24 * gate(t, 12.49, 13.07, 13.4, 14.32) - 0.29 * gate(t, 14.81, 15.78, 16.01, 16.74)
    const skullSize = appear * (0.67 + 0.31 * land)
    const yaw = atan2(look.x, look.z),
      pitch = -Math.asin(T.MathUtils.clamp(look.y, -1, 1))
    const gape =
      0.021 + 0.81 * roar + 0.11 * draw + (0.73 + 0.061 * sin(22 * breathAge)) * shot + 0.06 * (1 - land)
    joint(0, head.x, head.y, head.z, pitch - 0.28 * gape, yaw, 0.04 * sin(t * 3), skullSize)
    spine[1].makeRotationX(gape).premultiply(spine[0])
    for (let j = 0; j < links; j++) {
      const u = j / (links - 1)
      path.getPoint(u, p)
      path.getPoint(min(1, u + 0.001), tangent)
      path.getPoint(max(0, u - 0.001), v)
      tangent.subVectors(v, tangent).normalize()
      if (u < 0.024) tangent.lerp(look, 1 - s(0, 0.024, u)).normalize()
      // All tangents now have a horizontal component. Use the same
      // upright frame through the entire bend, with authored wing roll.
      right.crossVectors(Y, tangent).normalize()
      right.applyAxisAngle(tangent, bank * (1 - s(0.31, 0.72, u)))
      up.crossVectors(tangent, right).normalize()
      const w =
        s(3.03 + u * 0.72, 3.72 + u * 0.72, t) * (1 - (1 - land) * (0.16 + 0.47 * s(0.09, 0.24, u)))
      spine[j + joints.chain].makeBasis(right, up, tangent).scale(scale.setScalar(w)).setPosition(p)
    }
    const stance = s(5.04, 5.58, t),
      wing = s(5.19, 6.45, t)
    const flap =
      (flight * 0.43 + 0.13 * hover) * sin(t * 5.62) +
      0.21 * heave +
      0.27 * climb * cos(6.7 * (t - 19.23)) +
      0.137 * cos((t - 6.81) * 4.71) +
      0.236 * roar +
      0.29 * hop +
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
        sx - 0.39 * b,
        shoulder.y + 0.22 + side * 0.7 * bank,
        sz - 0.39 * c,
        0.12,
        ang * 0.64 + side * (1.14 * (1 - wing) + 0.71 * bow),
        side * (flap - 0.28 * bow) + bank,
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
      const bearing = ang * 0.52
      const x = hip.x + side * 0.56 * cos(bearing),
        z = hip.z - side * 0.56 * sin(bearing)
      joint(
        joints.haunch + i,
        x,
        hip.y,
        z,
        0,
        bearing,
        0,
        stance,
        ((hip.y - 0.19 - altitude) / 1.71) * stance,
      )
      rotate(
        joints.foot + i,
        joints.haunch + i,
        side * 0.59,
        -1.71,
        0.237,
        0.46 * flight + 0.26 * hover + 0.33 * climb,
        bearing + side * 0.25,
        0,
        stance,
      )
      world(eye.set(0.586 * side, 0.157, 0.71).applyMatrix4(spine[0]), a)
      spark(eye.x, eye.y, eye.z, 0.42 * skullSize, 2, 0, 0.42 * appear)
    }
    charge.value = 0.33 + 0.77 * roar + 0.65 * draw + 0.46 * shot
    if (draw > 0) {
      world(mouth.set(0, -0.24 - 0.32 * gape, 1.37).applyMatrix4(spine[0]), a)
      for (let i = 0; i < 36 * budget; i++) {
        const k = 66 + i * 4,
          u = (t * 1.74 + ctx.noise[k]) % 1
        const r = (1 - u) ** 2 * (0.51 + 1.45 * ctx.noise[k + 1])
        const theta = i * 2.4 + u * 2.72
        spark(
          mouth.x + r * sin(theta),
          mouth.y + r * cos(theta),
          mouth.z + r * (ctx.noise[k + 2] - 0.5),
          0.06 + 0.21 * ctx.noise[k + 3],
          1,
          0,
          0.76 * draw * sin(u * PI),
          theta,
        )
      }
    }
    if (roar > 0) {
      world(mouth.set(0, -0.36, 1.18).applyMatrix4(spine[0]), a)
      spark(mouth.x, mouth.y, mouth.z, 0.73, 2, 0.04, 0.4 * roar)
    }
    if (focus > 0 && shot > 0.001) {
      world(mouth.set(0, -0.24 - 0.32 * gape, 1.37).applyMatrix4(spine[0]), a)
      v.set(look.x * a.c + look.z * a.s, look.y, look.z * a.c - look.x * a.s)
      spray.draw(a, site, mouth, impact, v, shot, budget, breathAge, advance, intensity, exhaust)
      spark(mouth.x, mouth.y, mouth.z, 1.19, 2, 0, shot * 0.36)
    }
    // Vortices pull powder off the lake behind the arriving crest.
    if (t < 6.45) {
      for (let j = 0; j < 57 * budget; j++) {
        const seed = 179 + 3 * j
        const life = (t * 0.72 + ctx.noise[seed]) % 1
        const i = Math.floor((0.08 + 0.89 * life) * (links - 1))
        const joint = spine[joints.chain + i]
        const a1 = 6.283 * ctx.noise[seed + 1] + 2.1 * life
        const radius = 0.51 + 1.19 * life
        world(v.set(radius * cos(a1), radius * sin(a1), 0).applyMatrix4(joint), a)
        const alpha = gate(t, 3.08, 3.57, 4.76, 6.42) * sin(life * PI) * s(0, 0.26, joint.elements[5])
        spray.mist.shed(v, 0.45 + 0.78 * life, life, alpha * 0.28, a1, ctx.noise[seed + 2])
      }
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
