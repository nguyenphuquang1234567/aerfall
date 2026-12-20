import R from '@dimforge/rapier3d-compat'
import { Vector3 as V, Quaternion as Q } from 'three'
import { layout, support, square, edge } from './district.js'
import { rng } from '../mesh.js'
import { Residents } from './residents.js'
import { cellsFor, split } from './fracture.js'
const up = new V(0, 1, 0),
  scratch = new V(),
  q = new Q()
const { abs, min, max, hypot, sin, cos } = Math
export const tick = 1 / 60
export async function startPhysics() {
  await R.init()
}
export class City {
  constructor(seed = 84, notify = () => {}) {
    Object.assign(this, layout())
    this.random = rng(seed)
    this.notify = notify
    this.world = new R.World({ x: 0, y: -19, z: 0 })
    this.world.timestep = tick
    this.world.numSolverIterations = 4
    this.events = new R.EventQueue(true)
    this.ground = this.world.createCollider(
      R.ColliderDesc.cuboid(150, 0.5, 150).setTranslation(0, -0.5, 0).setFriction(0.81),
    )
    this.lookup = new Map()
    this.moving = new Set()
    this.dirty = new Set()
    this.repairs = new Map()
    this.time = 0
    this.broken = 0
    this.chain = 0
    this.fallen = 0
    this.found = 0
    this.rebuilt = 0
    this.timers = []
    this.hits = []
    this.held = []
    this.chips = new Set()
    this.fractures = 0
    this.shatter = new Set()
    this.ride = null
    for (const p of this.pieces) {
      p.pos = p.home.clone()
      p.rot = new Q().setFromAxisAngle(up, p.yaw)
      p.bind = p.rot.clone()
      p.fixed = true
      p.hp = p.hardness
      if (p.route) {
        const a = square(p.route.t, p.route.lane, p.pos)
        p.pos.y = 0.86
        p.rot.setFromAxisAngle(up, a + (p.route.dir < 0 ? Math.PI : 0))
        p.home.copy(p.pos)
        p.bind.copy(p.rot)
      }
      this.spawn(p)
    }
    const w = this.world
    this.player = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.94, 18))
    this.collider = w.createCollider(R.ColliderDesc.capsule(0.55, 0.33), this.player)
    this.ctrl = w.createCharacterController(0.035)
    this.ctrl.enableAutostep(0.36, 0.24, true)
    this.ctrl.enableSnapToGround(0.22)
    this.ctrl.setApplyImpulsesToDynamicBodies(true)
    this.ctrl.setCharacterMass(68)
    this.feet = new V(0, 0.06, 18)
    this.grounded = false
    this.frameIndex = 0
    this.residents = new Residents(this, seed)
    this.stasis = new Map()
    this.breaks = 0
    this.quakeAt = 0
    this.selfDestructs = 0
    this.paved = 0
    this.grand = 0
    this.castsOfRain = 0
    this.cables = 0
    this.mercy = 0
    this.lastChain = -1
    this.run = 0
    this.bestChain = 0
    this.world.step(this.events)
  }
  spawn(p) {
    const w = this.world,
      s = p.size
    const desc = p.route ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed()
    p.body = w.createRigidBody(desc.setTranslation(p.pos.x, p.pos.y, p.pos.z).setRotation(p.rot))
    let shape = R.ColliderDesc.cuboid(s.x * 0.497, s.y * 0.497, s.z * 0.497)
    if (p.kind === 'mansard') {
      // Sloped, tapered hip. Neighbouring roof planes are not overlapping boxes.
      shape = R.ColliderDesc.convexHull(
        new Float32Array([
          -5.87, -1.52, 1.85, 5.87, -1.52, 1.85, -5.87, -1.2, 1.85, 5.87, -1.2, 1.85, -2.1, 1.52, -1.86,
          2.1, 1.52, -1.86, -2.1, -1.52, -1.86, 2.1, -1.52, -1.86,
        ]),
      )
    }
    if (p.kind === 'cask') shape = R.ColliderDesc.cylinder(0.55, 0.397)
    if (p.kind === 'passage') {
      for (const x of [-1.45, 1.45]) {
        const pier = w.createCollider(
          R.ColliderDesc.cuboid(0.34, 1.78, 0.29).setTranslation(x, 0, 0).setDensity(p.density),
          p.body,
        )
        this.lookup.set(pier.handle, p)
      }
      shape = R.ColliderDesc.cuboid(1.1, 0.275, 0.29).setTranslation(0, 1.51, 0)
    }
    p.col = w.createCollider(shape.setDensity(p.density).setFriction(0.66).setRestitution(0.12), p.body)
    this.lookup.set(p.col.handle, p)
  }
  sensors(p, on) {
    for (let j = 0; j < p.body.numColliders(); j++) p.body.collider(j).setSensor(on)
  }
  ray(o, d, len, ignore = null, fixedOnly = false, ignoreFrozen = false) {
    const hit = this.world.castRay(
      new R.Ray(o, d),
      len,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS | (fixedOnly ? R.QueryFilterFlags.ONLY_FIXED : 0),
      undefined,
      this.collider,
      ignore?.body,
      ignoreFrozen && this.stasis.size ? (col) => !this.lookup.get(col.handle)?.frozen : undefined,
    )
    if (!hit) return null
    return { p: this.lookup.get(hit.collider.handle), dist: hit.timeOfImpact }
  }
  nearby() {
    let best = null,
      r = 8
    for (const car of this.traffic) {
      const d = car.pos.distanceTo(this.feet)
      if (d < r && !car.frozen && !car.held && !car.repair) {
        best = car
        r = d
      }
    }
    return best
  }
  board() {
    if (this.ride) {
      const p = this.ride
      p.body.setEnabledRotations(true, true, true, true)
      this.ride = null
      this.collider.setSensor(false)
      this.warp(this.feet.clone().addScaledVector(up, 0.36))
      return false
    }
    const car = this.nearby()
    if (!car) return false
    this.ride = car
    this.free(car)
    this.collider.setSensor(true)
    const dir = scratch.set(0, 0, 1).applyQuaternion(car.rot)
    car.heading = Math.atan2(dir.x, dir.z)
    car.body.setRotation(q.setFromAxisAngle(up, car.heading), true)
    car.body.setEnabledRotations(false, false, false, true)
    car.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    return true
  }
  steer(gas, turn, brake) {
    const p = this.ride,
      v = p.body.linvel()
    p.heading -= turn * tick * 2.27
    const d = scratch.set(sin(p.heading), 0, cos(p.heading))
    const speed = (d.x * v.x + d.z * v.z) * (brake ? 0.79 : 0.988)
    const forward = min(29, max(-12, speed + gas * tick * 32))
    p.body.setRotation(q.setFromAxisAngle(up, p.heading), true)
    p.body.setLinvel({ x: d.x * forward, y: v.y, z: d.z * forward }, true)
    p.body.enableCcd(true)
    if (max(abs(p.pos.x), abs(p.pos.z)) > 54) {
      p.heading = Math.atan2(-p.pos.x, -p.pos.z)
      p.body.setLinvel({ x: sin(p.heading) * 7, y: 0, z: cos(p.heading) * 7 }, true)
    }
    this.warp(scratch.set(p.pos.x, p.pos.y + 0.91, p.pos.z))
  }
  move(v, flight) {
    const pos = this.player.translation()
    if (flight || v.y > 0) this.ctrl.disableSnapToGround()
    else this.ctrl.enableSnapToGround(0.22)
    this.ctrl.computeColliderMovement(this.collider, v, R.QueryFilterFlags.EXCLUDE_SENSORS)
    const m = this.ctrl.computedMovement()
    this.grounded = this.ctrl.computedGrounded() && !flight && v.y <= 0
    const next = scratch.set(
      max(-edge, min(edge, pos.x + m.x)),
      max(0.91, min(49, pos.y + m.y)),
      max(-edge, min(edge, pos.z + m.z)),
    )
    this.feet.copy(next)
    this.feet.y -= 0.88
    this.player.setNextKinematicTranslation(next)
  }
  warp(pos) {
    this.feet.copy(pos)
    scratch.copy(pos)
    scratch.y += 0.92
    this.player.setTranslation(scratch, true)
    this.player.setNextKinematicTranslation(scratch)
  }
  weaken(p, amount, v, chain = false) {
    if (!p || p.repair || p.held || p.frozen || p.children || p === this.ride) return
    if (!p.fixed) {
      if (v && !chain) this.launch(p, v, 0.58)
      return
    }
    p.hp -= amount
    if (p.hp > 0 && p.building && amount > 0.22) this.notify('crack', p.pos, p)
    if (p.hp > 0) return
    this.free(p, v)
    if (chain) {
      this.chain++
      this.run = this.time - this.lastChain < 1.65 ? this.run + 1 : 1
      this.lastChain = this.time
      this.bestChain = max(this.run, this.bestChain)
    }
  }
  free(p, v) {
    if (!p.fixed) return
    p.fixed = false
    if (p.cable?.fixed) {
      this.cables++
      this.free(p.cable, v)
    }
    p.hp = 0
    p.since = this.time
    if (p.building) this.dirty.add(p.building)
    this.moving.add(p)
    this.broken++
    if (p.warden) this.watch.dropped(p)
    if (p.street) this.paved++
    if (p.building) {
      this.breaks++
      if (this.breaks >= 15 && this.time >= this.quakeAt) {
        this.notify('collapse', p.pos, p)
        this.grand++
        this.quakeAt = this.time + 1.48
        this.breaks = 0
      }
    }
    const b = p.body
    b.setBodyType(R.RigidBodyType.Dynamic, true)
    b.setGravityScale(1, true)
    b.setLinearDamping(0.11)
    b.setAngularDamping(0.44)
    p.col.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
    if (v) this.launch(p, v)
    else {
      b.setLinvel({ x: this.random() - 0.5, y: -0.8, z: this.random() - 0.5 }, true)
      b.setAngvel({ x: this.random() - 0.5, y: 0, z: this.random() - 0.5 }, true)
    }
    this.notify('break', p.pos, p)
    if (p.relic && !p.claimed) {
      this.found++
      p.claimed = true
      this.notify('relic', p.pos, p)
    }
    if (p.volatile) this.timers.push({ at: this.time + 0.23 + (p.id % 5) * 0.046, p })
  }
  launch(p, v, scale = 1) {
    const b = p.body,
      f = scale * min(1.62, max(0.46, Math.sqrt(640 / max(1, b.mass()))))
    b.wakeUp()
    // The inverse mass of a fixed body can remain zero until Rapier's next step.
    // Apply delta-v directly so a newly detached panel inherits this frame's impulse.
    const old = b.linvel()
    b.setLinvel({ x: old.x + v.x * f, y: old.y + v.y * f, z: old.z + v.z * f }, true)
    const spin = () => (this.random() - 0.5) * min(8, v.length() * 0.29) * f
    b.setAngvel({ x: spin(), y: spin(), z: spin() }, true)
    b.enableCcd(v.length() > 22)
  }
  // Change topology only after the event queue drains. Preserve both the
  // point velocity (v + omega cross r) and the spin of the rigid parent.
  fracture(p) {
    if (p.children || p.held || p.frozen || p.repair || p.fixed || this.chips.size >= 448) return
    const b = p.body
    p.pos.copy(b.translation())
    p.rot.copy(b.rotation())
    p.children = []
    const omega = new V().copy(b.angvel()),
      velocity = new V().copy(b.linvel())
    b.setEnabled(false)
    this.moving.delete(p)
    this.fractures++
    for (const cell of cellsFor(p.kind)) {
      const offset = cell.center.clone().applyQuaternion(p.rot)
      const pos = p.pos.clone().add(offset),
        rot = p.rot.clone()
      const v = omega
        .clone()
        .cross(offset)
        .add(velocity)
        .addScaledVector(offset, 1.17 + this.random())
      const body = this.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(pos.x, pos.y, pos.z)
          .setRotation(rot)
          .setLinvel(v.x, v.y, v.z)
          .setAngvel(omega)
          .setAngularDamping(0.54),
      )
      const col = this.world.createCollider(
        R.ColliderDesc.convexHull(cell.hull)
          .setDensity(p.density)
          .setFriction(0.76)
          .setRestitution(0.16)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
        body,
      )
      const chip = {
        pos,
        rot,
        col,
        body,
        cell,
        parent: p,
        kind: p.kind,
        variant: p.variant,
        fixed: false,
        home: p.home.clone().add(cell.center.clone().applyQuaternion(p.bind)),
        size: p.kind === 'floor' ? new V(2.69, 0.26, 2.69) : new V(1.8, 1.8, 0.56),
      }
      this.chips.add(chip)
      this.moving.add(chip)
      this.lookup.set(col.handle, chip)
      p.children.push(chip)
    }
    this.notify('glass', p.pos, p)
  }
  settleSupports() {
    for (const b of this.dirty)
      support(b, (p) => {
        this.fallen++
        if (p.relic) this.towerFall = true
        this.free(p)
      })
    this.dirty.clear()
  }
  // Distance to the oriented bounding surface, so shots also work at the ends of long slabs.
  distance(p, point) {
    const a = scratch.subVectors(point, p.pos).applyQuaternion(q.copy(p.rot).invert()),
      s = p.size
    return hypot(max(0, abs(a.x) - s.x * 0.5), max(0, abs(a.y) - s.y * 0.5), max(0, abs(a.z) - s.z * 0.5))
  }
  suspend(at, dir) {
    if (this.stasis.size) {
      for (const [b, v] of this.stasis) {
        b.body.setBodyType(R.RigidBodyType.Dynamic, true)
        b.body.setGravityScale(1, true)
        b.frozen = false
        scratch.subVectors(at, b.pos).normalize().multiplyScalar(38).addScaledVector(dir, 7)
        scratch.y += 3.6
        b.body.setLinvel(scratch, true)
        b.body.setAngvel(v.spin, true)
        b.body.enableCcd(true)
      }
      this.castsOfRain++
      this.notify('rain', this.feet, this.stasis.size)
      this.stasis.clear()
      return true
    }
    const candidates = [...this.moving].filter(
      (p) =>
        !p.repair &&
        !p.held &&
        !p.volatile &&
        p !== this.ride &&
        p.pos.distanceToSquared(this.feet) < 34 ** 2,
    )
    candidates.sort((a, b) => b.speed - a.speed)
    for (const p of candidates.slice(0, 72)) {
      const spin = p.body.angvel()
      p.speed = 0
      this.stasis.set(p, { spin })
      p.frozen = true
      p.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      p.body.setNextKinematicTranslation(p.pos)
      p.body.setNextKinematicRotation(p.rot)
    }
    if (this.stasis.size) this.notify('stasis', this.feet, this.stasis.size)
    return this.stasis.size > 0
  }
  blast(point, r, strength = 1) {
    this.residents.burst(point, r * 0.8, 'powder')
    this.selfDestructs++
    const push = new V()
    for (const p of this.pieces) {
      if (p.pos.distanceToSquared(point) > (r + 6) ** 2) continue
      const f = 1 - this.distance(p, point) / r
      if (f <= 0) continue
      push.subVectors(p.pos, point)
      push.y += 1
      push.normalize().multiplyScalar(25 * f * strength)
      this.weaken(p, 2.3 * f * strength, push)
    }
    for (const b of this.chips) {
      const f = 1 - b.pos.distanceTo(point) / r
      if (f > 0 && !b.repair && !b.frozen && !b.held)
        this.launch(
          b,
          push
            .subVectors(b.pos, point)
            .normalize()
            .multiplyScalar(strength * f * 18),
        )
    }
    this.notify('boom', point)
  }
  mend(point, r) {
    const before = this.residents.restored
    this.residents.mend(point, r)
    this.mercy = max(this.mercy, this.residents.restored - before)
    const list = this.pieces.filter(
      (p) =>
        !p.route &&
        !p.repair &&
        !p.held &&
        p.hp < p.hardness &&
        (p.home.distanceTo(point) < r || p.pos.distanceTo(point) < r),
    )
    // Restore whole structural stacks so the first connected fragments aren't knocked down by the last.
    const stacks = new Set(list.map((p) => p.building).filter(Boolean))
    for (const p of this.pieces) {
      if (
        p.children?.some((b) => b.held || b.frozen) ||
        p.frozen ||
        p.repair ||
        p.held ||
        p.hp === p.hardness ||
        (!stacks.has(p.building) && !list.includes(p))
      )
        continue
      if (p.fixed) {
        p.hp = p.hardness
        continue
      }
      p.repair = true
      if (p.children) {
        for (const b of p.children) {
          b.repair = true
          b.col.setSensor(true)
          b.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
          b.start = b.pos.clone()
          b.startRot = b.rot.clone()
        }
      }
      p.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      this.sensors(p, true)
      this.repairs.set(p, {
        start: p.pos.clone(),
        rot: p.rot.clone(),
        at: this.time + 0.052 * (p.level || 0) + 0.16 * this.random(),
      })
    }
  }
  restore() {
    for (const [p, r] of this.repairs) {
      const f = max(0, min(1, (this.time - r.at) / 1.24)),
        u = f * f * (3 - 2 * f)
      const a = scratch.lerpVectors(r.start, p.home, u)
      a.y += sin(u * Math.PI) * max(2, r.start.distanceTo(p.home) * 0.28)
      p.body.setNextKinematicTranslation(a)
      p.body.setNextKinematicRotation(q.slerpQuaternions(r.rot, p.bind, u))
      if (p.children)
        for (const chip of p.children) {
          const to = scratch.lerpVectors(chip.start, chip.home, u)
          to.y += sin(u * Math.PI) * 3.2
          chip.body.setNextKinematicTranslation(to)
          chip.body.setNextKinematicRotation(q.slerpQuaternions(chip.startRot, p.bind, u))
        }
      if (f < 1) continue
      if (p.children) {
        for (const chip of p.children) {
          this.moving.delete(chip)
          this.chips.delete(chip)
          this.lookup.delete(chip.col.handle)
          this.world.removeRigidBody(chip.body)
        }
        p.children = null
        p.body.setEnabled(true)
      }
      p.body.setTranslation(p.home, true)
      p.body.setRotation(p.bind, true)
      p.body.setBodyType(R.RigidBodyType.Fixed, true)
      this.sensors(p, false)
      p.col.setActiveEvents(0)
      p.fixed = true
      p.hp = p.hardness
      p.repair = false
      p.pos.copy(p.home)
      p.rot.copy(p.bind)
      this.moving.delete(p)
      this.repairs.delete(p)
      this.rebuilt++
      if (this.distance(p, this.feet) < 0.55)
        this.warp(new V(p.home.x, p.home.y + p.size.y * 0.5 + 0.14, p.home.z))
    }
  }
  trafficStep(dt) {
    for (const p of this.traffic) {
      if (!p.fixed || p.children) continue
      const a = p.route,
        d = a.dir,
        angle = square(a.t, a.lane, scratch) + (d < 0 ? Math.PI : 0)
      const dir = (p.forward ??= new V())
      dir.set(sin(angle), 0, cos(angle))
      const check = this.ray(p.pos, dir, 5.2, p)
      const hero = scratch.subVectors(this.feet, p.pos)
      const stop =
        check ||
        this.locals.some((n) => {
          if (!n.pos || n.dead) return false
          const x = n.pos.x - p.pos.x,
            z = n.pos.z - p.pos.z
          return x * x + z * z < 20 && x * dir.x + z * dir.z > 0 && abs(x * dir.z - z * dir.x) < 1.1
        }) ||
        (hero.lengthSq() < 23 && hero.dot(dir) > 0 && abs(hero.x * dir.z - hero.z * dir.x) < 1.8)
      a.wait = stop ? (a.wait || 0) + dt : 0
      if (a.wait > 2.25) {
        a.dir *= -1
        a.wait = 0
      }
      a.v = (a.v || 0) + ((stop ? 0 : a.speed) - (a.v || 0)) * min(1, dt * (stop ? 13 : 2))
      a.t += a.v * dt * d
      square(a.t, a.lane, scratch)
      scratch.y = 0.86
      p.body.setNextKinematicTranslation(scratch)
      p.body.setNextKinematicRotation(
        q.copy(p.rot).slerp((p.turn ??= new Q()).setFromAxisAngle(up, angle), dt * 10),
      )
    }
  }
  // Tiny impulses between neighbouring stones or a ragdoll and the pavement
  // can keep an entire pile awake. Three quiet samples at 1/4 s intervals
  // put the pile to sleep together. New contacts and spells can wake it.
  restPiles() {
    for (const p of this.moving) {
      const body = p.body
      if (p.held || p.frozen || p.repair || body.isSleeping() || body.gravityScale() !== 1) {
        p.quiet = 0
        continue
      }
      if (p.speed > 0.105 || scratch.copy(body.angvel()).lengthSq() > 0.025) {
        p.quiet = 0
        continue
      }
      p.quiet = (p.quiet || 0) + 1
      if (p.quiet >= 3) {
        p.speed = p.quiet = 0
        body.sleep()
      }
    }
    for (const p of this.locals) {
      if (!p.dead || this.time - p.downAt < 1.45 || p.body.isSleeping()) continue
      const links = p.fallen.list
      if (
        p.body.gravityScale() !== 1 ||
        scratch.copy(p.body.linvel()).lengthSq() > 0.025 ||
        scratch.copy(p.body.angvel()).lengthSq() > 0.12 ||
        links.some(
          ({ body }) =>
            scratch.copy(body.linvel()).lengthSq() > 0.06 ||
            scratch.copy(body.angvel()).lengthSq() > 0.25,
        )
      ) {
        p.fallen.quiet = 0
        continue
      }
      p.fallen.quiet = (p.fallen.quiet || 0) + 1
      if (p.fallen.quiet >= 3) {
        p.fallen.quiet = 0
        for (const { body } of links) body.sleep()
        p.body.sleep()
      }
    }
  }
  step() {
    this.time += tick
    this.frameIndex++
    if (this.frameIndex % 45 === 0) this.breaks = 0
    this.residents.advance(tick)
    this.watch?.update(tick)
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const t = this.timers[i]
      if (t.at > this.time) continue
      this.timers.splice(i, 1)
      if (!t.p.fixed && !t.p.repair) this.blast(t.p.pos, 7.6, 1.31)
    }
    this.restore()
    this.settleSupports()
    this.trafficStep(tick)
    // Use fewer constraint passes in a mass collapse. Keep the 60 Hz
    // timestep and all contact pairs, joints and fracture callbacks.
    const load = this.moving.size + this.residents.dead * 8
    const passes = load > 1200 ? 2 : load > 650 ? 3 : 4
    if (this.world.numSolverIterations !== passes) this.world.numSolverIterations = passes
    this.world.step(this.events)
    this.events.drainCollisionEvents((a, b, started) => {
      if (!started) return
      const x = this.lookup.get(a),
        y = this.lookup.get(b)
      if (this.residents.collision(a, b, x, y)) return
      if (
        x &&
        !x.parent &&
        !x.fixed &&
        x.speed > 11.5 &&
        split.includes(x.kind) &&
        this.time - x.since > 0.14
      )
        this.shatter.add(x)
      if (
        y &&
        !y.parent &&
        !y.fixed &&
        y.speed > 11.5 &&
        split.includes(y.kind) &&
        this.time - y.since > 0.14
      )
        this.shatter.add(y)
      if (!x || !y) {
        const object = x || y
        if (
          object &&
          !object.held &&
          !object.repair &&
          object.speed > 9 &&
          (a === this.ground.handle || b === this.ground.handle)
        )
          this.notify('strike', object.pos, object.parent || object)
        return
      }
      if (x.repair || y.repair || x.held || y.held) return
      const source = x.fixed ? y : x,
        target = x.fixed ? x : y
      if (
        (target.warden && this.time - target.enter < 0.69) ||
        !target.fixed ||
        source.fixed ||
        source.speed < 6 ||
        !source.speed
      )
        return
      const power = min(3.5, (source.body.mass() * source.speed ** 2) / 93000)
      if (power > 0.18) this.hits.push({ source, target, power })
    })
    this.residents.resolve()
    for (const { source, target, power } of this.hits) {
      if (target.fixed)
        this.weaken(target, power, new V().copy(source.body.linvel()).multiplyScalar(0.36), true)
    }
    this.hits.length = 0
    for (const p of this.shatter) this.fracture(p)
    this.shatter.clear()
    for (const p of this.traffic)
      if (p.fixed) {
        p.pos.copy(p.body.translation())
        p.rot.copy(p.body.rotation())
      }
    for (const p of this.moving) {
      if (p.frozen || (p.body.isSleeping() && !p.repair)) continue
      p.pos.copy(p.body.translation())
      p.rot.copy(p.body.rotation())
      const v = p.body.linvel()
      p.speed = hypot(v.x, v.y, v.z)
      if (p.speed < 18 && p.body.isCcdEnabled()) p.body.enableCcd(false)
    }
    if (load > 650 && this.frameIndex % 15 === 0) this.restPiles()
  }
  dispose() {
    this.events.free()
    this.world.free()
  }
}
