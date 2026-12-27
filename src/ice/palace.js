import { mirrorSteps, mirrorYaw, mirrorX, mirrorZ } from './polar'
import * as T from 'three'
import { atelier, enamel, exhibit } from './enamel'
import { smooth as s } from '../combat'
import { gate } from './actor'
const { sin, cos, abs, max, sqrt } = Math

// One arched piece of glass with a cut rim, ice lilies and sweeping barbs.
// De-index the pane so each triangle can leave the frame independently.
function pane(small) {
  const { grid, plume, finish } = atelier(small)
  const half = (y) => 0.43 * sqrt(max(0, 1 - y ** 8)) * (1 - 0.21 * y * y)
  grid(
    21,
    9,
    0x658eff,
    5,
    (t, a, c, b, u) => {
      const y = t * 2 - 1,
        x = 2 * u - 1
      return [
        x * half(y) + 0.029 * sin(141 * u - 89 * t) * (1 - x * x) * (1 - y * y),
        y + 0.024 * sin(53 * u + 93 * t) * (1 - x * x) * (1 - y * y),
        0,
      ]
    },
    0,
    false,
  )
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      grid(32, 6, 0xa0dcff, 6 + j, (t, a, c, b) => {
        const y = t * 2 - 1,
          w = (j === 1 ? 0.012 : 0.024) * (0.87 + 0.48 * y * y)
        return [sign * half(y) * (1 + 0.082 * j) + w * c, y, b * w + 0.009 * j]
      })
    for (const tip of [-1, 1]) {
      function quill(points, k = 6) {
        plume(
          points.map(([x, y, w]) => [sign * x, tip * y, 0.032, w, w * 0.57]),
          0xc1eeff,
          k,
          11,
          5,
          0,
          [0, 0, 1],
        )
      }
      quill([
        [0, 0.93, 0.03],
        [0.165, 0.937, 0.026],
        [0.303, 0.829, 0.046],
        [0.385, 0.686, 0.031],
        [0.372, 0.526, 0.001],
      ])
      quill([
        [0.358, 0.655, 0.003],
        [0.44, 0.824, 0.045],
        [0.412, 1.013, 0.003],
      ])
      quill(
        [
          [0.44, 0.32, 0.001],
          [0.487, 0.49, 0.04],
          [0.584, 0.69, 0.002],
        ],
        8,
      )
      quill(
        [
          [0.158, 0.854, 0.005],
          [0.135, 0.946, 0.042],
          [0.035, 1.04, 0.031],
          [0, 1.171, 0.001],
        ],
        8,
      )
      quill(
        [
          [0.07, 0.774, 0.001],
          [0.177, 0.826, 0.01],
          [0.278, 0.802, 0.009],
          [0.427, 0.68, 0.001],
        ],
        7,
      )
      for (let j = 0; j < 3; j++) {
        const y = 0.75 - j * 0.076
        quill([
          [0.323, y - 0.22, 0.003],
          [0.439 + 0.041 * j, y - 0.033 * j, 0.026],
          [0.533 + 0.018 * j, y + 0.14 - 0.031 * j, 0.001],
        ])
      }
    }
  }
  const original = finish(),
    g = original.toNonIndexed()
  original.dispose()
  const p = g.attributes.position
  const shard = new Float32Array(4 * p.count)
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3,
      y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3
    const seed = (sin(i * 481.94) * 41413.003) % 1
    for (let j = i; j < i + 3; j++) shard.set([x, y, abs(seed), sin(16.3 * i)], j * 4)
  }
  g.setAttribute('shard', new T.BufferAttribute(shard, 4))
  return g
}
// Both shader stages use the same contact in pane space. The glass under the
// knuckles or boot stays flat while the surrounding facets flex back.
const paneStrike = (step) =>
  `vec4(${step.at},${step.height},${step.hold},${step.joint.endsWith('ToeBase') ? '1.' : '0.'})`
const contact = `
  vec4 strike = albedo.z>=3.
    ? (play<${(mirrorSteps[1].at + mirrorSteps[3].at) / 2} ? ${paneStrike(mirrorSteps[1])} : ${paneStrike(mirrorSteps[3])})
    : (play<${(mirrorSteps[0].at + mirrorSteps[2].at) / 2} ? ${paneStrike(mirrorSteps[0])} : ${paneStrike(mirrorSteps[2])});
  float age=albedo.z>1.5 ? play-strike.x : -1.;
  float seed=fract(albedo.z);
  float kick=strike.w;
  vec2 fault=model.xy-vec2(0.,(strike.y-3.83)/(2.94+.41*seed));
`
const fracture = `
  albedo=instanceColor;
  ${contact}
  if(age>0. && age<.82){
    float radius=length(fault);
    // Deflect the perimeter. Keep each triangle under the hand flat.
    float edge=smoothstep(mix(.18,.085,kick),.42,radius);
    float load=max(0.,age-.093*radius);
    float bend=smoothstep(0.,.046,load)*(1.-smoothstep(.054,.21,load));
    float recoil=load-strike.z;
    float lift=smoothstep(-.04,.04,recoil)*(1.-smoothstep(.04,.31,recoil));
    float fleck=smoothstep(.0,.05,recoil)*(1.-smoothstep(.071,.29,recoil))*(shard.z-.5);
    float drive=mix(2.16,1.,kick);
    p.z+=edge*(-.073*bend*drive+.034*lift+.089*fleck);
    p.xy+=edge*(.042*bend-.013*lift+.09*fleck)*fault;
  }
  float crack=albedo.y;
  if(crack>.001){
    float phase=clamp((crack-.15*shard.z)*1.18,0.,1.);
    vec2 d=p.xy-shard.xy;
    float a=phase*(4.+shard.w*11.);
    p.xy=shard.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*d;
    p.xy+=phase*vec2(shard.x*2.6+shard.w*.43,shard.y*.66+.54*shard.z);
    p.z+=phase*(.77*shard.z+.32*shard.w);
    p.y-=1.55*phase*phase;
    p.xy-=d*smoothstep(.54,.97,phase);
    if(band.x>5.5 && shard.z<.86) p=mix(p,vec3(shard.xy,0.),smoothstep(.015,.088,crack));
    band.y=phase;
  }`
const lookingGlass = `
  if(band.y>.97)discard;
  float burst=albedo.y;
  ${contact}
  float face=albedo.x;
  vec2 q=model.xy;
  vec4 mist=texture2D(frost,q*.19+vec2(.01*play,seed));
  float ice=pow(max(.0001,1.-mist.r),7.);
  float angle=atan(q.x,q.y+.00001);
  float spoke=abs(sin(3.*angle));
  float r=length(q);
  float arm=abs(sin(mod(angle+.523599,1.047198)-.523599))*r;
  float twigs=abs(abs(fract((r-1.35*arm)*12.)-.5)-.15);
  float star=exp(-arm*221.)*(1.-smoothstep(.29,.397,r));
  star+=exp(-twigs*24.)*(1.-smoothstep(.03,.072,arm))*smoothstep(.095,.17,r)*(1.-smoothstep(.28,.375,r));
  vec3 mirror=texture2D(sceneMap,clamp(vec2(1.-uv.x,uv.y)+.042*R.xy,.001,.999)).rgb;
  float gloss=pow(max(.0001,1.-abs(q.x*.6+q.y-.82*sin(2.12*play+seed*6.))),13.);
  if(band.x<5.5){
    vec2 port=vec2(.5-model.x*1.17,.5+model.y*.56);
    port+=vec2(.017*mist.g-.007,.006*mist.b)*(.15+burst);
    vec3 body=texture2D(queenMap,clamp(port,.002,.998)).rgb;
    float grain=.39*mist.g+.11*flake.b+.17*sq(q.y);
    float inset=1.-smoothstep(.28,.424,abs(q.x));
    c=mix(vec3(.009,.039,.162),vec3(.091,.44,.71),grain)+.13*mirror;
    c+=vec3(.21,.51,.87)*(.22*ice+.09*strand+.19*gloss+.26*sq(q.y)+.17*(1.-inset));
    c+=vec3(.51,1.08,1.42)*(.68*star*(1.-face)+.89*ice*burst);
    c*=vec3(.31,.41,.54);
    // The pane takes a star-shaped pressure fracture where she turns.
    // Short radial cuts split into facets; the next pass erases them.
    if(kick<.5 && age>-.12 && age<0.){
      float pull=smoothstep(-.12,-.02,age)*(1.-smoothstep(.025,.54,length(fault)));
      c*=1.-.66*pull;
    }
    if(age>=0. && age<1.03){
      float spread=length(fault);
      float edgeAge=age-spread*mix(.086,.14,kick);
      float phase=atan(fault.x,fault.y+.00001)*2.39+.14*mist.b+.033*cos(46.*spread);
      float limb=abs(fract(phase)-.5)*spread;
      float scar=min(limb,.018+abs(fract(21.*spread-9.1*limb)-.5)*.16);
      float vein=exp(-136.*scar)+.66*exp(-abs(limb-.081*abs(fract(9.7*spread)-.5))*267.);
      float loaded=smoothstep(.0,.026,edgeAge)*(1.-smoothstep(.41,.96,age));
      float heat=exp(-abs(edgeAge-.018)*39.);
      float peel=kick*exp(-abs(edgeAge-strike.z)*23.);
      // Alternating dark and silver facets retain a sharp fracture in bloom.
      float wedge=step(.5,fract(phase))*smoothstep(.0,.05,spread);
      c*=1.-loaded*(.23+.49*wedge);
      c+=vec3(.39,.97,1.52)*loaded*(vein*(1.+kick*.52)+ice*.67+.46*heat);
      c+=vec3(.83,1.29,1.97)*kick*(heat+peel)*(.11+.87*vein+.33*wedge)*exp(-spread*1.23);
      if(kick<.5){
        // A double shear runs out from the knuckles. The dark lip of
        // the split remains legible after the hot leading edge passes.
        vec2 cut=vec2(fault.x*(albedo.z>=3.?-1.:1.),fault.y);
        cut=mat2(.78,-.626,.626,.78)*cut;
        float cleft=abs(cut.y+.051*sin(22.*cut.x+3.*mist.b)*abs(cut.x));
        float ridge=abs(cleft-.38*abs(cut.x)*(.72+.61*mist.g));
        float split=min(cleft,ridge);
        float seam=exp(-split*168.);
        float lip=exp(-split*45.);
        float bang=exp(-abs(edgeAge-.017)*55.);
        float width=exp(-spread*2.5);
        float pit=1.-smoothstep(.036,.17,spread);
        float settled=loaded*smoothstep(.031,.081,age);
        float silver=loaded*(.21+.54*width)*(1.-.77*pit*settled);
        c*=1.-settled*(.32+.62*pit);
        c*=1.-.83*lip*loaded;
        c+=vec3(.45,1.31,2.16)*silver*(seam*1.73+vein*.22);
        c+=vec3(.84,1.66,2.49)*bang*width*(.17+1.05*lip+.35*wedge);
      }
    }
    // Splayed leaves of frost grow inward from both carved edges.
    float rim=abs(q.x)/(.43*sqrt(max(.0001,1.-pow(max(.0001,abs(q.y)),8.)))*(1.-.21*q.y*q.y)+.001);
    float feather=abs(fract(8.*abs(q.y)-rim*1.91+.16*mist.b)-.5);
    float branch=exp(-feather*39.)*smoothstep(.52,.96,rim);
    float iceDust=smoothstep(.51,.96,rim)*pow(max(.001,1.-mist.r),3.);
    c+=vec3(.34,.74,1.23)*(.44*branch+.49*iceDust+.13*exp(-abs(rim-.91)*63.));
    float presence=smoothstep(.009,.08,dot(body,vec3(.29,.54,.17)));
    vec3 ghost=vec3(.004,.022,.062)+body*vec3(.69,.83,1.13);
    c=mix(c,ghost+.041*gloss,inset*presence*face*.95);
    c+=vec3(.27,.64,1.1)*(.11*ice*face+.13*gloss+.043*mist.g);
  }else{
    vec3 metal=band.x<6.5?vec3(.43,.89,1.26):band.x<7.5?vec3(.92,.78,.48):vec3(.32,.53,.88);
    c=metal*(.17+.27*key+.51*sheen+.54*strand+.36*fres+1.07*spec+.52*gloss);
    c+=vec3(.33,.71,1.23)*(.25*ice+.49*smoothstep(.19,.43,abs(model.y)));
  }
  if(band.x>5.5)c*=vec3(.61,.68,.79);
  float breakLine=pow(max(.0001,1.-flake.r),7.);
  c+=vec3(.48,1.22,1.73)*(breakLine+.11)*smoothstep(.002,.09,burst);
  c+=vec3(.57,1.16,1.81)*exp(-abs(.052-burst)*43.);
`
const walls = [
  [mirrorX, mirrorZ],
  [2.04, -5.77],
  [8.72, 1.45],
  [10.79, 5.38],
  [4.58, -7.83],
  [1.63, -8.32],
]
export function palace(ctx) {
  const { boss, pipe, spark, noise } = ctx
  const knuckles = mirrorSteps.map((step) =>
    step.joint.includes('Hand') ? boss.root.getObjectByName('mixamorig' + step.joint) : null,
  )
  const grip = new T.Vector3()
  // Render only the skinned queen. No effects or scene-depth consumers
  // participate in the mirror pass. All of the panes share the same view.
  const w = pipe.touch ? 128 : 192
  const target = new T.WebGLRenderTarget(w, 2 * w, { samples: pipe.touch ? 0 : 2 })
  const camera = new T.OrthographicCamera(-0.84, 0.84, 1.68, -1.68, 0.03, 15)
  const mat = enamel(
    ctx,
    { queenMap: { value: target.texture } },
    'attribute vec4 shard; uniform float play;',
    fracture,
    lookingGlass,
  )
  mat.fragmentShader = 'uniform sampler2D queenMap;\n' + mat.fragmentShader
  const mesh = exhibit(ctx, 'Palace · living mirrors', pane(pipe.touch), mat, 14)
  const col = new T.Color(),
    pose = new T.Object3D()
  mesh.setColorAt(0, col)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  let active = false
  pipe.beforeOpaque = (renderer) => {
    if (!active) return
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(boss.root, camera)
  }
  function gallery(a, f, budget, kit, stream) {
    active = mesh.visible = false
    if (a?.id !== 'palace') return
    const t = a.t,
      face = gate(t, 6.88, 8.24, 10.11, 10.73)
    mesh.count = 0
    if (t < 12.25) {
      active = face > 0
      camera.position.set(a.s * 4, boss.root.position.y + 1.18, a.c * 4)
      camera.lookAt(0, camera.position.y, 0)
      const lift = s(9.92, 11.27, t)
      for (let j = 0; j < 12; j++) {
        const side = j % 2 ? 1 : -1,
          row = j >> 1
        const start = 0.086 * row + 0.06 * (j % 2)
        const rise = s(0.38 + start, 1.48 + start, t),
          turn = s(0.68 + start, 1.78 + start, t)
        const d = t - 10.61 - 0.105 * row - 0.064 * (j % 2)
        if (d > 1.04 || rise < 0.002) continue
        const shatter = s(0, 1.04, d)
        const crush = s(0.19, 1.17, d)
        const r = noise[42 + j]
        const dx = side * walls[row][0]
        const dz = walls[row][1]
        const height = row >= 4 ? 2.1 : 2.94 + 0.41 * r
        const x = a.x + dx * a.c + dz * a.s,
          z = a.z - dx * a.s + dz * a.c
        const last = a.spots.at(-1)
        const X = x + ((last?.x ?? 0) - x) * crush,
          Z = z + ((last?.z ?? 0) - z) * crush
        const y =
          (-height +
            (height +
              3.83 +
              (row >= 4 ? 4.24 : 0) +
              0.23 * sin(t * 2.3 + j) * (row ? 1 : 1 - gate(t, 1.61, 2.62, 6.71, 7.74))) *
              rise +
            lift * (1.33 + r * 2.93)) *
          (1 - 0.94 * crush)
        const plant = row === 0 ? gate(t, 1.61, 2.62, 6.71, 7.74) : 0
        const yaw =
          a.yaw -
          side *
            (0.16 +
              (0.08 * row - 0.17 * Number(row >= 4)) +
              (1 - turn) * 1.29 +
              (mirrorYaw - 0.16) * plant)
        const roll =
          (1 - plant) *
          side *
          (0.061 + 0.15 * sin(0.97 * t + j) * 0.41 + 0.075 * row * (row < 4 ? 1 : -0.51))
        const q = height * (1 - 0.89 * crush)
        pose.position.set(X, y, Z)
        pose.rotation.set(-0.12 * (1 - plant) - 0.51 * lift, yaw, roll, 'YXZ')
        pose.scale.set(q * (0.08 + 0.92 * turn), q, q)
        pose.updateMatrix()
        mesh.setMatrixAt(mesh.count, pose.matrix)
        mesh.setColorAt(mesh.count++, col.setRGB(face, shatter, row === 0 ? (side === 1 ? 3 : 2) + r : r))
        const touch = row === 0 ? gate(t, 2.77, 3, 3.12, 3.38) + gate(t, 4.98, 5.24, 5.29, 5.62) : 0
        const rebound = row === 0 ? gate(t, 3.71, 3.96, 4.02, 4.43) + gate(t, 6.12, 6.35, 6.49, 6.79) : 0
        const hit = gate(d, -0.39, -0.04, 0.02, 0.34) + (side === 1 ? rebound : touch)
        if (hit > 0.01) spark(X, y, Z, 2.22, 2, 0.11, hit * 0.083, roll)
        const bloom = 0.62 * gate(t, start + 0.52, start + 1.2, start + 1.48, start + 2.16)
        spark(X, y, Z, q * 0.46, 1, 0.09, hit * 0.27 + bloom * 0.45, roll)
        spark(
          X - side * 0.19,
          y + 0.97 * q,
          Z,
          0.79,
          1,
          0,
          rise * (0.19 + 0.1 * cos(4 * t + j)) * (1 - face),
          roll + t * 0.21,
        )
        if (d > 0 && d < 0.84) ctx.breath(X, Z, 1.72, t, 0.77)
      }
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
    for (let n = 0; n < mirrorSteps.length; n++) {
      const step = mirrorSteps[n],
        age = t - step.at
      if (age < -0.18 || age > 1.1) continue
      const X = a.x + step.side * mirrorX * a.c + mirrorZ * a.s
      const Z = a.z - step.side * mirrorX * a.s + mirrorZ * a.c
      const Y = step.height
      const dir = a.yaw - step.side * mirrorYaw
      const kick = step.joint.endsWith('ToeBase')
      const release = age - step.hold
      if (!kick && age < 0) {
        knuckles[n].getWorldPosition(grip)
        const glint = gate(age, -0.18, -0.079, -0.043, -0.012)
        spark(f.ox + grip.x, grip.y, f.oz + grip.z, 0.45, 1, 0.035, glint * 0.76, dir + age * 3)
        continue
      }
      const pulse = kick ? gate(age, -0.062, 0.009, 0.053, 0.18) : gate(age, 0, 0.012, 0.037, 0.111)
      spark(X, Y, Z, kick ? 1.63 : 1.05, 1, 0.034, pulse * (kick ? 0.91 : 0.63), dir + age)
      if (age < 0) continue
      if (!kick) {
        // The face of the glass spalls in two opposing fans. These flecks
        // travel in the pane, then a few heavy slivers peel towards the arena.
        const force = n === 0 ? 1.36 : 1.57
        if (!pipe.reduced && age < 0.16)
          pipe.focusImpact(X - f.ox, Y, Z - f.oz, age, force * Math.exp(-age * 14), false)
        spark(X, Y, Z, 1.88, 3, 0.03, pulse * force * (pipe.reduced ? 0.54 : 1), dir)
        // A pressure plug punches out the back before the thin splinters
        // return. Keep the wrist side clear for the load and release.
        for (let k = 0; k < 20 * budget; k++) {
          const j = 120 + 5 * k
          const u = age - noise[j] * 0.022
          if (u < 0 || u > 0.39) continue
          const a = k * 2.4
          const d = (0.13 + u * 4.13) * (0.38 + noise[j + 1])
          const cut = (1 - Math.exp(-u * 8)) * (1.54 + 1.89 * noise[j + 2])
          const w = (0.049 + 0.107 * noise[j + 3]) * gate(u, 0, 0.019, 0.06, 0.36)
          const h = d * cos(a)
          ctx.gem(
            X + h * cos(dir) - cut * sin(dir),
            Y + d * sin(a) - u * u * 5,
            Z - h * sin(dir) - cut * cos(dir),
            w,
            w * (2.24 + noise[j + 4] * 3.9),
            w * 0.39,
            1.56 - 0.39 * sin(a) + u * k * 0.45,
            dir,
            0.39 * cos(a),
            k % 3 ? 0x2761b4 : 0xb6faff,
          )
        }
        for (let k = 0; k < 48 * budget; k++) {
          const j = 1100 + 6 * k
          const peel = k % 5 === 1
          const u = (peel ? release : age) - noise[j] * 0.027
          if (u <= 0 || u > 0.52) continue
          const tilt = (k % 2 ? Math.PI : 0) + step.side * (0.65 + 1.27 * (noise[j + 2] - 0.5))
          const d =
            (peel ? 0.29 : 0.075) + u * (peel ? 3.87 : 12.4) * (0.48 + noise[j + 1]) * (1 - u * 0.85)
          const deep = (peel ? 9.3 : 2.32) * u * (0.6 + 0.74 * noise[j + 3]) * (1 - u * 0.78)
          const off = d * cos(tilt)
          const x = X + off * cos(dir) + deep * sin(dir),
            z = Z - off * sin(dir) + deep * cos(dir)
          const y = Y + sin(tilt) * d + u * (0.81 - 8.45 * u)
          const life = gate(u, 0, 0.024, 0.081, 0.46)
          const w = life * (peel ? 0.12 : 0.056) * (0.57 + 0.9 * noise[j + 4])
          ctx.gem(
            x,
            y,
            z,
            w,
            w * (peel ? 2.53 : 4.11),
            w * 0.27,
            u * (peel ? 7.9 : 3.42),
            dir,
            tilt - 1.57 + u * 2.42,
            k % 3 ? 0x2360ad : 0xb9e6ff,
          )
        }
      } else {
        const force = n === 2 ? 1 : 0.84
        const echo = gate(release, -0.036, 0.016, 0.055, 0.17)
        if (age < 0.22 && !pipe.reduced)
          pipe.focusImpact(X - f.ox, Y, Z - f.oz, age, force * Math.exp(-age * 9), false)
        spark(X, Y, Z, 2.04, 3, 0.05, (pulse + 0.82 * echo) * force, 0)
        spark(X, Y, Z, 1.7, 0, 0.04, gate(age, 0, 0.084, 0.13, 0.39) * 0.36, dir)
        // Blow chips sideways on contact. On extension, the large
        // wedges peel away and trail behind the foot along the normal.
        for (let k = 0; k < 49 * budget; k++) {
          const j = 1349 + 6 * k
          const launch = k % 3 === 0
          const u = (launch ? release : age) - noise[j] * 0.024
          if (u <= 0 || u > 0.53) continue
          const a = k * 2.4 + n + 0.4 * noise[j + 2]
          const d =
            (launch ? 0.46 : 0.08) + u * (launch ? 2 : 6.1) * (noise[j + 1] + 0.65) * (1 - u * 0.9)
          const off = cos(a) * d
          const depth = 0.09 + (launch ? 11.7 : 2.35) * u * (1.1 - noise[j + 3] * 0.42) * (1 - u * 0.86)
          const x = X + depth * sin(dir) + off * cos(dir)
          const y = Y + sin(a) * d + u * (1.33 - 7.3 * u)
          const z = Z + depth * cos(dir) - off * sin(dir)
          const life = gate(u, 0, 0.028, 0.087, 0.48)
          const w = life * (launch ? 0.109 : 0.062) * (0.44 + noise[j + 4])
          ctx.gem(
            x,
            y,
            z,
            w,
            w * (launch ? 2.9 : 2.18),
            w * 0.33,
            launch ? 1.49 + u * 5.1 : u * 4,
            dir,
            a - 1.57 + u * 2.7,
            k % 3 ? 0x86cfff : 0xceeaff,
          )
          if (k % 4 === 0) spark(x, y, z, 0.42 + u * 0.6, 0, 0.02, life * 0.32, a)
        }
      }
      // Smaller needles travel with the return stroke.
      for (let k = 0; k < (kick ? 58 : 19) * budget; k++) {
        const j = 503 + 6 * k + 357 * n
        const u = release - 0.062 * noise[j + 1]
        const life = gate(u, 0, 0.05, 0.17, 0.68)
        if (life <= 0.001) continue
        const theta = dir + (noise[j] - 0.5) * 2.32
        const r = u * (1.4 + noise[j + 2] * 6.98) * (kick ? 1.47 : 1)
        const x = X + r * sin(theta),
          z = Z + r * cos(theta),
          y = Y + u * (noise[j + 3] * 7.3 - 3.19 - 4.47 * u)
        const w = (0.014 + 0.079 * noise[j + 4]) * life
        ctx.gem(
          x,
          y,
          z,
          w,
          w * (1.22 + 3.34 * noise[j + 5]),
          w * 0.47,
          7 * u + k,
          theta,
          3 * u + k,
          0x99dfff,
        )
        spark(x, y, z, w * 4.51, 1, 0.06, life * 0.52, theta)
      }
      ctx.breath(X, Z, 0.91, age, 0.41 * (1 - s(0.16, 0.86, age)))
    }
    // A thin pressure wake follows her actual four crossings.
    if (t > 1.83 && t < 8.72) stream.wake(a, t, gate(t, 1.83, 2.41, 7.68, 8.72))
    for (let i = 0; i < a.spots.length; i++) {
      const m = a.spots[i],
        d = t - m.time
      if (d > 1.68 || m.i < a.clearedBeats) continue
      if (m.petal) {
        if (i === a.spots.length - 1) kit.burst(a, m, d, budget)
        continue
      }
      if (!m.refuge) {
        stream.cut(m, t, 1, budget)
        kit.track(m, d)
        if (d > -0.01 && d < 1.1 && a.spots[i - 1]?.i !== m.i)
          ctx.shatter(m.x, 0.05, m.z, d, 1.21, 0, 54 + 101 * i, true)
      }
    }
    const snap = gate(t, 9.81, 9.956, 10, 10.21)
    if (snap) {
      const h = boss.right
      spark(f.ox + h.x, h.y, f.oz + h.z, 0.49, 1, 0.17, 1.1 * snap, 0.28)
      spark(f.ox + h.x, h.y, f.oz + h.z, 0.28, 2, 0.17, 0.47 * snap)
    }
    kit.bloom(a.x, a.z, a.yaw, t - 11.89, 4.22, 3.11, budget)
  }
  gallery.dispose = () => {
    pipe.beforeOpaque = null
    target.dispose()
  }
  return gallery
}
