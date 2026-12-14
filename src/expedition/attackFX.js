import { fieldDepth, depthUniforms, turbulence, drift } from './fieldShader.js'
import * as T from 'three'
import { surface, V, TAU } from '../mesh.js'
import { clamp, smooth, lerp } from '../combat.js'
import { signature, detailFragment, detailVertex } from './signature.js'
import { cometPool } from './comets.js'
import { height } from './atlas.js'

const { sin, cos, PI, pow, max, min, sqrt } = Math
const pair = [-1, 1]
// Enamel, cutting edge and spark. A common coral keyline on the ground is always hostile.
export const palette = {
  briarhog: [0xad4524, 0xff9737, 0xffec9f],
  iceclaw: [0x1475ef, 0x59eaff, 0xeaffff],
  cinderfin: [0xe3250d, 0xff7526, 0xffed75],
  puffcap: [0xcb2c75, 0xff90b1, 0xffef81],
  warden: [0xdf7429, 0xffd055, 0xfffcd2],
  hydra: [0x7621bf, 0xd557ff, 0xadff74],
  tempest: [0x4931e8, 0x5dbdff, 0xc4ffff],
}
// All profiles are lofted in object space. Instances share one clock, with time and
// spatial variation in the shader so pausing the field also freezes the trails.
const vertex = `uniform float t; attribute vec4 pigment; varying vec4 dye; varying vec2 st; varying vec3 p;
 void main(){
   vec3 local=position;
   ${detailVertex}
   vec4 view=modelViewMatrix*instanceMatrix*vec4(local,1.);
   p=view.xyz; st=uv; dye=pigment;
   gl_Position=projectionMatrix*view;
 }`
const fragment = `${fieldDepth}
${drift}
uniform vec3 heroView; uniform float t; varying vec4 dye; varying vec2 st; varying vec3 p;
 void main(){
   vec3 N=normalize(cross(dFdx(p),dFdy(p))+vec3(.00001));
   float gap=clearance();
   if(gap<-.003)discard;
   float contact=1.-smoothstep(.011,.17,gap);
   float rim=pow(clamp(1.-abs(dot(N,normalize(p+vec3(.00001)))),0.,1.),2.);
   float light=.47+.43*abs(dot(N,normalize(vec3(.31,.81,.41))));
   float u=st.x,v=st.y;
   float vein=sin(31.*u-12.*t+sin(19.*v+u*6.));
   float glow=.12+.2*vein+.34*rim;
   vec3 c=dye.rgb;
   float alpha=dye.a;
   #ifdef THORN
    float channels=sin(18.84956*v+u*7.+.49*sin(u*19.-t*8.));
    float sap=smoothstep(.53,.99,channels);
    c=mix(c*(.24+.62*light),vec3(.72,1.74,.21),sap*(.46+.45*u));
    c+=rim*vec3(.35,.17,.61)+.78*smoothstep(.69,1.,u)*vec3(.7,.28,.66);
    alpha*=smoothstep(.01,.13,u);
   #endif
   #ifdef DUST
    vec2 cloud=flow(vec2(v,u*.43-t*.16),t*.47);
    float coverage=smoothstep(.19,.79,cloud.x+.37*dye.a-.32*rim);
    c=c*(.39+light*.33+.48*u+cloud.y*.32);
    alpha*=coverage*.8*(1.-rim);
   #endif
   #ifdef ICE
    float facet=step(.69,fract(5.*v))*.16+smoothstep(.62,.92,u);
    c=c*(.34+1.46*light*light+glow+facet)+vec3(.25,.52,.65)*rim+facet*.23;
    alpha*=smoothstep(.0,.16,u);
   #endif
   #ifdef BUD
    float rib=pow(abs(cos(6.283185*v)),14.);
    float fleck=smoothstep(.84,1.,sin(u*36.+sin(v*25.)*2.-t*4.));
    c=c*(.44+light*.66+.53*rim+1.38*pow(u,3.)+fleck*.34+rib*.31)+.16*rim+.14*pow(u,4.);
    alpha*=smoothstep(.0,.17,u);
   #endif
   #ifdef CUT
    float mask=sin(3.14159*u);
    float crest=smoothstep(.72,.97,v);
    float grain=.5+.5*sin(v*41.-u*8.+t*4.+sin(9.*u-t*8.));
    float streak=pow(grain,6.);
    c=c*(.77+crest*1.5+streak*.67)+vec3(.63,.68,.59)*crest;
    alpha*=smoothstep(0.,.31,mask)*(.08+.5*v+crest*.49+streak*.31);
   #endif
   #ifdef MIST
    float a=v*6.283185;
    float lines=sin(17.*a+2.*sin(9.*a-u*7.+t*4.)+u*5.-t*6.);
    vec2 brush=flow(vec2(v*3.,u*.66-t*.38),t*.78);
    float k=smoothstep(.24,.98,lines*.53+brush.x);
    alpha*=smoothstep(.1,.61,brush.x+.37-u*.36);
    float edge=pow(max(.0001,1.-u),7.);
    c=c*(.38+1.9*edge+.7*k+glow)+.34*edge;
    alpha*=pow(max(.0001,1.-u),1.7)*(.17+.9*edge+k*.67);
   #endif
   #ifdef STAR
    c=c*(1.29+1.74*rim)+.28*pow(max(0.,sin(u*3.14159)),3.);
   #endif
   #ifdef FLAME
    float a=6.283185*v;
    vec2 brush=flow(vec2(v,u*.53-t*.78),t*1.24);
    float tip=.55+brush.x*.35+.19*sin(3.*a+14.*u-11.*t)+.085*sin(5.*a-23.*u+17.*t);
    float heat=1.-smoothstep(tip-.26,tip+.18,u);
    c=mix(c*.29,vec3(2.24,.185,.012),heat);
    c+=vec3(1.13,1.05,.22)*pow(heat,3.)*(1.-u)*(1.-rim);
    alpha*=smoothstep(.0,.09,u)*heat;
    c*=.37+brush.x*.81+brush.y*.29;
   #endif
   ${detailFragment}
   #if defined(FLAME) || defined(MIST) || defined(DUST)
    alpha*=smoothstep(.0,.285,gap);
   #else
    c+=contact*(.17+.83*dye.rgb);
    alpha*=smoothstep(-.002,.045,gap);
   #endif
   // Leave the silhouette readable when the near wall of a spell crosses the camera.
   float cover=clamp(p.z/min(-.03,heroView.z),.03,1.);
   vec2 delta=(p.xy-cover*heroView.xy)/cover;
   delta.y*=.58;
   alpha*=mix(.16,1.,smoothstep(.29,.84,length(delta)));
   alpha*=smoothstep(.48,2.4,-p.z);
   gl_FragColor=vec4(clamp(c,vec3(0.),vec3(5.)),clamp(alpha,0.,1.));
 }`
function reservoir(root, pipe) {
  const atlas = turbulence()
  const clock = { value: 0 },
    sets = [],
    proxy = new T.Object3D(),
    color = new T.Color()
  function batch(name, geo, limit, add = false) {
    const pigment = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
    geo.setAttribute('pigment', pigment.setUsage(T.DynamicDrawUsage))
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      defines: { [name]: 1 },
      depthTest: false,
      uniforms: {
        t: clock,
        heroView: pipe.heroView,
        ...depthUniforms(pipe),
        turbulence: { value: atlas },
      },
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    const m = new T.InstancedMesh(geo, mat, limit)
    m.name = 'WildFX.' + name
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.renderOrder = add ? 6 : 5
    root.add(m)
    sets.push(m)
    // Y axis is the length of a splinter or the normal of a curved slash.
    return (x, y, z, w, l, d, rx, ry, rz, hue, opacity = 1) => {
      if (m.count >= limit || opacity < 0.008 || w <= 0 || l <= 0) return
      proxy.position.set(x, y, z)
      proxy.scale.set(w, l, d)
      proxy.rotation.set(rx, ry, rz, 'YXZ')
      proxy.updateMatrix()
      color.set(hue)
      pigment.setXYZW(m.count, color.r, color.g, color.b, opacity)
      m.setMatrixAt(m.count++, proxy.matrix)
    }
  }
  const ice = batch(
    'ICE',
    surface(4, 5, (u, v, i) => {
      const r = [0.43, 1, 0.87, 0.59, 0][i],
        a = v * TAU
      return [
        sin(a) * r + 0.41 * u * u,
        [-0.12, 0.19, 0.48, 0.72, 1][i] + sin(a * 2) * 0.08 * r,
        cos(a) * r,
      ]
    }),
    384,
  )
  const bud = batch(
    'BUD',
    surface(13, 8, (u, v) => {
      const a = TAU * v,
        r = pow(max(0, sin(PI * u)), 0.76),
        s = sin(a)
      return [r * s, u, u * u * (1.46 + 0.36 * sin(PI * u)) + 0.26 * r * (cos(a) + s * s)]
    }),
    384,
  )
  const cut = batch(
    'CUT',
    surface(43, 7, (u, v) => {
      const a = (u - 0.5) * 3.34,
        r = 1 - sin(u * PI) * (0.54 * (1 - v) + 0.04 * sin(7 * u))
      return [
        sin(a) * r,
        0.42 * sin(a) + sin(PI * u) * (0.55 * v - 0.35 + 0.086 * sin(u * 8)),
        cos(a) * r,
      ]
    }),
    128,
    true,
  )
  const mist = batch(
    'MIST',
    surface(9, 66, (u, v) => {
      const a = v * TAU,
        r = 0.82 + 0.18 * u + 0.03 * sin(a * 11 + u * 4) + u * 0.109 * sin(a * 7)
      return [sin(a) * r, u * (0.71 + 0.24 * sin(a * 13) + 0.13 * cos(7 * a)), cos(a) * r]
    }),
    48,
  )
  const flame = batch(
    'FLAME',
    surface(19, 13, (u, v) => {
      const a = TAU * v,
        r = pow(max(0, sin(PI * u)), 0.65) * (1.42 - u)
      return [r * sin(a) + u * 0.52 * sin(u * 9), u, r * cos(a) + u * u * 0.71]
    }),
    100,
  )
  const dust = batch(
    'DUST',
    surface(11, 14, (u, v) => {
      const a = v * TAU,
        b = PI * u
      const r = sin(b) * (1 + 0.17 * sin(5 * a + b * 3) + 0.13 * cos(3 * a - b * 7))
      return [sin(a) * r, -cos(b) * 0.68, cos(a) * r]
    }),
    152,
  )
  const thorn = batch(
    'THORN',
    surface(33, 8, (u, v) => {
      const a = v * TAU,
        b = u * 4.52,
        r = (1 - u) * (0.88 + 0.16 * cos(3 * a) + 0.25 * sin(u * 11))
      return [
        sin(a) * r + 0.83 * sin(b * 1.63) * u,
        u + 0.14 * sin(b),
        cos(a) * r + 1.82 * sin(b * 0.82) * u,
      ]
    }),
    96,
  )
  const star = batch(
    'STAR',
    surface(4, 5, (u, v, i) => {
      const r = [0, 0.72, 1, 0.47, 0][i]
      return [r * sin(TAU * v), u - 0.44, r * cos(TAU * v)]
    }),
    1152,
    true,
  )
  const begin = (t) => {
    clock.value = t
    for (const m of sets) m.count = 0
  }
  const end = () => {
    for (const m of sets)
      if ((m.visible = !!m.count)) {
        for (const a of [m.instanceMatrix, m.geometry.attributes.pigment]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, a.itemSize * m.count)
          a.needsUpdate = true
        }
      }
  }
  const art = signature(batch, star, bud, ice, dust)
  return { art, begin, end, ice, bud, cut, mist, star, flame, dust, thorn }
}
const point = new V()
export function attackFX(root, pipe) {
  const { art, begin, end, ice, bud, cut, mist, star, flame, dust, thorn } = reservoir(root, pipe)
  const sources = Array.from({ length: 32 }, () => new V()),
    comets = cometPool(root, pipe)
  let index = 0
  const chargeAt = new V()
  function buildup(h, t, actor, colors) {
    const e = h.owner
    if (!actor || e.boss) return
    const strike = h.end - (h.charge ? 0.37 : 0)
    const left = strike - t
    if (left < 0 || left > 0.54) return
    const crab = e.type === 'iceclaw',
      owl = e.type === 'warden'
    const bone = crab
      ? 'Claw' + (h.end - h.start < 1 ? -1 : 1)
      : owl
        ? 'Hand1'
        : e.type === 'hydra'
          ? 'Head0'
          : 'Head'
    actor.joints[bone].getWorldPosition(chargeAt).sub(root.position)
    const { x, y, z } = chargeAt,
      size = owl ? 0.42 : 0.27
    const power = smooth(0.54, 0.14, left) * smooth(0.012, 0.091, left)
    for (let j = 0; j < 13; j++) {
      const u = (left * 2.4 + j * 0.31) % 1,
        a = t * 4 + j * 2.4
      const r = size * (0.54 + u * u * 3.76)
      star(
        x + sin(a) * r,
        y + r * cos(j * 2.1),
        z + cos(a) * r,
        0.032,
        0.19,
        0.03,
        1.24,
        a,
        0,
        colors[2],
        power * sin(PI * u),
      )
    }
    star(x, y, z, size * 0.74, size * 1.84, size * 0.74, 0, t, 0, colors[1], power)
  }
  function missile(h, t, actor, colors) {
    const [base, edge, core] = colors
    const e = h.owner,
      dt = t - h.launch,
      age = t - h.end
    if (dt < -0.32 || age > 0.19) return
    let src = h.socket
    if (!src) {
      src = h.socket = sources[index++ % sources.length]
      src.set(e.x, height(e.x, e.z) + (e.hover || 0) + e.size * 0.76, e.z)
    }
    if (actor && !h.detached) {
      const bone =
        actor.joints[e.type === 'hydra' ? 'Head' + h.side : e.type === 'cinderfin' ? 'Body' : 'Head']
      // Bone world space includes the combat origin shift. Remove it exactly once.
      bone.getWorldPosition(src).sub(root.position)
      src.x += sin(e.yaw) * e.size * 0.19
      src.z += cos(e.yaw) * e.size * 0.19
      h.detached = dt >= 0
    }
    const peak = e.boss ? 3.3 : e.type === 'puffcap' ? 2.62 : 1.46
    const y = height(h.x, h.z) + 0.26,
      flight = h.end - h.launch
    function at(v) {
      point.set(lerp(src.x, h.x, v), lerp(src.y, y, v) + 4 * peak * v * (1 - v), lerp(src.z, h.z, v))
    }
    const dip = smooth(-0.091, -0.046, age) * (1 - smooth(-0.042, 0, age))
    const gain = smooth(-0.32, 0, dt) * (1 - smooth(0, 0.19, age)) * (1 - 0.39 * dip)
    const r = (e.boss ? 0.36 : e.elite ? 0.259 : 0.212) * gain
    at(clamp(dt / flight))
    const { x, z } = point,
      py = point.y
    art.projectile(h, t, x, py, z, r)
    star(x, py, z, r * 0.77, r * 1.86, r * 0.77, 0, t, 0, core, 0.69)
    for (let i = 0; i < 6; i++) {
      const a = t * 6 + (i * TAU) / 6
      bud(x, py - r, z, r * 0.56, r * 2.38, r * 0.68, 0.29, a, 0.35, i % 2 ? edge : base, 0.87 * gain)
    }
    if (dt > 0) comets.add(src, h, y, peak, dt / flight, 0.19 / flight, r, -t * 12, colors)
  }
  // A banked row of crystals along a claw or thunder lane. The near end leads.
  function lane(h, t, colors) {
    const e = h.owner,
      age = t - h.end,
      dir = h.dir
    const [base, edge, core] = colors
    const owl = e.type === 'warden',
      crab = e.type === 'iceclaw'
    if (h.charge) {
      const trail = t - h.end + 0.37
      if (trail < -0.52) return
      const y = height(e.x, e.z),
        k = smooth(-0.52, -0.02, trail) * (1 - smooth(0.36, 0.57, trail))
      for (const s of pair) {
        cut(e.x, y + 0.49, e.z, 1.13 * k, 0.75, 1.44, 0.18, dir + s * 0.68, s * 0.42, edge, k * 0.78)
        for (let i = 0; i < 9; i++) {
          const v = clamp((trail - i * 0.031) / 0.37),
            p = h.length * smooth(0, 1, v)
          if (!v || v === 1) continue
          const x = h.x + sin(dir) * p + cos(dir) * 0.56 * s,
            z = h.z + cos(dir) * p - sin(dir) * 0.56 * s
          const r = 0.32 * (1 - i / 10)
          if (i % 2 === 0)
            dust(
              x,
              height(x, z) + 0.21,
              z,
              0.54,
              0.69,
              0.72,
              0.13,
              dir,
              0.25 * s,
              0xc8894c,
              0.61 * (1 - i / 10),
            )
          bud(
            x,
            height(x, z) + 0.13,
            z,
            r,
            r * 3,
            r,
            0.39,
            dir + s * 1.72,
            0.3 * s,
            i % 3 ? base : edge,
            0.73,
          )
        }
      }
    } else if (owl || crab) {
      const w = smooth(-0.17, 0.03, age) * (1 - smooth(0.067, 0.36, age))
      const s = crab ? (h.end - h.start < 1 ? -1 : 1) : 1
      const along = h.length * smooth(-0.115, 0.21, age)
      const x = h.x + sin(dir) * along,
        z = h.z + cos(dir) * along
      for (let j = 0; j < 3; j++) {
        const d = 1 - j * 0.135
        cut(
          x,
          height(x, z) + 0.84 - j * 0.16,
          z,
          h.r * 1.25 * d,
          0.94,
          1.98,
          -0.19,
          dir - s * 0.36 + j * 0.21,
          s * (0.66 - 1.54 * smooth(-0.12, 0.26, age)),
          j === 0 ? core : edge,
          w * 0.49 * (1 - j * 0.25),
        )
      }
    }
    if (age < -0.14 || age > 0.74 || h.charge || e.boss) return
    // The Watcher's shield unfolds into two banks of converging, feathered spires.
    if (owl) {
      const power = smooth(-0.11, 0.03, age) * (1 - smooth(0.16, 0.66, age))
      for (const s of pair)
        for (let j = 0; j < 5; j++) {
          const along = 1.65 + j * 2.54,
            d = s * (h.r - 0.1)
          const x = h.x + sin(dir) * along + cos(dir) * d,
            z = h.z + cos(dir) * along - sin(dir) * d
          const l = power * (1.25 + 0.32 * cos(j * 2.54))
          const py = height(x, z) - 0.08
          bud(
            x,
            py,
            z,
            0.185 * l,
            l,
            0.16 * l,
            -0.52,
            dir + s * 1.56,
            -0.14 * s,
            j % 2 ? edge : base,
            0.91 * power,
          )
          bud(
            x,
            py,
            z,
            0.106 * l,
            l * 0.83,
            0.106 * l,
            -0.83,
            dir + s * 1.56,
            -0.18 * s,
            edge,
            0.81 * power,
          )
          star(x, py + l * 0.42, z, 0.038, l * 1.21, 0.038, -0.24, dir + s * 1.56, -0.08 * s, core, power)
        }
      return
    }
    const n = crab ? 9 : 17
    for (let j = 0; j < n; j++) {
      const v = (j + 0.5) / n,
        elapsed = age - v * 0.112
      if (elapsed < 0) continue
      const s = j % 2 ? 1 : -1,
        a = dir + s * 1.5,
        dx = s * h.r * (0.54 + 0.27 * sin(j * 27))
      const x = h.x + sin(dir) * h.length * v + cos(dir) * dx,
        z = h.z + cos(dir) * h.length * v - sin(dir) * dx
      const k = smooth(0, 0.105, elapsed) * (1 - smooth(0.14, 0.57, elapsed))
      const w = (0.22 + 0.115 * sin(j * 15)) * k
      {
        ice(
          x,
          height(x, z) - 0.06,
          z,
          w,
          w * (crab ? 5.7 : 8),
          w * 0.72,
          0.24 + 0.18 * cos(j * 23),
          a,
          0.19 * s,
          j % 3 ? edge : base,
          k,
        )
        star(x, height(x, z) + k * 0.85, z, 0.047 * k, 1.83 * k, 0.047 * k, 0.23, a, 0.2 * s, core)
      }
    }
  }
  function eruption(h, t, colors) {
    const e = h.owner,
      [base, edge, core] = colors,
      age = t - h.end
    const { x, z, r } = h,
      gy = height(x, z),
      crab = e.type === 'iceclaw'
    const flower = e.type === 'hydra' || e.type === 'puffcap',
      fire = e.type === 'cinderfin',
      owl = e.type === 'warden'
    const k = smooth(-0.015, 0.038, age) * (1 - smooth(0.105, 0.65, age))
    const wave = h.inner + (r - h.inner) * (1 - pow(1 - clamp((age + 0.064) / 0.39), 3))
    if (age < -0.07 || age > 0.79) return
    const peak = min(r * 0.6, e.boss ? 4 : e.elite ? 2.73 : 1.87)
    mist(x, gy + 0.062, z, wave * 1.147, k * peak, wave * 1.147, 0, age * 1.7, 0, base, k * 0.92)
    if (crab)
      for (let i = 0; i < 3; i++) {
        const radius = wave * (1.02 - i * 0.042)
        cut(
          x,
          gy + 0.24 + i * 0.096,
          z,
          radius,
          0.43 * k,
          radius,
          0,
          i * 2.09 + age * 4,
          0.034 * sin(i * 4),
          i % 2 ? edge : core,
          k * (i % 2 ? 0.38 : 0.49),
        )
      }
    const n = e.boss ? 0 : flower ? 9 : fire ? 5 : e.type === 'briarhog' ? 0 : 16
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n + age * (fire ? 3 : 0.06)
      const u = clamp((age - 0.07 * (j % 3) * 0.42) / 0.67),
        f = smooth(0, 0.18, u) * (1 - smooth(0.25, 1, u))
      const p = h.inner + (r - h.inner) * (0.52 + 0.22 * sin(j * 17))
      const px = x + sin(a) * p,
        pz = z + cos(a) * p
      const l = (0.75 + 0.31 * cos(j * 3.6)) * peak * f
      const w = l * (flower ? 0.211 : fire ? 0.22 : 0.16)
      if (e.type === 'hydra') {
        const rot = a - 0.14 + 0.35 * u
        thorn(
          px,
          height(px, pz) - 0.07,
          pz,
          l * 0.105,
          l * 1.42,
          l * 0.194,
          0.11 + 0.17 * u,
          rot,
          0.13 * sin(j),
          base,
          f,
        )
        bud(px, height(px, pz), pz, w * 0.68, l * 0.62, 0.45 * l, 0.56, a, 0.22, edge, f * 0.89)
      } else if (fire) {
        flame(
          px,
          height(px, pz) - 0.03,
          pz,
          w * 1.23,
          l * 2.02,
          w,
          0.07 + u * 0.46,
          a,
          0.08 * sin(j),
          base,
          f,
        )
      } else if (flower) {
        bud(
          px,
          height(px, pz) - 0.04,
          pz,
          w,
          l,
          0.39 * l,
          0.14 + u * 0.64,
          a + u * 0.76,
          0.17 * sin(j),
          j % 3 ? base : edge,
          f * 0.98,
        )
        bud(
          px,
          height(px, pz),
          pz,
          w * 0.41,
          l * 0.88,
          0.34 * l,
          0.06 + u * 0.62,
          a + u * 0.71,
          0.14 * sin(j),
          j % 2 ? core : edge,
          f * 0.8,
        )
      } else {
        ice(
          px,
          height(px, pz) - 0.04,
          pz,
          w,
          l,
          w,
          0.17 + u * 0.28,
          a,
          0.16 * sin(j * 4),
          j % 3 ? base : edge,
          f,
        )
        if (crab || owl)
          ice(
            px,
            height(px, pz),
            pz,
            w * 0.53,
            l * 0.82,
            w * 0.52,
            0.36 + u * 0.32,
            a + 0.49,
            0.25,
            edge,
            f,
          )
      }
    }
  }
  function scatter(h, t, [base, edge, core]) {
    const age = t - (h.contact?.time ?? h.end)
    if (age < 0 || age > 0.76) return
    const { x, z } = h.contact ?? (h.charge ? h.owner : h)
    if (h.charge) {
      const k = 1 - pow(1 - clamp(age / 0.44), 3)
      mist(x, height(x, z), z, 2.7 * k, 1.34 * (1 - k), 2.7 * k, 0, age * 3, 0, edge, 1 - k)
    }
    const peak = 1 - smooth(0.015, 0.068, age)
    if (peak && (!h.length || h.charge)) {
      const r = peak * min(1.64, h.r * 0.38)
      for (let j = 0; j < 6; j++) {
        const a = (TAU * j) / 6,
          px = x + sin(a) * h.inner,
          pz = z + cos(a) * h.inner
        star(
          px,
          height(px, pz) + 0.3,
          pz,
          r * 0.105,
          r * 3.7,
          r * 0.1,
          0.96,
          a,
          0.45,
          j % 2 ? edge : core,
          0.67 * peak,
        )
      }
    }
    const n = h.owner.boss ? 24 : h.length ? 16 : 19
    for (let i = 0; i < n; i++) {
      const a = 2.39996 * i,
        life = 0.39 + 0.31 * (0.5 + 0.5 * sin(i * 7)),
        u = clamp(age / life)
      if (u === 1) continue
      const k = 1 - u,
        d = 1 - k * k
      const length = h.charge ? 0 : h.length || 0
      const radius = h.inner + (h.r - h.inner) * (0.19 + (0.81 * ((i * 19) % n)) / n) * d
      const px = x + sin(a) * radius + (sin(h.dir || 0) * length * i) / n,
        pz = z + cos(a) * radius + (cos(h.dir || 0) * length * i) / n
      const y = height(px, pz) + 0.21 + (3.56 + life * 4.78) * u * k
      const size = (0.043 + 0.036 * cos(i * 3)) * sqrt(k)
      star(
        px,
        y,
        pz,
        size,
        k * (0.36 + 0.194 * sin(i * 8)),
        size,
        0.74 + u * 1.74,
        a,
        0,
        i % 2 ? edge : core,
      )
      if (i % 4 === 0 && (h.charge || h.owner.type === 'cinderfin' || h.owner.type === 'briarhog')) {
        const r = 0.22 + u * 0.51
        dust(
          px,
          height(px, pz) + 0.34 + u * 0.75,
          pz,
          r,
          r * 1.21,
          r,
          u * 0.4,
          a,
          0.3,
          h.shot ? 0x593338 : 0xd29156,
          0.68 * sin(u * PI),
        )
      }
      if (i % 3 === 0 && h.owner.type === 'puffcap')
        bud(px, y, pz, size * 1.42, size * 4, size * 1.27, u * 7, a, i + u * 8, base, k)
    }
  }
  function aura(e, t) {
    const [base, edge, core] = palette[e.type]
    const progress = clamp((t - e.start) / (e.finish - e.start))
    const y = height(e.x, e.z) + (e.hover || 0)
    const k = smooth(0, 0.29, progress) * (1 - smooth(0.91, 1, progress))
    if (e.guard) {
      for (let j = 0; j < 11; j++) {
        const a = e.yaw + (j - 5) * 0.247,
          x = e.x + sin(a) * 1.93,
          z = e.z + cos(a) * 1.93
        const h = (2.36 + 0.61 * cos(j * 2.5)) * k
        ice(x, y - 0.31, z, 0.24, h, 0.17, 0.034, a, 0.02, j % 2 ? edge : base, k * 0.52)
        star(x, y + h * 0.5, z, 0.04, h * 1.14, 0.04, 0.036, a, 0, core, k)
      }
      for (let j = 0; j < 3; j++)
        cut(e.x, y + 0.58 + j * 0.74, e.z, 2.04, 0.14, 2.04, 0, e.yaw, 0.15 * sin(t * 3 + j), edge, k)
    } else {
      art.channel(e, t, k, y)
      const r = e.size * 0.61
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4 + t * 2,
          x = e.x + sin(a) * r,
          z = e.z + cos(a) * r,
          l = (t * 0.73 + j * 0.31) % 1
        bud(
          x,
          y + l * e.size,
          z,
          0.14 * k,
          0.74 * k,
          0.23,
          0.35,
          a,
          0.65,
          j % 3 ? 0x42dc7e : core,
          k * sin(l * PI),
        )
      }
      mist(e.x, y + 0.1, e.z, r * 1.36, 1.56 * k, r * 1.36, 0, t * 2, 0, 0x5dff97, k)
    }
  }
  const sunlight = [0x9b4b20, 0xffb238, 0xffefb6]
  // A short ground strike, then rising embers as the skin breaks apart.
  // All instances share the existing field batches and depth fade.
  function afterglow(x, z, size, age, duration, contact, colors, boss = false) {
    const scale = min(2.55, 0.48 + size * 0.28)
    const hit = age - contact
    if (hit >= 0 && hit < 0.62) {
      const count = boss ? 22 : 9
      for (let i = 0; i < count; i++) {
        const u = clamp((hit - 0.043 * (i % 3)) / 0.52)
        const a = i * 2.4
        const r = (0.19 + 0.63 * u * (2 - u)) * (0.94 + 0.24 * sin(i * 3.5)) * scale
        const px = x + r * sin(a),
          pz = z + r * cos(a),
          radius = (0.19 + 0.24 * u) * scale
        dust(
          px,
          height(px, pz) + scale * (0.028 + 0.18 * u),
          pz,
          radius,
          radius * 0.67,
          radius,
          0.08,
          a,
          0.16,
          boss ? 0x937baf : 0xcea36e,
          0.53 * sin(PI * u ** 0.59),
        )
      }
    }
    const span = boss ? 1.19 : 0.65
    const burn = (age - duration + span) / span
    if (burn <= 0) return
    const count = boss ? 94 : 32,
      ground = height(x, z)
    for (let i = 0; i < count; i++) {
      const delay = (0.52 * i) / count,
        u = (burn - delay) / (1 - delay)
      if (u <= 0 || u >= 1) continue
      const a = i * 2.4 + u * 0.67
      const r = (0.31 + 0.34 * cos(5.1 * i) + 0.4 * u) * scale * (boss ? 2 : 1)
      const h = scale * (0.11 + 0.97 * delay + u * (0.88 + 0.34 * cos(i))) * (boss ? 1.63 : 1)
      const size = (0.022 + 0.011 * sin(7 * i)) * scale * sin(u * PI) ** 0.6
      star(
        x + sin(a) * r,
        ground + h,
        z + cos(a) * r,
        size,
        size * (2.5 + u * 1.7),
        size,
        0.24 * cos(i),
        a,
        0.19 * sin(i + u * 3),
        colors[1 + (i % 2)],
        0.93,
      )
    }
  }
  return (f, actors, hidden) => {
    const t = f.clock
    pipe.resetPulse()
    begin(t)
    comets.begin()
    if (!hidden) {
      if (f.down)
        afterglow(
          f.x - 0.54 * sin(f.fallYaw),
          f.z - 0.54 * cos(f.fallYaw),
          1.1,
          f.down,
          2.71,
          1.02,
          sunlight,
        )
      for (const e of actors.keys()) {
        if (!e.hp)
          afterglow(
            e.x,
            e.z,
            e.size,
            f.visualTime - e.defeatedAt,
            e.fallDuration,
            e.landing,
            palette[e.type],
            e.boss,
          )
        else if (e.guard || e.mode === 'channel' || e.mode === 'mend') aura(e, t)
      }
      for (const h of f.hazards) {
        if (!h.owner.hp) continue
        const colors = palette[h.owner.type]
        if (h.shot) missile(h, t, actors.get(h.owner), colors)
        else buildup(h, t, actors.get(h.owner), colors)
        if (h.length) lane(h, t, colors)
        else eruption(h, t, colors)
        art.apply(h, t)
        const elapsed = t - (h.contact?.time ?? h.end),
          fire = h.owner.type === 'cinderfin'
        if (elapsed >= -0.095 && elapsed < (fire ? 0.54 : 0.23)) {
          let x = h.x,
            z = h.z
          const dx = f.x - x,
            dz = f.z - z
          if (h.charge) {
            x = h.contact?.x ?? h.owner.x
            z = h.contact?.z ?? h.owner.z
          } else if (h.length) {
            const along = clamp(dx * sin(h.dir) + dz * cos(h.dir), 0, h.length)
            x += along * sin(h.dir)
            z += along * cos(h.dir)
          } else if (h.inner) {
            const frac = h.inner / max(0.001, Math.hypot(dx, dz))
            x += dx * frac
            z += dz * frac
          }
          const strength =
            (h.owner.elite || h.owner.boss ? 1 : 0.73) *
            (1 - smooth(2.5, 8, Math.hypot(f.x - x, f.z - z)))
          pipe.focusImpact(x - f.ox, height(x, z) - f.oy + 0.5, z - f.oz, elapsed, strength, fire)
        }
        scatter(h, t, colors)
      }
    }
    end()
    comets.end()
  }
}
