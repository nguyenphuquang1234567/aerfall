import { beginRushMove, drawBlades, forgeCut, rushInput, rushMotion, tickRush } from './rush.js'
import {
  ground,
  aerial,
  exchange,
  breaks,
  orbit,
  rushLimit,
  laneWidth,
  lunarMoves as moves,
} from './moves.js'
import { clamp, smooth, turn, lerp } from '../combat.js'

const { sin, cos, hypot, min, max, PI, atan2, exp, abs } = Math
export function moonState(energy = 100) {
  return {
    energy,
    swapped: 0,
    momentum: 0,
    engaged: -10,
    linked: -10,
    flight: 0,
    hang: 0,
    fall: 0,
    vy: 0,
    bank: 0,
    thrust: 0,
    speed: 0,
    land: -10,
    disc: null,
    bolts: [],
    serial: 0,
    rush: null,
    release: null,
    returning: -10,
  }
}
const px = (g) => g.x + (g.field?.ox || 0)
const pz = (g) => g.z + (g.field?.oz || 0)
const floor = (g, x, z) => g.field?.groundAt?.(x, z) ?? 0
const py = (g) => floor(g, px(g), pz(g)) + g.loft
const active = (g) => g.time - g.moon.engaged < 2.6
function build(g, value) {
  if (active(g)) g.moon.momentum = clamp(g.moon.momentum + value, 0, 100)
}
export function lunarLink(g, key) {
  const a = g.action
  if (!a || a.t >= moves[a.id].cancel) return true
  if (!key) return false
  if (a.id === 'moonfall') return key === 'dash' && a.t > 0.54
  if (a.id === 'bloodstep') return a.confirmed && a.t >= 0.274
  if (moves[a.id].rush) return key !== 'attack' && a.confirmed && a.t >= moves[a.id].hit[0] + 0.023
  if (a.id === 'wake') return key === 'dash'
  if (a.id === 'e')
    return (key !== 'attack' || !!g.moon.rush) && breaks.some((t) => a.t >= t && a.t < t + 0.103)
  if (a.id === 'q' && key === 'q') return a.t >= 0.255
  return key !== 'attack' && a.id !== 'dash' && a.t >= (moves[a.id].hit[0] ?? 0.207) + 0.044
}
export function lunarPress(g, key) {
  const l = g.moon
  const rush = rushInput(g, key)
  const finish = rush === 'moonfall'
  const recast = key === 'q' && l.disc && !l.disc.back && g.time - l.disc.at <= 4
  const dive = key === 'f' && l.flight > 0
  if (
    (g.cd[key] > 0 && !recast && !dive && !finish && g.action?.id !== key) ||
    (key === 'r' && !finish && l.energy < 100)
  ) {
    if (g.next?.key === key) g.next = null
    return
  }
  if (!lunarLink(g, key)) {
    const a = g.action
    if (a.id === 'moonfall' && a.t < 0.42) return
    const chain = key === 'attack' && (a.id === 'c' || a.id === 'relay' || a.id === 'd')
    const wait = chain && a.t >= moves[a.id].hit[0] - 0.06 ? (moves[a.id].cancel - a.t) / a.haste : 0
    g.next = { key, expires: g.time + max(0.34, wait + 0.05) }
    return
  }
  g.next = null
  if ((g.cd[key] > 0 && !recast && !dive && !finish) || (finish && !l.rush.cuts)) return
  const air = g.loft > 0.16
  const seq = air ? aerial : ground
  const index = g.time < g.chainUntil && g.airChain === air ? g.chain : 0
  const id =
    rush ??
    (key === 'attack'
      ? l.flight
        ? 'shot'
        : seq[index]
      : recast
        ? 'pursuit'
        : dive
          ? 'dive'
          : key === 'r'
            ? 'wake'
            : key)
  const m = moves[id]
  if (!m) return
  if (id !== 'pursuit' && id !== 'bloodstep') g.field?.aim(g, id, m)
  const view = g.lookYaw ?? g.yaw
  const bearing = atan2(-g.x, -g.z)
  const loose = g.field?.enemies && !g.field.target
  const dir =
    id === 'dash'
      ? (g.moveDir ?? g.yaw)
      : id === 'bloodstep'
        ? (g.moveDir ?? (loose ? view : bearing))
        : id === 'pursuit'
          ? atan2(l.disc.x - px(g), l.disc.z - pz(g))
          : id === 'q' && loose
            ? view
            : loose
              ? id === 'shot'
                ? view
                : (g.moveDir ?? view)
              : bearing
  if (m.cool) g.cd[key] = m.cool
  if (key === 'dash') for (const k of g.kits) k.dash = m.cool
  if (key === 'attack' && !l.flight && !rush) {
    g.chain = (index + 1) % seq.length
    g.airChain = air
    g.chainUntil = g.time + m.length + 0.46
  } else if (g.chainUntil > g.time) g.chainUntil = g.time + m.length + 0.36
  const skill = 'qefr'.includes(key)
  if (skill && l.last !== key && g.time - l.linked < 1.32) build(g, 10)
  if (skill) {
    l.last = key
    l.linked = g.time
  }
  if (id === 'wake') drawBlades(g)
  const a = (g.action = {
    id,
    lunar: true,
    t: 0,
    dir,
    from: g.yaw,
    x: g.x,
    z: g.z,
    wx: px(g),
    wz: pz(g),
    h: g.loft,
    haste: (!rush && key === 'attack') || id === 'e' ? 1 + 0.00145 * l.momentum : 1,
    ride: !!l.flight,
    air,
    swapFrom: l.swapped,
    vertical: !!g.climb,
    pitch: g.climb ? g.climb * 1.21 : (g.aimPitch ?? 0),
    side: g.steer < 0 ? -1 : 1,
    confirmed: 0,
    serial: ++l.serial,
    reach: min(m.chase || 0, max(0, g.distance - 1.41)),
    vault: air,
  })
  if (id === 'pursuit') {
    a.disc = l.disc
    a.disc.back = false
    l.disc = null
  } else if (id !== 'dash' && l.disc) {
    a.recall = l.disc
    l.disc = null
    g.emit('cue', ['ln_return', 0.36, 1.76])
  }
  if (id !== 'shot' && id !== 'dash') l.flight = 0
  if (id === 'f') {
    l.flight = 5
    l.vy = 0
  }
  beginRushMove(g, a)
  if (id === 'shot') a.hand = (l.shots = (l.shots || 0) + 1) % 2 ? 1 : -1
  if (id === 'dive' || id === 'wake' || id === 'moonfall' || id === 'pursuit') {
    g.vx = g.vz = 0
    l.vy = 0
  }
  g.emit('start', a)
}
// World-space tests survive a moving boss, player-camera rebasing and retargets.
// Each off-hand sweep has a separate ledger, so a victim cannot take damage every tick.
function contact(g, a, i, shape) {
  const f = g.field,
    l = g.moon,
    m = moves[a.id]
  let count = 0
  const tests = f?.enemies ?? [null]
  for (const e of tests) {
    if (e ? !e.hp : g.restore || (f && !f.canHit(g, m))) continue
    if (shape.seen?.has(e)) continue
    const x = e?.x ?? f?.ox ?? 0,
      z = e?.z ?? f?.oz ?? 0,
      size = e?.size ?? 2
    const base = floor(g, x, z) + (e?.hover || 0) + (e?.airY || 0)
    const radius = e?.boss ? 1.86 : e?.elite ? 1.06 : 0.51
    const dx = x - shape.x,
      dz = z - shape.z
    let y = shape.y
    if (shape.path) {
      const sx = shape.toX - shape.x,
        sz = shape.toZ - shape.z,
        sy = shape.toY - y
      const u = clamp(
        (dx * sx + dz * sz + (base + size * 0.5 - y) * sy) / max(0.00001, sx * sx + sz * sz + sy * sy),
      )
      if (hypot(dx - sx * u, dz - sz * u) > radius + shape.r) continue
      y += sy * u
    } else if (shape.forward) {
      const along = dx * sin(a.dir) + dz * cos(a.dir)
      if (
        along < -radius ||
        along > shape.forward + radius ||
        abs(dx * cos(a.dir) - dz * sin(a.dir)) > shape.r + radius
      )
        continue
    } else if (hypot(dx, dz) > shape.r + radius) continue
    if (y < base - shape.vertical || y > base + size + shape.vertical) continue
    if (f?.clearStrike && (!shape.path || shape.thrown) && !f.clearStrike(e)) continue
    const big = a.id === 'moonfall',
      rapid = (a.id === 'e' || m.rush) && i < m.hit.length - 1
    const power = Math.round(
      (big ? m.power + 490 * a.cuts + (a.cuts === rushLimit ? 1850 : 0) : m.power) *
        (m.mult?.[i] ?? 1) *
        (1 + 0.001 * l.momentum) *
        (1 + 0.015 * min(g.hits, 12)) *
        (count ? 0.77 : 1),
    )
    const dealt = e ? f.injure(g, e, power, big ? 3400 : 0) : (g.damage(power, a, i) ?? power)
    if (!dealt) continue
    shape.seen?.add(e)
    if (e?.hp) {
      const force = big
        ? 6.3
        : a.id === 'dive'
          ? 3.4
          : a.id === 'rise' || a.id === 'pursuit'
            ? 2.2
            : a.id === 'e' && i === 4
              ? 1.7
              : 0
      if (force && !e.boss && !e.guard) {
        const scale = e.elite ? 0.32 : 1
        e.recoilX = sin(a.dir) * force * scale
        e.recoilZ = cos(a.dir) * force * scale
        e.stagger = max(e.stagger || 0, f.clock + (0.14 + force * 0.095) * scale)
      }
    }
    if (!count++) {
      if (big) a.contact = clamp(dx * sin(a.dir) + dz * cos(a.dir), 0, m.reach)
      l.engaged = g.time
      // One feather award per marker, including multi-target/projectile hits.
      if (!(a.confirmed & (1 << i))) forgeCut(g, a)
      if (!l.rush && !big) {
        l.energy = min(
          100,
          l.energy + (a.id === 'e' ? 5 : a.id === 'pursuit' || a.id === 'dive' ? 14 : 7),
        )
        build(g, (a.air || g.loft > 0.25 ? 6 : 3) + (a.id === 'pursuit' || a.id === 'e' ? 4 : 0))
      }
      a.confirmed |= 1 << i
      g.stop = max(g.stop, big ? 0.079 : m.rush ? 0.016 : rapid ? 0.01 : shape.path ? 0.009 : 0.032)
      g.emit('hit', {
        a,
        i,
        power: dealt,
        big,
        rapid,
        point: { x, y: clamp(y, base + 0.21, base + size * 0.9), z },
      })
    } else g.emit('splash', { e, value: dealt })
  }
  if (!count && (!shape.path || a.id === 'bloodstep')) g.emit('miss', a)
  return count
}
function release(g, a, disc) {
  const f = g.field
  const target = f?.target
  const tx = target?.x ?? f?.ox ?? 0,
    tz = target?.z ?? f?.oz ?? 0
  const bearing = atan2(tx - px(g), tz - pz(g))
  const dist = hypot(tx - px(g), tz - pz(g))
  let pitch = a.pitch
  // At full strafe the board moves two metres during the wind-up.
  if ((!disc || !a.vertical) && (!f?.enemies || target)) a.dir = bearing
  const y = py(g) + 1.16
  if ((!disc || !a.vertical) && (!f?.enemies || target)) {
    pitch = atan2(
      floor(g, tx, tz) + (target?.hover || 0) + (target?.airY || 0) + (target?.size ?? 2) * 0.51 - y,
      dist,
    )
  }
  const speed = disc ? 32 : 47
  const p = {
    a,
    at: g.time,
    x: px(g),
    z: pz(g),
    y,
    vx: sin(a.dir) * cos(pitch) * speed,
    vz: cos(a.dir) * cos(pitch) * speed,
    vy: sin(pitch) * speed,
    seen: new Set(),
    back: 0,
  }
  if (disc) g.moon.disc = p
  else g.moon.bolts.push(p)
}
function fly(g, p, dt, disc) {
  const l = g.moon,
    t = g.time - p.at
  const shape = {
    x: p.x,
    z: p.z,
    y: p.y,
    r: disc ? 0.71 : 0.29,
    vertical: disc ? 0.76 : 0.38,
    seen: p.seen,
    path: true,
  }
  if (disc && t >= 4 && !p.back) {
    p.back = g.time
    p.seen.clear()
    g.emit('cue', ['ln_return', 0.66, 0.92])
  }
  if (p.back) {
    const u = smooth(0, 0.44, g.time - p.back),
      w = (u - (p.u || 0)) / max(0.0001, 1 - (p.u || 0))
    p.u = u
    p.x = lerp(p.x, px(g), w)
    p.z = lerp(p.z, pz(g), w)
    p.y = lerp(p.y, py(g) + 1.15, w)
  } else if (!p.blocked) {
    const k = disc ? 1.56 : 0,
      drag = exp(-dt * k),
      step = k ? (1 - drag) / k : dt
    const x = p.x + p.vx * step,
      z = p.z + p.vz * step
    p.y += p.vy * step
    p.vx *= drag
    p.vz *= drag
    p.vy = p.vy * drag - (disc ? dt * 1.9 * exp(-3 * t) : 0)
    const f = g.field
    if (f?.sweep) p.blocked = f.sweep(p, x, z, shape.y)
    else if (f?.moveSolid) p.blocked = f.moveSolid(p, x, z, 0.17, false, p.y - 0.42)
    else {
      p.x = x
      p.z = z
    }
    if (!f?.enemies) {
      const d = hypot(p.x, p.z),
        limit = f ? 13.22 : 10.65
      if (d > limit) {
        p.x *= limit / d
        p.z *= limit / d
        p.blocked = true
      }
    }
    const minY = floor(g, p.x, p.z) + 0.55
    if (p.y < minY) {
      p.y = minY
      p.blocked = true
    }
  }
  shape.toX = p.x
  shape.toY = p.y
  shape.toZ = p.z
  contact(g, p.a, p.back ? 1 : 0, shape)
  if (p.u >= 1) {
    build(g, 8)
    l.returning = g.time
    g.emit('cue', ['ln_latch', 0.67, 1.06])
    return false
  }
  return disc || (!p.blocked && t < 0.61 && !p.seen.size)
}
function slide(g, dir, step) {
  g.x += sin(dir) * step
  g.z += cos(dir) * step
}
const rollLift = (t) => 1.14 * sin(PI * smooth(0, 0.469, t))
// Measure the flight path without the rider's rotation over the board.
export function flightHeight(g) {
  const a = g.action
  return g.loft - (a?.ride && a.id === 'dash' ? rollLift(a.t) : 0)
}
function waltz(g, dt, dx, dz, a) {
  const l = g.moon,
    roll = a?.id === 'dash',
    rise = a?.id === 'f',
    m = 1 + 0.0016 * l.momentum
  const k = 1 - exp(-dt * 5.6),
    v = 15 * m
  const oldX = g.vx,
    oldZ = g.vz
  g.vx = lerp(g.vx, dx * v, k)
  g.vz = lerp(g.vz, dz * v, k)
  l.vy = lerp(l.vy, (g.climb || 0) * 9, k)
  g.x += g.vx * dt
  g.z += g.vz * dt
  g.loft = clamp(g.loft + l.vy * dt, 0.44, 17)
  if (rise)
    g.loft =
      lerp(a.h, max(1.53, a.h + 0.56), smooth(0.075, 0.474, a.t)) +
      0.38 * sin(PI * smooth(0.08, 0.49, a.t))
  const aim = a?.id === 'shot' ? a.dir : (g.moveDir ?? g.yaw)
  g.yaw = turn(g.yaw, aim, 1 - exp(-dt * 9))
  l.bank = lerp(
    l.bank,
    clamp(((g.vx - oldX) * cos(g.yaw) - (g.vz - oldZ) * sin(g.yaw)) / max(0.001, dt * 57), -1, 1),
    k,
  )
  l.thrust = lerp(l.thrust, hypot(g.vx, g.vz) / v, k)
  if (roll) g.loft += rollLift(a.t) - rollLift(a.t - dt)
}
function motion(g, a, dt, before) {
  const t = a.t,
    id = a.id,
    m = moves[id],
    l = g.moon
  const step = (lo, hi) => smooth(lo, hi, t) - smooth(lo, hi, before)
  if (rushMotion(g, a, dt, before)) return
  if (id === 'dash') slide(g, a.dir, (a.ride ? 5.2 : 3.42) * step(0.019, 0.386))
  if (l.flight) return
  if (id === 'pursuit') {
    const p = a.disc,
      u = smooth(0.034, 0.427, t)
    g.x += (p.x - a.wx) * step(0.034, 0.427)
    g.z += (p.z - a.wz) * step(0.034, 0.427)
    g.loft = lerp(a.h, max(0, p.y - floor(g, p.x, p.z) - 1.02), u) + 0.62 * sin(PI * u)
    if (t > 0.43) a.dir = turn(a.dir, atan2(-g.x, -g.z), 1 - exp(-13 * dt))
    if (before < 0.42 && t >= 0.42) build(g, 12)
  } else if (id === 'e') {
    const f = g.field
    if (f?.enemies && ((f.locked && f.locked !== f.target) || !f.target?.hp)) f.aim(g, id, m)
    a.sweep = 0
    for (let i = 0; i < breaks.length; i++) {
      // Settle on the flank while the blade hooks back. Plant for the latch,
      // then drive the closed edge through the last contact.
      const start = i === 4 ? orbit.drive : i ? breaks[i - 1] + 0.02 : 0.046
      const k = step(start, breaks[i] + 0.042)
      if (!k) continue
      // The blades now cover the orbit. Credit Momentum for the former
      // 1.48 m orbit through 1.63 radians, including manual steering.
      const manual = abs(g.steer || 0) > 0.16
      const steer = manual ? g.steer : orbit.steer[i]
      a.sweep += 1.48 * 1.63 * (manual ? abs(steer) : 0.86) * k
      if (f?.enemies && !f.target) {
        a.dir = turn(a.dir, g.moveDir ?? a.dir, 1 - exp(-dt * 15))
        slide(g, a.dir, k * (i % 2 ? 0.48 : 2.45))
      } else {
        const yaw = atan2(g.x, g.z),
          dist = g.distance
        // Sample the reach once per pass. Recomputing it every frame would
        // brake abruptly at the target and make the arc depend on the refresh rate.
        if (a.pass !== i || a.victim !== f?.target) {
          a.pass = i
          a.victim = f?.target
          a.advance = min(i ? 4.3 : 7.5, max(0, dist - 1.48))
          a.arc = min(i === 4 ? 0.59 : 0.91, 3.3 / max(dist, 1))
        }
        const angle = yaw + steer * k * a.arc
        const r =
          max(1.42, dist - min(a.advance * k, max(0, dist - 1.48))) + k * 0.57 * max(0, -(g.drive || 0))
        g.x = r * sin(angle)
        g.z = r * cos(angle)
        a.dir = angle + PI
      }
    }
    const fly = a.air ? max(1.06, min(a.h, 2.1)) : 0
    g.loft =
      lerp(a.h, fly, smooth(0, 0.43, t)) -
      (a.air ? (fly - 0.68) * smooth(1.2, breaks[4], t) : 0) +
      (a.air ? 0.43 : 0.24) * sin(PI * smooth(0.07, 1.55, t)) ** 2
  } else if (id === 'dive') {
    slide(g, a.dir, a.reach * step(0.08, 0.57))
    g.loft = (a.h + 0.75 * smooth(0, 0.14, t)) * (1 - smooth(0.15, 0.56, t))
  } else if (id === 'rise') {
    slide(g, a.dir, a.reach * step(0.083, 0.34))
    g.loft = 0.82 * smooth(0.217, 0.54, t) + 0.16 * sin(PI * smooth(0.22, 0.721, t))
  } else if (ground.includes(id) || aerial.includes(id)) {
    slide(g, a.dir, a.reach * step(0.049, m.hit[0] + 0.024))
    if (a.air) {
      const goal = min(a.h, 0.82 + (g.field?.target?.airY || 0) + (g.field?.target?.hover || 0))
      g.loft =
        lerp(a.h, goal, smooth(0.012, 0.284, t)) +
        (id === 'helix' ? 0.2 : 0.09) * sin(PI * smooth(0, m.cancel, t))
    }
  }
  g.yaw = turn(g.yaw, a.dir, 1 - exp(-dt * (id === 'e' ? 26 : 21)))
}
export function lunarTick(g, dt, dx, dz) {
  const f = g.field,
    l = g.moon,
    a = g.action,
    ox = px(g),
    oz = pz(g),
    oh = g.loft,
    m = a && moves[a.id],
    prev = a?.t || 0
  if (f?.down || f?.flight) {
    g.gait.advance(0, dt, false, g.emit)
    return
  }
  tickRush(g)
  if (a) a.t += dt * a.haste
  if (l.flight > 0) {
    waltz(g, dt, dx, dz, a)
    l.flight = max(0, l.flight - dt)
    if (!l.flight) {
      l.hang = 0.08
      l.fall = min(l.vy, 0)
    }
  } else if (!a) {
    const moving = g.moveDir != null,
      k = 1 - exp(-dt * (moving ? 14 : 19))
    const v = (f?.speed ?? 6.1) * (1 + 0.00165 * l.momentum)
    g.vx = lerp(g.vx, dx * v, k)
    g.vz = lerp(g.vz, dz * v, k)
    g.x += g.vx * dt
    g.z += g.vz * dt
    if (moving) g.yaw = turn(g.yaw, g.moveDir, 1 - exp(-dt * 17))
    if (g.loft > 0 && (l.hang -= dt) <= 0) {
      l.fall -= dt * 24
      g.loft = max(0, g.loft + l.fall * dt)
      if (!g.loft) {
        l.land = g.time
        g.emit('cue', ['ln_carve', 0.29, 0.76])
        l.fall = 0
      }
    }
  } else {
    g.vx = g.vz = 0
    l.fall = 0
  }
  if (a) motion(g, a, dt, prev)
  if (f) f.resolve(g)
  else {
    const r = g.distance,
      limit = clamp(r, a?.vault || g.loft > 1.9 ? 0 : 1.29, 10.9) / max(0.0001, r)
    g.x *= limit
    g.z *= limit
  }
  const distance = hypot(px(g) - ox, pz(g) - oz, g.loft - oh)
  l.speed = lerp(l.speed, distance / max(1e-6, dt), 1 - exp(-dt * 12))
  if (a?.id !== 'moonfall') {
    if (!active(g) || (!a && distance < 0.01)) l.momentum = max(0, l.momentum - dt * (active(g) ? 6 : 14))
    else if (g.moveDir != null || a) {
      // Dropping to meet the target on E's last hit earns no extra Momentum.
      const travel = a?.id === 'e' ? max(a.sweep, hypot(px(g) - ox, pz(g) - oz)) : distance
      build(g, min(travel, dt * 16) * 1.23)
    }
  }
  g.gait.advance(a || g.loft ? 0 : distance, dt, !a && !g.loft && g.moveDir != null, g.emit)
  if (a) {
    for (const [at, ...cue] of m.cues) if ((prev < at || prev === 0) && a.t >= at) g.emit('cue', cue)
    if (a.id === 'q' && prev < 0.232 && a.t >= 0.232) release(g, a, true)
    if ((a.id === 'c' || a.id === 'relay') && prev < exchange.swap && a.t >= exchange.swap)
      l.swapped = 1 - a.swapFrom
    if (a.id === 'shot' && prev < 0.131 && a.t >= 0.131) release(g, a, false)
    if (a.recall && prev < 0.14 && a.t >= 0.14) build(g, 5)
    m.hit.forEach((at, i) => {
      if (prev >= at || a.t < at) return
      if (a.id === 'moonfall') {
        a.struckAt = g.time
        a.base = floor(g, a.wx, a.wz)
        a.width = laneWidth(a.cuts)
        const drop = Math.min(3, a.h / 2)
        const hit = contact(g, a, i, {
          x: a.wx,
          z: a.wz,
          y: a.base + 1.27 + drop,
          forward: m.reach,
          r: a.width,
          vertical: 2.15 + drop,
        })
        g.emit('cue', [
          hit ? 'ln_thunder' : 'ln_tear',
          hit ? 0.77 + 0.022 * a.cuts : 0.49,
          hit ? 1.08 - 0.018 * a.cuts : 0.7,
        ])
        if (hit) g.emit('rupture', a)
      } else if (a.id === 'bloodstep') {
        contact(g, a, i, {
          x: a.wx,
          z: a.wz,
          y: a.originY + 1.05,
          path: true,
          thrown: true,
          toX: px(g),
          toZ: pz(g),
          toY: py(g) + 1.05,
          r: 0.9,
          vertical: 0.83,
        })
      } else if (m.rush) {
        contact(g, a, i, {
          x: px(g),
          z: pz(g),
          y: py(g) + 1.02,
          forward: m.reach,
          r: 1.21,
          vertical: 1.16,
        })
      } else if (a.id === 'c' || a.id === 'relay') {
        const d = min(m.reach - 0.31, g.distance)
        contact(g, a, i, {
          x: px(g),
          z: pz(g),
          y: py(g) + 1.04,
          path: true,
          toX: px(g) + sin(a.dir) * d,
          toZ: pz(g) + cos(a.dir) * d,
          toY: py(g) + 1.04 - 0.65 * g.loft,
          r: 0.98,
          vertical: 1.14,
          thrown: true,
        })
      } else
        contact(g, a, i, {
          x: px(g),
          z: pz(g),
          y: py(g) + 0.83,
          r: m.reach - 0.46,
          vertical: a.air || a.id === 'f' ? 2.02 : 1.17,
        })
    })
    if (a.t >= m.length) {
      g.action = null
      l.hang = 0.22
      g.emit('end', a)
      if (g.pendingSwap) g.switchKit()
    }
  }
  if (l.disc && !fly(g, l.disc, dt, true)) l.disc = null
  for (let i = l.bolts.length - 1; i >= 0; i--) if (!fly(g, l.bolts[i], dt, false)) l.bolts.splice(i, 1)
}
