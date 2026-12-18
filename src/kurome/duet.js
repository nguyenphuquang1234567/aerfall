import * as T from 'three'
import { surface } from '../mesh'
import { atelier } from './porcelain'
import { smooth } from '../combat'
import { path } from './bond'

const { sin, cos, abs, PI, min, max } = Math
// Two cuts through one piece of enamel. All coordinates are in the nave,
// even when the free camera crosses the axis. The closed section of each
// blade folds along its keel. The gold is reserved for the bevel and burin.
const vertex = `
 varying vec3 view;
 varying vec2 cut;
 varying vec3 role;
 void main(){
   cut=uv; role=instanceColor;
   vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
   view=pos.xyz;
   gl_Position=projectionMatrix*pos;
 }`
const fragment = `
 uniform sampler2D depthMap, grain, base;
 uniform vec2 viewport;uniform vec3 heroView;
 uniform float t,still;
 varying vec3 view,role;varying vec2 cut;
 float lin(float z){return 10.8/max(.001,180.-z*179.94);}
 float thin(float d,float w){return 1.-smoothstep(w,w+max(.001,fwidth(d)),abs(d));}
 void main(){
   vec2 screen=gl_FragCoord.xy/viewport;
   float gap=lin(texture2D(depthMap,screen).x)-lin(gl_FragCoord.z);
   if(gap<-.012)discard;
   vec2 diff=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
   float pass=view.z>heroView.z-.42?smoothstep(.34,.89,length(diff*vec2(1.,.64))):1.;
   float ivory=role.x,age=role.y,ink=role.z;
   float u=cut.x, v=abs(cut.y*2.-1.);
   vec2 p=vec2(u*1.9-t*.52,v*.23);
   vec3 fleck=texture2D(grain,p).rgb;
   float n=texture2D(grain,p*2.47+fleck.gb*.32).r;
   float scar=v*.32+n*.28+fleck.r*.40;
   float vanish=smoothstep(.17,.56,age);
   float keep=smoothstep(vanish*.97,vanish*.97+.065,scar);
   if(keep<.01)discard;
   float edge=thin(v-.99,.015)+.22*thin(v-.872,.005);
   float mid=thin(v,.045);
   float time=1.-smoothstep(.051,.21,age);
   float shimmer=exp(-42.*abs(u-age*1.78-.28));
   float halfTone=smoothstep(.32,.72,scar);
   float cell=abs(fract(u*3.5-.1)-.5);
   float whorl=thin(v-.83+1.72*cell*cell,.012)+thin(v-.32-1.8*cell*cell,.01);
   vec3 bone=vec3(1.46,1.28,1.13),red=vec3(1.25,.008,.049),gold=vec3(1.66,.62,.119);
   vec3 hairline=mix(vec3(2.6,.19,.13),vec3(1.68,1.36,1.2),ivory);
   vec3 dark=mix(vec3(.047,.002,.021),vec3(.067,.029,.084),ivory);
   vec3 body=mix(red,bone,ivory);
   vec3 normal=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
   float facet=abs(dot(normal,vec3(-.41,.59,.69)));
   vec3 dye=mix(dark,body,(.13+.86*facet)*(.48+.45*halfTone)*(.28+.72*v));
   dye*=1.-.79*smoothstep(.31,.33,v)*(1.-smoothstep(.69,.71,v));
   dye+=gold*(.41*whorl+.38*mid)*(1.-ink);
   dye+=hairline*(edge*(.21+.21*time)+shimmer*(.31+.56*v));
   dye+=body*.32*exp(-12.*(1.-v));
   // The central incision is a negative shape edged in white.
   if(ink>.5){
     float ridge=thin(v-.10,.054);
     vec3 reflected=texture2D(base,clamp(screen+normal.xy*.006*(1.-still)*time,.002,.998)).rgb;
     dye=mix(dark*.26,reflected*.58,.12+.34*v)+body*(v*v*.51+.17*halfTone)
       +hairline*(edge*.48+ridge*(.66+time*.93));
   }
   dye+=gold*(1.-keep)*.83;
   if(ink<-.1){
     // Enamel on the thorns. A single leaf of gold follows the folded lip.
     float boneLine=thin(v-.76,.016)+.41*thin(v-.67,.007);
     float glint=exp(-21.*abs(.86-1.77*max(0.,age)-u+.12*v));
     vec3 claret=vec3(1.39,.005,.043);
     vec3 silver=vec3(1.22,1.03,.97);
     vec3 enamel=mix(claret,silver,ivory);
     float ridged=smoothstep(.12,.16,v)*(1.-smoothstep(.47,.51,v));
     dye=dark+.03*enamel+enamel*facet*(.21+.49*u)*(1.-ridged*.9);
     dye+=gold*boneLine*.56+hairline*(edge*.82+glint*.38+mid*.17);
   }
   gl_FragColor=vec4(min(dye,vec3(3.7)),keep*pass*smoothstep(-.014,.096,gap));
 }`

// A hollow-ground asymmetrical talon, a lancet that folds inward, and
// slivers cut from opposite faces of the same gem. None face the camera.
function tool(form) {
  return surface(32, 8, (u, v) => {
    const k = sin(PI * u),
      tip = u * u,
      side = 2 * v - 1
    const h = k * (1.47 - 1.04 * u)
    const bevel = (1 - abs(side)) * (0.31 + 0.69 * abs(1 - abs(side) * 3))
    if (form === 0) return [side * h, 0.17 * bevel * k + 0.36 * tip - 0.12 * k, u]
    if (form === 1) return [side * h * (0.45 + 0.72 * tip), 0.48 * k * bevel - 0.29 * k + 0.26 * u, u]
    if (form === 2) return [side * k, 0.26 * k * bevel - 0.041 * k, u]
    return [side * h, bevel * h * 0.58 + tip * 0.26, u]
  })
}
function stream(group, geo, material, capacity, order) {
  const m = new T.InstancedMesh(geo, material, capacity)
  m.frustumCulled = false
  m.setColorAt(0, new T.Color())
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  m.renderOrder = order
  group.add(m)
  return m
}

// A chased silver bodkin and a folding blackthorn. The recesses are
// open all the way through. Both reliefs are batched at load time.
function finial(ivory) {
  const b = atelier(),
    gilt = 0xe6a35c,
    night = 0x1c0a18,
    red = 0xc30b32
  for (const s of [-1, 1]) {
    const outline = ivory
      ? [
          [0, 0.09, 0],
          [s * 0.151, 0.48, 0],
          [s * 0.094, 0.72, 0],
          [s * 0.036, 0.53, 0],
          [s * 0.13, 0.39, 0],
        ]
      : [
          [0, 0.03, 0],
          [s * 0.196, 0.22, -0.066],
          [s * 0.174, 0.56, -0.133],
          [s * 0.058, 0.82, -0.05],
          [0, 1, 0.215],
        ]
    b.stem(outline, ivory ? 0.019 : 0.05, ivory ? gilt : night, 0.11, 24)
    b.stem(
      outline.map(([x, y, z]) => [x, y, z + 0.019]),
      0.009,
      gilt,
      0.21,
      25,
      5,
    )
    const hook = ivory
      ? [
          [0, 0.51, 0],
          [s * 0.18, 0.68, 0],
          [s * 0.202, 0.56, 0],
          [s * 0.162, 0.51, 0.014],
        ]
      : [
          [s * 0.119, 0.23, 0.011],
          [s * 0.241, 0.373, -0.082],
          [s * 0.288, 0.586, 0.08],
        ]
    b.stem(hook, 0.033, ivory ? 0xffe7cf : red, 0.04, 17, 6)
    for (let i = 0; i < 3; i++) {
      const k = i * 0.096
      b.stem(
        [
          [s * (0.19 - k * 0.34), 0.37 + k, -0.064],
          [s * (0.221 - k * 0.24), 0.415 + k, -0.06],
          [s * (0.239 - k * 0.43), 0.458 + k, -0.04],
        ],
        0.017,
        gilt,
        0.014,
        8,
      )
    }
    b.shape(
      surface(23, 7, (u, v) => {
        const w = sin(PI * u)
        return [
          s * v * w * (ivory ? 0.046 : 0.125),
          u,
          (1 - v) * w * 0.071 + (ivory ? 0 : 0.215 * u ** 5 - 0.121 * w),
        ]
      }),
      ivory ? (s < 0 ? 0xffecd8 : 0x845c62) : s < 0 ? 0x4e0218 : 0xbe062b,
    )
  }
  b.gem(0, 0.49, 0.051, 0.067, 0.17, gilt)
  b.gem(0, 0.49, 0.074, 0.053, 0.147, ivory ? red : night)
  return b.finish()
}
function regalia(parent, pipe) {
  const high = new T.Group()
  parent.add(high)
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { heroView: pipe.heroView },
    vertexShader: `
   varying vec3 view,dye,n;
   void main(){
    vec4 pos=modelViewMatrix*vec4(position,1.);
    view=pos.xyz;dye=color;n=normalMatrix*normal;
    gl_Position=projectionMatrix*pos;
   }`,
    fragmentShader: `varying vec3 view,dye,n; uniform vec3 heroView;
    void main(){
      vec2 dl=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
      if(view.z>heroView.z-.51&&length(dl*vec2(1.,.65))<.82)discard;

      float f=abs(normalize(n+vec3(.00001)).z);
      gl_FragColor=vec4(dye*(.4+f*.82)+vec3(.82,.31,.081)*pow(max(.0001,1.-f),4.),1.);
    }`,
  })
  const parts = [finial(false), finial(true)].map((g) => {
    const m = new T.Mesh(g, mat)
    m.renderOrder = 3
    high.add(m)
    return m
  })
  return (a, p, age) => {
    for (const m of parts) m.visible = false
    const k = smooth(-0.52, -0.18, age) * (1 - smooth(0.135, 0.447, age))
    if (!p || p.canceled || !k || p.petals) return
    for (const q of p.nodes) {
      const m = parts[+q.white]
      const aim = p.knot && p.aligned ? p.knot : p
      const s = sin(q.yaw),
        c = cos(q.yaw)
      const d = (aim.x - q.x) * c - (aim.z - q.z) * s
      const impact = smooth(-0.154, 0.0, age)
      const lift = smooth(0.09, 0.52, age)
      const length = q.white ? (p.knot ? 6.64 : 5.35) : p.rim ? 5.81 : 4.92
      const h = q.white ? 3.49 * (1 - impact) + lift * 1.04 : -length * (1 - impact)
      m.visible = true
      m.position.set(aim.x - c * d, 0.09 + h, aim.z + s * d)
      m.rotation.set(
        q.white ? -0.16 + 0.15 * lift : -0.23 + 0.28 * lift,
        a.view + 0.32 * sin(age * 4.3),
        q.white ? 0.22 : -0.36,
        'YXZ',
      )
      m.scale.setScalar(k * length)
    }
  }
}

export function duet(parent, root, pipe, boss, grain) {
  const metal = regalia(root, pipe)
  const group = new T.Group()
  parent.add(group)
  group.name = 'Eternal Sisterhood • enamel'
  const uniforms = {
    t: { value: 0 },
    still: { value: 0 },
    depthMap: pipe.depth,
    viewport: pipe.size,
    base: pipe.sceneColor,
    heroView: pipe.heroView,
    grain: { value: grain },
  }
  const mat = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const claw = stream(group, tool(0), mat, 36, 4),
    lance = stream(group, tool(1), mat, 30, 4),
    slash = stream(group, tool(2), mat, 8, 6),
    chips = stream(group, tool(3), mat, 92, 5)
  const batches = [claw, lance, slash, chips]
  const o = new T.Object3D(),
    c = new T.Color(),
    chord = {}
  function put(m, x, y, z, yaw, pitch, roll, width, depth, len, ivory, age, spine = 0) {
    if (width < 0.001 || len < 0.002 || m.count >= m.instanceMatrix.count) return
    o.position.set(x, y, z)
    o.rotation.set(pitch, yaw, roll, 'YXZ')
    o.scale.set(width, depth, len)
    o.updateMatrix()
    m.setMatrixAt(m.count, o.matrix)
    m.setColorAt(m.count++, c.setRGB(+ivory, age, spine))
  }
  function strike(q, p, f, age, reduced) {
    const a = f.cast,
      white = q.white,
      sign = white ? -1 : 1,
      yaw = q.yaw
    const S = sin(yaw),
      C = cos(yaw)
    path(q, chord)
    const { x, z, length: L } = chord
    const stalk = white ? boss.sisterTip : boss.tip
    const ratchet = p.knot && !p.locked ? 0.52 : 1
    // Counterpoints grow directly from the moving blade tips.
    const wind = (smooth(-1.19, -0.34, age) - smooth(-0.16, 0.055, age)) * ratchet
    if (wind && stalk) {
      for (let i = -1; i <= 1; i++) {
        const k = (i === 0 ? 1 : 0.51) * wind
        put(
          lance,
          stalk.x + f.ox,
          stalk.y,
          stalk.z + f.oz,
          yaw + PI + i * 0.31,
          -0.51 - 0.36 * i,
          0.61 * i + a.t * 0.54,
          k * 0.28,
          k * 0.73,
          k * (white ? 3.88 : 2.86),
          white,
          0,
        )
      }
    }
    if (age < -0.2 || age > 0.78) return
    // Release follows the character across the chord, with the cutting
    // edge held fully open for 82ms around the gameplay sample.
    const rise = smooth(-0.157, -0.019, age),
      leave = smooth(0.082, 0.45, age)
    const force = rise * (1 - leave)
    const step = min(1, 0.013 + rise * 1.04)
    const focus = p.knot && p.aligned ? p.knot : p
    const along = max(0.045, min(0.955, ((focus.x - x) * S + (focus.z - z) * C) / L))
    const scale = p.kind === 'scissors' ? 0.81 : p.rim ? 1.14 : 1
    const y = white ? 1.93 : 0.71
    // One full-length spine. Pitch the descending ivory stroke into the
    // rose. Crimson is an ascending draw cut close to the stage.
    const pitch = Math.atan2(white ? 1.61 : -0.74, L)
    put(
      slash,
      x,
      y + leave * 0.38,
      z,
      yaw,
      pitch,
      sign * 0.57,
      force * q.r * 0.55,
      force * 1.28,
      L * step,
      white,
      age,
      1,
    )
    const n = p.rim ? 3 : 2
    for (let i = 0; i < n; i++) {
      const side = (i % 2 ? 1 : -1) * sign,
        h = i === 0 ? 1 : 0.58
      const k =
        (smooth(-0.147 + i * 0.014, 0.004 + i * 0.01, age) -
          smooth(0.093 + i * 0.009, 0.51 + i * 0.025, age)) *
        h *
        scale
      const flex = (white ? -0.08 : 0.12) * side
      const w = (i === 0 ? 0.05 : 0.26 + 0.104 * i) * q.r * side
      const u = i === 0 ? 0.013 : 0.072 * i
      const length = (0.965 - u - 0.046 * i) * L
      const high = white ? (i === 0 ? 2.85 : 1.79 - 0.11 * i) : 0.14
      put(
        white ? lance : claw,
        x + S * u * L + w * C,
        high * k + 0.12,
        z + C * u * L - w * S,
        yaw + flex * 0.23,
        Math.atan2((white ? high * 0.82 : -1.92) * k, length),
        side * (white ? 0.79 : 1.11),
        q.r * (white ? 0.48 : 0.58) * k,
        (white ? 2.75 : 3.21) * k,
        length * step,
        white,
        age,
      )
    }
    // Invert the silhouette on the reply. Kurome prises up a raked
    // bramble, Akame nails the thread down from above. Stagger the outer
    // barbs so the heaviest hook arrives first at the tracked position.
    const pairs = p.kind === 'scissors' ? 1 : p.rim ? 3 : 2
    for (let i = -pairs; i <= pairs; i++) {
      if (i === 0) continue
      const index = abs(i),
        side = i < 0 ? -1 : 1
      const dist = index / pairs
      const u = along + (i < 0 ? along : 1 - along) * dist * side * 0.78
      const lag = dist * 0.066
      const opened = smooth(-0.113 + lag, 0.006 + lag, age) - smooth(0.118 + lag, 0.536 + lag, age)
      const power = (1 - 0.59 * dist) * opened * scale
      const high = (white ? (p.knot ? 5.29 : 4.18) : p.rim ? 4.65 : 4.02) * power
      const rake = (white ? 1.14 : 3.81) * power
      const w = q.r * 0.29 * side
      const x0 = x + S * u * L + w * C,
        z0 = z + C * u * L - w * S
      const bow = yaw + side * (0.22 + 0.052 * index)
      if (white) {
        // Drop a blade point first. The tang separates from the steel on release.
        const gap = (1 - opened) * 1.48
        put(
          lance,
          x0 - sin(bow) * rake,
          high + 0.19 + gap,
          z0 - cos(bow) * rake,
          bow,
          Math.atan2(high, rake),
          side * 0.83,
          0.72 * power,
          1.45 * power,
          Math.hypot(high, rake),
          true,
          age,
          -1,
        )
        for (let j = -1; j <= 1; j += 2)
          put(
            claw,
            x0 - sin(bow) * rake * 0.76,
            0.69 * high + gap,
            z0 - cos(bow) * rake * 0.76,
            yaw + j * 1.68,
            -0.57,
            j * 1.1,
            0.16 * power,
            0.39 * power,
            1.6 * power,
            true,
            age,
            -1,
          )
      } else {
        put(
          claw,
          x0,
          0.12,
          z0,
          bow,
          -Math.atan2(high, rake),
          side * 0.62,
          0.96 * power,
          2.88 * power,
          Math.hypot(high, rake),
          false,
          age,
          -1,
        )
        put(
          lance,
          x0,
          0.09,
          z0,
          bow - side * 0.38,
          -1.21,
          side * 0.4,
          0.39 * power,
          1.46 * power,
          high * 0.87,
          false,
          age,
          -1,
        )
      }
    }
    // Fracture starts at the actual crossing / place the cord was cut.
    // Seeded radial fans lean along the cut, then fall under gravity.
    const rays = reduced ? 7 : p.kind === 'scissors' ? 9 : p.knot ? 15 : 12
    const burst = age + 0.043
    for (let i = 0; i < rays; i++) {
      const rnd = 0.5 + 0.5 * sin(i * 49.72 + p.index * 3.12)
      const h = burst - 0.106 * rnd
      if (h < 0) continue
      const side = i % 2 ? 1 : -1
      const k = (smooth(0, 0.064, h) - smooth(0.109, 0.57, h)) * (0.29 + 0.81 * rnd)
      const u = min(0.94, max(0.06, along + sin(i * 71.5) * (0.035 + 0.38 * rnd ** 2)))
      const w = side * q.r * (0.13 + h * (0.37 + 0.68 * rnd))
      const height = max(0.12, 0.24 + h * (3.63 + 4.21 * rnd - 10.2 * h))
      const straight = i % 4 === 0 ? -0.15 : -0.98
      put(
        chips,
        x + S * L * u + w * C,
        height,
        z + C * L * u - w * S,
        yaw + side * (0.146 + h * 0.39) + (i % 3 ? 0 : PI),
        straight + 0.29 * sin(i * 4.21) + h * 0.78,
        i * 2.42 + h * 2,
        k * (0.211 + 0.24 * rnd),
        k * 0.78,
        k * (1.36 + 3.8 * (1 - rnd)) * scale,
        white,
        age - 0.03,
        -1,
      )
    }
    // The last glints flake up from the crossing itself, not the rim.
    if (p.kind === 'scissors' || (p.knot && p.cut)) {
      const k = smooth(-0.018, 0.055, age) - smooth(0.12, 0.455, age)
      const cx = x + S * along * L,
        cz = z + C * along * L
      put(slash, cx, 0.12, cz, yaw, -1.34, sign * 0.9, k * 0.29, k * 0.55, k * 6.24, white, age, 1)
    }
  }
  return (f, reduced) => {
    const a = f.cast
    group.visible = a?.id === 'sisters' && a.t < 26.1
    if (!group.visible) {
      metal(null, null, 1)
      return
    }
    const last = a.marks[a.fired - 1]
    const active = f.current && a.t > f.current.time - 0.53 ? f.current : last
    metal(a, active, active ? a.t - active.time : 1)
    uniforms.t.value = a.t
    uniforms.still.value = +!!reduced
    for (const b of batches) b.count = 0
    for (let j = max(0, a.fired - 1); j <= a.fired; j++) {
      const p = a.marks[j]
      if (!p || p.canceled || p.petals) continue
      for (const q of p.nodes) strike(q, p, f, a.t - p.time, reduced)
    }
    for (const b of batches) {
      b.visible = b.count > 0
      if (b.visible) b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true
    }
  }
}
