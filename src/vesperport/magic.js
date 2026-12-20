import { Vector3 as V } from 'three'
import { smooth } from '../combat.js'

const { max, min, cos, sin, PI, abs, hypot } = Math
export const book = [
  [
    'shear',
    'Silk Guillotine',
    0.39,
    0.88,
    0xff5465,
    'Slice a seam through several bays. Aim low to cut the piers.',
    'needle',
    'v_sever',
  ],
  [
    'gather',
    'The Thief’s Hand',
    0.57,
    1.18,
    0xbc86ff,
    'Steal masonry or a car. Aim elsewhere and press 2 again to fire.',
    'undertow',
    'v_fetter',
  ],
  [
    'stitch',
    'City of Yesterday',
    0.79,
    2.38,
    0x66fff0,
    'Recall fallen streets and whole buildings to their foundations.',
    'remember',
    'memory',
  ],
  [
    'roost',
    'Through the Flock',
    0.37,
    1.28,
    0xef559e,
    'Become a flight of bats and tunnel through the street ahead.',
    'roost',
    'v_wings',
  ],
  [
    'vault',
    'Inverted Vespers',
    1.27,
    5.32,
    0x8fbaff,
    'Lift a district into a hanging cathedral. Gravity returns at the third toll.',
    'invert',
    'vault',
  ],
  [
    'moon',
    'The Last Witness',
    2.4,
    6,
    0xffad50,
    'The mirror reads a street, folds both sides together and drives the fragments onward.',
    'witness',
    'v_gaze',
  ],
  ['volley', 'Return to Sender', 0.37, 0.95, 0xf2baff, '', 'v_draw', 'ransom'],
].map(([id, name, hit, length, color, tip, wind, fire], i) => ({
  id,
  name,
  hit,
  length,
  color,
  tip,
  wind,
  fire,
  i,
}))
const temp = new V(),
  force = new V()
export class Grimoire {
  constructor(city, actor, signal) {
    this.city = city
    this.actor = actor
    this.signal = signal
    this.cool = new Float32Array(6)
    this.night = 0
    this.hitTime = 10
    this.power = 0
    this.point = new V()
    this.impact = new V()
    this.casts = Array(7).fill(0)
  }
  trigger(i, point, dir) {
    const c = this.city
    if (this.active || this.cool[i] > 0.01 || c.ride) return false
    const def = book[i === 1 && c.held.length ? 6 : i],
      p = point.clone()
    const f = dir.clone().setY(0).normalize(),
      right = new V(-f.z, 0, f.x)
    const o = c.feet.clone()
    o.y += 1.32
    if (i === 3) {
      p.copy(o).addScaledVector(dir, min(23, max(9, point.distanceTo(o) + 5)))
      p.clamp(new V(-55, 1.4, -55), new V(55, 46, 55))
    }
    const beats = i === 4 ? [1.27, 2.46, 3.55] : i === 5 ? [2.4, 3.36, 4.4] : [def.hit]
    const a = (this.active = {
      ...def,
      t: 0,
      beats,
      p,
      f,
      right,
      o,
      dir: dir.clone(),
      captured: [],
      lifted: [],
      targets: [],
      step: 0,
    })
    this.casts[a.i]++
    this.cool[i] = i >= 4 ? 11 : def.length
    this.actor.yaw = Math.atan2(f.x, f.z)
    this.actor.cast = a
    this.signal('cast', p, a)
    return true
  }
  punch(p, power, cue) {
    this.hitTime = 0
    this.power = power
    this.impact.copy(p)
    this.signal('hit', p, { power, cue })
  }
  *targets() {
    if (this.city.watch)
      for (const g of this.city.watch.guards) if (g.body.isEnabled() && !g.frozen) yield g
    for (const b of this.city.pieces) if (!b.children && !b.frozen) yield b
    for (const b of this.city.chips) if (!b.frozen) yield b
  }
  cut(a) {
    const c = this.city
    c.residents.spell(a)
    for (const b of this.targets()) {
      temp.subVectors(b.pos, a.p)
      const x = temp.dot(a.right),
        z = temp.dot(a.f)
      const offset = abs(temp.y - 0.23 * x)
      if (abs(z) > 5.9 || abs(x) > 8.4 || offset > 2.96) continue
      const f = min(1, (8.4 - abs(x)) * 0.48) * max(0, 1 - offset * 0.32)
      force
        .copy(a.f)
        .multiplyScalar(21)
        .addScaledVector(a.right, x * 1.36)
      force.y = 5 + x * 0.35
      c.weaken(b, f * 2.22, force)
    }
  }
  collect(a) {
    const c = this.city
    const near = [...this.targets()]
      .filter((p) => !p.children && !p.repair && c.distance(p, a.p) < 7 && p.kind !== 'floor')
      .sort((x, y) => c.distance(x, a.p) - c.distance(y, a.p))
    for (const p of near.slice(0, 6)) {
      if (p.route && p.fixed) c.stolenCar = true
      c.free(p)
      p.held = true
      c.sensors(p, true)
      p.body.setGravityScale(0, true)
      p.body.setAngvel({ x: 0.26, y: 0.9, z: -0.37 }, true)
      c.held.push(p)
    }
  }
  volley(a) {
    const c = this.city
    for (const p of c.held) {
      p.held = false
      c.sensors(p, false)
      p.body.setGravityScale(1, true)
      const v = force.subVectors(a.p, p.pos)
      const dist = v.length()
      v.normalize().multiplyScalar(42)
      v.y += 0.21 * dist
      p.body.setLinvel(v, true)
      p.body.enableCcd(true)
      p.body.setAngvel({ x: 2, y: 3, z: 1.1 }, true)
    }
    c.held.length = 0
  }
  lift(a) {
    const c = this.city
    for (const b of this.targets()) {
      if (b.held || b.repair || b.children || c.distance(b, a.p) > 15.7) continue
      const d = temp.subVectors(b.pos, a.p).length()
      if (b.fixed && d > 14 && c.random() > 0.4) {
        c.weaken(b, 0.53)
        continue
      }
      c.free(b)
      a.captured.push(b)
      b.body.setGravityScale(-0.54, true)
      force.subVectors(b.pos, a.p).setY(0).normalize().multiplyScalar(2.6)
      force.y = 6 + c.random() * 4
      b.body.setLinvel(force, true)
      b.body.setAngvel({ x: c.random() * 2, y: c.random() * 2 - 1, z: c.random() }, true)
    }
  }
  slam(a) {
    for (const p of a.lifted) {
      p.body.setGravityScale(1, true)
      p.body.setLinvel({ x: 0, y: -19, z: 0 }, true)
    }
    for (const b of a.captured) {
      if (b.children || b.frozen) continue
      b.body.setGravityScale(1, true)
      force.subVectors(a.p, b.pos).multiplyScalar(0.56)
      force.y = -24 - this.city.random() * 9
      b.body.setLinvel(force, true)
      b.body.enableCcd(true)
    }
  }
  read(a) {
    const c = this.city
    for (const b of this.targets()) {
      if (b.held || b.repair || b.children) continue
      temp.subVectors(b.pos, a.p)
      const x = temp.dot(a.right),
        z = temp.dot(a.f)
      if (abs(x) > 18 || z > 24 || z < -9 || abs(temp.y) > 22) continue
      a.targets.push({ b, x, z, when: 2.4 + 0.046 * (z + 9) + 0.012 * abs(x) })
    }
  }
  fold(a) {
    for (const m of a.targets) {
      if (m.done || a.t < m.when) continue
      m.done = true
      const b = m.b
      this.city.free(b)
      force
        .copy(a.right)
        .multiplyScalar(-m.x * 2.64)
        .addScaledVector(a.f, 5)
      force.y = 7 + 0.36 * abs(m.x)
      b.body.setLinvel(force, true)
      b.body.setAngvel({ x: m.z * 0.06, y: 1, z: m.x * 0.21 }, true)
    }
  }
  roost(a) {
    const f = smooth(0.37, 0.82, a.t),
      c = this.city
    const pos = temp.lerpVectors(a.o, a.p, f).clone()
    c.residents.burst(pos, 1.92, 'flock')
    for (const b of this.targets())
      if (
        !b.children &&
        !b.frozen &&
        !b.held &&
        !b.repair &&
        b.pos.distanceToSquared(pos) < 50 &&
        c.distance(b, pos) < 1.45 &&
        !a.captured.includes(b)
      ) {
        a.captured.push(b)
        force.subVectors(b.pos, pos).normalize().multiplyScalar(14).addScaledVector(a.dir, 9)
        c.weaken(b, 2, force)
      }
    pos.y -= 1.32
    c.warp(pos)
  }
  update(dt, yaw) {
    this.hitTime += dt
    for (let i = 0; i < 6; i++) this.cool[i] = max(0, this.cool[i] - dt)
    const c = this.city
    for (let i = 0; i < c.held.length; i++) {
      const b = c.held[i],
        j = i % 2 ? 1 : -1,
        r = 3.7 + Math.floor(i / 2) * 1.35
      temp.set(
        c.feet.x + j * r * cos(yaw) + 2 * sin(yaw),
        c.feet.y + 3.2 + i * 0.81 + 0.43 * sin(c.time * 2 + i),
        c.feet.z + j * r * sin(yaw) - 2 * cos(yaw),
      )
      force.subVectors(temp, b.pos).multiplyScalar(6.2).clampLength(0, 36)
      b.body.setLinvel(force, true)
    }
    const a = this.active
    if (!a) return
    const { p, i, hit, length } = a,
      t = (a.t += dt)
    if (i === 4 || i === 5) this.night = smooth(0.08, hit, t) * (1 - smooth(length - 1.67, length, t))
    if (t >= a.beats[a.step]) {
      const k = a.step++
      this.punch(
        p,
        i >= 4 && i < 6 ? (k === 2 ? 1 : 0.62) : i === 2 ? 0.17 : 0.39,
        k === 2 ? 'moon' : k === 1 ? 'v_knell' : a.fire,
      )
      if (i === 0) this.cut(a)
      if (i === 1) this.collect(a)
      if (i === 2) {
        c.mend(p, 14)
        a.captured = [...c.repairs.keys()].slice(0, 7)
      }
      if (i === 4) {
        if (!k) {
          c.residents.spell(a)
          this.lift(a)
        }
        if (k === 1) for (const b of a.captured) b.body.setGravityScale(-0.13, true)
        if (k === 2) this.slam(a)
      }
      if (i === 5) {
        if (!k) {
          c.residents.spell(a)
          this.read(a)
        }
        if (k === 2)
          for (const m of a.targets) {
            const b = m.b
            if (b.children || b.frozen) continue
            force.copy(a.f).multiplyScalar(35)
            force.y = 5 + c.random() * 12
            c.launch(b, force)
          }
      }
      if (i === 6) this.volley(a)
    }
    if (i === 5 && t >= hit && t < 4.39) this.fold(a)
    if (i === 3 && t >= hit && t < 0.86) this.roost(a)
    if (t >= length) {
      this.active = null
      this.actor.cast = null
      this.night = 0
    }
  }
}
