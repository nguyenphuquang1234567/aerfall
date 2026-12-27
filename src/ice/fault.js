import * as T from 'three'
import { rng, TAU } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { enamel, exhibit } from './enamel'
const { sin, cos, max, hypot } = Math

// Each blade has a long shaft, a fractured shoulder, an oblique crown and
// a sharp point. The far faces are projected through the near ones in ice.
function formation(small, kind) {
  const pos = [],
    paint = [],
    tag = [],
    roots = [],
    tips = [],
    indices = []
  const rand = rng(kind === 'crown' ? 51863 : kind === 'bank' ? 15527 : 80773)
  function spire(x, z, X, Y, Z, w, delay = 0) {
    if (kind === 'lane') {
      // Enlarge each prism about its own root. Keep the gap between the
      // two seams and the length of the warning independent of its height.
      Y *= 1.64
      X *= 1.11
      Z *= 1.36
      w *= 1.51
    } else if (kind === 'crown') {
      // Turn the tall fan down the long axis of the final mark. A
      // second pair of shoulders fills its sides without reducing height.
      const oldX = x,
        lean = X
      x = z
      z = oldX
      X = Z
      Z = lean
    } else if (kind === 'bank') {
      const lean = Math.min(1, (0.59 * Y) / max(0.001, hypot(X, Z)))
      X *= lean
      Z *= lean
      w = Math.min(w, 0.235 * Y)
    }
    const n = small ? 6 : 8,
      seed = rand(),
      phase = TAU * rand()
    const H = hypot(X, Y, Z),
      dx = X / H,
      dy = Y / H,
      dz = Z / H
    const length = hypot(dy, dx),
      ca = dy / length,
      sa = -dx / length
    const ring = (level, r, cut, rot, twist) => {
      const start = pos.length / 3
      for (let j = 0; j <= n; j++) {
        const a = phase + (TAU * j) / n + rot
        const v = level + cut * (0.74 * cos(a + twist) + 0.26 * sin(3 * a + twist))
        const u = cos(a) * w * r * (1 + 0.081 * sin(3 * a + seed * 34))
        const b = sin(a) * w * r * (0.81 + 0.12 * sin(2 * a))
        pos.push(
          x + X * v + u * ca - (b * dz * dx) / length,
          Y * v + u * sa - (b * dz * dy) / length,
          z + Z * v + b * length,
        )
        paint.push((1 + cos(a)) * 0.5, (1 + sin(a)) * 0.5, seed)
        tag.push(j / n, v, delay, w)
        roots.push(x, z, Y, H)
        if (kind !== 'lane') tips.push(X, Z)
        if (level > 0 && j < n) {
          const k = start + j
          indices.push(k - n - 1, k - n, k + 1, k - n - 1, k + 1, k)
        }
      }
    }
    ring(-0.22, 0.56, 0.02, 0, 0)
    ring(0.17, 0.84, 0.12, 0.03, 0)
    ring(0.54, 1, 0.11, -0.063, 1)
    ring(0.74, 0.93, 0.13, 0.065, 2 + seed * 5)
    ring(0.85, 0.69, 0.089, 0.26, 1 + seed)
    ring(1, 0, 0, 0.28, 1)
  }
  // Measured tip positions in the fan at 8.75s, normalised by fan height.
  if (kind === 'crown') {
    spire(0, -0.06, 0, 5.75, 0, 0.48, 0.014)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 17; j++) {
        const along = (j - 8) * 0.47
        const shoulder = Math.sqrt(1 - (along / 5.5) ** 2)
        const reach = (1.24 + rand() * 0.78) * shoulder
        spire(
          along * 0.77,
          side * reach * 0.59,
          along * 0.26,
          (1.84 + rand() * 2.39) * shoulder,
          side * (2.91 * shoulder - reach * 0.59),
          0.24 + rand() * 0.24,
          0.026 + rand() * 0.073,
        )
      }
      for (const [x, h, w] of [
        [0.18, 0.81, 0.28],
        [0.214, 0.901, 0.32],
        [0.33, 0.74, 0.38],
        [0.435, 0.88, 0.415],
        [0.586, 0.74, 0.38],
        [0.77, 0.603, 0.394],
        [0.771, 0.334, 0.29],
        [0.49, 0.273, 0.282],
        [0.756, 0.153, 0.215],
      ]) {
        const base = side * (x * 2.46 + 0.18)
        spire(base, rand() * 0.56, side * x * 5.73 - base, h * 5.73, rand() - 0.4, w, x * 0.052)
      }
      for (let j = 0; j < (small ? 14 : 31); j++) {
        const x = rand(),
          base = 0.27 + 2.79 * x
        const h = (0.73 + 0.27 * rand()) * (4.91 - 3.18 * x * x)
        spire(
          side * base,
          -0.62 + rand() * 0.81,
          side * x * (1.18 + rand() * 0.68),
          h,
          -0.24 - rand(),
          0.13 + 0.21 * rand(),
          0.024 + rand() * 0.071,
        )
      }
      for (let j = 0; j < 12; j++) {
        const angle = ((j + 0.26) / 12) * 1.19
        spire(
          side * (1.23 * sin(angle)),
          0.37,
          side * 3.07 * sin(angle),
          3.84 * cos(angle),
          0.56 + rand() * 0.33,
          0.17 + 0.14 * rand(),
          0.04 + 0.05 * rand(),
        )
      }
    }
  } else if (kind === 'bank') {
    // Separate ridges down the long axis. Only their roots follow the
    // ellipse. Even at the far ends of a sweep the spears stand upright.
    for (const [x, z, lean, h, depth, r] of [
      [0.28, -3.62, 0.26, 2.81, -0.67, 0.43],
      [-0.57, -2.49, -0.96, 3.96, -0.93, 0.56],
      [0.43, -1.73, 1.29, 3.07, -0.41, 0.43],
      [-0.92, -0.87, -1.31, 3.44, -0.39, 0.43],
      [-0.24, -0.34, -0.42, 5.58, -0.53, 0.71],
      [0.61, 0.37, 1.17, 4.61, 0.36, 0.58],
      [-0.71, 1.42, -0.91, 3.21, 0.72, 0.49],
      [0.32, 2.38, 0.43, 4.13, 0.51, 0.52],
      [-0.16, 3.56, -0.37, 2.74, 0.98, 0.39],
    ]) {
      const delay = 0.012 * Math.abs(z)
      spire(x, z, lean, h, depth, r, delay)
      for (const side of [-1, 1]) {
        const height = h * (0.51 + 0.26 * rand())
        spire(
          x + side * r,
          z + rand() - 0.5,
          lean * 0.45 + side * height * 0.31,
          height,
          depth + rand() - 0.51,
          r * 0.66,
          delay + 0.047 * rand(),
        )
      }
    }
    for (let j = 0; j < (small ? 36 : 66); j++) {
      const angle = j * 2.39996,
        R = 0.24 + 0.69 * rand() ** 0.64
      const x = 2.61 * R * sin(angle),
        z = 4.45 * R * cos(angle)
      const h = (1.01 + rand() ** 2 * 2.57) * (1.14 - 0.47 * R)
      spire(
        x,
        z,
        h * (0.47 * sin(angle) + 0.22 * (rand() - 0.5)),
        h,
        h * (0.34 * cos(angle) + 0.24 * (rand() - 0.5)),
        0.14 + 0.26 * rand(),
        0.015 + 0.061 * R + 0.043 * rand(),
      )
    }
  } else {
    // Roots are distributed along the actual fault. Each kit of large and
    // small crystals splays mostly down its length, with a little cross-rake.
    function outcrop(z, size, side, yaw) {
      const c = cos(yaw),
        b = sin(yaw)
      function shard(x, q, X, Y, Z, w, d) {
        x *= size * side
        q *= size
        X *= size * side
        Z *= size
        spire(c * x + b * q, z + c * q - b * x, c * X + b * Z, size * Y, c * Z - b * X, w * size, d)
      }
      for (const [x, v, X, Y, Z, w] of [
        [0.17, -0.08, 1.43, 4.48, 0.18, 0.539],
        [-0.23, -0.21, -0.17, 3.29, 0.19, 0.316],
        [-0.6, -0.13, -1.09, 2.35, -0.35, 0.283],
        [0.56, 0.23, 1.4, 2.16, -0.21, 0.301],
        [0.19, 0.39, 0.63, 1.72, 0.74, 0.394],
        [-0.24, 0.46, -0.49, 1.56, 0.75, 0.29],
        [0.57, -0.38, 0.81, 2.78, -0.63, 0.31],
        [-0.71, 0.28, -1.48, 1.24, 0.31, 0.257],
      ])
        shard(x, v, X, Y * (0.89 + 0.22 * rand()), Z, w, 0.043 * rand())
      for (let j = 0; j < (small ? 7 : 17); j++) {
        const a = j * 2.4,
          h = 0.7 + rand() ** 2 * 1.56
        shard(
          0.66 * sin(a),
          0.35 * cos(a),
          sin(a) * h * 0.65,
          h,
          cos(a) * h * 0.56,
          0.11 + 0.164 * rand(),
          0.02 + 0.064 * rand(),
        )
      }
    }
    outcrop(-8.68, 0.51, -1, 1.92)
    outcrop(-5.39, 1.03, 1, 1.17)
    outcrop(-2.39, 0.42, -1, 1.75)
    outcrop(0.06, 0.82, -1, 1.32)
    outcrop(3.15, 0.53, 1, 2.09)
    outcrop(5.82, 0.92, -1, 1.12)
    outcrop(8.87, 0.44, 1, 1.86)
    for (let j = 0; j < (small ? 71 : 149); j++) {
      const sign = j % 2 ? 1 : -1,
        z = rand() * 20.45 - 10.22
      const h = 0.24 + rand() ** 2 * (0.45 + 0.54 * sin(z) ** 2)
      spire(
        (rand() - 0.5) * 1.68,
        z,
        sign * (0.1 + 0.45 * rand()),
        h,
        0.52 * (rand() - 0.44),
        0.076 + rand() * 0.137,
        rand() * 0.055,
      )
    }
  }
  for (let j = 0; j < (small ? 49 : 124); j++) {
    const a = j * 2.3999,
      d = rand() ** 0.6,
      r = 0.056 + 0.15 * rand()
    const x = sin(a) * (kind === 'crown' ? 4.33 : kind === 'bank' ? 2.92 : 1.43),
      z = cos(a) * (kind === 'bank' ? 4.6 : 1.07)
    spire(
      x * d,
      kind === 'lane' ? rand() * 20 - 10 : z * d,
      (x * 0.23 + 0.11) * r * 1.6,
      r * (2.55 - d * 1.67),
      z * r,
      r,
      0.16 * rand() - 0.055,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  for (const [name, data, n] of [
    ['position', pos, 3],
    ['color', paint, 3],
    ['carve', tag, 4],
    ['origin', roots, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, n))
  if (tips.length) geo.setAttribute('tip', new T.Float32BufferAttribute(tips, 2))
  geo.computeVertexNormals()
  return geo
}
const grow = `
  float local=elapsed-carve.z-.089*drift*origin.y;
  float lift=smoothstep(-.105,.244,local);
  float decay=smoothstep(-.03,.39,elapsed-settle-.098*color.b-.043*drift*origin.y);
  float rise=1.-pow(max(.0001,1.-lift),2.);
  float h=1.0-(1.0-rise)*1.35-1.25*decay;
  vec3 axis=vec3(origin.x,0.,origin.y);
  #ifndef BREATH_ICE
    // The player can run behind a tall foreground outcrop at the crossing.
    // Leave a sight line between the camera and their feet. Use the root
    // of each prism so all its facets keep their shape as it submerges.
    vec2 root=(modelMatrix*vec4(axis,1.)).xz;
    vec2 away=normalize(cameraPosition.xz-player.xz+vec2(.00001));
    vec2 delta=root-player.xz;
    float ahead=dot(delta,away);
    float side=abs(dot(delta,vec2(away.y,-away.x)));
    float block=smoothstep(.24,2.04,ahead)*(1.-smoothstep(1.28,3.04,side));
    h-=.91*block*rise*(1.-decay);
  #endif
  #ifdef BREATH_ICE
    // Grow about the root in all three axes. Break up in place rather
    // than pushing the tips out sideways as the ice decays.
    vec2 root=axis.xz*spacing;
    vec2 peak=(root+tip)/footprint;
    // Move a whole prism back by the overshoot of its point. Keep the
    // shaft, bevel, vertical scale and base attached throughout growth.
    root-=peak*footprint*max(0.,1.-.95/max(.0001,length(peak)));
    p=vec3(root.x,0.,root.y)+(p-axis)*rise;
    // Clip only the few outermost bevel vertices. The convex hull of
    // every triangle now stays inside the very same damage ellipse.
    p.xz*=min(1.,.986/max(.0001,length(p.xz/footprint)));
  #else
  vec3 arm=p-axis;
  p.y-=origin.z*(1.-h);
  p.xz-=arm.xz*(1.-rise)*.72;
  p.xz+=arm.xz*decay*.39;
  #endif
  p.y-=.046;
  band.z=decay;
`
const facets = `
  if(length(wp.xz+offset)>13.52)discard;
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-9));
  if(dot(N,v)<0.)N=-N;
  vec3 mirror=reflect(-v,N);
  float height=band.y, seed=albedo.b;
  vec2 xy=vec2(band.x*1.7+seed*4.,height*1.48);
  float angle=dot(N,vec3(-.56,.74,.37));
  float facet=smoothstep(-.71,.8,angle);
  float glancing=sq(1.-abs(dot(v,N)));
  vec4 bubbles=texture2D(frost,xy*vec2(.38,.63)+vec2(.04,.11)*mirror.xy);
  vec4 strata=texture2D(frost,xy*vec2(.43,.116)+.03*bubbles.gb);
  // Two internal reflections with a blue absorption path between them.
  vec2 uv2=uv+mirror.xy*.032*(.4+height)+.008*(strata.bg-.5);
  vec3 world=min(texture2D(sceneMap,clamp(uv2,.002,.998)).rgb,vec3(1.));
  float bounce=sin(11.*band.x+4.*height-.49*mirror.y+2.6*strata.b);
  float internal=.5+.5*cos(26.*band.x+2.*height+.43*bounce+2.82*mirror.x);
  float focus=exp(-abs(.63-height+.114*bounce)*9.);
  float seam=pow(max(.0001,1.-bubbles.r),12.);
  float ray=pow(max(.0001,1.-strata.r),8.);
  float crack=seam*smoothstep(.21,.77,bubbles.g);
  float streak=pow(max(.0001,1.-abs(mirror.y-.24*mirror.x-.32)),11.);
  float chip=smoothstep(.71,.89,height+.058*bounce);
  vec3 dark=vec3(.009,.036,.166), lapis=vec3(.039,.19,.52);
  vec3 glass=vec3(.264,.591,.998), snow=vec3(.91,1.14,1.42);
  c=mix(dark,lapis,.16+.68*facet+.13*bounce);
  c=mix(c,glass,.035+.38*internal*facet+.22*strata.b+.21*height);
  c*=.49+.34*facet+.46*internal+.27*height;
  c+=vec3(.032,.364,.66)*focus*(.12+.76*internal+.2*ray);
  c+=world*vec3(.29,.32,.46)*(.27+.51*facet);
  c+=glass*(.27*streak+.42*glancing+.047*ray+.098*seam);
  float cap=smoothstep(.835,1.024,height+.063*facet+.04*internal+.021*bounce);
  c=mix(c,snow,.61*cap+.23*chip*facet);
  c+=snow*(.16*crack+.069*ray)*(.16+cap+smoothstep(.52,.68,height));
  c+=snow*(.085+.32*glancing+.31*chip)*smoothstep(.72,.94,facet);
  c+=snow*pow(max(.0001,1.-abs(mirror.z+.52*mirror.y-.26)),28.)*(.23+.66*height);
  float dust=smoothstep(.79,.98,bubbles.a)*smoothstep(.78,.92,strata.b);
  c+=snow*dust*(.45+.62*height);
  c+=vec3(.054,.35,.57)*exp(-wp.y*2.1)*(.6+flare);
  // Internal cleavage planes catch light at different depths. The
  // saturated sapphire behind them stays visible below the snow cap.
  float plane=smoothstep(.19,.73,strata.b+.35*bubbles.g-.39*internal);
  float glint=pow(max(.0001,1.-abs(mirror.x*.83+mirror.y*.46-.17-.16*bounce)),15.);
  float shaft=pow(max(.0001,1.-abs(bounce*.48+height*.63-.43)),5.);
  c*=vec3(.48,.59,.79)*(.25+.56*facet+.31*internal+.18*plane);
  c+=vec3(.008,.117,.345)*(.37+.54*internal+.36*focus);
  c+=vec3(.024,.31,.66)*focus*pow(max(.0001,internal),3.)*(.39+seed);
  c+=vec3(.27,.67,.99)*(.24*shaft*plane+.13*glint+.25*seam*ray);
  c+=snow*cap*(.075+.23*facet+.08*plane);
  c+=snow*(.47*glint+.36*crack+.24*ray)*(.14+.59*height+.4*chip);
  c+=snow*(.23+.71*dust)*smoothstep(.63,.97,bubbles.b)*smoothstep(.56,.94,strata.g);
  c+=snow*(.019+.09*chip)*pow(max(.0001,1.-strata.g),5.);
  // Discontinuous triangular reflection patches below a clear outside cut.
  vec2 cut=vec2(5.*band.x+1.18*height+seed*33., height*3.84-.61*band.x);
  vec2 cell=floor(cut);
  float face=h(cell+step(fract(cut).x,fract(cut).y)*vec2(.47,.84));
  float split=abs(fract(cut.x)-fract(cut.y));
  c*=mix(vec3(.31,.35,.48),vec3(.94,.94,.97),smoothstep(.05,.89,face+.24*facet));
  c+=snow*(.17*exp(-split*44.)+.18*pow(max(.0001,face),7.))*(.38+.66*height);
  c+=vec3(.14,.28,.53)*seam*smoothstep(.36,.99,bubbles.g);
  #ifdef BREATH_ICE
    c*=vec3(.52,.57,.81)*(.64+.42*facet);
    c+=vec3(.007,.064,.16)*internal;
    c+=snow*(.18*chip+.15*crack+.11*glancing+.23*glint*chip);
    // Let a player on clear ice see their feet even when a tall
    // foreground crown projects across them. Preserve the blade heights.
    vec4 focusHero=viewMatrix*vec4(player,1.);
    if(focusHero.z<-.1 && z < -focusHero.z+.19){
      vec2 sight=(uv*2.-1.)*(-focusHero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      float cutaway=1.-smoothstep(.71,1.69,length((sight-focusHero.xy)*vec2(1.,.56)));
      c=mix(c,texture2D(sceneMap,uv).rgb,.98*cutaway);
    }
  #else
    // Let the queen show through the far wall, using the actor's actual
    // depth so the opening follows her silhouette rather than the sky.
    vec4 queen=viewMatrix*vec4(0.,1.08,0.,1.);
    if(queen.z<-.1 && abs(depth+queen.z)<1.03){
      vec2 q=(uv*2.-1.)*(-queen.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      float cover=length((q-queen.xy)*vec2(1.,.53));
      c=mix(c,texture2D(sceneMap,uv).rgb,.9*(1.-smoothstep(.54,1.04,cover)));
    }
  #endif
  if(band.w<.25)c+=vec3(.013,.028,.047)*(.35+.61*facet);
  if(band.z>.0){
    float d=band.z*1.59-bubbles.b*.55-height*.42;
    if(d>.13)discard;
    c+=snow*exp(-abs(d-.13)*38.)*.58;
  }
`
export function iceField(ctx, kind, n, label) {
  const geo = formation(ctx.pipe.touch, kind)
  const sets = Array.from({ length: n }, (_, i) => {
    const spacing = { value: new T.Vector2(1, 1) },
      footprint = { value: new T.Vector2() },
      drift = { value: 0 },
      elapsed = { value: 0 },
      settle = { value: 0 }
    const mat = enamel(
      ctx,
      { elapsed, settle, drift, spacing, footprint },
      'attribute vec4 origin; attribute vec2 tip; uniform vec2 spacing,footprint; uniform float elapsed,settle,drift; uniform vec3 player;',
      grow,
      facets,
    )
    if (kind !== 'lane') mat.defines = { BREATH_ICE: 1 }
    const mesh = exhibit(ctx, 'Polar night · ' + label + ' ' + i, geo, mat)
    return { mesh, elapsed, settle, drift, spacing, footprint }
  })
  let count = 0
  return {
    reset() {
      count = 0
      for (const entry of sets) entry.mesh.visible = false
    },
    plant(x, z, yaw, size, age, hold, side = 1, width = size, depth = size, sweep = 0) {
      if (age < (sweep ? -0.55 : -0.12) || age > hold + (sweep ? 0.67 : 0.49)) return
      const { mesh, elapsed, settle, drift, spacing, footprint } = sets[count++]
      mesh.visible = true
      mesh.position.set(x, 0, z)
      mesh.rotation.y = yaw
      if (kind !== 'lane') {
        mesh.scale.set(size * side, size, size)
        footprint.value.set(width / size, depth / size)
        spacing.value.set(footprint.value.x / 3, footprint.value.y / (kind === 'bank' ? 4.7 : 5.64))
      } else mesh.scale.set(width * side, size, depth)
      drift.value = sweep
      elapsed.value = age
      settle.value = hold
    },
  }
}

// A frozen spray separates from the spires, rises and falls under gravity.
export function powder(ctx, x, z, r, age, amount, seed, force = 1) {
  const { noise, gem, spark } = ctx
  if (age < -0.23 || age > 1.25) return
  for (let j = 0; j < 119 * amount; j++) {
    const i = seed + 4 * j,
      a = noise[i] * TAU,
      k = noise[i + 1],
      v = noise[i + 2],
      w = noise[i + 3]
    const t = age - 0.124 * w
    const d = (0.31 + 0.62 * k + max(0, t) * (0.69 + v * 0.57)) * r
    const X = x + cos(a) * d,
      Z = z + sin(a) * d
    if (X * X + Z * Z > 180) continue
    const h = 0.14 + max(0, t * (4.3 + 9.2 * v) * force - 13 * t * t)
    if (j % 4 === 0)
      spark(
        X,
        0.19 + h * 0.24,
        Z,
        (0.84 + k + 0.61 * t) * r * 0.72,
        0,
        0.17,
        0.047 * gate(t, -0.21, 0.01, 0.16, 0.72),
        a,
      )
    if (t < 0 || h <= 0.14) continue
    const size = (0.013 + 0.145 * k ** 4) * (1 - s(0.32, 1.12, t))
    gem(
      X,
      h,
      Z,
      size,
      size * (1.28 + w),
      size * 0.87,
      t * 7 + a,
      v * 4,
      t * 11,
      w > 0.46 ? 0xd6f6ff : 0x75abd9,
    )
    if (j % 3 === 1)
      spark(X, h, Z, size * 3.24 + 0.075, 1, 0.16, 0.31 * (1 - s(0.07, 0.71, t)), a + 0.28 * t)
  }
}

export function tectonics(ctx) {
  const lanes = iceField(ctx, 'lane', 3, 'thrust fault')
  return (a, budget) => {
    lanes.reset()
    if (a?.id !== 'calve') return
    for (const m of a.spots) {
      if (m.i < (a.clearedBeats || 0)) continue
      const d = a.t - m.time
      lanes.plant(m.x, m.z, m.yaw, 1, d, m.i ? 0.6 : 0.32)
      for (let k = -2; k <= 2; k++) {
        const b = k * 3.85
        powder(ctx, m.x + m.s * b, m.z + m.c * b, 1.73, d, 0.56 * budget, 91 + 541 * (k + 2), 0.81)
      }
    }
  }
}
