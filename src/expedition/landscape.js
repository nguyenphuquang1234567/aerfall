import { waystone } from './waystone.js'
import * as T from 'three'
import { V, TAU, buffer, surface, rng, fit, paint, mesh } from '../mesh.js'
import { smooth, clamp, lerp } from '../combat.js'
import {
  radius,
  dist,
  height,
  regions,
  weights,
  blendAt,
  regionAt,
  roadAt,
  landmarks,
  lakes,
  shrines,
  camps,
  altar,
  waterAt,
  winds,
} from './atlas.js'
import { pigments, nursery, understory } from './garden.js'
import { bestiary } from './wildlife.js'
const { sin, cos, hypot } = Math
const color = (c) => new T.Color(c)
const groundColors = regions.map((r) => color(r.soil)),
  stoneColors = regions.map((r) => color(r.rock))
const track = color(0xe9bf81),
  ice = color(0xa9cbea)
export function terrainColor(x, z, c = new T.Color()) {
  const k = blendAt(x, z)
  c.setRGB(0, 0, 0)
  for (let j = 0; j < 5; j++)
    ((c.r += groundColors[j].r * weights[k + j]),
      (c.g += groundColors[j].g * weights[k + j]),
      (c.b += groundColors[j].b * weights[k + j]))
  const path = roadAt(x, z),
    cliff = Math.abs(height(x - 1, z) - height(x + 1, z)) + Math.abs(height(x, z - 1) - height(x, z + 1))
  c.lerp(stoneColors[regionAt(x, z)], 0.76 * smooth(1, 2.4, cliff))
  c.multiplyScalar(
    1 +
      0.08 * sin(x * 1.2 + z * 0.5) +
      0.14 * cos(0.28 * x + sin(0.5 * z)) +
      0.09 * sin(0.74 * z - x * 0.59),
  )
  c.lerp(
    weights[k + 2] > 0.6 ? ice : track,
    (0.88 + 0.06 * cos(z * 2.1)) * (1 - smooth(1.22, 2.69, path + 0.28 * cos(x * 3 + z))),
  )
  const d = dist(x, z, altar)
  if (d < 20) c.lerp(ice, 0.54 * (1 - smooth(15, 20, d)))
  return c
}
function landscape(root, stone, time, pigment, ground) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.anisotropy = 4
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      tile: { value: stone },
      clock: time,
      paintMap: { value: pigment },
      ground: { value: ground },
    })
    s.vertexShader =
      'varying vec3 localP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localP=position;')
    s.fragmentShader =
      'varying vec3 localP;uniform sampler2D tile,paintMap,ground;uniform float clock;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
  #include <color_fragment>
  vec2 p=localP.xz;
  vec4 soil=texture2D(ground,p/432.+.5);
  vec4 wash=texture2D(paintMap,p*.083);
  vec4 grit=texture2D(paintMap,p*.51+wash.gb*.037);
  vec4 grain=texture2D(paintMap,p*.026);
  float chalk=texture2D(tile,mat2(.2,.3,-.3,.2)*p).r;
  float cloud=smoothstep(.27,.76,sin(p.x*.098+clock*.11)*cos(p.y*.085-2.+clock*.064)+.29*sin(p.y*.22));
  float track=smoothstep(.35,.67,soil.g+.41*(wash.r-.52)+.16*(grit.g-.5));
  float stipple=.29*wash.r+.29*grit.g+.18*grit.r+.14*grain.r+.10*grit.a;
  diffuseColor.rgb*=mix(vec3(.56,.68,.72),vec3(1.06,1.09,.99),smoothstep(.16,.74,stipple));
  diffuseColor.rgb+=vec3(.06,.067,.026)*smoothstep(.5,.69,stipple);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.8,.94),cloud);
  if(track>.001){
   // Broken sandstone paving, fine grit and moss showing through the mortar.
   vec2 uv=mat2(.92,.39,-.39,.92)*p*vec2(1.14,1.63)+.091*(wash.gb+grit.rb*.41);
   uv.x+=floor(uv.y)*.497;
   vec2 cell=floor(uv),q=fract(uv)-.5;
   float id=fract(52.982*fract(dot(cell,vec2(.2131,.1751))));
   vec2 h=abs(q)-vec2(.395,.38);
   float sdf=length(max(vec2(0.),h))+min(max(h.x,h.y),0.)-.091;
   float wear=smoothstep(.32,.6,grain.r*.37+wash.r*.34+id*.29+.13*grit.g);
   float line=1.-smoothstep(-.021,.017,sdf);
   float lip=smoothstep(-.08,-.046,sdf)*(1.-smoothstep(-.038,-.016,sdf));
   float mixin=track*wear*(1.-smoothstep(22.,43.,length(vViewPosition)));
   vec3 slab=diffuseColor.rgb*(.83+.18*id+.14*grit.r)+vec3(.033,.029,.038);
   slab+=vec3(.11,.098,.081)*lip*(.36-q.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,slab*mix(vec3(.61,.54,.48),vec3(1.),line),mixin);
   diffuseColor.rgb+=track*vec3(.127,.1,.058)*(smoothstep(.74,.82,grit.a)-.46*smoothstep(.72,.86,grit.g));
  }
  float shade=soil.r*(.77+.29*grit.g);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.25,.28,.36),shade);
  diffuseColor.rgb*=1.-.42*soil.b;
  vec2 court=p-vec2(48.,-101.);
  float r=length(court);
  if(r<16.){
   float az=atan(court.y,court.x);
   float band=abs(fract(r*.38)-.5);
   float ray=abs(fract(az*3.8197)-.5);
   vec3 slate=mix(vec3(.17,.24,.32),vec3(.54,.61,.62),chalk);
   slate*=1.-.35*(1.-smoothstep(.00,.03,min(band,ray)));
   float glyph=abs(r-11.-cos(az*12.)*1.1);
   slate=mix(slate,vec3(1.,.64,.21),1.-smoothstep(.04,.13,min(glyph,min(abs(r-9.),abs(r-13.)))));
   diffuseColor.rgb=mix(diffuseColor.rgb,slate,1.-smoothstep(14.,16.,r));
  }
  `,
      )
  }
  const c = color(0)
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++) {
      const g = surface(54, 54, (u, v, a, b) => {
        const x = i * 54 + b,
          z = j * 54 + a
        return [x, height(x, z), z, terrainColor(x, z, c)]
      })
      const m = mesh(g, mat, root)
      m.receiveShadow = true
    }
  for (const [i, [x, z, w, h]] of lakes.entries()) {
    const m = mesh(
      surface(28, 28, (u, v) => [(v - 0.5) * w * 2.35, 0, (u - 0.5) * h * 2.35]),
      new T.MeshPhongMaterial({
        color: i === 4 ? 0x82dcff : 0x37c5c6,
        transparent: true,
        opacity: 0.76,
        specular: 0xafffff,
        shininess: 44,
      }),
      root,
    )
    m.position.set(x, [1, 1, 1, 6, 23][i], z)
    m.material.onBeforeCompile = (s) => {
      s.uniforms.waterTime = time
      s.vertexShader =
        'uniform float waterTime;varying vec2 pool;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
    pool=uv;transformed.y+=.024*sin(position.x*1.77+waterTime*2.)*sin(position.z*.96+waterTime);`,
        )
      s.fragmentShader =
        'uniform float waterTime;varying vec2 pool;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float d=length(pool-.5)*2.35;
    if(d>1.07)discard;
    float ripple=sin(pool.y*161.+sin(pool.x*53.+waterTime)*1.6+waterTime*1.6)+sin(pool.x*47.+pool.y*58.-waterTime);
    diffuseColor.rgb+=.84*smoothstep(1.79,1.94,ripple)+.35*smoothstep(.61,.9,d);
    diffuseColor.a*=1.-smoothstep(.86,1.07,d);`,
        )
    }
  }
}
function habitat(root, solids, time, pigment) {
  const random = rng(838),
    matrix = new T.Object3D(),
    plants = nursery(root, time, pigment)
  const fields = [...camps.flat(), [-73, 39], [-47, -86], [87, 65], [0, -15]]
  for (const [kind, count] of [
    ['tree', 1330],
    ['rock', 1650],
    ['grass', 105000],
  ]) {
    for (let j = 0; j < count; j++) {
      const x = random() * 396 - 198,
        z = random() * 396 - 198,
        y = height(x, z),
        zone = regionAt(x, z),
        d = hypot(x, z)
      const grass = kind === 'grass',
        rock = kind === 'rock',
        edge = d > radius(x, z) - 14
      if (
        d > radius(x, z) ||
        dist(x, z, altar) < (grass ? 16 : 21) ||
        roadAt(x, z) < (grass ? 1.44 : 4.5) ||
        waterAt(x, z)
      )
        continue
      if (grass && zone === 2 && random() < 0.72) continue
      const plateau = zone === 3 && rock
      if (!grass) {
        if (winds.some((w) => dist(x, z, w) < 6)) continue
        if (z > 98 && z < 121 && Math.abs(x) < 12) continue
        if (!rock && zone === 3 && random() < 0.84) continue
        if (
          fields.some(([a, b]) => hypot(a - x, b - z) < 8.1) ||
          shrines.some((s) => dist(x, z, s) < 6) ||
          landmarks.some(([, a, b, h]) => hypot(a - x, b - z) < h * 0.49)
        )
          continue
        if (!rock && sin(0.128 * x + 0.095 * z) + sin(0.135 * z) < -0.24) continue
      }
      const tall = rock && (edge || plateau || zone === 2) && random() < 0.51
      const h = grass
        ? 0.48 + random() * 0.69
        : rock
          ? tall
            ? 4 + random() * (edge ? 23 : 9)
            : 0.37 + random() ** 3 * 2.2
          : 4 + random() ** 1.42 * 8
      const w = grass ? 1 : rock ? (tall ? 1.4 + random() * 2.56 : h * 1.19) : h * (zone === 2 ? 1 : 0.91)
      matrix.position.set(x, y - (grass ? 0 : rock ? 0.19 : 0.16), z)
      matrix.rotation.y = random() * TAU
      matrix.scale.set(w, h, w * (0.76 + random() * 0.46))
      matrix.updateMatrix()
      if (grass) {
        // Tangent plane of the terrain under this spray, keeping the blade
        // roots embedded on banks and slopes without tilting the tips.
        const dx = height(x + 0.5, z) - height(x - 0.5, z),
          dz = height(x, z + 0.5) - height(x, z - 0.5)
        const m = matrix.matrix.elements
        m[1] = m[0] * dx + m[2] * dz
        m[9] = m[8] * dx + m[10] * dz
      }
      if (!grass && h > 1.2) {
        const span = Math.max(matrix.scale.x, matrix.scale.z)
        if (rock) solids.push({ x, z, r: span * 0.77, kind })
        else {
          // Two sections of the leaning wood at shin and shoulder height.
          // Roots below the ankle do not expand the walkable footprint.
          const trunk = span * 0.053 + 0.045
          solids.push({ x, z, r: trunk, kind, h })
          const q = zone === 2 ? 0.32 : 1
          const offset = 0.013 * q * smooth(0.13, 0.31, 1.46 / h)
          const local = new V(offset, 0, -0.84 * offset).applyMatrix4(matrix.matrix)
          if (offset > 0.003) solids.push({ x: local.x, z: local.z, r: trunk * 0.9, kind: 'branch' })
        }
      }
      plants.add(kind, zone, matrix, color(0xffffff).multiplyScalar(0.81 + random() * 0.32))
    }
  }
  return plants.finish()
}
function shrinesAndTowers(root, assets, solids, time) {
  const towers = []
  for (const [name, x, z, h, yaw, r] of landmarks) {
    const model = fit(assets[name].scene.clone(), h)
    paint(model, 1.08)
    model.position.add(new V(x, height(x, z) - h * 0.04, z))
    model.rotation.y = yaw
    model.traverse((o) => (o.frustumCulled = true))
    root.add(model)
    towers.push({ model, x, z, r: r || 1.6 })
    if (!r)
      for (const sign of [-1, 1]) {
        const a = h * (name === 'gate' ? 0.49 : 0.38) * sign
        solids.push({ x: x + cos(yaw) * a, z: z - sin(yaw) * a, r: h * 0.106 })
      }
  }
  const rand = rng(92)
  for (let i = 0; i < 30; i++) {
    const a = (TAU * i) / 30,
      d = 219 + rand() * 32,
      h = 28 + rand() * 61
    const island = fit(assets.island.scene.clone(), h)
    island.position.set(sin(a) * d, rand() * 36 - 14, cos(a) * d)
    island.rotation.y = i * 4.7
    island.traverse((o) => {
      o.frustumCulled = true
      o.castShadow = false
    })
    root.add(island)
  }
  const beacons = [],
    shrine = waystone(time)
  for (const { x, z } of shrines) {
    const p = new T.Group()
    p.position.set(x - 3.85, height(x - 3.85, z - 1.7), z - 1.7)
    root.add(p)
    solids.push({ x: p.position.x, z: p.position.z, r: 0.73 })
    beacons.push(shrine(p))
  }
  return (f, t, camera) => {
    for (const o of towers) {
      const px = camera.position.x + f.ox,
        pz = camera.position.z + f.oz
      const tx = px - f.x,
        tz = pz - f.z
      const u = clamp(((o.x - f.x) * tx + (o.z - f.z) * tz) / (tx * tx + tz * tz + 0.0001))
      o.model.visible = u < 0.17 || dist(f.x + tx * u, f.z + tz * u, o) > o.r + 1
    }
    for (let i = 0; i < beacons.length; i++) {
      beacons[i].rotation.y = t * 0.76 + i
      beacons[i].position.y = 1.87 + 0.09 * sin(1.82 * t + i)
    }
  }
}
function airways(root) {
  const geometry = surface(56, 6, (u, v) => {
    const a = u * TAU * 1.23,
      r = 1.29 - u * 0.66 + 0.32 * sin(u * Math.PI) * (v - 0.5)
    return [r * sin(a), u * 3 + 0.32 * (v - 0.5) * sin(Math.PI * u), r * cos(a)]
  })
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { t: { value: 0 } },
    vertexShader: `varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float t; varying vec2 p; void main(){
  float energy=pow(max(.0001,sin(p.x*3.14159)),.68)*(.64+.32*sin(17.*p.x-6.*t));
  float seam=1.-smoothstep(.02,.11,abs(p.y-.58));
  gl_FragColor=vec4(vec3(.18,.88,.78)+vec3(1.28,.92,.64)*seam,energy*(.53+.42*seam));}`,
  })
  const rails = winds.map((w) => {
    const g = new T.Group()
    g.position.set(w.x, height(w.x, w.z), w.z)
    root.add(g)
    for (let i = 0; i < 3; i++) mesh(geometry, material, g).rotation.y = (i * TAU) / 3
    return g
  })
  const streamer = surface(32, 4, (u, v) => [
    (v - 0.5) * 0.23 * sin(Math.PI * u),
    0.19 * sin(7 * u) + v * 0.04,
    -6 * u,
  ])
  const ribbons = [-1, 1].map(() => mesh(streamer, material, root))
  return (g, t) => {
    const f = g.field
    material.uniforms.t.value = t
    rails.forEach((o, i) => {
      o.visible = dist(f.x, f.z, winds[i]) < 60
      o.rotation.y = t * 2.26
    })
    ribbons.forEach((o, i) => {
      o.visible = f.lift > 1
      if (!o.visible) return
      const k = i ? 1 : -1
      o.rotation.set(0.07 * sin(t * 3), g.yaw, 0.25 * k, 'YXZ')
      o.position.set(
        f.x + k * cos(g.yaw) * 0.74,
        f.lift + height(f.x, f.z) + 1.29,
        f.z - k * sin(g.yaw) * 0.74,
      )
      o.scale.z = clamp(f.lift / 7)
    })
  }
}
function drift(root) {
  const random = rng(83),
    m = new T.Object3D(),
    count = 240
  const geo = surface(4, 2, (u, v) => [
    (v - 0.5) * sin(u * Math.PI) * 0.106,
    v * 0.029 + 0.024 * sin(u * TAU),
    u * 0.167,
  ])
  const flight = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide }), count)
  flight.frustumCulled = false
  root.add(flight)
  const data = Array.from({ length: count }, () => [
    random() * 40,
    random() * 13,
    random() * 40,
    random() + 0.36,
  ])
  let zone = -1
  return (f, t) => {
    flight.position.set(f.x, height(f.x, f.z), f.z)
    const frost = f.zone === 2
    for (let i = 0; i < count; i++) {
      const [x, y, z, k] = data[i]
      const wrap = (x, r) => x - r * Math.floor(x / r)
      m.position.set(
        wrap(x + t * 1.82 - f.x, 40) - 20,
        wrap(y - t * k * 1.3, 13) - 1,
        wrap(z + sin(k * t) * 2 - f.z, 40) - 20,
      )
      m.rotation.set(i + t * k, t * 1.7, i * 0.06 + t * 2)
      m.scale.setScalar(k * (frost ? 0.44 : 0.78))
      m.updateMatrix()
      flight.setMatrixAt(i, m.matrix)
      if (zone !== f.zone)
        flight.setColorAt(
          i,
          color([0xffdc77, 0xffafd6, 0xffffff, 0xff823d, 0xd2baff][f.zone]).multiplyScalar(1.62),
        )
    }
    if (zone !== f.zone) flight.instanceColor.needsUpdate = true
    zone = f.zone
    flight.instanceMatrix.needsUpdate = true
  }
}
export function makeLandscape(scene, assets, effects, pipe) {
  const root = new T.Group(),
    time = { value: 0 },
    solids = []
  const payload = new T.Group()
  effects.add(payload)
  scene.add(root)
  assets.sky.mapping = T.EquirectangularReflectionMapping
  assets.sky.colorSpace = T.SRGBColorSpace
  scene.background = assets.sky
  scene.backgroundRotation.y = 1.77
  scene.fog = new T.FogExp2(0xc3e5ff, 0.0118)
  const sun = new T.DirectionalLight(0xffecd3, 2.55),
    ambient = new T.HemisphereLight(0xf3f7ff, 0xe8ccc6, 1.54)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 82 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.031
  sun.shadow.bias = -0.00018
  scene.add(sun, sun.target, ambient)
  const pigment = pigments()
  const cull = habitat(root, solids, time, pigment),
    landmark = shrinesAndTowers(root, assets, solids, time),
    wind = drift(root),
    currents = airways(root),
    wild = bestiary(root, assets, payload, pipe)
  landscape(root, assets.stone, time, pigment, understory(solids))
  const sunOffset = new V(-21, 32, 14),
    stormTint = color(0x8496d3),
    tones = regions.map((z) => color(z.sky)),
    fog = tones.map((t) => color(0xb4dfff).lerp(t, 0.53))
  return (g, camera, reverse, dt) => {
    const f = g.field
    if (!f.attached) {
      f.installSolids(solids)
      f.attached = true
    }
    time.value = g.time
    root.position.set(-f.ox, -f.oy, -f.oz)
    payload.position.copy(root.position)
    sun.target.position.set(g.x, f.elevation, g.z)
    sun.position.copy(sun.target.position).add(sunOffset)
    const weather = f.boss?.aggro,
      fade = 1 - Math.exp(-dt * 1.55)
    sun.color.lerp(tones[f.zone], fade)
    scene.fog.color.lerp(weather ? stormTint : fog[f.zone], fade)
    scene.fog.density = lerp(scene.fog.density, weather ? 0.024 : f.zone === 2 ? 0.015 : 0.011, fade)
    scene.backgroundIntensity = lerp(
      scene.backgroundIntensity,
      weather ? 0.38 : f.zone === 4 ? 0.76 : 1,
      fade,
    )
    sun.intensity = lerp(sun.intensity, weather ? 1.38 : 2.68, fade)
    landmark(f, g.time, camera)
    wind(f, g.time)
    currents(g, g.time)
    cull(f, camera)
    wild(g, camera, reverse)
  }
}
