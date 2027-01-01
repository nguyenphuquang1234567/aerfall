import { fractureFrame, s, tideFrame, volley } from './moves.js'
const { sin, cos, min, max } = Math
// Image displacement in fractions of frame height (+right, +down),
// roll in radians, change in vertical FOV, time to settle in seconds.
// Index by confirmed hit, including an early E recall.
const jolt = {
  a: [[-0.023, -0.017, 0.008, -0.82, 0.148]],
  r: [
    [-0.014, 0.026, -0.007, -2.42, 0.182], // reflections fold
    [0.029, 0.076, -0.021, -3.28, 0.249], // vertical cut
    [-0.057, -0.017, 0.018, 2.97, 0.237], // low return
  ],
  b: [
    [0.019, 0.012, -0.006, -0.58, 0.122],
    [0.03, -0.014, 0.01, -1.06, 0.17],
  ],
  c: [
    [0.01, 0.004, -0.002, -0.21, 0.079],
    [-0.012, 0.005, 0.003, -0.28, 0.084],
    [0.012, 0.044, -0.012, 1.62, 0.213],
  ],
  q: [
    [0.017, 0.004, -0.005, -0.46, 0.102], // left mirror
    [-0.021, 0.006, 0.006, -0.58, 0.117], // right mirror
    [-0.044, 0.022, -0.016, -1.79, 0.201], // diagonal cut
  ],
  e: [
    [0.018, -0.046, -0.009, -1.61, 0.164], // lift
    [0.025, 0.028, 0.009, -1.18, 0.122], // reversal
    [0.031, -0.029, -0.011, -1.63, 0.147], // turn
    [0.013, 0.017, -0.003, 0.45, 0.078],
    [0, 0.022, 0, 0.65, 0.081],
    [-0.018, 0.023, 0.004, 0.85, 0.091],
  ],
}

// The launch is part of the cast. It must work before any hit, even in
// empty space. Evaluate on the pose clock so scrubbing never adds a kick.
export function glassLift(camera, f) {
  if (f < 30 || f >= 69) return
  // A brief toe-off, then a harder pull back into the wide shot.
  // Let the picture settle before the close-up and the wings.
  const toe = f < 43
  const d = f - (toe ? 34 : 43)
  const gain = toe ? 0.48 : 1
  const fade = s(-4, 0, d) * (1 - s(5, toe ? 9 : 26, d))
  const impulse = gain * fade * Math.exp(-0.18 * max(0, d))
  const scale = 2 * Math.tan((camera.fov * Math.PI) / 360) * impulse
  camera.rotateX(scale * (-0.046 * cos(1.21 * d) + 0.012 * sin(1.83 * d)))
  camera.rotateY(scale * (0.014 * sin(1.52 * d - 0.68) + 0.006 * sin(0.73 * d)))
  camera.fov += impulse * (4.8 * cos(0.73 * d) + 0.89 * sin(1.61 * d))
}

// The pressure of each passing blade and the heavier impact on the
// enemy are separate. Use the same clock as the flying reflections so
// the next launch never erases the previous blade's backswing.
export function glassVolley(camera, f) {
  if (f < 120 || f >= 179) return
  let x = 0,
    y = 0
  for (let i = 0; i < volley.length; i++) {
    const shot = volley[i]
    const d = f - shot.at
    if (d <= -5 || d >= 9) continue
    const power = shot.damage ? 1.19 : 0.82 + 0.12 * (i % 3)
    const rise = s(-5, -1, d)
    const pulse = power * rise * Math.exp(-0.37 * max(0, d)) * (1 - s(4, 9, d))
    const slope = shot.lane < 2 ? 1.21 : shot.lane < 4 ? 0.93 : 0.62
    x -= shot.side * pulse * (0.0028 * cos(1.23 * d) + 0.0009 * sin(1.78 * d))
    y += slope * pulse * (0.0026 * cos(1.55 * d) - 0.0013 * sin(0.98 * d))
  }
  const span = 2 * Math.tan((camera.fov * Math.PI) / 360)
  camera.rotateX(y * span)
  camera.rotateY(x * span)
}

// Recoil is evaluated in view space, after framing and terrain clearance.
// Do not feed it back into the orbit. Age is render time, even on hitstop.
export function glassRecoil(camera, action, i, age) {
  if (age >= 0.32 || !(action.confirmed & (1 << i))) return
  const amplitude = Math.tan((camera.fov * Math.PI) / 360) * 2
  if (action.id === 'f' && i >= 4 && i < 8) {
    const direction = i % 2 ? 1 : -1
    const hit = (i === 7 ? 1.4 : 1) * Math.exp(-age * 26) * (1 - s(0.089, 0.15, age))
    camera.rotateX(amplitude * 0.0037 * hit * cos(94 * age))
    camera.rotateY(amplitude * direction * 0.0021 * hit * cos(79 * age))
    camera.fov -= 0.19 * hit * cos(64 * age)
    return
  }
  if (action.id === 'e' && i === 6) {
    // Punch into the planted sword. Pull back as the glass rises at
    // the end of the hold. No orbit change, even on an early recall.
    const fall = Math.exp(-age * 34) * (1 - s(0.046, 0.09, age))
    const t = age - action.move.stop[i]
    const rise = s(-0.048, 0, t) * Math.exp(-Math.max(0, t) * 15) * (1 - s(0.11, 0.19, t))
    camera.rotateX(amplitude * (0.091 * fall * cos(71 * age) - 0.064 * rise * cos(66 * t)))
    camera.rotateY(amplitude * (0.021 * fall - 0.017 * rise * cos(83 * t)))
    camera.rotateZ(-0.011 * fall + 0.009 * rise * cos(49 * t))
    camera.fov += -5.4 * fall + 5.8 * rise * cos(29 * t)
    return
  }
  if (action.id === 'f' && i >= 8) {
    // A short punch into the ground. The second blow travels back up
    // the blade in two stages, with the wider kick as the sky opens.
    const pin = i === 8
    const u = age / (pin ? 0.205 : 0.305)
    if (u >= 1) return
    const fade = Math.exp(-4.15 * u) * (1 - s(0.64, 1, u))
    const beat = age * (pin ? 88 : 86)
    const t = age - 0.068
    const surge = pin ? 0 : s(-0.027, 0.002, t) * Math.exp(-max(0, t) * 13) * (1 - s(0.127, 0.232, t))
    const x = (pin ? -0.0036 : 0.0048) * fade * cos(beat * 0.77) - 0.0057 * surge * cos(68 * t)
    const y = (pin ? 0.012 : 0.014) * fade * cos(beat) - 0.013 * surge * cos(61 * t)
    camera.rotateX(amplitude * y)
    camera.rotateY(amplitude * x)
    camera.fov += (pin ? -0.57 : -0.76) * fade * cos(beat * 0.66) + 0.67 * surge * cos(43 * t)
    return
  }
  const stroke = jolt[action.id]?.[i]
  if (stroke) {
    const [x, y, bank, zoom, duration] = stroke
    if (age >= duration) return
    // A single strike, a shorter backswing, then settle. The suspended
    // swords must each come to rest before the next one reaches ground.
    const u = age / duration
    const fade = Math.exp(-3.52 * u) * (1 - s(0.58, 1, u))
    const phase = u * (duration > 0.18 ? 14.8 : 10.1)
    camera.rotateX(amplitude * y * fade * cos(phase))
    camera.rotateY(amplitude * x * fade * cos(phase * 0.91))
    camera.rotateZ(bank * fade * cos(phase * 0.83))
    camera.fov += zoom * fade * cos(phase * 0.69)
    if (action.id === 'r' && i === 1) {
      // The vertical cut lands in ink. The displaced water recoils up
      // the frame as colour returns, after the blade has sunk in.
      const t = age - action.move.stop[1]
      const surge = s(-0.029, 0.015, t) * (1 - s(0.093, 0.176, t)) * Math.exp(-max(t, 0) * 13)
      camera.rotateX(-amplitude * 0.063 * surge * cos(58 * t - 0.52))
      camera.rotateY(-amplitude * 0.026 * surge * cos(71 * t - 0.91))
      camera.rotateZ(0.017 * surge * cos(47 * t))
      camera.fov -= 3.64 * surge * cos(38 * t - 0.27)
    }
    return
  }
  const direction = i % 2 ? -1 : 1
  const force = action.move.kick?.[i] ?? direction * (i === action.move.hit.length - 1 ? 0.19 : 0.095)
  const power = Math.abs(force)
  const heavy = s(0.3, 0.86, power)
  const beat = age * (86 - 24 * heavy)
  const envelope = Math.exp(-age * (22 - 10 * heavy)) * (1 - s(0.22, 0.32, age))
  const vertical = cos(beat) + 0.18 * sin(1.81 * beat)
  const horizontal = cos(beat * 0.81 + 0.41) - 0.25 * sin(beat * 1.66)
  const swing = envelope * force
  camera.rotateX(amplitude * (0.017 + 0.033 * heavy) * Math.abs(swing) * vertical)
  camera.rotateY(amplitude * (0.032 - 0.019 * heavy) * swing * horizontal)
  camera.rotateZ(swing * 0.017 * cos(beat * 0.88))
  camera.fov += Math.abs(swing) * (0.35 + 0.58 * heavy) * cos(beat * 0.7)
}
// Keep world yaw during turns. Only the held ultimate cuts to the reverse.
export function glassShot(g, aspect, anchor, eye, look, fov, reduced, yaw, pitch, weight, kick, rig) {
  const a = g.action,
    id = a?.id,
    f = 60 * (a?.t ?? 0)
  const narrow = aspect < 1.12,
    still = g.bare || reduced
  let d = eye.distanceTo(look) + max(0, g.distance - 2.9) * 0.49,
    h = 1.07,
    k = 0.47,
    tilt = pitch
  const lift =
    id === 'e'
      ? s(6, 28, f) - s(93, 114, f)
      : id === 'c'
        ? s(5, 19, f) - s(27, 42, f)
        : id === 'f'
          ? s(20, 36, f) - s(42, 56, f)
          : id === 'b'
            ? s(10, 21, f) - s(24, 34, f)
            : 0
  if (id === 'e') {
    const high = s(50, 73, f) - s(94, 110, f)
    // Frame the outside plant between the two jumps without panning down
    // and back up over the seven frames of the actual turn.
    h += 0.78 * lift + 1.02 * high
    d += 1.19 * lift + 0.76 * high
    tilt += 0.081 * lift
    fov += 3.1 * lift
    if (reduced && !g.bare) {
      // One continuous pullback for the entire descent, no hit impulse.
      const wide = s(81, 105, f) - s(110, 129, f)
      d += 1.86 * wide
      h -= 0.49 * wide
      k -= 0.17 * wide
    } else if (!still && f >= 90) {
      const impact = fractureFrame(a, g.stop)
      const follow = (s(-13, 0, impact) - s(17, 32, impact)) * (1 - s(5, 8, g.distance))
      const reveal = s(0, 7, impact) * follow
      const plunge = (s(-7, -0.6, impact) - s(0.6, 5.5, impact)) * follow * s(4.7, 6.6, d)
      // Follow the falling mirror with the eye, then make space for its
      // near point. Stay on the player's bearing through both jumps.
      tilt += (0.16 - tilt) * follow - 0.058 * plunge
      h += (0.94 - h) * follow + 0.2 * reveal
      k -= 0.21 * follow
      d += 0.2 * follow + 1.29 * reveal - 1.17 * plunge
      fov += (44.5 - fov) * follow + 2.6 * reveal
    }
  } else if (id === 'f') {
    const sweep = s(65, 81, f) - s(95, 110, f)
    const fan = s(106, 133, f) - s(179, 198, f)
    const liftOff = s(-0.5, 8.2, fractureFrame(a, g.stop))
    const release = liftOff - s(250, 270, f)
    h += 0.39 * lift + 0.22 * sweep + 0.98 * fan + 0.45 * release
    d += 0.57 * lift + 0.73 * sweep + 1.16 * fan + 0.78 * release
    k -= 0.08 * fan
    if (!still) {
      const pin = s(174, 194, f) - liftOff
      const close = s(147, 196, f) - s(244, 270, f)
      const draw = s(202, 223, f) - s(225, 235, f)
      const near = min(1, aspect / 1.48) * (1 - s(5.4, 8.8, g.distance))
      // Descend with the sword. Lift the sightline off the paving
      // just as the reflection tears upwards.
      tilt += -0.073 * sweep + 0.04 * fan
      // Ease sideways during the vault to keep the hilt clear of the
      // leading shoulder. Preserve the player's view on wider orbits.
      const bearing = yaw - a.dir - 0.82
      const truck = near * (s(150, 194, f) - s(240, 270, f))
      yaw += 0.47 * truck * (1 - s(0.26, 0.98, Math.abs(sin(bearing))))
      tilt += (0.245 - pitch) * pin + (-0.104 - pitch) * release
      h += 0.073 * release - 0.253 * pin
      k += 0.018 * close
      d -= near * (0.35 * close + 0.09 * draw + 0.28 * release)
      fov += 1.6 * fan - 1.66 * draw + 2.5 * release
    }
  } else if (id === 'r') {
    const raise = s(28, 64, f) - s(190, 219, f)
    // Stay wide through the second splash. The view settles on
    // the same heading and at the usual distance when control returns.
    const spread = s(12, 54, f) - (g.bare ? s(252, 308, f) : s(272, 312, f))
    d += spread * (still ? 3.87 : 2.14)
    h += 1.77 * raise + 0.34 * spread
    if (reduced && !g.bare) {
      // Make room above the spray without changing the player's bearing.
      const water = s(168, 214, f) - s(274, 311, f)
      d += 1.19 * water
      h += 0.58 * water
      k -= 0.19 * water
    }
    if (!still && f >= 12 && f < 201) {
      const face = rig.face,
        view = a.dir
      let az,
        dist,
        level,
        pan = 0
      if (f < 43) {
        const u = s(12, 43, f)
        az = view - 0.14 + 0.21 * u
        dist = 1.66 + 0.26 * u
        level = 0.02 - 0.36 * u
        look.copy(rig.gem).lerp(face, 0.54 + 0.08 * u)
        fov = 34 + 6 * u
      } else if (f < 70) {
        const u = s(43, 70, f)
        az = view + 0.38 - 0.23 * u
        dist = 4.21 - 1.02 * u
        level = -1.04
        look.copy(face)
        look.y -= 0.49
        fov = 42
      } else if (f < 116) {
        const u = s(70, 116, f)
        // Keep the extended sword hand and the eyes in the push-in.
        az = view - 0.41 + 0.22 * u
        dist = 1.96 - 0.43 * u
        level = -0.58 + 0.37 * u
        look.copy(face).lerp(rig.gem, 0.34)
        look.y -= 0.09 - 0.06 * u
        fov = 39 - 4 * u
      } else if (f < 164) {
        // Let the wings grow around the standing figure. Arrest the dolly
        // before the six tips meet so the sword supplies the only accent.
        const u = s(116, 139, f)
        az = view - 0.19 + 0.17 * u
        dist = 4.94 + 3.73 * u
        level = -1.52 - 1.19 * u
        look.copy(face)
        look.y += 0.28 + 0.69 * u
        fov = 46 + 3 * u
      } else {
        const u = s(164, 201, f)
        az = view + 1.74 + 0.14 * u
        dist = 8.45 - 1.11 * u - 1.09 * s(184, 201, f)
        level = -2.06 + 1.36 * u
        look.copy(face)
        look.y += 0.78 + 0.16 * u - 0.59 * s(182, 200, f)
        pan = -1.65 + 0.43 * u
        fov = 51 - 4 * u
      }
      look.y -= g.field?.elevation || 0
      look.x += cos(az) * pan
      look.z -= sin(az) * pan
      if (narrow) dist *= min(2.12, 1.13 / aspect)
      eye.set(look.x + sin(az) * dist, look.y + level, look.z + cos(az) * dist)
      return fov
    }
    if (!still && f >= 201) {
      // Frame the two splashes, with a small pullback between cuts.
      const t = tideFrame(a, g.stop)
      const plant = s(201, 211, t)
      const sink = s(201, 206, t) - s(208, 215, t)
      const retreat = s(213, 239, t)
      const release = s(244, 266, t)
      const near = 1 - s(5.6, 9.5, g.distance)
      const framing = (1 - s(258, 311, t)) * near
      // Hold the bearing through both lifts. Shorten the arc so the later
      // handoff to the player's view doesn't speed up the turn.
      const turn = a.dir + Math.PI + 0.075 - yaw
      yaw += max(-0.46, min(0.46, Math.atan2(sin(turn), cos(turn)))) * near * (1 - s(287, 311, t))
      // Keep the impact and the illuminated floor in shot. The camera
      // rises with the retreat without turning across the blade.
      tilt += (0.16 + 0.042 * plant + 0.054 * retreat + 0.023 * release - tilt) * framing
      h += (2.21 - plant * 0.61 - 0.21 * sink + 0.09 * retreat + 0.12 * release - h) * framing
      k += (0.33 - 0.067 * retreat - k) * framing
      const push = min(1, aspect / 1.48) * framing
      const depth = max(0, sin(yaw) * anchor.x + cos(yaw) * anchor.z)
      const distance = 7.03 + 0.93 * plant + 0.25 * retreat + 0.46 * release
      d += (distance - depth * 0.32 - d) * push
      fov += (45.4 + 0.5 * plant + 0.15 * retreat + 0.38 * release - fov) * push
    }
  } else {
    h += 0.51 * lift
    d += 0.74 * lift
    if (id === 'q') d += 1.42 * (s(2, 15, f) - s(31, 50, f))
  }
  let x = anchor.x * k,
    z = anchor.z * k
  const depth = sin(yaw) * anchor.x + cos(yaw) * anchor.z
  d += max(0, depth) * 0.32
  // Hold the composition on the six apertures while the wielder
  // crosses behind them. Manual orbit, zoom and confirmed kicks stay live.
  if (id === 'f' && f > 96 && f < 194) {
    const hold = (s(96, 115, f) - s(170, 194, f)) * (1 - s(5.5, 9, a.range))
    const bearing = a.dir + 0.18
    const extra = max(0, a.range - 3.81)
    // Keep a single wide shot through the planted pair and the vault.
    // Include the heel at the rear of the cast, even if cast from range.
    const rush = still ? 0 : s(108, 132, f) * min(1, aspect / 1.62)
    const centre = 1.76 + 0.45 * extra - (0.39 + 0.22 * s(142, 166, f)) * rush
    x += (-sin(bearing) * centre - x) * hold
    z += (-cos(bearing) * centre - z) * hold
    h += (1.57 - h) * hold
    d += (eye.distanceTo(look) + 3.02 + 0.83 * extra - d) * hold
    if (!still) {
      tilt -= 0.12 * rush * hold
      h -= 0.13 * rush * hold
      d -= (0.68 + 0.42 * s(142, 166, f)) * rush * hold
      fov += 1.6 * (1 - s(106, 133, f)) * hold
    }
  }
  d += max(0, 1.01 / aspect - 1) * min(6, g.distance) * 0.73
  look.x += (x - look.x) * weight
  look.y += (h - look.y) * weight
  look.z += (z - look.z) * weight
  eye.x += (x + sin(yaw) * cos(tilt) * d - eye.x) * weight
  eye.y += (max(0.45, h + sin(tilt) * d) - eye.y) * weight
  eye.z += (z + cos(yaw) * cos(tilt) * d - eye.z) * weight
  return fov + (still || jolt[id] ? 0 : kick * (id === 'f' ? 0.15 : 2.4))
}
