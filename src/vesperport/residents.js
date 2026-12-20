// The street simulation runs on the physics clock. A living resident is a
// kinematic sensor. On death the same capsule becomes a solid dynamic body.
import R from '@dimforge/rapier3d-compat'
import { Vector3 as V, Quaternion as Q } from 'three'
import { square } from './district.js'
import { turn } from '../combat.js'
import { rng } from '../mesh.js'
const { abs, sin, cos, atan2, min, max } = Math
const tmp = new V(),
  step = new V(),
  sight = new V(),
  centre = new V(),
  axis = new V(),
  zero = new V(),
  identity = new Q()
const names = ['nana', 'atsushi', 'fuuka']
export class Residents {
  constructor(c, seed) {
    this.c = c
    this.byCollider = new Map()
    this.hits = []
    this.random = rng(seed + 347)
    this.dead = 0
    this.restored = 0
    this.losses = 0
    this.alarms = 0
    this.nextVoice = -1
    this.said = []
    // A small crowd coming out of the arcade and heading to the orrery.
    for (const [x, z, u, style, dir] of [
      [12, 12, 61, 1, -1],
      [-12, 12, 27, 2, 1],
      [12, 12, 67, 0, 1],
      [-12, 12, 20, 1, 1],
      [12, 12, 56, 2, -1],
      [-12, -12, 12, 0, 1],
    ])
      c.locals.push({ x, z, u, style, dir })
    c.locals.forEach((p, id) => {
      const pos = new V()
      square(p.u, 9.16, pos)
      pos.x += p.x
      pos.z += p.z
      const actor = names[(id + Math.floor(p.u * 0.73)) % 3]
      const body = c.world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(pos.x, 0.86, pos.z)
          .setAngularDamping(1.35)
          .setLinearDamping(0.46),
      )
      const col = c.world.createCollider(
        R.ColliderDesc.capsule(0.54, 0.263)
          .setMass(64)
          .setSensor(true)
          .setFriction(0.76)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
        body,
      )
      this.byCollider.set(col.handle, p)
      Object.assign(p, {
        id,
        actor,
        pos,
        body,
        col,
        yaw: 0,
        phase: p.u,
        fear: 0,
        flee: new V(),
        dirNow: new V(),
        start: new V(),
        downAt: -50,
        lastAlarm: -50,
        lastTalk: -50,
        pause: 0,
        speed: 0,
        behind: 0,
        scale: 0.934 + this.random() * 0.116,
        dead: false,
      })
    })
  }
  voice(p, why, delay = 0) {
    const c = this.c,
      t = c.time
    if (p.dead || p.pos.distanceToSquared(c.feet) > 36 ** 2 || p.lastTalk > t - 4 || t < this.nextVoice)
      return
    const kind = why === 'return' ? 3 : why === 'wall' ? 1 : why === 'loss' ? 2 : 0
    const line = p.actor + (p.actor === 'fuuka' ? [2, 0, 1, 3][kind] : kind)
    if (this.said.at(-1) === line && why !== 'return') return
    this.said.push(line)
    this.nextVoice = t + 1.84 + delay
    p.lastTalk = t
    this.c.notify('voice', p.pos, { line, delay, id: p.id })
  }
  panic(pos, r, why = 'run') {
    const c = this.c,
      t = c.time
    let near = null,
      d = Infinity
    for (const p of c.locals) {
      if (p.dead || p.pos.distanceToSquared(pos) > r * r) continue
      const onset = p.fear <= 0
      if (onset || p.lastAlarm < t - 1.24) {
        p.lastAlarm = t
        p.flee.subVectors(p.pos, pos).setY(0)
        if (p.flee.lengthSq() < 0.01) p.flee.set(sin(p.u), 0, cos(p.u))
        p.flee.normalize()
        if (onset) {
          this.alarms++
          p.pause = 0.21 + this.random() * 0.28
          p.relay = t + 0.42 + this.random() * 0.28
        }
      }
      p.fear = max(p.fear, 4.8 + 1.6 * sin(p.id))
      const dist = p.pos.distanceToSquared(c.feet)
      if (dist < d && t - p.lastTalk > 4 && (onset || why !== 'run')) {
        d = dist
        near = p
      }
    }
    if (near) this.voice(near, why)
  }
  // Nearest visible torso on the reticle, bounded by the wall hit distance.
  aim(o, dir, limit) {
    let who = null
    for (const p of this.c.locals) {
      if (p.dead) continue
      tmp.subVectors(p.pos, o)
      tmp.y += 0.91
      const dist = tmp.dot(dir)
      if (dist < 0.3 || dist > limit) continue
      tmp.addScaledVector(dir, -dist)
      if (tmp.x ** 2 + tmp.z ** 2 + tmp.y ** 2 * 0.33 < 0.32) {
        limit = dist
        who = p
      }
    }
    return who
  }
  fall(p, impulse, cause) {
    if (p.dead) return
    this.dead++
    this.losses++
    p.start.copy(p.pos)
    p.dead = true
    p.cause = cause
    p.downAt = this.c.time
    p.fear = 0
    p.col.setSensor(false)
    p.body.setBodyType(R.RigidBodyType.Dynamic, true)
    p.body.setLinvel(impulse, true)
    p.body.setAngvel(
      { x: impulse.z * 0.38 + 2.6, y: this.random() * 2 - 1, z: -impulse.x * 0.45 - 1.4 },
      true,
    )
    p.body.enableCcd(true)
    this.c.notify('loss', p.pos, p)
    this.panic(p.pos, 14, 'loss')
  }
  collision(a, b, x, y) {
    const p = this.byCollider.get(a) || this.byCollider.get(b)
    if (!p || p.dead) return false
    const obj = x || y
    if (
      obj &&
      !obj.fixed &&
      !obj.repair &&
      !obj.held &&
      obj.speed > 4.8 &&
      obj.speed ** 2 * obj.body.mass() > 3900
    )
      this.hits.push([p, obj])
    return true
  }
  resolve() {
    for (const [p, obj] of this.hits) {
      if (p.dead) continue
      tmp.copy(obj.body.linvel()).multiplyScalar(0.52).clampLength(0, 15)
      tmp.y = max(2.9, tmp.y)
      this.fall(p, tmp, obj.kind === 'car' ? 'traffic' : 'debris')
    }
    this.hits.length = 0
  }
  burst(at, r, cause) {
    for (const p of this.c.locals) {
      if (p.dead) continue
      centre.subVectors(p.pos, at)
      centre.y += 0.98
      if (centre.lengthSq() > r * r) continue
      centre.normalize().multiplyScalar(9)
      centre.y = max(3, centre.y + 5)
      this.fall(p, centre, cause)
    }
  }
  spell(a) {
    for (const p of this.c.locals) {
      if (p.dead) continue
      tmp.subVectors(p.pos, a.p)
      tmp.y += 0.95
      const x = tmp.dot(a.right),
        z = tmp.dot(a.f)
      if (a.i === 0 && abs(z) < 5.4 && abs(x) < 7.7 && abs(tmp.y - 0.23 * x) < 2.5)
        this.fall(p, step.copy(a.f).multiplyScalar(8).setY(4), 'silk')
      if (a.i === 5 && abs(z - 7) < 16 && abs(x) < 18 && abs(tmp.y) < 21)
        this.fall(
          p,
          step
            .copy(a.right)
            .multiplyScalar(-x * 1.2)
            .addScaledVector(a.f, 5)
            .setY(9),
          'mirror',
        )
      if (a.i === 4 && tmp.lengthSq() < 15.7 ** 2) {
        this.fall(p, step.copy(tmp).multiplyScalar(0.38).setY(9), 'inversion')
        p.body.setGravityScale(-0.25, true)
        a.lifted.push(p)
      }
    }
  }
  mend(at, r) {
    let witness = null
    for (const p of this.c.locals) {
      if (!p.dead || min(at.distanceToSquared(p.pos), at.distanceToSquared(p.start)) > r * r) continue
      p.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      p.col.setSensor(true)
      p.body.enableCcd(false)
      p.body.setGravityScale(1, true)
      p.body.setRotation(identity, true)
      p.body.setLinvel(zero, true)
      p.body.setAngvel(zero, true)
      p.pos.copy(p.start)
      tmp.copy(p.pos).setY(0.86)
      p.body.setTranslation(tmp, true)
      p.body.setNextKinematicTranslation(tmp)
      p.dead = false
      p.risen = this.c.time
      p.fear = 0
      p.speed = 0
      p.pause = 1.34
      p.lastTalk = -50
      this.dead--
      this.restored++
      if (!witness || this.c.feet.distanceToSquared(p.pos) < this.c.feet.distanceToSquared(witness.pos))
        witness = p
      this.c.notify('revive', p.pos, p)
    }
    if (witness) {
      this.nextVoice = -1
      this.voice(witness, 'return', 2.53)
    }
  }
  advance(dt) {
    const c = this.c
    for (const p of c.locals) {
      if (p.dead) {
        p.pos.copy(p.body.translation())
        if (p.body.isCcdEnabled() && c.time - p.downAt > 1.5) p.body.enableCcd(false)
        continue
      }
      p.fear = max(0, p.fear - dt)
      p.pause = max(0, p.pause - dt)
      if (p.fear && p.relay && p.relay <= c.time) {
        p.relay = 0
        for (const n of c.locals) {
          if (n.dead || n.fear || n.lastAlarm > c.time - 9 || n.pos.distanceToSquared(p.pos) > 31)
            continue
          n.flee.copy(p.flee)
          n.fear = 3.8
          n.lastAlarm = c.time
          n.pause = 0.22
          this.alarms++
        }
      }
      if ((p.id + c.frameIndex) % 5 === 0) {
        if (p.fear) step.copy(p.flee)
        else {
          square(p.u, 9.16, tmp)
          tmp.x += p.x
          tmp.z += p.z
          step.subVectors(tmp, p.pos)
          if (step.lengthSq() < 0.76) p.u += p.dir * 1.56
          step.normalize()
        }
        if (abs(p.pos.x) > 53 || abs(p.pos.z) > 53) step.copy(p.pos).negate().normalize()
        sight.copy(p.pos).setY(0.83)
        const sign = p.id % 2 ? 1 : -1
        axis.copy(step)
        let clear = false
        for (let i = 0; i < 6; i++) {
          const a = [0, 0.74, -0.74, 1.47, -1.47, 3.14][i] * sign
          step.set(axis.x * cos(a) - axis.z * sin(a), 0, axis.x * sin(a) + axis.z * cos(a))
          if (!c.ray(sight, step, p.fear ? 1.18 : 0.75)) {
            clear = true
            break
          }
        }
        if (clear) {
          p.dirNow.copy(step)
          if (p.fear) p.flee.copy(step)
        } else p.dirNow.setScalar(0)
      }
      p.speed += ((p.pause ? 0 : p.fear ? 5.48 : 1.29) - p.speed) * 0.21
      p.pos.addScaledVector(p.dirNow, p.speed * dt)
      if (p.dirNow.lengthSq() > 0.01)
        p.yaw = turn(p.yaw, atan2(p.dirNow.x, p.dirNow.z), dt * (p.fear ? 14 : 8))
      p.phase += dt * p.speed * (p.fear ? 2.52 : 4.23)
      p.body.setNextKinematicTranslation(tmp.copy(p.pos).setY(0.86))
    }
  }
}
