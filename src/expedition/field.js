import { clearSky } from '../fulmen/moves.js'
import { gap, bowPower } from '../vela/moves.js'
import { Combat, clamp, turn, smooth } from '../combat.js'
import { Venom, venomBonus } from '../viridia.js'
import { rng } from '../mesh.js'
import {
  regions,
  regionAt,
  shrines,
  camps,
  landmarks,
  dist,
  altar,
  height,
  radius,
  waterAt,
  winds,
} from './atlas.js'
const { sin, cos, atan2, hypot } = Math
export const species = {
  briarhog: { name: 'Briarback', hp: 4050, size: 1.36, speed: 3.4, range: 8, voice: 'grunt' },
  puffcap: { name: 'Mirthcap', hp: 3120, size: 1.18, speed: 2.6, range: 11, voice: 'cap', hover: 0.39 },
  iceclaw: { name: 'Frostclaw', hp: 5200, size: 1.26, speed: 3.6, range: 4, voice: 'clack' },
  cinderfin: {
    name: 'Cinderfin',
    hp: 3460,
    size: 1.17,
    speed: 4.4,
    range: 13,
    voice: 'flap',
    hover: 1.05,
  },
  hydra: {
    name: 'Thorn Matriarch',
    hp: 24300,
    size: 3.48,
    speed: 2.3,
    range: 13,
    voice: 'snarl',
    elite: true,
  },
  warden: {
    name: 'Ivory Watcher',
    hp: 21800,
    size: 3.19,
    speed: 3.6,
    range: 8,
    voice: 'owl',
    elite: true,
    hover: 0.49,
  },
  tempest: {
    name: 'Vael, Crown of Thunder',
    hp: 96500,
    size: 6.35,
    speed: 6.4,
    range: 17,
    voice: 'stormcall',
    boss: true,
  },
}
const impactSounds = {
  iceclaw: 'prism',
  hydra: 'briar',
  puffcap: 'sap',
  cinderfin: 'burst',
  warden: 'sunder',
}
export const vitality = 18640
const sq = (x) => x * x
export const inTell = (h, x, z) => {
  const dx = x - h.x,
    dz = z - h.z
  if (h.length) {
    const along = dx * sin(h.dir) + dz * cos(h.dir)
    return (
      along >= -0.25 &&
      along < h.length + 0.25 &&
      Math.abs(dx * cos(h.dir) - dz * sin(h.dir)) < h.r + 0.19
    )
  }
  const d2 = dx * dx + dz * dz
  return d2 <= sq(h.r + 0.18) && d2 >= sq(Math.max(0, h.inner - 0.18))
}
export class Expedition extends Combat {
  constructor(emit, kit, seed) {
    super(emit, kit)
    this.field = new Field(this, seed)
    this.x = 0
    this.z = 112
    this.yaw = Math.PI
    this.field.resolve(this)
  }
  press(key) {
    if (this.field.down) return
    if (this.field.flight) {
      if (key === 'dash') this.field.land()
      return
    }
    // Evades can cut away from committed swings once the first hit connects.
    if (
      key === 'dash' &&
      !this.hammer &&
      !this.lunar &&
      !this.glass &&
      !this.corsair &&
      !this.spear &&
      this.action &&
      this.action.id !== 'r' &&
      !this.cd.dash &&
      this.action.t >= this.moves[this.action.id].hit[0]
    ) {
      this.emit('end', this.action)
      this.action = null
      this.next = null
    }
    super.press(key)
  }
  damage(power, a, i) {
    return this.field.hurtEnemy(this, power, a, i)
  }
  tick(dt, dx, dz, auto) {
    const f = this.field
    const stuck = f.down || f.flight
    const sim = super.tick(dt, stuck ? 0 : dx, stuck ? 0 : dz, auto && !stuck)
    if (sim) f.step(this, sim)
    return sim
  }
}
const buildingFootprints = {
  spire: [
    { ox: 0, oz: -0.045, hx: 0.22, hz: 0.23 },
    { ox: 0, oz: 0.24, hx: 0.08, hz: 0.055 },
  ],
  windmill: [{ ox: 0.06, oz: 0, hx: 0.37, hz: 0.2 }],
}
const solidsFromLandmark = ([name, x, z, h, yaw, r]) => {
  const parts = buildingFootprints[name]
  if (!parts) return [{ x, z, r }]
  const c = cos(yaw),
    s = sin(yaw)
  return parts.map((fp) => {
    const hx = fp.hx * h,
      hz = fp.hz * h
    return {
      x: x + fp.ox * h * c + fp.oz * h * s,
      z: z - fp.ox * h * s + fp.oz * h * c,
      hx,
      hz,
      c,
      s,
      r: hypot(hx, hz),
    }
  })
}
export class Field {
  constructor(g, seed = (Math.random() * 4294967296) >>> 0) {
    this.random = rng(seed)
    this.seed = seed
    this.send = g.emit
    this.x = 0
    this.z = 112
    this.ox = this.oy = this.oz = 0
    this.visualTime = 0
    this.life = vitality
    this.kills = this.clears = this.down = this.hurtDir = this.clock = this.zone = this.counter = 0
    this.lastWound = this.lastFight = this.dodge = -50
    this.speed = 7.9
    this.engaged = 0
    this.enemies = []
    this.hazards = []
    this.events = []
    this.sparks = []
    this.solids = landmarks.filter((l) => l[5]).flatMap(solidsFromLandmark)
    this.nextEvent = 12
    this.nextBoss = 105 + this.random() * 32
    this.round = 0
    this.empty = new Venom()
    this.lift = 0
    for (const [i, list] of camps.entries()) {
      list.forEach(([x, z], j) => {
        const count = j % 3 === 0 ? 3 : 2
        for (let k = 0; k < count; k++) {
          const type = regions[i].packs[(k + j) % 2],
            a = k * 2.4 + this.random()
          this.spawn(type, x + sin(a) * 3.4, z + cos(a) * 3.4)
        }
      })
    }
    for (const [type, x, z] of [
      ['hydra', -73, 39],
      ['warden', -47, -86],
      ['hydra', 87, 65],
      ['warden', 0, -15],
    ])
      this.spawn(type, x, z)
  }
  spawn(type, x, z, event = null) {
    const stats = species[type]
    const e = {
      ...stats,
      type,
      x,
      z,
      hx: x,
      hz: z,
      event,
      id: ++this.counter,
      max: stats.hp,
      yaw: this.random() * 6.28,
      mode: 'patrol',
      stride: 0,
      vx: 0,
      vz: 0,
      lastStep: -1,
      aggro: false,
      attack: 0,
      ready: this.clock + 0.8 + this.random(),
      think: 0,
      phase: 1,
      venom: new Venom(),
      hit: -5,
      release: -5,
      stagger: 0,
      guard: false,
      pace: 0,
      dead: 0,
    }
    this.pushOut(e, 0.8)
    this.enemies.push(e)
    return e
  }
  installSolids(list) {
    this.solids.push(...list)
    this.cells = new Map()
    for (const o of this.solids) {
      for (let x = Math.floor((o.x - o.r - 2) / 12); x <= Math.floor((o.x + o.r + 2) / 12); x++)
        for (let z = Math.floor((o.z - o.r - 2) / 12); z <= Math.floor((o.z + o.r + 2) / 12); z++) {
          const k = x * 128 + z
          if (!this.cells.has(k)) this.cells.set(k, [])
          this.cells.get(k).push(o)
        }
    }
  }
  // Sweep the whole path. A dash can cross a narrow trunk in one slow frame.
  // Short moves fit the cell margin of 2m. For a long lunge inspect all solids.
  groundAt = height
  moveSolid(p, x, z, radius, slide = true, altitude = -Infinity) {
    let dx = x - p.x,
      dz = z - p.z
    let hit = false
    for (let pass = 0; pass < 4; pass++) {
      const length2 = dx * dx + dz * dz
      if (length2 < 1e-12) break
      const cell = Math.floor(p.x / 12) * 128 + Math.floor(p.z / 12)
      const objects = this.cells && length2 <= (2 - radius) ** 2 ? this.cells.get(cell) : this.solids
      let limit = 1,
        nearest = null,
        hitNx = 0,
        hitNz = 0
      if (objects)
        for (const o of objects) {
          if (altitude > -Infinity && altitude > height(o.x, o.z) + (o.h ?? (o.hx ? 18 : o.r * 3.5)))
            continue
          if (o.hx) {
            const ox = p.x - o.x,
              oz = p.z - o.z
            const lx = ox * o.c - oz * o.s,
              lz = ox * o.s + oz * o.c
            const ldx = dx * o.c - dz * o.s,
              ldz = dx * o.s + dz * o.c
            const ex = o.hx + radius,
              ez = o.hz + radius
            let t0 = 0,
              t1 = limit,
              hitAxis = 0
            if (Math.abs(ldx) < 1e-9) {
              if (lx < -ex || lx > ex) continue
            } else {
              const a = (-ex - lx) / ldx,
                b = (ex - lx) / ldx,
                lo = Math.min(a, b),
                hi = Math.max(a, b)
              if (lo > t0) {
                t0 = lo
                hitAxis = ldx > 0 ? -1 : 1
              }
              if (hi < t1) t1 = hi
            }
            if (Math.abs(ldz) < 1e-9) {
              if (lz < -ez || lz > ez) continue
            } else {
              const a = (-ez - lz) / ldz,
                b = (ez - lz) / ldz,
                lo = Math.min(a, b),
                hi = Math.max(a, b)
              if (lo > t0) {
                t0 = lo
                hitAxis = ldz > 0 ? -2 : 2
              }
              if (hi < t1) t1 = hi
            }
            if (t0 > t1 || t0 >= limit) continue
            if (!hitAxis) {
              const px = ex - Math.abs(lx),
                pz = ez - Math.abs(lz)
              if (px < pz) {
                const sgn = lx < 0 ? -1 : 1
                if (ldx * sgn >= 0) continue
                hitAxis = sgn
              } else {
                const sgn = lz < 0 ? -1 : 1
                if (ldz * sgn >= 0) continue
                hitAxis = sgn * 2
              }
            }
            limit = t0
            nearest = o
            if (hitAxis === 1 || hitAxis === -1) {
              hitNx = hitAxis * o.c
              hitNz = -hitAxis * o.s
            } else {
              const sgn = hitAxis * 0.5
              hitNx = sgn * o.s
              hitNz = sgn * o.c
            }
            continue
          }
          const ox = p.x - o.x,
            oz = p.z - o.z,
            reach = radius + o.r
          const approach = -(dx * ox + dz * oz)
          if (approach <= 0) continue
          const offset = ox * ox + oz * oz - reach * reach
          const disc = approach * approach - length2 * offset
          if (disc <= 0) continue
          const t = Math.max(0, (approach - Math.sqrt(disc)) / length2)
          if (t < limit) {
            limit = t
            nearest = o
          }
        }
      p.x += dx * limit
      p.z += dz * limit
      if (!nearest) break
      hit = true
      let nx, nz
      if (nearest.hx) {
        nx = hitNx
        nz = hitNz
        p.x += nx * 0.0001
        p.z += nz * 0.0001
      } else {
        const rx = p.x - nearest.x,
          rz = p.z - nearest.z,
          inv = 1 / Math.max(0.0001, hypot(rx, rz))
        nx = rx * inv
        nz = rz * inv
        p.x = nearest.x + nx * (nearest.r + radius + 0.0001)
        p.z = nearest.z + nz * (nearest.r + radius + 0.0001)
      }
      if (!slide) break
      const dot = dx * nx + dz * nz
      dx = (dx - nx * dot) * (1 - limit)
      dz = (dz - nz * dot) * (1 - limit)
    }
    // Overlapping spawns and the island edge still need positional correction.
    for (let i = 0; i < 4 && this.pushOut(p, radius, altitude); i++) hit = true
    return hit
  }
  pushOut(p, r, altitude = -Infinity) {
    const cell = Math.floor(p.x / 12) * 128 + Math.floor(p.z / 12)
    const obstacles = this.cells && r <= 2 ? this.cells.get(cell) || [] : this.solids
    let collided = false
    for (const o of obstacles) {
      if (altitude > -Infinity && altitude > height(o.x, o.z) + (o.h ?? (o.hx ? 18 : o.r * 3.5))) continue
      const dx = p.x - o.x,
        dz = p.z - o.z,
        b = o.r + r
      if (Math.abs(dx) > b || Math.abs(dz) > b) continue
      if (o.hx) {
        const lx = dx * o.c - dz * o.s,
          lz = dx * o.s + dz * o.c
        const cx = clamp(lx, -o.hx, o.hx),
          cz = clamp(lz, -o.hz, o.hz)
        const rx = lx - cx,
          rz = lz - cz,
          d2 = rx * rx + rz * rz
        if (d2 >= r * r) continue
        collided = true
        let nlx = lx,
          nlz = lz
        if (d2 > 0) {
          const d = Math.sqrt(d2),
            push = r - d
          nlx += (rx / d) * push
          nlz += (rz / d) * push
        } else {
          const px = o.hx - Math.abs(lx),
            pz = o.hz - Math.abs(lz)
          if (px < pz) nlx = (lx < 0 ? -1 : 1) * (o.hx + r)
          else nlz = (lz < 0 ? -1 : 1) * (o.hz + r)
        }
        p.x = o.x + nlx * o.c + nlz * o.s
        p.z = o.z - nlx * o.s + nlz * o.c
        continue
      }
      const d = hypot(dx, dz)
      if (d < b) {
        collided = true
        p.x = o.x + (d ? dx / d : 1) * b
        p.z = o.z + (d ? dz / d : 0) * b
      }
    }
    const l = hypot(p.x, p.z),
      max = radius(p.x, p.z) - 2
    if (l > max) {
      p.x *= max / l
      p.z *= max / l
    }
    return collided
  }
  launch(g, w) {
    if (this.flight || this.engaged || g.action || this.down || !w || dist(this.x, this.z, w) > 5.5)
      return
    this.locked = null
    g.post = null
    this.anchor(g, null, this.x, this.z)
    const yaw = atan2(w.a - this.x, w.b - this.z)
    this.flight = {
      x: this.x,
      z: this.z,
      a: w.a,
      b: w.b,
      y: height(this.x, this.z),
      start: this.clock,
      dir: yaw,
      duration: hypot(w.a - this.x, w.b - this.z) / 18,
    }
    g.yaw = yaw
    g.vx = g.vz = 0
    this.send('wind', yaw)
  }
  land() {
    const w = this.flight
    if (!w || w.drop) return
    w.drop = { time: this.clock, y: this.lift, x: this.x, z: this.z }
    this.send('cue', ['air', 0.45])
  }
  glide(g, dt) {
    const w = this.flight
    const u = clamp((this.clock - w.start) / w.duration),
      p = u * u * (3 - 2 * u)
    const y = height(w.a, w.b)
    if (w.drop) {
      const v = clamp((this.clock - w.drop.time) / 0.86)
      this.lift = w.drop.y * (1 - smooth(0, 1, v))
      if (v >= 1) this.flight = null
    } else {
      this.x = w.x + (w.a - w.x) * p
      this.z = w.z + (w.b - w.z) * p
      const wave = sin(u * Math.PI)
      this.lift = Math.max(0, w.y + (y - w.y) * p + wave * 21 - height(this.x, this.z))
      if (u >= 1) this.flight = null
    }
    if (!this.flight) {
      this.pushOut(this, 0.42)
      this.lift = 0
      this.send('cue', ['gale', 0.46, 1.5])
      this.burst(this.x, this.z, 0xa2fff0, 1.27)
    }
    this.anchor(g, null, this.x, this.z)
    this.elevation += this.lift
  }
  resolve(g) {
    if (this.flight || this.down) return
    const fromX = this.x,
      fromZ = this.z
    this.moveSolid(
      this,
      g.x + this.ox,
      g.z + this.oz,
      0.36,
      true,
      g.lunar && g.loft > 0 ? height(this.x, this.z) + g.loft : -Infinity,
    )
    // Only score a bystander once on the actual, collision-resolved route.
    // Main-target contact, pin swap and refunds stay on the release marker.
    const a = g.action
    if (a?.grazed && a.vault) {
      for (const e of this.enemies) {
        if (!e.hp || e === this.target || a.grazed.has(e)) continue
        if (gap(e.x, e.z, fromX, fromZ, this.x, this.z) > (e.boss ? 2.1 : 1.18) || !this.clearStrike(e))
          continue
        a.grazed.add(e)
        const value = this.injure(g, e, g.moves.f.power * bowPower(g, a) * 0.72)
        this.send('splash', { e, value })
      }
    }
    for (const e of this.enemies) {
      if (!e.hp || Math.abs(e.x - this.x) > 3 || Math.abs(e.z - this.z) > 3) continue
      const d = dist(this.x, this.z, e),
        sep = e.boss ? 2.36 : e.elite ? 1.61 : 1.14
      if (
        d < sep &&
        d > 0.001 &&
        !(g.lunar && g.loft > e.size) &&
        !g.action?.vault &&
        g.action?.id !== 'dash'
      ) {
        this.moveSolid(this, e.x + ((this.x - e.x) * sep) / d, e.z + ((this.z - e.z) * sep) / d, 0.36)
      }
    }
    g.x = this.x - this.ox
    g.z = this.z - this.oz
    this.elevation = height(this.x, this.z) - this.oy
  }
  // Rebase the training choreography onto the selected actor. World simulation never moves with this origin.
  anchor(g, e, x, z) {
    const y = height(x, z)
    this.rebase?.(this.ox - x, this.oz - z)
    this.ox = x
    this.oy = y
    this.oz = z
    if (g.twin && this.target !== e) g.fold = null
    this.target = e
    g.venom = e?.venom ?? this.empty
    g.hp = e?.hp ?? 0
    g.x = this.x - x
    g.z = this.z - z
    this.elevation = height(this.x, this.z) - y
  }
  pick(limit = 23) {
    let best = Infinity,
      chosen
    for (const e of this.enemies) {
      if (!e.hp) continue
      const d = dist(this.x, this.z, e)
      if (d > limit) continue
      const alignment =
        ((this.x - e.x) * sin(this.view || 0) + (this.z - e.z) * cos(this.view || 0)) / (d || 1)
      const score = d + Math.min(d, 5) * (1 - alignment) * 1.22 + (e === this.target ? -0.95 : 0)
      if (score < best) {
        chosen = e
        best = score
      }
    }
    return chosen
  }
  lock(g, cycle = false) {
    if (this.flight || this.down) return
    if (this.locked && !cycle) {
      this.locked = null
      return
    }
    if (cycle) {
      const available = this.enemies.filter((e) => e.hp && dist(this.x, this.z, e) <= 25)
      const index = available.indexOf(this.locked ?? this.target)
      this.locked = available[index + 1] ?? available[0] ?? null
    } else this.locked = this.pick(25)

    if (this.locked && !g.action) this.anchor(g, this.locked, this.locked.x, this.locked.z)
  }
  aim(g, id, m) {
    if (id === 'dash') return
    let e = this.locked || this.pick(Math.min(23, m.reach + (m.chase ?? m.move?.[2] ?? 0) + 2.5))
    const aim = g.moveDir ?? (this.view || 0) + Math.PI,
      d = Math.min(m.reach * 0.81, 6)
    this.anchor(g, e, e?.x ?? this.x + sin(aim) * d, e?.z ?? this.z + cos(aim) * d)
  }
  bladeProbe = { x: 0, z: 0 }
  clearStrike(e) {
    return this.clearPath(e.x, e.z)
  }
  clearPath(x, z) {
    // Trace from the resolved player position without sliding around
    // the obstacle. This probe never displaces the fighter.
    this.bladeProbe.x = this.x
    this.bladeProbe.z = this.z
    return !this.moveSolid(this.bladeProbe, x, z, 0.025, false)
  }
  canHit(g, m) {
    const e = this.target
    return (
      !!e?.hp &&
      (!(g.twin || g.bow || g.hammer || g.spear || g.corsair || g.glass) || this.clearStrike(e)) &&
      dist(g.x + this.ox, g.z + this.oz, e) <= m.reach + (e.boss ? 1.5 : 0.52)
    )
  }
  burst(x, z, color, size = 1) {
    this.sparks.push({ x, z, color, size, at: this.visualTime })
  }
  defeat(e, at = this.visualTime) {
    e.defeatedAt = at
    e.dead = this.clock
    e.hp = 0
    e.mode = 'fall'
    e.guard = e.aggro = false
    e.rush = null
    e.venom.clear()
    e.fallSide = sin(e.yaw - atan2(this.x - e.x, this.z - e.z)) < 0 ? -1 : 1
    e.fallDuration = e.boss ? 3.16 : e.elite ? 2.14 : 1.67
    e.landing = e.boss ? 1.36 : e.elite ? 0.84 : e.hover ? 0.584 : 0.522
    e.landed = false
    if (this.locked === e) this.locked = null
  }
  injure(g, e, n, posture = 0) {
    if (!e?.hp) return 0
    const now = this.clock
    const amount = Math.min(e.hp, Math.round(n * (e.guard ? 0.22 : e.mode === 'broken' ? 1.42 : 1)))
    e.hp -= amount
    e.hit = this.visualTime
    e.aggro = true
    this.lastFight = now
    if (e.mode === 'channel' && (e.breakLeft -= amount + posture) <= 0) {
      e.mode = 'broken'
      e.stagger = now + 3.65
      e.ready = e.stagger + 0.3
      this.send('notice', 'Bloom severed  ·  Vulnerable')
      this.send('cue', ['crash', 0.65])
    }
    g.hits++
    g.lastHit = g.time
    g.total += amount
    if (!e.hp) {
      this.defeat(e, g.time)
      this.kills++
      e.respawn = now + (e.elite ? 136 : 66) + this.random() * 32
      this.burst(e.x, e.z, 0xffd270, e.elite ? 2.3 : e.boss ? 4 : 1)
      this.send('cue', [e.boss ? 'stormcall' : e.elite ? 'bloom' : 'glint', e.boss ? 0.76 : 0.33, 0.94])
      if (e.boss) {
        e.swoop = null
        e.air = 0
        e.airY = 0
        this.fallenBoss = e
        this.boss = null
        this.nextBoss = now + 190
        this.clears++
        this.send('notice', 'Tempest stilled  ·  Vael defeated')
        for (const add of this.enemies) if (add.master === e && add.hp) this.defeat(add, g.time)
      }
    }
    if (e === this.target) g.hp = e.hp
    return amount
  }
  hurtEnemy(g, power, a, i) {
    const primary = this.injure(g, this.target, power)
    if (!a || a.grazed) return primary
    const area =
      g.moves[a.id].area ?? { a: 1.35, b: 1.7, c: 2.55, q: 3.12, e: 4.68, f: 5.4, r: 9.8 }[a.id]
    for (const e of this.enemies) {
      if (e === this.target || !e.hp || dist(this.ox, this.oz, e) > area) continue
      if ((a.twin || a.bow || a.hammer || a.spear || a.corsair || a.glass) && !this.clearStrike(e)) continue
      const spent = a.viridia ? e.venom.apply(a, i, g.time) : 0
      const value = this.injure(
        g,
        e,
        Math.max(1, power - (a.spent || 0) * venomBonus) * 0.72 + spent * venomBonus,
      )
      this.send('splash', { e, value })
    }
    return primary
  }
  strike(g, h) {
    if (!inTell(h, this.x, this.z) || this.down || this.flight || !h.owner.hp) return
    if (g.lunar && g.loft > 2.45 && !h.shot && !h.owner.boss) return
    if (g.catchWound(h.damage)) return
    if (g.evading) {
      if (this.clock - this.dodge > 0.5) {
        this.dodge = this.clock
        this.send('cue', ['evade', 0.78])
        this.send('notice', 'Perfect evade  ·  Skills −1s')
        for (const k in g.cd) if (k !== 'dash') g.cd[k] = Math.max(0, g.cd[k] - 1)
        this.burst(this.x, this.z, 0x6affee, 1.25)
      }
      return
    }
    if (this.clock - this.lastWound < 0.44) return
    g.loseBlades()
    this.life = Math.max(0, this.life - h.damage)
    this.hurtDir = atan2(this.x - h.owner.x, this.z - h.owner.z)
    this.lastWound = this.lastFight = this.clock
    this.visualWound = g.time
    this.send('wound', h.damage)
    if (!this.life) {
      this.down = 0.001
      g.embers = 0
      g.fold = null
      g.stowMoon()
      clearSky(g)
      g.pin = null
      g.foresight = false
      this.fallYaw = g.yaw
      g.vx = g.vz = 0
      if (g.action) this.send('end', g.action)
      this.locked = null
      g.next = g.action = null
      g.pendingSwap = false
      this.send('notice', 'Fallen  ·  Returning to the waystone')
    }
  }
  travel(g, point) {
    if (g.action || this.down || this.flight) return false
    g.stowMoon()
    clearSky(g)
    g.pin = null
    this.x = point.x
    this.z = point.z
    g.vx = g.vz = 0
    g.yaw = Math.PI
    this.locked = null
    this.anchor(g, null, this.x, this.z - 6)
    this.resolve(g)
    this.zone = regionAt(this.x, this.z)
    this.send('travel')
    return true
  }
  sound(e, key, vol = 0.65, rate = 1) {
    const dx = e.x - this.x,
      dz = e.z - this.z,
      d = hypot(dx, dz)
    if (d < 32)
      this.send('cue', [
        key,
        vol * clamp(1.27 - d / 29),
        rate,
        clamp((dx * cos(this.view || 0) - dz * sin(this.view || 0)) / Math.max(6, d), -0.85, 0.85),
      ])
  }
  attack(e) {
    const now = this.clock,
      yaw = atan2(this.x - e.x, this.z - e.z),
      n = e.attack++,
      d = dist(this.x, this.z, e)
    e.yaw = yaw
    e.vx = e.vz = 0
    e.mode = 'wind'
    e.start = now
    e.guard = false
    const tell = (x, z, r, delay, damage, extra = {}) => {
      const h = { owner: e, x, z, r, inner: 0, dir: yaw, start: now, end: now + delay, damage, ...extra }
      this.hazards.push(h)
      return h
    }
    const lane = (a, r, len, t, p) => tell(e.x, e.z, r, t, p, { length: len, dir: a })
    const disk = (r, t, p, params) => tell(e.x, e.z, r, t, p, params)
    const bombard = (a, r, t, p, k = 1) => {
      // Commit the endpoint here. The emitter tracks the animated socket until release.
      const flight = e.type === 'puffcap' ? 0.56 : e.boss ? 0.64 : 0.49
      return tell(e.x + sin(a) * d * k, e.z + cos(a) * d * k, r, t, p, {
        shot: true,
        launch: now + t - flight,
        side: Math.sign(a - yaw),
      })
    }
    if (e.boss) {
      this.sound(e, 'vaelcast', 0.78, 0.96 + this.random() * 0.08)
    } else this.sound(e, e.voice, 0.56, 0.92 + this.random() * 0.16)
    let wait = 1.08
    switch (e.type) {
      case 'briarhog':
        e.bound = !(d < 2.7 && n % 2)
        if (!e.bound) {
          disk(3.1, 0.7, 1030)
          wait = 0.7
        } else {
          wait = 0.86
          e.rush = lane(yaw, 1.18, d + 2.5, wait + 0.37, 1690)
          e.rush.charge = true
        }
        break
      case 'iceclaw':
        if (n % 2) {
          disk(waterAt(e.x, e.z) ? 6.8 : 4.2, 1.14, 1870)
          wait = 1.14
        } else {
          lane(yaw - 0.27, 1.38, 5, 0.72, 920)
          lane(yaw + 0.27, 1.38, 5, 1.24, 1110)
          wait = 0.72
        }
        break
      case 'puffcap':
        if (n % 3 === 1) {
          e.mode = 'mend'
          wait = 1.52
        } else {
          bombard(yaw, 2.55, 1.28, 1040)
          if (n % 3 === 2) bombard(yaw + 0.39, 2.2, 1.94, 1130)
        }
        break
      case 'cinderfin':
        for (let i = -1; i <= 1; i++)
          bombard(yaw + i * 0.34, 1.82, 1.11 + (i + 1) * 0.23, 1210, 1 - 0.08 * Math.abs(i))
        wait = 0.85
        break
      case 'warden':
        if (n % 2 === 0) {
          e.guard = true
          wait = 2.24
          lane(yaw, 1.95, 13, wait, 3240)
        } else {
          disk(7.5, 1.06, 2350, { inner: 2.8 })
          disk(3.5, 2.14, 1920)
        }
        break
      case 'hydra':
        if (n % 3 === 1) {
          e.mode = 'channel'
          e.breakLeft = 2200
          wait = 3.45
          this.send('notice', 'Stop the bloom  ·  Deal 2,200 damage')
        } else {
          for (let i = -1; i <= 1; i++) bombard(yaw + i * 0.46, 2.74, 1.17 + (i + 1) * 0.31, 1620)
          if (n % 3 === 2) disk(6.4, 2.36, 2250)
        }
        break
      case 'tempest': {
        const phase = e.phase
        e.castType = n % 3
        e.castPhase = phase
        e.castAt = now + [1.52, 1.48, 1.36][e.castType]
        if (n % 3 === 0) {
          wait = 1.52
          for (let j = 0; j < 4 + phase * 2; j++)
            lane(yaw + (j * 2 * Math.PI) / (4 + phase * 2), 1.32, 20, wait, 3190)
        } else if (n % 3 === 1) {
          wait = 1.48
          disk(14, wait, 3540, { inner: 4.65 })
          disk(5.26, wait + 1.21, 2860)
          if (phase === 3) disk(18, wait + 2.62, 3420, { inner: 6.12 })
        } else {
          for (let i = -phase; i <= phase; i++)
            bombard(yaw + i * 0.48, 3.24, 1.36 + (i + phase) * 0.28, 2400)
          if (phase >= 2) lane(yaw, 2.3, 19, 2.94, 4050)
        }
        break
      }
    }
    e.finish = now + wait
    // The final ring or last volley must finish before a new cast can replace it.
    if (e.boss)
      e.followThrough =
        e.castAt +
        (e.castType === 1
          ? e.phase === 3
            ? 3.19
            : 1.78
          : e.castType === 2 && e.phase >= 2
            ? 2.18
            : 1.17)
    e.ready = e.finish + (e.boss ? 3.28 - 0.38 * e.phase : e.elite ? 2.34 : 2.35 + this.random() * 1.4)
  }
  walk(e, x, z, dt, speed, look = null) {
    let dx = x - e.x,
      dz = z - e.z,
      d = hypot(dx, dz)
    if (d < 0.1 || dt <= 0) return
    // Ease into a patrol, brake before the waypoint and bank through strafe reversals.
    if (this.clock - e.lastStep > dt + 0.001) e.vx = e.vz = 0
    e.lastStep = this.clock
    const gain = 1 - Math.exp(-dt * (e.boss ? 7.5 : e.elite ? 8 : 11))
    const desired = Math.min(speed, d * 3.4)
    e.vx += ((dx / d) * desired - e.vx) * gain
    e.vz += ((dz / d) * desired - e.vz) * gain
    const oldX = e.x,
      oldZ = e.z
    e.x += dt * e.vx
    e.z += dt * e.vz
    e.yaw = turn(e.yaw, look ?? atan2(dx, dz), 1 - Math.exp(-dt * 7))
    this.pushOut(e, e.elite ? 1 : 0.54)
    const step = hypot(e.x - oldX, e.z - oldZ)
    e.stride += step
    e.pace = Math.min(speed, step / dt)
  }
  ai(e, dt, g) {
    const now = this.clock,
      d = dist(this.x, this.z, e),
      home = hypot(e.x - e.hx, e.z - e.hz)
    e.pace = 0
    if (!e.hp) {
      if (
        !e.event &&
        !e.master &&
        !e.boss &&
        now > e.respawn &&
        hypot(this.x - e.hx, this.z - e.hz) > 31
      ) {
        Object.assign(e, {
          x: e.hx,
          z: e.hz,
          hp: e.max,
          mode: 'patrol',
          dead: 0,
          defeatedAt: undefined,
          guard: false,
          rush: null,
          think: 0,
        })
      }
      return
    }
    if (e.venom.stacks && e !== this.target) this.pulse(g, e)
    if (e.hp && (e.recoilX || e.recoilZ)) {
      const k = 1 - Math.exp(-8 * dt)
      this.moveSolid(e, e.x + e.recoilX * k, e.z + e.recoilZ * k, e.elite ? 1 : 0.54)
      e.recoilX *= 1 - k
      e.recoilZ *= 1 - k
      if (hypot(e.recoilX, e.recoilZ) < 0.01) e.recoilX = e.recoilZ = 0
    }
    if (!e.hp || e.stagger > now) return
    if (e.mode === 'broken') e.mode = 'chase'
    if (e.boss && e.phase < 3 && e.hp / e.max < [0, 0.68, 0.32][e.phase]) {
      e.phase++
      e.phaseAt = now
      e.swoop = null
      e.air = 0
      e.airY = 0
      e.mode = 'recover'
      e.ready = now + 2.62
      e.finish = now
      this.sound(e, 'stormcall', 0.91, 0.81)
      if (e.phase === 2) {
        for (const s of [-1, 1]) this.spawn('cinderfin', e.x + s * 8, e.z + 3).master = e
        this.send('notice', 'Storm II  ·  The brood descends')
      } else this.send('notice', 'Storm III  ·  Eye of the tempest')
      this.burst(e.x, e.z, 0x8adfff, 4)
      return
    }
    if (e.boss && e.swoop) {
      const sw = e.swoop
      const u = clamp((now - sw.start) / sw.dur)
      const ease = u * u * (3 - 2 * u)
      const arc = Math.sin(Math.PI * u)
      const smoothArc = arc * arc
      const bx = sw.ex - sw.sx,
        bz = sw.ez - sw.sz,
        blen = Math.max(0.01, hypot(bx, bz))
      const bow = sw.bow * smoothArc
      const nx = sw.sx + bx * ease + (-bz / blen) * bow,
        nz = sw.sz + bz * ease + (bx / blen) * bow
      const oldX = e.x,
        oldZ = e.z
      e.x = nx
      e.z = nz
      this.pushOut(e, 1.1)
      const step = hypot(e.x - oldX, e.z - oldZ)
      e.vx = dt > 0 ? (e.x - oldX) / dt : 0
      e.vz = dt > 0 ? (e.z - oldZ) / dt : 0
      e.pace = dt > 0 ? Math.min(14, step / dt) : 0
      e.air = smoothArc
      e.airY = sw.peak * smoothArc
      e.swoopU = u
      e.mode = 'swoop'
      const moveYaw = step > 0.01 ? atan2(e.vx, e.vz) : sw.heading
      sw.heading = moveYaw
      const toHero = atan2(this.x - e.x, this.z - e.z)
      const faceBlend = smooth(0.45, 0.92, u)
      const desiredYaw = turn(moveYaw, toHero, faceBlend)
      e.yaw = turn(e.yaw, desiredYaw, 1 - Math.exp(-dt * 4.8))
      if (!sw.mid && u >= 0.46) {
        sw.mid = true
        this.burst(e.x, e.z, 0x8adfff, 1.8)
      }
      if (u >= 1) {
        e.swoop = null
        e.air = 0
        e.airY = 0
        e.swoopU = 1
        e.landAt = now
        e.nextSwoop = now + (5.4 - 0.65 * e.phase)
        e.orbitDir = -(e.orbitDir || 1)
        e.mode = 'chase'
        this.sound(e, 'crash', 0.68, 0.68)
        this.burst(e.x, e.z, 0x8adfff, 2.8)
      }
      return
    }
    if (e.mode === 'wind' || e.mode === 'mend' || e.mode === 'channel') {
      if (e.guard && cos(e.yaw - atan2(this.x - e.x, this.z - e.z)) < 0.15) {
        e.guard = false
        e.mode = 'broken'
        e.stagger = now + 3.1
        e.ready = e.stagger + 0.25
        this.hazards = this.hazards.filter((h) => h.owner !== e)
        this.send('notice', 'Flanked  ·  Guard shattered')
        this.sound(e, 'crash')
        return
      }
      if (now < e.finish) return
      if (e.mode === 'mend' || e.mode === 'channel') {
        const hydra = e.mode === 'channel'
        for (const ally of this.enemies)
          if (ally.hp && dist(e.x, e.z, ally) < 9) {
            ally.hp = Math.min(ally.max, ally.hp + (hydra ? 4400 : 780))
            this.burst(ally.x, ally.z, 0x74ffa8, 1.55)
          }
        if (hydra)
          this.hazards.push({
            x: e.x,
            z: e.z,
            r: 10,
            inner: 0,
            owner: e,
            start: now,
            end: now + 0.97,
            damage: 2850,
          })
        this.sound(e, 'nectar')
      }
      e.release = now
      e.mode = 'recover'
      e.guard = false
    }
    if (e.rush) {
      const h = e.rush,
        t = clamp((now - e.finish) / 0.37)
      const travel = h.length * smooth(0, 1, t)
      if (this.moveSolid(e, h.x + sin(h.dir) * travel, h.z + cos(h.dir) * travel, 0.6, false)) {
        h.length = Math.max(0.01, hypot(e.x - h.x, e.z - h.z))
        h.contact ??= { x: e.x, z: e.z, time: now }
        e.rush = null
        e.mode = 'broken'
        e.stagger = now + 2.45
        e.ready = e.stagger + 0.24
        h.end = now
        h.touched = true
        this.sound(e, 'crash', 0.72)
        this.burst(e.x, e.z, 0xffcc85)
        return
      }
      e.pace = 8
      e.stride += dt * 8
      if (t >= 1) e.rush = null
      return
    }
    if (e.mode === 'recover' && now - e.release < 0.72) return
    if (e.mode === 'return') {
      // A charge can end beyond Liora. Let the creature turn to watch
      // instead of crossing her again while the camera is down at knee level.
      if (this.down && d < 7) {
        e.yaw = turn(e.yaw, atan2(this.x - e.x, this.z - e.z), 1 - Math.exp(-dt * 2.3))
        return
      }
      if (home > 1) {
        this.walk(e, e.hx, e.hz, dt, 5)
        return
      }
      e.mode = 'patrol'
      e.think = 0
      if (!e.boss) e.hp = e.max
    }
    if (e.aggro && (d > 29 || home > (e.boss ? 19 : e.event ? 39 : 27) || this.down)) {
      e.aggro = false
      e.mode = 'return'
      return
    }
    if (
      !e.aggro &&
      d < (e.boss ? 21 : e.event ? 18 : e.elite ? 13 : 10) &&
      !this.down &&
      !this.flight &&
      this.engaged < 6
    ) {
      this.engaged++
      e.aggro = true
      e.ready = Math.max(e.ready, now + 0.64 + this.random() * 0.54)
    }
    if (!e.aggro) {
      if (now > e.think) {
        const a = this.random() * 6.28,
          r = (e.elite ? 14 : 5) * (0.34 + 0.66 * this.random())
        e.tx = e.hx + sin(a) * r
        e.tz = e.hz + cos(a) * r
        e.think = now + 3 + this.random() * 5
      }
      const gap = hypot(e.tx - e.x, e.tz - e.z)
      e.mode = gap > 0.25 ? 'patrol' : waterAt(e.x, e.z) ? 'drink' : 'graze'
      if (e.mode === 'drink' && e.hp < e.max) e.hp = Math.min(e.max, e.hp + dt * 325)
      if (gap > 0.25) this.walk(e, e.tx, e.tz, dt, e.boss ? 3.6 : e.elite ? 1.9 : 1.2)
      return
    }
    e.mode = 'chase'
    const yaw = atan2(this.x - e.x, this.z - e.z)
    if (
      now > e.ready &&
      (!e.boss || now >= (e.followThrough ?? 0)) &&
      d < e.range &&
      this.hazards.filter((h) => !h.done).length < 10
    ) {
      this.attack(e)
      return
    }
    if (!e.boss && this.target === e && g.action && g.action.id !== 'dash') return
    if (e.boss) {
      const followDone = now >= (e.followThrough ?? 0)
      const timeToCast = e.ready - now
      // Launch a winged storm swoop to flank or close distance between casts.
      if (followDone && now > (e.nextSwoop ?? 0) && (timeToCast >= 1.45 || d > 13.5 || d < 4.5)) {
        const dir = e.orbitDir || (this.random() < 0.5 ? 1 : -1)
        e.orbitDir = dir
        const toBoss = atan2(e.x - this.x, e.z - this.z)
        const swing = toBoss + dir * (0.95 + this.random() * 0.55)
        const wantR = 9 + this.random() * 2.2
        let ex = this.x + sin(swing) * wantR,
          ez = this.z + cos(swing) * wantR
        const ah = hypot(ex - e.hx, ez - e.hz)
        if (ah > 14.5) {
          ex = e.hx + ((ex - e.hx) * 14.5) / ah
          ez = e.hz + ((ez - e.hz) * 14.5) / ah
        }
        const dest = { x: ex, z: ez }
        this.pushOut(dest, 1.2)
        if (hypot(dest.x - e.x, dest.z - e.z) > 4.5) {
          e.swoop = {
            start: now,
            dur: 1.42 - 0.12 * e.phase,
            sx: e.x,
            sz: e.z,
            ex: dest.x,
            ez: dest.z,
            peak: 3.6 + 0.4 * e.phase,
            bow: dir * (1.8 + this.random() * 1.1),
            heading: e.yaw,
            mid: false,
          }
          e.swoopU = 0
          this.sound(e, 'flap', 0.88, 0.72)
          this.sound(e, 'gale', 0.54, 0.8)
          this.burst(e.x, e.z, 0x8adfff, 2.2)
          return
        }
      }
      if (!followDone) {
        e.yaw = turn(e.yaw, yaw, 1 - Math.exp(-dt * 4.2))
        return
      }
      // Smooth predatory stalking arc: walk naturally along body heading (no sideways crab-walking),
      // then square up smoothly onto Liora as the next cast approaches.
      const dir = (e.orbitDir ||= 1)
      const commit = clamp((e.ready - now - 0.25) / 0.75)
      if (commit < 0.08 && d <= 12.5) {
        e.yaw = turn(e.yaw, yaw, 1 - Math.exp(-dt * 4.8))
        return
      }
      const arcAngle = yaw + dir * (d > 12 ? 0.32 : d < 6.8 ? 1.15 : 0.74)
      let gx = e.x + sin(arcAngle) * 5.5,
        gz = e.z + cos(arcAngle) * 5.5
      const nextHome = hypot(gx - e.hx, gz - e.hz)
      if (nextHome > 14.5) {
        e.orbitDir = -dir
        gx = e.hx + ((gx - e.hx) * 13.5) / nextHome
        gz = e.hz + ((gz - e.hz) * 13.5) / nextHome
      }
      const prowlSpeed = (d > 13 ? e.speed : 3.9 + 0.45 * e.phase) * (d > 12.5 ? 1 : commit)
      this.walk(e, gx, gz, dt, prowlSpeed)
      return
    }
    if (d > e.range * 0.85) this.walk(e, this.x, this.z, dt, e.speed)
    else if (e.type === 'briarhog') {
      // Approach in an arc, then square up before committing to the lane.
      // A boar tracks with its snout rather than shuffling sideways.
      const step = clamp((e.ready - now - 0.13) / 0.51)
      const curve = sin(now * 1.54 + e.id) * 0.88 * step
      const pace = Math.min(2.18, Math.max(0, (d - 2.18) * 1.53)) * step
      if (pace > 0.12) this.walk(e, e.x + sin(yaw + curve), e.z + cos(yaw + curve), dt, pace)
      else e.yaw = turn(e.yaw, yaw, 1 - Math.exp(-dt * 6.28))
    } else {
      const side = Math.tanh(sin(now * 1.17 + e.id) * 4)
      const away = d < (e.type === 'cinderfin' || e.type === 'puffcap' ? 6 : 2.25) ? -1.5 : 0.07
      this.walk(
        e,
        e.x + cos(yaw) * side + sin(yaw) * away,
        e.z - sin(yaw) * side + cos(yaw) * away,
        dt,
        e.speed * 0.66,
        yaw,
      )
    }
  }
  awaken() {
    if (this.boss) return
    this.boss = this.spawn('tempest', altar.x, altar.z)
    this.boss.yaw = atan2(this.x - altar.x, this.z - altar.z)
    this.boss.mode = 'recover'
    this.boss.release = this.clock
    this.boss.ready = this.clock + 2
    this.boss.nextSwoop = this.clock + 2.8
    this.boss.expires = this.clock + 240
    this.send('cue', ['stormcall', 0.79])
    this.send('notice', 'Vael awakens  ·  Choir of Storms')
    this.burst(altar.x, altar.z, 0xffe8af, 5)
  }
  event(kind, point) {
    const { x, z } = point
    const ev = { x, z, kind, ends: this.clock + 86, wave: 1, progress: 0, zone: regionAt(x, z) }
    this.events.push(ev)
    this.wave(ev)
    this.send('notice', kind + '  ·  ' + regions[ev.zone].name)
    this.send('cue', ['rift', 0.55])
    return ev
  }
  wave(ev) {
    const { kind, zone, x, z } = ev
    const count = kind === 'Rogue elite' ? 1 : kind === 'Sky breach' ? 2 : 3
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + ev.wave
      const e = this.spawn(
        count === 1 ? (this.random() > 0.5 ? 'warden' : 'hydra') : regions[zone].packs[i % 2],
        x + sin(angle) * 4,
        z + cos(angle) * 4,
        ev,
      )
      if (kind === 'Ambush') e.aggro = true
      this.burst(e.x, e.z, 0xd98bff, 1.4)
    }
  }
  eventsStep(dt) {
    const now = this.clock
    if (!this.boss && now >= this.nextBoss) this.awaken()
    if (this.boss && now > this.boss.expires && !this.boss.aggro) {
      for (const e of this.enemies) if (e.master === this.boss) e.hp = 0
      this.boss.hp = 0
      this.boss = null
      this.nextBoss = now + 143
    }
    if (now > this.nextEvent && this.events.length < 2 && !this.down && !this.flight) {
      const k = ['Sky breach', 'Invasion', 'Ambush', 'Rogue elite'][this.round++ % 4]
      const a = this.random() * 6.28,
        len = k === 'Ambush' ? 7 : 23 + this.random() * 27
      const point = { x: this.x + sin(a) * len, z: this.z + cos(a) * len }
      this.pushOut(point, 4)
      this.event(k, point)
      this.nextEvent = now + 43 + this.random() * 18
    }
    for (const ev of this.events) {
      const alive = this.enemies.filter((e) => e.event === ev && e.hp)
      ev.left = alive.length
      if (ev.kind === 'Rogue elite' && alive.length) {
        ev.x = alive[0].x
        ev.z = alive[0].z
      }
      if (ev.kind === 'Sky breach') {
        if (dist(this.x, this.z, ev) < 6 && !this.down && !this.flight) ev.progress += dt
        if (ev.progress > 4 && ev.wave === 1) {
          ev.wave++
          this.wave(ev)
        }
        ev.done = ev.progress >= 9
      } else if (ev.kind === 'Invasion' && !ev.left && ev.wave === 1) {
        ev.wave++
        this.wave(ev)
      } else ev.done = !ev.left
      if (ev.done || now >= ev.ends) {
        ev.remove = true
        for (const e of alive) {
          if (ev.done && dist(this.x, this.z, e) < (e.elite ? 70 : 48)) this.defeat(e)
          else e.hp = 0
        }
        if (ev.done) {
          this.clears++
          this.send('notice', ev.kind + ' cleared')
          this.send('cue', ['clear', 0.69])
          this.burst(ev.x, ev.z, 0xffe091, 3)
        }
      }
    }
    this.events = this.events.filter((e) => !e.remove)
    this.enemies = this.enemies.filter(
      (e) =>
        e.hp || (!e.event && !e.master && !e.boss) || this.visualTime - e.defeatedAt < e.fallDuration,
    )
  }
  pulse(g, e) {
    let value = 0
    e.venom.advance(g.time, {
      damage: (n) => {
        value = this.injure(g, e, n)
      },
      emit: () => this.send('splash', { e, value }),
    })
  }
  step(g, dt) {
    const cinematic = g.action?.id === 'r'
    this.zone = regionAt(this.x, this.z)
    this.visualTime = g.time
    for (const e of this.enemies) {
      if (e.hp || e.defeatedAt === undefined || e.landed || g.time - e.defeatedAt < e.landing) continue
      e.landed = true
      this.sound(
        e,
        e.boss ? 'fault' : e.type === 'iceclaw' ? 'clack' : e.elite ? 'crash' : 'bruise',
        e.boss ? 0.65 : e.elite ? 0.38 : 0.22,
        e.boss ? 0.73 : 0.87,
      )
    }
    if (this.fallenBoss && g.time - this.fallenBoss.defeatedAt > this.fallenBoss.fallDuration)
      this.fallenBoss = null
    this.sparks = this.sparks.filter((h) => this.visualTime - h.at < 0.74)
    if (cinematic) {
      for (const e of this.enemies) if (e.hp && e.venom.stacks && e !== this.target) this.pulse(g, e)
    } else {
      this.clock += dt
      this.engaged = this.enemies.reduce((n, e) => n + Number(e.hp > 0 && e.aggro), 0)
      if (this.down) {
        const before = this.down
        this.down += dt
        if (before < 0.66 && this.down >= 0.66) this.send('cue', ['bruise', 0.42, 0.83])
        if (before < 1.035 && this.down >= 1.035) this.send('cue', ['bruise', 0.5, 0.69])
        if (before < 2.08 && this.down >= 2.08) this.send('cue', ['glint', 0.39, 0.73])
        if (this.down > 2.75) {
          this.down = 0
          this.life = vitality
          this.lastWound = -5
          this.travel(g, shrines[this.zone])
        }
      }
      this.eventsStep(dt)
      for (const e of this.enemies) this.ai(e, dt, g)
      const active = this.enemies.filter((e) => e.aggro && e.hp)
      for (const e of active)
        for (const b of active) {
          if (e.id <= b.id || e.rush || e.mode === 'wind' || b.mode === 'wind') continue
          const d = dist(e.x, e.z, b),
            r = (e.size + b.size) * 0.61
          if (d < r && d > 0.01 && !e.boss) {
            const k = (Math.min(0.5, dt * 4) * (r - d)) / d
            e.x += (e.x - b.x) * k
            e.z += (e.z - b.z) * k
          }
        }
      this.speed = this.engaged ? 5.8 : 7.9
      if (this.clock - this.lastFight > 6 && !this.engaged && this.life)
        this.life = Math.min(vitality, this.life + dt * 1250)
      for (const h of this.hazards) {
        if (!h.owner.hp) continue
        if (h.shot && !h.fired && this.clock >= h.launch) {
          h.fired = true
          this.sound(
            h.owner,
            h.owner.type === 'hydra' ? 'thorn' : h.owner.type === 'puffcap' ? 'dew' : 'air',
            0.24,
            1.12 + 0.09 * h.side,
          )
        }
        if (
          h.charge &&
          !h.done &&
          this.clock >= h.end - 0.37 &&
          !h.touched &&
          dist(this.x, this.z, h.owner) < h.r + 0.38
        ) {
          this.strike(g, h)
          h.touched = true
          h.contact = { time: this.clock, x: h.owner.x, z: h.owner.z }
          this.sound(h.owner, 'crash', 0.55, 0.78)
        }
        if (!h.done && this.clock >= h.end) {
          h.done = true
          if (!h.charge) this.strike(g, h)
          if (!h.touched && (!h.owner.boss || this.clock - (h.owner.thunder ?? -1) > 0.36)) {
            this.sound(
              h.shot ? h : h.owner,
              h.owner.boss ? 'fault' : impactSounds[h.owner.type] || 'crash',
              h.owner.boss ? 0.74 : 0.39,
              0.86,
            )
            h.owner.thunder = this.clock
          }
        }
      }
      this.hazards = this.hazards.filter((h) => h.owner.hp && this.clock - h.end < 1.27)
    }
    if (this.flight) {
      this.glide(g, dt)
      return
    }
    if (this.down) return
    if (this.locked && (!this.locked.hp || dist(this.x, this.z, this.locked) > 28)) this.locked = null
    if (!g.action || g.action.id === 'dash') {
      const e = this.locked || this.pick(20)
      if (e) this.anchor(g, e, e.x, e.z)
      else if (this.target || g.distance > 32) this.anchor(g, null, this.x, this.z - 5)
    } else if (this.target?.hp) this.anchor(g, this.target, this.target.x, this.target.z)
  }
}
