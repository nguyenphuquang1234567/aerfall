import { tracery } from './tracery.js'
import { attackFX, palette } from './attackFX.js'
import { storm } from './thunder.js'
import * as T from 'three'
import { animate, actor } from './motion.js'
import { TAU, mesh, surface } from '../mesh.js'
import { clamp, smooth } from '../combat.js'
import { height, dist } from './atlas.js'
import { species } from './field.js'
const { sin, cos } = Math
// Terrain-conforming attack areas. UV.x is the distance from the centre or start of the rush.
function contour(root) {
  const geo = surface(18, 64, () => [0, 0, 0])
  geo.attributes.position.setUsage(T.DynamicDrawUsage)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      progress: { value: 0 },
      age: { value: -1 },
      ratio: { value: 0 },
      opacity: { value: 1 },
      lane: { value: 0 },
      tint: { value: new T.Color() },
      edge: { value: new T.Color() },
      count: { value: 0 },
      hole: { value: 0 },
    },
    vertexShader:
      'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: tracery,
  })
  const o = mesh(geo, mat, root)
  o.visible = false
  o.frustumCulled = false
  return o
}
function placeContour(o, h, calm = false) {
  const { position: p, uv } = o.geometry.attributes
  const a = h.dir || 0,
    sa = sin(a),
    ca = cos(a)
  const inner = h.inner || 0,
    outer = calm ? 6 : h.r
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i),
      r = inner + (outer - inner) * u
    const x = h.length ? u * h.length * sa + (v - 0.5) * 2 * outer * ca : r * sin(TAU * v)
    const z = h.length ? u * h.length * ca - (v - 0.5) * 2 * outer * sa : r * cos(TAU * v)
    p.setXYZ(i, x, height(x + h.x, z + h.z) + 0.075, z)
  }
  p.needsUpdate = true
  const m = o.material.uniforms
  m.age.value = -1
  m.ratio.value = h.length ? h.length / outer : inner / outer
  o.userData.length = h.length
  m.lane.value = +!!h.length
  m.hole.value = +!!inner
  m.tint.value.set(calm ? 0x36e9ed : 0xf51b20)
  m.edge.value.set(calm ? 0x92ffff : palette[h.owner.type][1])
  m.count.value = h.length
    ? Math.max(2, Math.round(h.length / (outer * 1.54)))
    : Math.round(4 + outer * 0.37) * 2
  m.opacity.value = 1
  o.position.set(h.x, 0, h.z)
  return o
}
function vortex(root) {
  const group = new T.Group()
  root.add(group)
  for (let j = 0; j < 4; j++) {
    const geo = surface(52, 6, (u, v) => {
      const r = 1 + 0.12 * sin(19 * u + j) + 0.22 * sin(u * Math.PI) * (v - 0.5),
        a = u * 5.72 + j * 2.4
      return [sin(a) * r, cos(a) * r * 1.42, (v - 0.5) * 0.46 + 0.29 * sin(3 * a)]
    })
    mesh(
      geo,
      new T.MeshBasicMaterial({
        color: j % 2 ? 0x8f60ff : 0x95faff,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.73,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
      group,
    )
  }
  mesh(
    surface(14, 50, (u, v) => [sin(v * TAU) * u, cos(v * TAU) * u * 1.42, -0.67 * (1 - u)]),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { t: { value: 0 } },
      vertexShader:
        'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float t;void main(){
  float a=25.1327*p.y+14.*p.x+t*4.;float k=sin(a+sin(7.*a+p.x*6.))*.43+.54;
  gl_FragColor=vec4(mix(vec3(.04,.01,.14),vec3(.69,.21,1.62),pow(k*p.x,2.))+pow(p.x,12.)*vec3(.2,.89,1.24),1.);
  }`,
    }),
    group,
  )
  return group
}
export function bestiary(root, assets, payload, pipe) {
  const stormFX = storm(root, payload, pipe),
    spells = attackFX(payload, pipe),
    actors = new Map(),
    pool = {},
    marks = new Map(),
    free = Array.from({ length: 32 }, () => contour(root)),
    portals = [vortex(root), vortex(root)]
  for (const key of Object.keys(species)) {
    const item = actor(assets[key], key, root)
    item.group.visible = false
    pool[key] = [item]
  }
  const gem = surface(4, 5, (u, v, i) => [
    sin(v * TAU) * [0, 0.66, 1, 0.54, 0][i],
    (u - 0.34) * 4,
    cos(v * TAU) * [0, 0.66, 1, 0.54, 0][i],
  ])
  const sparks = new T.InstancedMesh(gem, new T.MeshBasicMaterial({ side: T.DoubleSide }), 800)
  sparks.setColorAt(0, new T.Color(0xffffff))
  sparks.frustumCulled = false
  root.add(sparks)
  const proxy = new T.Object3D(),
    tint = new T.Color()
  let used = 0
  function piece(x, y, z, r, k, a, c) {
    if (used >= 800) return
    proxy.position.set(x, y, z)
    proxy.scale.set(r, r * k, r)
    proxy.rotation.set(sin(a) * 0.84, a, cos(a) * 0.86)
    proxy.updateMatrix()
    sparks.setMatrixAt(used, proxy.matrix)
    sparks.setColorAt(used++, tint.set(c).multiplyScalar(1.86))
  }
  return (g, camera, reverse) => {
    const f = g.field,
      t = f.clock,
      cutaway = g.action?.id === 'r' && g.action.t > 0.14 && g.action.t < g.moves.r.length - 0.48,
      index = {}
    used = 0
    actors.clear()
    for (const e of f.enemies) {
      if (
        (!e.hp && (e.defeatedAt === undefined || g.time - e.defeatedAt >= e.fallDuration)) ||
        dist(f.x, f.z, e) > (e.boss ? 108 : e.elite ? 70 : 48) ||
        // Vela's profile is filmed from inside the pack. Bring everyone
        // back on the release cut, with all combat positions preserved.
        (reverse && (g.bow || e === f.target))
      )
        continue
      const k = e.type,
        i = index[k] || 0
      const obj = (pool[k][i] ??= actor(assets[k], k, root))
      index[k] = i + 1
      obj.group.visible = true
      animate(obj, e, g.time, f.clock)
      // One quiet transient for each diagonal pair near the listener.
      if (e.hp && obj.footfall && !cutaway) {
        const level = clamp(1 - dist(f.x, f.z, e) / 9)
        const crab = e.type === 'iceclaw'
        if (level > 0.04)
          f.sound(
            e,
            obj.footfall > 0 ? 'step' : 'stepR',
            level * (crab ? 0.108 : 0.18),
            (crab ? 1.67 : 0.73) + 0.043 * obj.footfall,
          )
      }
      actors.set(e, obj)
    }
    stormFX(f, cutaway, actors.get(f.boss))
    spells(f, actors, cutaway)
    for (const k in pool)
      for (let i = index[k] || 0; i < pool[k].length; i++) pool[k][i].group.visible = false
    for (const [key, o] of marks)
      if ((!f.hazards.includes(key) || t - key.end > 1.06) && !f.events.includes(key)) {
        o.visible = false
        free.push(o)
        marks.delete(key)
      }
    for (const h of f.hazards) {
      if (t - h.end > 1.06) continue
      if (!marks.has(h)) marks.set(h, placeContour(free.pop() || contour(root), h))
      if (marks.get(h).userData.length !== h.length) placeContour(marks.get(h), h)
      marks.get(h).visible = !cutaway
      if (cutaway) continue
      const mat = marks.get(h).material
      const pct = clamp((t - h.start) / Math.max(0.001, h.end - h.start - (h.charge ? 0.37 : 0)))
      mat.uniforms.progress.value = pct
      mat.uniforms.age.value = t - h.end
      mat.uniforms.opacity.value = 1 - smooth(0.29, 1.06, t - h.end)
    }
    let i = 0
    for (const ev of f.events) {
      if (ev.kind === 'Rogue elite' || ev.kind === 'Ambush') continue
      const o = (portals[i] ??= vortex(root))
      i++
      o.visible = !cutaway
      o.position.set(ev.x, height(ev.x, ev.z) + 2.46, ev.z)
      o.rotation.y = t * 0.87
      o.scale.setScalar(1.38 + 0.057 * sin(t * 3))
      o.children[4].material.uniforms.t.value = t
      if (ev.kind === 'Sky breach') {
        if (!marks.has(ev)) marks.set(ev, placeContour(free.pop() || contour(root), ev, true))
        marks.get(ev).visible = !cutaway
        marks.get(ev).material.uniforms.progress.value = ev.progress / 9
      }
    }
    for (; i < portals.length; i++) portals[i].visible = false
    for (const hit of f.sparks) {
      const u = clamp((g.time - hit.at) / 0.74)
      for (let j = 0; j < 26; j++) {
        const a = j * 2.4,
          r = hit.size * (1 - (1 - u) ** 4) * (0.51 + (j % 5) * 0.28)
        piece(
          hit.x + sin(a) * r,
          height(hit.x, hit.z) + 0.61 + hit.size * (u * (2 + (j % 4)) - 4 * u * u),
          hit.z + cos(a) * r,
          0.065 * (1 - u) * hit.size,
          1.6,
          a,
          hit.color,
        )
      }
    }
    sparks.count = used
    sparks.instanceMatrix.needsUpdate = true
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true
  }
}
