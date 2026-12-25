import { RigidBodyType } from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { craft } from './craft.js'
import { smooth } from '../combat.js'
const { sin, cos, min, max, PI, abs } = Math
const V = T.Vector3,
  gold = 0xf1b056,
  ink = 0x23203d,
  ruby = 0xcf282f,
  silver = 0xffedc6
function seraph() {
  const { box, gem, rod, ring, lathe, put, merge } = craft()
  put(new T.SphereGeometry(0.9, 24, 12).scale(1, 1.24, 1), ink, 0, 0, 0)
  for (const s of [-1, 1]) {
    rod(s * 0.62, -0.92, 0, s * 1.12, 0.61, 0, 0.095, gold, 10)
    rod(s * 1.12, 0.61, 0, s * 0.36, 1.44, 0, 0.061, gold, 8)
    gem(s * 0.84, 0.21, 0.38, 0.19, 0.78, 0.29, silver)
    for (let j = 0; j < 6; j++) {
      const a = j / 5,
        x = s * (1.02 + 1.68 * a),
        y = 0.36 + 1.09 * a
      rod(s * 0.78, 0.23, 0.02, x, y, -0.35, 0.086, ink)
      const w = 0.24 + 0.19 * a
      put(
        new T.OctahedronGeometry().scale(0.215, w * 3.25, 0.12),
        j % 2 ? gold : silver,
        x,
        y,
        -0.31,
        0.22,
        0,
        -s * (0.42 + a * 0.57),
      )
      rod(x - 0.47 * s, y - 0.64, -0.28, x + 0.67 * s, y + 0.66, -0.27, 0.024, gold)
      gem(x, y - 0.68, -0.33, 0.066, 0.318, 0.084, ruby, 1.44)
    }
  }
  ring(0, 0, 0.88, 0.68, 0.09, gold)
  ring(0, 0, 0.91, 0.53, 0.043, silver)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    box(sin(a) * 0.55, cos(a) * 0.55, 0.94, 0.04, 0.18, 0.06, gold, 0, 0, -a)
  }
  put(new T.SphereGeometry(0.435, 16, 12), ruby, 0, 0, 0.89, 0, 0, 0, 2.4)
  gem(0, 0, 1.32, 0.082, 0.38, 0.085, silver, 3.1)
  gem(0, 1.24, 0, 0.24, 0.91, 0.22, gold, 0.2)
  lathe(0, -1.08, 0, 0.61, 0.22, 0.52, gold, 12)
  gem(0, -1.56, 0, 0.21, 0.64, 0.21, ruby, 1.95)
  return merge()
}
// Optional pursuit. The clock faces are kinematic while flying. Spells and
// rubble knock them free and the body remains usable as a projectile.
export function nightWatch(scene, c, magic, notify) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.34,
    roughness: 0.34,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=vColor.rgb*vColor.a;\n#include <opaque_fragment>',
    )
  }
  const bodies = new T.InstancedMesh(seraph(), mat, 5),
    lance = new T.InstancedMesh(
      new T.OctahedronGeometry(),
      new T.MeshBasicMaterial({ color: new T.Color(3.4, 0.37, 0.06) }),
      30,
    )
  for (const m of [bodies, lance]) {
    m.frustumCulled = false
    m.count = 0
    scene.add(m)
  }
  bodies.castShadow = true
  const obj = new T.Object3D(),
    at = new V(),
    v = new V(),
    yaxis = new V(0, 1, 0),
    q = new T.Quaternion()
  const w = {
    enabled: false,
    wave: 0,
    integrity: 3,
    kills: 0,
    hits: 0,
    next: 0,
    guards: [],
    best: 0,
    warning: false,
    shots: 0,
    ended: false,
  }
  try {
    w.best = Number(localStorage.getItem('vesperport.bestWatch')) || 0
  } catch {}
  function toggle() {
    w.enabled = !w.enabled
    if (!w.enabled) {
      for (const p of w.guards)
        if (p.fixed && p.body.isEnabled()) {
          p.body.setEnabled(false)
          p.fire = 0
        }
      w.warning = false
      notify('retreat', c.feet, w)
    } else {
      w.ended = false
      w.wave = 0
      w.kills = 0
      w.integrity = 3
      w.hits = 0
      w.shots = 0
      w.next = c.time + 0.15
    }
  }
  function wave() {
    w.wave++
    w.integrity = Math.min(3, w.integrity + 1)
    const n = min(5, 1 + Math.floor(w.wave / 2))
    for (let i = 0; i < n; i++) {
      const p = w.guards[i]
      if (!p.fixed) {
        c.moving.delete(p)
        c.stasis.delete(p)
        const j = c.held.indexOf(p)
        if (j >= 0) c.held.splice(j, 1)
        p.frozen = p.held = false
        p.body.setBodyType(RigidBodyType.KinematicPositionBased, true)
        p.body.setGravityScale(1, true)
        p.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        p.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
        c.sensors(p, false)
      }
      p.fixed = true
      p.hp = p.hardness
      p.body.setEnabled(true)
      p.fire = c.time + 4.6 + i * 1.66
      p.lastShot = 0
      p.phase = (c.listener || 0) + i * ((2 * PI) / n)
      p.locked = false
      p.enter = c.time
      p.pos.set(c.feet.x + 16 * sin(p.phase), c.feet.y + 10, c.feet.z - 16 * cos(p.phase))
      p.body.setTranslation(p.pos, true)
      p.body.setNextKinematicTranslation(p.pos)
    }
    w.next = 0
    notify('wave', c.feet, w)
  }
  function update(dt) {
    if (!w.enabled) return
    if (!w.eclipse && w.next && c.time >= w.next) wave()
    let active = 0
    w.warning = false
    for (const p of w.guards) {
      if (!p.fixed || !p.body.isEnabled()) continue
      active++
      if (w.eclipse) {
        p.fire += dt
        p.enter += dt
        continue
      }
      const t = c.time,
        remain = p.fire - t
      if (remain > 1.43) {
        p.phase +=
          dt * (t - p.enter < 3.25 ? 0.069 : 0.285 + 0.018 * min(w.wave, 6)) * (p.id % 2 ? 1 : -1)
        const r = 10.6 + cos(t * 0.83 + p.id) * 2.1
        at.set(
          c.feet.x + r * sin(p.phase),
          c.feet.y + 4 + 1.47 * sin(t * 1.7 + p.id),
          c.feet.z - r * cos(p.phase),
        )
        at.x = Math.max(-54, Math.min(54, at.x))
        at.z = Math.max(-54, Math.min(54, at.z))
        // Fly along a street wall instead of cutting through it to reach the roof.
        for (const b of c.buildings) {
          if (at.y > b.n * 3.6 + 6.2 || !b.roof[0].fixed) continue
          const dx = at.x - b.x,
            dz = at.z - b.z
          if (abs(dx) < 8.35 && abs(dz) < 8.35) {
            if (abs(dx) > abs(dz)) at.x = b.x + (dx < 0 ? -8.35 : 8.35)
            else at.z = b.z + (dz < 0 ? -8.35 : 8.35)
          }
        }
        p.pos.lerp(at, 0.049)
        p.mark.copy(c.feet)
        p.mark.y += 0.87
        p.locked = false
      } else if (!p.locked) {
        p.locked = true
        notify('lock', p.pos, p)
      }
      v.subVectors(p.mark, p.pos)
      const yaw = Math.atan2(v.x, v.z)
      p.rot.setFromEuler(
        obj.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), yaw, 0.127 * sin(t * 2.3 + p.id), 'YXZ'),
      )
      p.body.setNextKinematicTranslation(p.pos)
      p.body.setNextKinematicRotation(p.rot)
      if (p.locked) w.warning = true
      if (remain <= 0) {
        const len = v.length()
        v.normalize()
        const blocker = c.ray(p.pos, v, len, p)
        if (blocker) p.mark.copy(p.pos).addScaledVector(v, blocker.dist)
        p.lastShot = t
        w.shots++
        p.fire = t + max(3.65, 6.5 - 0.32 * w.wave)
        if (
          !w.protected &&
          !blocker &&
          c.feet.distanceToSquared(p.mark) < 2.95 &&
          !(magic.active?.i === 3) &&
          !w.parry?.()
        ) {
          w.integrity--
          w.hits++
          notify('wound', p.mark, w)
        }
        c.blast(p.mark, 4.2, 0.94)
        if (w.integrity <= 0) {
          w.ended = true
          toggle()

          return
        }
      }
    }
    if (!active && !w.next) w.next = c.time + 5.4
  }
  function draw() {
    bodies.count = lance.count = 0
    for (const p of w.guards) {
      if (!p.body.isEnabled()) continue
      obj.position.copy(p.pos)
      obj.quaternion.copy(p.rot)
      obj.scale.setScalar(1)
      obj.updateMatrix()
      bodies.setMatrixAt(bodies.count++, obj.matrix)
      if (!p.fixed || !w.enabled) continue
      const after = p.lastShot ? c.time - p.lastShot : 20
      if (!p.locked && after > 0.2) continue
      v.subVectors(p.mark, p.pos)
      const length = v.length()
      q.setFromUnitVectors(yaxis, v.normalize())
      const width =
        after < 0.2 ? 0.23 * (1 - after / 0.2) : 0.013 + 0.022 * smooth(0, 1.4, 1.43 + c.time - p.fire)
      for (let j = 0; j < 6; j++) {
        obj.position.lerpVectors(p.pos, p.mark, (j + 0.5) / 6)
        obj.quaternion.copy(q)
        obj.scale.set(width, length * (after < 0.2 ? 0.14 : 0.071), width)
        obj.updateMatrix()
        lance.setMatrixAt(lance.count++, obj.matrix)
      }
    }
    for (const m of [bodies, lance]) {
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
    }
  }
  for (let i = 0; i < 5; i++) {
    const pos = new V(0, 56, 0),
      rot = new T.Quaternion()
    const p = {
      id: 10000 + i,
      kind: 'warden',
      pos,
      rot,
      mark: new V(),
      fixed: true,
      hp: 0.93,
      hardness: 0.93,
      size: new V(2.2, 2.52, 2.1),
      density: 44,
      warden: true,
    }
    c.spawn(p)
    p.body.setBodyType(RigidBodyType.KinematicPositionBased, true)
    p.body.setEnabled(false)
    w.guards.push(p)
  }
  function dropped(p) {
    if (!w.enabled) return
    w.kills++
    magic.cool[4] = max(0, magic.cool[4] - 2.4)
    magic.cool[5] = max(0, magic.cool[5] - 2.4)
    if (w.kills > w.best) {
      w.best = w.kills
      try {
        localStorage.setItem('vesperport.bestWatch', String(w.best))
      } catch {}
    }
    notify('down', p.pos, w)
  }
  return Object.assign(w, { toggle, draw, update, dropped })
}
