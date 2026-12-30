// An independent stance, not an action. Timers are on the simulation clock,
// so a paused fight or hit stop cannot steal the next cancel.
import { rushLimit, rushTime, rushChain, lunarMoves, impact } from './moves.js'
import { clamp, turn, smooth, lerp } from '../combat.js'

const { sin, cos, atan2, hypot, max, min, exp, PI } = Math

export function drawBlades(g) {
  const l = g.moon
  l.energy = 0
  l.fall = l.vy = 0
  l.rush = {
    at: g.time,
    until: g.time + rushTime,
    cuts: 0,
    last: -10,
    decay: Infinity,
    next: 0,
    step: 0,
    counter: 0,
    torn: -10,
    shedding: -10,
    beforeLoss: 0,
    forged: new Float64Array(rushLimit),
  }
  l.release = null
  g.chain = g.chainUntil = 0
}

export function tickRush(g) {
  const l = g.moon,
    r = l.rush
  if (l.release && g.time - l.release.at > impact + 1.65) l.release = null
  if (!r) return
  if (g.time >= r.until) {
    l.rush = null
    if (g.next?.key === 'r') g.next = null
    g.emit('cue', ['ln_tear', 0.32, 0.73])
    return
  }
  while (r.cuts && g.time >= r.decay) {
    r.shedding = r.decay
    r.beforeLoss = r.cuts
    r.cuts--
    r.decay += 0.42
  }
}

export function forgeCut(g, a, parry = false) {
  const r = g.moon.rush
  if (!r || a.id === 'moonfall' || g.time >= r.until) return
  const pass = a.id === 'bloodstep'
  const count = parry || pass ? 3 : a.id === 'pursuit' || a.id === 'dive' ? 2 : 1
  const before = r.cuts
  r.cuts = min(rushLimit, before + count)
  r.last = g.time
  r.decay = g.time + 1.3
  if (pass) r.counter = g.time + 0.77
  else r.step = g.time + 0.69
  for (let i = before; i < r.cuts; i++) r.forged[i] = g.time + 0.032 * (i - before)
  if (r.cuts === before) return
  if (r.cuts === rushLimit) g.emit('cue', ['ln_crown', 0.71])
  else g.emit('cue', ['ln_feather', 0.29, 0.76 + r.cuts * 0.046, r.cuts % 2 ? -0.42 : 0.42])
}

// Called only after the encounter has resolved dodges, parries and grace frames.
export function breakRush(g) {
  const r = g.moon.rush
  if (r) {
    r.shedding = g.time
    r.beforeLoss = r.cuts
    r.cuts = Math.floor(r.cuts / 2)
    r.torn = g.time
    r.step = r.counter = r.next = 0
    if (!r.cuts && g.next?.key === 'r') g.next = null
    if (g.moves[g.action?.id]?.rush) {
      g.emit('end', g.action)
      g.action = null
    }
  } else {
    const a = g.action
    if (a?.id !== 'moonfall' || a.t >= impact) return
    a.cuts = Math.floor(a.cuts / 2)
  }
  g.emit('cue', ['ln_tear', 0.69])
}

export function rushInput(g, key) {
  const r = g.moon.rush
  if (!r || g.time >= r.until) return null
  if (key === 'r') return 'moonfall'
  if (g.moon.flight) return null
  if (key === 'dash' && g.time < r.step) return 'bloodstep'
  if (key !== 'attack') return null
  if (g.time < r.counter) return 'riposte'
  return rushChain[g.time - r.last < 0.95 ? r.next : 0]
}

export function beginRushMove(g, a) {
  const l = g.moon,
    r = l.rush
  if (!r) return
  if (a.id === 'moonfall') {
    a.cuts = r.cuts
    a.at = g.time
    a.light = rushLevel(g)
    // A recast can interrupt the last blade in mid-flight.
    a.forged = r.forged
    a.lastCut = r.last
    // Capture the view once so the moon stays broadside even after
    // Bloodstep. The actual lane continues to use the attack bearing.
    a.bank = g.lookYaw ?? a.dir
    a.focus = clamp(g.distance, 1.68, 7.2)
    l.release = a
    l.rush = null
    // This bearing never homes in after the commitment. Side-stepping
    // opponents can leave the painted corridor even when locked.
    a.stride = min(2.4, max(0, g.distance - 1.5))
    g.chainUntil = 0
  } else if (a.id === 'bloodstep') {
    r.step = r.counter = 0
    a.vault = true
    a.originY = (g.field?.oy || 0) + (g.field?.elevation || 0) + g.loft
    a.stride = g.moveDir == null ? clamp(g.distance + 2.33, 4.4, 6.25) : 5.7
  } else if (lunarMoves[a.id].rush) {
    r.next = (rushChain.indexOf(a.id) + 1) % rushChain.length
    r.counter = 0
    // Start each pair with a planted foot even if the previous cut missed.
    a.follow = !(g.field?.enemies && !g.field.target)
  }
}

// Position is always resolved by the encounter, including the long pass.
// The next tick adds only that tick's displacement, never a catch-up teleport.
export function rushMotion(g, a, dt, before) {
  const { id, t, h } = a
  const m = lunarMoves[id]
  const step = (lo, hi) => smooth(lo, hi, t) - smooth(lo, hi, before)
  if (id === 'wake') {
    const stride = (g.moveDir == null ? 0 : 6.1) * dt
    g.x += sin(g.moveDir ?? a.dir) * stride
    g.z += cos(g.moveDir ?? a.dir) * stride
  } else if (id === 'bloodstep' || id === 'moonfall') {
    const pass = id === 'bloodstep'
    const stride = a.stride * (pass ? step(0.028, 0.25) : step(0.309, impact))
    g.x += sin(a.dir) * stride
    g.z += cos(a.dir) * stride
    if (pass) {
      g.loft = h + 0.58 * sin(PI * smooth(0.028, 0.294, t))
      if (t > 0.217 && (!g.field?.enemies || g.field.target)) {
        g.yaw = turn(g.yaw, atan2(-g.x, -g.z), 1 - exp(-dt * 24))
        return true
      }
    } else {
      g.loft = h * (1 - smooth(0.17, impact, t)) + 0.76 * sin(PI * smooth(0.045, impact, t))
    }
  } else if (m.rush) {
    const contact = m.hit[0]
    const drive = step(0.012, contact + 0.017)
    const d = g.distance
    const arc = step(0.012, m.cancel)
    if (a.follow && d > 0.01) {
      const yaw = atan2(g.x, g.z)
      const side = (g.steer || 0) * min(1.08, 2.45 / d)
      const angle = yaw + arc * side
      const back = max(0, -(g.drive || 0))
      const dist = max(1.39, d - a.reach * drive * (1 - back) + 1.53 * back * arc)
      g.x = sin(angle) * dist
      g.z = cos(angle) * dist
      a.dir = angle + PI
    } else {
      g.x += sin(a.dir) * drive * 2.12
      g.z += cos(a.dir) * drive * 2.12
    }
    const lift = id === 'reel' ? 0.92 : id === 'sunder' ? 0.34 : id === 'riposte' ? 0.42 : 0.065
    const high = (g.field?.target?.hover || 0) + (g.field?.target?.airY || 0)
    // Keep a finite chase against airborne targets. Two metres per strike
    // leaves a window for the target to bank away or the player to bail.
    const landing = min(h + (a.follow ? 2 : 0), max(0, high))
    g.loft =
      lerp(h, landing, smooth(0, id === 'sunder' ? 0.325 : m.cancel, t)) +
      lift * sin(PI * smooth(0.019, id === 'sunder' ? 0.316 : m.cancel, t)) ** 2
  } else return false
  if (g.loft < 1e-6) g.loft = 0
  g.yaw = turn(g.yaw, a.dir, 1 - exp(-dt * (id === 'riposte' ? 31 : 22)))
  return true
}

// The first tick that crosses frame 27 owns t = 0, including at low FPS.
// This also keeps the shader and the sound cue aligned during hit stop.
export function moonfallTime(a, now) {
  return a.struckAt == null ? min(-0.0001, now - a.at - impact) : now - a.struckAt
}

export function rushLevel(g) {
  const l = g.moon
  if (l.rush)
    return smooth(0, 0.28, g.time - l.rush.at) * (1 - smooth(0, 0.43, g.time - l.rush.until + 0.43))
  if (!l.release) return 0
  const elapsed = g.time - l.release.at
  return (
    lerp(l.release.light, 1, smooth(0, 0.19, elapsed)) *
    (1 - smooth(impact + 0.36, impact + 1.24, elapsed))
  )
}
