import * as T from 'three'
import { puppeteer } from './actor'
import { harbour } from './harbour'
import { smooth, lerp } from '../combat'
import { retinue } from './retinue'
const { sin, cos, exp, max } = Math
export function lastFerry(scene, assets, effects, pipe) {
  const boss = puppeteer(scene, assets.kurome.scene),
    set = harbour(scene, assets),
    fx = retinue(scene, effects, pipe, boss, assets['akame-ritual'].scene)
  const pos = new T.Vector3(),
    rot = new T.Quaternion()
  let active = 0,
    skipPortrait = false,
    formation = false,
    duel
  return (g, c, cam, dt = 0) => {
    const f = g.field,
      a = f.cast,
      small = c.aspect < 1.1,
      t = f.intro,
      still = cam.reduced
    if (duel !== f) {
      duel = f
      active = 0
      formation = false
    }
    if (a) formation = a.id === 'moth' || a.id === 'phantom' || a.id === 'heir' || a.funeral
    // Retain the same view for linked casts, then ease back in recovery.
    const target =
      a && !a.ultimate && g.action?.id !== 'r' && !((a.funeral || a.moth) && a.t > a.length - 0.47)
        ? 1
        : 0
    // A close approach or input cancels the cut-in for the rest of this cast.
    // Never cut back in when an attack ends or the player backs out.
    if ((a?.id !== 'heir' && !a?.moth) || a.t < 0.12) skipPortrait = false
    else if (still || g.action || g.distance < (small ? 2.33 : 2.14)) skipPortrait = true
    if (dt > 0) active = lerp(active, target, 1 - exp(-dt * (target ? 7.7 : 2.37)))
    let impact = 0
    if (a)
      for (const p of a.marks)
        if (!p.canceled && (!p.sweet || p.landed) && a.t >= p.time)
          impact = max(impact, exp((p.time - a.t) * 6))
    if (still) impact *= 0.25
    const u = a?.ultimate ? smooth(0, 1.65, a.t) * (1 - smooth(a.length - 1.78, a.length, a.t)) : 0
    boss.animate(f, cam.reverseAngle)
    const focus = boss.focus
    function shot(x, y, z, X, Y, Z, fov, k = 1, roll = 0) {
      pos.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      if (!still) c.rotateZ(roll)
      c.position.lerp(pos, 1 - k)
      c.quaternion.slerp(rot, 1 - k)
      c.fov = lerp(c.fov, fov, k)
    }
    if (f.state === 'ready')
      shot(
        -0.43,
        1.16,
        small ? 4.2 : 3.25,
        small ? 0 : -0.325 * c.aspect,
        small ? 0.52 : 0.98,
        0,
        small ? 52 : 38,
      )
    else if (f.state === 'intro') {
      if (t < 1.6)
        shot(1.19 - t * 0.49, 0.69 + t * 0.25, 1.78 - t * 0.44, 0, 0.94, 0.06, small ? 58 : 34, 1, -0.065)
      else if (t < 3.24)
        shot(
          focus.x - 0.23 + (t - 1.6) * 0.22,
          focus.y + 0.04,
          focus.z + 0.76 - (t - 1.6) * 0.105,
          focus.x,
          focus.y,
          0.064,
          small ? 52 : 33,
          1,
          0.03,
        )
      else if (t < 5.02) shot(3.2 - (t - 3.24) * 3.4, 0.33, 6 + t * 0.47, 0, 1.51, -1, 57, 1, -0.045)
      else if (t < 7.21)
        shot(
          -2.5 + (t - 5) * 1.05,
          1.32,
          3.3 - (t - 5) * 0.41 + 0.29 * smooth(6.22, 6.82, t),
          0.04,
          1.17,
          0,
          small ? 58 : 37 + 5 * smooth(6.3, 6.86, t),
        )
      else shot(1.78, 0.72, 5.46, 0, 1.17, 0, 54, 1 - smooth(7.36, 8.4, t))
    } else if (f.state === 'won')
      shot(
        sin(f.yaw + 0.42) * 3,
        1.29,
        cos(f.yaw + 0.42) * 3,
        0,
        0.76,
        0,
        small ? 56 : 37,
        smooth(0, 0.56, f.result),
      )
    else if (a?.id === 'sisters') {
      const t = a.t
      const meeting = still ? 0 : smooth(0.06, 0.71, t) * (1 - smooth(2.16, 3.52, t))
      const ending = still
        ? +(t >= 33.67 && t < 36.01)
        : smooth(32.61, 33.73, t) * (1 - smooth(35.98, 36.77, t))
      const picture = meeting + ending
      const codaTime = still ? 34.73 : t
      const lift =
        smooth(25.03, 26.49, t) * (1 - smooth(26.76, 27.96, t)) +
        0.65 * smooth(30.01, 31.45, t) * (1 - smooth(32.13, 32.94, t))
      const azimuth =
        cam.yaw +
        Math.atan2(sin(a.view - cam.yaw), cos(a.view - cam.yaw)) * picture +
        meeting * (0.44 - 0.205 * t) +
        ending * (1.49 + 0.748 * smooth(33.12, 35.88, codaTime))
      // Come down to the swords during the opening exchange. Pull back
      // before a knot can spawn across the room or the rim can close.
      const release = still ? 0 : smooth(32.1, 32.58, t) - smooth(32.65, 33.55, t)
      const canopy = smooth(25, 26.43, t) - smooth(32.69, 33.55, t)
      const duelShot = still || small ? 0 : smooth(3.06, 4.78, t) - smooth(9.68, 10.84, t)
      const radius = lerp(
        (small ? 21.1 : 18.2) + 1.6 * lift - 4.12 * duelShot + 1.75 * canopy - 3.11 * release,
        6.07 - (4.54 + 0.46 * smooth(33.43, 35.84, codaTime)) * ending,
        picture,
      )
      const lead = (0.396 + 0.29 * duelShot) * (1 - picture)
      const closeness = smooth(33.72, 34.63, codaTime)
      const offsetX =
          (sin(a.view) * (0.314 - 0.13 * closeness) + 0.067 * cos(a.view) * closeness) * ending,
        offsetZ = (cos(a.view) * (0.314 - 0.13 * closeness) - 0.067 * sin(a.view) * closeness) * ending
      // The apparition passes between windows on a free orbit. Only the
      // likeness in the glass follows. All combat positions stay in world space.
      const rel = azimuth - a.view
      a.apse = azimuth - 0.64 * sin(rel)
      if (t >= 32.33) {
        if (a.coda == null) a.coda = Math.atan2(sin(a.apse - a.view), cos(a.apse - a.view))
        a.apse = a.view + a.coda * (1 - smooth(32.33, 33.62, t))
      }
      const high = (1 - cos(azimuth - a.apse)) * (1 - picture)
      const impactDip = still ? 0 : impact * (1 - picture)
      shot(
        sin(azimuth) * radius + f.x * lead - f.ox - offsetX,
        lerp(
          15.82 - lift * 1.89 + high * 7 - impactDip * 0.64 - duelShot * 3.96 - release * 6.4,
          1.59 + meeting * 0.11 + ending * 0.068,
          picture,
        ),
        cos(azimuth) * radius + f.z * lead - f.oz - offsetZ,
        f.x * lead - f.ox - offsetX,
        lerp(
          1.74 + lift * 1.71 + canopy * 1.5 + release * 1.32,
          4.02 - ending * (2.48 + 0.088 * smooth(35.16, 35.85, codaTime)),
          picture,
        ),
        f.z * lead - f.oz - offsetZ,
        small ? 77 - ending * 21 : 64 - 6 * meeting - 24 * ending - 4 * duelShot,
        Math.max(ending, u),
        -0.025 * meeting,
      )
      if (!still && t > 0.31 && t < 1.29) {
        const b = a.view + Math.PI - 0.49 + 0.15 * (t - 0.31)
        const d = (small ? 1.43 : 1.18) + 0.17 * (1.29 - t)
        shot(
          focus.x + d * sin(b),
          focus.y - 0.084,
          focus.z + d * cos(b),
          focus.x,
          focus.y - 0.038,
          focus.z,
          36,
          1,
          0.018 * (1 - t),
        )
      }
    } else if (a?.id === 'kingdom') {
      // The only close-up ends before the first order. Keep the orbit axis
      // invariant while playing. Lift the camera if the titan is in front.
      const t = a.t,
        yaw = cam.yaw,
        side = 1 - cos(yaw - a.view)
      const reveal = smooth(6.52, 8.43, t) - smooth(8.48, 9.51, t)
      const end = smooth(11.6, 13.78, t) - smooth(14.52, 15.88, t)
      const giant = smooth(6.71, 8.61, t) - smooth(14.83, 16.25, t)
      const back = smooth(0.29, 1.35, side) * giant
      const dip = still ? 0 : reveal + end * 0.57
      const march = smooth(1.8, 2.5, t) - smooth(6.31, 7.72, t)
      const d = (small ? 17.6 : 15.9) + giant * 2.95 - 3.72 * march
      const x = f.x * (0.46 + 0.2 * march) - f.ox,
        z = f.z * (0.46 + 0.2 * march) - f.oz
      const height =
        12.1 + 1.71 * giant - 6.6 * dip - 2.68 * march + 11 * back - (still ? 0 : 0.38 * impact)
      shot(
        x + sin(yaw) * d,
        height,
        z + cos(yaw) * d,
        x,
        1.06 + giant * 2.06 + dip * 1.21 + end * 1.19,
        z,
        small ? 74 : 60 + 6 * giant,
        smooth(0, still ? 0.83 : 0.45, t) * (1 - smooth(15.19, 16.62, t)),
      )
      if (!still && t < 2.37) {
        const b = a.view - 0.34 + 0.236 * t,
          detail = smooth(0.34, 1.54, t)
        const r = (small ? 2.56 : 1.92) - detail * 0.81
        shot(
          focus.x + sin(b) * r,
          focus.y - 0.204 + 0.18 * detail,
          focus.z + cos(b) * r,
          focus.x,
          focus.y - 0.057,
          focus.z,
          41,
          (smooth(0.02, 0.48, t) - smooth(1.59, 2.37, t)) * smooth(1.45, 2.94, g.distance),
        )
      }
    } else if (a?.ultimate) {
      const time = a.t,
        reveal = still ? 1 : smooth(0.65, 2.27, time)
      const closing = smooth(15.51, 17.84, time) * (1 - smooth(19.38, 20.52, time))
      const yaw = cam.yaw + (still ? 0 : (1 - reveal) * (0.44 - time * 0.31))
      const dip = still
        ? 0
        : smooth(16.48, 18.17, time) * (1 - smooth(18.61, 19.22, time)) +
          0.89 * smooth(19.33, 19.92, time) * (1 - smooth(20.12, 21.31, time))
      const x = (g.x * 0.27 - f.ox * 0.73) * reveal,
        z = (g.z * 0.27 - f.oz * 0.73) * reveal
      const d = lerp(4.13, (small ? 23 : 18.9) + closing * 1.27, reveal)
      shot(
        x + sin(yaw) * d,
        lerp(1.04, 14.65 + closing * 2.15 - dip * 7.71, reveal),
        z + cos(yaw) * d,
        x,
        lerp(1.47, 1.04 + closing * 1.36 + dip * 1.65, reveal),
        z,
        lerp(39, small ? 85 : 59 - dip * 5, reveal) + impact * 3,
        smooth(0, 0.48, time) * (1 - smooth(a.length - 1.35, a.length, time)),
        (1 - reveal) * -0.04,
      )
    } else if (active > 0.001 && g.action?.id !== 'r' && f.state === 'duel') {
      const dx = sin(cam.yaw),
        dz = cos(cam.yaw)
      if (a?.moth) {
        const t = a.t,
          dive = t - a.beats[4]
        const shock = !still && a.marks[4]?.landed && dive >= 0 ? exp(-dive * 10) : 0
        const lift = smooth(0.38, 1.07, t) - smooth(5.33, 5.97, t)
        const high = still ? 0 : smooth(4.44, 5.09, t) - smooth(5.21, 5.6, t)
        // Leave room below the player for the nearer pupil, clear of the
        // ability buttons. Start the pullback on the previous downbeat.
        const eyes = smooth(2.28, 2.91, t) - smooth(4.22, 4.86, t)
        const d = (small ? 9.84 : 7.84) + 0.61 * lift + 0.47 * high + 1.15 * eyes
        const look = 1.19 + 0.83 * lift - 0.68 * eyes
        shot(
          g.x + dx * d,
          5.4 + 1.85 * lift + 0.55 * high - 0.23 * shock,
          g.z + dz * d,
          g.x - dx * look,
          1.05 + 1.11 * lift - 0.74 * eyes,
          g.z - dz * look,
          (small ? 70 : 56) + high * 2.8 + shock * 2.57 + 4.4 * eyes,
          active,
        )
        // Only the small moth in her palm gets a close-up. Return to
        // the player's orbit before the first print opens on the deck.
        if (!skipPortrait && t >= 0.12 && t < 0.775) {
          const yaw = f.yaw + 0.44 - 0.59 * t
          const release = smooth(0.54, 0.775, t)
          const radius = (small ? 1.81 : 1.32) + 1.42 * release
          shot(
            focus.x + radius * sin(yaw),
            focus.y - 0.1 - 0.26 * t,
            focus.z + radius * cos(yaw),
            focus.x + 0.11 * cos(yaw),
            focus.y - 0.17 + 0.42 * release,
            focus.z - 0.11 * sin(yaw),
            42 + release * 6,
          )
        }
      } else if (a?.funeral) {
        // Keep yaw under player control. Pull out as the second spine
        // joins, then follow the landing without a 180 at the crossing.
        const t = a.t,
          wall = a.id === 'trace'
        const reveal = smooth(0.12, 0.83, t) - smooth(a.beats[3] + 0.12, a.length, t)
        const open = still ? 0 : smooth(3.12, 3.77, t) - smooth(4.1, 4.7, t)
        const d = (small ? 9.45 : 8.29) + reveal * 0.57 + open * 0.54
        const height = 5.37 + reveal * (wall ? 0.97 : 1.94) + open * 0.8
        const look = 1.18 + reveal * 0.64
        shot(
          g.x + dx * d,
          height,
          g.z + dz * d,
          g.x - dx * look,
          1.05,
          g.z - dz * look,
          (small ? 73 : 55) + (still ? 0 : impact * 1.61),
          active,
        )
      } else if (formation) {
        // Frame the melee around Liora, including the space behind her.
        // Following boss distance here would snap the lens on the cross-through.
        // Only the execution contact transfers a tiny lateral impulse.
        // Keep both focal length and the manual yaw constant.
        const delta = a?.id === 'phantom' && a.marks[4]?.landed && !still ? a.t - a.beats[4] : -1
        const cleave = a?.id === 'heir' && a.marks[6]?.landed && !still ? a.t - a.marks[6].contactAt : -1
        const nudge =
          cleave >= 0
            ? 0.121 * a.sign * sin(cleave * 81) * exp(-cleave * 15)
            : delta < 0
              ? 0
              : 0.058 * sin(delta * 105) * exp(-delta * 18)
        const d = small ? 8.15 : 6.85
        shot(
          g.x + d * dx + nudge * dz,
          4.98,
          g.z + d * dz - nudge * dx,
          g.x - dx + nudge * dz,
          0.83,
          g.z - dz - nudge * dx,
          small ? 72 : 55,
          active,
        )
        const t = a?.t
        // After a cross-through the gameplay camera can be behind Kurome.
        // Cut on the reach and the hilt squeeze. Blending the two camera
        // positions would send the lens straight through her head.
        if (a?.id === 'heir' && !skipPortrait && t >= 0.18 && t < 1.876) {
          const yaw = f.yaw + 0.43 - 0.21 * t - 0.14 * smooth(1.19, 1.74, t)
          const r =
            (small ? 1.52 : 1.33) +
            0.133 * (1 - smooth(0.18, 0.54, t)) -
            0.53 * smooth(0.54, 1.09, t) -
            0.107 * smooth(1.27, 1.71, t)
          shot(
            focus.x + r * sin(yaw),
            focus.y - 0.054 - 0.062 * smooth(1.45, 1.87, t),
            focus.z + r * cos(yaw),
            focus.x + 0.051 * cos(yaw),
            focus.y - 0.258 + 0.182 * smooth(0.55, 1.01, t) + 0.055 * smooth(1.43, 1.76, t),
            focus.z - 0.051 * sin(yaw),
            38,
          )
        }
      } else {
        const x = g.x * 0.61 - f.ox * 0.39,
          z = g.z * 0.61 - f.oz * 0.39
        const d = (small ? 15 : 11.3) + g.distance * 0.22
        shot(
          x + d * dx,
          9.62 + g.distance * 0.19,
          z + d * dz,
          x,
          0.77,
          z,
          (small ? 77 : 61) + impact * 3,
          active,
        )
      }
    }
    set(f, u, impact, c)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    pipe.resetPulse()
    fx(f, c, still)
  }
}
