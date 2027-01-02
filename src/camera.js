import { glassShot, glassRecoil, glassLift, glassVolley } from './zephyr/camera.js'
import { broadside } from './undertow/camera.js'
import { spearShot } from './skymeasure/camera.js'
import { flightHeight } from './lunarch/state.js'
import { execution } from './sayo/alibi.js'
import { skyShot } from './fulmen/camera.js'
import { bowShot } from './vela/camera.js'
import { dawnShot } from './kasane/camera.js'
import { witnessShot, staffView } from './aporia/camera.js'
import { height } from './expedition/atlas'
import * as T from 'three'
import { V, sin, cos } from './mesh'
import { clamp, turn, lerp, smooth } from './combat'
export function director(camera) {
  let yaw = 0,
    pitch = 0.146,
    radius = 4.48,
    kick = 0,
    clock = 0,
    shake = 0,
    cutAction = null,
    cutIndex = 0,
    cutAge = 0,
    spearWeight = 0,
    twinWeight = 0,
    stormWeight = 0,
    bossWeight = 0,
    rideWeight = 0,
    lunarWeight = 0,
    lunarHeight = 0,
    holdYaw = 0,
    manualUntil = -1,
    reduced = false
  const anchor = new V(),
    pivot = new V(),
    target = new V(),
    eye = new V(),
    path = new V(),
    look = new V()
  // Hold the outgoing shot across a cancelled draw, bank, cable ride or late counter.
  const cutEye = new V(),
    cutLook = new V()
  let lastShot,
    cutFov,
    cutDuration = 0
  let first = true
  return {
    fly(dir) {
      yaw = dir + Math.PI
      pitch = 0.28
      first = true
    },
    rebase(dx, dz) {
      cutEye.x += dx
      cutEye.z += dz
      cutLook.x += dx
      cutLook.z += dz
      eye.x += dx
      eye.z += dz
      target.x += dx
      target.z += dz
      anchor.x += dx
      anchor.z += dz
    },
    get aimPitch() {
      return 0.146 - pitch
    },
    get yaw() {
      return yaw
    },
    get reduced() {
      return reduced
    },
    reduce(v) {
      reduced = v
    },
    orbit(dx, dy, lunar = false) {
      manualUntil = clock + 1.15
      yaw -= dx * 0.005
      pitch = clamp(pitch + dy * 0.004, lunar ? -1.25 : -0.095, 1.12)
    },
    zoom(d) {
      radius = clamp(radius + d * 0.003, 2.98, 7)
    },
    impact(n, blade = null, index = 0) {
      shake = n
      kick = n
      cutAction = reduced ? null : blade
      cutIndex = index
      cutAge = 0
    },
    reset() {
      // Replaying a cast must restore the recoil phase as well as the pose.
      // Aporia's lifted wings use this camera's axes for their world vertices.
      clock = 0
      lastShot = null
      cutDuration = 0
      manualUntil = -1
      kick = shake = spearWeight = twinWeight = stormWeight = bossWeight = 0
      cutAction = null
      rideWeight = lunarWeight = lunarHeight = holdYaw = 0
      yaw = 0
      pitch = 0.146
      radius = 4.48
      first = true
    },
    update(g, dt, locked, walking = false) {
      const { x, z, action: a } = g,
        id = a?.id,
        t = a?.t || 0,
        // A thrown hammer stays on the normal gameplay camera until E, F or R.
        attack = a && id !== 'dash' && !(a.hammer && (id === 'q' || a.remote))
      clock += dt
      if (a !== lastShot) {
        cutDuration = (lastShot?.bow || lastShot?.hammer) && (a?.bow || a?.hammer) ? (id === 'r' ? 0.11 : 0.207) : 0
        if (lastShot?.glass && lastShot.id === 'f' && lastShot.t > 150 / 60 && a?.glass && !reduced && !g.bare)
          cutDuration = id === 'r' ? 0.16 : 0.24
        if (lastShot?.glass && lastShot.id === 'e' && lastShot.t > 104 / 60 && a?.glass && !g.bare)
          cutDuration = 0.14
        if (cutDuration) {
          cutEye.copy(eye)
          cutLook.copy(target)
          cutFov = camera.fov
        }
        if (a?.hammer && (id === 'e' || id === 'f')) {
          // Use the nearer flank, independent of the thumbstick's direction.
          // Crossing over a target must not spin the camera by half a turn.
          const start = cutDuration ? Math.atan2(cutEye.x - cutLook.x, cutEye.z - cutLook.z) : yaw
          const side = sin(start - a.bearing) < 0 ? -1 : 1
          const goal = a.bearing + side * (id === 'e' ? 1.21 : 0.93)
          const offset = turn(start, goal, 1) - start
          a.track = start + clamp(offset, reduced ? -0.19 : -0.78, reduced ? 0.19 : 0.78)
        }
        if (a?.bow && id === 'f') {
          // Choose the closest broadside and keep it through a reversal.
          // Use the chord between endpoints, even when the route bends.
          // A broadside to only the entry leg can hide the exit behind a boss.
          const chord = Math.atan2(a.startX - a.endX, a.startZ - a.endZ)
          const side = sin(yaw - chord) < 0 ? -1 : 1
          a.track = lastShot?.track ?? (reduced ? yaw : chord + side * 1.47)
        }
        lastShot = a?.bow || a?.hammer || a?.glass ? a : null
      }
      // The shot between the two hard cuts looks back at the player from
      // the dummy's position. Omit its mesh only for that reverse angle.
      this.reverseAngle =
        id === 'r' &&
        !reduced &&
        t >= (a.bow && g.field?.enemies ? 0.096 : 0.16) &&
        ((a.glass && !g.bare && t >= .2 && t < 201/60) ||
          (a.corsair && !g.bare && camera.aspect >= 1.12 && t >= 10/60 && t < 36/60) ||
          (a.hammer && t < 0.653) ||
          (a.bow && t < 1.19) ||
          (a.staff && t < 1.12) ||
          (a.yozora && t < 1.08) ||
          (a.cinder && t < 1.045) ||
          (a.vesper && t < 1.068) ||
          (a.viridia && t < 1.063))
      const portrait = camera.aspect < 1.1,
        slider = portrait ? 0.36 : 0.78
      const field = g.field
      const down = smooth(0.075, 1.05, field?.down || 0)
      const boss =
        (field?.boss?.aggro ||
          (field?.fallenBoss &&
            Math.hypot(field.fallenBoss.x - field.x, field.fallenBoss.z - field.z) < 24)) &&
        !field.down
      bossWeight = lerp(bossWeight, boss ? (field.rift ? 0.42 : 1) : 0, 1 - Math.exp(-dt * 4.2))
      if (field?.rift && !field.introCamera && field.state === 'duel') {
        pitch = 0.295
        field.introCamera = true
      }
      // Settle on the cast's bearing before the first warning. Preserve manual look.
      const printing =
        (field?.cast?.id === 'alibi' && field.cast.t < execution) ||
        (field?.athy && field.cast?.ultimate && field.cast.t < field.cast.length - 1.5) ||
        // Keep lock-on from swinging through a summon during its last impact.
        // Manual look still goes through. Return control as the summon dissolves.
        (field?.veil && field.cast?.id === 'vesperal' && field.cast.t < field.cast.length - 0.67) ||
        (field?.veil && field.cast?.id === 'orrery' && field.cast.t < 16.65) ||
        (field?.veil && field.cast?.id === 'dirge' && field.cast.t < 17.38) ||
        (field?.ice && (field.cast?.ultimate || field.cast?.hardOnly) && field.cast.t < field.cast.length - 0.54)
      if (field?.cueing && (printing || (!reduced && !locked)) && clock >= manualUntil)
        yaw = turn(yaw, field.cast.yaw, 1 - Math.exp(-dt * 6))
      if (field?.curtainCall && manualUntil - clock > 1.02) field.cast.skipBow = true
      const flight = smooth(0, 10, field?.lift || 0)
      const steering = (clock < manualUntil || walking) && !locked && id !== 'r'
      if (!steering && field?.flight) pitch = lerp(pitch, 0.44, 1 - Math.exp(-dt * 2.4))
      // During the close-quarters casts, keep the player's heading through the
      // parry and recovery even when Kurome ends up behind the player.
      const keepHeading =
        ((field?.athy && field?.cast?.id === 'foil') ||
          field?.cast?.funeral ||
          field?.cast?.id === 'moth' ||
          field?.cast?.id === 'phantom' ||
          field?.cast?.id === 'heir') &&
        id !== 'r'
      // The printed pattern is fixed to the rooftop. Do not pan round
      // the player's back on target lock in the middle of crossing a fold.
      const auto = !printing && !keepHeading && (locked || (attack && !steering))
      if (!g.lunar) pitch = Math.max(-0.095, pitch)
      // The blades orbit the lock. Keep the camera on the player's side, including
      // the coast after a roll or dive. A mouse drag still acts immediately.
      if (g.lunar) {
        const airborne = flightHeight(g)
        const lift = (g.moon.rush || id === 'moonfall') && !g.moon.flight ? airborne - Math.min(.64,airborne*.61) : airborne
        const riding = g.moon.flight > 0 || id === 'dive'
        const passing = riding || id === 'e' || id === 'pursuit' || id === 'bloodstep' || id === 'moonfall' || id === 'dash'
        if (passing) holdYaw = clock + 0.62
        if (auto && locked) {
          if (clock >= holdYaw && g.distance > 0.45) {
            const goal = Math.atan2(x, z) + (portrait ? 0.16 : Math.min(0.53, 1.65 / g.distance))
            const limit = (reduced ? 0.26 : 0.53) * dt * (g.moon.rush ? 0.52 : 1)
            yaw += clamp(turn(yaw, goal, 1 - Math.exp(-dt * 2.1)) - yaw, -limit, limit)
          }
          if (id !== 'r') {
            const desired = (field ? 0.28 : 0.16) + (reduced ? 0.047 : 0.126) * smooth(0, 5, lift)
            const limit = (reduced ? 0.13 : 0.25) * dt
            pitch += clamp((desired - pitch) * (1 - Math.exp(-dt * 3)), -limit, limit)
          }
        }
        rideWeight = lerp(rideWeight, riding ? 1 : 0, 1 - Math.exp(-dt * (riding ? 4 : 2.9)))
        const wide = !!g.moon.rush || id === 'moonfall' || riding || id === 'e' || id === 'pursuit'
        lunarWeight = lerp(lunarWeight, wide ? 1 : 0, 1 - Math.exp(-dt * (wide ? 5 : 3)))
        lunarHeight = clamp(
          lerp(lunarHeight, lift, 1 - Math.exp(-dt * (riding ? 8 : 14))),
          lift - 0.95,
          lift + 1.23,
        )
      } else {
        rideWeight = lunarWeight = lunarHeight = holdYaw = 0
      }
      if (auto && !g.lunar && !g.spear && !g.corsair && !g.glass) pitch = lerp(pitch, field ? 0.28 : 0.16, 1 - Math.exp(-dt * 4))
      // Open Training in profile. Lock frames both fighters without
      // overriding the player's chosen heading on a pass or recovery.
      if (first && (g.spear || g.corsair || g.glass) && !field && manualUntil < 0) {
        yaw = g.glass ? .72 : g.corsair ? 1.06 : 1.29
        pitch = 0.275
      }
      if (g.spear || g.corsair || g.glass) {
        let framing = field ? 0 : 1 - smooth(4.6, 8.4, g.distance)
        if (locked) framing = 1 - smooth(9, 16, g.distance)
        if (attack) framing = 1
        if (down || field?.flight) framing = 0
        spearWeight = first ? framing : lerp(spearWeight, framing, 1 - Math.exp(-dt * 6))
      } else spearWeight = 0
      if (auto && !g.lunar && !g.spear && !g.corsair && !g.glass)
        yaw = turn(
          yaw,
          (a?.hammer && a.track != null) || (a?.bow && id === 'f')
            ? a.track
            : (a?.twin || a?.hammer || a?.bow) && id === 'r'
              ? a.bearing
              : Math.atan2(x, z) + (portrait ? 0.225 : Math.min(0.88, 1.65 / g.distance)),
          1 - Math.exp(-dt * (g.twin ? (reduced ? 0.86 : 1.82) : id === 'r' ? 8 : 4.5)),
        )
      let dx = sin(yaw),
        dz = cos(yaw)
      pivot.set(x, 0, z)
      if (first || pivot.distanceTo(anchor) > 8) {
        anchor.copy(pivot)
        first = false
      }
      anchor.lerp(pivot, 1 - Math.exp(-dt * (g.spear && attack ? 6 : id === 'q' && !a.hammer ? 16 : 11)))
      let r = radius + 3 * flight + (field ? 1.42 + bossWeight * 2.23 : 0) + (portrait ? 1.65 : 0),
        offset = slider + 0.11
      if (auto) offset = slider
      const up = g.lunar
        ? lunarHeight
        : a?.hammer
          ? 0.57 * g.loft
          : a?.twin
            ? 0
            : a?.sword && id === 'e'
              ? 0.75 * smooth(0, 0.4, t) * (1 - smooth(1.28, 1.85, t))
              : id === 'f' && !a.spear
                ? (a.sword ? 0.66 : 0.38) * Math.sin(t * 1.49)
                : 0
      let fov = 12 * flight + (portrait ? 51 : 43) + (field ? 7 + bossWeight * 5 : 0)
      if (g.lunar) {
        fov += (reduced ? 1.5 : 4) * lunarWeight
        r += 1.12 * lunarWeight + 1.1 * rideWeight
      }
      const wide =
        !a?.glass && !a?.corsair && !a?.spear && !a?.hammer && !a?.twin && !a?.bow && !a?.lunar && id === 'e'
          ? smooth(0, 0.53, t) * (1 - smooth(0.85, 1.33, t))
          : 0
      fov += wide * 6
      if (a?.sword && (id === 'e' || id === 'f')) {
        const spread = smooth(0.05, 0.38, t) * (1 - smooth(1.52, id === 'e' ? 1.85 : 2.12, t))
        r += spread * 0.84
        fov += spread * 7
      }
      if (
        (a?.yozora || a?.vesper || a?.viridia || (a?.cinder && (id === 'f' || id === 'e'))) &&
        id !== 'dash'
      ) {
        const span =
          smooth(0.02, 0.38, t) * (1 - smooth(g.moves[id].cancel - 0.36, g.moves[id].cancel, t))
        r += span * (id === 'f' ? 1.61 : id === 'e' ? 1.05 : 0.65)
        fov += span * (id === 'f' ? 5 : 2)
        offset += span * 0.144
      }
      if (a?.tide && id !== 'dash') {
        const span =
          smooth(0.012, 0.36, t) * (1 - smooth(g.moves[id].cancel - 0.32, g.moves[id].cancel, t))
        r += span * (id === 'e' ? 1.32 : id === 'f' ? 0.94 : 0.54)
        fov += span * (id === 'e' ? 5 : 3)
        offset += span * 0.18
      }
      r += wide * 0.44
      // Retain one steady shoulder shot with enough headroom for the airborne pose.
      const steady =
        reduced && id === 'r' && !a.glass && !a.corsair && !a.spear && !a.hammer && !a.twin && !a.bow && !a.lunar
          ? smooth(0.16, 1.15, t) *
            (1 -
              smooth(
                a.staff
                  ? 4.46
                  : a.yozora
                    ? 3.94
                    : a.cinder
                      ? 3.48
                      : a.viridia
                        ? 4.12
                        : a.vesper
                          ? 3.87
                          : a.tide
                            ? 3.4
                            : a.sword
                              ? 2.95
                              : 2.1,
                a.staff
                  ? 5.62
                  : a.yozora
                    ? 5.1
                    : a.cinder
                      ? 4.6
                      : a.viridia
                        ? 5.26
                        : a.vesper
                          ? 5.12
                          : a.tide
                            ? 4.8
                            : a.sword
                              ? 4.41
                              : 3.68,
                t,
              ))
          : 0
      r = lerp(r, portrait ? 8.5 : 7.5, steady)
      fov = lerp(fov, portrait ? 72 : 60, steady)
      offset *= 1 - steady
      if (down) {
        offset *= 1 - 0.81 * down
        if (!reduced) r = lerp(r, Math.min(3.46, r), down)
      }
      target.copy(anchor)
      target.x += dz * offset - dx * 0.87
      target.y = 1.08 + up + steady * 2.18 + bossWeight * 1.1 - 0.79 * down
      target.z -= dx * offset + dz * 0.87
      if (g.lunar && locked && lunarWeight > 0.001) {
        // Dolly back to fit both actors as they cross. Keep distant locks from
        // dragging the rider off screen when flying away to explore.
        const d = Math.hypot(anchor.x, anchor.z)
        const w = lunarWeight * (1 - smooth(9, 17, d))
        const centre = w * (portrait ? 0.28 : 0.46)
        target.x *= 1 - centre
        target.z *= 1 - centre
        target.y -= Math.min(1.7, lunarHeight * 0.27) * w
        r += w * (0.53 * d + 0.25 * Math.min(9, lunarHeight))
      }
      if (down) {
        target.x -= sin(g.yaw) * 0.57 * down
        target.z -= cos(g.yaw) * 0.57 * down
      }
      twinWeight = lerp(twinWeight, g.twin && attack ? 1 : 0, 1 - Math.exp(-dt * 9))
      if (twinWeight > 0.001) {
        const k = twinWeight * (1 - smooth(2.6, 6.1, g.distance))
        target.x = lerp(target.x, x * 0.41, k)
        target.z = lerp(target.z, z * 0.41, k)
        r += k * (portrait ? 1.53 : 0.64)
        fov += 3 * k
      }
      if (g.lunar && g.moon.release) {
        const t = g.time - g.moon.release.at
        const draw = smooth(0, 0.33, t) * (1 - smooth(0.48, 1.18, t)) * (reduced ? 0.43 : 1)
        r += draw * 2
        fov += draw * 3
        target.y += draw * 0.64
      }
      // Give the descending fork headroom without taking over the player's yaw.
      // Damp the exit as well, since a dash can cut the sequence short.
      const storm = id === 'g' && !g.bare && !reduced
        ? smooth(0, .42, t) * (1 - smooth(1.32, 1.81, t)) : 0
      stormWeight = lerp(stormWeight, storm, 1 - Math.exp(-dt * 14))
      if (stormWeight > .001) {
        target.y += stormWeight * .55
        r += stormWeight * .71
        fov += stormWeight * 5
      }
      eye.copy(target)
      eye.x += dx * cos(pitch) * (r + 0.87)
      eye.y += sin(pitch) * (r + 0.87) + (reduced ? 0 : 1.04 * down)
      eye.z += dz * cos(pitch) * (r + 0.87)
      eye.y = Math.max(0.33, eye.y)
      if (a?.yozora && !steering && !reduced && !field && ['q', 'e', 'f'].includes(id)) {
        const weight =
          smooth(0.02, 0.39, t) * (1 - smooth(g.moves[id].cancel - 0.19, g.moves[id].length, t))
        const az = a.dir + (id === 'f' ? 1.06 : id === 'e' ? 0.57 - 0.27 * smooth(0.24, 1.31, t) : 0.61),
          mid =
            g.distance * 0.55 +
            (id === 'f' ? 1.56 * smooth(0.34, 0.92, t) * (1 - smooth(0.93, 1.47, t)) : 0)
        const d = (portrait ? 9 : 5.7) + mid * 0.56 + (id === 'f' ? 0.45 : id === 'e' ? 1.03 : 0)
        look.set(x + sin(a.dir) * mid, id === 'e' ? 2.45 : id === 'f' ? 1.51 : 1.19, z + cos(a.dir) * mid)
        path.set(
          look.x - sin(az) * d,
          id === 'e' ? 1.84 + 0.96 * smooth(0.56, 1.22, t) : 1.86,
          look.z - cos(az) * d,
        )
        eye.lerp(path, weight)
        target.lerp(look, weight)
        fov = lerp(fov, portrait ? 64 : 51, weight)
      }
      // Keep the channel visible in profile instead of aiming along the jet.
      if ((a?.vesper || a?.viridia) && (id === 'q' || id === 'f') && !reduced && !field && !steering) {
        const moving = id === 'q'
        const w = moving
          ? smooth(0.015, 0.335, t) * (1 - smooth(0.87, 1.21, t))
          : smooth(0.067, 0.63, t) * (1 - smooth(1.74, 2.188, t))
        const az = a.dir + Math.PI + (moving ? 0.943 : 0.682) + (moving ? -0.326 : 0.286) * sin(3.42 * t)
        const mid = Math.min(g.distance * 0.58, 4.46)
        look.set(x + sin(a.dir) * mid, moving ? 1.487 : a.viridia ? 2.37 : 1.894, z + cos(a.dir) * mid)
        const dist =
          (portrait ? 9.21 : moving ? 4.67 : a.viridia ? 7.96 : 6.88) +
          Math.max(0, g.distance - 4.2) * 0.676
        path.set(
          look.x + sin(az) * dist,
          moving ? 1.834 + 0.437 * cos(t * 4.22) : 2.38 + 0.605 * cos(t * 3.88),
          look.z + cos(az) * dist,
        )
        eye.lerp(path, w)
        target.lerp(look, w)
        fov = lerp(fov, portrait ? 64 : moving ? 47 : a.viridia ? 53 : 48, w)
      }
      if (a?.tide && id === 'f' && !reduced && !field && !steering) {
        const w = smooth(0.025, 0.55, t) * (1 - smooth(1.61, 2.024, t))
        const az = a.dir + Math.PI + (portrait ? 0.57 : 1.1) + 0.13 * sin(2.8 * t)
        const near = Math.min(3.32, g.distance * 0.489)
        look.set(x + sin(a.dir) * near, 1.23, z + cos(a.dir) * near)
        const dist = (portrait ? 8.33 : 5.38) + Math.max(0, g.distance - 5) * 0.66
        path.set(look.x + sin(az) * dist, 2.14 + 0.6 * cos(t * 2.2), look.z + cos(az) * dist)
        eye.lerp(path, w)
        target.lerp(look, w)
        fov = lerp(fov, portrait ? 61 : 44, w)
      }
      if (a?.staff && g.moves[id].align && !reduced && !field && !steering)
        fov = staffView(a, g, portrait, path, look, eye, target, fov)
      let roll = 0
      if (g.glass) {
        if (spearWeight > .001) fov = glassShot(g, camera.aspect, anchor, eye, target, fov, reduced, yaw, pitch, spearWeight, kick, this.glass)
      } else if (g.corsair) {
        if (spearWeight > 0.001)
          fov = broadside(g, camera.aspect, anchor, eye, target, fov, reduced, yaw, pitch, spearWeight, kick)
      } else if (g.spear) {
        if (spearWeight > 0.001)
          spearShot(g, camera.aspect, anchor, eye, target, reduced, yaw, pitch, spearWeight)
      } else if (a?.hammer && id !== 'dash') {
        fov = skyShot(g, camera.aspect, path, look, eye, target, fov, reduced)
        if (!reduced && id === 'e') roll = 0.074 * a.side * sin(Math.PI * smooth(0.04, 0.97, t))
        if (!reduced && id === 'r')
          roll = 0.057 * sin(3.5 * t) * smooth(0.65, 1.7, t) * (1 - smooth(3.4, 4.12, t))
      } else if (
        a?.bow &&
        (id === 'r' || id === 'e' || id === 'f' || (id === 'q' && !steering && !reduced))
      ) {
        fov = bowShot(g, camera.aspect, path, look, eye, target, fov, reduced)
        if (!reduced && id === 'r')
          roll = 0.052 * Math.sin((t - 1.19) * 2.4) * smooth(1.19, 1.93, t) * (1 - smooth(3.57, 4.36, t))
      } else if (a?.twin && id === 'r') {
        fov = dawnShot(g, camera.aspect, path, look, eye, target, fov, reduced)
      } else if (id === 'r' && !reduced) {
        const f = a.staff
            ? 1 - smooth(4.68, 5.68, t)
            : a.yozora
              ? 1 - smooth(4.01, 5.12, t)
              : a.cinder
                ? 1 - smooth(3.64, 4.62, t)
                : a.viridia
                  ? 1 - smooth(4.21, 5.32, t)
                  : a.vesper
                    ? 1 - smooth(4.19, 5.18, t)
                    : a.tide
                      ? 1 - smooth(3.99, 4.96, t)
                      : a.sword
                        ? 1 - smooth(3.39, 4.48, t)
                        : 1 - smooth(3.0, 3.85, t),
          angle = a.dir
        function local(at, side, height, front) {
          at.set(
            x + cos(angle) * side + sin(angle) * front,
            height,
            z - sin(angle) * side + cos(angle) * front,
          )
        }
        if (t < 0.16) {
          path.copy(eye).lerp(target, 0.25 * smooth(0, 0.16, t))
          look.copy(target)
          look.y += 0.08
        } else if (a.staff) {
          fov = lerp(fov, witnessShot(t, portrait, g.distance, local, path, look), f)
          roll = t < 1.12 ? 0.05 - 0.09 * smooth(0.16, 1.1, t) : -0.068 * (1 - smooth(1.12, 2.92, t))
        } else if (a.yozora) {
          const d = g.distance
          if (t < 1.08) {
            const u = smooth(0.16, 1.06, t)
            local(path, -0.96 + 1.26 * u, 1.36 + 0.25 * u, 2.25 - 0.39 * u)
            local(look, -0.24, 1.41 - 0.08 * u, 0.22)
            fov = (portrait ? 68 : 44) - 6 * u
            roll = 0.077 - 0.128 * u
          } else if (t < 2.99) {
            const u = smooth(1.08, 2.97, t)
            const wide = smooth(1.13, 1.94, t)
            const sweep = smooth(1.86, 2.41, t)
            const az = 0.59 - 0.92 * u - 0.18 * sweep
            const dist = (portrait ? 16 : 9.1) + 3.86 * wide + 1.49 * sweep
            local(path, sin(az) * dist, 1.07 + 2.7 * u + 2.7 * sweep, d - 0.8 - cos(az) * dist)
            local(look, 0, 2.1 + 2.19 * wide + 0.36 * u - 1.03 * sweep, d + 0.16 + 0.87 * sweep)
            fov = (portrait ? 71 : 54) + 3 * wide
            roll = -0.073 + 0.112 * u
          } else {
            const strike = smooth(3.272, 3.513, t),
              rise = smooth(3.44, 4.57, t)
            local(
              path,
              -7.55 + 6.1 * rise,
              1.49 + strike * 2.36 + 5.2 * rise,
              d - 5.33 - 4.21 * strike - (portrait ? 5 : 0),
            )
            local(look, 0, 4.29 - 3.01 * strike, d + 3.47 - 3.2 * strike)
            fov = lerp(fov, (portrait ? 71 : 53) + 7 * strike, f)
            roll = 0.107 - 0.18 * rise
          }
        } else if (a.cinder) {
          const d = Math.min(g.distance, 7.2)
          if (t < 1.045) {
            const u = smooth(0.14, 1.06, t),
              clap = smooth(0.36, 0.48, t) * (1 - smooth(0.48, 0.79, t))
            local(path, 0.89 - 1.38 * u, 1.48 + 0.26 * u, 1.98 - 0.33 * u - 0.12 * clap)
            local(look, 0, 1.22 + 0.077 * u - 0.068 * clap, 0.19)
            fov = 44 - 4 * u + (portrait ? 27 : 0)
            roll = -0.09 + 0.157 * u
          } else if (t < 2.57) {
            const u = smooth(1.025, 2.63, t),
              az = -0.87 + 1.61 * u
            const r = 8.55 + 0.6 * sin(Math.PI * u) + (portrait ? 4 : 0)
            local(path, sin(az) * r, 1.02 + 2.65 * u, d * 0.65 - cos(az) * r)
            local(look, 0.37 - 0.74 * u, 1.68 + 0.67 * sin(Math.PI * u), d * 0.62)
            fov = (portrait ? 71 : 54) + 4 * sin(Math.PI * u)
            roll = 0.115 - 0.208 * u
          } else {
            const hit = smooth(2.94, 3.22, t),
              lift = smooth(3.15, 4.23, t)
            local(
              path,
              -4.78 + 6.48 * lift,
              1.02 + 2.27 * hit + 6.17 * lift,
              d - 5.42 - 3.67 * hit - (portrait ? 4 : 0),
            )
            local(look, 0, 3.2 - 1.72 * hit - 0.73 * lift, d - 1.26 + 1.26 * hit)
            fov = lerp(fov, (portrait ? 70 : 49) + 12 * hit, f)
            roll = 0.119 - 0.18 * lift
          }
        } else if (a.viridia) {
          const d = g.distance
          if (t < 1.063) {
            const u = smooth(0.12, 1.11, t)
            local(path, -0.73 + 1.09 * u, 1.25 + 0.41 * u, 1.881 - 0.216 * u)
            local(look, -0.181 - 0.067 * u, 1.31 + 0.164 * u, 0.184)
            fov = lerp(43, 36, u) + (portrait ? 24 : 0)
            roll = 0.103 - 0.175 * u
          } else if (t < 3.074) {
            const rise = smooth(1.063, 2.264, t),
              turn = smooth(1.02, 3.125, t),
              push = smooth(2.173, 3.1, t)
            const angle = 0.873 - 0.488 * turn
            const r = 8.9 + rise * 1.27 - 1.964 * push + (portrait ? 4.45 : 0)
            local(path, sin(angle) * r, 0.846 + 3.29 * turn, d - cos(angle) * r)
            local(look, -0.327 + 0.747 * turn, 1.45 + 2.034 * rise + push * 1.297, d + 0.263)
            fov = (portrait ? 74 : 52) + 5 * rise - 10 * push
            roll = -0.111 + 0.194 * turn
          } else {
            const strike = smooth(3.157, 3.581, t),
              crane = smooth(3.463, 4.949, t)
            local(
              path,
              -4.95 + 6.45 * crane,
              3.14 + strike + 6.981 * crane,
              d - 8.96 - 2.652 * strike - (portrait ? 4.72 : 0),
            )
            local(look, 0, 3.457 - 2.01 * strike - 0.91 * crane, d)
            fov = lerp(fov, (portrait ? 71 : 53) + 7 * strike, f)
            roll = -0.134 + 0.243 * crane
          }
        } else if (a.vesper) {
          if (t < 1.068) {
            const u = smooth(0.129, 1.12, t)
            local(path, -0.471 + 0.874 * u, 1.279 + 0.252 * u, 1.669 + 0.181 * u)
            local(look, -0.061 + 0.066 * u, 1.237 + 0.091 * u, 0.208)
            roll = 0.087 - 0.143 * u
            fov = lerp(45, 39, u) + (portrait ? 22 : 0)
          } else if (t < 3.056) {
            const u = smooth(1.03, 3.099, t),
              lift = smooth(1.314, 2.347, t),
              d = Math.min(4.36, g.distance)
            const az = -0.62 + 1.212 * u
            const dist = 7.44 + lift * 0.87 + (portrait ? 5.44 : 0)
            local(path, sin(az) * dist, 0.549 + 1.37 * u, d - cos(az) * dist)
            local(look, 0.35 - 0.52 * u, 1.726 + 1.916 * lift, d + 0.44)
            fov = (portrait ? 72 : 57) + 3.29 * lift - 6.4 * smooth(2.49, 3.052, t)
            roll = -0.119 + 0.171 * u
          } else {
            const impact = smooth(3.102, 3.526, t),
              crane = smooth(3.398, 4.84, t)
            local(
              path,
              -3.68 + 5.23 * crane,
              3.149 + 1.27 * impact + 6.3 * crane,
              g.distance - 8.39 - 1.794 * impact - (portrait ? 4.66 : 0),
            )
            local(look, 0, 4.01 - 2.06 * impact - 1.413 * crane, g.distance)
            fov = lerp(fov, (portrait ? 73 : 53) + impact * 9, f)
            roll = 0.112 - 0.202 * crane
          }
        } else if (a.tide) {
          if (t < 0.925) {
            const u = smooth(0.12, 0.97, t)
            local(
              path,
              -0.63 + 1.01 * u,
              1.35 + 0.14 * u,
              Math.min(g.distance * 0.49 + 0.23, 1.71 - 0.29 * u),
            )
            local(look, -0.174, 1.441 + 0.035 * u, 0.076)
            roll = -0.082 + 0.176 * u
            fov = lerp(g.distance < 1.92 ? 58 : 46, portrait ? 65 : g.distance < 1.92 ? 52 : 37, u)
          } else if (t < 2.864) {
            const u = smooth(0.885, 2.99, t)
            const lift = smooth(1.32, 2.3, t)
            const d = Math.min(g.distance, 3.8)
            local(path, -3.13 + 5.78 * u, 0.46 + 1.91 * u, d - 7.58 - 2.28 * lift - (portrait ? 4.5 : 0))
            local(look, 0.43 - 0.76 * u, 1.99 + 2.05 * lift, d + 0.13)
            fov = portrait ? 74 : 56 + 3 * lift
            roll = 0.092 - 0.15 * u
          } else {
            const dive = smooth(2.82, 3.24, t),
              crane = smooth(3.17, 4.39, t)
            local(
              path,
              3.98 - 5.49 * crane,
              2.02 + 5.12 * crane + 2.2 * dive,
              g.distance - 8.37 - 2.34 * crane - 1.42 * dive - (portrait ? 4.2 : 0),
            )
            local(look, 0, 4.06 - 1.93 * dive - 0.48 * crane, g.distance)
            roll = -0.085 + 0.132 * crane
            fov = lerp(fov, portrait ? 78 : 53 + 10 * dive, f)
          }
        } else if (a.sword) {
          if (t < 0.916) {
            const u = smooth(0.056, 0.958, t)
            local(
              path,
              -0.14 + 0.55 * u,
              1.29 + 0.14 * u,
              Math.min(1.6 - u * 0.24, g.distance * 0.49 + 0.22),
            )
            local(look, -0.14, 1.37 + u * 0.04, 0.06)
            roll = 0.13 - 0.21 * u
            fov = lerp(49, portrait ? 58 : g.distance < 1.74 ? 54 : 34, u)
          } else if (t < 1.833) {
            const u = smooth(0.875, 1.87, t)
            local(path, -2.36 + 3.96 * u, 0.48 + 0.42 * u, -3.74 - u * 1.51 - (portrait ? 1.6 : 0))
            local(look, 0, 3.15 + u * 0.71, Math.min(g.distance, 3.65))
            fov = portrait ? 74 : 57 + u * 4
            roll = 0.102 - 0.15 * u
          } else {
            const pull = smooth(1.82, 2.635, t),
              crane = smooth(2.783, 3.88, t)
            local(
              path,
              3.25 - 6.09 * pull + 1.79 * crane,
              1.18 + 0.85 * pull + 3.86 * crane,
              -3.57 - 1.64 * pull - 2.9 * crane - (portrait ? 1.59 : 0),
            )
            local(look, 0, 1.46 + 1.74 * pull - 1.89 * crane, Math.min(g.distance, 3.42))
            fov = lerp(fov, 54 + 12 * pull + (portrait ? 15 : 0), f)
            roll = 0.082 - 0.14 * pull + 0.082 * crane
          }
        } else if (t < 0.93) {
          let u = smooth(0.04, 0.94, t)
          local(
            path,
            1.05 - u * 1.76,
            1.38 - 0.18 * u,
            Math.min(g.distance * 0.46 + 0.18, 1.68 - 0.48 * u),
          )
          local(look, 0, 1.29 + smooth(0.57, 0.95, t) * 0.46, 0)
          roll = -0.105 + 0.18 * u
          fov = lerp(fov, g.distance < 1.65 ? 42 : 37, f)
        } else {
          let u = smooth(0.93, 2.18, t),
            p = smooth(1.88, 2.28, t)
          const side = lerp(-4.7, 3.65, u),
            back = lerp(3.65, 6.47, u)
          local(path, side, 1.14 + 2.9 * u, -back - 1.38 - (portrait ? 2.5 : 0))
          local(look, 0, 3.52 + 0.86 * u - 2.78 * p, Math.min(g.distance * (0.15 + p * 0.62), 6.25))
          if (t > 2.3) {
            let j = smooth(2.3, 3.42, t)
            local(path, 3.65 - j * 3.88, 4.04 + j * 1.85, -6.47 + j * 1.1)
          }
          roll = 0.086 * Math.cos(u * 3.14)
          fov = lerp(fov, 60 + 2 * p + (portrait ? 15 : 0), f)
        }
        eye.lerp(path, f)
        target.lerp(look, f)
        roll *= f
      }
      // Keep the cutaway within the garden, with a high crane shot when the player is near a wall.
      if (!field && id === 'r' && !a.glass && !a.corsair && !a.spear && !a.hammer && !a.bow && !a.twin && !a.lunar && !a.staff && !reduced) {
        let distance = Math.hypot(eye.x, eye.z),
          u = smooth(9.3, 13, distance) * smooth(1.35, 1.65, t) * (1 - smooth(3.2, 3.79, t))
        if (u > 0) {
          eye.y += u * (1.6 + Math.max(0, g.distance - 6) * 0.9)
          eye.x = lerp(eye.x, (eye.x * 8.68) / distance, u)
          eye.z = lerp(eye.z, (eye.z * 8.68) / distance, u)
        }
      }
      if (field && !field.rift) {
        const ground = field.elevation
        const blend = attack
          ? smooth(0, 0.34, t) * (1 - smooth(g.moves[id].length - 0.45, g.moves[id].length, t))
          : 0
        if (field.target?.boss && id === 'r' && !reduced && !g.spear && !g.corsair && !g.glass) {
          const extra = blend * smooth(0.89, 1.39, t)
          eye.lerp(target, -0.36 * extra)
          eye.y += extra * 1.65
          target.y += extra * 0.88
          fov += extra * 5.4
        }
        const follow = (v) =>
          ground * (1 - blend * clamp(Math.hypot(v.x - x, v.z - z) / Math.max(3, g.distance)))
        if (g.spear || g.corsair || g.glass) {
          // Maintain the view direction on slopes until terrain clearance
          // actually requires lifting the camera.
          const rise = id === 'r' ? follow(target) : ground
          eye.y += rise
          target.y += rise
        } else {
          eye.y += id === 'r' ? follow(eye) : ground
          target.y += id === 'r' ? follow(target) : ground * (auto ? 0.78 : 1)
        }
        eye.y = Math.max(eye.y, height(eye.x + field.ox, eye.z + field.oz) - field.oy + 0.46)
        for (let j = 1; j < 6; j++) {
          const k = j / 6,
            h = height(lerp(x, eye.x, k) + field.ox, lerp(z, eye.z, k) + field.oz) - field.oy
          eye.y = Math.max(eye.y, ground + 1 + (h - ground - 0.74) / k)
        }
      }
      if (cutDuration && t < cutDuration) {
        const u = 1 - smooth(0, cutDuration, t)
        target.lerp(cutLook, u)
        eye.lerp(cutEye, u)
        fov = lerp(fov, cutFov, u)
      }
      if (!reduced && !g.spear && !g.corsair && !g.glass) {
        if (id === 'q' && !a.hammer && !a.bow && !a.twin && !a.lunar && !a.staff)
          fov += 8 * smooth(0.13, 0.29, t) * (1 - smooth(0.4, 0.94, t))
        const impulse = shake * (g.lunar ? 0.26 : 1)
        eye.x += impulse * sin(clock * 109) * 0.099
        eye.y += impulse * cos(clock * 132) * 0.087
        fov += kick * (g.lunar ? 0.85 : 4)
        if (!g.lunar) roll += shake * 0.014 * sin(clock * 82)
      }
      kick *= Math.exp(-dt * 12)
      shake *= Math.exp(-dt * 14)
      camera.fov = fov
      camera.position.copy(eye)
      camera.lookAt(target)
      camera.rotateZ(roll)
      if (a?.glass && id === 'r' && !g.bare && !reduced) glassLift(camera, t * 60)
      if (a?.glass && id === 'f' && !g.bare && !reduced) glassVolley(camera, t * 60)
      if (cutAction) {
        if (cutAction !== a || g.bare || reduced || cutAge >= 0.32) cutAction = null
        else {
          glassRecoil(camera, a, cutIndex, cutAge)
          cutAge += dt
        }
      }
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    },
  }
}
