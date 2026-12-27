import * as T from 'three'
import { rng } from '../mesh.js'
import { smooth as s } from '../combat.js'
import { liquid, streams, spatters } from '../athy/blood.js'
import { sever, headDrop, bounce, firstKnee, chestDrop } from './ending.js'

const { min, max, sin, cos, sqrt } = Math
const gravity = 4.82

// A single meniscus across the broad stain. Its shape follows channels
// in the ice. The narrow runnels fill first and do not expand with the rim.
function stain(group, point) {
  const radius = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { radius },
    vertexShader: `
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float radius;
      void main(){
        vec2 q=p*vec2(1.,1.19);
        float a=atan(q.y,q.x+.0001);
        float vein=sin(p.x*47.+5.*sin(p.y*12.))*.004+sin(p.y*64.-13.*p.x)*.006;
        float d=length(q)*(.96+.125*sin(3.*a)+.056*sin(8.*a)+.035*sin(19.*a)+.018*sin(47.*a));
        d=min(d,length((q-vec2(-.29,-.34))*vec2(.83,1.47))+.30);
        d=min(d,length((q-vec2(.36,-.12))*vec2(1.,1.55))+.32);
        float edge=radius-d-vein;
        if(edge<0.)discard;
        float sky=smoothstep(.69,1.,sin(22.*p.y-6.*p.x+vein*62.));
        float wet=(1.-smoothstep(0.,.018,edge))*sky;
        float body=smoothstep(-.24,.17,p.y);
        vec3 wine=mix(vec3(.23,.001,.01),vec3(.055,.0004,.005),smoothstep(.0,.147,edge));
        wine*=1.-.71*body;
        wine+=vec3(.19,.049,.065)*wet+vec3(.021,.009,.026)*sky*sky*(1.-body);
        gl_FragColor=vec4(wine,1.);
      }`,
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  sheet.rotation.x = -Math.PI / 2
  sheet.position.set(point.x, 0.0028, point.z + 0.178)
  group.add(sheet)
  return (t) => {
    sheet.visible = t > chestDrop
    radius.value = 0.067 + 0.58 * (1 - (1 - s(chestDrop, 4.83, t)) ** 2) ** 0.5
  }
}

// The collar path records where the jet originated. Fluid that has
// already left the wound never moves with the collapsing skeleton.
function blood(root, bones, fall, touch) {
  const group = new T.Group()
  group.name = 'Blood on ice'
  root.add(group)
  const wet = liquid()
  const caps = new T.SphereGeometry(1, 28, 10)
  const neck = new T.Mesh(caps, wet),
    jaw = new T.Mesh(caps, wet)
  neck.position.fromArray(fall.collar)
  jaw.position.fromArray(fall.jaw)
  neck.scale.set(0.039, 0.012, 0.036)
  jaw.scale.set(0.036, 0.007, 0.034)
  bones.Neck.add(neck)
  bones.Head.add(jaw)
  const path = fall.paths.map((p) => new T.Vector3().fromArray(p).multiplyScalar(0.001))
  const head = fall.heads.map((p) => new T.Vector3().fromArray(p).multiplyScalar(0.001))
  const seep = stain(group, path.at(-1))
  function sample(dst, positions, t) {
    const f = min(t * fall.fps, positions.length - 1)
    const i = Math.floor(f)
    return dst.copy(positions[i]).lerp(positions[min(i + 1, positions.length - 1)], f - i)
  }
  const source = (dst, t) => sample(dst, path, t)
  const jets = [
    [0, 0.237, -1.67, 4.47, 0.56, 0.056],
    [0.008, 0.144, -3.49, 1.65, 0.39, 0.029],
    [0.019, 0.31, -0.23, 3.71, 1.49, 0.042],
    [0.038, 0.16, 0.68, 4.04, 0.23, 0.026],
    [0.073, 0.14, -2.11, 2.65, -1.47, 0.027],
    [0.297, 0.272, -1.27, 3.36, 0.96, 0.049],
    [0.315, 0.2, 0.54, 2.58, 1.35, 0.033],
    [0.64, 0.21, -0.09, 2.44, 1.01, 0.037],
    [0.67, 0.142, -1.67, 1.88, 1.39, 0.031],
    [firstKnee - sever, 0.16, -0.21, 1.52, 1.61, 0.039],
    [1.4, 0.318, 0.27, 0.48, 1.07, 0.026],
    [1.79, 0.27, -0.32, -0.97, 1.51, 0.021],
  ].map(([delay, duration, x, y, z, r]) => ({ start: sever + delay, duration, x, y, z, r }))
  const jet = streams(jets, wet, source, touch)
  jet.mesh.name = 'Collar spray'
  const random = rng(4077)
  const count = touch ? 100 : 218
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, touch ? 6 : 10, touch ? 5 : 7), wet, count)
  const pool = spatters(count + 72)
  pool.name = 'Ice stains'
  drops.name = 'Blood droplets'
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
  drops.frustumCulled = false
  group.add(jet.mesh, drops, pool)
  const beads = Array.from({ length: count }, (_, j) => {
    const { start, duration, x, y, z } = jets[j % jets.length]
    const u = random()
    const at = start + duration * u
    const from = source(new T.Vector3(), at)
    const fine = random() ** 2
    const speed = 1 - 0.52 * u
    const vx = x * speed + (random() - 0.5) * (1.1 + fine * 3)
    const vy = y * speed + (random() - 0.5) * 2.58
    const vz = z * speed + (random() - 0.5) * 1.9
    const r = 0.003 + 0.012 * (1 - fine) ** 4
    const flight = (vy + sqrt(vy * vy + 4 * gravity * from.y)) / (2 * gravity)
    return { at, from, vx, vy, vz, r, flight }
  })
  const tmp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    vel = new T.Vector3()
  function mark(x, z, w, d, angle) {
    tmp.position.set(x, 0.0016 + 0.000003 * pool.count, z)
    tmp.rotation.set(-Math.PI / 2, 0, angle)
    tmp.scale.set(w, d, 1)
    tmp.updateMatrix()
    pool.setMatrixAt(pool.count++, tmp.matrix)
  }
  function step(t) {
    group.visible = neck.visible = jaw.visible = t >= sever
    if (!group.visible) return
    seep(t)
    jet.update(t)
    drops.count = pool.count = 0
    for (const { at, from, vx, vy, vz, r, flight } of beads) {
      const u = t - at
      if (u < 0) continue
      if (u >= flight) {
        const size = r * (1.4 + 1.52 * s(0, 0.052, u - flight))
        mark(
          from.x + vx * flight,
          from.z + vz * flight,
          size * (1 + 0.41 * Math.hypot(vx, vz)),
          size,
          Math.atan2(-vz, vx),
        )
        continue
      }
      tmp.position.set(from.x + u * vx, from.y + u * (vy - gravity * u), from.z + u * vz)
      vel.set(vx, vy - 2 * u * gravity, vz)
      const stretch = 1 + 0.32 * vel.length()
      tmp.quaternion.setFromUnitVectors(up, vel.normalize())
      tmp.scale.set(r / sqrt(stretch), r * stretch, r / sqrt(stretch))
      tmp.updateMatrix()
      drops.setMatrixAt(drops.count++, tmp.matrix)
    }
    if (t > headDrop) {
      for (let i = 0; i < 30; i++) {
        const t0 = i === 0 ? headDrop : bounce + (i - 1) * 0.022
        if (t < t0) break
        const p = head[Math.round(t0 * fall.fps)]
        const r = (i ? 0.033 + 0.018 * sin(i * 1.716) : 0.133) * s(0, 0.12, t - t0)
        mark(p.x, p.z + 0.028 * cos(i * 1.6), 1.67 * r, r, -0.39)
      }
      const p = head.at(-1)
      const r = 0.29 * s(bounce + 0.28, 4.23, t)
      mark(p.x - 0.056, p.z, r, r * 0.84, 0.31)
    }
    pool.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true
    pool.visible = pool.count > 0
    drops.visible = drops.count > 0
  }
  step(-1)
  return step
}

export function defeat(root, suit, bones, clip, touch) {
  const data = clip.userData.fall
  const paint = blood(root, bones, data, touch)
  const tracks = clip.tracks.map((k) => {
    const [joint, name] = k.name.split('.')
    const prop = root.getObjectByName(joint)[name]
    return { prop, prev: prop.clone(), curve: k.createInterpolant(), turn: name === 'quaternion' }
  })
  // Other clips move the skirt and finger pivots too. Ease those
  // channels back to bind length even if this clip stores no translation.
  const animated = new Set(tracks.map((tr) => tr.prop))
  for (const { position } of Object.values(bones)) {
    if (!animated.has(position))
      tracks.push({ prop: position, prev: position.clone(), bind: position.clone() })
  }
  // Head and Hair are separate skinned meshes. Only the narrow upper
  // ring of Body follows both bones. Release that ring to Neck exactly
  // when their two bind frames agree. Restore it on retry or rewind.
  const { skinIndex: skin, skinWeight: weights } = suit.geometry.attributes
  const head = suit.skeleton.bones.indexOf(bones.Head)
  const neck = suit.skeleton.bones.indexOf(bones.Neck)
  const edge = []
  // Both attributes share the GLB vertex buffer with normals and UVs.
  // Access each influence using its own component stride and byte offset.
  for (let vertex = 0; vertex < skin.count; vertex++)
    for (let slot = 0; slot < skin.itemSize; slot++)
      if (skin.getComponent(vertex, slot) === head && weights.getComponent(vertex, slot) > 0)
        edge.push([vertex, slot])
  let cut = false
  function split(on) {
    if (cut === on) return
    cut = on
    for (const [vertex, slot] of edge) skin.setComponent(vertex, slot, on ? neck : head)
    skin.needsUpdate = true
  }
  let active = false
  const pos = new T.Vector3(),
    orientation = new T.Quaternion(),
    goal = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0)
  const sample = new T.Quaternion(),
    local = new T.Vector3()
  function reset() {
    if (!active) return
    split(false)
    paint(-1)
    active = false
  }
  function pose(f) {
    const t = min(f.result, 4.9)
    if (!active) {
      for (const tr of tracks) tr.prev.copy(tr.prop)
      pos.copy(root.position)
      orientation.copy(root.quaternion)
      active = true
    }
    const blend = s(0, 0.327, t)
    for (const { prop, prev, curve, turn, bind } of tracks) {
      if (bind) {
        prop.lerpVectors(prev, bind, blend)
        continue
      }
      const values = curve.evaluate(t)
      if (turn) prop.copy(prev).slerp(sample.fromArray(values).normalize(), blend)
      else prop.lerpVectors(prev, local.fromArray(values), blend)
    }
    root.position.copy(pos).multiplyScalar(1 - blend)
    root.quaternion.copy(orientation).slerp(goal.setFromAxisAngle(up, f.yaw), blend)
    split(t >= sever)
    paint(t)
  }
  return { pose, reset }
}
