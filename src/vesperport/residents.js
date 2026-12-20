// The street simulation runs on the physics clock. A living resident is a
// kinematic sensor. The same body becomes the torso of a ragdoll on impact.
import R from '@dimforge/rapier3d-compat'
import { Vector3 as V, Quaternion as Q } from 'three'
import { square } from './district.js'
import { turn } from '../combat.js'
import { rng } from '../mesh.js'
import { collapse, toss, reassemble } from './fallen.js'
import { citizenModels, citizenScale } from './roster.js'
const { abs, sin, cos, atan2, min, max } = Math
const tmp = new V(),
  step = new V(),
  sight = new V(),
  centre = new V(),
  axis = new V(),
  zero = new V(),
  identity = new Q(),
  up = new V(0, 1, 0),
  down = new V(0, -1, 0),
  hazard = new V(),
  facing = new Q()
const detours = [0, 0.74, -0.74, 1.47, -1.47, 2.36, -2.36, Math.PI]
const reactions = ['shield', 'flee', 'freeze', 'flee', 'shield']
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
    this.dodges = 0
    this.vigils = 0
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
    // The market has a second line of pedestrians crossing the forecourt.
    // Fill the remaining streets in the widest available gaps on each block.
    for (const [x, u, dir, lane] of [
      [12, 62.7, 1, 10.28],
      [-12, 29.6, -1, 10.36],
      [12, 64.2, -1, 9.21],
      [-12, 23.1, 1, 10.28],
      [12, 68.85, -1, 10.23],
    ])
      c.locals.push({ x, z: 12, u, dir, lane })
    const marks = c.locals.map((p) => {
      const v = new V()
      square(p.u, p.lane || 9.16, v)
      v.x += p.x
      v.z += p.z
      return v
    })
    for (const { x, z } of c.buildings) {
      for (let j = 0; j < 3; j++) {
        let best = -1,
          mark,
          u
        const lane = 9.08 + 0.17 * j
        for (let k = 0; k < 32; k++) {
          const candidate = ((k + 0.5) * lane) / 4
          const v = new V()
          square(candidate, lane, v)
          v.x += x
          v.z += z
          if (v.distanceToSquared(c.feet) < 2.9 ** 2 || v.lengthSq() < 5.1 ** 2) continue
          let nearest = 144
          for (const m of marks) nearest = min(nearest, m.distanceToSquared(v))
          for (const car of c.traffic) nearest = min(nearest, car.pos.distanceToSquared(v) * 0.5)
          if (nearest > best) {
            best = nearest
            mark = v
            u = candidate
          }
        }
        marks.push(mark)
        c.locals.push({ x, z, u, lane, dir: c.locals.length % 2 ? 1 : -1 })
      }
    }
    c.locals.forEach((p, id) => {
      const pos = new V()
      p.lane ??= 9.16
      square(p.u, p.lane, pos)
      pos.x += p.x
      pos.z += p.z
      const model = id % citizenModels.length
      const actor = citizenModels[model][1]
      const sprint = 3.85 + 0.94 * this.random()
      const scale = (0.934 + this.random() * 0.116) * citizenScale
      const chest = 0.86 * scale,
        radius = 0.263 * scale
      const body = c.world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(pos.x, chest, pos.z)
          .setAngularDamping(1.35)
          .setLinearDamping(0.46),
      )
      const col = c.world.createCollider(
        R.ColliderDesc.capsule(chest - radius, radius)
          .setMass(64)
          .setSensor(true)
          .setFriction(0.76)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
        body,
      )
      this.byCollider.set(col.handle, p)
      Object.assign(p, {
        id,
        model,
        actor,
        pos,
        body,
        col,
        yaw: 0,
        phase: p.u,
        fear: 0,
        panicMode: 'flee',
        blocked: 0,
        floorY: 0,
        floorTarget: 0,
        dodgeUntil: -1,
        checking: null,
        kneel: false,
        threat: pos.clone(),
        sprint,
        chest,
        radius,
        flee: new V(),
        dirNow: new V(),
        start: new V(),
        downAt: -50,
        lastAlarm: -50,
        lastTalk: -50,
        pause: 0,
        speed: 0,
        risen: -50,
        scale,
        dead: false,
      })
    })
  }
  alarm(p, pos, duration, relay) {
    const t = this.c.time
    const onset = p.fear <= 0
    if (onset || p.lastAlarm < t - 1.24) {
      if (p.checking) this.leave(p)
      p.lastAlarm = t
      p.threat.copy(pos)
      p.flee.subVectors(p.pos, pos).setY(0)
      if (p.flee.lengthSq() < 0.01) p.flee.set(sin(p.u), 0, cos(p.u))
      p.flee.normalize()
      if (onset) {
        this.alarms++
        p.panicMode = reactions[(p.id + Math.floor(t * 0.6)) % reactions.length]
        const delay = p.panicMode === 'freeze' ? 0.62 : p.panicMode === 'shield' ? 0.39 : 0.08
        p.pause = max(p.pause, delay + this.random() * 0.17)
        p.relay = relay ? t + 0.42 + this.random() * 0.28 : 0
      }
    }
    p.fear = max(p.fear, duration)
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
      this.alarm(p, pos, 5.8 + 1.6 * sin(p.id), true)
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
      if (this.c.time - p.risen < 0.72) continue
      tmp.subVectors(p.pos, o)
      tmp.y += p.chest + p.floorY
      const dist = tmp.dot(dir)
      if (dist < 0.3 || dist > limit) continue
      tmp.addScaledVector(dir, -dist)
      if (tmp.x ** 2 + tmp.z ** 2 + tmp.y ** 2 * 0.25 < (p.radius + 0.23) ** 2) {
        limit = dist
        who = p
      }
    }
    return who
  }
  fall(p, impulse, cause) {
    if (p.dead) return
    if (p.checking) this.leave(p)
    this.dead++
    this.losses++
    p.start.copy(p.pos)
    p.dead = true
    p.cause = cause
    p.downAt = this.c.time
    p.visited = false
    p.fear = 0
    p.speed = p.pause = p.relay = 0
    p.col.setSensor(false)
    p.body.setBodyType(R.RigidBodyType.Dynamic, true)
    p.body.setRotation(facing.setFromAxisAngle(up, p.yaw), true)
    p.body.setLinvel(impulse, true)
    p.body.setAngvel(
      { x: impulse.z * 0.38 + 2.6, y: this.random() * 2 - 1, z: -impulse.x * 0.45 - 1.4 },
      true,
    )
    p.body.enableCcd(true)
    collapse(this.c.world, p)
    this.c.notify('loss', p.pos, p)
    this.panic(p.pos, 14, 'loss')
    p.pos.copy(p.body.translation())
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
      centre.y += p.chest + p.floorY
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
      tmp.y += p.chest + p.floorY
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
        toss(p, -0.25)
        a.lifted.push(p)
      }
    }
  }
  mend(at, r) {
    let witness = null
    for (const p of this.c.locals) {
      if (!p.dead || min(at.distanceToSquared(p.pos), at.distanceToSquared(p.start)) > r * r) continue
      p.recallFrom = new V().copy(p.body.translation())
      p.recallRotation = new Q().copy(p.body.rotation())
      reassemble(this.c.world, p)
      if (p.helper) this.leave(p.helper)
      p.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      p.col.setSensor(true)
      p.body.enableCcd(false)
      p.body.setGravityScale(1, true)
      p.body.setRotation(identity, true)
      p.body.setLinvel(zero, true)
      p.body.setAngvel(zero, true)
      p.pos.copy(p.start)
      tmp.copy(p.pos).setY(p.chest + p.floorY)
      p.body.setTranslation(tmp, true)
      p.body.setNextKinematicTranslation(tmp)
      p.dead = false
      p.risen = this.c.time
      p.fear = 0
      p.speed = 0
      p.blocked = 0
      p.dirNow.setScalar(0)
      p.panicMode = 'flee'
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
  leave(p) {
    p.checking.helper = null
    p.checking = null
    p.kneel = false
  }
  // A witness can return after the stampede. Reserve a single visitor per
  // casualty, only when the body has landed and the approach is clear.
  checkNearby(p) {
    if (p.checking || p.fear || p.pause || p.dead || !this.dead) return
    const c = this.c
    let nearest = null,
      limit = 8.5 ** 2
    for (const n of c.locals) {
      if (
        !n.dead ||
        n.visited ||
        n.helper ||
        n.pos.y > 0.68 ||
        c.time - n.downAt < 2 ||
        c.time - n.downAt > 26
      )
        continue
      const d = n.pos.distanceToSquared(p.pos)
      if (d > limit || d < 0.01) continue
      sight.copy(p.pos).setY(p.chest)
      tmp.subVectors(n.pos, p.pos).setY(0).normalize()
      if (c.ray(sight, tmp, max(0.01, Math.sqrt(d) - 0.8))) continue
      nearest = n
      limit = d
    }
    if (nearest) {
      p.checking = nearest
      nearest.helper = p
      p.until = c.time + 5.5
    }
  }
  // Read a short stretch of flight, including the fall under gravity. A
  // warning changes the route, never the physical hit test or the projectile.
  incoming() {
    const c = this.c
    for (const b of c.moving) {
      if (
        b.held ||
        b.frozen ||
        b.repair ||
        b.pos.y > 14 ||
        !(b.speed > 7.2) ||
        b.speed ** 2 * b.body.mass() < 3900
      )
        continue
      const v = b.body.linvel()
      if (v.y > 2.5) continue
      const reach = min(2.25, 0.72 + Math.max(b.size.x, b.size.z) * 0.24)
      const v2 = v.x * v.x + v.z * v.z
      for (const p of c.locals) {
        if (
          p.dead ||
          c.time - p.risen < 0.72 ||
          p.dodgeUntil > c.time ||
          p.pos.distanceToSquared(b.pos) > 25 ** 2
        )
          continue
        const x = p.pos.x - b.pos.x,
          z = p.pos.z - b.pos.z
        const t = v2 > 6 ? (x * v.x + z * v.z) / v2 : (b.pos.y - p.chest) / max(0.1, -v.y)
        if (t < 0.12 || t > 0.55 || (x - t * v.x) ** 2 + (z - t * v.z) ** 2 > reach * reach) continue
        const height = b.pos.y + v.y * t - 9.5 * t * t
        if (height > 2 * p.chest + 0.34 || height < -1.2) continue
        hazard.set(b.pos.x + v.x * t, height, b.pos.z + v.z * t)
        this.alarm(p, b.pos, 4.6, true)
        p.dodgeUntil = c.time + 0.64
        p.pause = min(0.075, p.pause)
        p.threat.copy(b.pos)
        p.flee.subVectors(p.pos, hazard).setY(0)
        if (p.flee.lengthSq() < 0.09) p.flee.set(v.z || 1, 0, -v.x).multiplyScalar(p.id % 2 ? 1 : -1)
        p.flee.normalize()
        this.dodges++
      }
    }
  }
  advance(dt) {
    const c = this.c
    if (c.frameIndex % 6 === 0 && c.moving.size) this.incoming()
    for (const p of c.locals) {
      if (p.dead) {
        p.pos.copy(p.body.translation())
        if (p.body.isCcdEnabled() && c.time - p.downAt > 1.5) p.body.enableCcd(false)
        continue
      }
      p.fear = max(0, p.fear - dt)
      p.pause = max(0, p.pause - dt)
      if (p.checking && (p.until < c.time || (p.blocked > 1.2 && !p.kneel) || !p.checking.dead))
        this.leave(p)
      if ((p.id + c.frameIndex) % 25 === 0) this.checkNearby(p)
      if (p.fear && p.relay && p.relay <= c.time) {
        p.relay = 0
        for (const n of c.locals) {
          if (n.dead || n.fear || n.lastAlarm > c.time - 9 || n.pos.distanceToSquared(p.pos) > 31)
            continue
          this.alarm(n, p.threat, 3.8, false)
        }
      }
      if ((p.id + c.frameIndex) % 5 === 0) {
        sight.copy(p.pos).setY(0.25)
        const floor = c.ray(sight, down, 0.29)
        p.floorTarget = floor ? min(0.16, max(0, 0.25 - floor.dist)) : 0
        if (p.fear) step.copy(p.flee)
        else if (p.checking) {
          step.subVectors(p.checking.pos, p.pos).setY(0)
          if (step.lengthSq() < 1.42 && !p.kneel) {
            p.kneel = true
            p.until = c.time + 2.7
            p.checking.visited = true
            this.vigils++
            this.voice(p, 'loss')
          }
          step.normalize()
        } else {
          square(p.u, p.lane, tmp)
          tmp.x += p.x
          tmp.z += p.z
          step.subVectors(tmp, p.pos)
          if (step.lengthSq() < 0.76) p.u += p.dir * 1.56
          step.normalize()
        }
        if (abs(p.pos.x) > 53 || abs(p.pos.z) > 53) step.copy(p.pos).negate().normalize()
        // Leave a shoulder's width when neighbours converge, and split
        // head-on pairs to their own right before the capsules overlap.
        for (const n of c.locals) {
          if (n.dead || p === n) continue
          const dx = p.pos.x - n.pos.x,
            dz = p.pos.z - n.pos.z
          const d2 = dx * dx + dz * dz
          if (d2 > 2.7) continue
          const d = max(0.03, Math.sqrt(d2))
          const push = (max(0, 1.14 - d) * 2.5) / d
          const cross = dx * step.z - dz * step.x
          if (abs(cross) < 0.59 && dx * step.x + dz * step.z < 0 && n.dirNow.dot(step) < -0.3) {
            step.set(step.x - 0.72 * step.z, 0, step.z + 0.72 * step.x)
          }
          step.x += dx * push
          step.z += dz * push
        }
        step.normalize()
        sight.copy(p.pos).setY(0.83)
        const sign = p.id % 2 ? 1 : -1
        axis.copy(step)
        let clear = false
        for (let i = 0; i < detours.length && axis.lengthSq() > 0.01; i++) {
          const a = detours[i] * sign
          step.set(axis.x * cos(a) - axis.z * sin(a), 0, axis.x * sin(a) + axis.z * cos(a))
          const reach = p.fear ? 1.18 : 0.75
          sight.y = p.chest
          if (c.ray(sight, step, reach)) continue
          sight.y = 0.28
          if (!c.ray(sight, step, reach)) {
            clear = true
            break
          }
        }
        if (clear && !p.kneel) {
          p.dirNow.copy(step)
          if (p.fear) p.flee.copy(step)
        } else p.dirNow.setScalar(0)
      }
      const canMove = p.dirNow.lengthSq() > 0.01
      p.blocked = canMove ? 0 : p.blocked + dt
      const desired = !canMove || p.pause ? 0 : p.fear ? p.sprint : p.checking ? 2.34 : 1.29
      p.speed += (desired - p.speed) * (1 - Math.exp(-dt * (desired ? 9 : 17)))
      p.pos.addScaledVector(p.dirNow, p.speed * dt)
      if (p.kneel)
        p.yaw = turn(p.yaw, atan2(p.checking.pos.x - p.pos.x, p.checking.pos.z - p.pos.z), dt * 8)
      else if (p.fear && p.pause > 0.1)
        p.yaw = turn(p.yaw, atan2(p.threat.x - p.pos.x, p.threat.z - p.pos.z), dt * 8)
      else if (canMove) p.yaw = turn(p.yaw, atan2(p.dirNow.x, p.dirNow.z), dt * (p.fear ? 14 : 8))
      const run = min(1, max(0, (p.speed - 1.6) / 2.8))
      p.phase += (dt * 2 * Math.PI * min(1, p.speed / 0.95)) / (0.86 - 0.33 * run)
      p.floorY += (p.floorTarget - p.floorY) * min(1, dt * 16)
      p.body.setNextKinematicTranslation(tmp.copy(p.pos).setY(p.chest + p.floorY))
    }
  }
}
