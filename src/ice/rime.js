import * as T from 'three'
import transmission from './rime.bin?url&inline'
import { rng } from '../mesh'
import { rim } from '../rift/duel'
import { smooth } from '../combat'

// 0 → 1 grows through the lake, 1 holds, 1 → 2 translates the intact
// crystal down. At the end the caller can release the instance.
export function icePhase(t, start, full, lower, end) {
  if (t >= end) return 0
  return smooth(start, full, t) + smooth(lower, end, t)
}

// A tumbling fragment has a long thin leading edge, two chipped corners,
// a thick heel and a bevel on the back. Its two sides flash at different times.
export function rimeChip() {
  const g = new T.BufferGeometry()
  const outline = [
    [-0.19, -0.92],
    [0.48, -0.59],
    [0.84, -0.24],
    [0.4, 0.29],
    [-0.48, 1],
    [-0.63, 0.21],
    [-0.89, -0.28],
  ]
  const pos = [],
    indices = []
  for (const [x, y] of outline) pos.push(x, y, 0.14 * x - 0.15 * y)
  pos.push(-0.27, -0.31, 0.58, 0.12, 0.09, -0.48)
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7
    indices.push(i, j, 7, j, i, 8)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Three sets of UV tints measured across the supplied ice faces. See
// work/IceQueen/rime.mjs. Unpack once per stage, shared by all three casts.
export function rimeMap() {
  const bytes = atob(transmission.split(',')[1])
  const texels = new Uint8Array(256 * 256 * 4)
  for (let i = 0, j = 0; i < bytes.length;) {
    texels[j++] = bytes.charCodeAt(i++)
    texels[j++] = bytes.charCodeAt(i++)
    texels[j++] = bytes.charCodeAt(i++)
    texels[j++] = 255
  }
  const texture = new T.DataTexture(texels, 256, 256)
  texture.generateMipmaps = texture.needsUpdate = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  return { value: texture }
}

// Roots and tips in the splayed fan. Z separates the front chips, the
// massive oblique crystal, and the two cold spires rising behind it.
// Root XZ, tip XYZ, half width, tint panel, rotation about long axis.
const cluster = [
  [-0.056, -0.018, -0.408, 1, -0.054, 0.122, 0, 0],
  [0.021, -0.104, 0.044, 0.691, -0.11, 0.068, 2, -0.12],
  [-0.101, 0.004, -0.457, 0.449, 0.041, 0.074, 0, 0.21],
  [0.065, -0.038, 0.261, 0.469, -0.056, 0.059, 2, 0.54],
  [0.024, 0.116, -0.108, 0.358, 0.163, 0.072, 1, 0.04],
  [0.018, 0.03, 0.04, 0.45, 0.056, 0.051, 1, -0.4],
  [-0.141, 0.012, -0.446, 0.234, 0.091, 0.051, 2, 0.31],
  [0.119, 0.055, 0.383, 0.245, 0.102, 0.048, 0, -0.45],
  [-0.092, 0.121, -0.217, 0.159, 0.173, 0.04, 1, 0.43],
  [0.105, 0.071, 0.167, 0.161, 0.192, 0.039, 2, 0.32],
  [-0.072, -0.118, -0.188, 0.397, -0.36, 0.075, 1, 1.43],
  [0.115, -0.123, 0.271, 0.241, -0.291, 0.054, 0, 1.89],
]

export function rimeCluster(small, throne = false) {
  const pos = [],
    tag = [],
    paint = [],
    index = []
  const rand = rng(200171)
  const root = new T.Vector3(),
    axis = new T.Vector3(),
    across = new T.Vector3(),
    front = new T.Vector3()
  function vertex(x, y, z, kind, id, t, edge, u = 0, panel = 0, depth = 0) {
    pos.push(x, y, z)
    tag.push(kind, id, t, edge)
    paint.push(u, panel, depth)
  }
  // The stone is broadest just below its shoulders. Three oblique planes
  // break the top at different heights. No circumferential cap or collar.
  const faces = [
    [-1, 0, 0.786],
    [-0.48, 0.74, 0.722],
    [0.055, 0.91, 0.818],
    [0.69, 0.61, 0.768],
    [1, 0, 0.816],
    [0.38, -0.61, 0.726],
    [-0.16, -0.86, 0.795],
    [-0.76, -0.53, 0.743],
  ]

  // Section knots at the two fractures on the dominant blade. The depth
  // ridge is biased towards the trailing edge instead of running centrally.
  const cuts = [
    [
      [-0.8, 0.401],
      [-0.58, 0.361],
      [-0.12, 0.286],
      [0.42, 0.342],
      [0.91, 0.337],
    ],
    [
      [-0.94, 0.756],
      [-0.74, 0.727],
      [-0.34, 0.7],
      [0.32, 0.695],
      [1, 0.74],
    ],
    [
      [-0.55, 0.856],
      [-0.41, 0.809],
      [-0.19, 0.785],
      [0.33, 0.801],
      [0.73, 0.799],
    ],
    [
      [-0.24, 0.937],
      [-0.135, 0.91],
      [0.09, 0.866],
      [0.259, 0.89],
      [0.385, 0.898],
    ],
  ]
  function spire(id, x, z, tx, ty, tz, r, panel, twist) {
    root.set(x, 0, z)
    axis.set(tx - x, ty, tz - z)
    const length = axis.length()
    axis.normalize()
    across.set(axis.y, -axis.x, 0).normalize().applyAxisAngle(axis, twist)
    front.crossVectors(across, axis)
    const count = id >= 12 ? 5 : small && id > 1 ? 6 : 8
    const ring = count + 1
    const start = pos.length / 3
    const cut = 0.018 * (rand() - 0.5)
    const shoulder = rand() * 0.044 - 0.05
    const tip = id === 0 ? 0 : (rand() - 0.5) * 0.52
    const rings = id === 0 ? 5 : 4
    for (let level = 0; level <= rings; level++) {
      for (let j = 0; j <= count; j++) {
        const q = j % count
        const i = Math.round((q * 8) / count)
        const [u, v, y] = faces[i]
        const plane = y + shoulder + 0.045 * (id % 2 ? u : -u)
        let height =
          level === 0
            ? -0.14
            : level === 1
              ? 0.41 + cut + 0.052 * v
              : level === 2
                ? plane
                : level === 3
                  ? 0.886 + 0.023 * u + 0.027 * v
                  : 1
        let width =
          level === 0
            ? 0.52
            : level === 1
              ? 0.94
              : level === 2
                ? 1
                : level === 3
                  ? 0.545 + 0.045 * v - 0.037 * u
                  : 0
        let side = width * u + tip * height * height
        let t = level === 0 ? 0 : level === 1 ? 0.37 : level === 2 ? 0.76 : level === 3 ? 0.89 : 1
        if (id === 0) {
          if (level === rings) {
            height = 1
            width = side = 0
            t = 1
          } else if (level) {
            const knot = cuts[level - 1][i > 4 ? 8 - i : i]
            side = knot[0]
            height = knot[1] + (i > 4 ? 0.031 * (i - 6) : 0)
            width = [0, 0.9, 1, 0.72, 0.41][level]
            t = [0, 0.37, 0.76, 0.85, 0.94][level]
          }
        }
        const a = r * side
        const b = r * (width * v + (level === 2 ? 0.074 * u : 0) - height * 0.19)
        const h = length * height

        const back = j > count / 2
        const textureU = back ? ((count - j) * 2) / count : (j * 2) / count
        vertex(
          root.x + h * axis.x + a * across.x + b * front.x,
          h * axis.y + a * across.y + b * front.y,
          root.z + h * axis.z + a * across.z + b * front.z,
          9,
          id,
          t,
          j,
          textureU,
          panel,
          v,
        )
        if (!level || !j) continue
        const k = start + level * ring + j
        index.push(k - ring - 1, k - ring, k - 1)
        if (level < rings) index.push(k - 1, k - ring, k)
      }
    }
  }
  if (throne) {
    // Start high above the centre, then fan the rear and front banks
    // out from it. The top remains clear above the Queen's silhouette.
    spire(1, 0, -0.11, 0, 1, -0.23, 0.0615, 2, -0.07)
    const ranks = [
      [0.21, 0.903, 0.063],
      [0.435, 0.864, 0.052],
      [0.588, 0.709, 0.061],
      [0.765, 0.571, 0.049],
      [0.768, 0.348, 0.061],
      [0.751, 0.184, 0.049],
    ]
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < ranks.length; i++) {
        const [tip, height, r] = ranks[i]
        const foot = 0.046 + 0.044 * i
        spire(2 + 2 * (i % 5), side * foot, -0.073, side * tip, height, -0.154, r, i % 3, 0.44 * side * i)
        if (!small || i % 2 === 0)
          spire(
            3 + 2 * (i % 4),
            side * (foot + 0.027),
            -0.128,
            side * (tip - 0.087),
            height * (i % 2 ? 0.93 : 1.036),
            -0.315,
            r * 0.82,
            (i + 1) % 3,
            1.2 * i,
          )
        spire(
          6,
          side * (foot + 0.061),
          0.028,
          side * (tip * 0.84 + 0.059),
          height * 0.68,
          0.104,
          r * 0.92,
          (i + 1) % 3,
          0.59 * i,
        )
        if (i < 5)
          spire(
            7,
            side * (0.66 * foot + 0.057),
            0.09,
            side * (0.225 + 0.083 * i),
            (0.24 - 0.038 * i) * (0.86 + 0.53 * rand()),
            0.136,
            0.038,
            i % 3,
            0.19 * i,
          )
      }
    }
  } else {
    for (let i = 0; i < (small ? 8 : cluster.length); i++) {
      const [x, z, tx, ty, tz, r, panel, roll] = cluster[i]
      spire(i, x, z, tx, ty, tz, r, panel, roll)
    }

    // Short chips bridge the large planes to the granulated foot.
    for (let i = 0; i < (small ? 6 : 13); i++) {
      const a = i * 2.39996 + rand() * 0.43
      const x = Math.cos(a),
        z = Math.sin(a)
      spire(
        i + 12,
        0.139 * x,
        0.112 * z,
        (0.179 + 0.101 * rand()) * x,
        0.038 + 0.105 * rand(),
        (0.159 + 0.09 * rand()) * z,
        0.021 + 0.024 * rand(),
        i % 3,
        a,
      )
    }
  }
  // Crushed pebbles interlock in three depth layers around the base.
  // A lumpy lip catches the light above the powder, below the large cuts.
  function stone(x, z, w, r, y, kind, seed, count) {
    const base = pos.length / 3,
      phase = rand() * 6.28
    for (let ring = 0; ring < 2; ring++) {
      for (let j = 0; j < count; j++) {
        const a = phase + (6.2831853 * (j + 0.11 * ring)) / count
        const scale = (ring ? 0.79 : 1) * (0.71 + 0.48 * rand())
        const h = ring ? (0.21 + 0.59 * rand()) * y : -0.006
        const k = base + ring * count + j
        vertex(
          x + Math.cos(a) * w * scale,
          h,
          z + Math.sin(a) * r * scale,
          kind,
          seed,
          ring ? 0.54 : 1,
          j,
        )
        const next = base + ((j + 1) % count)
        if (ring) index.push(k - count, k, next, k, next + count, next, k, base + count * 2, next + count)
      }
    }
    vertex(x + w * 0.23, y, z - r * 0.23, kind, seed, 0, 0)
  }
  stone(
    0,
    0,
    throne ? 0.51 : 0.423,
    throne ? 0.223 : 0.259,
    throne ? 0.046 : 0.037,
    11,
    0.1,
    small ? 14 : 24,
  )
  for (let i = 0; i < (small ? 22 : throne ? 104 : 49); i++) {
    const a = i * 2.39996
    const radius = Math.sqrt(0.18 + 0.96 * rand())
    const w = (0.026 + 0.038 * rand() ** 2) * (1.28 - 0.51 * radius) * (throne ? 0.71 : 1)
    stone(
      (throne ? 0.444 : 0.338) * radius * Math.cos(a),
      (throne ? 0.208 : 0.243) * radius * Math.sin(a),
      w * 1.48,
      w * 1.18,
      w * (0.72 + 1.05 * rand()),
      10,
      rand(),
      small ? 5 : 7,
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('carve', new T.Float32BufferAttribute(tag, 4))
  geometry.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export const rimeCut = `
  albedo=instanceColor;
  float seed=fract(albedo.b);
  if(band.x<9.5){
    float id=band.y;
    float turn=fract(seed*1.63+.319*id);
    float shift=fract(seed*2.16+.747*id);
    float rank=step(.5,id);
    float crown=step(8.,albedo.b);
    // Preserve the proportions of the two hand-cut fans at her feet.
    float pair=step(7.,albedo.b)-crown;
    float loosen=(.095+.094*rank)*(1.-.81*crown-pair);
    // Small crystals break through later and disappear first. Their roots
    // remain planted while their tips spread away from the first break.
    float load=smoothstep(.02,.85,albedo.x);
    p.y*=1.+loosen*(turn-.5)*1.8-rank*(1.-load)*.27;
    p.x+=p.y*((shift-.5)*loosen+.026*(seed-.5));
    p.z+=p.y*(turn-.5)*.29*(1.-pair);
    if(crown>.5){
      float lag=smoothstep(.0,.77,abs(p.x));
      p.y*=1.-.58*lag*(1.-load);
    }else if(pair<.5){
      // Change the balance of the fan between neighbouring outcrops.
      float reach=fract(seed*17.43);
      p.y*=1.+(reach-.48)*.26*(rank-.41);
      p.x*=.96+.26*(seed-.46);
    }
    model=color;
  }else {
    p.xz*=.951+.12*seed;
    model=p;
  }
  // Only non-damaging scenery has a material tag below two.
  if(albedo.b<2. && tornado>0.)p.y-=1.19*lowerShore((modelMatrix*instanceMatrix[3]).xz);
`

export const rimeGlass = `
  float seed=fract(albedo.b);
  float outer=1.-step(2.,albedo.b);
  if(outer<.5&&length(wp.xz+offset)>${(rim + 0.01).toFixed(2)})discard;
  vec3 face=normalize(cross(dFdx(wp),dFdy(wp))+vec3(.00000001));
  if(dot(face,v)<0.)face=-face;
  vec3 N=normalize(mix(face,n,.12)+vec3(1.e-5));
  vec3 L=vec3(-.44,.71,.55);
  float top=.5+.5*dot(N,L);
  vec3 reflected=reflect(-v,N);
  if(band.x>9.5){
    if(outer>.5)discard;
    vec2 st=model.xz*1.64+.31*model.y+seed;
    vec4 base=texture2D(frost,st);
    vec4 clump=texture2D(frost,st*3.51);
    float grit=dot(clump.gba,vec3(.38,.47,.15));
    float drift=dot(base.gba,vec3(.36,.29,.35));
    if(band.x>10.5){
       float dust=.44+drift*.43+grit*.45-band.z;
       if(dust<.01)discard;
       float shade=smoothstep(.21,.93,band.z+.42*(grit-.5));
       vec3 snow=mix(vec3(.036,.082,.19),vec3(.65,.79,1.03),shade*(.37+.49*drift+.24*grit));
       c=mix(texture2D(sceneMap,uv).rgb*.68,snow*vec3(.65,.77,.93),smoothstep(.0,.27,dust)*.91);
    }else{
       float mixIce=smoothstep(.45,.71,band.y*.85+.16*grit);
       float scatter=clamp(.26+.52*top+.24*drift-.37*band.z+.12*grit,0.,1.);
       c=mix(vec3(.019,.059,.19),mix(vec3(.41,.67,1.03),vec3(.88,.93,1.08),mixIce),scatter*scatter);
       c*=.29+.33*grit+.32*base.g+.52*max(.0,n.y);
       c+=vec3(.091,.16,.29)*smoothstep(.49,.72,grit)*(.57+base.b);
       c+=vec3(.41,.62,.87)*(.056*grit+.28*pow(max(.0001,top),19.));
    }
  }else{
    float id=band.y;
    float t=clamp(band.z,0.,1.);
    float kind=floor(model.y+.5);
    float width=kind<.5?121.:57.;
    float begin=kind<.5?3.5:kind<1.5?131.5:195.5;
    float u=clamp(model.x,0.,1.);
    vec2 plane=vec2(u*.26,t)+vec2(id*.38,seed);
    vec4 crack=texture2D(frost,plane*.67);
    // Light encoded across the actual cut, plus a lower layer seen
    // through it. Opposite walls of the crystal have different normals.
    vec2 st=vec2(begin+u*width,.5+255.*t)/256.;
    vec3 sheet=texture2D(iceTint,st).rgb;
    vec2 deep=vec2(clamp(u+.21*reflected.x,.01,.99),clamp(t+.103*reflected.y+.044*(crack.b-.5),.01,.99));
    vec3 lower=texture2D(iceTint,vec2(begin+deep.x*width,.5+255.*deep.y)/256.).rgb;
    // A separate run of tints across the thickness of the cut. The long
    // side and the back have independent crystal planes, so the colour
    // at the edge never doubles up into a reflected stripe.
    float side=smoothstep(.46,.89,abs(u*2.-1.));
    float crossU=clamp(.44+.54*model.z+.061*(crack.b-.5),.02,.98);
    float crossV=clamp(t+.16*model.z-.05-.059*seed,0.,1.);
    vec3 flank=texture2D(iceTint,vec2(3.5+crossU*121.,.5+255.*crossV)/256.).rgb;
    sheet=mix(sheet,flank,side*(.98-.55*smoothstep(.73,.99,t)));
    float bend=.032+.067*crack.g;
    vec3 s=sheet*sheet*mix(vec3(.84,.76,.79),vec3(1.02,1.,1.04),smoothstep(.46,.87,sheet.r));
    vec3 core=mix(s,lower*lower,bend*(1.-smoothstep(.57,.97,t)));
    float sky=.5+.5*reflected.y;
    float wrap=sq(1.-clamp(dot(N,v),.0,1.));
    float tone=.63+.33*top+.26*(sky-.5)-.18*side;
    float rimLight=exp(-abs(reflected.y-.35*reflected.x-.33*reflected.z-.35)*12.);
    float breakage=pow(max(.0001,1.-crack.r),8.);
    float notch=abs(fract(band.w+.5)-.5);
    float polish=exp(-notch*74.);
    float glint=pow(max(.0001,dot(reflected,L)),32.);
    vec3 lake=texture2D(sceneMap,clamp(uv+reflected.xy*.031,.002,.998)).rgb;
    vec3 white=vec3(.88,1.,1.19);
    float exposed=smoothstep(.55,.93,t+.058*(crack.b-.5));
    float joint=smoothstep(.64,.89,t)*(1.-smoothstep(.84,.98,t));
    float frostCap=smoothstep(.48,.8,sheet.r+.075*(crack.g-.5));
    float prism=fract(id*.746+seed*.39);
    float streak=exp(-abs(u-.24-.19*reflected.z)*8.)*exp(-abs(t-.53-.12*reflected.y)*9.);
    vec4 dust=texture2D(frost,plane*vec2(1.28,1.53)+.021*reflected.xy);
    float mote=smoothstep(.58,.84,dust.b)*smoothstep(.86,.98,dust.a);
    c=core*vec3(1.04,1.,1.)*tone;
    float baseHeight=1.-smoothstep(.08,.54,t);
    c=mix(c,vec3(.014,.064,.216)*(.34+.76*crack.g+.78*crack.b),.56*baseHeight);
    float caustic=exp(-abs(t-.49+.17*u-.046*crack.g)*7.);
    c+=vec3(.0,.126,.191)*caustic*(.12+.67*crack.g);
    c+=min(lake,vec3(.63))*(.018+.054*sky)*vec3(.54,.78,1.);
    c+=vec3(.019,.148,.25)*streak*(.36+prism);
    c+=white*(.029*breakage*joint+.036*rimLight+.17*wrap+.135*polish);
    c+=white*(frostCap*(.027+.061*top)+.019*exposed+.31*glint);
    vec4 flakeDust=texture2D(frost,plane*vec2(.391,.575));
    float flurry=(1.-smoothstep(.036,.132,flakeDust.g))*smoothstep(.25,.69,flakeDust.b);
    float flakes=(1.-smoothstep(.033,.124,dust.g))*smoothstep(.31,.81,dust.b);
    c+=vec3(.7,.89,1.)*(.68*flurry+.53*flakes+.014*crack.g);
    if(albedo.b>8.)c+=vec3(.007,.037,.083)*(1.-abs(.5-t))*(.64+crack.b);
    c+=white*(.29*mote+.1*albedo.y*(.14+polish+frostCap));
    c+=vec3(.008,.031,.061)*exp(-max(0.,wp.y)*7.);
    c*=.78+.22*albedo.x;
    c*=vec3(.84,.91,1.)+.12*smoothstep(.44,.92,sheet.r);
    // A single caustic runs up each newly formed Solstice blade.
    // Its intensity is gated by the strike age so it cannot replay on melt.
    if(albedo.b>=5. && albedo.b<6. && albedo.y>0.){
      float front=1.03*albedo.x+.17+.14*(crack.g-.5)+.11*(prism-.5);
      float crest=exp(-abs(t-front)*10.);
      float cut=.17+.32*frostCap+.53*wrap+.82*polish+.29*exposed;
      c+=albedo.y*(vec3(.083,.37,.69)*cut+vec3(.83,1.59,2.06)*crest*(.48+cut));
    }
    c=mix(c,c*vec3(.13,.23,.33)+vec3(.01,.025,.056),outer);
  }
`
